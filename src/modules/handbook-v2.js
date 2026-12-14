/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【SOP 手冊】階段導覽 × 檢核工作台
 * File: src/modules/handbook-v2.js
 *
 * 遵循規範：UI_DESIGN_RULES.md §0–§7
 * 資料來源：./data/sop-handbook.json（由工作區手冊匯出，已去識別化；本檔不含任何校內個資）
 * 職責：
 * 1. 左欄：手冊（工程／勞務／財物／常態／公文）切換 ＋ 280px 階段導覽樹（含檢核完成比例）
 * 2. 右欄：單一階段工作台（期限、法定死線、JP 內控模組、檢核清單、踩雷提醒、歸檔位置）
 * 3. 「JP 內控對照」檢視：JP01–JP20 與 ZZ05 對應的適用時機
 * 4. 檢核勾選只存在本機瀏覽器（localStorage），不上傳雲端、不含任何案件識別資料
 * ============================================================================
 */
(function initSopHandbookV2() {
  const domain = window.GA_V2 && window.GA_V2.domain;
  const registry = window.GA_V2 && window.GA_V2.registry;
  if (!domain || !registry) return;

  const h = s => domain.escHtml(s);
  const DATA_URL = './data/sop-handbook.json';
  const RULES_URL = './data/ga-domain-rules.json';
  const LS_CHECKS = 'ga_sop_checks_v1';
  const LS_PICK = 'ga_sop_pick_v1';

  const nowMonth = new Date().getMonth() + 1;
  const state = {
    data: null,
    rules: null,
    loading: false,
    error: '',
    docId: '',
    stageIdx: 0,
    month: nowMonth,
    tplIdx: 0,
    view: 'stages',
    query: ''
  };

  // ---- 本機檢核狀態 ----
  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(LS_CHECKS) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveChecks(obj) {
    try { localStorage.setItem(LS_CHECKS, JSON.stringify(obj)); } catch (e) { /* noop */ }
  }
  const checkKey = (docId, stageOrder, i) => `${docId}|${stageOrder}|${i}`;

  function stagedDocs() {
    return (state.data ? state.data.docs : []).filter(d => Array.isArray(d.stages) && d.stages.length > 0);
  }
  function currentDoc() {
    const docs = stagedDocs();
    return docs.find(d => d.id === state.docId) || docs[0] || null;
  }
  function stageProgress(doc, stage, checks) {
    const total = stage.checklist.length;
    const done = stage.checklist.filter((_, i) => checks[checkKey(doc.id, stage.order, i)]).length;
    return { done, total };
  }
  function jpName(code) {
    const m = state.data && state.data.jp_modules.find(x => x.code === code);
    return m ? m.name : '';
  }

  // ---- 樣式（@layer modules、無 !important、字級 >= 12.5px）----
  function injectStyles() {
    if (document.getElementById('ga-sop-v2-styles')) return;
    const el = document.createElement('style');
    el.id = 'ga-sop-v2-styles';
    el.textContent = `
@layer modules {
  #sop-module-root { display: flex; flex-direction: column; gap: 10px; height: calc(100dvh - var(--header-height, 52px) - 24px); min-height: 0; overflow: hidden; }
  #sop-module-root .sop-bar { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  #sop-module-root .sop-chip { border: 1px solid var(--border-strong, #D6CBB9); background: var(--bg-surface, #FFF); color: var(--text-secondary, #44403C); border-radius: 999px; padding: 5px 14px; font-size: var(--fs-sm, 14px); font-weight: 700; cursor: pointer; white-space: nowrap; }
  #sop-module-root .sop-chip[aria-pressed="true"] { background: var(--brand-primary, #7C4A21); border-color: var(--brand-primary, #7C4A21); color: #FFF; }
  #sop-module-root .sop-import-btn { border: 1px solid var(--brand-accent, #0D9488); background: var(--bg-surface, #FFF); color: var(--brand-accent, #0D9488); border-radius: 999px; padding: 5px 12px; font-size: var(--fs-sm, 14px); font-weight: 700; cursor: pointer; white-space: nowrap; }
  #sop-module-root .sop-import-btn:hover { background: var(--brand-accent, #0D9488); color: #FFF; }
  #sop-module-root .sop-search { margin-left: auto; min-width: 200px; padding: 6px 10px; font-size: var(--fs-sm, 14px); border: 1px solid var(--border-strong, #D6CBB9); border-radius: 8px; background: var(--bg-surface, #FFF); color: var(--text-primary, #1C1917); }
  #sop-module-root .sop-shell { flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 12px; }
  #sop-module-root .sop-pane { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--bg-surface, #FFF); border: 1px solid var(--border-subtle, #E7DFD3); border-radius: var(--radius-md, 12px); overflow: hidden; }
  #sop-module-root .sop-hd { flex: 0 0 auto; padding: 10px 14px; border-bottom: 1px solid var(--border-subtle, #E7DFD3); background: var(--bg-subtle, #FAF6F0); font-size: var(--fs-lg, 18px); font-weight: 800; color: var(--text-primary, #1C1917); }
  #sop-module-root .sop-hd small { display: block; font-size: var(--fs-xs, 12.5px); font-weight: 600; color: var(--text-muted, #57534E); margin-top: 2px; }
  #sop-module-root .sop-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px 12px; }
  #sop-module-root .sop-stage { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 8px; width: 100%; text-align: left; padding: 8px 10px; margin-bottom: 6px; border: 1px solid var(--border-subtle, #E7DFD3); border-radius: 10px; background: var(--bg-surface, #FFF); cursor: pointer; color: var(--text-primary, #1C1917); }
  #sop-module-root .sop-stage[aria-current="true"] { border-color: var(--brand-primary, #7C4A21); background: var(--brand-soft, #F5EDE3); }
  #sop-module-root .sop-stage .no { font-size: var(--fs-sm, 14px); font-weight: 800; color: var(--brand-primary, #7C4A21); font-variant-numeric: tabular-nums; }
  #sop-module-root .sop-stage .nm { font-size: var(--fs-sm, 14px); font-weight: 700; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  #sop-module-root .sop-stage .pg { grid-column: 2; font-size: var(--fs-xs, 12.5px); color: var(--text-muted, #57534E); font-variant-numeric: tabular-nums; }
  #sop-module-root .sop-stage .pg.done { color: var(--status-ok, #047857); font-weight: 700; }
  #sop-module-root .sop-kv { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 4px 10px; margin-bottom: 12px; font-size: var(--fs-sm, 14px); color: var(--text-secondary, #44403C); }
  #sop-module-root .sop-kv dt { font-weight: 800; color: var(--text-muted, #57534E); }
  #sop-module-root .sop-kv dd { margin: 0; overflow-wrap: anywhere; }
  #sop-module-root .sop-tag { display: inline-block; margin: 0 6px 4px 0; padding: 2px 9px; border-radius: 999px; font-size: var(--fs-xs, 12.5px); font-weight: 700; background: var(--brand-soft, #F5EDE3); color: var(--brand-primary, #7C4A21); border: 1px solid var(--border-strong, #D6CBB9); }
  #sop-module-root .sop-tag.sla { background: var(--status-danger-bg, #FEF2F2); color: var(--status-danger, #DC2626); border-color: var(--status-danger, #DC2626); }
  #sop-module-root h4 { margin: 12px 0 6px; font-size: var(--fs-base, 16px); color: var(--text-primary, #1C1917); }
  #sop-module-root .sop-check { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 8px; align-items: start; padding: 6px 4px; font-size: var(--fs-base, 16px); line-height: 1.45; color: var(--text-secondary, #44403C); cursor: pointer; }
  #sop-module-root .sop-check input { width: 18px; height: 18px; margin-top: 3px; accent-color: var(--brand-accent, #0D9488); }
  #sop-module-root .sop-check.done span { color: var(--text-muted, #57534E); text-decoration: line-through; }
  #sop-module-root .sop-req { color: var(--status-danger, #DC2626); font-weight: 800; font-size: var(--fs-xs, 12.5px); margin-right: 4px; }
  #sop-module-root .sop-pit { margin: 0; padding: 8px 12px 8px 28px; background: var(--status-warn-bg, #FFFBEB); border-left: 4px solid var(--status-warn, #B45309); border-radius: 6px; font-size: var(--fs-sm, 14px); color: var(--text-secondary, #44403C); }
  #sop-module-root .sop-pit li { margin: 3px 0; }
  #sop-module-root .sop-jp { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 4px 10px; padding: 8px 4px; border-bottom: 1px solid var(--border-subtle, #E7DFD3); font-size: var(--fs-sm, 14px); }
  #sop-module-root .sop-jp b { color: var(--brand-primary, #7C4A21); font-variant-numeric: tabular-nums; }
  #sop-module-root .sop-jp .w { grid-column: 2; color: var(--text-muted, #57534E); }
  #sop-module-root .sop-note { margin: 8px 0 0; font-size: var(--fs-xs, 12.5px); color: var(--text-muted, #57534E); }
  #sop-module-root .sop-rhythm-list { margin: 6px 0 12px; padding-left: 20px; font-size: var(--fs-base, 16px); line-height: 1.55; color: var(--text-secondary, #44403C); }
  #sop-module-root .sop-rhythm-list li { margin: 4px 0; }
  #sop-module-root .sop-tpl-pre { margin: 10px 0; padding: 12px 14px; background: var(--bg-subtle, #FAF6F0); border: 1px solid var(--border-subtle, #E7DFD3); border-radius: 10px; font-family: inherit; font-size: var(--fs-base, 16px); line-height: 1.6; white-space: pre-wrap; color: var(--text-primary, #1C1917); }
  #sop-module-root .sop-copy-btn { border: 1px solid var(--brand-primary, #7C4A21); background: var(--brand-primary, #7C4A21); color: #FFF; border-radius: 8px; padding: 7px 14px; font-size: var(--fs-sm, 14px); font-weight: 700; cursor: pointer; white-space: nowrap; }
  #sop-module-root .sop-dl-row { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; gap: 6px 10px; align-items: baseline; padding: 7px 4px; border-bottom: 1px solid var(--border-subtle, #E7DFD3); font-size: var(--fs-sm, 14px); }
  #sop-module-root .sop-dl-val { font-weight: 800; color: var(--brand-primary, #7C4A21); font-variant-numeric: tabular-nums; white-space: nowrap; }
  @media (max-height: 599px), (max-width: 1023px) {
    #sop-module-root { height: auto; overflow: visible; }
    #sop-module-root .sop-shell { grid-template-columns: minmax(0, 1fr); }
    #sop-module-root .sop-scroll { overflow: visible; }
  }
}`;
    document.head.appendChild(el);
  }

  // ---- 資料載入 ----
  async function ensureData(rerender) {
    if (state.data || state.loading) return;
    state.loading = true;
    try {
      const [hbRes, rulesRes] = await Promise.all([
        fetch(DATA_URL, { cache: 'no-cache' }),
        fetch(RULES_URL, { cache: 'no-cache' }).catch(() => null)
      ]);
      if (!hbRes.ok) throw new Error(`HTTP ${hbRes.status}`);
      state.data = await hbRes.json();
      if (rulesRes && rulesRes.ok) {
        try {
          state.rules = await rulesRes.json();
          if (window.GA_V2) window.GA_V2.domainRules = state.rules;
        } catch (e) { /* graceful degrade */ }
      }
      state.error = '';
      let pick = {};
      try { pick = JSON.parse(localStorage.getItem(LS_PICK) || '{}') || {}; } catch (e) { /* noop */ }
      if (pick.docId) state.docId = pick.docId;
    } catch (e) {
      state.error = '讀不到手冊資料（需要以網站方式開啟，直接開檔案時瀏覽器會擋讀取）。';
    } finally {
      state.loading = false;
      if (typeof rerender === 'function') rerender();
    }
  }

  // ---- 畫面 ----
  function stageMatches(stage, q) {
    if (!q) return true;
    const hay = [stage.name, stage.deadline, stage.archive].concat(stage.checklist.map(c => c.text), stage.pitfalls || []).join(' ').toLowerCase();
    return hay.includes(q);
  }

  function renderStagesView(root) {
    const doc = currentDoc();
    if (!doc) { root.querySelector('.sop-shell').innerHTML = '<div class="sop-pane"><div class="sop-scroll">手冊內沒有可顯示的階段。</div></div>'; return; }
    const checks = loadChecks();
    const q = state.query.trim().toLowerCase();
    const visible = doc.stages.map((s, i) => ({ s, i })).filter(x => stageMatches(x.s, q));
    if (visible.length && !visible.some(x => x.i === state.stageIdx)) state.stageIdx = visible[0].i;
    const cur = doc.stages[state.stageIdx] || doc.stages[0];

    const tree = visible.length ? visible.map(({ s, i }) => {
      const p = stageProgress(doc, s, checks);
      const full = p.total > 0 && p.done === p.total;
      return `<button type="button" class="sop-stage" data-stage="${i}" aria-current="${i === state.stageIdx}">
        <span class="no">${h(String(s.order))}</span><span class="nm">${h(s.name)}</span>
        <span class="pg${full ? ' done' : ''}">${full ? '✔ ' : ''}${p.done}/${p.total} 項</span></button>`;
    }).join('') : '<div class="sop-note">找不到符合的階段，請換個關鍵字。</div>';

    const p = stageProgress(doc, cur, checks);
    const tags = [];
    if (cur.statutory) tags.push('<span class="sop-tag sla">法定死線</span>');
    (cur.jp || []).forEach(c => tags.push(`<span class="sop-tag" title="${h(jpName(c))}">${h(c)}${jpName(c) ? '・' + h(jpName(c)) : ''}</span>`));
    const checkHtml = cur.checklist.map((c, i) => {
      const on = !!checks[checkKey(doc.id, cur.order, i)];
      return `<label class="sop-check${on ? ' done' : ''}"><input type="checkbox" data-chk="${i}" ${on ? 'checked' : ''}><span>${c.required ? '<em class="sop-req">必</em>' : ''}${h(c.text)}</span></label>`;
    }).join('');
    const pit = (cur.pitfalls || []).length ? `<h4>踩雷提醒</h4><ul class="sop-pit">${cur.pitfalls.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : '';
    const tpl = (cur.templates || []).length ? `<dt>範本</dt><dd>${cur.templates.map(t => `<span class="sop-tag">${h(t)}</span>`).join('')}</dd>` : '';

    root.querySelector('.sop-shell').innerHTML = `
      <section class="sop-pane" aria-label="階段導覽"><div class="sop-hd">${h(doc.title)}<small>${h(doc.amount_band)}・更新 ${h(doc.updated)}</small></div><div class="sop-scroll">${tree}</div></section>
      <section class="sop-pane" aria-label="階段工作台"><div class="sop-hd">階段 ${h(String(cur.order))}｜${h(cur.name)}<small>檢核進度 ${p.done}/${p.total}</small></div>
        <div class="sop-scroll">
          <dl class="sop-kv"><dt>期限</dt><dd>${h(cur.deadline || '—')}</dd>${tags.length ? `<dt>內控／死線</dt><dd>${tags.join('')}</dd>` : ''}${tpl}<dt>歸檔位置</dt><dd>${h(cur.archive || '—')}</dd></dl>
          <h4>檢核清單</h4>${checkHtml}${pit}
          <p class="sop-note">勾選紀錄只存在這台電腦的瀏覽器，不會上傳。法定天數與金額門檻請以現行法規與機關規定為準。</p>
        </div></section>`;

    root.querySelectorAll('.sop-stage').forEach(b => b.addEventListener('click', () => { state.stageIdx = Number(b.dataset.stage); renderInto(root.parentElement || root); }));
    root.querySelectorAll('input[data-chk]').forEach(inp => inp.addEventListener('change', () => {
      const all = loadChecks();
      const k = checkKey(doc.id, cur.order, Number(inp.dataset.chk));
      if (inp.checked) all[k] = 1; else delete all[k];
      saveChecks(all);
      renderInto(root.parentElement || root);
    }));
  }

  function renderJpView(root) {
    const q = state.query.trim().toLowerCase();
    const rows = state.data.jp_modules.filter(m => !q || `${m.code} ${m.name} ${m.when}`.toLowerCase().includes(q));
    root.querySelector('.sop-shell').innerHTML = `
      <section class="sop-pane" style="grid-column:1 / -1"><div class="sop-hd">JP 內控模組對照<small>共 ${rows.length} 項（含 ZZ05）</small></div>
        <div class="sop-scroll">${rows.map(m => `<div class="sop-jp"><b>${h(m.code)}</b><span>${h(m.name)}</span><span class="w">${h(m.when || '')}</span></div>`).join('') || '<div class="sop-note">沒有符合的項目。</div>'}</div></section>`;
  }

  function isProcurementDoc(doc) {
    return !!(doc && (doc.category === '工程' || doc.category === '勞務' || doc.category === '財物') && Array.isArray(doc.stages) && doc.stages.length > 0);
  }

  function normStageName(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '').trim();
  }

  function activeProjects() {
    const rows = (window.appData && window.appData.tables && Array.isArray(window.appData.tables.Projects))
      ? window.appData.tables.Projects
      : [];
    return rows.filter(p => !p.is_deleted && p.status !== '已結案');
  }

  function openImportToProjectModal(doc) {
    if (typeof window.openModal !== 'function') return;
    const projects = activeProjects();
    if (!projects.length) {
      if (typeof window.toast === 'function') window.toast('目前沒有進行中的標案可匯入。');
      return;
    }
    const opts = projects.map(p => {
      const no = typeof window.formatProjectCaseNo === 'function' ? window.formatProjectCaseNo(p) : (p.case_no || p.project_id);
      return `<option value="${h(p.project_id)}">${h(no)}｜${h(p.project_name || '')}</option>`;
    }).join('');
    window.openModal(`📥 匯入手冊階段：${doc.title}`, `
      <p style="margin:0 0 10px;font-size:14px;color:var(--text-secondary,#44403C)">
        將本手冊共 <strong>${doc.stages.length} 個標準階段</strong>與檢核項目匯入既有標案的「階段進度（Project_Tasks）」。若該標案已有同名階段，只會補上缺少的階段，不覆蓋既有勾選紀錄。
      </p>
      <label style="display:block;font-size:14px;font-weight:700;margin-bottom:6px" for="sop-import-project">選擇目標標案</label>
      <select id="sop-import-project" style="width:100%;padding:8px 10px;font-size:14px;border:1px solid var(--border-strong,#D6CBB9);border-radius:8px;margin-bottom:10px">${opts}</select>
      <div style="max-height:220px;overflow:auto;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;padding:8px 10px;font-size:13px">
        ${doc.stages.map(s => `<div style="padding:3px 0"><strong>${h(String(s.order))}. ${h(s.name)}</strong>（${(s.checklist || []).length} 項檢核）</div>`).join('')}
      </div>
    `, `<button onclick="closeModal()">取消</button><button class="btn-primary" id="sop-confirm-import">📥 確認匯入階段</button>`);
    const btn = document.getElementById('sop-confirm-import');
    if (btn) {
      btn.addEventListener('click', () => {
        const sel = document.getElementById('sop-import-project');
        if (sel && sel.value) applyHandbookStagesToProject(sel.value, doc);
      });
    }
  }

  async function applyHandbookStagesToProject(projectId, doc) {
    const tasks = (window.appData && window.appData.tables && Array.isArray(window.appData.tables.Project_Tasks))
      ? window.appData.tables.Project_Tasks.filter(t => !t.is_deleted && t.project_id === projectId)
      : [];
    const existingNames = new Set(tasks.map(t => normStageName(t.stage_name)));
    const toAdd = doc.stages.filter(s => !existingNames.has(normStageName(s.name)));
    if (!toAdd.length) {
      if (typeof window.closeModal === 'function') window.closeModal();
      if (typeof window.toast === 'function') window.toast('該標案已包含全部手冊階段，未重複建立。');
      return;
    }
    let seqBase = 0;
    ((window.appData && window.appData.tables && window.appData.tables.Project_Tasks) || []).forEach(r => {
      const m = String(r.task_id || '').match(/(\d+)$/);
      if (m) seqBase = Math.max(seqBase, parseInt(m[1], 10));
    });
    const orderBase = tasks.reduce((mx, t) => Math.max(mx, Number(t.stage_order) || 0), 0);
    const ts = typeof window.nowStr === 'function' ? window.nowStr() : new Date().toISOString();
    const newRecs = toAdd.map((st, i) => ({
      task_id: `TSK-${String(seqBase + i + 1).padStart(4, '0')}`,
      project_id: projectId,
      stage_order: orderBase + i + 1,
      stage_name: st.name,
      plan_start: '',
      plan_end: '',
      actual_start: '',
      actual_end: '',
      sla_deadline: '',
      blocker_note: '',
      status: '未開始',
      checklist_json: JSON.stringify((st.checklist || []).map((it, j) => ({
        id: `chk_${orderBase + i + 1}_${j + 1}`,
        text: it.text,
        required: !!it.required,
        done: false,
        doc_no: '',
        done_date: ''
      }))),
      updated_at: ts,
      is_deleted: false
    }));
    if (typeof window.upsertLocal === 'function') {
      newRecs.forEach(t => window.upsertLocal('Project_Tasks', t, 'task_id'));
    }
    if (typeof window.closeModal === 'function') window.closeModal();
    if (typeof window.pushToCloud === 'function') {
      await window.pushToCloud({ action: 'batchUpsert', items: [{ table: 'Project_Tasks', records: newRecs }] });
    }
    if (typeof window.toast === 'function') {
      window.toast(`✅ 已匯入 ${newRecs.length} 個手冊階段至標案`);
    }
  }

  async function copyPlainText(text, label) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (typeof window.toast === 'function') window.toast(`📋 已複製「${label}」至剪貼簿`);
    } catch (e) {
      if (typeof window.toast === 'function') window.toast('複製失敗，請手動選取文字複製。');
    }
  }

  function renderRhythmView(root) {
    const rules = state.rules;
    if (!rules || !Array.isArray(rules.monthly_rhythm)) {
      root.querySelector('.sop-shell').innerHTML = '<div class="sop-pane" style="grid-column:1 / -1"><div class="sop-scroll">尚未載入年度節奏規則（ga-domain-rules.json）。</div></div>';
      return;
    }
    const nextMonth = (nowMonth % 12) + 1;
    const q = state.query.trim().toLowerCase();
    const months = rules.monthly_rhythm.filter(m => !q || `${m.month}月 ${m.theme} ${m.capsule} ${(m.focus || []).join(' ')}`.toLowerCase().includes(q));
    if (months.length && !months.some(m => m.month === state.month)) state.month = months[0].month;
    const cur = rules.monthly_rhythm.find(m => m.month === state.month) || rules.monthly_rhythm[0];
    const deadlines = rules.statutory_deadlines || [];
    const crossRules = rules.cross_module_rules || [];

    const navHtml = months.length ? months.map(m => {
      const badge = m.month === nowMonth ? '・本月' : (m.month === nextMonth ? '・下月' : '');
      return `<button type="button" class="sop-stage" data-month="${m.month}" aria-current="${m.month === cur.month}">
        <span class="no">${m.month}月</span><span class="nm">${h(m.theme)}</span>
        <span class="pg${m.month === nowMonth ? ' done' : ''}">${(m.focus || []).length} 項焦點${badge}</span></button>`;
    }).join('') : '<div class="sop-note">找不到符合的月份焦點。</div>';

    root.querySelector('.sop-shell').innerHTML = `
      <section class="sop-pane" aria-label="1至12月總務節奏"><div class="sop-hd">📅 1～12 月總務節奏<small>雙曆制（會計年度 × 學年度）・目前 ${nowMonth} 月</small></div><div class="sop-scroll">${navHtml}</div></section>
      <section class="sop-pane" aria-label="月份重點與法定死線"><div class="sop-hd">${cur.month} 月｜${h(cur.theme)}<small>${h(cur.capsule || '')}</small></div>
        <div class="sop-scroll">
          <h4>本月必辦重點</h4>
          <ul class="sop-rhythm-list">${(cur.focus || []).map(f => `<li>${h(f)}</li>`).join('')}</ul>
          <h4>法定死線與門檻速查（共 ${deadlines.length} 項）</h4>
          <div>${deadlines.map(d => `<div class="sop-dl-row"><span class="sop-tag">${h(d.category)}</span><div><strong>${h(d.name)}</strong><div class="sop-note">${h(d.note || '')}</div></div><span class="sop-dl-val">${h(d.value)}</span></div>`).join('')}</div>
          <h4>跨模組防呆連動規則</h4>
          <ul class="sop-pit">${crossRules.map(r => `<li><strong>${h(r.trigger)}</strong> → ${h(r.action)}</li>`).join('')}</ul>
        </div></section>`;

    root.querySelectorAll('[data-month]').forEach(b => b.addEventListener('click', () => {
      state.month = Number(b.dataset.month);
      renderInto(root.parentElement || root);
    }));
  }

  function renderTemplatesView(root) {
    const rules = state.rules;
    const all = (rules && Array.isArray(rules.quick_templates)) ? rules.quick_templates : [];
    if (!all.length) {
      root.querySelector('.sop-shell').innerHTML = '<div class="sop-pane" style="grid-column:1 / -1"><div class="sop-scroll">尚未載入催辦與公文範本（ga-domain-rules.json）。</div></div>';
      return;
    }
    const q = state.query.trim().toLowerCase();
    const visible = all.map((t, i) => ({ t, i })).filter(x => !q || `${x.t.category} ${x.t.title} ${x.t.body}`.toLowerCase().includes(q));
    if (visible.length && !visible.some(x => x.i === state.tplIdx)) state.tplIdx = visible[0].i;
    const cur = all[state.tplIdx] || all[0];

    const listHtml = visible.length ? visible.map(({ t, i }) => `<button type="button" class="sop-stage" data-tpl="${i}" aria-current="${i === state.tplIdx}">
      <span class="no">${i + 1}</span><span class="nm">${h(t.title)}</span>
      <span class="pg">${h(t.category)}</span></button>`).join('') : '<div class="sop-note">找不到符合的範本。</div>';

    root.querySelector('.sop-shell').innerHTML = `
      <section class="sop-pane" aria-label="範本清單"><div class="sop-hd">📋 催辦與公文範本<small>去識別標準骨架・共 ${visible.length} 份</small></div><div class="sop-scroll">${listHtml}</div></section>
      <section class="sop-pane" aria-label="範本內容"><div class="sop-hd">${h(cur.title)}<small>${h(cur.security || cur.category)}</small></div>
        <div class="sop-scroll">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="sop-tag">${h(cur.category)}</span>
            <button type="button" class="sop-copy-btn" data-action="copy-tpl">📋 一鍵複製純文字</button>
          </div>
          <pre class="sop-tpl-pre">${h(cur.body)}</pre>
          <p class="sop-note">本範本僅含通用佔位符【…】，複製貼入公文系統或通訊軟體前請依實際案件填入數據與日期。</p>
        </div></section>`;

    root.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => {
      state.tplIdx = Number(b.dataset.tpl);
      renderInto(root.parentElement || root);
    }));
    const copyBtn = root.querySelector('[data-action="copy-tpl"]');
    if (copyBtn) copyBtn.addEventListener('click', () => copyPlainText(cur.body, cur.title));
  }

  function renderInto(container) {
    injectStyles();
    if (!state.data) {
      container.innerHTML = `<div id="sop-module-root"><div class="sop-pane" style="padding:24px"><div class="sop-hd">SOP 手冊</div><div class="sop-scroll">${state.error ? h(state.error) : '載入手冊中…'}</div></div></div>`;
      ensureData(() => renderInto(container));
      return;
    }
    const docs = stagedDocs();
    const doc = currentDoc();
    const canImport = state.view === 'stages' && isProcurementDoc(doc) && activeProjects().length > 0 && typeof window.openModal === 'function';
    container.innerHTML = `<div id="sop-module-root">
      <div class="sop-bar" role="toolbar" aria-label="手冊選擇">
        ${docs.map(d => `<button type="button" class="sop-chip" data-doc="${h(d.id)}" aria-pressed="${state.view === 'stages' && doc && d.id === doc.id}">${h(d.category)}</button>`).join('')}
        <button type="button" class="sop-chip" data-view="jp" aria-pressed="${state.view === 'jp'}">JP 內控對照</button>
        ${state.rules ? `<button type="button" class="sop-chip" data-view="rhythm" aria-pressed="${state.view === 'rhythm'}">📅 年度節奏雷達</button><button type="button" class="sop-chip" data-view="templates" aria-pressed="${state.view === 'templates'}">📋 催辦與公文範本</button>` : ''}
        ${canImport ? '<button type="button" class="sop-import-btn" data-action="import-project">📥 匯入至標案</button>' : ''}
        <input class="sop-search" type="search" placeholder="搜尋階段、檢核項、月份或範本…" value="${h(state.query)}" aria-label="搜尋手冊">
      </div><div class="sop-shell"></div></div>`;
    const root = container.querySelector('#sop-module-root');
    if (state.view === 'jp') renderJpView(root);
    else if (state.view === 'rhythm') renderRhythmView(root);
    else if (state.view === 'templates') renderTemplatesView(root);
    else renderStagesView(root);

    root.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => {
      state.view = 'stages'; state.docId = b.dataset.doc; state.stageIdx = 0;
      try { localStorage.setItem(LS_PICK, JSON.stringify({ docId: state.docId })); } catch (e) { /* noop */ }
      renderInto(container);
    }));
    root.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
      state.view = b.dataset.view;
      renderInto(container);
    }));
    const importBtn = root.querySelector('[data-action="import-project"]');
    if (importBtn && doc) {
      importBtn.addEventListener('click', () => openImportToProjectModal(doc));
    }
    const inp = root.querySelector('.sop-search');
    let composing = false;
    inp.addEventListener('compositionstart', () => { composing = true; });
    inp.addEventListener('compositionend', () => { composing = false; state.query = inp.value; renderInto(container); focusSearch(container); });
    inp.addEventListener('input', () => { if (composing) return; state.query = inp.value; renderInto(container); focusSearch(container); });
  }

  function focusSearch(container) {
    const el = container.querySelector('.sop-search');
    if (el) { el.focus(); const n = el.value.length; el.setSelectionRange(n, n); }
  }

  registry.registerModule({
    id: 'sop-handbook',
    title: 'SOP 手冊',
    navGroup: 'procurement',
    icon: '📘',
    version: 'v1.0',
    getSummaryTile() {
      const docs = state.data ? stagedDocs() : [];
      const n = docs.reduce((a, d) => a + d.stages.length, 0);
      return { id: 'sop-handbook', icon: '📘', title: 'SOP 手冊', kpi: String(n), unit: '個階段', tone: 'teal', redCount: 0, amberCount: 0, subText: state.data ? `${docs.length} 本流程手冊` : '開啟後載入' };
    },
    getAlerts() { return []; },
    renderView(container) { renderInto(container); }
  });

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/modules/handbook-v2.js', 'v1.0', 'SOP 手冊階段導覽與檢核工作台');
  }
})();
