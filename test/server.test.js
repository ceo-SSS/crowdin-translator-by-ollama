'use strict';

const test = require('node:test');
const { before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

// Keep tests away from the real config.json and secret.key.
const TEST_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-server-test-'));
const TEST_CONFIG = path.join(TEST_DIR, 'config.json');
process.env.CONFIG_FILE = TEST_CONFIG;
process.env.KEY_FILE = path.join(TEST_DIR, 'secret.key');

let server, encryptToken, decryptToken, applyConfigUpdate, normalizeProgress, filterEvents, ollamaError, planWriteDecision;
let extractTarGz, checkExtracted, pruneOld;

const KEY = crypto.createHash('sha256').update('test-key').digest();

test('token encryption round-trip', () => {
  const enc = encryptToken('secret-token-123', KEY);
  assert.match(enc, /^v1:/);
  assert.ok(!enc.includes('secret-token-123'));
  assert.equal(decryptToken(enc, KEY), 'secret-token-123');
});

test('encryption uses a fresh IV every time', () => {
  const a = encryptToken('same', KEY);
  const b = encryptToken('same', KEY);
  assert.notEqual(a, b);
  assert.equal(decryptToken(a, KEY), 'same');
  assert.equal(decryptToken(b, KEY), 'same');
});

test('tampered or wrong-key ciphertext is rejected', () => {
  const enc = encryptToken('secret-token-123', KEY);
  const parts = enc.split(':');
  const bad = [parts[0], parts[1], parts[2], Buffer.from('x').toString('base64')].join(':');
  assert.equal(decryptToken(bad, KEY), '');
  const otherKey = crypto.createHash('sha256').update('other-key').digest();
  assert.equal(decryptToken(enc, otherKey), '');
  assert.equal(decryptToken('not-a-token', KEY), '');
});

test('config update: token is encrypted, never stored as plaintext', () => {
  const cfg = {};
  const changed = applyConfigUpdate(cfg, { crowdinToken: 'cw-token-xyz', targetLang: 'tr' }, KEY);
  assert.deepEqual(changed, { token: true, lang: true });
  assert.equal(cfg.crowdinToken, undefined);
  assert.match(cfg.crowdinTokenEnc, /^v1:/);
  assert.equal(decryptToken(cfg.crowdinTokenEnc, KEY), 'cw-token-xyz');
  assert.equal(cfg.targetLang, 'tr');
});

test('config update: other settings, trimming and clearing token', () => {
  const cfg = {};
  applyConfigUpdate(cfg, {
    ollamaUrl: 'http://localhost:11434/',
    model: '  translategemma:4b  ',
    glossary: '  Capes = Pelerinler  ',
    targetLang: ' tr ',
  });
  assert.equal(cfg.ollamaUrl, 'http://localhost:11434');
  assert.equal(cfg.model, 'translategemma:4b');
  assert.equal(cfg.glossary, 'Capes = Pelerinler');
  assert.equal(cfg.targetLang, 'tr');

  applyConfigUpdate(cfg, { crowdinToken: 'abc' }, KEY);
  assert.ok(cfg.crowdinTokenEnc);
  const changed = applyConfigUpdate(cfg, { crowdinToken: '' }, KEY);
  assert.equal(changed.token, true);
  assert.equal(cfg.crowdinTokenEnc, undefined);
  assert.equal(cfg.crowdinToken, undefined);

  // Empty model falls back to the default, empty glossary is cleared.
  applyConfigUpdate(cfg, { model: '', glossary: '   ' });
  assert.equal(cfg.model, 'translategemma:4b');
  assert.equal(cfg.glossary, '');
});

test('config update: unrelated fields are kept and unknown fields ignored', () => {
  const cfg = { events: [{ type: 'write' }], crowdinTokenEnc: 'v1:x:y:z' };
  applyConfigUpdate(cfg, { model: 'm2' });
  assert.deepEqual(cfg.events, [{ type: 'write' }]);
  assert.equal(cfg.crowdinTokenEnc, 'v1:x:y:z');
  applyConfigUpdate(cfg, { somethingUnknown: true });
  assert.equal(cfg.somethingUnknown, undefined);
});

test('progress normalizer computes counts and handles gaps', () => {
  const p = normalizeProgress({
    phrases: { total: 126, translated: 120, approved: 112 },
    translationProgress: 94,
    approvalProgress: 84,
  });
  assert.deepEqual(p, {
    total: 126,
    translated: 120,
    approved: 112,
    unapproved: 8,
    untranslated: 6,
    translationProgress: 94,
    approvalProgress: 84,
  });

  assert.deepEqual(normalizeProgress(null), {
    total: 0,
    translated: 0,
    approved: 0,
    unapproved: 0,
    untranslated: 0,
    translationProgress: null,
    approvalProgress: null,
  });

  // Approved can never be larger than translated in the result.
  const weird = normalizeProgress({ phrases: { total: 10, translated: 5, approved: 7 } });
  assert.equal(weird.unapproved, 0);
  assert.equal(weird.untranslated, 5);
});

test('event filter by type, query and combined', () => {
  const events = [
    { type: 'skip', stringId: 905, translationId: 190991 },
    { type: 'error', status: 409, stringId: 1, reason: 'Baska kullanici' },
    { type: 'write', stringId: 42, translationId: 5001 },
  ];
  assert.equal(filterEvents(events, {}).length, 3);
  assert.deepEqual(filterEvents(events, { type: 'skip' }).map((e) => e.stringId), [905]);
  assert.deepEqual(filterEvents(events, { type: 'error' }).map((e) => e.stringId), [1]);
  assert.deepEqual(filterEvents(events, { q: '905' }).map((e) => e.type), ['skip']);
  assert.deepEqual(filterEvents(events, { q: '5001' }).map((e) => e.type), ['write']);
  assert.deepEqual(filterEvents(events, { q: 'kullanici' }).map((e) => e.type), ['error']);
  assert.equal(filterEvents(events, { type: 'skip', q: '905' }).length, 1);
  assert.equal(filterEvents(events, { type: 'write', q: '905' }).length, 0);
  assert.equal(filterEvents(null, {}).length, 0);
});

test('Ollama error message extraction', () => {
  assert.equal(ollamaError({ status: 404, data: { error: "model 'x' not found" } }), "model 'x' not found");
  assert.equal(ollamaError({ status: 405, data: { raw: '405 method not allowed' } }), '405 method not allowed');
  assert.equal(ollamaError({ status: 500, data: { error: { message: 'nested' } } }), 'nested');
  assert.equal(ollamaError({ status: 502, data: null }), 'Ollama error 502');
  assert.equal(ollamaError(null), 'Ollama error unknown');
});

/* ---------------- write decision ---------------- */

const mine = (id, text) => ({ translationId: id, text, user: { id: 7, username: 'me' } });
const other = (id, text) => ({ translationId: id, text, user: { id: 9, username: 'other' } });

test('no existing translation -> create', () => {
  assert.deepEqual(planWriteDecision([], 'Merhaba', 7, false), { action: 'create' });
});

test('existing translation with same text -> skip unchanged, even with replace', () => {
  const r = planWriteDecision([other(10, 'Merhaba')], 'Merhaba', 7, true);
  assert.equal(r.action, 'skip');
  assert.equal(r.unchanged, true);
  assert.equal(r.translationId, 10);
});

test('existing translation, no replace -> skip and keep it', () => {
  const r = planWriteDecision([mine(11, 'Eski')], 'Yeni', 7, false);
  assert.equal(r.action, 'skip');
  assert.equal(r.unchanged, false);
  assert.equal(r.translationId, 11);
});

test('own translation with replace -> update that translation', () => {
  const r = planWriteDecision([mine(11, 'Eski')], 'Yeni', 7, true);
  assert.deepEqual(r, { action: 'update', translationId: 11 });
});

test('another user translation with replace -> refuse 409', () => {
  const r = planWriteDecision([other(12, 'Eski')], 'Yeni', 7, true);
  assert.equal(r.action, 'error');
  assert.equal(r.status, 409);
});

test('replace without current user id -> error 502', () => {
  const r = planWriteDecision([mine(11, 'Eski')], 'Yeni', null, true);
  assert.equal(r.action, 'error');
  assert.equal(r.status, 502);
});

test('several translations: update only the one owned by current user', () => {
  const r = planWriteDecision([other(20, 'A'), mine(21, 'B')], 'Yeni', 7, true);
  assert.deepEqual(r, { action: 'update', translationId: 21 });
});

/* ---------------- HTTP endpoints ---------------- */

let base;
let mockServer;
let mockUrl;
let mockRequests = [];
let mockTranslations = [];
let mockCreated = [];

before(async () => {
  mockServer = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const u = new URL(req.url, 'http://localhost');
      let body = null;
      try { body = raw ? JSON.parse(raw) : null; } catch (e) { body = null; }
      mockRequests.push({ method: req.method, path: u.pathname, body });
      const reply = (obj) => {
        const buf = Buffer.from(JSON.stringify(obj));
        res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': buf.length });
        res.end(buf);
      };
      if (u.pathname === '/api/generate' && req.method === 'POST') {
        if (body && body.model === 'fail-model') return reply({ error: 'model not found' });
        return reply({ response: 'Merhaba dünya' });
      }
      if (u.pathname === '/api/v2/user' && req.method === 'GET') {
        return reply({ data: { id: 7, username: 'me' } });
      }
      if (u.pathname.endsWith('/translations') && req.method === 'GET') {
        return reply({ data: mockTranslations.map((tr) => ({ data: tr })) });
      }
      if (u.pathname.endsWith('/translations') && req.method === 'POST') {
        mockCreated.push(body);
        return reply({ data: { id: 555 } });
      }
      if (u.pathname.endsWith('/translations') && req.method === 'PATCH') {
        return reply({ data: { ok: true } });
      }
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end('{"error":"not found"}');
    });
  });
  await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
  const mockBase = 'http://127.0.0.1:' + mockServer.address().port;
  mockUrl = mockBase;
  process.env.CROWDIN_API_BASE = mockBase + '/api/v2';

  const mod = require('../start.js');
  server = mod.server;
  encryptToken = mod.encryptToken;
  decryptToken = mod.decryptToken;
  applyConfigUpdate = mod.applyConfigUpdate;
  normalizeProgress = mod.normalizeProgress;
  filterEvents = mod.filterEvents;
  ollamaError = mod.ollamaError;
  planWriteDecision = mod.planWriteDecision;
  extractTarGz = mod.extractTarGz;
  checkExtracted = mod.checkExtracted;
  pruneOld = mod.pruneOld;

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await new Promise((resolve) => mockServer.close(resolve));
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
});

