// Crowdin Translator by Ollama - local server and updater.
// Usage: node start.js               (check for updates, then start the server)
//        node start.js --update-only (only update the files)
// Needs only Node.js 18+ (no git, no npm dependencies).
// The updater tries GitHub first and falls back to GitLab. It downloads and
// checks the archive in a temp folder first. It keeps config.json and secret.key.
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const CONFIG_FILE = process.env.CONFIG_FILE || path.join(ROOT, 'config.json');
const KEY_FILE = process.env.KEY_FILE || path.join(ROOT, 'secret.key');
const EVENTS_KEEP = 300;

const DEFAULT_OLLAMA = 'http://localhost:11434';
const DEFAULT_MODEL = 'translategemma:4b';
const MAX_BODY = 1024 * 1024;
const CROWDIN_API = (process.env.CROWDIN_API_BASE || 'https://api.crowdin.com/api/v2').replace(/\/+$/, '');
const CROWDIN_READ_TIMEOUT = 120 * 1000;
const CROWDIN_WRITE_TIMEOUT = 60 * 1000;
const FILE_PROGRESS_TTL = 60 * 1000;

const SUPPORTED_LANGS = [
  { id: 'en', name: 'English' },
  { id: 'ro', name: 'Romanian' },
  { id: 'fr', name: 'French' },
  { id: 'es-ES', name: 'Spanish (Spain)' },
  { id: 'af', name: 'Afrikaans' },
  { id: 'ar', name: 'Arabic' },
  { id: 'be', name: 'Belarusian' },
  { id: 'bg', name: 'Bulgarian' },
  { id: 'ca', name: 'Catalan' },
  { id: 'cs', name: 'Czech' },
  { id: 'da', name: 'Danish' },
  { id: 'de', name: 'German' },
  { id: 'el', name: 'Greek' },
  { id: 'fi', name: 'Finnish' },
  { id: 'he', name: 'Hebrew' },
  { id: 'hu', name: 'Hungarian' },
  { id: 'hy-AM', name: 'Armenian' },
  { id: 'it', name: 'Italian' },
  { id: 'ja', name: 'Japanese' },
  { id: 'ko', name: 'Korean' },
  { id: 'mk', name: 'Macedonian' },
  { id: 'mn', name: 'Mongolian' },
  { id: 'nl', name: 'Dutch' },
  { id: 'no', name: 'Norwegian' },
  { id: 'pl', name: 'Polish' },
  { id: 'pt-PT', name: 'Portuguese (Portugal)' },
  { id: 'ru', name: 'Russian' },
  { id: 'sl', name: 'Slovenian' },
  { id: 'sq', name: 'Albanian' },
  { id: 'sr', name: 'Serbian' },
  { id: 'sv-SE', name: 'Swedish' },
  { id: 'tr', name: 'Turkish' },
  { id: 'zh-CN', name: 'Chinese (Simplified)' },
  { id: 'zh-TW', name: 'Chinese (Traditional)' },
  { id: 'pt-BR', name: 'Portuguese (Brazil)' },
  { id: 'id', name: 'Indonesian' },
  { id: 'fa', name: 'Persian' },
  { id: 'ta', name: 'Tamil' },
  { id: 'es-MX', name: 'Spanish (Mexico)' },
  { id: 'bn', name: 'Bengali' },
  { id: 'th', name: 'Thai' },
  { id: 'hr', name: 'Croatian' },
  { id: 'kk', name: 'Kazakh' },
  { id: 'et', name: 'Estonian' },
  { id: 'lv', name: 'Latvian' },
  { id: 'hi', name: 'Hindi' },
  { id: 'ms', name: 'Malay' },
  { id: 'tl', name: 'Tagalog' },
  { id: 'mt', name: 'Maltese' },
  { id: 'fil', name: 'Filipino' },
  { id: 'lb', name: 'Luxembourgish' },
  { id: 'zh-HK', name: 'Chinese (Hong Kong)' },
  { id: 'la-LA', name: 'Latin' },
  { id: 'sr-CS', name: 'Serbian (Cyrillic)' },
  { id: 'de-AT', name: 'German (Austria)' },
  { id: 'de-CH', name: 'German (Switzerland)' },
  { id: 'ne-NP', name: 'Nepali' },
  { id: 'nl-BE', name: 'Dutch (Belgium)' },
  { id: 'so', name: 'Somali' },
  { id: 'gn', name: 'Guarani' },
  { id: 'haw', name: 'Hawaiian' },
];
const LANG_NAMES = Object.fromEntries(SUPPORTED_LANGS.map((l) => [l.id, l.name]));
const PROJECTS = [
  { id: 941821, name: 'OneLauncher', identifier: 'onelauncher' },
  { id: 938859, name: 'OneConfig', identifier: 'oneconfig' },
];

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

let configCache = { mtimeMs: -1, cfg: null };

function loadConfig() {
  try {
    const stat = fs.statSync(CONFIG_FILE);
    if (configCache.cfg && configCache.mtimeMs === stat.mtimeMs) return configCache.cfg;
    const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) || {};
    configCache = { mtimeMs: stat.mtimeMs, cfg };
    return cfg;
  } catch (e) { return {}; }
}

function saveConfig(cfg) {
  try {
    const tmp = CONFIG_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, CONFIG_FILE);
    configCache = { mtimeMs: -1, cfg: null };
  } catch (e) { console.error('Config write failed:', e.message); }
}

/* ---------------- Token encryption (AES-256-GCM) ---------------- */

let secretKey = null;

function getSecretKey() {
  if (secretKey) return secretKey;
  try {
    const raw = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (/^[0-9a-f]{64}$/i.test(raw)) { secretKey = Buffer.from(raw, 'hex'); return secretKey; }
  } catch (e) { /* first run */ }
  secretKey = crypto.randomBytes(32);
  try {
    fs.writeFileSync(KEY_FILE, secretKey.toString('hex'), { encoding: 'utf8', mode: 0o600 });
  } catch (e) { console.error('Key write failed:', e.message); }
  return secretKey;
}

function encryptToken(text, key) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key || getSecretKey(), iv);
  const enc = Buffer.concat([cipher.update(String(text), 'utf8'), cipher.final()]);
  return 'v1:' + iv.toString('base64') + ':' + cipher.getAuthTag().toString('base64') + ':' + enc.toString('base64');
}

