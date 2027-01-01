/* Crowdin Translator by Ollama — review page logic */
(function () {
  'use strict';

  var cfg = {};
  var currentProject = null;

  function t(key) { return window.trText(cfg.targetLang || 'tr', key); }
  function tagLabel(tag) {
    if (tag === 'reddedildi') return t('review_tag_rejected');
    if (tag === 'yeniden-çevrildi') return t('review_tag_retranslated');
    return tag || '';
  }

  function normText(x) {
    return String(x || '').toLowerCase()
      .replace(/[\s]+/g, ' ')
      .replace(/[.,!?;:"'“”‘’()\[\]{}<>…–—-]/g, '')
      .trim();
  }

  function tooSimilar(candidate, list) {
    var c = normText(candidate);
    if (!c) return false;
    var ct = c.split(' ').filter(Boolean);
    for (var i = 0; i < (list || []).length; i++) {
      var o = normText(list[i]);
      if (!o) continue;
      if (c === o) return true;
      var ot = o.split(' ').filter(Boolean);
      if (!ct.length || !ot.length) continue;
      var set = {};
      ot.forEach(function (w) { set[w] = 1; });
      var common = 0;
      ct.forEach(function (w) { if (set[w]) common++; });
      var union = ct.length + ot.length - common;
      if (union > 0 && common / union >= 0.75) return true;
    }
    return false;
  }

  function protectedTokens(s) {
    var str = String(s || '');
    var out = [];
    var re = /%(?:\d+\$)?[sdif]|\{[A-Za-z0-9_.:-]*\}|[§&][0-9a-fk-orA-FK-OR]|\\[nt]/g;
    var m;
    while ((m = re.exec(str))) out.push(m[0]);
    return out;
  }

  var EN_COMMON = ['the', 'and', 'to', 'of', 'is', 'are', 'for', 'with', 'you', 'this', 'that', 'from', 'your',
    'can', 'will', 'not', 'in', 'it', 'be', 'or', 'by', 'at', 'as', 'if', 'when', 'use', 'enable', 'disable',
    'settings', 'show', 'hide', 'open', 'close', 'save', 'delete', 'add', 'edit'];

  /* Quality warnings shown before the user approves a translation. */
  function qualityIssues(source, translation) {
    var src = String(source || '');
    var tr = String(translation || '').trim();
    var issues = [];
    if (!tr) return issues;
    if (tr.toLowerCase() === src.trim().toLowerCase()) issues.push(t('q_same'));
    var srcTok = protectedTokens(src);
    var trTok = protectedTokens(tr);
    if (srcTok.slice().sort().join('\u0001') !== trTok.slice().sort().join('\u0001')) {
      issues.push(t('q_placeholder_diff') + ': ' + (srcTok.join(' ') || t('q_none')) + ' → ' + (trTok.join(' ') || t('q_none')));
    }
    var srcWords = src.toLowerCase().match(/[a-z]{2,}/g) || [];
    var trWords = tr.toLowerCase().match(/[a-z]{2,}/g) || [];
    var left = [];
    trWords.forEach(function (w) {
      if (EN_COMMON.indexOf(w) >= 0 && srcWords.indexOf(w) >= 0 && left.indexOf(w) < 0) left.push(w);
    });
    if (left.length) issues.push(t('q_english_left') + ': ' + left.slice(0, 5).join(', '));
    var sLen = src.trim().length;
    if (sLen >= 8) {
      if (tr.length > Math.max(sLen * 2.5, sLen + 25)) issues.push(t('q_too_long'));
      else if (tr.length < sLen * 0.3) issues.push(t('q_too_short'));
    }
    return issues;
  }

  function setConn(kind, text) {
    var el = $('connStatus');
    el.classList.remove('ok', 'err');
    if (kind) el.classList.add(kind);
    $('connText').textContent = text;
  }

  /* ---------------- Storage ---------------- */

  function pendingKey(pid) { return 'pendingReviews_' + (pid || 'none'); }
  function rejectedKey(pid) { return 'rejectedReviews_' + (pid || 'none'); }

  function targetLang() { return cfg.targetLang || 'tr'; }
  function itemLang(x) { return (x && x.language) || targetLang(); }

  function loadPendingRaw(pid) {
    try { return JSON.parse(localStorage.getItem(pendingKey(pid)) || '[]') || []; } catch (e) { return []; }
  }
  function savePendingRaw(pid, list) { try { localStorage.setItem(pendingKey(pid), JSON.stringify(list)); } catch (e) { /* quota */ } }
  function loadPending(pid) {
    return loadPendingRaw(pid).filter(function (x) { return x && itemLang(x) === targetLang(); });
  }
  function loadRejected(pid) {
    try { return JSON.parse(localStorage.getItem(rejectedKey(pid)) || '[]') || []; } catch (e) { return []; }
  }
  function saveRejected(pid, list) { try { localStorage.setItem(rejectedKey(pid), JSON.stringify(list)); } catch (e) { /* quota */ } }

  /* ---------------- Config / projects ---------------- */

  async function boot() {
    setConn('', '…');
    try {
      cfg = await api('/api/config');
      var uiLang = cfg.targetLang || 'tr';
      document.documentElement.lang = uiLang;
      document.title = t('review_title');
      window.applyI18n(uiLang);
      await loadMyProjects();
      var withPending = (cfg.projects || []).filter(function (p) { return loadPending(p.id).length > 0; })[0];
      if (withPending) {
        selectProject(withPending);
      } else if (cfg.projects && cfg.projects.length && !currentProject) {
        selectProject(cfg.projects[0]);
      } else {
        renderList();
        renderRejected();
      }
      setConn('ok', t('ready'));
    } catch (e) {
      setConn('err', t('error_label') + ': ' + e.message);
    }
  }

  async function loadMyProjects() {
    var fallback = (cfg.projects || []).slice();
    if (!cfg.crowdinTokenSet) { cfg.projects = fallback; renderProjects(); return; }
    try {
      var data = await api('/api/myProjects');
      var raw = (data && data.data) || [];
      var list = raw.map(function (x) { return (x && x.data) ? x.data : x; })
        .map(function (p) { return { id: p.id, name: p.name, identifier: p.identifier || p.name }; });
      cfg.projects = list.length ? list : fallback;
    } catch (e) { cfg.projects = fallback; }
    renderProjects();
  }

  function renderProjects() {
    var box = $('projectList');
    if (!(cfg.projects || []).length) {
      box.innerHTML = '<span class="hint">' + esc(t('project_empty')) + '</span>';
      return;
    }
    box.innerHTML = cfg.projects.map(function (p) {
      var active = currentProject && currentProject.id === p.id ? ' active' : '';
      return '<button type="button" class="model-chip' + active + '" data-pid="' + esc(p.id) + '">'
        + esc(p.name) + ' (#' + esc(p.id) + ')</button>';
    }).join('');
  }

  function selectProject(p) {
    currentProject = p;
    renderProjects();
    renderList();
    renderRejected();
  }

  $('projectList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pid]');
    if (!b) return;
    var p = (cfg.projects || []).filter(function (x) { return String(x.id) === b.dataset.pid; })[0];
    if (p) selectProject(p);
  });

  /* ---------------- Pending list ---------------- */

  var reviewFilter = { q: '', tag: '', sort: 'default' };

  function filterPending(list) {
    var q = reviewFilter.q.trim().toLowerCase();
    var tag = reviewFilter.tag;
    var out = list.filter(function (x) {
      if (tag === 'normal' && x.tag) return false;
      if (tag && tag !== 'normal' && x.tag !== tag) return false;
      if (!q) return true;
      var hay = ('#' + x.stringId + ' ' + (x.source || '') + ' ' + (x.translation || '')).toLowerCase();
      return hay.indexOf(q.replace(/^#/, '')) >= 0;
    });
    if (reviewFilter.sort === 'newest') out = out.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    else if (reviewFilter.sort === 'oldest') out = out.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    else if (reviewFilter.sort === 'id') out = out.slice().sort(function (a, b) { return Number(a.stringId) - Number(b.stringId); });
    return out;
  }

  function setInfo(msg) {
    if (!currentProject) { $('info').textContent = ''; return; }
    var all = loadPending(currentProject.id);
    var vis = filterPending(all);
    var base = vis.length === all.length ? all.length + ' ' + t('review_pending') : vis.length + ' / ' + all.length + ' ' + t('review_pending');
    $('info').textContent = base + (msg ? ' · ' + msg : '');
  }

  function focusCard(div) {
    if (!div) return;
    var ta = div.querySelector('[data-role="input"]');
    if (!ta) return;
    ta.focus();
    try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* ignore */ }
  }

  function removeCard(div, msg) {
    var next = div.nextElementSibling;
    var prev = div.previousElementSibling;
    div.remove();
    if (!$('list').querySelector('.review-item')) { renderList(); return; }
    setInfo(msg);
    var target = (next && next.classList.contains('review-item')) ? next
      : (prev && prev.classList.contains('review-item') ? prev : null);
    focusCard(target);
  }

  function renderList() {
    var container = $('list');
    if (!currentProject) {
      container.innerHTML = '<div class="empty">' + esc(t('no_project')) + '</div>';
      $('info').textContent = '';
      return;
    }
    var allPending = loadPending(currentProject.id);
    var pending = filterPending(allPending);
    setInfo('');
    if (!allPending.length) {
      container.innerHTML = '<div class="empty">' + esc(t('review_empty')) + '</div>';
      return;
    }
    if (!pending.length) {
      container.innerHTML = '<div class="empty">' + esc(t('review_no_match')) + '</div>';
      return;
    }
    var byId = new Map();
    pending.forEach(function (x) { byId.set(Number(x.stringId), x); });
    container.innerHTML = pending.map(function (item) {
      var tag = item.tag ? '<span class="tag">' + esc(tagLabel(item.tag)) + '</span>' : '';
      return '<div class="review-item" data-id="' + esc(item.stringId) + '">'
        + '<div class="item-head"><span class="item-id">#' + esc(item.stringId) + tag + '</span></div>'
        + '<div class="src">' + esc(item.source) + '</div>'
        + '<div class="hint" data-role="existing" style="display:none"></div>'
        + '<textarea class="box tr" data-role="input" spellcheck="false">' + esc(item.translation || '') + '</textarea>'
        + '<div class="hint warn-text" data-role="quality" style="display:none"></div>'
        + '<div class="toolbar">'
        + '<button type="button" class="btn ok sm" data-act="approve" title="' + esc(t('review_approve_title')) + '">' + esc(t('review_approve')) + '</button>'
        + '<button type="button" class="btn danger sm" data-act="reject">' + esc(t('review_reject')) + '</button>'
        + '<span class="hint" data-role="status"></span>'
        + '</div></div>';
    }).join('');

    Array.prototype.forEach.call(container.querySelectorAll('.review-item'), function (div) {
      var sid = Number(div.dataset.id);
      var item = byId.get(sid);
      if (!item) return;
      var ta = div.querySelector('[data-role="input"]');
      var st = div.querySelector('[data-role="status"]');
      var btnA = div.querySelector('[data-act="approve"]');
      var btnR = div.querySelector('[data-act="reject"]');
      var qBox = div.querySelector('[data-role="quality"]');
      var updateQuality = function () {
        var issues = qualityIssues(item.source, ta.value);
        if (!issues.length) { qBox.style.display = 'none'; qBox.textContent = ''; return; }
        qBox.style.display = 'block';
        qBox.textContent = '⚠ ' + issues.join(' · ');
      };
      ta.addEventListener('input', updateQuality);
      updateQuality();

      ta.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); btnA.click(); }
        if (e.ctrlKey && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); btnR.click(); }
        if (e.ctrlKey && e.key === 'ArrowDown') {
          e.preventDefault();
          var nx = div.nextElementSibling;
          if (nx && nx.classList.contains('review-item')) focusCard(nx);
        }
        if (e.ctrlKey && e.key === 'ArrowUp') {
          e.preventDefault();
          var pv = div.previousElementSibling;
          if (pv && pv.classList.contains('review-item')) focusCard(pv);
        }
      });

      btnA.onclick = async function () {
        var finalText = ta.value.trim();
        if (!finalText) { st.textContent = t('review_empty_translation'); st.className = 'hint err-text'; return; }
        st.textContent = t('review_writing'); st.className = 'hint';
        btnA.disabled = true; btnR.disabled = true;
        try {
          var writeRes = await post('/api/write', {
            projectId: currentProject.id,
            stringId: sid,
            language: cfg.targetLang || 'tr',
            text: finalText,
          });
          removePending(sid);
          removeCard(div, (writeRes && writeRes.skipped)
            ? t('review_already_exists') + ': #' + sid
            : t('review_approved_written') + ': #' + sid);
        } catch (e) {
          st.textContent = t('review_write_error') + ': ' + e.message; st.className = 'hint err-text';
          btnA.disabled = false; btnR.disabled = false;
        }
      };

      var exBox = div.querySelector('[data-role="existing"]');
      api('/api/existing?projectId=' + encodeURIComponent(currentProject.id)
        + '&stringId=' + encodeURIComponent(sid)
        + '&language=' + encodeURIComponent(cfg.targetLang || 'tr'))
        .then(function (res) {
          var list = (res && res.translations) || [];
          if (!list.length) return;
          var mine = list.filter(function (x) { return x.isMine; })[0];
          exBox.style.display = 'block';
          if (!mine) {
            var other = list[0];
            var who = other.fullName && other.fullName !== other.username
              ? other.fullName + ' (@' + other.username + ')'
              : (other.username || other.fullName || t('review_someone'));
            exBox.innerHTML = '<div class="box" style="border-color:rgba(252,211,77,.55);color:#fcd34d;margin-bottom:8px">'
              + '<b>' + esc(t('review_other_translated')) + '</b> ' + esc(who)
              + '<div style="margin-top:6px;color:#e5e7eb">' + esc(other.text || '') + '</div>'
              + '<div style="margin-top:6px;font-weight:400">' + esc(t('review_other_kept_note')) + '</div>'
              + '</div>';
            return;
          }
          // Current user translated this string before: let the user pick the result.
          btnA.classList.add('hidden');
          exBox.innerHTML = '<div class="box" style="border-color:rgba(252,211,77,.55);margin-bottom:8px">'
            + '<div style="font-weight:600;color:#fcd34d">' + esc(t('review_you_translated')) + '</div>'
            + '<div class="lbl" style="margin-top:8px">' + esc(t('review_old_translation')) + '</div>'
            + '<div data-role="old-text" style="color:#e5e7eb"></div>'
            + '<div class="toolbar" style="margin-top:8px">'
            + '<button type="button" class="btn sm" data-act="keep-old">' + esc(t('review_keep_old')) + '</button>'
            + '<button type="button" class="btn ok sm" data-act="write-new">' + esc(t('review_write_new')) + '</button>'
            + '</div>'
            + '<div class="hint" data-role="existing-status"></div>'
            + '</div>';
          exBox.querySelector('[data-role="old-text"]').textContent = mine.text || '';
          var exStatus = exBox.querySelector('[data-role="existing-status"]');
          var btnKeep = exBox.querySelector('[data-act="keep-old"]');
          var btnNew = exBox.querySelector('[data-act="write-new"]');
          btnKeep.onclick = function () {
            removePending(sid);
            removeCard(div, t('review_old_kept') + ': #' + sid);
          };
          btnNew.onclick = async function () {
            var finalText = ta.value.trim();
            if (!finalText) { exStatus.textContent = t('review_empty_translation'); exStatus.className = 'hint err-text'; return; }
            if (finalText === (mine.text || '').trim()) {
              removePending(sid);
              removeCard(div, t('review_same_exists') + ': #' + sid);
              return;
            }
            btnKeep.disabled = true; btnNew.disabled = true; btnR.disabled = true;
            exStatus.textContent = t('review_writing'); exStatus.className = 'hint';
            try {
              await post('/api/write', {
                projectId: currentProject.id,
                stringId: sid,
                language: cfg.targetLang || 'tr',
                text: finalText,
                replace: true,
              });
              removePending(sid);
              removeCard(div, t('review_new_written') + ': #' + sid);
            } catch (e) {
              exStatus.textContent = t('review_write_error') + ': ' + e.message;
              exStatus.className = 'hint err-text';
              btnKeep.disabled = false; btnNew.disabled = false; btnR.disabled = false;
            }
          };
        })
        .catch(function () { /* existing check is optional */ });

      btnR.onclick = async function () {
        btnA.disabled = true; btnR.disabled = true;
        st.textContent = t('review_rejecting'); st.className = 'hint';
        var src = item.source;
        var newTr = '';
        var prevRejected = loadRejected(currentProject.id)
          .filter(function (x) { return Number(x.stringId) === sid; })
          .map(function (x) { return x.translation; })
          .filter(Boolean);
        var avoid = prevRejected.concat(item.translation ? [item.translation] : []);
        try {
          var lastErr = null;
          for (var attempt = 0; attempt < 3; attempt++) {
            var body = { text: src, existingTranslation: item.translation, rejected: true, avoid: avoid.slice(-8) };
            try {
              var r = await post('/api/translate', body);
              var cand = (r.translation || '').trim();
              if (!cand || cand.toUpperCase() === 'SKIP') continue;
              newTr = cand;
              if (!tooSimilar(newTr, avoid)) break;
              avoid.push(newTr);
            } catch (err) {
              lastErr = err;
            }
          }
          if (!newTr) throw (lastErr || new Error(t('review_empty_result')));
        } catch (e) {
          st.textContent = t('review_retranslate_error') + ': ' + e.message; st.className = 'hint err-text';
          btnA.disabled = false; btnR.disabled = false;
          return;
        }
        var rejected = loadRejected(currentProject.id);
        rejected.unshift({ stringId: sid, source: src, translation: item.translation, rejectedAt: Date.now(), tag: 'reddedildi' });
        saveRejected(currentProject.id, rejected.slice(0, 200));
        if (newTr && newTr.toUpperCase() !== 'SKIP' && newTr !== src) {
          var lang = targetLang();
          var rawList = loadPendingRaw(currentProject.id);
          var idx = rawList.findIndex(function (x) {
            return Number(x.stringId) === sid && itemLang(x) === lang;
          });
          var newItem = {
            stringId: sid, source: src, translation: newTr, language: lang, createdAt: Date.now(),
            tag: 'yeniden-çevrildi', rejectedPrev: item.translation,
          };
          if (idx >= 0) rawList[idx] = newItem; else rawList.push(newItem);
          savePendingRaw(currentProject.id, rawList);
          item.translation = newTr;
          item.tag = 'yeniden-çevrildi';
          ta.value = newTr;
          updateQuality();
          var head = div.querySelector('.item-id');
          if (head) head.innerHTML = '#' + esc(sid) + '<span class="tag">' + esc(t('review_tag_retranslated')) + '</span>';
          btnA.disabled = false; btnR.disabled = false;
          st.textContent = t('review_retranslated_done'); st.className = 'hint ok-text';
          focusCard(div);
        } else {
          btnA.disabled = false; btnR.disabled = false;
          st.textContent = t('review_no_new_translation'); st.className = 'hint err-text';
        }
        renderRejected();
      };
    });
  }

  function removePending(stringId) {
    if (!currentProject) return;
    var lang = targetLang();
    var list = loadPendingRaw(currentProject.id).filter(function (x) {
      return !(Number(x.stringId) === Number(stringId) && itemLang(x) === lang);
    });
    savePendingRaw(currentProject.id, list);
  }

  /* ---------------- Rejected list ---------------- */

  function renderRejected() {
    var container = $('rejectedList');
    if (!currentProject) {
      container.innerHTML = '<div class="hint">' + esc(t('no_project')) + '</div>';
      $('rejectedInfo').textContent = '';
      return;
    }
    var rejected = loadRejected(currentProject.id);
    $('rejectedInfo').textContent = rejected.length + ' ' + t('review_rejected_count');
    if (!rejected.length) {
      container.innerHTML = '<div class="hint">' + esc(t('review_rejected_empty')) + '</div>';
      return;
    }
    container.innerHTML = rejected.map(function (r) {
      var tag = r.tag ? '<span class="tag danger">' + esc(tagLabel(r.tag)) + '</span>' : '';
      return '<div class="review-item rejected">'
        + '<div class="item-head"><span class="item-id">#' + esc(r.stringId) + tag + ' · ' + esc(new Date(r.rejectedAt).toLocaleString()) + '</span></div>'
        + '<div class="src">' + esc(r.source || '') + '</div>'
        + '<div class="old"><b>' + esc(t('review_rejected_label')) + ' </b>' + esc(r.translation || '') + '</div>'
        + '</div>';
    }).join('');
  }

  $('reviewSearch').addEventListener('input', function () {
    reviewFilter.q = this.value;
    if (currentProject) renderList();
  });
  $('reviewTag').onchange = function () {
    reviewFilter.tag = this.value;
    if (currentProject) renderList();
  };
  $('reviewSort').onchange = function () {
    reviewFilter.sort = this.value;
    if (currentProject) renderList();
  };

  $('btnReload').onclick = function () {
    if (currentProject) { renderList(); renderRejected(); }
  };

  $('btnRejectAll').onclick = function () {
    if (!currentProject) return;
    var pending = loadPending(currentProject.id);
    if (!pending.length) return;
    if (!confirm(t('review_confirm_reject_all') + ' (' + pending.length + ')')) return;
    var rejected = loadRejected(currentProject.id);
    pending.forEach(function (item) {
      rejected.unshift({ stringId: item.stringId, source: item.source, translation: item.translation, rejectedAt: Date.now(), tag: 'reddedildi' });
    });
    saveRejected(currentProject.id, rejected.slice(0, 200));
    var lang = targetLang();
    var rest = loadPendingRaw(currentProject.id).filter(function (x) { return itemLang(x) !== lang; });
    savePendingRaw(currentProject.id, rest);
    renderList();
    renderRejected();
  };

  $('btnClearRejected').onclick = function () {
    if (!currentProject) return;
    if (!confirm(t('review_confirm_clear_rejected'))) return;
    saveRejected(currentProject.id, []);
    renderRejected();
  };

  boot();
})();
