/**
 * ============================================================================
 * 總務行政戰情助理 — 手機巡檢模式殼層 (< 768px 底部 4 鈕導覽)
 * File: src/shell/mobile-shell.js
 * 依 /grill-me 批次 ③ 定案：
 *  1. ✅ 必辦：今天／本週／30日必辦清單，可直接勾完成同步雲端（含 PR#19 保護與 8 秒復原）
 *  2. 📋 標案：搜尋＋唯讀詳情卡（進度、預算／決標／已付金額／執行率、廠商、各階段時間軸）
 *  3. 📝 便利貼：大框多行隨手記交辦＋勾選完成／刪除
 *  4. ☰ 更多：其餘全部業務模組以唯讀單欄卡片瀏覽（可看不可改，防止手機誤觸）
 * ============================================================================
 */
(function initMobileInspectionShell() {
  'use strict';

  const MOBILE_BP = 768;

  const mState = {
    tab: 'todos',          // 'todos' | 'projects' | 'memos' | 'more'
    todoBucket: 'URGENT7', // 'URGENT7' | 'DAYS30' | 'ALL'
    projTrack: 'TENDER',   // 'TENDER' | 'MICRO' | 'ALL'
    projQuery: '',
    detailProjId: '',      // 非空時顯示該標案唯讀詳情卡
    showDoneMemos: false,
    moreSubKey: '',        // '' | 'statutory' | 'routines' | 'venues' | 'assets' | 'safety' | 'utilities' | 'solar' | 'gantt'
    venueDate: ''          // 手機唯讀場地檢視日期
  };

  function getStore() { return (window.GA_V2 && window.GA_V2.store) || null; }
  function getDomain() { return (window.GA_V2 && window.GA_V2.domain) || null; }
  function getFx() { return (window.GA_V2 && window.GA_V2.fx) || null; }

  function h(s) {
    const dm = getDomain();
    return dm ? dm.escHtml(s) : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function roc(ymd, opts) {
    const dm = getDomain();
    return dm ? dm.formatRoc(ymd, opts) : String(ymd || '');
  }

  function rocYm(ym) {
    const m = String(ym || '').match(/^(\d{4})-(\d{2})/);
    return m ? `${Number(m[1]) - 1911}/${m[2]}` : String(ym || '');
  }

  function money(n) {
    const dm = getDomain();
    return dm ? dm.formatMoney(n) : ('NT$ ' + (Number(n) || 0).toLocaleString('en-US'));
  }

  function today() {
    const dm = getDomain();
    return dm ? dm.todayIso() : new Date().toISOString().slice(0, 10);
  }

  function isMobileViewport() {
    return window.innerWidth < MOBILE_BP;
  }

  function shiftIsoDate(ymd, deltaDays) {
    const d = new Date((ymd || today()) + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return today();
    d.setDate(d.getDate() + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function ensureShellHost() {
    let host = document.getElementById('ga-mobile-shell');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ga-mobile-shell';
      host.setAttribute('aria-label', '手機巡檢模式');
      document.body.appendChild(host);
      bindMobileEvents(host);
    }
    return host;
  }

  // --------------------------------------------------------------------------
  // 1. ✅ 必辦頁籤（可直接打卡完成：例行／保養、標案當前階段、交辦 Memo）
  // --------------------------------------------------------------------------
  function findActionableTarget(alertItem, appData) {
    const tables = (appData && appData.tables) || {};
    // 1) 例行事務（含設備綁定保養）
    if (alertItem.routineId) {
      const r = (tables.Annual_Routines || []).find(x => x.routine_id === alertItem.routineId);
      if (r) return { kind: 'routine', routine: r };
    }
    if (alertItem.module === 'routine' || /例行/.test(String(alertItem.badge || ''))) {
      const r = (tables.Annual_Routines || []).find(x => x.is_active !== false && String(alertItem.fullTitle || alertItem.title || '').includes(x.title));
      if (r) return { kind: 'routine', routine: r };
    }
    // 2) Memo 交辦
    if (alertItem.module === 'memo' || /Memo|交辦/.test(String(alertItem.badge || ''))) {
      const m = (tables.Quick_Memos || []).find(x => !x.is_done && String(alertItem.fullTitle || alertItem.title || '').includes(x.content));
      if (m) return { kind: 'memo', memo: m };
    }
    // 3) 標案階段或標案提醒
    const allProjs = (tables.Projects || []).filter(p => !p.is_deleted);
    const hitProj = allProjs.find(p =>
      (alertItem.projectId && p.project_id === alertItem.projectId) ||
      (p.project_name && String(alertItem.fullTitle || alertItem.title || '').includes(p.project_name))
    );
    if (hitProj) {
      const tasks = (tables.Project_Tasks || [])
        .filter(t => t.project_id === hitProj.project_id && !t.is_deleted)
        .sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
      const nextStage = tasks.find(t => t.status !== '已完成');
      return { kind: 'project', project: hitProj, nextStage: nextStage || null };
    }
    return null;
  }

  function renderTodosTabHTML(appData, allAlerts) {
    const urgent7 = allAlerts.filter(a => a.tier <= 1);
    const days30 = allAlerts.filter(a => a.tier === 2);

    let bucket = mState.todoBucket;
    let list = urgent7;
    if (bucket === 'URGENT7' && urgent7.length === 0 && days30.length > 0) {
      list = days30;
    } else if (bucket === 'DAYS30') {
      list = days30;
    } else if (bucket === 'ALL') {
      list = allAlerts;
    }

    const emptyHtml = getFx()
      ? getFx().emptyStateSvg('ok', '目前沒有待辦急件', '可切換「30日內」或「全部」提前檢視後續排程。')
      : '<div class="empty-state">目前沒有待辦急件</div>';

    return `
      <div class="gam-sec-hd">
        <h2 class="gam-sec-title">✅ 近期必辦巡檢</h2>
        <span class="gam-badge">${urgent7.length ? `急件 ${urgent7.length} 筆` : '進度正常'}</span>
      </div>

      <div class="gam-pills" role="tablist" aria-label="必辦時間範圍">
        <button type="button" class="gam-pill ${bucket === 'URGENT7' ? 'is-active' : ''}" data-gam-act="todo-bucket" data-val="URGENT7">🔴 7日內 (${urgent7.length})</button>
        <button type="button" class="gam-pill ${bucket === 'DAYS30' ? 'is-active' : ''}" data-gam-act="todo-bucket" data-val="DAYS30">🟡 30日內 (${days30.length})</button>
        <button type="button" class="gam-pill ${bucket === 'ALL' ? 'is-active' : ''}" data-gam-act="todo-bucket" data-val="ALL">全部 (${allAlerts.length})</button>
      </div>

      ${list.length ? list.map(a => {
        const origIdx = allAlerts.indexOf(a);
        const lvCls = a.effectiveLevel === 'red' ? 'lv-red' : a.effectiveLevel === 'amber' ? 'lv-amber' : 'lv-walnut';
        const bCls = a.effectiveLevel === 'red' ? 'red' : a.effectiveLevel === 'amber' ? 'amber' : '';
        const target = findActionableTarget(a, appData);
        let primaryBtn = '';
        if (target && target.kind === 'routine') {
          const sch = getDomain().computeRoutineSchedule(target.routine);
          primaryBtn = `<button type="button" class="gam-btn gam-btn-ok" data-gam-act="done-routine" data-rid="${h(target.routine.routine_id)}" data-cycle="${h(sch.cycle || '')}">✓ 完成本期</button>`;
        } else if (target && target.kind === 'memo') {
          primaryBtn = `<button type="button" class="gam-btn gam-btn-ok" data-gam-act="done-memo" data-mid="${h(target.memo.memo_id)}">✓ 勾選完成</button>`;
        } else if (target && target.kind === 'project') {
          primaryBtn = `
            ${target.nextStage ? `<button type="button" class="gam-btn gam-btn-ok" data-gam-act="done-stage" data-tid="${h(target.nextStage.task_id)}">✓ 完成「${h(target.nextStage.stage_name.slice(0, 8))}」</button>` : ''}
            <button type="button" class="gam-btn" data-gam-act="open-proj" data-pid="${h(target.project.project_id)}">📋 查標案</button>
          `;
        }
        return `
          <article class="gam-card ${lvCls}">
            <div class="gam-card-top">
              <span class="gam-badge ${bCls}">${h(a.badge || '提醒')}</span>
              <span class="gam-badge ${a.tier === 0 ? 'red' : ''}">${h(a.relLabel)}${a.rocDue ? `・${h(a.rocDue)}` : ''}</span>
            </div>
            <div class="gam-card-title">${h(a.cleanTitle || a.title)}</div>
            <div class="gam-card-meta">👉 ${h(a.actionHint || a.detail || '')}</div>
            <div class="gam-card-actions">
              ${primaryBtn}
              <button type="button" class="gam-btn" data-gam-act="copy-nudge" data-idx="${origIdx}">📋 催辦詞</button>
            </div>
          </article>
        `;
      }).join('') : emptyHtml}
    `;
  }

  // --------------------------------------------------------------------------
  // 2. 📋 標案頁籤（搜尋 ＋ 開會唯讀進度／金額／廠商詳情卡）
  // --------------------------------------------------------------------------
  function renderProjectDetailReadonlyHTML(p, appData) {
    const dm = getDomain();
    const sm = dm.smartTitle(p.project_name);
    const isMicro = dm.isMicroPurchase(p);
    const tasks = ((appData.tables && appData.tables.Project_Tasks) || [])
      .filter(t => t.project_id === p.project_id && !t.is_deleted)
      .sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
    const prog = typeof calcProjectProgress === 'function'
      ? calcProjectProgress(p.project_id)
      : { pct: 0, currentStage: '尚未設定' };

    const budget = Number(p.budget_amount) || 0;
    const award = Number(p.award_amount) || 0;
    const paid = Number(p.paid_amount) || 0;
    const denom = award || budget;
    const execPct = denom > 0 ? Math.min(100, Math.round((paid / denom) * 1000) / 10) : 0;
    const unpaid = Math.max(0, denom - paid);
    const nextTask = tasks.find(t => t.status !== '已完成');

    return `
      <div class="gam-sec-hd">
        <button type="button" class="gam-btn" data-gam-act="close-proj">← 返回標案清單</button>
        <span class="gam-badge">🔒 唯讀詳情卡</span>
      </div>

      <article class="gam-card lv-walnut">
        <div class="gam-card-top">
          <span class="gam-badge">${isMicro ? '🔧 小額契約' : '🏛️ 上網招標'}・${h(p.procurement_type || '-')}</span>
          <span class="gam-badge green">進度 ${prog.pct}%</span>
        </div>
        <div class="gam-card-title">${h(sm.cleanTitle)}</div>
        <div class="gam-card-meta">
          案號：${h(p.project_id)} ｜ 狀態：<strong>${h(p.status || '執行中')}</strong><br>
          廠商：<strong>${h(p.vendor_name || '尚未決標／待登錄')}</strong><br>
          決標方式：${h(p.award_method || p.threshold_tier || '-')}
          ${p.orig_end_date ? `<br>履約迄日：${h(roc(p.orig_end_date))}` : ''}
          ${p.acceptance_date ? ` ｜ 驗收日：${h(roc(p.acceptance_date))}` : ''}
          ${p.warranty_end_date ? `<br>🛡️ 保固到期：<strong>${h(roc(p.warranty_end_date))}</strong>` : ''}
        </div>

        <div class="gam-fund-grid">
          <div class="gam-fund-box">
            <div class="gam-fund-lbl">① 預算金額</div>
            <div class="gam-fund-val">${budget ? h(money(budget)) : '未填預算'}</div>
          </div>
          <div class="gam-fund-box">
            <div class="gam-fund-lbl">② 決標金額</div>
            <div class="gam-fund-val">${award ? h(money(award)) : '尚未決標'}</div>
          </div>
          <div class="gam-fund-box">
            <div class="gam-fund-lbl">③ 已付金額</div>
            <div class="gam-fund-val">${h(money(paid))}</div>
          </div>
          <div class="gam-fund-box">
            <div class="gam-fund-lbl">④ 執行率／未付</div>
            <div class="gam-fund-val">${execPct}% <small style="font-size:12.5px;color:var(--text-muted)">(餘 ${h(money(unpaid))})</small></div>
          </div>
        </div>

        ${nextTask ? `
          <div class="gam-readonly-banner">
            🧭 目前階段：第 ${nextTask.stage_order} 階段「${h(nextTask.stage_name)}」
            ${nextTask.planned_end ? `（預定迄 ${h(roc(nextTask.planned_end))}）` : ''}
          </div>
        ` : ''}
      </article>

      <div class="gam-sec-hd" style="margin-top:4px">
        <h3 class="gam-sec-title" style="font-size:16px">📑 各階段進度時間軸（唯讀）</h3>
        <span class="gam-badge">${tasks.filter(t => t.status === '已完成').length}/${tasks.length} 階段</span>
      </div>

      ${tasks.length ? tasks.map(t => {
        const done = t.status === '已完成';
        let chks = [];
        try { chks = JSON.parse(t.checklist_json || '[]'); } catch {}
        const doneChk = Array.isArray(chks) ? chks.filter(c => c.done).length : 0;
        return `
          <div class="gam-card ${done ? '' : 'lv-amber'}" style="padding:10px 12px;gap:4px">
            <div class="gam-card-top">
              <strong style="font-size:14.5px;color:var(--text-primary)">${done ? '✅' : '⏳'} ${t.stage_order}. ${h(t.stage_name)}</strong>
              <span class="gam-badge ${done ? 'green' : 'amber'}">${h(t.status || '未開始')}</span>
            </div>
            <div class="gam-card-meta">
              預定迄：${t.planned_end ? h(roc(t.planned_end)) : '—'}
              ${t.actual_date ? ` ｜ 完成日：${h(roc(t.actual_date))}` : ''}
              ${Array.isArray(chks) && chks.length ? ` ｜ 檢核 ${doneChk}/${chks.length}` : ''}
              ${t.note ? `<br>備註：${h(t.note)}` : ''}
            </div>
          </div>
        `;
      }).join('') : '<div class="gam-card"><div class="gam-card-meta">此標案尚未建立細部階段。</div></div>'}
    `;
  }

  function renderProjectsTabHTML(appData) {
    const dm = getDomain();
    const all = ((appData.tables && appData.tables.Projects) || []).filter(p => !p.is_deleted);

    if (mState.detailProjId) {
      const hit = all.find(p => p.project_id === mState.detailProjId);
      if (hit) return renderProjectDetailReadonlyHTML(hit, appData);
      mState.detailProjId = '';
    }

    const tenderList = all.filter(p => dm.isFormalTender(p));
    const microList = all.filter(p => dm.isMicroPurchase(p));
    let scoped = mState.projTrack === 'TENDER' ? tenderList : mState.projTrack === 'MICRO' ? microList : all;

    const q = mState.projQuery.trim().toLowerCase();
    if (q) {
      scoped = scoped.filter(p => `${p.project_name} ${p.project_id} ${p.vendor_name || ''} ${p.status || ''}`.toLowerCase().includes(q));
    }

    return `
      <div class="gam-sec-hd">
        <h2 class="gam-sec-title">📋 標案會議速查</h2>
        <span class="gam-badge">🔒 唯讀防誤觸</span>
      </div>

      <input id="gam-proj-search" type="search" class="gam-input"
             placeholder="🔍 搜尋標案名稱、廠商、案號..."
             value="${h(mState.projQuery)}"
             aria-label="搜尋標案">

      <div class="gam-pills" role="tablist">
        <button type="button" class="gam-pill ${mState.projTrack === 'TENDER' ? 'is-active' : ''}" data-gam-act="proj-track" data-val="TENDER">🏛️ 上網招標 (${tenderList.length})</button>
        <button type="button" class="gam-pill ${mState.projTrack === 'MICRO' ? 'is-active' : ''}" data-gam-act="proj-track" data-val="MICRO">🔧 小額契約 (${microList.length})</button>
        <button type="button" class="gam-pill ${mState.projTrack === 'ALL' ? 'is-active' : ''}" data-gam-act="proj-track" data-val="ALL">全部 (${all.length})</button>
      </div>

      <div id="gam-proj-results" style="display:flex;flex-direction:column;gap:10px">
        ${renderProjectsCardsOnlyHTML(scoped)}
      </div>
    `;
  }

  function renderProjectsCardsOnlyHTML(scoped) {
    const dm = getDomain();
    if (!scoped.length) {
      return getFx()
        ? getFx().emptyStateSvg('search', '找不到相符標案', '請調整上方分類或搜尋關鍵字。')
        : '<div class="empty-state">找不到相符標案</div>';
    }
    return scoped.map(p => {
      const sm = dm.smartTitle(p.project_name);
      const isMicro = dm.isMicroPurchase(p);
      const prog = typeof calcProjectProgress === 'function'
        ? calcProjectProgress(p.project_id)
        : { pct: 0, currentStage: '—' };
      const amt = Number(p.award_amount) || Number(p.budget_amount) || 0;
      const paid = Number(p.paid_amount) || 0;
      return `
        <article class="gam-card ${isMicro ? 'lv-amber' : 'lv-walnut'}" data-gam-act="open-proj" data-pid="${h(p.project_id)}" style="cursor:pointer">
          <div class="gam-card-top">
            <span class="gam-badge">${isMicro ? '🔧 小額' : '🏛️ 招標'}・${h(p.procurement_type || '-')}</span>
            <span class="gam-badge green">${prog.pct}%</span>
          </div>
          <div class="gam-card-title">${h(sm.cleanTitle)}</div>
          <div class="gam-card-meta">
            廠商：<strong>${h(p.vendor_name || '待決標')}</strong><br>
            金額：${amt ? h(money(amt)) : '未填'}（已付 ${h(money(paid))}）<br>
            階段：${h(prog.currentStage || p.status || '—')}
          </div>
        </article>
      `;
    }).join('');
  }

  // --------------------------------------------------------------------------
  // 3. 📝 便利貼頁籤（大字多行隨手記 ＋ 勾選結案）
  // --------------------------------------------------------------------------
  function renderMemosTabHTML(appData) {
    const allMemos = ((appData.tables && appData.tables.Quick_Memos) || []).filter(m => !m.is_deleted);
    const openList = allMemos.filter(m => !m.is_done);
    const doneList = allMemos.filter(m => m.is_done);
    const shown = mState.showDoneMemos ? doneList : openList;

    return `
      <div class="gam-sec-hd">
        <h2 class="gam-sec-title">📝 隨手記交辦便利貼</h2>
        <button type="button" class="gam-btn" data-gam-act="toggle-done-memos">
          ${mState.showDoneMemos ? `返回待辦 (${openList.length})` : `已完成 (${doneList.length})`}
        </button>
      </div>

      <section class="gam-card lv-walnut" aria-label="新增交辦事項">
        <textarea id="gam-memo-input" class="gam-textarea" rows="3"
                  placeholder="巡視校園或會議交辦隨手記（支援多行輸入）..."></textarea>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="gam-memo-tag" class="gam-select" aria-label="交辦來源">
            <option value="校長交辦">校長交辦</option>
            <option value="處室需求">處室需求</option>
            <option value="廠商追蹤">廠商追蹤</option>
            <option value="現場會勘">現場會勘</option>
            <option value="自訂備忘">自訂備忘</option>
          </select>
          <select id="gam-memo-prio" class="gam-select" aria-label="優先級">
            <option value="一般">一般優先</option>
            <option value="重要">🟠 重要</option>
            <option value="緊急">🔴 緊急</option>
          </select>
        </div>
        <div style="display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center">
          <input id="gam-memo-due" type="text" inputmode="numeric" class="gam-input"
                 placeholder="期限 115/12/09（選填）" aria-label="選填完成期限（民國年月日）">
          <label class="gam-icon-btn" style="position:relative;overflow:hidden;cursor:pointer" title="點選月曆填入民國日期" aria-label="點選月曆">
            📅
            <input id="gam-memo-due-picker" type="date"
                   style="position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%"
                   aria-label="月曆選擇器">
          </label>
          <button type="button" class="gam-btn gam-btn-primary" data-gam-act="add-memo">＋ 記交辦</button>
        </div>
      </section>

      ${shown.length ? shown.map(m => `
        <article class="gam-card ${m.priority === '緊急' ? 'lv-red' : m.priority === '重要' ? 'lv-amber' : ''}">
          <div class="gam-card-top">
            <span class="gam-badge ${m.priority === '緊急' ? 'red' : m.priority === '重要' ? 'amber' : ''}">${h(m.source_tag || '備忘')}・${h(m.priority || '一般')}</span>
            ${m.due_date ? `<span class="gam-badge">期限 ${h(roc(m.due_date))}</span>` : ''}
          </div>
          <div class="gam-card-title" style="white-space:pre-wrap;${m.is_done ? 'text-decoration:line-through;color:var(--text-muted)' : ''}">${h(m.content)}</div>
          <div class="gam-card-actions">
            <button type="button" class="gam-btn ${m.is_done ? '' : 'gam-btn-ok'}" data-gam-act="toggle-memo" data-mid="${h(m.memo_id)}" data-next="${m.is_done ? '0' : '1'}">
              ${m.is_done ? '↺ 移回待辦' : '✓ 標記完成'}
            </button>
            <button type="button" class="gam-btn" data-gam-act="del-memo" data-mid="${h(m.memo_id)}">🗑️ 刪除</button>
          </div>
        </article>
      `).join('') : (getFx() ? getFx().emptyStateSvg('todos', mState.showDoneMemos ? '尚無已完成交辦' : '目前無待辦便利貼', '上方多行輸入框寫完點「＋ 記交辦」即可雲端同步。') : '<div class="empty-state">尚無交辦事項</div>')}
    `;
  }

  // --------------------------------------------------------------------------
  // 4. ☰ 更多頁籤（其餘業務模組以唯讀單欄卡片瀏覽，安全不誤觸）
  // --------------------------------------------------------------------------
  function renderMoreSubViewHTML(subKey, appData) {
    const store = getStore();
    const dm = getDomain();
    const tables = (appData && appData.tables) || {};
    const backHeader = (title) => `
      <div class="gam-sec-hd">
        <button type="button" class="gam-btn" data-gam-act="more-back">← 返回更多</button>
        <h2 class="gam-sec-title" style="font-size:17px">${h(title)}</h2>
      </div>
      <div class="gam-readonly-banner">🔒 手機唯讀瀏覽模式（如需新增或修改設定請於桌機開啟）</div>
    `;

    if (subKey === 'statutory') {
      const st = typeof window.calcStatutoryProcurementStats === 'function'
        ? window.calcStatutoryProcurementStats()
        : null;
      const rows = (st && st.records) ? st.records.slice(0, 25) : store.getTable('Statutory_Purchases');
      return `
        ${backHeader('🧾 小額與綠優採')}
        ${st ? `
          <div class="gam-fund-grid">
            <div class="gam-fund-box">
              <div class="gam-fund-lbl">§14 最高分類累計</div>
              <div class="gam-fund-val">${h(money(st.topCat?.sum || 0))}</div>
              <div class="gam-card-meta" style="font-size:12.5px">${h(st.topCat?.category || '無')}（餘 ${h(money(st.topCat?.remain ?? 150000))}）</div>
            </div>
            <div class="gam-fund-box">
              <div class="gam-fund-lbl">🌿 綠採 ／ 🤝 優採</div>
              <div class="gam-fund-val">${st.greenPct ?? '—'}% ／ ${st.prioPct ?? '—'}%</div>
              <div class="gam-card-meta" style="font-size:12.5px">目標 ≥95% ／ 法定 ≥5%</div>
            </div>
          </div>
        ` : ''}
        ${rows.length ? rows.map(r => `
          <div class="gam-card">
            <div class="gam-card-top">
              <span class="gam-badge">${h(roc(r.purchase_date || ''))}・${h(r.category || '小額')}</span>
              <strong style="font-size:15px" class="tabular-nums">${h(money(r.amount))}</strong>
            </div>
            <div class="gam-card-title">${h(r.item_name || r.title || '採購項目')}</div>
            <div class="gam-card-meta">廠商：${h(r.vendor_name || '—')} ${r.is_green ? '｜🌿綠採' : ''} ${r.is_priority ? '｜🤝優採' : ''}</div>
          </div>
        `).join('') : '<div class="gam-card"><div class="gam-card-meta">本年度尚無小額採購紀錄。</div></div>'}
      `;
    }

    if (subKey === 'routines') {
      const list = (tables.Annual_Routines || [])
        .filter(r => r.is_active !== false)
        .map(r => ({ r, sch: dm.computeRoutineSchedule(r) }))
        .sort((a, b) => (a.sch.diffDays ?? 999) - (b.sch.diffDays ?? 999));
      return `
        ${backHeader('🔁 例行與續約')}
        ${list.length ? list.map(({ r, sch }) => `
          <div class="gam-card ${sch.diffDays < 0 ? 'lv-red' : sch.diffDays <= 7 ? 'lv-amber' : ''}">
            <div class="gam-card-top">
              <span class="gam-badge">${h(r.recurrence_type || '定期')}・期別 ${h(sch.cycle || '-')}</span>
              <span class="gam-badge ${sch.diffDays < 0 ? 'red' : sch.diffDays <= 7 ? 'amber' : 'green'}">
                ${sch.diffDays < 0 ? `逾期 ${Math.abs(sch.diffDays)} 天` : `剩 ${sch.diffDays} 天`}（${h(roc(sch.dueDate))}）
              </span>
            </div>
            <div class="gam-card-title">${h(r.title)}</div>
            ${r.note ? `<div class="gam-card-meta">${h(r.note)}</div>` : ''}
          </div>
        `).join('') : '<div class="gam-card"><div class="gam-card-meta">尚無列管例行業務。</div></div>'}
      `;
    }

    if (subKey === 'venues') {
      const ymd = mState.venueDate || today();
      const bookings = store.getTable('Venue_Bookings').filter(b => b.booking_date === ymd || b.date === ymd);
      return `
        ${backHeader('🏟️ 場地借用當日概況')}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
          <button type="button" class="gam-btn" data-gam-act="venue-day" data-delta="-1">◀ 前一天</button>
          <strong style="font-size:15px" class="tabular-nums">${h(roc(ymd, { withWeekday: true }))}</strong>
          <button type="button" class="gam-btn" data-gam-act="venue-day" data-delta="1">後一天 ▶</button>
        </div>
        ${bookings.length ? bookings.map(b => `
          <div class="gam-card lv-walnut">
            <div class="gam-card-top">
              <span class="gam-badge">${h(b.space_name || b.space_id || '場地')}</span>
              <span class="gam-badge green">${h(b.start_time || '')}～${h(b.end_time || '')}</span>
            </div>
            <div class="gam-card-title">${h(b.event_title || b.purpose || '場地借用')}</div>
            <div class="gam-card-meta">借用單位：${h(b.borrower_unit || b.org_name || '—')}</div>
          </div>
        `).join('') : `<div class="gam-card"><div class="gam-card-meta">📅 ${h(roc(ymd))} 目前無登記借用紀錄，全校場地空閒。</div></div>`}
      `;
    }

    if (subKey === 'assets') {
      const items = store.getTable('Asset_Inventory');
      return `
        ${backHeader('📦 設備與耗材庫存')}
        ${items.length ? items.map(a => {
          const low = a.kind === '庶務耗材' && Number(a.qty) <= Number(a.safety_qty || 0);
          return `
            <div class="gam-card ${low ? 'lv-red' : ''}">
              <div class="gam-card-top">
                <span class="gam-badge ${low ? 'red' : ''}">${h(a.kind || '設備')}${low ? '・⚠️待補貨' : ''}</span>
                <strong style="font-size:15px" class="tabular-nums">${Number(a.qty) || 0} ${h(a.unit || '件')}</strong>
              </div>
              <div class="gam-card-title">${h(a.name)}</div>
              <div class="gam-card-meta">地點：${h(a.location || '—')}${a.note ? ` ｜ ${h(a.note)}` : ''}</div>
            </div>
          `;
        }).join('') : '<div class="gam-card"><div class="gam-card-meta">目前已開啟預設設備與耗材清單，可於桌機端編輯盤點數量。</div></div>'}
      `;
    }

    if (subKey === 'safety') {
      const tile = window.GA_CORE?.getModule('safety-wall')?.getSummaryTile?.(appData);
      const certs = store.getTable('Safety_Compliance');
      return `
        ${backHeader('🛡️ 法定安檢證照牆')}
        ${tile ? `<div class="gam-card"><div class="gam-card-title">目前合規概況：${h(tile.kpi)} ${h(tile.unit)}</div><div class="gam-card-meta">${h(tile.subText || '')}</div></div>` : ''}
        ${certs.length ? certs.map(c => `
          <div class="gam-card">
            <div class="gam-card-top">
              <span class="gam-badge">${h(c.authority || '法定安檢')}</span>
              ${c.next_due_date ? `<span class="gam-badge">下次期限 ${h(roc(c.next_due_date))}</span>` : ''}
            </div>
            <div class="gam-card-title">${h(c.title || c.id)}</div>
            <div class="gam-card-meta">廠商：${h(c.vendor_name || '—')} ${c.cert_no ? `｜字號：${h(c.cert_no)}` : ''}</div>
          </div>
        `).join('') : ''}
      `;
    }

    if (subKey === 'utilities') {
      const rocY = store.getOpsUtilYear();
      const adY = String(rocY + 1911);
      const meters = store.getTable('Utilities_Meters').filter(m => m.is_active !== false);
      const bills = (tables.Utilities_Bills || []).filter(b => !b.is_deleted && String(b.billing_ym || '').startsWith(adY));
      const ytd = bills.reduce((s, b) => s + (Number(b.bill_amount) || 0), 0);
      return `
        ${backHeader(`⚡ 水電費監控（${rocY}年）`)}
        <div class="gam-card lv-walnut">
          <div class="gam-card-title">${rocY} 年度累計實支：${h(money(ytd))}</div>
          <div class="gam-card-meta">列管錶號 ${meters.length} 具 ｜ 已登錄帳單 ${bills.length} 筆</div>
          ${typeof window.printUtilitiesPDF === 'function' ? `
            <div class="gam-card-actions">
              <button type="button" class="gam-btn gam-btn-primary" onclick="window.printUtilitiesPDF()">📊 開啟 A4 歷年水電報表預覽</button>
            </div>
          ` : ''}
        </div>
        ${meters.map(m => {
          const latest = (tables.Utilities_Bills || [])
            .filter(b => b.meter_id === m.meter_id && !b.is_deleted)
            .sort((a, b) => String(b.billing_ym || '').localeCompare(String(a.billing_ym || '')))[0];
          return `
            <div class="gam-card">
              <div class="gam-card-top">
                <span class="gam-badge">${h(m.utility_type)}・${h(m.meter_no)}</span>
                ${m.contract_kw ? `<span class="gam-badge">契約 ${h(m.contract_kw)} kW</span>` : ''}
              </div>
              <div class="gam-card-title">${h(m.meter_label)}</div>
              <div class="gam-card-meta">
                ${latest ? `最新 (${h(rocYm(latest.billing_ym))})：${h(money(latest.bill_amount))} ／ ${h(latest.usage_units)} 度` : '尚無帳單紀錄'}
              </div>
            </div>
          `;
        }).join('')}
      `;
    }

    if (subKey === 'solar') {
      const contracts = (tables.Solar_Contracts || []).filter(c => !c.is_deleted);
      return `
        ${backHeader('☀️ 太陽能光電租賃')}
        ${contracts.length ? contracts.map(c => `
          <div class="gam-card lv-walnut">
            <div class="gam-card-top">
              <span class="gam-badge">${h(c.phase_label || c.solar_id)}</span>
              ${c.capacity_kwp ? `<span class="gam-badge green">${h(c.capacity_kwp)} kWp</span>` : ''}
            </div>
            <div class="gam-card-title">${h(c.building_name || '校舍屋頂光電')}</div>
            <div class="gam-card-meta">
              廠商：${h(c.vendor_name || '—')}<br>
              保單到期：${c.insurance_expiry ? h(roc(c.insurance_expiry)) : '—'}
            </div>
          </div>
        `).join('') : '<div class="gam-card"><div class="gam-card-meta">尚無太陽能租賃契約資料。</div></div>'}
      `;
    }

    if (subKey === 'handbook') {
      const rules = (window.GA_V2 && window.GA_V2.domainRules) || {};
      const hb = (window.GA_V2 && window.GA_V2.handbook && typeof window.GA_V2.handbook.getHandbook === 'function')
        ? window.GA_V2.handbook.getHandbook()
        : { docs: [] };
      const curM = new Date().getMonth() + 1;
      const rhythm = (rules.monthly_rhythm || []).find(x => Number(x.month) === curM);
      const deadlines = (rules.statutory_deadlines || []).slice(0, 8);
      const docs = hb.docs || [];
      return `
        ${backHeader('📚 法規SOP與年度節奏')}
        ${rhythm ? `
          <div class="gam-card lv-walnut">
            <div class="gam-card-top">
              <span class="gam-badge amber">${curM} 月當期主題</span>
            </div>
            <div class="gam-card-title">${h(rhythm.theme)}</div>
            <div class="gam-card-meta">${(rhythm.focus || []).map(f => `• ${h(f)}`).join('<br>')}</div>
          </div>
        ` : ''}
        ${deadlines.length ? `
          <div class="gam-card">
            <div class="gam-card-title" style="font-size:15px">⏱️ 採購與驗收核心法定死線</div>
            <div class="gam-card-meta">${deadlines.map(dl => `<strong>${h(dl.name)}</strong>：${h(dl.value)}`).join('<br>')}</div>
          </div>
        ` : ''}
        ${docs.map(d => `
          <div class="gam-card">
            <div class="gam-card-top">
              <span class="gam-badge">${h(d.category || 'SOP')}</span>
              <span class="gam-badge green">${Array.isArray(d.stages) ? `${d.stages.length} 階段` : '參考'}</span>
            </div>
            <div class="gam-card-title">${h(d.title)}</div>
            ${d.summary ? `<div class="gam-card-meta">${h(d.summary)}</div>` : ''}
          </div>
        `).join('')}
      `;
    }

    // gantt 摘要
    const activeProjs = (tables.Projects || []).filter(p => !p.is_deleted && !['已結案', '廢標撤案'].includes(p.status));
    return `
      ${backHeader('📅 全校標案期程摘要')}
      ${activeProjs.length ? activeProjs.map(p => `
        <div class="gam-card" data-gam-act="jump-proj-from-more" data-pid="${h(p.project_id)}" style="cursor:pointer">
          <div class="gam-card-top">
            <span class="gam-badge">${h(p.fiscal_year || '')}年・${h(p.procurement_type || '')}</span>
            <span class="gam-badge">${h(p.status || '進行中')}</span>
          </div>
          <div class="gam-card-title">${h(dm.smartTitle(p.project_name).cleanTitle)}</div>
          <div class="gam-card-meta">
            起訖：${p.orig_start_date ? h(roc(p.orig_start_date)) : '—'} ～ ${p.orig_end_date ? h(roc(p.orig_end_date)) : '—'}
          </div>
        </div>
      `).join('') : '<div class="gam-card"><div class="gam-card-meta">目前無執行中標案期程。</div></div>'}
    `;
  }

  function renderMoreTabHTML(appData) {
    if (mState.moreSubKey) {
      return renderMoreSubViewHTML(mState.moreSubKey, appData);
    }

    const cards = [
      { key: 'statutory', ico: '🧾', title: '小額與綠優採', sub: '§14 額度・綠採・優採' },
      { key: 'routines',  ico: '🔁', title: '例行與續約',   sub: '定期排程與到期一覽' },
      { key: 'venues',    ico: '🏟️', title: '場地與教室',   sub: '當日空間借用概況' },
      { key: 'assets',    ico: '📦', title: '設備與耗材',   sub: '設備台數與待補貨耗材' },
      { key: 'safety',    ico: '🛡️', title: '法定安檢牆',   sub: '八大安檢合規期限' },
      { key: 'utilities', ico: '⚡', title: '水電費監控',   sub: '各錶帳單與 PDF 報表' },
      { key: 'solar',     ico: '☀️', title: '太陽能租賃',   sub: '光電契約與保單期限' },
      { key: 'gantt',     ico: '📅', title: '全校期程摘要', sub: '執行中標案起訖一覽' },
      { key: 'handbook',  ico: '📚', title: '法規SOP手冊',  sub: '50階段・節奏・法定死線' },
      { key: 'handover',  ico: '👔', title: '主管一頁簡報', sub: '純本機列印／交接清冊' }
    ];

    return `
      <div class="gam-sec-hd">
        <h2 class="gam-sec-title">☰ 更多業務模組</h2>
        <span class="gam-badge">🔒 唯讀單欄卡片</span>
      </div>

      <div class="gam-more-grid">
        ${cards.map(c => `
          <button type="button" class="gam-more-tile" data-gam-act="${c.key === 'handover' ? 'open-principal-brief' : 'open-more-sub'}" data-sub="${c.key}">
            <span style="font-size:22px;line-height:1">${c.ico}</span>
            <div>
              <div style="font-size:15px;font-weight:800;color:var(--text-primary)">${h(c.title)}</div>
              <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px">${h(c.sub)}</div>
            </div>
          </button>
        `).join('')}
      </div>

      <button type="button" class="gam-btn gam-btn-primary" style="width:100%;margin-top:4px" data-gam-act="open-3d">
        🏫 開啟 3D 校舍數位雙生模擬 ↗
      </button>
      <button type="button" class="gam-btn gam-btn-primary" style="width:100%;margin-top:6px" data-gam-act="open-3d-bim">
        🔧 開啟 3D 校舍新版（水電消防檢修）↗
      </button>
    `;
  }

  // --------------------------------------------------------------------------
  // 5. 渲染手機總殼層與事件綁定
  // --------------------------------------------------------------------------
  function renderMobileShell(force = false) {
    if (!isMobileViewport()) return;
    const store = getStore();
    const dm = getDomain();
    if (!store || !dm) return;

    const host = ensureShellHost();
    // 若使用者正在手機輸入框中打字，避免背景同步重繪搶走焦點；明確點擊按鈕時則強制重繪
    const activeEl = document.activeElement;
    if (!force && activeEl && host.contains(activeEl) && (activeEl.id === 'gam-proj-search' || activeEl.id === 'gam-memo-input')) {
      return;
    }

    const appData = store.getData();
    const cfg = store.getConfig();
    const school = appData.schoolName || cfg.schoolName || '國民中小學總務處';
    const solarTerm = document.documentElement.dataset.gaSolarTerm || '';
    const themeId = document.documentElement.dataset.theme || 'sand';
    const themeIco = themeId === 'dark' ? '🌙' : themeId === 'civic' ? '🏛️' : '☀️';
    const isSynced = Boolean(cfg && cfg.gasUrl);

    const allAlerts = window.GA_CORE && typeof window.GA_CORE.computeUnifiedUrgency === 'function'
      ? window.GA_CORE.computeUnifiedUrgency()
      : [];
    const urgentCnt = allAlerts.filter(a => a.tier <= 1).length;
    const openMemoCnt = ((appData.tables && appData.tables.Quick_Memos) || []).filter(m => !m.is_deleted && !m.is_done).length;

    let bodyHtml = '';
    if (mState.tab === 'todos') bodyHtml = renderTodosTabHTML(appData, allAlerts);
    else if (mState.tab === 'projects') bodyHtml = renderProjectsTabHTML(appData);
    else if (mState.tab === 'memos') bodyHtml = renderMemosTabHTML(appData);
    else bodyHtml = renderMoreTabHTML(appData);

    host.innerHTML = `
      <header class="gam-topbar">
        <div class="gam-brand">
          <div class="gam-school">
            <span>${h(school)}</span>
            ${solarTerm ? `<span class="gam-term-pill">${h(solarTerm)}</span>` : ''}
          </div>
          <div class="gam-sub">
            <span>${h(roc(today(), { withWeekday: true }))}</span>
            <span>・${isSynced ? '🟢 雲端已連線' : '⚪ 本機模式'}</span>
          </div>
        </div>
        <div class="gam-top-actions">
          <button type="button" class="gam-icon-btn" data-gam-act="cycle-theme" aria-label="切換視覺主題" title="切換主題">${themeIco}</button>
          <button type="button" class="gam-icon-btn" data-gam-act="open-settings" aria-label="開啟雲端同步設定" title="設定">⚙️</button>
        </div>
      </header>

      <main class="gam-main" id="gam-main-body">
        ${bodyHtml}
      </main>

      <nav class="gam-bottom-bar" aria-label="手機巡檢底部主選單">
        <button type="button" class="gam-nav-btn ${mState.tab === 'todos' ? 'is-active' : ''}" data-gam-act="nav" data-tab="todos">
          <span class="gam-nav-ico">✅</span>
          <span>必辦</span>
          ${urgentCnt > 0 ? `<span class="gam-nav-cnt">${urgentCnt > 99 ? '99+' : urgentCnt}</span>` : ''}
        </button>
        <button type="button" class="gam-nav-btn ${mState.tab === 'projects' ? 'is-active' : ''}" data-gam-act="nav" data-tab="projects">
          <span class="gam-nav-ico">📋</span>
          <span>標案</span>
        </button>
        <button type="button" class="gam-nav-btn ${mState.tab === 'memos' ? 'is-active' : ''}" data-gam-act="nav" data-tab="memos">
          <span class="gam-nav-ico">📝</span>
          <span>便利貼</span>
          ${openMemoCnt > 0 ? `<span class="gam-nav-cnt" style="background:var(--brand-primary)">${openMemoCnt}</span>` : ''}
        </button>
        <button type="button" class="gam-nav-btn ${mState.tab === 'more' ? 'is-active' : ''}" data-gam-act="nav" data-tab="more">
          <span class="gam-nav-ico">☰</span>
          <span>更多</span>
        </button>
      </nav>
    `;
  }

  function forceRenderMobileShell() {
    if (!isMobileViewport()) return;
    if (document.activeElement && document.activeElement.blur) {
      const id = document.activeElement.id;
      if (id === 'gam-memo-input' || id === 'gam-proj-search') document.activeElement.blur();
    }
    renderMobileShell(true);
  }

  function bindMobileEvents(host) {
    let composing = false;
    host.addEventListener('compositionstart', () => { composing = true; });
    host.addEventListener('compositionend', ev => {
      composing = false;
      if (ev.target && ev.target.id === 'gam-proj-search') {
        mState.projQuery = ev.target.value || '';
        updateProjSearchOnly(host);
      }
    });

    host.addEventListener('input', ev => {
      const el = ev.target;
      if (!el) return;
      if (el.id === 'gam-proj-search' && !composing && !ev.isComposing) {
        mState.projQuery = el.value || '';
        updateProjSearchOnly(host);
      }
      if (el.id === 'gam-memo-input') {
        el.style.height = 'auto';
        el.style.height = Math.min(180, Math.max(84, el.scrollHeight)) + 'px';
      }
    });

    host.addEventListener('change', ev => {
      const el = ev.target;
      if (el && el.id === 'gam-memo-due-picker' && el.value) {
        const dueTxt = host.querySelector('#gam-memo-due');
        if (dueTxt) dueTxt.value = roc(el.value);
      }
    });

    host.addEventListener('click', async ev => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-gam-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-gam-act');
      const store = getStore();
      const dm = getDomain();

      if (act === 'nav') {
        mState.tab = btn.getAttribute('data-tab') || 'todos';
        if (mState.tab !== 'projects') mState.detailProjId = '';
        if (mState.tab !== 'more') mState.moreSubKey = '';
        window.scrollTo(0, 0);
        forceRenderMobileShell();
        return;
      }
      if (act === 'cycle-theme') {
        if (typeof window.cycleVisualTheme === 'function') window.cycleVisualTheme();
        forceRenderMobileShell();
        return;
      }
      if (act === 'open-settings') {
        if (typeof openSettingsModal === 'function') openSettingsModal();
        return;
      }
      if (act === 'todo-bucket') {
        mState.todoBucket = btn.getAttribute('data-val') || 'URGENT7';
        forceRenderMobileShell();
        return;
      }
      if (act === 'done-routine') {
        const rid = btn.getAttribute('data-rid');
        const cyc = btn.getAttribute('data-cycle');
        if (getFx()) getFx().celebrateCheck(btn);
        await dm.markRoutineDone(rid, cyc);
        forceRenderMobileShell();
        return;
      }
      if (act === 'done-memo') {
        const mid = btn.getAttribute('data-mid');
        if (getFx()) getFx().celebrateCheck(btn);
        if (typeof toggleMemoDone === 'function') await toggleMemoDone(mid, true);
        forceRenderMobileShell();
        return;
      }
      if (act === 'done-stage') {
        const tid = btn.getAttribute('data-tid');
        const appData = store.getData();
        const t = ((appData.tables && appData.tables.Project_Tasks) || []).find(x => x.task_id === tid);
        if (!t) return;
        const prevStatus = t.status;
        const prevActual = t.actual_date;
        if (getFx()) getFx().celebrateCheck(btn);
        t.status = '已完成';
        t.actual_date = today();
        await store.upsert('Project_Tasks', t, 'task_id');
        store.pushUndo(`已完成階段「${t.stage_name}」`, async () => {
          t.status = prevStatus;
          t.actual_date = prevActual;
          await store.upsert('Project_Tasks', t, 'task_id');
          forceRenderMobileShell();
        });
        forceRenderMobileShell();
        return;
      }
      if (act === 'copy-nudge') {
        const idx = Number(btn.getAttribute('data-idx'));
        if (typeof window.copyAlertSnippet === 'function') window.copyAlertSnippet(idx, ev);
        return;
      }
      if (act === 'proj-track') {
        mState.projTrack = btn.getAttribute('data-val') || 'TENDER';
        forceRenderMobileShell();
        return;
      }
      if (act === 'open-proj' || act === 'jump-proj-from-more') {
        mState.tab = 'projects';
        mState.detailProjId = btn.getAttribute('data-pid') || '';
        window.scrollTo(0, 0);
        forceRenderMobileShell();
        return;
      }
      if (act === 'close-proj') {
        mState.detailProjId = '';
        forceRenderMobileShell();
        return;
      }
      if (act === 'toggle-done-memos') {
        mState.showDoneMemos = !mState.showDoneMemos;
        forceRenderMobileShell();
        return;
      }
      if (act === 'add-memo') {
        const inp = document.getElementById('gam-memo-input');
        const content = (inp && inp.value || '').trim();
        if (!content) {
          if (typeof toast === 'function') toast('請先輸入交辦事項內容');
          return;
        }
        const rawDue = (document.getElementById('gam-memo-due')?.value || '').trim();
        const parsedDue = rawDue ? (dm.parseRoc(rawDue) || (/^\d{4}-\d{2}-\d{2}$/.test(rawDue) ? rawDue : '')) : '';
        const rec = {
          memo_id: store.nextId('Quick_Memos', 'memo_id', 'MEM', 4),
          content,
          source_tag: document.getElementById('gam-memo-tag')?.value || '校長交辦',
          priority: document.getElementById('gam-memo-prio')?.value || '一般',
          remind_date: '',
          due_date: parsedDue,
          is_done: false,
          done_date: '',
          converted_ref: '',
          is_deleted: false
        };
        if (inp) inp.value = '';
        await store.upsert('Quick_Memos', rec, 'memo_id');
        if (typeof toast === 'function') toast('📌 已記錄交辦事項');
        forceRenderMobileShell();
        return;
      }
      if (act === 'toggle-memo') {
        const mid = btn.getAttribute('data-mid');
        const nextDone = btn.getAttribute('data-next') === '1';
        if (typeof toggleMemoDone === 'function') await toggleMemoDone(mid, nextDone);
        forceRenderMobileShell();
        return;
      }
      if (act === 'del-memo') {
        const mid = btn.getAttribute('data-mid');
        if (typeof deleteMemo === 'function') await deleteMemo(mid);
        forceRenderMobileShell();
        return;
      }
      if (act === 'open-more-sub') {
        mState.moreSubKey = btn.getAttribute('data-sub') || '';
        if (mState.moreSubKey === 'venues' && !mState.venueDate) mState.venueDate = today();
        window.scrollTo(0, 0);
        forceRenderMobileShell();
        return;
      }
      if (act === 'more-back') {
        mState.moreSubKey = '';
        forceRenderMobileShell();
        return;
      }
      if (act === 'venue-day') {
        const delta = Number(btn.getAttribute('data-delta')) || 0;
        mState.venueDate = shiftIsoDate(mState.venueDate || today(), delta);
        forceRenderMobileShell();
        return;
      }
      if (act === 'open-principal-brief') {
        if (window.GA_V2 && window.GA_V2.handover && typeof window.GA_V2.handover.openPrincipalBriefModal === 'function') {
          window.GA_V2.handover.openPrincipalBriefModal();
        } else if (typeof toast === 'function') {
          toast('交接簡報模組載入中，請稍候再試');
        }
        return;
      }
      if (act === 'open-3d') {
        if (getFx() && typeof getFx().openPortalTo3D === 'function') {
          getFx().openPortalTo3D('./campus-3d.html', '3D 校舍數位雙生');
        } else {
          window.open('./campus-3d.html', '_blank', 'noopener');
        }
        return;
      }
      if (act === 'open-3d-bim') {
        if (getFx() && typeof getFx().openPortalTo3D === 'function') {
          getFx().openPortalTo3D('./campus-3d-bim.html', '3D 校舍與設施檢修');
        } else {
          window.open('./campus-3d-bim.html', '_blank', 'noopener');
        }
      }
    });
  }

  function updateProjSearchOnly(host) {
    const box = host.querySelector('#gam-proj-results');
    const store = getStore();
    const dm = getDomain();
    if (!box || !store || !dm) return;
    const all = ((store.getData().tables && store.getData().tables.Projects) || []).filter(p => !p.is_deleted);
    let scoped = mState.projTrack === 'TENDER' ? all.filter(p => dm.isFormalTender(p))
      : mState.projTrack === 'MICRO' ? all.filter(p => dm.isMicroPurchase(p)) : all;
    const q = mState.projQuery.trim().toLowerCase();
    if (q) {
      scoped = scoped.filter(p => `${p.project_name} ${p.project_id} ${p.vendor_name || ''} ${p.status || ''}`.toLowerCase().includes(q));
    }
    box.innerHTML = renderProjectsCardsOnlyHTML(scoped);
  }

  // 透過乾淨插槽生命週期掛鉤（零猴子補丁）
  if (window.GA_V2 && window.GA_V2.registry) {
    window.GA_V2.registry.onAfterRender(() => {
      if (isMobileViewport()) renderMobileShell();
    });
  }

  window.addEventListener('resize', () => {
    if (isMobileViewport()) renderMobileShell();
  });

  if (isMobileViewport()) {
    renderMobileShell();
  }

  window.GA_V2 = window.GA_V2 || {};
  window.GA_V2.mobile = {
    isMobileViewport,
    render: forceRenderMobileShell,
    getState: () => ({ ...mState })
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/shell/mobile-shell.js', 'v2.0', '手機巡檢模式 (<768px 底部4鈕：必辦打卡／標案速查／多行便利貼／更多唯讀卡)');
  }
})();