function decryptToken(payload, key) {
  try {
    const parts = String(payload || '').split(':');
    if (parts.length !== 4 || parts[0] !== 'v1') return '';
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const data = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key || getSecretKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch (e) {
    if (!key) console.error('Token decrypt failed:', e.message);
    return '';
  }
}

/* Returns { token, status }: status is 'ok', 'missing' or 'unreadable'. */
function getCrowdinTokenInfo(cfg) {
  if (cfg && cfg.crowdinTokenEnc) {
    const t = decryptToken(cfg.crowdinTokenEnc);
    return { token: t, status: t ? 'ok' : 'unreadable' };
  }
  if (cfg && cfg.crowdinToken) return { token: String(cfg.crowdinToken), status: 'ok' };
  return { token: '', status: 'missing' };
}

function setCrowdinToken(cfg, value, key) {
  const val = String(value || '').trim();
  if (val) cfg.crowdinTokenEnc = encryptToken(val, key);
  else delete cfg.crowdinTokenEnc;
  delete cfg.crowdinToken;
}

/* Pure settings update used by POST /api/config (and by tests). */
function applyConfigUpdate(cfg, json, key) {
  const changed = { token: false, lang: false };
  if (json.crowdinToken !== undefined) {
    setCrowdinToken(cfg, json.crowdinToken, key);
    changed.token = true;
  }
  if (json.ollamaUrl !== undefined) cfg.ollamaUrl = trimSlash(json.ollamaUrl) || DEFAULT_OLLAMA;
  if (json.model !== undefined) cfg.model = String(json.model || '').trim() || DEFAULT_MODEL;
  if (json.glossary !== undefined) cfg.glossary = String(json.glossary || '').trim().slice(0, 8000);
  if (json.targetLang !== undefined) {
    cfg.targetLang = String(json.targetLang || '').trim();
    changed.lang = true;
  }
  return changed;
}

/* One-time migration: encrypt a plaintext crowdinToken found in config.json. */
function migrateTokenEncryption() {
  const cfg = loadConfig();
  if (!cfg.crowdinToken) return;
  setCrowdinToken(cfg, cfg.crowdinToken);
  saveConfig(cfg);
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function errMsg(e) {
  if (!e) return 'unknown error';
  if (e.name === 'AggregateError' && Array.isArray(e.errors) && e.errors.length) return errMsg(e.errors[0]);
  return e.message ? e.message : (e.code || String(e));
}
function crowdinError(data, status) {
  if (data && Array.isArray(data.errors) && data.errors.length) {
    return data.errors.map((x) => {
      const inner = (x && x.error) || x || {};
      if (Array.isArray(inner.errors) && inner.errors.length) {
        return (inner.key ? inner.key + ': ' : '') + inner.errors.map((e) => (e && e.message) || JSON.stringify(e)).join('; ');
      }
      return inner.message || JSON.stringify(inner);
    }).join(' | ');
  }
  if (data && data.error) return typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error));
  if (data && data.message) return typeof data.message === 'string' ? data.message : JSON.stringify(data.message);
  return 'Crowdin error ' + status;
}
function trimSlash(u) { return String(u || '').replace(/\/+$/, ''); }

/* Extracts a readable error message from an Ollama HTTP response. */
function ollamaError(r) {
  const d = r && r.data;
  if (d && typeof d.error === 'string' && d.error.trim()) return d.error.trim();
  if (d && d.error && typeof d.error.message === 'string') return d.error.message;
  if (d && typeof d.message === 'string' && d.message.trim()) return d.message.trim();
  if (d && typeof d.raw === 'string' && d.raw.trim()) return d.raw.trim();
  return 'Ollama error ' + (r ? r.status : 'unknown');
}

/* Events are stored in config.json under "events". Never stores the token or translation text. */
function logEvent(type, data) {
  try {
    const cfg = loadConfig();
    const events = Array.isArray(cfg.events) ? cfg.events : [];
    events.push(Object.assign({ at: new Date().toISOString(), type }, data || {}));
    cfg.events = events.slice(-EVENTS_KEEP);
    saveConfig(cfg);
  } catch (e) { /* log is best effort */ }
}

/* Logs a failed API request as an error event. Keeps only path, status and message. */
function logErrorEvent(pathname, status, e, extra) {
  const data = Object.assign({ status: status || 500, reason: errMsg(e).slice(0, 160) }, extra || {});
  if (pathname) data.path = pathname;
  logEvent('error', data);
}

function filterEvents(events, filter) {
  const type = filter && filter.type ? String(filter.type) : '';
  const needle = filter && filter.q ? String(filter.q).trim().toLowerCase() : '';
  let out = Array.isArray(events) ? events.slice() : [];
  if (type) out = out.filter((e) => e && e.type === type);
  if (needle) {
    out = out.filter((e) => e && (String(e.stringId || '') + ' ' + String(e.translationId || '') + ' '
      + String(e.reason || '') + ' ' + String(e.type || '') + ' ' + String(e.path || '') + ' ' + String(e.status || '')).toLowerCase().indexOf(needle) >= 0);
  }
  return out;
}

function readEvents(limit, filter) {
  try {
    const n = Math.max(1, Math.min(Number(limit) || 100, 500));
    const cfg = loadConfig();
    const events = filterEvents(Array.isArray(cfg.events) ? cfg.events : [], filter);
    return events.slice(-n).reverse();
  } catch (e) { return []; }
}

/* Normalizes Crowdin language/file progress into string counts. */
function normalizeProgress(match) {
  const phr = (match && match.phrases) || {};
  const total = Number(phr.total) || 0;
  const translated = Number(phr.translated) || 0;
  const approved = Number(phr.approved) || 0;
  return {
    total,
    translated,
    approved,
    unapproved: Math.max(0, translated - approved),
    untranslated: Math.max(0, total - translated),
    translationProgress: match ? match.translationProgress : null,
    approvalProgress: match ? match.approvalProgress : null,
  };
}

/* OneClient Turkish style guide rules (from the OneClient Turkish Translation Guide). */
const TURKISH_STYLE_GUIDE = [
  'Rules for the Turkish translation (instructions for the translator, do not translate them):',
  '- Context: OneClient has three areas. Launcher: plain, modern desktop style (like Discord or Steam). In-game settings and HUD: keep text short and clear so it does not clip. Client mods and modules: clear for non-technical players, but keep standard Minecraft community terms.',
  '- Length: stay close to the source length; do not exceed the English length by more than 20-25%. Button labels: 1-2 words (Save Changes = Kaydet). Split long sentences into two short sentences.',
  '- Never translate, change, reorder or drop placeholders and formatting codes: %s, %d, %4$d, {0}, {count}, {player}, color/style codes like §a, §l, §r, &c, &o, and escapes like \\n, \\t. Keep case, brackets and position exactly. Do not move a placeholder to the start or end of the sentence; if Turkish word order differs, rephrase around the placeholder so it stays in the same position. Never add a space inside a code (wrong: "§ a"); put the code directly before the formatted text.',
  '- Grammar: use imperative/active verbs for actions (Etkinleştir, Kaydet, Bağlan); use passive/state forms for status (Bağlandı, Devre Dışı).',
  '- Use widely accepted community terms instead of word-for-word literal translation.',
  '- Translate every part of the source. Do not drop action verbs from labels (Show Screen ID = Ekran Kimliğini Göster, not just Ekran Kimliği) and do not add or change the meaning.',
  '- Context-based terms: Enable = Aç (simple toggle switch), Etkinleştir (settings panel/module), İzin ver (permission/option); Disable = Kapat (simple toggle switch), Devre dışı bırak (settings panel/module); Toggle = Aç/Kapat (toggle switch and short action labels), Değiştir, Tetikle (keybind action), Aç/Kapat Ayarları (menu header). Never expand Toggle into "etkinleştir/devre dışı bırak", "Tıklama" or another long phrase; keep it 1-2 words. Example: Toggle statistics HUD = İstatistik HUD Aç/Kapat. Settings = Ayarlar (main launcher navigation), Yapılandırma, Konfigürasyon (specific mod config); Profile = Hesap, Profil (user account), Profil, Düzen (mod preset config); Overlay = Ekran Göstergesi, Bilgi Katmanı; Keybind = Tuş Ataması; HUD = HUD, Ekran Arayüzü; Mod = Mod, Eklenti.',
  '- Standard glossary (use the exact Turkish term, including for plurals and inside phrases; never replace a glossary term with a synonym, loanword or paraphrase. Capes must be Pelerinler/Pelerin, never kostüm): Launch Game = Oyunu Başlat; Waypoints = Yol Noktaları; Keystrokes = Tuş Basımları; Reach Display = Mesafe Göstergesi; Capes = Pelerinler, Pelerin; Chams = Model Vurgulama; Motion Blur = Hareket Bulanıklığı; Fullbright = Gece Görüşü, Parlaklık; Schematic = Şematik; Crosshair = Nişangâh; Freecam = Serbest Kamera; Armor Status = Zırh Durumu; Auto Reconnect = Otomatik Yeniden Bağlanma.',
  '- Final check before you answer: every glossary term uses the exact Turkish term (Capes = Pelerinler); Toggle is Aç/Kapat or Değiştir, never "etkinleştir/devre dışı bırak"; every placeholder stays in the same position and order as the source (Block %4$d damage using a shield = Bir kalkanla %4$d hasarı engelle, the placeholder stays inside the sentence, not at the very start); no English word is left untranslated.',
].join('\n');