function request(urlPath, method, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? null : JSON.stringify(body);
    const opts = { method: method || 'GET', headers: {} };
    if (payload !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request(base + urlPath, opts, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: text }));
    });
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

test('GET /api/health returns status ok', async () => {
  const r = await request('/api/health');
  assert.equal(r.status, 200);
  const data = JSON.parse(r.body);
  assert.equal(data.status, 'ok');
});

test('GET /api/languages returns the supported language list', async () => {
  const r = await request('/api/languages');
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /application\/json/);
  const data = JSON.parse(r.body);
  assert.ok(Array.isArray(data.languages));
  assert.equal(data.languages.length, 61);
  for (const l of data.languages) assert.ok(l.id && l.name);
  const tr = data.languages.find((l) => l.id === 'tr');
  assert.ok(tr && tr.name);
});

test('POST on /api/languages is rejected with 404', async () => {
  const r = await request('/api/languages', 'POST', {});
  assert.equal(r.status, 404);
});

test('GET /api/config returns safe defaults when config is empty', async () => {
  const r = await request('/api/config');
  assert.equal(r.status, 200);
  const data = JSON.parse(r.body);
  assert.equal(data.crowdinTokenSet, false);
  assert.equal(data.crowdinTokenStatus, 'missing');
  assert.equal(data.targetLang, '');
  assert.equal(data.glossary, '');
  assert.ok(data.ollamaUrl);
  assert.ok(data.model);
  assert.ok(Array.isArray(data.projects));
  assert.ok(!('crowdinToken' in data));
  assert.ok(!('crowdinTokenEnc' in data));
});

