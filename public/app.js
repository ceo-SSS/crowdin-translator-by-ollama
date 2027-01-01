/* Crowdin Translator by Ollama — main page logic */
(function () {
  'use strict';

  var LANGS = [];

  var LANG = 'tr';
  function t(key) { return window.trText(LANG, key); }

  var state = {
    cfg: {},
    projects: [],
    project: null,
    files: [],
    fileId: null,
    offset: 0,
    limit: 50,
    total: 0,
    hasMore: false,
    strings: [],
    approvedIds: new Set(),
    translatedIds: new Set(),
    approvalsLoaded: false,
    pending: new Map(),
    selected: null,
    mode: 'untranslated',
    running: false,
    stopRequested: false,
    seq: 0,
    fileSeq: 0,
    pool: [],
    poolOff: 0,
    poolDone: false,
    poolKey: '',
  };

  /* ---------------- API helpers ---------------- */

  function stringText(s) {
    if (typeof s.text === 'string') return s.text;
    if (s.text && (s.text.other || s.text.one)) return s.text.other || s.text.one;
    return s.text ? JSON.stringify(s.text) : '';
  }

  function isTranslatable(src) {
    var s = String(src || '').trim();
    if (s.length < 2) return false;
    if (!/[\p{L}]/u.test(s)) return false;
    if (/^https?:\/\//i.test(s)) return false;
    if (/^[\d\s\p{P}]+$/u.test(s)) return false;
    if (/^\{[^}]*\}$/.test(s) || /^%[sd]$/.test(s)) return false;
    return true;
  }

  /* ---------------- Pending (localStorage) ---------------- */

  function pendingKey() { return 'pendingReviews_' + (state.project ? state.project.id : 'none'); }

  function itemLang(x) { return x.language || LANG; }

  function readPendingList() {
    try { return JSON.parse(localStorage.getItem(pendingKey()) || '[]') || []; } catch (e) { return []; }
  }

  function writePendingList(list) {
    try { localStorage.setItem(pendingKey(), JSON.stringify(list)); } catch (e) { /* quota */ }
  }

  function loadPending() {
    state.pending = new Map();
    if (!state.project) return;
    readPendingList().forEach(function (p) {
      if (p && p.stringId != null && itemLang(p) === LANG) state.pending.set(Number(p.stringId), p);
    });
  }

  function storePending(stringId, source, translation) {
    var id = Number(stringId);
    var list = readPendingList();
    var item = { stringId: id, source: source, translation: translation, language: LANG, createdAt: Date.now() };
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].stringId) === id && itemLang(list[i]) === LANG) { idx = i; break; }
    }
    if (idx >= 0) list[idx] = item; else list.push(item);
    writePendingList(list);
    state.pending.set(id, item);
    state.translatedIds.add(id);
    updatePendingBadge();
  }

  function removePending(stringId) {
    var id = Number(stringId);
    var list = readPendingList().filter(function (x) {
      return !(Number(x.stringId) === id && itemLang(x) === LANG);
    });
    writePendingList(list);
    state.pending.delete(id);
    updatePendingBadge();
  }

  function updatePendingBadge() {
    var el = $('pendingBadge');
    if (el) el.textContent = String(state.pending.size);
  }

  /* ---------------- Header / config ---------------- */

  function setConn(kind, text) {
    var el = $('connStatus');
    el.classList.remove('ok', 'err');
    if (kind) el.classList.add(kind);
    $('connText').textContent = text;
  }

  function fillLangSelect(sel, current) {
    sel.innerHTML = '';
    LANGS.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l.id;
      o.textContent = l.name + ' (' + l.id + ')';
      if (l.id === current) o.selected = true;
      sel.appendChild(o);
    });
    if (current) sel.value = current;
  }

  function mapLimit(items, limit, fn) {
    var out = new Array(items.length);
    var next = 0;
    var workers = [];
    var count = Math.min(limit, items.length);
    for (var i = 0; i < count; i++) {
      workers.push((async function () {
        while (next < items.length) {
          var idx = next++;
          out[idx] = await fn(items[idx], idx);
        }
      })());
    }
    return Promise.all(workers).then(function () { return out; });
  }

  function applyLangToUI() {
    LANG = state.cfg.targetLang || 'tr';
    document.documentElement.lang = LANG;
    window.applyI18n(LANG);
    var badge = $('titleBadge');
    if (badge) badge.textContent = LANG + ' ' + t('badge_suffix');
    var tm = $('tokenMasked');
    var tst = state.cfg.crowdinTokenStatus;
    if (tst === 'ok') {
      tm.textContent = '✓ ' + t('token_connected') + ': ' + state.cfg.crowdinTokenMasked;
      tm.className = 'hint ok-text';
    } else if (tst === 'unreadable') {
      tm.textContent = '✕ ' + t('token_unreadable_short');
      tm.className = 'hint err-text';
    } else {
      tm.textContent = '✕ ' + t('token_not_set') + ' (' + t('not_connected') + ')';
      tm.className = 'hint err-text';
    }
    if (!state.project) $('projectTitle').textContent = t('select_project');
    if (!state.project) $('fileList').innerHTML = '<div class="hint">' + esc(t('no_project')) + '</div>';
    if (state.cfg.crowdinTokenStatus === 'unreadable') setConn('err', t('token_unreadable_short'));
    else if (state.cfg.crowdinTokenStatus === 'missing') setConn('err', t('token_missing_short'));
    else if (LANG) setConn('ok', t('ready'));
  }

  async function loadConfig() {
    state.cfg = await api('/api/config');
    $('cfgOllama').value = state.cfg.ollamaUrl || '';
    $('cfgModel').value = state.cfg.model || '';
    $('cfgGlossary').value = state.cfg.glossary || '';
    fillLangSelect($('cfgLang'), state.cfg.targetLang || '');
    applyLangToUI();
    loadPending();
    updatePendingBadge();
    await loadProjects();
    if (!state.cfg.targetLang) showLangModal();
    else if (state.cfg.crowdinTokenStatus !== 'ok') showTokenModal();
  }

  async function refreshAfterSave() {
    var prevLang = LANG;
    state.cfg = await api('/api/config');
    fillLangSelect($('cfgLang'), state.cfg.targetLang || '');
    if ($('cfgGlossary').value !== (state.cfg.glossary || '')) $('cfgGlossary').value = state.cfg.glossary || '';
    applyLangToUI();
    var newLang = state.cfg.targetLang || 'tr';
    await loadProjects();
    if (newLang !== prevLang && state.project) {
      state.approvalsLoaded = false;
      state.approvedIds = new Set();
      state.translatedIds = new Set();
      state.files = [];
      loadPending();
      updatePendingBadge();
      renderStrings();
      await Promise.all([loadFiles(), refreshStrings()]);
    }
  }

  function showLangModal() {
    if ($('langModal')) return;
    var m = document.createElement('div');
    m.id = 'langModal';
    m.className = 'modal';
    m.innerHTML = '<div class="modal-card" style="max-width:440px" role="dialog" aria-modal="true">'
      + '<div class="modal-head"><h2>' + esc(t('target_lang')) + '</h2></div>'
      + '<p class="hint" style="margin:0 0 12px">' + esc(t('lang_hint')) + '</p>'
      + '<div class="field"><label for="langModalSelect">' + esc(t('target_lang')) + '</label>'
      + '<select id="langModalSelect"></select></div>'
      + '<div class="toolbar" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn primary" id="btnLangModalSave">' + esc(t('save')) + '</button></div>'
      + '</div>';
    document.body.appendChild(m);
    fillLangSelect(m.querySelector('#langModalSelect'), '');

    m.querySelector('#btnLangModalSave').onclick = async function () {
      try {
        await post('/api/config', { targetLang: m.querySelector('#langModalSelect').value });
        m.remove();
        await loadConfig();
      } catch (e) { alert(t('error_label') + ': ' + e.message); }
    };
  }

  function showTokenModal() {
    if ($('tokenModal')) return;
    var status = state.cfg.crowdinTokenStatus;
    var warnKind = status === 'unreadable' ? 'unreadable' : 'missing';
    var warnText = warnKind === 'unreadable' ? t('token_unreadable_hint') : t('token_missing_hint');
    var warnColor = warnKind === 'unreadable' ? '#fca5a5' : '#fcd34d';
    var warnBorder = warnKind === 'unreadable' ? 'rgba(252,165,165,.55)' : 'rgba(252,211,77,.55)';
    var m = document.createElement('div');
    m.id = 'tokenModal';
    m.className = 'modal';
    m.innerHTML = '<div class="modal-card" style="max-width:440px" role="dialog" aria-modal="true">'
      + '<div class="modal-head"><h2>' + esc(t('crowdin_token')) + '</h2></div>'
      + '<div class="box" style="margin:0 0 12px;border-color:' + warnBorder + ';color:' + warnColor + ';font-weight:600">' + esc(warnText) + '</div>'
      + '<div class="field"><label for="tokenModalInput">' + esc(t('crowdin_token')) + '</label>'
      + '<input id="tokenModalInput" type="password" autocomplete="off" placeholder="' + esc(t('token_placeholder')) + '" /></div>'
      + '<div class="toolbar" style="justify-content:flex-end;margin-top:16px">'
      + '<button type="button" class="btn sm" id="btnTokenModalLater">' + esc(t('later')) + '</button>'
      + '<button type="button" class="btn primary" id="btnTokenModalSave">' + esc(t('save')) + '</button></div>'
      + '</div>';
    document.body.appendChild(m);
    var input = m.querySelector('#tokenModalInput');
    m.querySelector('#btnTokenModalLater').onclick = function () { m.remove(); };
    m.querySelector('#btnTokenModalSave').onclick = async function () {
      var val = input.value.trim();
      if (!val) { input.focus(); return; }
      try {
        await post('/api/config', { crowdinToken: val });
        m.remove();
        await loadConfig();
      } catch (e) { alert(t('error_label') + ': ' + e.message); }
    };
  }

  /* ---------------- Projects ---------------- */

  async function loadProjects() {
    if (!state.cfg.crowdinTokenSet) { state.projects = []; renderProjects(); return; }
    try {
      var data = await api('/api/myProjects');
      var raw = (data && data.data) || [];
      state.projects = raw.map(function (x) { return (x && x.data) ? x.data : x; })
        .map(function (p) { return { id: p.id, name: p.name, identifier: p.identifier || p.name }; });
    } catch (e) { state.projects = []; }
    renderProjects();
  }

  function renderProjects() {
    var box = $('projectList');
    if (!state.projects.length) {
      box.innerHTML = '<div class="hint" style="padding:4px 2px">' + esc(t('project_empty')) + '</div>';
      return;
    }
    var q = $('projectSearch').value.trim().toLowerCase();
    var list = state.projects.filter(function (p) {
      return !q || (p.name + ' ' + (p.identifier || '')).toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) { box.innerHTML = '<div class="hint">—</div>'; return; }
    box.innerHTML = list.map(function (p) {
      var active = state.project && state.project.id === p.id ? ' active' : '';
      return '<button type="button" class="project-item' + active + '" data-pid="' + esc(p.id) + '">'
        + '<span class="ellipsis">' + esc(p.name) + '</span><span class="sid">#' + esc(p.id) + '</span></button>';
    }).join('');
  }

  function updateProjectUI() {
    var mt = $('modeToolbar');
    var pt = $('pagerToolbar');
    var pt2 = $('pagerToolbar2');
    if (state.project) {
      if (mt) mt.classList.remove('hidden');
      if (pt) pt.classList.remove('hidden');
      if (pt2) pt2.classList.remove('hidden');
    } else {
      if (mt) mt.classList.add('hidden');
      if (pt) pt.classList.add('hidden');
      if (pt2) pt2.classList.add('hidden');
    }
  }

  async function selectProject(p) {
    state.project = p;
    state.fileId = null;
    state.files = [];
    state.offset = 0;
    state.strings = [];
    state.total = 0;
    state.hasMore = false;
    state.selected = null;
    state.approvedIds = new Set();
    state.translatedIds = new Set();
    state.approvalsLoaded = false;
    state.pending = new Map();
    state.pool = [];
    state.poolOff = 0;
    state.poolDone = false;
    state.poolKey = '';
    state.mode = 'untranslated';
    $('modeTabs').querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mode === 'untranslated');
    });
    $('projectTitle').textContent = p.name;
    $('projectTitle').removeAttribute('data-i18n');
    $('projectSub').textContent = '#' + p.id;
    $('selectedFileLabel').textContent = '';
    $('fileStats').textContent = '';
    $('fileSearch').value = '';
    hideDetail();
    renderProjects();
    loadPending();
    updatePendingBadge();
    updateProjectUI();
    $('fileList').innerHTML = '<div class="hint">' + esc(t('loading')) + '</div>';
    $('list').innerHTML = '<div class="empty">' + esc(t('strings_loading')) + '</div>';
    $('projectStats').textContent = '';
    syncResumeUI();
    await Promise.all([loadFiles(), refreshStrings()]);
  }

  /* ---------------- Project progress summary ---------------- */

  async function loadProgress() {
    var el = $('projectStats');
    if (!el) return;
    if (!state.project) { el.textContent = ''; return; }
    var projId = state.project.id;
    var lang = LANG;
    try {
      var p = await api('/api/progress?projectId=' + encodeURIComponent(projId) + '&language=' + encodeURIComponent(lang));
      if (!state.project || state.project.id !== projId || lang !== LANG) return;
      el.textContent = t('stats_translated') + ' ' + p.translated + '/' + p.total
        + ' · ' + t('stats_unapproved') + ' ' + p.unapproved
        + ' · ' + t('stats_untranslated') + ' ' + p.untranslated
        + ' · ' + t('stats_approved_pct') + ' %' + p.approvalProgress;
    } catch (e) { el.textContent = ''; }
  }

  /* ---------------- Bulk job persistence ---------------- */

  function jobItemsKey(pid, lang) { return 'translateJobItems_' + pid + '_' + lang; }
  function jobMetaKey(pid, lang) { return 'translateJob_' + pid + '_' + lang; }

  function readJob(pid, lang) {
    try {
      var meta = JSON.parse(localStorage.getItem(jobMetaKey(pid, lang)) || 'null');
      if (!meta) return null;
      var items = JSON.parse(localStorage.getItem(jobItemsKey(pid, lang)) || '[]');
      if (!Array.isArray(items) || !items.length || meta.next >= items.length) return null;
      return { items: items, next: meta.next || 0, done: meta.done || 0, skipped: meta.skipped || 0, failed: meta.failed || 0 };
    } catch (e) { return null; }
  }

  function saveJob(pid, lang, job) {
    try {
      localStorage.setItem(jobItemsKey(pid, lang), JSON.stringify(job.items));
      localStorage.setItem(jobMetaKey(pid, lang), JSON.stringify({ next: job.next, done: job.done, skipped: job.skipped, failed: job.failed }));
    } catch (e) { /* quota */ }
  }

  function clearJob(pid, lang) {
    try {
      localStorage.removeItem(jobItemsKey(pid, lang));
      localStorage.removeItem(jobMetaKey(pid, lang));
    } catch (e) { /* ignore */ }
  }

  function syncResumeUI() {
    if (state.running) return;
    var job = state.project ? readJob(state.project.id, LANG) : null;
    var wrap = $('progressWrap');
    if (!job) {
      wrap.classList.add('hidden');
      $('btnResume').classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    $('progressBar').style.width = ((job.next / job.items.length) * 100) + '%';
    $('progressText').textContent = t('paused') + ' · ' + job.next + '/' + job.items.length
      + ' · ' + t('completed') + job.done + ' · ' + job.skipped + ' · ' + job.failed;
    $('btnResume').classList.remove('hidden');
    $('btnStop').classList.add('hidden');
  }

  /* ---------------- Files ---------------- */

  async function loadFiles() {
    var box = $('fileList');
    if (!state.project) { box.innerHTML = '<div class="hint">' + esc(t('no_project')) + '</div>'; return; }
    var seq = ++state.fileSeq;
    var projId = state.project.id;
    box.innerHTML = '<div class="hint">' + esc(t('loading')) + '</div>';
    var files = [];
    try {
      var data = await api('/api/filesWithProgress?projectId=' + encodeURIComponent(projId) + '&language=' + encodeURIComponent(LANG));
      files = (data && data.data) || [];
    } catch (e) {
      try {
        var raw = await api('/api/files?projectId=' + encodeURIComponent(projId) + '&limit=500&offset=0');
        files = ((raw && raw.data) || []).map(function (x) { return (x && x.data) ? x.data : x; });
      } catch (e2) { files = []; }
    }
    if (seq !== state.fileSeq || !state.project || state.project.id !== projId) return;
    state.files = files;
    renderFiles();
  }

  function fileSummary(f) {
    var p = f && f.progress;
    if (!p || p.total == null) return '';
    var total = Number(p.total) || 0;
    var tr = Number(p.translated) || 0;
    var ap = Number(p.approved) || 0;
    return t('stats_translated') + ' ' + tr + '/' + total
      + ' · ' + t('stats_unapproved') + ' ' + Math.max(0, tr - ap)
      + ' · ' + t('stats_untranslated') + ' ' + Math.max(0, total - tr)
      + ' · ' + t('stats_approved_pct') + ' %' + Math.round(Number(p.approvalProgress) || 0);
  }

  function renderFileStats() {
    var el = $('fileStats');
    if (!el) return;
    if (!state.project || !state.fileId) { el.textContent = ''; return; }
    var f = state.files.filter(function (x) { return x.id === state.fileId; })[0];
    el.textContent = f ? fileSummary(f) : '';
  }

  function renderFiles() {
    var box = $('fileList');
    if (!state.project) { box.innerHTML = '<div class="hint">' + esc(t('no_project')) + '</div>'; renderFileStats(); return; }
    if (!state.files.length) { box.innerHTML = '<div class="hint">' + esc(t('no_files')) + '</div>'; renderFileStats(); return; }
    var qf = $('fileFilter').value.trim().toLowerCase();
    var list = state.files.filter(function (f) {
      return !qf || String(f.name || f.id).toLowerCase().indexOf(qf) >= 0;
    });
    if (!list.length) { box.innerHTML = '<div class="hint">—</div>'; renderFileStats(); return; }
    box.innerHTML = list.map(function (f) {
      var active = state.fileId === f.id ? ' active' : '';
      var p = f.progress;
      var tp = p && p.translationProgress != null ? Number(p.translationProgress) : null;
      var ap = p && p.approvalProgress != null ? Number(p.approvalProgress) : null;
      var pct = tp == null ? '—' : Math.round(tp) + '%';
      var done = ap != null && ap >= 100;
      var w = tp == null ? 0 : Math.min(100, Math.max(0, tp));
      var sum = fileSummary(f);
      var tip = (f.name || f.id) + (sum ? ' — ' + sum : '');
      return '<button type="button" class="file-item' + active + '" data-fileid="' + esc(f.id) + '" title="' + esc(tip) + '">'
        + '<span class="file-row"><span class="file-name">' + esc(f.name || ('#' + f.id)) + '</span>'
        + '<span class="file-pct' + (done ? ' ok-text' : '') + '">' + pct + (done ? ' ✓' : '') + '</span></span>'
        + '<span class="file-bar"><i style="width:' + w + '%"></i></span></button>';
    }).join('');
    renderFileStats();
  }

  /* ---------------- Strings ---------------- */

  async function refreshStrings() {
    if (!state.project) return;
    var seq = ++state.seq;
    var projId = state.project.id;
    var lang = LANG;
    var fresh = function () { return seq === state.seq && state.project && state.project.id === projId && LANG === lang; };
    state.limit = Number($('pageSize').value) || 50;
    $('list').innerHTML = '<div class="empty">' + esc(t('strings_loading')) + '</div>';
    await loadApprovals();
    if (!fresh()) return;
    var q = $('fileSearch').value.trim();
    var srcLimit = 500;
    var baseUrl = '/api/strings?projectId=' + encodeURIComponent(projId);
    if (state.fileId) baseUrl += '&fileId=' + encodeURIComponent(state.fileId);
    if (q) baseUrl += '&filter=' + encodeURIComponent(q) + '&scope=identifier,text,context';
    var matches = function (s) {
      var id = Number(s.id);
      if (state.mode === 'all') return true;
      if (state.mode === 'unapproved') return state.translatedIds.has(id) && !state.approvedIds.has(id);
      return !state.translatedIds.has(id) && !state.pending.has(id);
    };
    try {
      if (state.mode === 'all') {
        // No filter: use server pages directly.
        var data = await api(baseUrl + '&limit=' + state.limit + '&offset=' + state.offset);
        if (!fresh()) return;
        var raw = (data && data.data) || [];
        state.strings = raw.map(function (x) { return (x && x.data) ? x.data : x; });
        state.hasMore = raw.length >= state.limit;
      } else {
        // Filtered mode: build a pool of matching strings across source pages until this page is full.
        // Crowdin cannot filter strings by approval status, so filtering happens here.
        var key = projId + '|' + (state.fileId || '') + '|' + q + '|' + state.mode + '|' + lang;
        if (state.poolKey !== key) {
          state.pool = [];
          state.poolOff = 0;
          state.poolDone = false;
          state.poolKey = key;
        }
        var need = state.offset + state.limit + 1;
        while (state.pool.length < need && !state.poolDone) {
          var page = await api(baseUrl + '&limit=' + srcLimit + '&offset=' + state.poolOff);
          if (!fresh()) return;
          var items = ((page && page.data) || []).map(function (x) { return (x && x.data) ? x.data : x; });
          items.forEach(function (s) { if (matches(s)) state.pool.push(s); });
          state.poolOff += srcLimit;
          if (items.length < srcLimit) state.poolDone = true;
        }
        state.strings = state.pool.slice(state.offset, state.offset + state.limit);
        state.hasMore = state.pool.length > state.offset + state.limit || !state.poolDone;
      }
      state.total = state.offset + state.strings.length + (state.hasMore ? 1 : 0);
    } catch (e) {
      if (!fresh()) return;
      $('list').innerHTML = '<div class="empty err-text">' + esc(e.message) + '</div>';
      $('pageInfo').textContent = '';
      $('info').textContent = '';
      return;
    }
    renderStrings();
    updatePager();
    loadProgress();
  }

  async function fetchPages(urlFor, page, add, fresh) {
    var offset = 0;
    var ok = true;
    while (fresh()) {
      var offsets = [offset, offset + page, offset + page * 2, offset + page * 3];
      var pages = await mapLimit(offsets, 4, async function (o) {
        try {
          var d = await api(urlFor(o, page));
          return (d && d.data) || [];
        } catch (e) { return undefined; }
      });
      var done = false;
      for (var i = 0; i < pages.length; i++) {
        if (!fresh()) return false;
        var raw = pages[i];
        if (raw === undefined) { ok = false; done = true; break; }
        raw.forEach(add);
        if (raw.length < page) { done = true; break; }
      }
      if (done) break;
      offset += page * offsets.length;
    }
    return ok;
  }

  async function loadApprovals() {
    if (!state.project || state.approvalsLoaded) return;
    var projId = state.project.id;
    var lang = LANG;
    var fresh = function () { return state.project && state.project.id === projId && LANG === lang; };
    var p = encodeURIComponent(projId);
    var l = encodeURIComponent(lang);
    var addApproval = function (x) {
      var a = (x && x.data) ? x.data : x;
      if (a && a.stringId != null) {
        state.approvedIds.add(Number(a.stringId));
        state.translatedIds.add(Number(a.stringId));
      }
    };
    var addTranslation = function (x) {
      var t = (x && x.data) ? x.data : x;
      if (t && t.stringId != null) state.translatedIds.add(Number(t.stringId));
    };
    try {
      var results = await Promise.all([
        fetchPages(function (o, page) {
          return '/api/approvals?projectId=' + p + '&language=' + l + '&limit=' + page + '&offset=' + o;
        }, 500, addApproval, fresh),
        fetchPages(function (o, page) {
          return '/api/translated?projectId=' + p + '&language=' + l + '&limit=' + page + '&offset=' + o;
        }, 500, addTranslation, fresh),
      ]);
      if (!fresh()) return;
      if (results[0] && results[1]) state.approvalsLoaded = true;
    } catch (e) { /* approvals are optional for browsing */ }
    if (!fresh()) return;
    loadPending();
  }

  function visibleStrings() {
    if (state.mode === 'all') return state.strings;
    if (state.mode === 'unapproved') {
      return state.strings.filter(function (s) {
        var id = Number(s.id);
        return state.translatedIds.has(id) && !state.approvedIds.has(id);
      });
    }
    return state.strings.filter(function (s) {
      var id = Number(s.id);
      return !state.translatedIds.has(id) && !state.pending.has(id);
    });
  }

  function renderStrings() {
    var box = $('list');
    if (!state.project) {
      box.innerHTML = '<div class="empty">' + esc(t('select_project')) + '</div>';
      $('info').textContent = '';
      return;
    }
    if (!state.strings.length) {
      box.innerHTML = '<div class="empty">' + esc(t('no_strings')) + '</div>';
      $('info').textContent = '';
      return;
    }
    var visible = visibleStrings();
    $('info').textContent = visible.length + ' / ' + state.strings.length;
    if (!visible.length) {
      box.innerHTML = '<div class="empty">' + esc(t('all_done'))
        + (state.hasMore ? '<br><button type="button" class="btn sm" data-next>' + esc(t('next')) + ' →</button>' : '')
        + '</div>';
      return;
    }
    box.innerHTML = visible.map(function (s) {
      var id = Number(s.id);
      var isApproved = state.approvedIds.has(id);
      var isPending = state.pending.has(id);
      var chip = isApproved
        ? '<span class="chip ok">✓</span>'
        : (isPending ? '<span class="chip warn">●</span>' : '');
      var sel = state.selected && Number(state.selected.id) === id ? ' selected' : '';
      return '<div class="string-item' + sel + '" data-sid="' + esc(s.id) + '" role="button" tabindex="0">'
        + '<div class="string-body"><div class="string-meta"><span class="sid">#' + esc(s.id) + '</span>'
        + (s.identifier ? '<span class="ident">' + esc(s.identifier) + '</span>' : '')
        + '</div><div class="string-text">' + esc(stringText(s)) + '</div></div>'
        + chip + '</div>';
    }).join('');
  }

  function updatePager() {
    var shown = state.strings.length;
    $('pageInfo').textContent = shown ? ((state.offset + 1) + '–' + (state.offset + shown)) : '0';
    var prevDisabled = state.offset <= 0;
    var nextDisabled = !state.hasMore;
    $('btnPrev').disabled = prevDisabled;
    $('btnPrev2').disabled = prevDisabled;
    $('btnNext').disabled = nextDisabled;
    $('btnNext2').disabled = nextDisabled;
  }

  function goPage(dir) {
    if (dir < 0 && state.offset <= 0) return;
    if (dir > 0 && !state.hasMore) return;
    state.offset = Math.max(0, state.offset + dir * state.limit);
    refreshStrings();
  }

  function resetPool() {
    state.pool = [];
    state.poolOff = 0;
    state.poolDone = false;
    state.poolKey = '';
  }

  /* ---------------- Detail drawer ---------------- */

  function setDetailStatus(text, kind) {
    var el = $('detailStatus');
    el.textContent = text || '';
    el.className = 'hint' + (kind === 'ok' ? ' ok-text' : kind === 'err' ? ' err-text' : kind === 'warn' ? ' warn-text' : '');
  }

  function showDetail(s) {
    var id = Number(s.id);
    state.selected = s;
    $('detailPanel').classList.remove('hidden');
    $('detailId').textContent = '#' + s.id;
    $('detailIdent').textContent = s.identifier || '';
    $('detailSrc').textContent = stringText(s);
    var p = state.pending.get(id);
    $('detailTr').value = p ? (p.translation || '') : '';
    setDetailStatus(p ? t('saved_pending') : '', p ? 'ok' : '');
  }

  function hideDetail() {
    state.selected = null;
    $('detailPanel').classList.add('hidden');
  }

  function selectString(s) {
    showDetail(s);
    document.querySelectorAll('.string-item').forEach(function (el) {
      el.classList.toggle('selected', Number(el.dataset.sid) === Number(s.id));
    });
  }

  async function translateOne(s) {
    if (!s) return;
    var src = stringText(s);
    if (!isTranslatable(src)) { setDetailStatus(t('skipped'), 'warn'); return; }
    var id = Number(s.id);
    var existing = state.pending.get(id) ? (state.pending.get(id).translation || '') : '';
    $('btnTranslateOne').disabled = true;
    setDetailStatus(t('translating'), '');
    try {
      var r = await post('/api/translate', { text: src, existingTranslation: existing });
      var tr = (r.translation || '').trim();
      if (!tr || tr.toUpperCase() === 'SKIP' || tr === src) { setDetailStatus(t('skipped'), 'warn'); return; }
      storePending(s.id, src, tr);
      $('detailTr').value = tr;
      setDetailStatus(t('saved_pending'), 'ok');
      renderStrings();
    } catch (e) {
      setDetailStatus(t('error_label') + ': ' + e.message, 'err');
    } finally {
      $('btnTranslateOne').disabled = false;
    }
  }

  async function writeOne(s) {
    if (!state.project || !s) return;
    var text = $('detailTr').value.trim();
    if (!text) { setDetailStatus(t('no_translation'), 'warn'); return; }
    $('btnWriteOne').disabled = true;
    setDetailStatus(t('loading'), '');
    try {
      var writeRes = await post('/api/write', { projectId: state.project.id, stringId: s.id, language: LANG, text: text });
      state.translatedIds.add(Number(s.id));
      removePending(s.id);
      setDetailStatus((writeRes && writeRes.skipped) ? t('already_exists_short') : t('written_ok'), 'ok');
      renderStrings();
      loadProgress();
    } catch (e) {
      setDetailStatus(t('error_label') + ': ' + e.message, 'err');
    } finally {
      $('btnWriteOne').disabled = false;
    }
  }

  /* ---------------- Bulk translate ---------------- */

  async function translateVisible() {
    if (state.running || !state.project) return;
    var pid = state.project.id;
    var job = readJob(pid, LANG);
    if (!job) {
      var targets = visibleStrings().slice();
      if (!targets.length) return;
      job = { items: targets.map(function (s) { return { id: s.id, source: stringText(s) }; }), next: 0, done: 0, skipped: 0, failed: 0 };
      saveJob(pid, LANG, job);
    }

    state.running = true;
    state.stopRequested = false;
    var btn = $('btnTranslateAll');
    var stopBtn = $('btnStop');
    var bar = $('progressBar');
    var txt = $('progressText');
    btn.disabled = true;
    $('btnResume').classList.add('hidden');
    stopBtn.classList.remove('hidden');
    $('progressWrap').classList.remove('hidden');

    var total = job.items.length;
    for (var i = job.next; i < total; i++) {
      if (state.stopRequested) { job.next = i; break; }
      var it = job.items[i];
      var sid = Number(it.id);
      var src = it.source || '';
      txt.textContent = (i + 1) + '/' + total + ' · #' + sid;
      bar.style.width = ((i / total) * 100) + '%';

      if (state.pending.has(sid)) { job.skipped++; }
      else if (!isTranslatable(src)) { job.skipped++; }
      else {
        try {
          var r = await post('/api/translate', { text: src });
          var tr = (r.translation || '').trim();
          if (!tr || tr.toUpperCase() === 'SKIP' || tr === src) job.skipped++;
          else { storePending(it.id, src, tr); job.done++; }
        } catch (e) { job.failed++; }
      }
      job.next = i + 1;
      saveJob(pid, LANG, job);
      bar.style.width = (((i + 1) / total) * 100) + '%';
    }
    state.running = false;
    btn.disabled = false;
    stopBtn.classList.add('hidden');
    if (state.stopRequested && job.next < total) {
      saveJob(pid, LANG, job);
      syncResumeUI();
    } else {
      clearJob(pid, LANG);
      bar.style.width = '100%';
      txt.textContent = (state.stopRequested ? t('stopped') + ' ' : '')
        + t('completed') + job.done + ' · ' + job.skipped + ' · ' + job.failed;
      $('progressWrap').classList.remove('hidden');
      $('btnResume').classList.add('hidden');
    }
    renderStrings();
    updatePendingBadge();
  }

  /* ---------------- Paste translate ---------------- */

  $('btnPasteTranslate').onclick = async function () {
    var text = $('pasteInput').value.trim();
    if (!text) return;
    var out = $('pasteResult');
    out.style.display = 'block';
    out.classList.remove('err-text', 'ok-text');
    out.textContent = t('translating');
    $('btnPasteTranslate').disabled = true;
    try {
      var r = await post('/api/translate', { text: text });
      var tr = (r.translation || '').trim();
      out.textContent = (tr.toUpperCase() === 'SKIP') ? t('skipped') : (tr || t('empty_str'));
    } catch (e) {
      out.textContent = t('error_label') + ': ' + e.message;
      out.classList.add('err-text');
    } finally {
      $('btnPasteTranslate').disabled = false;
    }
  };
  $('btnPasteClear').onclick = function () {
    $('pasteInput').value = '';
    $('pasteResult').textContent = '';
    $('pasteResult').style.display = 'none';
  };

  /* ---------------- Settings ---------------- */

  function setCfgTab(name) {
    Array.prototype.forEach.call(document.querySelectorAll('#cfgTabs [data-cfg-tab]'), function (b) {
      b.classList.toggle('active', b.dataset.cfgTab === name);
    });
    $('cfgTabConnection').classList.toggle('hidden', name !== 'connection');
    $('cfgTabModel').classList.toggle('hidden', name !== 'model');
    $('cfgTabGlossary').classList.toggle('hidden', name !== 'glossary');
  }

  function openSettings() {
    $('settingsPanel').classList.remove('hidden');
    setCfgTab('connection');
  }
  function closeSettings() { $('settingsPanel').classList.add('hidden'); }

  $('btnSettings').onclick = openSettings;
  $('btnCloseSettings').onclick = closeSettings;
  $('cfgTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cfg-tab]');
    if (b) setCfgTab(b.dataset.cfgTab);
  });

  var EVENT_LABEL_KEYS = { write: 'event_write_label', update: 'event_update_label', skip: 'event_skip_label', error: 'event_error_label' };
  async function loadEvents() {
    var box = $('eventsList');
    box.innerHTML = '<div class="hint">' + esc(t('loading')) + '</div>';
    try {
      var params = 'limit=50';
      var evType = $('eventsType').value;
      var evQ = $('eventsSearch').value.trim();
      if (evType) params += '&type=' + encodeURIComponent(evType);
      if (evQ) params += '&q=' + encodeURIComponent(evQ);
      var r = await api('/api/events?' + params);
      var events = (r && r.events) || [];
      if (!events.length) { box.innerHTML = '<div class="hint">' + esc(t('events_empty')) + '</div>'; return; }
      box.innerHTML = '<div class="box" style="white-space:pre-wrap">' + events.map(function (ev) {
        var when = String(ev.at || '').replace('T', ' ').slice(0, 19);
        var label = EVENT_LABEL_KEYS[ev.type] ? t(EVENT_LABEL_KEYS[ev.type]) : ev.type;
        var extra = ev.type === 'error'
          ? (ev.status ? 'HTTP ' + ev.status + ' ' : '') + (ev.reason || '')
          : (ev.translationId != null ? t('event_translation') + ev.translationId : '');
        return esc(when + ' · ' + label + (ev.stringId != null ? ' · string #' + ev.stringId : (ev.path ? ' · ' + ev.path : '')) + (extra ? ' · ' + extra : ''));
      }).join('\n') + '</div>';
    } catch (e) {
      box.innerHTML = '<div class="hint err-text">' + esc(t('error_label') + ': ' + e.message) + '</div>';
    }
  }
  $('btnShowEvents').onclick = loadEvents;
  $('eventsType').onchange = loadEvents;
  $('settingsPanel').addEventListener('click', function (e) {
    if (e.target === $('settingsPanel')) closeSettings();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSettings();
  });

  $('btnSaveCfg').onclick = async function () {
    var body = {
      ollamaUrl: $('cfgOllama').value.trim(),
      model: $('cfgModel').value.trim(),
      targetLang: $('cfgLang').value,
      glossary: $('cfgGlossary').value,
    };
    var tokenVal = $('cfgToken').value.trim();
    if (tokenVal) body.crowdinToken = tokenVal;
    var st = $('cfgStatus');
    $('btnSaveCfg').disabled = true;
    try {
      await post('/api/config', body);
      $('cfgToken').value = '';
      await refreshAfterSave();
      st.textContent = t('save_note');
      st.className = 'hint ok-text';
    } catch (e) {
      st.textContent = t('error_label') + ': ' + e.message;
      st.className = 'hint err-text';
    } finally {
      $('btnSaveCfg').disabled = false;
    }
  };

  $('btnTestOllama').onclick = async function () {
    var st = $('cfgStatus');
    st.textContent = t('testing');
    st.className = 'hint';
    try {
      var r = await post('/api/test/ollama', { ollamaUrl: $('cfgOllama').value.trim() });
      st.textContent = r.ok ? t('ollama_ok') : ('Ollama: ' + (r.error || r.status));
      st.className = 'hint ' + (r.ok ? 'ok-text' : 'err-text');
    } catch (e) {
      st.textContent = t('error_label') + ': ' + e.message;
      st.className = 'hint err-text';
    }
  };

  $('btnTestCrowdin').onclick = async function () {
    var st = $('cfgStatus');
    st.textContent = t('testing');
    st.className = 'hint';
    try {
      var r = await post('/api/test/crowdin', { crowdinToken: $('cfgToken').value.trim() });
      st.textContent = r.ok ? t('crowdin_ok') : ('Crowdin: ' + (r.data && r.data.error ? (r.data.error.message || r.data.error) : r.status));
      st.className = 'hint ' + (r.ok ? 'ok-text' : 'err-text');
    } catch (e) {
      st.textContent = t('error_label') + ': ' + e.message;
      st.className = 'hint err-text';
    }
  };

  /* ---------------- Models ---------------- */

  async function loadModelList() {
    var box = $('modelList');
    try {
      var r = await api('/api/models');
      var models = (r && r.models && Array.isArray(r.models)) ? r.models : [];
      if (!models.length) {
        box.innerHTML = '<span class="hint">' + esc(t('models_empty')) + '</span>';
        return;
      }
      box.innerHTML = models.map(function (m) {
        return '<button type="button" class="model-chip" data-model="' + esc(m) + '">' + esc(m) + '</button>';
      }).join('');
    } catch (e) {
      box.innerHTML = '<span class="hint err-text">' + esc(t('error_label') + ': ' + e.message) + '</span>';
    }
  }

  $('modelList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-model]');
    if (b) $('cfgModel').value = b.dataset.model;
  });

  $('btnModelList').onclick = async function () {
    var st = $('cfgStatus');
    st.textContent = t('loading');
    st.className = 'hint';
    await loadModelList();
    st.textContent = '';
  };

  $('btnModelPull').onclick = async function () {
    var m = $('pullModelInput').value.trim();
    var st = $('cfgStatus');
    if (!m) { st.textContent = t('model_name'); st.className = 'hint warn-text'; return; }
    st.textContent = t('loading_file') + m;
    st.className = 'hint';
    $('btnModelPull').disabled = true;
    try {
      var r = await post('/api/models/pull', { model: m });
      st.textContent = r.ok ? (t('loaded_ok') + m) : (t('error_label') + ': ' + (r.error || r.status));
      st.className = 'hint ' + (r.ok ? 'ok-text' : 'err-text');
      await loadModelList();
    } catch (e) {
      st.textContent = t('error_label') + ': ' + e.message;
      st.className = 'hint err-text';
    } finally {
      $('btnModelPull').disabled = false;
    }
  };

  $('btnModelDel').onclick = async function () {
    var m = $('delModelInput').value.trim();
    var st = $('cfgStatus');
    if (!m) { st.textContent = t('model_name'); st.className = 'hint warn-text'; return; }
    $('btnModelDel').disabled = true;
    try {
      var r = await api('/api/models', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: m }),
      });
      st.textContent = r.ok ? (t('deleted_ok') + m) : (t('error_label') + ': ' + (r.error || r.status));
      st.className = 'hint ' + (r.ok ? 'ok-text' : 'err-text');
      await loadModelList();
    } catch (e) {
      st.textContent = t('error_label') + ': ' + e.message;
      st.className = 'hint err-text';
    } finally {
      $('btnModelDel').disabled = false;
    }
  };

  /* ---------------- Event wiring ---------------- */

  $('list').addEventListener('click', function (e) {
    if (e.target.closest('[data-next]')) { goPage(1); return; }
    var item = e.target.closest('.string-item');
    if (!item) return;
    var s = state.strings.filter(function (x) { return Number(x.id) === Number(item.dataset.sid); })[0];
    if (s) selectString(s);
  });
  $('list').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var item = e.target.closest('.string-item');
    if (!item) return;
    e.preventDefault();
    var s = state.strings.filter(function (x) { return Number(x.id) === Number(item.dataset.sid); })[0];
    if (s) selectString(s);
  });