/* Placeholders, format codes and escapes that must stay identical in a translation. */
function extractProtectedTokens(s) {
  const str = String(s || '');
  const out = [];
  const re = /%(?:\d+\$)?[sdif]|\{[A-Za-z0-9_.:-]*\}|[§&][0-9a-fk-orA-FK-OR]|\\[nt]/g;
  let m;
  while ((m = re.exec(str))) out.push(m[0]);
  return out;
}

/* Short-lived GET cache for Crowdin reads, with in-flight de-duplication. */
const CROWDIN_GET_TTL = 30 * 1000;
const crowdinGetCache = new Map(); // url -> { at, status, data }
const crowdinGetInflight = new Map(); // url -> Promise
function clearCrowdinGetCache() { crowdinGetCache.clear(); }
async function crowdinGet(url, headers, timeoutMs, ttlMs) {
  const ttl = ttlMs === undefined ? CROWDIN_GET_TTL : ttlMs;
  const now = Date.now();
  const hit = crowdinGetCache.get(url);
  if (hit && now - hit.at < ttl) return { status: hit.status, data: hit.data };
  const pending = crowdinGetInflight.get(url);
  if (pending) return pending;
  const p = (async () => {
    try {
      const r = await httpJson('GET', url, headers, null, timeoutMs || CROWDIN_READ_TIMEOUT);
      if (r.status >= 200 && r.status < 300) {
        if (crowdinGetCache.size > 500) crowdinGetCache.clear();
        crowdinGetCache.set(url, { at: Date.now(), status: r.status, data: r.data });
      } else {
        logErrorEvent('/api/crowdin-get', r.status, new Error(crowdinError(r.data, r.status)));
      }
      return r;
    } finally {
      crowdinGetInflight.delete(url);
    }
  })();
  crowdinGetInflight.set(url, p);
  return p;
}

/* Retries a GET once on a timeout or short network error (slow connections). */
function httpJson(method, target, headers, body, timeoutMs) {
  return httpJsonOnce(method, target, headers, body, timeoutMs).catch((e) => {
    const transient = method === 'GET' && /timeout|ETIMEDOUT|ECONNRESET|EAI_AGAIN|socket hang up/i.test(errMsg(e));
    if (!transient) throw e;
    return new Promise((r) => setTimeout(r, 1000))
      .then(() => httpJsonOnce(method, target, headers, body, timeoutMs));
  });
}

function httpJsonOnce(method, target, headers, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(target); } catch (e) { reject(new Error('Invalid URL: ' + target)); return; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') { reject(new Error('Unsupported URL protocol: ' + u.protocol)); return; }
    const lib = u.protocol === 'https:' ? https : http;
    let settled = false;
    const done = (fn, value) => { if (settled) return; settled = true; fn(value); };
    const payload = body === undefined || body === null ? null : (typeof body === 'string' ? body : JSON.stringify(body));
    const opts = {
      method,
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + u.search,
      headers: Object.assign({ 'Content-Type': 'application/json', Accept: 'application/json' }, headers || {}),
    };
    if (payload) opts.headers['Content-Length'] = Buffer.byteLength(payload);
    const MAX_RESPONSE = 20 * 1024 * 1024;
    const req = lib.request(opts, (r) => {
      let d = '';
      r.setEncoding('utf8');
      r.on('data', (c) => {
        d += c;
        if (d.length > MAX_RESPONSE) req.destroy(new Error('Response too large'));
      });
      r.on('error', (e) => done(reject, e));
      r.on('aborted', () => done(reject, new Error('Response aborted')));
      r.on('end', () => {
        let parsed = null;
        try { parsed = d ? JSON.parse(d) : null; } catch (e) { parsed = { raw: d }; }
        done(resolve, { status: r.statusCode, data: parsed, raw: d });
      });
    });
    req.setTimeout(timeoutMs || 300000, () => req.destroy(new Error('Request timeout')));
    req.on('error', (e) => done(reject, e));
    if (payload) req.write(payload);
    req.end();
  });
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        const err = new Error('Request body too large');
        err.status = 413;
        reject(err);
        req.resume();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const count = Math.min(limit, items.length);
  const workers = [];
  for (let i = 0; i < count; i++) {
    workers.push((async () => {
      while (next < items.length) {
        const idx = next++;
        results[idx] = await fn(items[idx], idx);
      }
    })());
  }
  await Promise.all(workers);
  return results;
}

function send(res, status, body, headers) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body == null ? '' : body), 'utf8');
  res.writeHead(status, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': buf.length }, headers || {}));
  res.end(buf);
}

function sendJson(res, status, obj) {
  const buf = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': buf.length,
    'Cache-Control': 'no-store',
  });
  res.end(buf);
}

/* ------------------------------------------------------------------ */
/* Static files (with ETag + gzip cache)                               */
/* ------------------------------------------------------------------ */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = /^(text\/|application\/(javascript|json))/;
const staticCache = new Map(); // filePath -> { mtimeMs, size, etag, data, gz }

async function getStatic(filePath) {
  const stat = await fs.promises.stat(filePath);
  if (!stat.isFile()) return null;
  const cached = staticCache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached;
  const data = await fs.promises.readFile(filePath);
  const entry = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    etag: 'W/"' + stat.size.toString(16) + '-' + stat.mtimeMs.toString(16) + '"',
    data,
    gz: null,
  };
  if (data.length > 1024 && data.length < 5 * 1024 * 1024) entry.gz = zlib.gzipSync(data);
  staticCache.set(filePath, entry);
  return entry;
}

async function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { rel = '/'; }
  if (rel === '/') rel = '/index.html';
  const filePath = path.resolve(PUBLIC, '.' + rel);
  if (filePath !== PUBLIC && !filePath.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
  const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';

  let entry;
  try { entry = await getStatic(filePath); } catch (e) { return send(res, 404, 'Not found'); }
  if (!entry) return send(res, 404, 'Not found');

  const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache', ETag: entry.etag };
  if (req.headers['if-none-match'] === entry.etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  const accept = String(req.headers['accept-encoding'] || '');
  if (entry.gz && COMPRESSIBLE.test(type) && /\bgzip\b/.test(accept)) {
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
    headers['Content-Length'] = entry.gz.length;
    res.writeHead(200, headers);
    return res.end(req.method === 'HEAD' ? undefined : entry.gz);
  }
  headers['Content-Length'] = entry.data.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : entry.data);
}

/* ------------------------------------------------------------------ */
/* Crowdin helpers                                                     */
/* ------------------------------------------------------------------ */

const filesProgressCache = new Map(); // "projectId:language" -> { at, payload }

function unwrap(list) {
  return (Array.isArray(list) ? list : []).map((x) => (x && x.data) ? x.data : x);
}