test('POST /api/config saves settings and encrypts the token', async () => {
  const r = await request('/api/config', 'POST', {
    crowdinToken: 'cw-secret-token',
    targetLang: 'tr',
    model: 'test-model',
    ollamaUrl: mockUrl,
    glossary: '  Caps = Kasketler  ',
  });
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.body), { ok: true });

  const g = await request('/api/config');
  const data = JSON.parse(g.body);
  assert.equal(data.crowdinTokenSet, true);
  assert.equal(data.crowdinTokenStatus, 'ok');
  assert.equal(data.targetLang, 'tr');
  assert.equal(data.model, 'test-model');
  assert.equal(data.ollamaUrl, mockUrl);
  assert.equal(data.glossary, 'Caps = Kasketler');
  assert.ok(data.crowdinTokenMasked.startsWith('cw-sec'));
  assert.ok(!g.body.includes('cw-secret-token'));

  const raw = fs.readFileSync(TEST_CONFIG, 'utf8');
  assert.ok(!raw.includes('cw-secret-token'));
  assert.match(JSON.parse(raw).crowdinTokenEnc, /^v1:/);
  // The real project config, when present, must not be touched by tests.
  let realRaw = '';
  try { realRaw = fs.readFileSync(path.join(__dirname, '..', 'config.json'), 'utf8'); } catch (e) { /* no local config */ }
  if (realRaw) assert.ok(!realRaw.includes('cw-secret-token'));
});