$('fileList').addEventListener('click', function (e) {
    var el = e.target.closest('[data-fileid]');
    if (!el || !state.project) return;
    var id = Number(el.dataset.fileid);
    state.fileId = state.fileId === id ? null : id;
    var f = state.files.filter(function (x) { return x.id === state.fileId; })[0];
    $('selectedFileLabel').textContent = state.fileId
      ? t('selected_file') + (f ? f.name : '#' + state.fileId)
      : '';
    state.offset = 0;
    resetPool();
    renderFiles();
    refreshStrings();
  });

  $('projectList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pid]');
    if (!b) return;
    var p = state.projects.filter(function (x) { return String(x.id) === b.dataset.pid; })[0];
    if (p) selectProject(p);
  });

  $('modeTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-mode]');
    if (!b || state.mode === b.dataset.mode) return;
    state.mode = b.dataset.mode;
    state.offset = 0;
    $('modeTabs').querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
    resetPool();
    if (state.project) refreshStrings(); else renderStrings();
  });

  $('btnPrev').onclick = function () { goPage(-1); };
  $('btnPrev2').onclick = function () { goPage(-1); };
  $('btnNext').onclick = function () { goPage(1); };
  $('btnNext2').onclick = function () { goPage(1); };
  $('btnReload').onclick = async function () {
    if (!state.project) return;
    try { await post('/api/cache/clear', {}); } catch (e) { /* ignore */ }
    state.approvedIds = new Set();
    state.translatedIds = new Set();
    state.approvalsLoaded = false;
    state.pending = new Map();
    loadPending();
    resetPool();
    loadFiles();
    refreshStrings();
  };
  $('pageSize').onchange = function () { state.offset = 0; if (state.project) refreshStrings(); };
  $('projectSearch').oninput = renderProjects;
  $('fileFilter').oninput = renderFiles;
  $('btnAllFiles').onclick = function () {
    state.fileId = null;
    $('selectedFileLabel').textContent = '';
    $('fileStats').textContent = '';
    resetPool();
    renderFiles();
    if (state.project) { state.offset = 0; refreshStrings(); }
  };
  var searchTimer = null;
  $('fileSearch').oninput = function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (!state.project) return;
      state.offset = 0;
      resetPool();
      refreshStrings();
    }, 400);
  };
  $('btnTranslateAll').onclick = translateVisible;
  $('btnResume').onclick = translateVisible;
  $('btnStop').onclick = function () { state.stopRequested = true; };
  window.addEventListener('beforeunload', function () {
    if (state.running && state.project) {
      var j = readJob(state.project.id, LANG);
      if (j) saveJob(state.project.id, LANG, j);
    }
  });
  $('btnTranslateOne').onclick = function () { if (state.selected) translateOne(state.selected); };
  $('btnWriteOne').onclick = function () { if (state.selected) writeOne(state.selected); };
  $('btnCloseDetail').onclick = hideDetail;

  /* ---------------- Boot ---------------- */

  (async function boot() {
    setConn('', '…');
    try {
      var lr = await api('/api/languages');
      LANGS = (lr && lr.languages) || [];
      await loadConfig();
      updateProjectUI();

      if (state.cfg.targetLang) {
        if (state.cfg.crowdinTokenStatus === 'unreadable') setConn('err', t('token_unreadable_short'));
        else if (state.cfg.crowdinTokenStatus === 'missing') setConn('err', t('token_missing_short'));
        else setConn('ok', t('ready'));
      }
    } catch (e) {
      setConn('err', t('error_label') + ': ' + e.message);
    }
  })();

  // ---------- Dark mode toggle ----------
  (function () {
    const btn = $('btnDarkMode');
    if (!btn) return;
    const updateBtn = () => {
      const light = document.body.classList.contains('light-mode');
      btn.textContent = light ? '☀️' : '🌙';
    };
    updateBtn();
    btn.onclick = () => {
      const light = !document.body.classList.contains('light-mode');
      document.body.classList.toggle('light-mode', light);
      localStorage.setItem('darkMode', light ? 'off' : 'on');
      updateBtn();
    };
  })();

  // ---------- Status ----------
  (function () {
    const statusBtn = $('btnStatus');
    const statusModal = $('statusModal');
    const closeStatus = $('btnCloseStatus');
    const statusContent = $('statusContent');
    if (!statusBtn || !statusModal || !statusContent || !closeStatus) return;
    statusBtn.onclick = async () => {
      statusModal.classList.remove('hidden');
      try {
        const r = await fetch('/api/status');
        const data = await r.json();
        let html = '<h3>' + esc(t('status_server')) + '</h3><p>' + esc(t('status_uptime')).replace('{n}', Math.round(data.server.uptime)) + '</p>';
        html += '<h3>Ollama</h3><p>' + esc(data.ollama.ok ? t('status_running') : t('status_not_running')) + ' (' + esc(data.ollama.url) + ')</p>';
        html += '<h3>Crowdin</h3><p>' + esc(data.crowdin.ok ? t('status_active') : t('status_inactive')) + ' (' + esc(data.crowdin.tokenSet ? t('status_token_set') : t('status_token_unset')) + ')</p>';
        statusContent.innerHTML = html;
      } catch (e) {
        statusContent.innerHTML = '<p class="err-text">' + esc(t('status_load_error')) + esc(errMsg(e)) + '</p>';
      }
    };
    closeStatus.onclick = () => statusModal.classList.add('hidden');
    statusModal.onclick = e => {
      if (e.target !== statusModal) return;
      statusModal.classList.add('hidden');
    };
  })();

  // ---------- Update ----------
  (function () {
    const updateBtn = $('btnUpdate');
    const updateModal = $('updateModal');
    const closeUpdate = $('btnCloseUpdate');
    const updateOutput = $('updateOutput');
    if (!updateBtn || !updateModal || !closeUpdate || !updateOutput) return;
    updateBtn.onclick = async () => {
      updateModal.classList.remove('hidden');
      updateOutput.textContent = t('update_running');
      try {
        const r = await fetch('/api/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        const data = await r.json();
        if (data.ok) {
          updateOutput.textContent = t('update_done') + '\n' + (data.stdout || '').slice(0, 500);
          setTimeout(() => { window.location.reload(); }, 500);
        } else {
          updateOutput.textContent = t('update_error') + (data.error || t('update_unknown_error')) + '\n' + (data.stdout || '') + '\n' + (data.stderr || '');
        }
      } catch (e) {
        updateOutput.textContent = t('update_request_error') + errMsg(e);
      }
    };
    closeUpdate.onclick = () => updateModal.classList.add('hidden');
    updateModal.onclick = e => {
      if (e.target !== updateModal) return;
      updateModal.classList.add('hidden');
    };
  })();

  // ---------- Keyboard shortcuts ----------
  (function () {
    const shortcutsBtn = $('btnShortcuts');
    const shortcutsModal = $('shortcutsModal');
    const shortcutsContent = $('shortcutsContent');
    const closeShortcuts = $('btnCloseShortcuts');
    if (!shortcutsBtn || !shortcutsModal || !shortcutsContent || !closeShortcuts) return;
    const DEFAULT_SHORTCUTS = {
      translate: 'Mod+Shift+T',
      write: 'Mod+Shift+W',
      prevString: 'Mod+Shift+P',
      nextString: 'Mod+Shift+N',
      settings: 'Mod+Shift+S'
    };
    let shortcuts = JSON.parse(localStorage.getItem('shortcuts')) || DEFAULT_SHORTCUTS;
    const ACTION_KEYS = {
      translate: 'translate_visible',
      write: 'write_crowdin',
      prevString: 'prev',
      nextString: 'next',
      settings: 'settings'
    };
    function shortcutLabel(action) { return ACTION_KEYS[action] ? t(ACTION_KEYS[action]) : action; }
    function renderForm() {
      let html = '';
      for (const [action, combo] of Object.entries(shortcuts)) {
        html += '<div style="margin-bottom:8px"><label style="display:block;margin-bottom:4px">' + esc(shortcutLabel(action)) + ':</label><input type="text" value="' + esc(combo) + '" style="width:100%;padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg-2)" data-action="' + esc(action) + '"></div>';
      }
      html += '<div style="margin-top:12px;padding-top:8px;border-top:1px solid var(--border)"><button class="btn sm primary" id="shortcutsSave">' + esc(t('save')) + '</button></div>';
      shortcutsContent.innerHTML = html;
      document.getElementById('shortcutsSave').onclick = () => {
        const newShortcuts = {};
        for (const input of document.querySelectorAll('#shortcutsContent input')) {
          newShortcuts[input.dataset.action] = input.value.trim() || DEFAULT_SHORTCUTS[input.dataset.action];
        }
        localStorage.setItem('shortcuts', JSON.stringify(newShortcuts));
        shortcuts = newShortcuts;
        shortcutsModal.classList.add('hidden');
      };
    }
    shortcutsBtn.onclick = () => {
      renderForm();
      shortcutsModal.classList.remove('hidden');
    };
    closeShortcuts.onclick = () => shortcutsModal.classList.add('hidden');
    shortcutsModal.onclick = e => {
      if (e.target !== shortcutsModal) return;
      shortcutsModal.classList.add('hidden');
    };
  })();


  // ---------- Version badge ----------
  (function () {
    const badge = $('versionBadge');
    if (!badge) return;
    fetch('/api/version')
      .then(r => r.json())
      .then(data => {
        badge.textContent = data.version ? 'v' + data.version : '';
        if (data.commit) badge.title = 'commit ' + data.commit.slice(0, 7);
      })
      .catch(() => {});
  })();

  // ---------- Glossary export / import ----------
  (function () {
    const exportBtn = $('btnExportGlossary');
    const importBtn = $('btnImportGlossary');
    if (!exportBtn || !importBtn) return;
    exportBtn.onclick = () => {
      const glossary = $('cfgGlossary') ? $('cfgGlossary').value : '';
      const blob = new Blob([glossary], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'glossary.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };
    importBtn.onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'text/plain';
      input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const text = await file.text();
        if ($('cfgGlossary')) $('cfgGlossary').value = text;
      };
      input.click();
    };
  })();

  // ---------- Events close ----------
  (function () {
    const closeBtn = $('btnCloseEvents');
    const eventsList = $('eventsList');
    if (!closeBtn || !eventsList) return;
    // wrap btnShowEvents click
    const showBtn = $('btnShowEvents');
    if (showBtn) {
      const orig = showBtn.onclick;
      showBtn.onclick = async () => {
        await orig();
        closeBtn.style.display = 'inline-block';
      };
    }
    closeBtn.onclick = () => {
      eventsList.innerHTML = '';
      closeBtn.style.display = 'none';
    };
  })();

  // ---------- Keyboard shortcuts binding ----------
  (function () {
    const DEFAULT_SHORTCUTS = {
      translate: 'Mod+Shift+T',
      write: 'Mod+Shift+W',
      prevString: 'Mod+Shift+P',
      nextString: 'Mod+Shift+N',
      settings: 'Mod+Shift+S'
    };
    function parseCombo(combo) {
      const parts = String(combo || '').split('+').map(p => p.trim().toLowerCase());
      const key = parts.pop();
      return {
        key,
        ctrl: parts.includes('ctrl') || parts.includes('mod'),
        shift: parts.includes('shift'),
        alt: parts.includes('alt')
      };
    }
    function matchCombo(e, combo) {
      const p = parseCombo(combo);
      const ctrlOk = p.ctrl ? (e.ctrlKey || e.metaKey) : !(e.ctrlKey || e.metaKey);
      const shiftOk = p.shift ? e.shiftKey : !e.shiftKey;
      const altOk = p.alt ? e.altKey : !e.altKey;
      const keyOk = e.key.toLowerCase() === p.key;
      return ctrlOk && shiftOk && altOk && keyOk;
    }
    document.addEventListener('keydown', function (e) {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      let shortcuts = DEFAULT_SHORTCUTS;
      try { shortcuts = JSON.parse(localStorage.getItem('shortcuts')) || DEFAULT_SHORTCUTS; } catch (err) {}
      for (const [action, combo] of Object.entries(shortcuts)) {
        if (matchCombo(e, combo)) {
          e.preventDefault();
          switch (action) {
            case 'translate': if (typeof translateVisible === 'function') translateVisible(); break;
            case 'write': if (state.selected && typeof writeOne === 'function') writeOne(state.selected); break;
            case 'prevString': if (typeof goPage === 'function') goPage(-1); break;
            case 'nextString': if (typeof goPage === 'function') goPage(1); break;
            case 'settings': if (typeof openSettings === 'function') openSettings(); break;
          }
          break;
        }
      }
    });
  })();

})();