async function fetchAllFiles(projectId, headers) {
  const all = [];
  const limit = 100;
  let offset = 0;
  while (offset < 10000) {
    const r = await httpJson('GET', `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/files?limit=${limit}&offset=${offset}`, headers);
    if (r.status < 200 || r.status >= 300) {
      const err = new Error('Crowdin error: ' + r.status);
      err.status = r.status;
      err.crowdin = r.data;
      throw err;
    }
    const raw = (r.data && r.data.data) || [];
    all.push(...unwrap(raw));
    if (raw.length < limit) break;
    offset += limit;
  }
  return all;
}

async function fetchFilesWithProgress(projectId, language, headers) {
  const key = projectId + ':' + language;
  const cached = filesProgressCache.get(key);
  if (cached && Date.now() - cached.at < FILE_PROGRESS_TTL) return cached.payload;

  const files = await fetchAllFiles(projectId, headers);
  const items = await mapLimit(files, 8, async (f) => {
    try {
      const pr = await httpJson('GET', `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/files/${encodeURIComponent(f.id)}/languages/progress?limit=200`, headers);
      const raw = (pr.data && pr.data.data) || [];
      const arr = Array.isArray(raw) ? raw : [raw];
      const match = unwrap(arr).find((x) => x && String(x.languageId) === String(language));
      const phr = (match && match.phrases) || {};
      return Object.assign({}, f, {
        progress: match ? {
          translationProgress: match.translationProgress,
          approvalProgress: match.approvalProgress,
          total: Number(phr.total) || 0,
          translated: Number(phr.translated) || 0,
          approved: Number(phr.approved) || 0,
        } : null,
      });
    } catch (e) {
      return Object.assign({}, f, { progress: null });
    }
  });
  const payload = { data: items, total: items.length };
  if (filesProgressCache.size > 50) filesProgressCache.clear();
  filesProgressCache.set(key, { at: Date.now(), payload });
  return payload;
}

/* ------------------------------------------------------------------ */
/* Crowdin write helpers                                               */
/* ------------------------------------------------------------------ */

function crowdinFailure(message, status, details) {
  const err = new Error(message);
  err.status = status || 502;
  err.details = details || {};
  return err;
}

async function crowdinFindTranslations(projectId, language, stringId, headers) {
  const pid = encodeURIComponent(projectId);
  const u = `${CROWDIN_API}/projects/${pid}/languages/${encodeURIComponent(language)}/translations?stringIds=${encodeURIComponent(stringId)}&limit=50`;
  const r = await httpJson('GET', u, headers, null, CROWDIN_READ_TIMEOUT);
  if (r.status < 200 || r.status >= 300) {
    throw crowdinFailure('Crowdin ceviri sorgusu basarisiz: ' + crowdinError(r.data, r.status), r.status, r.data);
  }
  const raw = (r.data && r.data.data) || [];
  return raw.map((x) => (x && x.data) ? x.data : x)
    .filter((x) => x && x.translationId != null && String(x.stringId) === String(stringId));
}

async function crowdinGetMe(headers) {
  const r = await crowdinGet(CROWDIN_API + '/user', headers, CROWDIN_READ_TIMEOUT, 5 * 60 * 1000);
  if (r.status < 200 || r.status >= 300) return null;
  const me = (r.data && r.data.data) ? r.data.data : r.data;
  return (me && me.id != null) ? me : null;
}

async function crowdinUpdateTranslation(projectId, translationId, text, headers) {
  const pid = encodeURIComponent(projectId);
  const body = [{ op: 'replace', path: '/' + encodeURIComponent(translationId), value: { text } }];
  const r = await httpJson('PATCH', `${CROWDIN_API}/projects/${pid}/translations`, headers, body, CROWDIN_WRITE_TIMEOUT);
  if (r.status < 200 || r.status >= 300) {
    throw crowdinFailure('Crowdin guncelleme hatasi: ' + crowdinError(r.data, r.status), r.status, r.data);
  }
  return r.data;
}

/* Pure decision for a write request. Kept separate so it can be tested without Crowdin. */
function planWriteDecision(existing, text, meId, replace) {
  const list = Array.isArray(existing) ? existing : [];
  if (!list.length) return { action: 'create' };
  const same = list.find((x) => x.text === text);
  if (same) return { action: 'skip', unchanged: true, translationId: same.translationId };
  if (!replace) return { action: 'skip', unchanged: false, translationId: list[0].translationId };
  if (meId == null) return { action: 'error', status: 502, message: 'Crowdin kullanici bilgisi alinamadi' };
  const mine = list.find((x) => x.user && Number(x.user.id) === Number(meId));
  if (!mine) return { action: 'error', status: 409, message: 'Bu stringi baska bir kullanici cevirmis; degistirilmez' };
  return { action: 'update', translationId: mine.translationId };
}