test('POST /api/config rejects invalid JSON', async () => {
  const r = await new Promise((resolve, reject) => {
    const req = http.request(base + '/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: text }));
    });
    req.on('error', reject);
    req.end('{not json');
  });
  assert.equal(r.status, 400);
  assert.ok(JSON.parse(r.body).error);
});

test('API rejects non-JSON and cross-origin POST requests', async () => {
  const rawPost = (headers, body) => new Promise((resolve, reject) => {
    const req = http.request(base + '/api/config', { method: 'POST', headers }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: text }));
    });
    req.on('error', reject);
    req.end(body);
  });
  const textPlain = await rawPost({ 'Content-Type': 'text/plain' }, '{"targetLang":"tr"}');
  assert.equal(textPlain.status, 415);
  const cross = await rawPost({ 'Content-Type': 'application/json', Origin: 'http://evil.example' }, '{}');
  assert.equal(cross.status, 403);
  const same = await rawPost({ 'Content-Type': 'application/json', Origin: base }, '{}');
  assert.equal(same.status, 200);
});

test('POST /api/translate needs text and calls Ollama', async () => {
  const bad = await request('/api/translate', 'POST', { text: '   ' });
  assert.equal(bad.status, 400);
  assert.ok(JSON.parse(bad.body).error);

  mockRequests = [];
  const r = await request('/api/translate', 'POST', { text: 'Hello world' });
  assert.equal(r.status, 200);
  const data = JSON.parse(r.body);
  assert.equal(data.translation, 'Merhaba dünya');
  assert.equal(data.model, 'test-model');

  const call = mockRequests.find((x) => x.path === '/api/generate');
  assert.ok(call);
  assert.equal(call.body.model, 'test-model');
  assert.match(call.body.prompt, /Hello world/);
  assert.match(call.body.prompt, /Turkish/);
  assert.equal(call.body.stream, false);
});

test('POST /api/translate returns 502 when Ollama reports an error', async () => {
  await request('/api/config', 'POST', { model: 'fail-model' });
  const r = await request('/api/translate', 'POST', { text: 'Hello world' });
  assert.equal(r.status, 502);
  assert.match(JSON.parse(r.body).error, /model not found/);
  await request('/api/config', 'POST', { model: 'test-model' });
});

test('POST /api/write validates input', async () => {
  const cases = [
    [{}, 400],
    [{ projectId: 1 }, 400],
    [{ projectId: 'abc', stringId: 2, text: 'x' }, 400],
    [{ projectId: 1, stringId: 2, language: 'bad lang!', text: 'x' }, 400],
    [{ projectId: 1, stringId: 2, language: 'tr', text: '   ' }, 400],
  ];
  for (const [body, status] of cases) {
    const r = await request('/api/write', 'POST', body);
    assert.equal(r.status, status, JSON.stringify(body));
    assert.ok(JSON.parse(r.body).error);
  }
});