async function crowdinWriteTranslation(projectId, language, stringId, text, headers, opts) {
  const pid = encodeURIComponent(projectId);
  const replace = !!(opts && opts.replace);
  const create = () => httpJson('POST', `${CROWDIN_API}/projects/${pid}/translations`, headers, { stringId: Number(stringId), languageId: language, text }, CROWDIN_WRITE_TIMEOUT);

  const existing = await crowdinFindTranslations(projectId, language, stringId, headers);
  let meId = null;
  if (replace && existing.length && !existing.some((x) => x.text === text)) {
    const me = await crowdinGetMe(headers);
    meId = me ? me.id : null;
  }
  const decision = planWriteDecision(existing, text, meId, replace);
  if (decision.action === 'skip') {
    return { ok: true, skipped: true, unchanged: decision.unchanged, translationId: decision.translationId };
  }
  if (decision.action === 'error') {
    throw crowdinFailure(decision.message, decision.status, {});
  }
  if (decision.action === 'update') {
    await crowdinUpdateTranslation(projectId, decision.translationId, text, headers);
    return { ok: true, updated: true, translationId: decision.translationId };
  }

  const r = await create();
  if (r.status < 200 || r.status >= 300) {
    const msg = crowdinError(r.data, r.status);
    // A translation appeared after our lookup: do not replace it.
    if (/exist|duplicate|already|same/i.test(msg)) {
      const again = await crowdinFindTranslations(projectId, language, stringId, headers);
      if (again.length) {
        return { ok: true, skipped: true, unchanged: again.some((x) => x.text === text), translationId: again[0].translationId };
      }
    }
    throw crowdinFailure('Crowdin yazma hatasi: ' + crowdinError(r.data, r.status), r.status, r.data);
  }

  const created = (r.data && r.data.data) ? r.data.data : r.data;
  let translationId = null;
  if (created && created.id != null) translationId = created.id;
  if (translationId == null && created && created.translationId != null) translationId = created.translationId;
  return { ok: true, translationId, created: true };
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

async function handleApi(req, res, parsed) {
  const pathname = parsed.pathname;
  const q = parsed.searchParams;
  let json = {};
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    // Block cross-site form/fetch requests to this local server.
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (!ct.startsWith('application/json')) {
      return sendJson(res, 415, { error: 'Content-Type must be application/json' });
    }
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try { originHost = new URL(origin).host; } catch (e) { originHost = ''; }
      if (!originHost || originHost !== req.headers.host) {
        return sendJson(res, 403, { error: 'Cross-origin request blocked' });
      }
    }
    const raw = await readBody(req, MAX_BODY);
    if (raw && raw.trim()) {
      try { json = JSON.parse(raw) || {}; } catch (e) { return sendJson(res, 400, { error: 'invalid JSON body' }); }
    }
  }

  const cfg = loadConfig();
  const tokenInfo = getCrowdinTokenInfo(cfg);
  const token = tokenInfo.token;
  const ollamaUrl = trimSlash(cfg.ollamaUrl || DEFAULT_OLLAMA);
  const crowHeaders = token ? { Authorization: 'Bearer ' + token } : {};
  const needToken = () => { sendJson(res, 400, { error: 'Crowdin token missing' }); return false; };

  /* --- health / meta --- */
  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
  }

  if (pathname === '/api/version' && req.method === 'GET') {
    let commit = null;
    let version = null;
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
      version = pkg.version || null;
      commit = pkg.commit || null;
    } catch (e) { /* ignore */ }
    return sendJson(res, 200, { version, commit });
  }

  if (pathname === '/api/status' && req.method === 'GET') {
    const cfg = loadConfig();
    const ollamaUrl = trimSlash(cfg.ollamaUrl || DEFAULT_OLLAMA);
    let ollamaOk = false;
    try {
      const r = await httpJson('GET', ollamaUrl + '/api/tags', {}, null, 5000);
      ollamaOk = r.status === 200;
    } catch (e) { /* ignore */ }
    const tokenInfo = getCrowdinTokenInfo(cfg);
    let crowdinOk = false;
    if (tokenInfo.token) {
      try {
        const r = await httpJson('GET', CROWDIN_API + '/user', { Authorization: 'Bearer ' + tokenInfo.token }, null, 10000);
        crowdinOk = r.status >= 200 && r.status < 300;
      } catch (e) { /* ignore */ }
    }
    return sendJson(res, 200, {
      server: { status: 'ok', uptime: process.uptime() },
      ollama: { ok: ollamaOk, url: ollamaUrl },
      crowdin: { ok: crowdinOk, tokenSet: !!tokenInfo.token },
    });
  }

  if (pathname === '/api/update' && req.method === 'POST') {
    const { execFile } = require('child_process');
    try {
      const result = await new Promise((resolve) => {
        execFile('node', ['start.js', '--update-only'], { cwd: ROOT, timeout: 300000, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
          if (err) {
            resolve({ ok: false, code: err.code || 1, stdout: stdout || '', stderr: stderr || '', error: errMsg(err) });
          } else {
            resolve({ ok: true, code: 0, stdout: stdout || '', stderr: stderr || '' });
          }
        });
      });
      return sendJson(res, 200, result);
    } catch (e) {
      return sendJson(res, 500, { error: errMsg(e) });
    }
  }


  if (pathname === '/api/languages' && req.method === 'GET') {
    return sendJson(res, 200, { languages: SUPPORTED_LANGS });
  }

  if (pathname === '/api/cache/clear' && req.method === 'POST') {
    clearCrowdinGetCache();
    filesProgressCache.clear();
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/events' && req.method === 'GET') {
    return sendJson(res, 200, { events: readEvents(q.get('limit'), { type: q.get('type'), q: q.get('q') }) });
  }

  /* --- config --- */
  if (pathname === '/api/config' && req.method === 'GET') {
    const masked = token ? String(token).slice(0, 6) + '...' + String(token).slice(-4) : '';
    return sendJson(res, 200, {
      crowdinTokenSet: !!token,
      crowdinTokenStatus: tokenInfo.status,
      crowdinTokenMasked: masked,
      ollamaUrl: cfg.ollamaUrl || DEFAULT_OLLAMA,
      model: cfg.model || DEFAULT_MODEL,
      targetLang: cfg.targetLang || '',
      glossary: cfg.glossary || '',
      projects: PROJECTS,
    });
  }

  if (pathname === '/api/config' && req.method === 'POST') {
    const changed = applyConfigUpdate(cfg, json);
    if (changed.token || changed.lang) {
      clearCrowdinGetCache();
      filesProgressCache.clear();
    }
    saveConfig(cfg);
    return sendJson(res, 200, { ok: true });
  }

  /* --- Ollama --- */
  if (pathname === '/api/test/ollama' && req.method === 'POST') {
    const ou = trimSlash(json.ollamaUrl || cfg.ollamaUrl || DEFAULT_OLLAMA);
    try {
      const r = await httpJson('GET', ou + '/api/tags', {}, null, 10000);
      return sendJson(res, 200, { ok: r.status === 200, status: r.status, data: r.data });
    } catch (e) {
      return sendJson(res, 502, { ok: false, error: 'Ollama baglanti hatasi: ' + errMsg(e) });
    }
  }

  if (pathname === '/api/models' && req.method === 'GET') {
    try {
      const r = await httpJson('GET', ollamaUrl + '/api/tags', {}, null, 15000);
      if (r.status !== 200) return sendJson(res, 502, { error: 'Ollama baglanti hatasi: ' + ollamaError(r) });
      const models = (r.data && Array.isArray(r.data.models)) ? r.data.models.map((m) => m.name || m) : [];
      return sendJson(res, 200, { ok: true, models, data: r.data });
    } catch (e) {
      return sendJson(res, 502, { error: 'Ollama baglanti hatasi: ' + errMsg(e) });
    }
  }

  if (pathname === '/api/models/pull' && req.method === 'POST') {
    const model = String(json.model || '').trim();
    if (!model) return sendJson(res, 400, { error: 'model required' });
    try {
      const r = await httpJson('POST', ollamaUrl + '/api/pull', {}, { name: model, stream: false }, 30 * 60 * 1000);
      const ok = r.status >= 200 && r.status < 300;
      if (!ok) return sendJson(res, 200, { ok: false, status: r.status, error: ollamaError(r), data: r.data, model });
      return sendJson(res, 200, { ok: true, status: r.status, data: r.data, model });
    } catch (e) {
      return sendJson(res, 502, { error: 'Ollama baglanti hatasi: ' + errMsg(e) });
    }
  }

  if (pathname === '/api/models' && req.method === 'DELETE') {
    const model = String(json.model || '').trim();
    if (!model) return sendJson(res, 400, { error: 'model required' });
    try {
      const r = await httpJson('DELETE', ollamaUrl + '/api/delete', {}, { name: model }, 30000);
      const ok = r.status >= 200 && r.status < 300;
      if (!ok) return sendJson(res, 200, { ok: false, status: r.status, error: ollamaError(r), data: r.data, model });
      return sendJson(res, 200, { ok: true, status: r.status, data: r.data, model });
    } catch (e) {
      return sendJson(res, 502, { error: 'Ollama baglanti hatasi: ' + errMsg(e) });
    }
  }

  /* --- Crowdin: projects --- */
  if (pathname === '/api/myProjects' && req.method === 'GET') {
    if (!token) return needToken();
    const r = await crowdinGet(CROWDIN_API + '/projects?limit=100', crowHeaders, CROWDIN_READ_TIMEOUT, 60 * 1000);
    return sendJson(res, r.status, r.data || { data: [] });
  }

  if (pathname === '/api/test/crowdin' && req.method === 'POST') {
    const t = json.crowdinToken || token;
    if (!t) return sendJson(res, 400, { error: 'Crowdin token missing' });
    const projectId = json.projectId || PROJECTS[0].id;
    const r = await httpJson('GET', `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}`, { Authorization: 'Bearer ' + t }, null, 30000);
    return sendJson(res, 200, { ok: r.status >= 200 && r.status < 300, status: r.status, data: r.data });
  }

  /* --- Crowdin: strings --- */
  if (pathname === '/api/strings' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const limit = q.get('limit') || '100';
    const offset = q.get('offset') || '0';
    let u = `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/strings?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;
    const fileId = q.get('fileId');
    if (fileId) u += '&fileId=' + encodeURIComponent(fileId);
    if (q.get('filter')) u += '&filter=' + encodeURIComponent(q.get('filter'));
    if (q.get('scope')) u += '&scope=' + encodeURIComponent(q.get('scope'));
    const r = await crowdinGet(u, crowHeaders, CROWDIN_READ_TIMEOUT);
    return sendJson(res, r.status, r.data || { data: [] });
  }

  if (pathname === '/api/approvals' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const language = q.get('language') || cfg.targetLang || 'tr';
    const limit = q.get('limit') || '500';
    const offset = q.get('offset') || '0';
    const u = `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/approvals?languageId=${encodeURIComponent(language)}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;
    const r = await crowdinGet(u, crowHeaders, CROWDIN_READ_TIMEOUT);
    return sendJson(res, r.status, r.data || { data: [] });
  }

  if (pathname === '/api/translated' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const language = q.get('language') || cfg.targetLang || 'tr';
    const limit = q.get('limit') || '500';
    const offset = q.get('offset') || '0';
    const u = `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/languages/${encodeURIComponent(language)}/translations?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;
    const r = await crowdinGet(u, crowHeaders, CROWDIN_READ_TIMEOUT);
    return sendJson(res, r.status, r.data || { data: [] });
  }

  if (pathname === '/api/existing' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    const stringId = q.get('stringId');
    const language = q.get('language') || cfg.targetLang || 'tr';
    if (!projectId || !stringId) return sendJson(res, 400, { error: 'projectId and stringId required' });
    if (!Number.isInteger(Number(projectId)) || !Number.isInteger(Number(stringId))) {
      return sendJson(res, 400, { error: 'projectId and stringId must be integers' });
    }
    try {
      const results = await Promise.all([
        crowdinFindTranslations(projectId, language, stringId, crowHeaders),
        crowdinGetMe(crowHeaders),
      ]);
      const existing = results[0];
      const me = results[1];
      const translations = existing.map((x) => ({
        translationId: x.translationId,
        text: x.text,
        userId: x.user ? x.user.id : null,
        username: x.user ? (x.user.username || x.user.fullName || '') : '',
        fullName: x.user ? (x.user.fullName || '') : '',
        isMine: !!(x.user && me && Number(x.user.id) === Number(me.id)),
        createdAt: x.createdAt || null,
      }));
      return sendJson(res, 200, {
        translations,
        me: me ? { id: me.id, username: me.username || '' } : null,
      });
    } catch (e) {
      const st = e.status || 502;
      if (st >= 500) logErrorEvent(pathname, st, e);
      return sendJson(res, st, { error: errMsg(e), details: e.details || {} });
    }
  }

  /* --- Crowdin: files & progress --- */
  if (pathname === '/api/files' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const limit = q.get('limit') || '50';
    const offset = q.get('offset') || '0';
    const u = `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/files?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;
    const r = await crowdinGet(u, crowHeaders, CROWDIN_READ_TIMEOUT);
    return sendJson(res, r.status, r.data || { data: [] });
  }

  if (pathname === '/api/progress' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const language = q.get('language') || cfg.targetLang || 'tr';
    const u = `${CROWDIN_API}/projects/${encodeURIComponent(projectId)}/languages/progress?languageIds=${encodeURIComponent(language)}`;
    const r = await crowdinGet(u, crowHeaders, CROWDIN_READ_TIMEOUT, 60 * 1000);
    if (r.status < 200 || r.status >= 300) return sendJson(res, r.status, r.data || { error: 'Crowdin error ' + r.status });
    const raw = (r.data && r.data.data) || [];
    const match = raw.map((x) => (x && x.data) ? x.data : x).find((x) => x && String(x.languageId) === String(language));
    if (!match) return sendJson(res, 404, { error: 'language progress not found' });
    const p = normalizeProgress(match);
    return sendJson(res, 200, Object.assign({ languageId: match.languageId }, p));
  }

  if (pathname === '/api/filesWithProgress' && req.method === 'GET') {
    if (!token) return needToken();
    const projectId = q.get('projectId');
    if (!projectId) return sendJson(res, 400, { error: 'projectId required' });
    const language = q.get('language') || cfg.targetLang || 'tr';
    try {
      const payload = await fetchFilesWithProgress(projectId, language, crowHeaders);
      return sendJson(res, 200, payload);
    } catch (e) {
      const st = e.status || 502;
      if (st >= 500) logErrorEvent(pathname, st, e);
      return sendJson(res, st, { error: errMsg(e), data: [] });
    }
  }


  /* --- Translation --- */
  if (pathname === '/api/translate' && req.method === 'POST') {
    const text = String(json.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'text required' });
    const model = cfg.model || DEFAULT_MODEL;
    const targetLang = cfg.targetLang || 'tr';
    const existing = String(json.existingTranslation || '').trim();
    const rejected = !!json.rejected;
    const avoid = Array.isArray(json.avoid)
      ? json.avoid.map((x) => String(x || '').trim()).filter(Boolean)
      : [];
    const targetName = LANG_NAMES[targetLang] || targetLang;
    const repeat = rejected || avoid.length > 0;
    const styleGuide = targetLang === 'tr' ? TURKISH_STYLE_GUIDE : '';
    const tokens = extractProtectedTokens(text);
    const tokenKey = tokens.slice().sort().join('\u0001');
    const tokensMatch = (value) => extractProtectedTokens(value).sort().join('\u0001') === tokenKey;
    const sourceBraces = tokens.filter((t) => t[0] === '{');
    const restoreBraces = (value) => {
      if (!sourceBraces.length) return value;
      const found = value.match(/\{[^{}\s]*\}/g) || [];
      if (found.length !== sourceBraces.length) return value;
      let i = 0;
      return value.replace(/\{[^{}\s]*\}/g, () => sourceBraces[i++]);
    };
    let basePrompt = 'You are a professional translator. Translate the English text below into ' + targetName + ' (' + targetLang + '). Return ONLY the translated text, nothing else, no explanations, no quotes.';
    if (styleGuide) basePrompt += '\n\n' + styleGuide;
    if (!repeat && existing) {
      basePrompt += '\n\nAn existing translation is: "' + existing + '". Produce a DIFFERENT translation that conveys the same meaning but uses different wording/phrasing. Return ONLY the new translated text.';
    }
    const glossaryText = String(cfg.glossary || '').trim();
    if (glossaryText) {
      basePrompt += '\n\nProject glossary. For each English term, always use the given translation exactly (keep the term in other places unchanged):\n' + glossaryText;
    }
    const looksLikeEcho = (value) => {
      const low = value.toLowerCase();
      if (!value) return true;
      if (/translate the following|only the translated text|return only|denetçi|denetci|önceki çeviri|onceki ceviri|bu çevirilerden|reddetti\b/.test(low)) return true;
      if (value.length > 400 && /\n/.test(value)) return true;
      if (value.length > Math.max(200, text.length * 6)) return true;
      return false;
    };
    try {
      let tr = '';
      let lastBad = '';
      let failReason = 'echo';
      for (let attempt = 0; attempt < 3; attempt++) {
        let attemptPrompt = basePrompt;
        if (attempt > 0 && tokens.length) {
          attemptPrompt += '\n\nIMPORTANT: Keep these protected tokens exactly as they are, in the same order: ' + tokens.join(' ');
        }
        attemptPrompt += '\n\nEnglish text to translate:\n' + text;
        const opts = { model, prompt: attemptPrompt, stream: false, keep_alive: '30m' };
        if (repeat) {
          opts.options = {
            temperature: 0.9,
            top_p: 0.95,
            repeat_penalty: 1.1,
            seed: Math.floor(Math.random() * 2147483647),
          };
        }
        const r = await httpJson('POST', ollamaUrl + '/api/generate', {}, opts, 10 * 60 * 1000);
        if (!r.data) return sendJson(res, 502, { error: 'Ollama yanit vermedi' });
        if (r.data.error) return sendJson(res, 502, { error: 'Ollama hatasi: ' + r.data.error });
        tr = r.data.response ? r.data.response.trim() : '';
        tr = restoreBraces(tr);
        if (looksLikeEcho(tr)) { lastBad = tr; failReason = 'echo'; continue; }
        if (!tokensMatch(tr)) { lastBad = tr; failReason = 'tokens'; continue; }
        return sendJson(res, 200, { translation: tr, model });
      }
      return sendJson(res, 502, {
        error: failReason === 'tokens' ? 'Model korumali yer tutuculari korumadi' : 'Model gecerli bir ceviri uretmedi',
        translation: lastBad,
      });
    } catch (e) {
      console.error('Translate error:', errMsg(e));
      logErrorEvent(pathname, 502, e);
      return sendJson(res, 502, { error: 'Ollama baglanti hatasi: ' + errMsg(e) });
    }
  }

  if (pathname === '/api/write' && req.method === 'POST') {
    if (!token) return needToken();
    const projectId = json.projectId;
    const stringId = json.stringId;
    const language = json.language || cfg.targetLang || 'tr';
    const text = (json.text === undefined || json.text === null) ? '' : String(json.text);
    if (!projectId || !stringId) return sendJson(res, 400, { error: 'projectId and stringId required' });
    if (!Number.isInteger(Number(projectId)) || Number(projectId) <= 0) return sendJson(res, 400, { error: 'projectId must be a positive integer' });
    if (!Number.isInteger(Number(stringId)) || Number(stringId) <= 0) return sendJson(res, 400, { error: 'stringId must be a positive integer' });
    if (!/^[A-Za-z-]{2,10}$/.test(String(language))) return sendJson(res, 400, { error: 'invalid language' });
    if (!text.trim()) return sendJson(res, 400, { error: 'text required' });
    const eventBase = { projectId: Number(projectId), stringId: Number(stringId), language };
    try {
      const result = await crowdinWriteTranslation(projectId, language, stringId, text, crowHeaders, { replace: json.replace === true });
      clearCrowdinGetCache();
      logEvent(result.skipped ? 'skip' : (result.updated ? 'update' : 'write'),
        Object.assign({ translationId: result.translationId == null ? null : result.translationId }, eventBase));
      return sendJson(res, 200, result);
    } catch (e) {
      logEvent('error', Object.assign({ status: e.status || 502, reason: errMsg(e).slice(0, 160) }, eventBase));
      return sendJson(res, e.status || 502, { error: errMsg(e), details: e.details || {} });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
}

/* ------------------------------------------------------------------ */
/* Server                                                              */
/* ------------------------------------------------------------------ */

const server = http.createServer(async (req, res) => {
  let parsed;
  try { parsed = new URL(req.url, 'http://localhost'); } catch (e) { return send(res, 400, 'Bad request'); }

  if (parsed.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, parsed);
    } catch (e) {
      const status = (e && Number.isInteger(e.status)) ? e.status : 500;
      console.error('API error:', req.method, parsed.pathname, errMsg(e));
      if (parsed.pathname !== '/api/write') logErrorEvent(parsed.pathname, status, e);
      if (!res.headersSent) sendJson(res, status, { error: errMsg(e) });
      else res.end();
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  serveStatic(req, res, parsed.pathname).catch((e) => {
    console.error('Static error:', errMsg(e));
    if (!res.headersSent) send(res, 500, 'Internal error');
  });
});

server.on('clientError', (err, socket) => { socket.destroy(); });
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error('Port ' + PORT + ' is already in use. Stop the other process or set PORT.');
  else console.error('Server error:', errMsg(e));
  process.exit(1);
});

function startServer() {
migrateTokenEncryption();

  server.listen(PORT, HOST, () => {
    console.log('Server running on:');
    console.log('  Local:   http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT);
    if (HOST === '0.0.0.0') {
      const ifs = os.networkInterfaces();
      for (const name of Object.keys(ifs)) {
        for (const i of ifs[name] || []) {
          if (i.family === 'IPv4' && !i.internal) {
            console.log('  Network: http://' + i.address + ':' + PORT);
            break;
          }
        }
      }
    }
  });
}

/* ---------------- updater ---------------- */

const PRESERVED = new Set(['config.json', 'secret.key', '.git', 'node_modules']);
const REQUIRED_FILES = ['start.js', 'package.json', 'public/index.html'];
const MAX_TARBALL_BYTES = 50 * 1024 * 1024;
const MAX_EXTRACTED_BYTES = 150 * 1024 * 1024;

const SOURCES = [
  {
    name: 'GitHub',
    commitUrl: 'https://api.github.com/repos/ceo-SSS/crowdin-translator-by-ollama/commits/main',
    tarballUrl: 'https://codeload.github.com/ceo-SSS/crowdin-translator-by-ollama/tar.gz/refs/heads/main',
  },
  {
    name: 'GitLab',
    commitUrl: 'https://gitlab.com/api/v4/projects/ceo_SSS%2Fcrowdin-translator-by-ollama/repository/commits/main',
    tarballUrl: 'https://gitlab.com/api/v4/projects/ceo_SSS%2Fcrowdin-translator-by-ollama/repository/archive.tar.gz?sha=main',
  },
];

function log(msg) { console.log('[update] ' + msg); }

/* ---------------- tar.gz reading ---------------- */

function cString(buf, start, len) {
  const slice = buf.subarray(start, start + len);
  const zero = slice.indexOf(0);
  return slice.subarray(0, zero === -1 ? slice.length : zero).toString('utf8');
}

function tarSize(buf, start) {
  // Base-256 encoding has the high bit of the first byte set.
  if (buf[start] & 0x80) {
    let n = 0;
    for (let i = 1; i < 12; i++) n = n * 256 + buf[start + i];
    return Number.isSafeInteger(n) ? n : NaN;
  }
  const raw = cString(buf, start, 12).trim();
  return raw ? parseInt(raw, 8) : 0;
}

function parsePax(buf) {
  const out = {};
  const text = buf.toString('utf8');
  let i = 0;
  while (i < text.length) {
    const sp = text.indexOf(' ', i);
    if (sp === -1) break;
    const len = parseInt(text.slice(i, sp), 10);
    if (!Number.isFinite(len) || len <= 0) break;
    const line = text.slice(sp + 1, i + len).replace(/\n$/, '');
    const eq = line.indexOf('=');
    if (eq > 0) out[line.slice(0, eq)] = line.slice(eq + 1);
    i += len;
  }
  return out;
}

// Parse a tar buffer into entries: { path, type, data }.
function parseTar(buf) {
  const entries = [];
  let off = 0;
  let nextLongName = null;
  let nextPax = null;
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512);
    if (header.every((b) => b === 0)) break;
    const size = tarSize(header, 124);
    if (!Number.isFinite(size) || size < 0) throw new Error('corrupt archive: invalid entry size');
    const type = String.fromCharCode(header[156] || 0x30);
    const dataStart = off + 512;
    const dataEnd = dataStart + size;
    if (dataEnd > buf.length) throw new Error('corrupt archive: entry past end');
    const data = buf.subarray(dataStart, dataEnd);
    const pax = nextPax;
    let name = cString(header, 0, 100);
    const prefix = cString(header, 345, 155);
    if (prefix) name = prefix + '/' + name;
    if (nextLongName) name = nextLongName;
    if (pax && pax.path) name = pax.path;
    off = dataStart + Math.ceil(size / 512) * 512;

    if (type === 'x') { nextPax = parsePax(data); continue; }
    if (type === 'g') { continue; }
    if (type === 'L') { nextLongName = cString(data, 0, data.length); continue; }
    if (type === 'K') { continue; }
    nextLongName = null;
    nextPax = null;
    if (type === '0' || type === '\0' || type === '5') {
      entries.push({ path: name, type: type === '5' ? 'dir' : 'file', data });
    }
  }
  return entries;
}