test('POST /api/write creates a translation and logs a write event', async () => {
  mockTranslations = [];
  mockCreated = [];
  mockRequests = [];
  const r = await request('/api/write', 'POST', { projectId: 1, stringId: 2, language: 'tr', text: 'Merhaba dünya' });
  assert.equal(r.status, 200);
  assert.deepEqual(JSON.parse(r.body), { ok: true, translationId: 555, created: true });

  const createCall = mockRequests.find((x) => x.method === 'POST' && x.path.endsWith('/translations'));
  assert.ok(createCall);
  assert.deepEqual(createCall.body, { stringId: 2, languageId: 'tr', text: 'Merhaba dünya' });

  const cfg = JSON.parse(fs.readFileSync(TEST_CONFIG, 'utf8'));
  const last = cfg.events[cfg.events.length - 1];
  assert.equal(last.type, 'write');
  assert.equal(last.stringId, 2);
  assert.equal(last.language, 'tr');
});

test('POST /api/write skips when the same translation already exists', async () => {
  mockTranslations = [{ translationId: 77, stringId: 2, text: 'Merhaba dünya', user: { id: 7, username: 'me' } }];
  mockCreated = [];
  const r = await request('/api/write', 'POST', { projectId: 1, stringId: 2, language: 'tr', text: 'Merhaba dünya' });
  assert.equal(r.status, 200);
  const data = JSON.parse(r.body);
  assert.equal(data.ok, true);
  assert.equal(data.skipped, true);
  assert.equal(data.unchanged, true);
  assert.equal(data.translationId, 77);
  assert.equal(mockCreated.length, 0);
});

test('POST /api/write refuses to replace another user translation', async () => {
  mockTranslations = [{ translationId: 88, stringId: 2, text: 'Eski', user: { id: 9, username: 'other' } }];
  mockCreated = [];
  const r = await request('/api/write', 'POST', { projectId: 1, stringId: 2, language: 'tr', text: 'Yeni', replace: true });
  assert.equal(r.status, 409);
  assert.ok(JSON.parse(r.body).error);
  assert.equal(mockCreated.length, 0);
});

test('POST /api/write needs a Crowdin token', async () => {
  await request('/api/config', 'POST', { crowdinToken: '' });
  const r = await request('/api/write', 'POST', { projectId: 1, stringId: 2, language: 'tr', text: 'Merhaba' });
  assert.equal(r.status, 400);
  assert.match(JSON.parse(r.body).error, /token/i);
});

test('GET /api/version returns version info from package.json', async () => {
  const r = await request('/api/version');
  assert.equal(r.status, 200);
  const data = JSON.parse(r.body);
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(data.version, pkg.version);
});

test('GET / serves the main page', async () => {
  const r = await request('/');
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/html/);
  assert.match(r.body, /Crowdin Translator/);
});

test('POST on a static file is rejected with 405', async () => {
  const r = await request('/index.html', 'POST');
  assert.equal(r.status, 405);
});

test('unknown API path returns 404 JSON', async () => {
  const r = await request('/api/does-not-exist');
  assert.equal(r.status, 404);
  assert.match(r.headers['content-type'], /application\/json/);
  assert.ok(JSON.parse(r.body).error);
});

test('static path traversal outside public/ is forbidden', async () => {
  const r = await request('/..%2fpackage.json');
  assert.equal(r.status, 403);
});

/* ---------------- updater archive handling ---------------- */

function tarHeader(name, size) {
  const h = Buffer.alloc(512);
  h.write(name, 0, 100, 'utf8');
  h.write('0000644\0', 100);
  h.write('0000000\0', 108);
  h.write('0000000\0', 116);
  h.write(size.toString(8).padStart(11, '0') + '\0', 124);
  h.write('00000000000\0', 136);
  h.write('        ', 148);
  h.write('0', 156);
  h.write('ustar\0', 257);
  h.write('00', 263);
  let sum = 0;
  for (const b of h) sum += b;
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  return h;
}

function buildTarGz(entries) {
  const parts = [];
  for (const [name, content] of entries) {
    const data = Buffer.from(content);
    parts.push(tarHeader(name, data.length), data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) parts.push(Buffer.alloc(pad));
  }
  parts.push(Buffer.alloc(1024));
  return zlib.gzipSync(Buffer.concat(parts));
}