function safeJoin(base, rel) {
  const target = path.resolve(base, rel);
  const baseResolved = path.resolve(base);
  if (target !== baseResolved && !target.startsWith(baseResolved + path.sep)) return null;
  return target;
}

// Extract a .tar.gz buffer into destDir. The top folder of the archive is
// stripped. Unsafe paths (absolute, ..) and links are skipped.
function extractTarGz(tarGz, destDir) {
  const tar = zlib.gunzipSync(tarGz, { maxOutputLength: MAX_EXTRACTED_BYTES });
  const entries = parseTar(tar);
  let files = 0;
  for (const e of entries) {
    const parts = e.path.replace(/\\/g, '/').split('/').filter((p) => p !== '' && p !== '.');
    if (parts.length < 2) continue;
    parts.shift(); // top-level archive folder
    const target = safeJoin(destDir, parts.join('/'));
    if (!target) continue;
    if (e.type === 'dir') {
      fs.mkdirSync(target, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, e.data);
      files++;
    }
  }
  return files;
}

/* ---------------- network ---------------- */

async function fetchWithTimeout(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'crowdin-translator-by-ollama-updater' } });
  } finally {
    clearTimeout(timer);
  }
}

async function getRemoteCommit(url) {
  try {
    const res = await fetchWithTimeout(url, 20000);
    if (!res.ok) return null;
    const data = await res.json();
    return (data && (data.sha || data.id)) || null;
  } catch (e) {
    return null;
  }
}

async function downloadTarball(url) {
  const res = await fetchWithTimeout(url, 120000);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_TARBALL_BYTES) throw new Error('archive too large');
  if (!res.body) throw new Error('empty download');
  const chunks = [];
  let total = 0;
  const reader = res.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_TARBALL_BYTES) {
      try { await reader.cancel(); } catch (e) { /* ignore */ }
      throw new Error('archive too large');
    }
    chunks.push(Buffer.from(value));
  }
  if (!total) throw new Error('empty download');
  return Buffer.concat(chunks, total);
}

/* ---------------- local files ---------------- */

function getLocalCommit() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).commit || null;
  } catch (e) {
    return null;
  }
}

function writeState(commit) {
  try {
    const p = path.join(ROOT, 'package.json');
    let raw = fs.readFileSync(p, 'utf8');
    if (/"commit"\s*:/.test(raw)) {
      raw = raw.replace(/"commit"\s*:\s*"[^"]*"/, '"commit": ' + JSON.stringify(commit));
    } else {
      raw = raw.replace(/"version"\s*:\s*"[^"]*"/, '"version": "1.0.0",\n  "commit": ' + JSON.stringify(commit));
    }
    fs.writeFileSync(p, raw);
  } catch (e) { /* ignore */ }
}

function copyEntry(src, dest, name) {
  if (PRESERVED.has(name)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const child of fs.readdirSync(src)) {
      copyEntry(path.join(src, child), path.join(dest, child), child);
    }
  } else if (st.isFile()) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// Copy the unpacked app files over the current folder.
function applyFiles(srcDir) {
  for (const name of fs.readdirSync(srcDir)) {
    copyEntry(path.join(srcDir, name), path.join(ROOT, name), name);
  }
}

// Remove files and folders in destDir that are not in srcDir. Top-level names
// in `preserved` are kept. Returns the number of removed entries.
function pruneOld(srcDir, destDir, preserved) {
  const keep = preserved || new Set();
  let removed = 0;
  for (const name of fs.readdirSync(destDir)) {
    if (keep.has(name)) continue;
    const dest = path.join(destDir, name);
    const src = path.join(srcDir, name);
    if (!fs.existsSync(src)) {
      fs.rmSync(dest, { recursive: true, force: true });
      removed++;
      continue;
    }
    const destSt = fs.lstatSync(dest);
    const srcSt = fs.statSync(src);
    if (destSt.isDirectory() && srcSt.isDirectory()) {
      removed += pruneOld(src, dest, null);
    }
  }
  return removed;
}

function checkExtracted(dir) {
  return REQUIRED_FILES.every((f) => fs.existsSync(path.join(dir, f)));
}

/* ---------------- main ---------------- */

async function runUpdate() {
  const localCommit = getLocalCommit();

  let remoteCommit = null;
  let source = null;
  for (const s of SOURCES) {
    const c = await getRemoteCommit(s.commitUrl);
    if (c && /^[0-9a-f]{7,64}$/i.test(c)) { remoteCommit = c; source = s; break; }
  }

  if (!remoteCommit) {
    log('Could not reach GitHub or GitLab. No files changed.');
        return { ok: false };
  }

  if (localCommit && localCommit === remoteCommit) {
    log('Already up to date (' + remoteCommit.slice(0, 7) + ').');
    return { ok: true, upToDate: true };
  }

  log('New version found: ' + remoteCommit.slice(0, 7) + (localCommit ? ' (was ' + localCommit.slice(0, 7) + ')' : ''));

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'crowdin-translator-update-'));
  const unpackDir = path.join(tmpRoot, 'app');
  fs.mkdirSync(unpackDir, { recursive: true });

  try {
    let downloaded = false;
    let lastError = null;
    const order = source ? [source, ...SOURCES.filter((s) => s !== source)] : SOURCES;
    for (const s of order) {
      try {
        log('Downloading from ' + s.name + '...');
        const buf = await downloadTarball(s.tarballUrl);
        const count = extractTarGz(buf, unpackDir);
        if (!count || !checkExtracted(unpackDir)) throw new Error('archive does not contain the app files');
        downloaded = true;
        log('Downloaded from ' + s.name + '.');
        break;
      } catch (e) {
        lastError = e;
        log('Failed on ' + s.name + ': ' + (e && e.message ? e.message : e));
        fs.rmSync(unpackDir, { recursive: true, force: true });
        fs.mkdirSync(unpackDir, { recursive: true });
      }
    }

    if (!downloaded) {
      log('Update failed: ' + (lastError && lastError.message ? lastError.message : 'download error') + '. No files changed.');
            return { ok: false };
    }

    applyFiles(unpackDir);
    const removed = pruneOld(unpackDir, ROOT, PRESERVED);
    writeState(remoteCommit);
    log('Update complete. Removed ' + removed + ' old file(s). Files in config.json and secret.key are kept.');
    return { ok: true, updated: true, removed };
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

/* ---------------- start / update entry ---------------- */

if (require.main === module) {
  (async () => {
    if (process.argv.includes('--update-only')) {
      let res;
      try { res = await runUpdate(); } catch (e) { log('Update failed: ' + (e && e.message ? e.message : e) + '. No files changed.'); res = { ok: false }; }
      process.exitCode = res && res.ok ? 0 : 1;
      return;
    }
    try { await runUpdate(); } catch (e) { log('Update failed: ' + (e && e.message ? e.message : e) + '. Continuing with current files.'); }
    startServer();
  })();
}

module.exports = {
  server,
  planWriteDecision,
  encryptToken,
  decryptToken,
  applyConfigUpdate,
  normalizeProgress,
  filterEvents,
  ollamaError,
  parseTar,
  extractTarGz,
  safeJoin,
  checkExtracted,
  pruneOld,
  runUpdate,
};