test('update: tarball is extracted with the top folder stripped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-test-'));
  try {
    const tgz = buildTarGz([
      ['repo-main/package.json', '{"version":"1.0.0"}'],
      ['repo-main/start.js', '// start'],
      ['repo-main/public/index.html', '<html></html>'],
      ['repo-main/config.json', '{}'],
    ]);
    const count = extractTarGz(tgz, dir);
    assert.equal(count, 4);
    assert.equal(fs.readFileSync(path.join(dir, 'start.js'), 'utf8'), '// start');
    assert.equal(fs.readFileSync(path.join(dir, 'public', 'index.html'), 'utf8'), '<html></html>');
    assert.ok(fs.existsSync(path.join(dir, 'config.json')));
    assert.equal(checkExtracted(dir), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('update: unsafe archive paths are skipped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-test-'));
  try {
    const tgz = buildTarGz([
      ['repo-main/../../evil.txt', 'bad'],
      ['repo-main//abs/../evil2.txt', 'bad'],
      ['repo-main/good.txt', 'ok'],
    ]);
    extractTarGz(tgz, dir);
    assert.equal(fs.readFileSync(path.join(dir, 'good.txt'), 'utf8'), 'ok');
    assert.ok(!fs.existsSync(path.join(os.tmpdir(), 'evil.txt')));
    assert.ok(!fs.existsSync(path.join(path.dirname(dir), 'evil.txt')));
    assert.equal(checkExtracted(dir), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('update: corrupt archive is rejected', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-test-'));
  try {
    assert.throws(() => extractTarGz(Buffer.from('not a tarball'), dir));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('update: archive entry with invalid size is rejected', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-test-'));
  try {
    const h = tarHeader('repo-main/x.txt', 0);
    h.write('zzzzzzzzzzz\0', 124, 12, 'utf8');
    const tgz = zlib.gzipSync(Buffer.concat([h, Buffer.alloc(1024)]));
    assert.throws(() => extractTarGz(tgz, dir), /invalid entry size/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('update: old files are removed but config.json and secret.key are kept', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-test-'));
  const src = path.join(base, 'new');
  const dest = path.join(base, 'app');
  try {
    fs.mkdirSync(path.join(src, 'public'), { recursive: true });
    fs.mkdirSync(path.join(src, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(src, 'server.js'), 'new');
    fs.writeFileSync(path.join(src, 'public', 'index.html'), 'new');
    fs.writeFileSync(path.join(src, 'docs', 'kept.md'), 'new');

    fs.mkdirSync(path.join(dest, 'public'), { recursive: true });
    fs.mkdirSync(path.join(dest, 'docs'), { recursive: true });
    fs.mkdirSync(path.join(dest, 'old-folder'), { recursive: true });
    fs.writeFileSync(path.join(dest, 'server.js'), 'new');
    fs.writeFileSync(path.join(dest, 'public', 'index.html'), 'new');
    fs.writeFileSync(path.join(dest, 'public', 'old.js'), 'old');
    fs.writeFileSync(path.join(dest, 'docs', 'kept.md'), 'new');
    fs.writeFileSync(path.join(dest, 'docs', 'old.md'), 'old');
    fs.writeFileSync(path.join(dest, 'old-folder', 'x.txt'), 'old');
    fs.writeFileSync(path.join(dest, 'old-root.txt'), 'old');
    fs.writeFileSync(path.join(dest, 'config.json'), '{"local":true}');
    fs.writeFileSync(path.join(dest, 'secret.key'), 'key');

    const preserved = new Set(['config.json', 'secret.key']);
    const removed = pruneOld(src, dest, preserved);

    assert.equal(removed, 4);
    assert.ok(!fs.existsSync(path.join(dest, 'old-root.txt')));
    assert.ok(!fs.existsSync(path.join(dest, 'old-folder')));
    assert.ok(!fs.existsSync(path.join(dest, 'public', 'old.js')));
    assert.ok(!fs.existsSync(path.join(dest, 'docs', 'old.md')));
    assert.equal(fs.readFileSync(path.join(dest, 'docs', 'kept.md'), 'utf8'), 'new');
    assert.equal(fs.readFileSync(path.join(dest, 'config.json'), 'utf8'), '{"local":true}');
    assert.equal(fs.readFileSync(path.join(dest, 'secret.key'), 'utf8'), 'key');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
