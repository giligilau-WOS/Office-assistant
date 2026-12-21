/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 招標採購履約雙欄工作台模組
 * File: src/modules/projects-v2.js
 *
 * 遵循規範：
 * - UI_DESIGN_RULES.md §0–§4（100dvh 零外層捲動、民國年、tabular-nums、>=12px 字級、零 !important）
 * - 透過 window.GA_V2.store / window.GA_V2.domain / window.GA_V2.registry 乾淨插槽運作
 * - 完整實作：
 *   1. 100dvh 左右雙欄工作台 (.ga-md-shell)：IME 安全搜尋、招標/小額/性質分流、履約後段膠囊、卡關階段/到期/排序
 *   2. 右欄置頂「下一步」行動卡 (.ga-next-step-card)：鎖定首個未完成階段、民國死線、一鍵帶入今日完成
 *   3. 階段與檢核原地勾選與編輯（零跳窗 + celebrateCheck + 8 秒 Undo）＋ 完整工程/保養/3D/母子案工具列
 *   4. 經費四格橫條 (.ga-fund-strip) ＋ 原地累加／直設「已付金額 (paid_amount)」與執行率
 *   5. 「＋ 新增採購案（分流導引）」即時預告橫幅 ＋ 右欄頂部「⇄ 移至小額契約／上網招標」一鍵搬移
 *   6. 履約後段自動上戰情首頁 getAlerts（保固 60 日內屆滿檢視、驗收滿 15 日待請款核銷）
 * ============================================================================
 */
(function initProjectsV2() {
  'use strict';

  // --------------------------------------------------------------------------
  // 0. 核心存取橋接（嚴格經由 GA_V2.store 與 GA_V2.domain）
  // --------------------------------------------------------------------------
  function getStore() {
    return (window.GA_V2 && window.GA_V2.store) || null;
  }
  function getDomain() {
    return (window.GA_V2 && window.GA_V2.domain) || null;
  }
  function getFx() {
    return (window.GA_V2 && window.GA_V2.fx) || {
      emptyStateSvg(_kind, title, subtitle, actionHtml) {
        return `<div class="empty-state" style="padding:24px 14px;text-align:center">
          <div style="font-size:15px;font-weight:800">${escH(title || '尚無資料')}</div>
          ${subtitle ? `<div style="font-size:13px;margin-top:4px">${escH(subtitle)}</div>` : ''}
          ${actionHtml ? `<div style="margin-top:10px">${actionHtml}</div>` : ''}
        </div>`;
      },
      celebrateCheck() {},
      animateKpiNumbers() {},
      openPortalTo3D(url) { if (url) window.open(url, '_blank', 'noopener'); }
    };
  }
  function getRegistry() {
    return (window.GA_V2 && window.GA_V2.registry) || null;
  }

  function escH(s) {
    const dm = getDomain();
    return dm ? dm.escHtml(s) : String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const dm = getDomain();
    return dm ? dm.todayIso() : new Date().toISOString().slice(0, 10);
  }

  function roc(ymd, opts) {
    const dm = getDomain();
    if (!ymd) return '';
    return dm ? dm.formatRoc(String(ymd).slice(0, 10), opts) : String(ymd);
  }

  function money(n) {
    const dm = getDomain();
    if (n === '' || n === null || n === undefined) return 'NT$ 0';
    return dm ? dm.formatMoney(Number(n) || 0) : ('NT$ ' + Math.round(Number(n) || 0).toLocaleString('en-US'));
  }

  function smart(rawTitle) {
    const dm = getDomain();
    return dm ? dm.smartTitle(rawTitle) : { yearBadge: '', cleanTitle: String(rawTitle || ''), fullTitle: String(rawTitle || '') };
  }

  function daysDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    const dm = getDomain();
    const a = String(fromIso).slice(0, 10);
    const b = String(toIso).slice(0, 10);
    return dm ? dm.daysBetween(a, b) : null;
  }

  function addDaysIso(isoDate, deltaDays) {
    const base = String(isoDate || todayIso()).slice(0, 10);
    const dt = new Date(base + 'T00:00:00');
    if (Number.isNaN(dt.getTime())) return base;
    dt.setDate(dt.getDate() + (Number(deltaDays) || 0));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function shiftToWorkday(isoDate) {
    if (typeof shiftWeekend === 'function') return shiftWeekend(isoDate);
    const dt = new Date(String(isoDate).slice(0, 10) + 'T00:00:00');
    if (Number.isNaN(dt.getTime())) return isoDate;
    const day = dt.getDay();
    if (day === 6) return addDaysIso(isoDate, 2);
    if (day === 0) return addDaysIso(isoDate, 1);
    return isoDate;
  }

  function safeJson(raw, fallback) {
    if (Array.isArray(raw) || (raw && typeof raw === 'object')) return raw;
    if (typeof parseJSON === 'function') return parseJSON(raw, fallback);
    try { return JSON.parse(raw); } catch { return fallback; }
  }

  function cloneDeep(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch { return Object.assign({}, obj); }
  }

  function isFormal(p) {
    const dm = getDomain();
    return dm ? dm.isFormalTender(p) : true;
  }

  function isMicro(p) {
    const dm = getDomain();
    return dm ? dm.isMicroPurchase(p) : false;
  }

  // 讀取已付金額：優先取 Projects.paid_amount，並向下相容讀取 flags_json.paid_amount（確保 v1 未跑 Migration 前也能持久存檔）
  function getPaidAmount(p) {
    if (!p) return 0;
    if (p.paid_amount !== undefined && p.paid_amount !== null && p.paid_amount !== '') {
      return Math.max(0, Number(p.paid_amount) || 0);
    }
    const flg = safeJson(p.flags_json, {});
    if (flg && flg.paid_amount !== undefined && flg.paid_amount !== null && flg.paid_amount !== '') {
      const hydrated = Math.max(0, Number(flg.paid_amount) || 0);
      p.paid_amount = hydrated;
      return hydrated;
    }
    return 0;
  }

  // 統一橋接 Project_Tasks 欄位（同時相容 Google Sheet 欄位 plan_end/actual_end/blocker_note 與 v2 別名 planned_end/actual_date/note）
  function getTaskPlannedEnd(t) {
    return String((t && (t.plan_end || t.planned_end)) || '').slice(0, 10);
  }
  function getTaskActualDate(t) {
    return String((t && (t.actual_end || t.actual_date)) || '').slice(0, 10);
  }
  function getTaskNote(t) {
    return String((t && (t.blocker_note ?? t.note)) || '');
  }

  // --------------------------------------------------------------------------
  // 1. 模組狀態管理
  // --------------------------------------------------------------------------
  const pv2State = {
    trackFilter: 'TENDER',   // 'TENDER' | 'MICRO' | 'ALL'
    typeFilter: 'ALL',       // 'ALL' | '工程' | '勞務' | '財物'
    postFilter: '',          // '' | 'PENDING_ACCEPT' | 'PENDING_PAY' | 'IN_WARRANTY'
    stageFilter: 'ALL',      // 'ALL' | 'BLOCKED_ONLY' | stageName
    dueFilter: 'ALL',        // 'ALL' | 'DAYS7' | 'DAYS30' | 'OVERDUE'
    sortBy: 'URGENCY',       // 'URGENCY' | 'PROGRESS' | 'AMOUNT'
    searchQuery: '',
    imeComposing: false,
    activeProjectId: '',
    _lastExtProjectId: null,
    expandedStageByProj: {}, // { [projectId]: taskId }
    expandAllStages: false,
    subtabByProj: {},        // { [projectId]: 'checklist' | 'materials' | 'responsibilities' | 'changes' | 'billings' | 'gantt' }
    inlineEditKey: '',       // e.g. 'plan_end:TSK-0001' | 'actual_date:TSK-0001' | 'note:TSK-0001'
    paidEditorProjId: '',    // project_id currently editing paid_amount
    paidEditorMode: 'ADD',   // 'ADD' (累加) | 'SET' (直接設定總額)
    lastContainer: null
  };

  function getActiveSubtab(projectId, isEng, isMaintOrService) {
    let sub = pv2State.subtabByProj[projectId];
    if (!sub && typeof selectedProjectSubtab !== 'undefined' && selectedProjectSubtab) {
      sub = selectedProjectSubtab;
    }
    if (!sub) sub = 'checklist';
    if (!isEng && ['materials', 'responsibilities', 'changes'].includes(sub)) {
      sub = 'checklist';
    }
    if (!isEng && !isMaintOrService && sub === 'billings') {
      sub = 'checklist';
    }
    return sub;
  }

  function setActiveSubtab(projectId, sub) {
    pv2State.subtabByProj[projectId] = sub;
    try {
      if (typeof selectedProjectSubtab !== 'undefined') selectedProjectSubtab = sub;
    } catch { /* noop */ }
  }

  // --------------------------------------------------------------------------
  // 2. 注入模組專用樣式（@layer modules、語意化變數、零 !important、字級 >= 12px）
  // --------------------------------------------------------------------------
  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('ga-projects-v2-style')) return;
    const style = document.createElement('style');
    style.id = 'ga-projects-v2-style';
    style.textContent = `
      @layer modules {
        .pv2-shell {
          --md-left-w: 392px;
        }
        @media (min-width: 1480px) {
          .pv2-shell {
            --md-left-w: 420px;
          }
        }
        @media (max-width: 1320px) and (min-width: 1024px) {
          .pv2-shell {
            --md-left-w: 360px;
          }
        }

        /* 左欄頂部複合篩選區 */
        .pv2-left-hd {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 10px 12px;
          border-bottom: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          flex: 0 0 auto;
        }
        .pv2-search-row {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .pv2-search-wrap {
          position: relative;
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          align-items: center;
        }
        .pv2-search-input {
          width: 100%;
          padding: 6px 28px 6px 10px;
          font-size: 13.5px;
          border: 1px solid var(--border-strong, #D6CBB9);
          border-radius: var(--radius-sm, 8px);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
        }
        .pv2-search-clear {
          position: absolute;
          right: 6px;
          border: none;
          background: transparent;
          color: var(--text-muted, #57534E);
          font-size: 13px;
          padding: 2px 5px;
          cursor: pointer;
          line-height: 1;
        }
        .pv2-track-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          flex-wrap: wrap;
        }
        .pv2-seg-group {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px;
          border-radius: var(--radius-sm, 8px);
          background: var(--bg-canvas, #FBF8F3);
          border: 1px solid var(--border-subtle, #E7DFD3);
          flex-wrap: wrap;
        }
        .pv2-seg-btn {
          border: none;
          background: transparent;
          color: var(--text-secondary, #44403C);
          font-size: 12.5px;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 6px;
          cursor: pointer;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .pv2-seg-btn.is-active {
          background: var(--brand-primary, #7C4A21);
          color: #FFFFFF;
        }
        .pv2-post-row {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: wrap;
        }
        .pv2-post-lbl {
          font-size: 12px;
          font-weight: 700;
          color: var(--text-muted, #57534E);
          white-space: nowrap;
        }
        .pv2-capsule {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 9px;
          font-size: 12.5px;
          font-weight: 700;
          border-radius: var(--radius-pill, 9999px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-secondary, #44403C);
          cursor: pointer;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .pv2-capsule:hover {
          border-color: var(--brand-primary, #7C4A21);
        }
        .pv2-capsule.is-active {
          background: var(--brand-soft, #F5EDE3);
          border-color: var(--brand-primary, #7C4A21);
          color: var(--brand-primary, #7C4A21);
        }
        .pv2-selects-row {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.95fr) minmax(0, 0.95fr);
          gap: 5px;
        }
        .pv2-select {
          width: 100%;
          min-width: 0;
          padding: 4px 6px;
          font-size: 12.5px;
          font-weight: 600;
          border: 1px solid var(--border-subtle, #E7DFD3);
          border-radius: 7px;
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
        }

        /* 左欄案件卡片 */
        .pv2-proj-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 10px 10px;
        }
        .pv2-proj-card {
          padding: 10px 12px;
          border-radius: 10px;
          border: 1.5px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-surface, #FFFFFF);
          cursor: pointer;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .pv2-proj-card:hover {
          border-color: var(--border-strong, #D6CBB9);
          background: var(--bg-subtle, #FAF6F0);
        }
        .pv2-proj-card.is-selected {
          border-color: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
          box-shadow: var(--shadow-card);
        }
        .pv2-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          flex-wrap: wrap;
        }
        .pv2-card-title {
          margin: 5px 0 4px;
          font-size: 15px;
          font-weight: 800;
          line-height: 1.35;
          color: var(--text-primary, #1C1917);
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          overflow: hidden;
        }
        .pv2-card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          flex-wrap: wrap;
          font-size: 12.5px;
          color: var(--text-secondary, #44403C);
          font-variant-numeric: tabular-nums;
        }
        .pv2-prog-bar {
          height: 5px;
          border-radius: 999px;
          background: var(--border-subtle, #E7DFD3);
          overflow: hidden;
          margin-top: 6px;
        }
        .pv2-prog-fill {
          height: 100%;
          border-radius: 999px;
          background: var(--brand-accent, #0D9488);
          transition: width 0.25s ease;
        }

        /* 語意徽章（兼容 Sand / Civic / Dark 三主題） */
        .pv2-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 7px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          line-height: 1.3;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-secondary, #44403C);
        }
        .pv2-badge.is-tender {
          color: var(--brand-primary, #7C4A21);
          border-color: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
        }
        .pv2-badge.is-micro {
          color: var(--brand-accent, #0D9488);
          border-color: var(--brand-accent, #0D9488);
          background: color-mix(in srgb, var(--brand-accent, #0D9488) 12%, var(--bg-surface, #FFFFFF));
        }
        .pv2-badge.is-danger {
          color: var(--status-danger, #DC2626);
          border-color: color-mix(in srgb, var(--status-danger, #DC2626) 45%, transparent);
          background: color-mix(in srgb, var(--status-danger, #DC2626) 12%, var(--bg-surface, #FFFFFF));
        }
        .pv2-badge.is-warn {
          color: var(--status-warn, #B45309);
          border-color: color-mix(in srgb, var(--status-warn, #B45309) 45%, transparent);
          background: color-mix(in srgb, var(--status-warn, #B45309) 13%, var(--bg-surface, #FFFFFF));
        }
        .pv2-badge.is-ok {
          color: var(--status-ok, #047857);
          border-color: color-mix(in srgb, var(--status-ok, #047857) 45%, transparent);
          background: color-mix(in srgb, var(--status-ok, #047857) 12%, var(--bg-surface, #FFFFFF));
        }

        /* 按鈕系統（字級 >= 12.5px，不換行） */
        .pv2-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 5px 10px;
          font-size: 13px;
          font-weight: 700;
          line-height: 1.25;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          cursor: pointer;
          white-space: nowrap;
          text-decoration: none;
        }
        .pv2-btn:hover {
          background: var(--bg-subtle, #FAF6F0);
          border-color: var(--brand-primary, #7C4A21);
        }
        .pv2-btn-primary {
          background: var(--brand-primary, #7C4A21);
          border-color: var(--brand-primary, #7C4A21);
          color: #FFFFFF;
        }
        .pv2-btn-primary:hover {
          background: var(--brand-primary-hover, #633918);
          color: #FFFFFF;
        }
        .pv2-btn-accent {
          background: var(--status-ok, #047857);
          border-color: var(--status-ok, #047857);
          color: #FFFFFF;
        }
        .pv2-btn-accent:hover {
          filter: brightness(0.95);
          color: #FFFFFF;
        }
        .pv2-btn-track {
          background: var(--brand-soft, #F5EDE3);
          border-color: var(--brand-primary, #7C4A21);
          color: var(--brand-primary, #7C4A21);
        }
        .pv2-btn-danger-ghost {
          color: var(--status-danger, #DC2626);
          border-color: color-mix(in srgb, var(--status-danger, #DC2626) 35%, var(--border-subtle, #E7DFD3));
        }

        /* 右欄案頭與子頁籤列 */
        .pv2-right-hd {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 10px 14px;
          border-bottom: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          flex: 0 0 auto;
        }
        .pv2-hd-main {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .pv2-proj-title {
          margin: 0;
          font-size: 18px;
          font-weight: 800;
          color: var(--text-primary, #1C1917);
          line-height: 1.3;
        }
        .pv2-toolbar {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .pv2-subbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          padding: 6px 14px;
          border-bottom: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-surface, #FFFFFF);
          flex: 0 0 auto;
        }
        .pv2-subtabs {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-wrap: wrap;
        }
        .pv2-subtab {
          padding: 5px 10px;
          font-size: 13px;
          font-weight: 700;
          border-radius: 7px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary, #44403C);
          cursor: pointer;
          white-space: nowrap;
        }
        .pv2-subtab:hover {
          background: var(--bg-subtle, #FAF6F0);
        }
        .pv2-subtab.is-active {
          background: var(--brand-soft, #F5EDE3);
          border-color: var(--brand-primary, #7C4A21);
          color: var(--brand-primary, #7C4A21);
        }

        /* 經費四格橫條微調與原地已付金額編輯器 */
        .pv2-fund-paid-cell {
          cursor: pointer;
          transition: border-color 0.15s ease, background 0.15s ease;
          position: relative;
        }
        .pv2-fund-paid-cell:hover,
        .pv2-fund-paid-cell.is-editing {
          border-color: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
        }
        .pv2-fund-sub {
          font-size: 12px;
          color: var(--text-muted, #57534E);
          margin-top: 2px;
          font-variant-numeric: tabular-nums;
        }
        .pv2-paid-editor {
          padding: 10px 12px;
          margin: -4px 0 12px;
          border-radius: var(--radius-md, 12px);
          border: 1.5px solid var(--brand-primary, #7C4A21);
          background: var(--bg-surface, #FFFFFF);
          display: flex;
          flex-direction: column;
          gap: 8px;
          box-shadow: var(--shadow-card);
        }

        /* 階段卡片與原地無跳窗編輯 */
        .pv2-stage-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pv2-stage-card {
          border: 1px solid var(--border-subtle, #E7DFD3);
          border-radius: 10px;
          background: var(--bg-surface, #FFFFFF);
          overflow: hidden;
        }
        .pv2-stage-card.is-expanded {
          border-color: var(--brand-primary, #7C4A21);
          box-shadow: var(--shadow-card);
        }
        .pv2-stage-card.is-done {
          background: color-mix(in srgb, var(--status-ok, #047857) 4%, var(--bg-surface, #FFFFFF));
        }
        .pv2-stage-hd {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 9px 12px;
          cursor: pointer;
          flex-wrap: wrap;
        }
        .pv2-stage-hd:hover {
          background: var(--bg-subtle, #FAF6F0);
        }
        .pv2-stage-check-btn {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          border: 2px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-muted, #57534E);
          font-size: 14px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        .pv2-stage-check-btn:hover {
          border-color: var(--status-ok, #047857);
          color: var(--status-ok, #047857);
        }
        .pv2-stage-check-btn.is-done {
          background: var(--status-ok, #047857);
          border-color: var(--status-ok, #047857);
          color: #FFFFFF;
        }
        .pv2-inline-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px dashed var(--border-strong, #D6CBB9);
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-secondary, #44403C);
          font-size: 12.5px;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
          white-space: nowrap;
        }
        .pv2-inline-pill:hover {
          border-style: solid;
          border-color: var(--brand-primary, #7C4A21);
          color: var(--text-primary, #1C1917);
        }
        .pv2-inline-input {
          padding: 3px 7px;
          font-size: 13px;
          border: 1.5px solid var(--brand-primary, #7C4A21);
          border-radius: 6px;
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          font-variant-numeric: tabular-nums;
        }
        .pv2-stage-bd {
          border-top: 1px solid var(--border-subtle, #E7DFD3);
          padding: 10px 14px;
          background: var(--bg-surface, #FFFFFF);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pv2-stage-meta-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          padding: 7px 10px;
          border-radius: 8px;
          background: var(--bg-subtle, #FAF6F0);
          border: 1px solid var(--border-subtle, #E7DFD3);
          font-size: 13px;
        }
        .pv2-chk-row {
          display: grid;
          grid-template-columns: 24px minmax(180px, 1fr) 170px 142px 28px;
          align-items: center;
          gap: 8px;
          padding: 6px 8px;
          border-radius: 8px;
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-surface, #FFFFFF);
        }
        .pv2-chk-row.is-done {
          background: color-mix(in srgb, var(--status-ok, #047857) 6%, var(--bg-surface, #FFFFFF));
        }
        .pv2-chk-label {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-primary, #1C1917);
          line-height: 1.35;
        }
        .pv2-chk-row.is-done .pv2-chk-label {
          color: var(--text-muted, #57534E);
          text-decoration: line-through;
        }
        .pv2-chk-input {
          width: 100%;
          padding: 4px 7px;
          font-size: 13px;
          border: 1px solid var(--border-subtle, #E7DFD3);
          border-radius: 6px;
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-primary, #1C1917);
          font-variant-numeric: tabular-nums;
        }
        @media (max-width: 1180px) {
          .pv2-chk-row {
            grid-template-columns: 24px minmax(150px, 1fr) 130px 132px 26px;
          }
        }

        /* 新增採購分流預告橫幅 */
        .pv2-track-preview {
          padding: 12px 14px;
          border-radius: 10px;
          border: 2px solid var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
          margin-bottom: 12px;
        }
        .pv2-track-preview.is-micro {
          border-color: var(--brand-accent, #0D9488);
          background: color-mix(in srgb, var(--brand-accent, #0D9488) 12%, var(--bg-surface, #FFFFFF));
        }
        .pv2-track-preview.is-warn {
          border-color: var(--status-danger, #DC2626);
          background: color-mix(in srgb, var(--status-danger, #DC2626) 10%, var(--bg-surface, #FFFFFF));
        }
      }
    `;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // 3. 標案衍生指標計算（進度、下一步階段、急迫度、履約後段條件）
  // --------------------------------------------------------------------------
  function getTasksForProject(projectId, allTasks) {
    const list = Array.isArray(allTasks)
      ? allTasks
      : (getStore() ? getStore().getTable('Project_Tasks') : []);
    const countDone = t => {
      try {
        const arr = Array.isArray(t && t.checklist_json)
          ? t.checklist_json
          : JSON.parse((t && t.checklist_json) || '[]');
        return Array.isArray(arr) ? arr.filter(i => i && i.done).length : 0;
      } catch {
        return 0;
      }
    };
    const isBetter = (cand, inc) => {
      if (!inc) return true;
      const cDone = cand.status === '已完成' ? 1 : 0;
      const iDone = inc.status === '已完成' ? 1 : 0;
      if (cDone !== iDone) return cDone > iDone;
      const cChk = countDone(cand);
      const iChk = countDone(inc);
      if (cChk !== iChk) return cChk > iChk;
      return String(cand.updated_at || '') >= String(inc.updated_at || '');
    };
    const byId = new Map();
    list.forEach(t => {
      if (!t || t.is_deleted === true || String(t.is_deleted).toLowerCase() === 'true') return;
      if (String(t.project_id) !== String(projectId)) return;
      const tid = String(t.task_id || '');
      if (!tid) return;
      const prev = byId.get(tid);
      if (!prev || String(t.updated_at || '') >= String(prev.updated_at || '')) {
        byId.set(tid, t);
      }
    });
    const byStageOrPeriod = new Map();
    byId.forEach(t => {
      const rawName = String(t.stage_name || '').trim();
      const pm = rawName.match(/第\s*(\d+)\s*期/);
      const normName = rawName.replace(/\s+/g, '');
      const dedupKey = pm
        ? `PERIOD:${parseInt(pm[1], 10)}`
        : (normName ? `STAGE:${normName}` : `ID:${t.task_id}`);
      const inc = byStageOrPeriod.get(dedupKey);
      if (isBetter(t, inc)) {
        byStageOrPeriod.set(dedupKey, t);
      }
    });
    return Array.from(byStageOrPeriod.values())
      .sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
  }

  function isPendingAcceptance(p) {
    if (!p || ['已結案', '廢標撤案'].includes(p.status)) return false;
    const hasAcc = Boolean(String(p.acceptance_date || '').trim());
    if (hasAcc) return false;
    const awarded = (Number(p.award_amount) || 0) > 0
      || Boolean(String(p.vendor_name || '').trim())
      || ['履約中', '驗收中'].includes(p.status);
    return awarded;
  }

  function isPendingPayment(p) {
    if (!p || ['已結案', '廢標撤案'].includes(p.status)) return false;
    const hasAccOrExec = Boolean(String(p.acceptance_date || '').trim())
      || ['履約中', '驗收中', '保固追蹤中'].includes(p.status);
    if (!hasAccOrExec) return false;
    const denom = Number(p.award_amount) || Number(p.budget_amount) || 0;
    const paid = getPaidAmount(p);
    return denom > 0 && paid < denom;
  }

  function isInWarranty(p, refToday) {
    if (!p || p.status === '廢標撤案') return false;
    const wEnd = String(p.warranty_end_date || '').trim().slice(0, 10);
    if (!wEnd) return false;
    const dLeft = daysDiff(refToday || todayIso(), wEnd);
    return dLeft !== null && dLeft >= 0;
  }

  function computeProjectSnapshot(p, tasks, refToday) {
    const tdy = refToday || todayIso();
    let totalChecks = 0;
    let doneChecks = 0;
    let firstUnfinished = null;
    let blockedTask = null;

    for (const t of tasks) {
      const items = safeJson(t.checklist_json, []);
      totalChecks += items.length;
      doneChecks += items.filter(i => i && i.done).length;
      if (!firstUnfinished && t.status !== '已完成') firstUnfinished = t;
      if (!blockedTask && t.status === '缺件卡關') blockedTask = t;
    }

    const allStagesDone = tasks.length > 0 && tasks.every(t => t.status === '已完成');
    const doneStages = tasks.filter(t => t.status === '已完成').length;
    const pct = totalChecks > 0
      ? Math.round((doneChecks / totalChecks) * 100)
      : (tasks.length > 0 ? Math.round((doneStages / tasks.length) * 100) : 0);

    // 計算最近一個有效死線與剩餘天數（供「到期區間」篩選與「依急迫度」排序）
    let nearestDue = '';
    let nearestDays = null;
    let nearestLabel = '';
    let hasStatutory = false;

    const candidates = [];
    if (!['已結案', '廢標撤案'].includes(p.status)) {
      tasks.forEach(t => {
        if (t.status === '已完成') return;
        if (t.sla_deadline) {
          candidates.push({ dt: String(t.sla_deadline).slice(0, 10), label: '法定死線', statutory: true });
        }
        const pe = getTaskPlannedEnd(t);
        if (pe) {
          candidates.push({ dt: pe, label: '階段迄日', statutory: false });
        }
      });
      if (p.grant_deadline) {
        candidates.push({ dt: String(p.grant_deadline).slice(0, 10), label: '補助死線', statutory: true });
      }
      if (p.orig_end_date && !p.actual_completion_date && !p.acceptance_date) {
        candidates.push({ dt: String(p.orig_end_date).slice(0, 10), label: '履約迄日', statutory: false });
      }
      if (p.acceptance_date && getPaidAmount(p) < (Number(p.award_amount) || 0)) {
        const payDue = addDaysIso(p.acceptance_date, 15);
        candidates.push({ dt: payDue, label: '核銷期限', statutory: true });
      }
    }
    if (candidates.length === 0 && p.warranty_end_date && p.status !== '廢標撤案') {
      const wEnd = String(p.warranty_end_date).slice(0, 10);
      const wd = daysDiff(tdy, wEnd);
      if (wd !== null && wd >= 0) {
        candidates.push({ dt: wEnd, label: '保固屆滿', statutory: false });
      }
    }

    for (const c of candidates) {
      const d = daysDiff(tdy, c.dt);
      if (d === null) continue;
      if (nearestDays === null || d < nearestDays || (d === nearestDays && c.statutory && !hasStatutory)) {
        nearestDays = d;
        nearestDue = c.dt;
        nearestLabel = c.label;
        hasStatutory = c.statutory;
      }
    }

    const currentStageName = allStagesDone
      ? '全部階段已完成'
      : (firstUnfinished ? firstUnfinished.stage_name : (tasks.length ? tasks[0].stage_name : '尚未建立階段'));

    const amountVal = Number(p.award_amount) || Number(p.budget_amount) || 0;
    const paidVal = getPaidAmount(p);
    const execPct = amountVal > 0 ? Math.min(999, Math.round((paidVal / amountVal) * 100)) : 0;

    // 急迫度排序分數（越小越急）
    const isClosed = ['已結案', '廢標撤案'].includes(p.status);
    let urgencyRank = 5000;
    if (isClosed && !isInWarranty(p, tdy)) {
      urgencyRank = 90000;
    } else if (nearestDays !== null) {
      if (nearestDays < 0) urgencyRank = -10000 + nearestDays; // 已逾期最優先
      else if (nearestDays <= 7) urgencyRank = (hasStatutory ? 0 : 100) + nearestDays;
      else if (nearestDays <= 30) urgencyRank = 500 + nearestDays;
      else urgencyRank = 2000 + nearestDays;
    } else if (blockedTask) {
      urgencyRank = 50;
    }
    if (blockedTask && urgencyRank > 40) urgencyRank -= 120;

    return {
      tasks,
      totalChecks,
      doneChecks,
      doneStages,
      pct,
      firstUnfinished,
      blockedTask,
      allStagesDone,
      currentStageName,
      nearestDue,
      nearestDays,
      nearestLabel,
      hasStatutory,
      amountVal,
      paidVal,
      execPct,
      urgencyRank
    };
  }

  // --------------------------------------------------------------------------
  // 4. 模組插槽介面：getSummaryTile 與 getAlerts（含履約後段＋母子連動喚醒）
  // --------------------------------------------------------------------------
  function getSummaryTile(dataArg) {
    const st = getStore();
    const d = dataArg || (st ? st.getData() : { tables: {} });
    const projects = ((d && d.tables && d.tables.Projects) || (st ? st.getTable('Projects') : []))
      .filter(p => p && p.is_deleted !== true);
    const allTasks = ((d && d.tables && d.tables.Project_Tasks) || (st ? st.getTable('Project_Tasks') : []))
      .filter(t => t && t.is_deleted !== true);
    const tdy = todayIso();

    const active = projects.filter(p => !['已結案', '廢標撤案'].includes(p.status));
    const tenderActive = active.filter(p => isFormal(p));
    const microActive = active.filter(p => isMicro(p));

    let redCount = 0;
    let amberCount = 0;
    tenderActive.forEach(p => {
      const snap = computeProjectSnapshot(p, getTasksForProject(p.project_id, allTasks), tdy);
      if ((snap.nearestDays !== null && snap.nearestDays < 0) || snap.blockedTask) redCount++;
      else if (snap.nearestDays !== null && snap.nearestDays <= 7) amberCount++;
    });

    const postAlerts = getAlerts(d, tdy);
    postAlerts.forEach(a => {
      if (a.level === 'red') redCount++;
      else if (a.level === 'amber') amberCount++;
    });

    const leadTitle = tenderActive[0]
      ? `重點：${smart(tenderActive[0].project_name).cleanTitle}`
      : `小額契約 ${microActive.length} 件已分流`;

    return {
      id: 'projects',
      icon: 'building',
      title: '招標採購履約',
      count: tenderActive.length,
      kpi: String(tenderActive.length),
      unit: '件上網招標',
      tone: redCount > 0 ? 'red' : amberCount > 0 ? 'amber' : 'walnut',
      redCount,
      amberCount,
      hint: leadTitle,
      subText: leadTitle
    };
  }

  function jumpToProject(projectId, opts = {}) {
    const st = getStore();
    pv2State.activeProjectId = projectId;
    pv2State._lastExtProjectId = projectId;
    if (opts.openPaidEditor) {
      pv2State.paidEditorProjId = projectId;
    }
    if (st) st.setSelectedProjectId(projectId);
    if (typeof openProjectDetail === 'function') {
      openProjectDetail(projectId);
    } else {
      if (typeof switchTab === 'function') switchTab('projects');
      if (st) st.notifyChange();
    }
  }

  function getAlerts(dataArg, todayArg) {
    const st = getStore();
    const d = dataArg || (st ? st.getData() : { tables: {} });
    const projects = ((d && d.tables && Array.isArray(d.tables.Projects))
      ? d.tables.Projects
      : (st ? st.getTable('Projects') : []))
      .filter(p => p && p.is_deleted !== true);
    const allTasks = ((d && d.tables && Array.isArray(d.tables.Project_Tasks))
      ? d.tables.Project_Tasks
      : (st ? st.getTable('Project_Tasks') : []))
      .filter(t => t && t.is_deleted !== true);
    const tdy = todayArg || todayIso();
    const alerts = [];
    const wokenChildIds = new Set();

    projects.forEach(p => {
      if (p.status === '廢標撤案') return;
      const pid = p.project_id;
      const rawName = p.project_name || pid;
      const flg = safeJson(p.flags_json, {});

      // 條件 0：母案「交付核定預算書圖」已完成，喚醒關聯子案「上網公告」階段
      if (flg && flg.linked_project_id && !wokenChildIds.has(String(flg.linked_project_id))) {
        const motherTasks = getTasksForProject(pid, allTasks);
        const designDone = motherTasks.some(t => /交付核定預算書圖|核定預算書圖/.test(String(t.stage_name || '')) && t.status === '已完成');
        if (designDone) {
          const child = projects.find(c => String(c.project_id) === String(flg.linked_project_id));
          if (child && !['已結案', '廢標撤案'].includes(child.status)) {
            const childTasks = getTasksForProject(child.project_id, allTasks);
            const announceTask = childTasks.find(ct => /上網公告/.test(String(ct.stage_name || '')) && ['進行中', '未開始'].includes(ct.status));
            if (announceTask) {
              wokenChildIds.add(String(child.project_id));
              const goChild = () => jumpToProject(child.project_id);
              alerts.push({
                id: `prj-child-wake-${child.project_id}`,
                projectId: child.project_id,
                module: 'projects',
                level: 'amber',
                badge: '母子連動喚醒',
                dueDate: getTaskPlannedEnd(announceTask) || child.grant_deadline || tdy,
                isStatutorySla: Boolean(announceTask.sla_deadline || child.grant_deadline),
                title: `${child.project_name} — 設計核定已完成，請辦理上網公告`,
                detail: `關聯前案「${smart(rawName).cleanTitle}」已完成核定預算書圖，「${announceTask.stage_name}」已進入待公告狀態`,
                actionHint: `母案已完成核定預算書圖，請檢視 PCC 8 大紅線並於政府電子採購網辦理「${announceTask.stage_name}」`,
                action: goChild,
                onAction: goChild
              });
            }
          }
        }
      }

      // 條件 1：warranty_end_date 距今 0 <= daysLeft <= 60（保固即將屆滿檢視）
      const wEnd = String(p.warranty_end_date || '').trim().slice(0, 10);
      if (wEnd) {
        const wDaysLeft = daysDiff(tdy, wEnd);
        if (wDaysLeft !== null && wDaysLeft >= 0 && wDaysLeft <= 60) {
          const goWarranty = () => jumpToProject(pid);
          alerts.push({
            id: `prj-warranty-${pid}`,
            projectId: pid,
            module: 'projects',
            level: wDaysLeft <= 7 ? 'red' : wDaysLeft <= 30 ? 'amber' : 'blue',
            badge: '保固即將屆滿檢視',
            dueDate: wEnd,
            isStatutorySla: false,
            title: `${rawName} — 保固即將屆滿檢視`,
            detail: `保固期至 ${roc(wEnd)}（${wDaysLeft === 0 ? '今日屆滿' : `剩 ${wDaysLeft} 天`}）`,
            actionHint: `保固將於 ${roc(wEnd)} 屆滿（剩 ${wDaysLeft} 天），請排定保固期滿前現場會勘與保固金退還檢核`,
            action: goWarranty,
            onAction: goWarranty
          });
        }
      }

      // 條件 2：已填 acceptance_date 且距今 >= 15 天，同時 paid_amount < award_amount 且非已結案
      const accDate = String(p.acceptance_date || '').trim().slice(0, 10);
      const paid = getPaidAmount(p);
      const award = Number(p.award_amount) || 0;
      if (accDate && p.status !== '已結案' && paid < award) {
        const elapsed = daysDiff(accDate, tdy);
        if (elapsed !== null && elapsed >= 15) {
          const payDue = addDaysIso(accDate, 15);
          const unpaid = Math.max(0, award - paid);
          const goPay = () => jumpToProject(pid, { openPaidEditor: true });
          alerts.push({
            id: `prj-unpaid15d-${pid}`,
            projectId: pid,
            module: 'projects',
            level: elapsed > 15 ? 'red' : 'amber',
            badge: '驗收滿 15 日待請款核銷',
            dueDate: payDue,
            isStatutorySla: true,
            title: `${rawName} — 驗收滿 15 日待請款核銷`,
            detail: `驗收合格日 ${roc(accDate)}（已滿 ${elapsed} 天）｜尚有未付 ${money(unpaid)}`,
            actionHint: `驗收合格（${roc(accDate)}）已滿 ${elapsed} 天，未付餘額 ${money(unpaid)}，請儘速辦理核銷撥款並登錄已付金額`,
            action: goPay,
            onAction: goPay
          });
        }
      }
    });

    return alerts;
  }

  // --------------------------------------------------------------------------
  // 5. 向下相容導出與狀態同步
  // --------------------------------------------------------------------------
  window.spvSetProjFilter = function(f) {
    const val = String(f || 'TENDER').trim();
    if (['TENDER', 'MICRO', 'ALL'].includes(val)) {
      pv2State.trackFilter = val;
      pv2State.typeFilter = 'ALL';
      pv2State.postFilter = '';
    } else if (['工程', '勞務', '財物'].includes(val)) {
      pv2State.trackFilter = 'TENDER';
      pv2State.typeFilter = val;
    } else if (val === 'PENDING_ACCEPT' || val === '待驗收') {
      pv2State.postFilter = pv2State.postFilter === 'PENDING_ACCEPT' ? '' : 'PENDING_ACCEPT';
    } else if (val === 'PENDING_PAY' || val === '待請款') {
      pv2State.postFilter = pv2State.postFilter === 'PENDING_PAY' ? '' : 'PENDING_PAY';
    } else if (val === 'IN_WARRANTY' || val === '保固中') {
      pv2State.postFilter = pv2State.postFilter === 'IN_WARRANTY' ? '' : 'IN_WARRANTY';
    }
    const st = getStore();
    if (st) st.notifyChange();
  };

  // 一鍵搬移「上網招標」↔「小額契約」（含 8 秒 Undo）
  async function toggleTrack(projectId) {
    const st = getStore();
    if (!st) return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const prevSnap = cloneDeep(p);
    const prevTrackFilter = pv2State.trackFilter;
    const wasMicro = isMicro(p);
    const nextTrack = wasMicro ? 'TENDER' : 'MICRO';
    const flg = Object.assign({}, safeJson(p.flags_json, {}), { proc_track: nextTrack });
    if (nextTrack === 'MICRO') delete flg.exclude_from_sp_ledger;

    const updated = Object.assign({}, p, {
      flags_json: JSON.stringify(flg)
    });

    // 若使用者目前在單一分流頁籤，自動跟隨切換頁籤讓搬移後案件保持聚焦不消失
    if (pv2State.trackFilter !== 'ALL') {
      pv2State.trackFilter = nextTrack;
    }
    pv2State.activeProjectId = projectId;
    st.setSelectedProjectId(projectId);

    await st.upsert('Projects', updated, 'project_id');
    const targetLabel = nextTrack === 'MICRO' ? '🔧 小額契約' : '🏛️ 上網招標';
    st.pushUndo(`已將「${smart(p.project_name).cleanTitle}」移至 ${targetLabel}`, async () => {
      pv2State.trackFilter = prevTrackFilter;
      pv2State.activeProjectId = projectId;
      st.setSelectedProjectId(projectId);
      await st.upsert('Projects', prevSnap, 'project_id');
    });
  }
  window.toggleProjectTrack = toggleTrack;

  // 母子關聯標案設定彈窗（不依賴 split-pane-views.js，完全經由 GA_V2.store + 8 秒 Undo）
  window.openLinkProjectModal = function(projectId) {
    const st = getStore();
    if (!st || typeof openModal !== 'function') return;
    const all = st.getTable('Projects');
    const p = all.find(x => String(x.project_id) === String(projectId));
    if (!p) return;
    const flg = safeJson(p.flags_json, {});
    const others = all.filter(x => x.project_id !== projectId && x.status !== '廢標撤案');

    openModal('🔗 設定母子／前後階段關聯標案', `
      <div style="padding:10px 12px;border-radius:8px;background:var(--brand-soft,#F5EDE3);border:1px solid var(--border-strong,#D6CBB9);margin-bottom:12px;font-size:13.5px;color:var(--text-primary,#1C1917)">
        💡 將<strong>「委託設計監造技術服務案」</strong>與<strong>「主體整建工程案」</strong>互相綁定，即可在雙欄工作台頂部一鍵互跳，同步掌握前後案期程死線。
      </div>
      <div class="field full">
        <label style="font-size:13.5px;font-weight:700">選擇關聯標案</label>
        <select id="pv2-lp-target" style="font-size:14.5px;padding:8px 10px">
          <option value="">— 取消關聯 —</option>
          ${others.map(o => `<option value="${escH(o.project_id)}" ${flg.linked_project_id === o.project_id ? 'selected' : ''}>[${escH(o.fiscal_year || '')}] ${escH(o.project_name)}（${escH(o.project_id)}）</option>`).join('')}
        </select>
      </div>
      <div class="field full" style="margin-top:10px">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">
          <input type="checkbox" id="pv2-lp-twoway" checked style="width:16px;height:16px">
          同步於對方標案建立雙向互跳連結
        </label>
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="window.GA_PROJECTS_V2.saveLinkedProject('${escH(projectId)}')">💾 儲存關聯設定</button>
    `);
  };

  async function saveLinkedProject(projectId) {
    const st = getStore();
    if (!st) return;
    const all = st.getTable('Projects');
    const p = all.find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const targetId = document.getElementById('pv2-lp-target')?.value || '';
    const twoWay = Boolean(document.getElementById('pv2-lp-twoway')?.checked);

    const prevMain = cloneDeep(p);
    const other = targetId ? all.find(x => String(x.project_id) === String(targetId)) : null;
    const prevOther = other ? cloneDeep(other) : null;

    const nextFlg = Object.assign({}, safeJson(p.flags_json, {}), { linked_project_id: targetId });
    if (!targetId) delete nextFlg.linked_project_id;
    const updatedMain = Object.assign({}, p, { flags_json: JSON.stringify(nextFlg) });

    if (typeof closeModal === 'function') closeModal();
    await st.upsert('Projects', updatedMain, 'project_id', { silent: Boolean(other && twoWay) });

    if (other && twoWay) {
      const oFlg = Object.assign({}, safeJson(other.flags_json, {}), { linked_project_id: projectId });
      await st.upsert('Projects', Object.assign({}, other, { flags_json: JSON.stringify(oFlg) }), 'project_id');
    }

    st.pushUndo(targetId ? '已設定母子關聯標案' : '已解除母子關聯標案', async () => {
      await st.upsert('Projects', prevMain, 'project_id', { silent: Boolean(prevOther) });
      if (prevOther) await st.upsert('Projects', prevOther, 'project_id');
    });
  }

  window.spvDismissPreset = async function(presetKey, label = '期程提示') {
    if (window.GA_CORE && typeof window.GA_CORE.getUiPrefs === 'function' && typeof window.GA_CORE.updateUiPrefs === 'function') {
      const prefs = window.GA_CORE.getUiPrefs();
      if (!prefs.dismissedPresets.includes(presetKey)) {
        await window.GA_CORE.updateUiPrefs(
          { dismissedPresets: [...prefs.dismissedPresets, presetKey] },
          `已隱藏「${label}」`
        );
      }
    }
  };

  // --------------------------------------------------------------------------
  // 6. 決標互斥防呆 (JP09 vs JP06)、PCC 8 紅線、法定 SLA 推算與智慧分流導引開案
  // --------------------------------------------------------------------------
  const SPATIAL_PRESETS = [
    ['FAC-TRACK', 'FAC-TRACK（戶外運動場／跑道）'],
    ['FAC-COURT', 'FAC-COURT（風雨球場／籃球場）'],
    ['BLD-HALL', 'BLD-HALL（活動中心／禮堂／穿堂）'],
    ['BLD-KITCHEN', 'BLD-KITCHEN（中央廚房／食育教室）'],
    ['BLD-MAIN-RF', 'BLD-MAIN-RF（校舍屋頂防水／光電）'],
    ['BLD-RESTROOM', 'BLD-RESTROOM（校舍廁所整修）'],
    ['SP-TRACK', 'SP-TRACK（跑道／操場看板）'],
    ['SP-GYM', 'SP-GYM（風雨球場看板）'],
    ['SP-BASKET', 'SP-BASKET（戶外籃球場）'],
    ['SP-HALL', 'SP-HALL（1F 中央穿堂）'],
    ['SP-FOOD', 'SP-FOOD（食育教室）'],
    ['SP-MTG', 'SP-MTG（2F 會議室）'],
    ['SP-LIB', 'SP-LIB（1F 圖書室）'],
    ['SP-INFO', 'SP-INFO（3F 資訊教室）'],
    ['SP-SCI', 'SP-SCI（3F 理化實驗室）']
  ];

  const PCC_REDLINES_8 = [
    {
      code: 'R1', date: '114.06.04', required: true, scope: 'ALL_TENDER',
      title: '免除投標廠商章（公司大章）',
      shortDesc: '聲明書／三用文件／資格審查表僅留廠商名稱與負責人簽章',
      text: '[R1 114.06.04] 投標廠商聲明書、三用文件及資格審查表已刪除「投標廠商章（公司大章）」強制要求，僅留廠商名稱與負責人簽名或蓋章'
    },
    {
      code: 'R2', date: '114.04.01', required: true, scope: 'ALL_TENDER',
      title: '禁止形式瑕疵判無效標',
      shortDesc: '不得以企劃書份數、頁數、裝訂或騎縫章瑕疵判無效標',
      text: '[R2 114.04.01] 禁止以服務建議書／企劃書份數、頁數、裝訂或騎縫章瑕疵判為無效標（依 §51 澄清補正）'
    },
    {
      code: 'R3', date: '115.07.27', required: true, scope: 'ALL_TENDER',
      title: '切結書 1 原住民族 1% 更新',
      shortDesc: '確認採用 115.07 最新版原住民族僱用 1% 及代金條文',
      text: '[R3 115.07.27] 切結書 1 已更新原住民族僱用 1% 及繳納代金條文（確認未沿用 114 年以前舊版）'
    },
    {
      code: 'R4', date: '115.10.06', required: true, scope: 'ALL_TENDER',
      title: '契約附記條款資安特別聲明',
      shortDesc: '刪除僅書面交付豁免，全面適用資安與禁用危害資通產品',
      text: '[R4 115.10.06] 增列採購契約範本附記條款特別聲明（刪除僅書面交付豁免，全面適用資安與禁用危害資通安全產品）'
    },
    {
      code: 'R5', date: '115.07.01', required: true, scope: 'ENG',
      title: '工程安衛費量化與罰則一致',
      shortDesc: '工程安全衛生費用依實際量化編列且罰則與契約附錄一致',
      text: '[R5 115.07.01] 工程安全衛生費用依實量化編列（勿寫一式），且職安罰則金額與契約附錄一致'
    },
    {
      code: 'R6', date: '規範清消', required: true, scope: 'ALL_TENDER',
      title: '同等品與跨文件一致清消',
      shortDesc: '參考廠牌加註「或同等品」，不以本校實績作基本資格',
      text: '[R6 規範清消] 參考廠牌加註「或同等品」，不得以曾承攬本校實績作基本資格，且跨文件案名／金額／工期一致'
    },
    {
      code: 'R7', date: 'AC刨除', required: false, scope: 'ENG',
      title: 'AC 刨除料權屬與流向',
      shortDesc: '道路／球場基底 AC 刨除須於契約明訂權屬與合法流向',
      text: '[R7 工程專項] 涉及道路或球場基底 AC 刨除者，契約須明確載明刨除料權屬及合法流向'
    },
    {
      code: 'R8', date: '運動跑道', required: false, scope: 'ENG',
      title: '運動跑道第三方 TAF 抽驗',
      shortDesc: '運動場地／跑道契約須載明第三方認可實驗室抽驗與費用歸屬',
      text: '[R8 工程專項] 運動場地／跑道工程須於契約與需求書載明第三方認可（TAF）實驗室抽驗項目及試驗費歸屬'
    }
  ];

  function checkAwardMethodMutex(awardMethod, pricingMode, _isCommittee) {
    const aw = String(awardMethod || '').trim();
    const pm = String(pricingMode || '').trim();
    const hasJp09 = /評分及格最低標|JP09/i.test(aw);
    const hasJp06InAward = /適用最有利標|JP06/i.test(aw)
      || (hasJp09 && /最有利標/.test(aw) && !/取最有利標精神/.test(aw));
    const hasNoReserveOrFixed = /不訂底價|固定價格|固定金額|適用最有利標|JP06|no_reserve|fixed_price/i.test(pm)
      || /不訂底價|固定價格|固定金額/i.test(aw);

    if (hasJp09 && (hasNoReserveOrFixed || hasJp06InAward)) {
      return {
        conflict: true,
        code: 'rule-award-mutex',
        message: '⛔ 決標方式互斥（採購法 §52-1-1 vs §56）：「評分及格最低標 (JP09)」依法必訂底價且審查不含價格，嚴禁同時勾選「不訂底價／固定價格」或「適用最有利標 (JP06)」；未達公告金額採評審優勝請選 §49「取最有利標精神」。'
      };
    }
    return { conflict: false, code: null, message: '' };
  }

  function computeStatutorySlaMap(p) {
    if (!p) return { has_prelim_acceptance: false, award_pub: '', confirm_done: '', prelim_accept: '', formal_accept: '', accept_cert: '', items: [] };
    const flg = safeJson(p.flags_json, {});
    const awardDate = String(p.award_date || flg.award_date || '').trim().slice(0, 10);
    const compDate = String(p.actual_completion_date || '').trim().slice(0, 10);
    const accDate = String(p.acceptance_date || '').trim().slice(0, 10);
    const prelimDate = String(p.prelim_acceptance_date || flg.prelim_acceptance_date || '').trim().slice(0, 10);
    const hasPrelim = flg.has_prelim_acceptance !== undefined
      ? Boolean(flg.has_prelim_acceptance)
      : (p.has_prelim_acceptance !== undefined
          ? Boolean(p.has_prelim_acceptance)
          : (p.procurement_type === '工程' || p.threshold_tier === '公開(150萬以上)'));

    const validIso = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
    const awardPub = validIso(awardDate) ? addDaysIso(awardDate, 30) : '';
    const confirmDone = validIso(compDate) ? addDaysIso(compDate, 7) : '';
    const prelimAccept = (validIso(compDate) && hasPrelim) ? addDaysIso(compDate, 30) : '';
    const formalAccept = hasPrelim
      ? (validIso(prelimDate) ? addDaysIso(prelimDate, 20) : (prelimAccept ? addDaysIso(prelimAccept, 20) : ''))
      : (validIso(compDate) ? addDaysIso(compDate, 30) : '');
    const acceptCert = validIso(accDate) ? addDaysIso(accDate, 15) : '';

    const items = [];
    if (awardPub) items.push({ key: 'award_pub', law: '施行細則 §84', label: '決標公告(決標+30日)', dueDate: awardPub });
    if (confirmDone) items.push({ key: 'confirm_done', law: '施行細則 §92', label: '會同確認竣工(+7日)', dueDate: confirmDone });
    if (prelimAccept) items.push({ key: 'prelim_accept', law: '施行細則 §92', label: '初驗期限(+30日)', dueDate: prelimAccept });
    if (formalAccept) items.push({ key: 'formal_accept', law: hasPrelim ? '施行細則 §93' : '施行細則 §94', label: hasPrelim ? '正式驗收(初驗+20日)' : '正式驗收(竣工+30日)', dueDate: formalAccept });
    if (acceptCert) items.push({ key: 'accept_cert', law: '施行細則 §101', label: '結算驗收證明書(+15日)', dueDate: acceptCert });

    return {
      has_prelim_acceptance: hasPrelim,
      award_pub: awardPub,
      confirm_done: confirmDone,
      prelim_accept: prelimAccept,
      formal_accept: formalAccept,
      accept_cert: acceptCert,
      items
    };
  }

  function getMaxTaskSeq(st) {
    let maxSeq = 0;
    const rawTasks = (st && typeof st.getData === 'function' && st.getData()?.tables?.Project_Tasks)
      || (st ? st.getTable('Project_Tasks') : []);
    (Array.isArray(rawTasks) ? rawTasks : []).forEach(t => {
      const m = String((t && t.task_id) || '').match(/(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    });
    return maxSeq;
  }

  let _guidedMethodTouched = false;
  let _guidedAwardTouched = false;

  function resolveGuidedClassification(budgetNum, pmethod) {
    const m = String(pmethod || '公開取得報價');
    const isMicroTrack = (m === '15萬以下逕洽' || m === '共同供應契約');
    const overSmallLimitWarn = (m === '15萬以下逕洽' && budgetNum > 150000);

    let tier = '未達(15-150萬)';
    let awardMethod = '最低標';
    if (m === '公開招標') {
      tier = '公開(150萬以上)';
      awardMethod = '最低標';
    } else if (m === '公開取得報價') {
      tier = '未達(15-150萬)';
      awardMethod = '取最有利標精神';
    } else if (m === '逾15萬限制性') {
      tier = budgetNum >= 1500000 ? '公開(150萬以上)' : '未達(15-150萬)';
      awardMethod = '最有利標';
    } else if (m === '共同供應契約') {
      tier = budgetNum > 150000 ? '未達(15-150萬)' : '小額(15萬以下)';
      awardMethod = '共同供應契約';
    } else {
      tier = '小額(15萬以下)';
      awardMethod = '逕洽';
    }

    return {
      isMicroTrack,
      overSmallLimitWarn,
      procTrack: isMicroTrack ? 'MICRO' : 'TENDER',
      tier,
      awardMethod
    };
  }

  function computeNextCasePreview(fy, procType, isMicroTrack) {
    const st = getStore();
    if (isMicroTrack) {
      return st ? st.nextId('Projects', 'project_id', `SML-${fy}`, 3) : `SML-${fy}-001`;
    }
    if (typeof nextProjectCaseId === 'function') {
      return nextProjectCaseId(fy, procType);
    }
    const typeCode = procType === '工程' ? '01' : procType === '勞務' ? '02' : '03';
    const prefix = `XP${String(fy).padStart(3, '0')}${typeCode}`;
    const existing = st ? st.getTable('Projects') : [];
    let maxSeq = 0;
    existing.forEach(p => {
      const pid = String(p.project_id || '');
      if (pid.startsWith(prefix)) {
        const tail = parseInt(pid.slice(prefix.length), 10);
        if (!Number.isNaN(tail)) maxSeq = Math.max(maxSeq, tail);
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(2, '0')}`;
  }

  function injectRedlinesIntoStages(stages, opts) {
    if (!Array.isArray(stages) || !stages.length) return stages;
    const f = opts.flags || {};
    const isSmall = opts.tier === '小額(15萬以下)';
    if (isSmall || f.is_maintenance || String(opts.awardMethod || '').includes('共同供應契約')) {
      return stages;
    }
    const stage1 = stages[0];
    const items = safeJson(stage1.checklist_json, []);
    const existingTexts = items.map(it => String((it && it.text) || ''));
    PCC_REDLINES_8.forEach(r => {
      const codeRe = new RegExp(`\\[${r.code}\\b`);
      if (!existingTexts.some(txt => codeRe.test(txt))) {
        items.push({
          id: `pcc_${r.code.toLowerCase()}`,
          text: r.text,
          required: opts.type === '工程' ? r.required : (r.scope === 'ALL_TENDER' ? r.required : false),
          done: false,
          doc_no: '',
          done_date: ''
        });
      }
    });
    stage1.checklist_json = JSON.stringify(items);
    return stages;
  }

  function buildFallbackStages(opts) {
    if (typeof buildStandardStages === 'function') {
      return injectRedlinesIntoStages(buildStandardStages(opts), opts);
    }
    const start = opts.startDate || todayIso();
    const f = opts.flags || {};
    if (f.is_maintenance) {
      const periods = Math.max(1, Math.min(36, parseInt(f.maint_periods, 10) || 4));
      const baseEnd = opts.endDate || addDaysIso(start, 364);
      const totalDays = Math.max(periods, (daysDiff(start, baseEnd) || 364) + 1);
      const stages = [{
        stage_order: 1,
        stage_name: opts.tier === '小額(15萬以下)' ? '簽辦動支與逕洽訂約' : '招標決標與契約簽訂',
        plan_start: addDaysIso(start, -10),
        plan_end: addDaysIso(start, -1),
        actual_start: '', actual_end: '', sla_deadline: '', blocker_note: '', status: '進行中',
        checklist_json: JSON.stringify([
          { id: 'm_init_1', text: '確認全年度累計總價未規避採購法分批辦理（§14），完成請購／動支簽核', required: true, done: false, doc_no: '', done_date: '' },
          { id: 'm_init_2', text: '核對報價單／維護契約條款（含保養頻率、叫修時效、零件計價與分期請款條件）', required: true, done: false, doc_no: '', done_date: '' },
          { id: 'm_init_3', text: '完成契約簽署或下訂通知，確認首期進場保養時間', required: true, done: false, doc_no: '', done_date: '' }
        ])
      }];
      for (let i = 0; i < periods; i++) {
        const offStart = Math.round((totalDays * i) / periods);
        const offEnd = i === periods - 1 ? totalDays - 1 : Math.max(offStart, Math.round((totalDays * (i + 1)) / periods) - 1);
        const pStart = addDaysIso(start, offStart);
        const pEnd = i === periods - 1 && opts.endDate ? opts.endDate : addDaysIso(start, offEnd);
        const pNo = i + 1;
        stages.push({
          stage_order: pNo + 1,
          stage_name: `第 ${pNo} 期履約保養與分期核銷`,
          plan_start: pStart, plan_end: pEnd,
          actual_start: '', actual_end: '', sla_deadline: pEnd, blocker_note: '', status: '未開始',
          checklist_json: JSON.stringify([
            { id: `m_p${pNo}_1`, text: `廠商完成第 ${pNo} 期現場保養／維護作業並留存紀錄表與照片`, required: true, done: false, doc_no: '', done_date: '' },
            { id: `m_p${pNo}_2`, text: `確認設備運轉正常並核對第 ${pNo} 期發票／收據金額無誤`, required: true, done: false, doc_no: '', done_date: '' },
            { id: `m_p${pNo}_3`, text: `完成第 ${pNo} 期驗收簽章，並於「💰 分期付款」頁籤登錄主計核銷撥款`, required: true, done: false, doc_no: '', done_date: '' }
          ])
        });
      }
      return stages;
    }

    const isSmall = opts.tier === '小額(15萬以下)';
    if (isSmall) {
      return [
        {
          stage_order: 1,
          stage_name: '請購簽准與詢價下訂',
          plan_start: start,
          plan_end: shiftToWorkday(addDaysIso(start, 5)),
          actual_start: start,
          actual_end: '',
          sla_deadline: '',
          blocker_note: '',
          status: '進行中',
          checklist_json: JSON.stringify([
            { id: 'chk_1_1', text: '確認預算科目與同性質小額累計未逾 15 萬', required: true, done: false, doc_no: '', done_date: '' },
            { id: 'chk_1_2', text: '取得廠商報價單／共契下訂紀錄', required: true, done: false, doc_no: '', done_date: '' }
          ])
        },
        {
          stage_order: 2,
          stage_name: '履約交貨／施作與驗收核銷',
          plan_start: shiftToWorkday(addDaysIso(start, 6)),
          plan_end: opts.endDate || shiftToWorkday(addDaysIso(start, 20)),
          actual_start: '',
          actual_end: '',
          sla_deadline: '',
          blocker_note: '',
          status: '未開始',
          checklist_json: JSON.stringify([
            { id: 'chk_2_1', text: '廠商履約完成並辦理現場點收／驗收', required: true, done: false, doc_no: '', done_date: '' },
            { id: 'chk_2_2', text: '黏貼憑證核銷並登錄綠採／優採標章', required: true, done: false, doc_no: '', done_date: '' }
          ])
        }
      ];
    }
    const baseStages = [
      {
        stage_order: 1,
        stage_name: '簽辦請購與招標文件準備',
        plan_start: start,
        plan_end: shiftToWorkday(addDaysIso(start, 7)),
        actual_start: start,
        actual_end: '',
        sla_deadline: '',
        blocker_note: '',
        status: '進行中',
        checklist_json: JSON.stringify([
          { id: 'chk_1_1', text: '簽奉核准請購動支與招標方式', required: true, done: false, doc_no: '', done_date: '' },
          { id: 'chk_1_2', text: '完成契約草案、規範書圖與預算書審查', required: true, done: false, doc_no: '', done_date: '' }
        ])
      },
      {
        stage_order: 2,
        stage_name: '上網公告與等標期',
        plan_start: shiftToWorkday(addDaysIso(start, 8)),
        plan_end: shiftToWorkday(addDaysIso(start, 18)),
        actual_start: '',
        actual_end: '',
        sla_deadline: '',
        blocker_note: '',
        status: '未開始',
        checklist_json: JSON.stringify([
          { id: 'chk_2_1', text: '上傳政府電子採購網招標公告並確認等標期天數', required: true, done: false, doc_no: '', done_date: '' }
        ])
      },
      {
        stage_order: 3,
        stage_name: '開標審標、決標與訂約',
        plan_start: shiftToWorkday(addDaysIso(start, 19)),
        plan_end: shiftToWorkday(addDaysIso(start, 26)),
        actual_start: '',
        actual_end: '',
        sla_deadline: '',
        blocker_note: '',
        status: '未開始',
        checklist_json: JSON.stringify([
          { id: 'chk_3_1', text: '核定底價、製作開決標紀錄並於30日內刊登決標公告', required: true, done: false, doc_no: '', done_date: '' },
          { id: 'chk_3_2', text: '繳交履約保證金並完成契約書用印歸檔', required: true, done: false, doc_no: '', done_date: '' }
        ])
      },
      {
        stage_order: 4,
        stage_name: '履約管理與查驗',
        plan_start: shiftToWorkday(addDaysIso(start, 27)),
        plan_end: opts.endDate || shiftToWorkday(addDaysIso(start, 60)),
        actual_start: '',
        actual_end: '',
        sla_deadline: '',
        blocker_note: '',
        status: '未開始',
        checklist_json: JSON.stringify([
          { id: 'chk_4_1', text: '控管履約進度、品質查驗與竣工／完成申報', required: true, done: false, doc_no: '', done_date: '' }
        ])
      },
      {
        stage_order: 5,
        stage_name: '驗收、請款核銷與保固列管',
        plan_start: shiftToWorkday(addDaysIso(opts.endDate || addDaysIso(start, 60), 1)),
        plan_end: shiftToWorkday(addDaysIso(opts.endDate || addDaysIso(start, 60), 15)),
        actual_start: '',
        actual_end: '',
        sla_deadline: '',
        blocker_note: '',
        status: '未開始',
        checklist_json: JSON.stringify([
          { id: 'chk_5_1', text: '製作驗收紀錄與結算驗收證明書', required: true, done: false, doc_no: '', done_date: '' },
          { id: 'chk_5_2', text: '驗收合格後 15 日內完成付款核銷並轉列保固', required: true, done: false, doc_no: '', done_date: '' }
        ])
      }
    ];
    return injectRedlinesIntoStages(baseStages, opts);
  }

  function openGuidedNewProjectModal(defaultMethod) {
    const st = getStore();
    if (!st || typeof openModal !== 'function') {
      if (typeof openProjectWizard === 'function') openProjectWizard();
      return;
    }
    _guidedMethodTouched = Boolean(defaultMethod);
    _guidedAwardTouched = false;
    const fy = new Date().getFullYear() - 1911;
    const initMethod = defaultMethod || (pv2State.trackFilter === 'MICRO' ? '15萬以下逕洽' : '公開取得報價');
    const initCls = resolveGuidedClassification(0, initMethod);
    const tpls = st.getTable('Templates');

    openModal('＋ 新增採購案（招標 vs 小額智慧分流導引）', `
      <div class="form-grid" style="margin-bottom:10px">
        <div class="field">
          <label style="font-size:13.5px;font-weight:800">① 預算金額（元） *</label>
          <input id="pv2-gd-budget" type="number" min="0" step="1000" placeholder="輸入預估金額，如 85000 或 650000"
                 style="font-size:15px;font-weight:700;font-variant-numeric:tabular-nums"
                 oninput="window.GA_PROJECTS_V2.onGuidedBudgetInput(this.value)">
        </div>
        <div class="field">
          <label style="font-size:13.5px;font-weight:800">② 採購方式 *</label>
          <select id="pv2-gd-method" style="font-size:14.5px;font-weight:700"
                  onchange="window.GA_PROJECTS_V2.onGuidedMethodChange(this.value)">
            ${[
              ['公開招標', '公開招標（150萬以上公告金額以上）'],
              ['公開取得報價', '公開取得報價／企劃書（逾15萬～未達150萬）'],
              ['逾15萬限制性', '逾15萬限制性招標（經專簽核准／原有契約續約）'],
              ['共同供應契約', '共同供應契約（臺銀採購部／電子採購網下訂）'],
              ['15萬以下逕洽', '15萬以下逕洽廠商（小額採購／零星分期契約）']
            ].map(([val, lbl]) => `<option value="${val}" ${initMethod === val ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">③ 決標方式（互斥防呆）</label>
          <select id="pv2-gd-award" style="font-size:13.5px;font-weight:700"
                  onchange="window.GA_PROJECTS_V2.onGuidedAwardOrPricingChange(true)">
            ${[
              ['最低標', '最低標（訂底價・§52-1-1）'],
              ['評分及格最低標', '評分及格最低標 (JP09・審查不含價格，必訂底價)'],
              ['取最有利標精神', '取最有利標精神（§49 未達公告公開取得）'],
              ['最有利標', '適用最有利標 (JP06・§56 須先報上級核准)'],
              ['逕洽', '逕洽廠商（15萬以下小額）'],
              ['共同供應契約', '共同供應契約下訂']
            ].map(([val, lbl]) => `<option value="${val}" ${initCls.awardMethod === val ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">④ 底價／計價原則</label>
          <select id="pv2-gd-pricing" style="font-size:13.5px;font-weight:700"
                  onchange="window.GA_PROJECTS_V2.onGuidedAwardOrPricingChange(false)">
            <option value="訂底價" selected>訂底價（依 §46 密封核定底價）</option>
            <option value="不訂底價／固定價格">不訂底價／固定價格（僅適用最有利標 §56 等法定情形）</option>
          </select>
        </div>
      </div>

      <!-- 動態即時分流預告橫幅 & 決標互斥攔截橫幅 -->
      <div id="pv2-gd-banner" class="pv2-track-preview"></div>
      <div id="pv2-gd-award-mutex" style="display:none;padding:10px 12px;border-radius:8px;border:1.5px solid var(--status-danger,#DC2626);background:var(--status-danger-bg,#FEF2F2);color:var(--status-danger,#DC2626);font-size:13.5px;font-weight:700;margin-bottom:10px"></div>

      <div class="form-grid">
        <div class="field full">
          <label style="font-size:13.5px;font-weight:700">標案／契約名稱 *</label>
          <input id="pv2-gd-name" type="text" placeholder="例：${fy}年度教學大樓飲水機定期維護保養契約 或 跑道整修工程" style="font-size:15px">
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">採購性質</label>
          <select id="pv2-gd-type" style="font-size:14px" onchange="window.GA_PROJECTS_V2.refreshGuidedPreview()">
            <option value="工程">🏗️ 工程（01）</option>
            <option value="勞務">🤝 勞務（02）</option>
            <option value="財物">📦 財物（03）</option>
          </select>
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">套用流程模板</label>
          <select id="pv2-gd-tpl" style="font-size:14px">
            <option value="">✨ 依採購法與分流自動展開標準階段</option>
            ${tpls.map(t => `<option value="${escH(t.template_id)}">🗂️ ${escH(t.template_name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">會計年度（民國）</label>
          <input id="pv2-gd-fy" type="number" value="${fy}" style="font-size:14px;font-variant-numeric:tabular-nums" oninput="window.GA_PROJECTS_V2.refreshGuidedPreview()">
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">預配案號（可微調）</label>
          <input id="pv2-gd-pid" type="text" data-auto="1" oninput="this.dataset.auto=this.value.trim()?'0':'1'" style="font-size:14px;font-variant-numeric:tabular-nums">
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">備標起跑／契約起日</label>
          <input id="pv2-gd-start" type="date" value="${todayIso()}" style="font-size:14px">
        </div>
        <div class="field">
          <label style="font-size:13px;font-weight:700">預計完工／履約迄日（選填）</label>
          <input id="pv2-gd-end" type="date" style="font-size:14px">
        </div>
        <div class="field full">
          <label style="font-size:13px;font-weight:700">場地／3D 空間代碼（選填；工程施工中將自動鎖場禁借）</label>
          <input id="pv2-gd-spatial" type="text" list="pv2-gd-spatial-list" placeholder="例：FAC-TRACK、FAC-COURT、BLD-HALL、BLD-KITCHEN" style="font-size:13.5px">
          <datalist id="pv2-gd-spatial-list">
            ${SPATIAL_PRESETS.map(([c, lbl]) => `<option value="${escH(c)}">${escH(lbl)}</option>`).join('')}
          </datalist>
        </div>
        <div class="field full">
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;padding-top:2px">
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer">
              <input type="checkbox" id="pv2-gd-maint" onchange="window.GA_PROJECTS_V2.onGuidedMaintToggle(this.checked)"> 年度分期保養契約
            </label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="pv2-gd-grant"> 含上級補助款</label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="pv2-gd-green"> 涉及綠色採購</label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="pv2-gd-prio"> 涉及優先採購</label>
          </div>
        </div>
        <div id="pv2-gd-maint-opts" class="field full" style="display:none">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3)">
            <label for="pv2-gd-periods" style="font-size:13px;font-weight:700;margin:0">分期保養／請款期數：</label>
            <select id="pv2-gd-periods" style="width:auto;font-size:13.5px;font-weight:700;padding:4px 8px">
              <option value="4" selected>每季保養／請款（4 期）</option>
              <option value="6">每雙月保養／請款（6 期）</option>
              <option value="12">每月保養／請款（12 期）</option>
              <option value="2">每學期／半年（2 期）</option>
            </select>
          </div>
        </div>
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="pv2-btn" onclick="window.GA_PROJECTS_V2.handoffToFullWizard()">進階完整精靈 ↗</button>
      <button type="button" id="pv2-gd-submit-btn" class="btn-primary" onclick="window.GA_PROJECTS_V2.submitGuidedProject()">✅ 確認建立並展開階段</button>
    `);

    refreshGuidedPreview();
    setTimeout(() => document.getElementById('pv2-gd-budget')?.focus(), 40);
  }

  function onGuidedMaintToggle(checked) {
    const box = document.getElementById('pv2-gd-maint-opts');
    if (box) box.style.display = checked ? 'block' : 'none';
  }

  function onGuidedAwardOrPricingChange(isAward) {
    if (isAward) _guidedAwardTouched = true;
    refreshGuidedPreview();
  }

  function onGuidedBudgetInput(rawVal) {
    const num = Number(rawVal) || 0;
    const methodEl = document.getElementById('pv2-gd-method');
    if (methodEl && !_guidedMethodTouched && num > 0) {
      if (num <= 150000) methodEl.value = '15萬以下逕洽';
      else if (num < 1500000) methodEl.value = '公開取得報價';
      else methodEl.value = '公開招標';
    }
    if (!_guidedAwardTouched && methodEl) {
      const cls = resolveGuidedClassification(num, methodEl.value);
      const awEl = document.getElementById('pv2-gd-award');
      if (awEl && [...awEl.options].some(o => o.value === cls.awardMethod)) {
        awEl.value = cls.awardMethod;
      }
    }
    refreshGuidedPreview();
  }

  function onGuidedMethodChange() {
    _guidedMethodTouched = true;
    if (!_guidedAwardTouched) {
      const budgetNum = Number(document.getElementById('pv2-gd-budget')?.value) || 0;
      const pmethod = document.getElementById('pv2-gd-method')?.value || '公開取得報價';
      const cls = resolveGuidedClassification(budgetNum, pmethod);
      const awEl = document.getElementById('pv2-gd-award');
      if (awEl && [...awEl.options].some(o => o.value === cls.awardMethod)) {
        awEl.value = cls.awardMethod;
      }
    }
    refreshGuidedPreview();
  }

  function refreshGuidedPreview() {
    const banner = document.getElementById('pv2-gd-banner');
    if (!banner) return;
    const budgetNum = Number(document.getElementById('pv2-gd-budget')?.value) || 0;
    const pmethod = document.getElementById('pv2-gd-method')?.value || '公開取得報價';
    const procType = document.getElementById('pv2-gd-type')?.value || '工程';
    const fy = Number(document.getElementById('pv2-gd-fy')?.value) || (new Date().getFullYear() - 1911);
    const awardVal = document.getElementById('pv2-gd-award')?.value || '';
    const pricingVal = document.getElementById('pv2-gd-pricing')?.value || '訂底價';

    const cls = resolveGuidedClassification(budgetNum, pmethod);
    const effAward = awardVal || cls.awardMethod;
    const pidEl = document.getElementById('pv2-gd-pid');
    if (pidEl && pidEl.dataset.auto !== '0') {
      pidEl.value = computeNextCasePreview(fy, procType, cls.isMicroTrack);
    }

    const useCommittee = ['最有利標', '評分及格最低標', '取最有利標精神'].includes(effAward);
    const mutex = checkAwardMethodMutex(effAward, pricingVal, useCommittee);
    const mutexBox = document.getElementById('pv2-gd-award-mutex');
    const submitBtn = document.getElementById('pv2-gd-submit-btn');
    if (mutexBox) {
      if (mutex.conflict) {
        mutexBox.style.display = 'block';
        mutexBox.textContent = mutex.message;
      } else {
        mutexBox.style.display = 'none';
        mutexBox.textContent = '';
      }
    }
    if (submitBtn) {
      submitBtn.disabled = Boolean(mutex.conflict);
    }

    if (cls.overSmallLimitWarn) {
      banner.className = 'pv2-track-preview is-warn';
      banner.innerHTML = `
        <div style="font-size:15.5px;font-weight:800;color:var(--status-danger,#DC2626)">
          ⚠️ 預算金額（${money(budgetNum)}）已逾 15 萬元小額上限！
        </div>
        <div style="font-size:13px;color:var(--text-secondary,#44403C);margin-top:4px">
          目前選擇「15萬以下逕洽」將歸入 <strong>🔧 小額與綠優採台帳（15萬以下逕洽／共契）</strong>；依《政府採購法》§14 規定，逾 15 萬元請改選「公開取得報價」、「共同供應契約」或「逾15萬限制性」。
        </div>
      `;
    } else if (cls.isMicroTrack) {
      banner.className = 'pv2-track-preview is-micro';
      banner.innerHTML = `
        <div style="font-size:16px;font-weight:800;color:var(--brand-accent,#0D9488)">
          此案將歸入：🔧 小額與綠優採台帳（15萬以下逕洽／共契）
        </div>
        <div style="font-size:13px;color:var(--text-secondary,#44403C);margin-top:4px">
          採簡化契約序號列管，不混入公開招標戰情干擾，並自動支援後續分期核銷與 §14・綠採・優採台帳勾稽（建案後仍可隨時一鍵搬移）。
        </div>
      `;
    } else {
      banner.className = 'pv2-track-preview';
      banner.innerHTML = `
        <div style="font-size:16px;font-weight:800;color:var(--brand-primary,#7C4A21)">
          此案將歸入：🏛️ 上網招標履約（15萬以上）
        </div>
        <div style="font-size:13px;color:var(--text-secondary,#44403C);margin-top:4px">
          配賦正式 XP 標案案號（級距：${escH(cls.tier)}・${escH(pmethod)}・決標：${escH(effAward)}），建立後自動展開採購法各階段檢核清單、114-115 工程會 8 大紅線與法定死線控管。
        </div>
      `;
    }
  }

  function handoffToFullWizard() {
    const budgetVal = document.getElementById('pv2-gd-budget')?.value || '';
    const pmethod = document.getElementById('pv2-gd-method')?.value || '公開取得報價';
    const nameVal = document.getElementById('pv2-gd-name')?.value || '';
    const typeVal = document.getElementById('pv2-gd-type')?.value || '工程';
    const tplVal = document.getElementById('pv2-gd-tpl')?.value || '';
    const awardVal = document.getElementById('pv2-gd-award')?.value || '';
    const isMaint = Boolean(document.getElementById('pv2-gd-maint')?.checked);
    const periodsVal = document.getElementById('pv2-gd-periods')?.value || '4';
    const cls = resolveGuidedClassification(Number(budgetVal) || 0, pmethod);
    const effAward = awardVal || cls.awardMethod;

    if (typeof closeModal === 'function') closeModal();
    if (typeof openProjectWizard === 'function') {
      openProjectWizard(tplVal, nameVal);
      setTimeout(() => {
        const bEl = document.getElementById('wiz-budget');
        const tEl = document.getElementById('wiz-tier');
        const tyEl = document.getElementById('wiz-type');
        const awEl = document.getElementById('wiz-award');
        const mEl = document.getElementById('flg-maint');
        const mfEl = document.getElementById('maint-freq');
        if (bEl && budgetVal) bEl.value = budgetVal;
        if (tyEl) tyEl.value = typeVal;
        if (tEl) tEl.value = cls.tier;
        if (awEl && [...awEl.options].some(o => o.value === effAward)) awEl.value = effAward;
        if (mEl && isMaint) {
          mEl.checked = true;
          if (mfEl && [...mfEl.options].some(o => o.value === periodsVal)) mfEl.value = periodsVal;
          if (typeof toggleMaintOptionsUI === 'function') toggleMaintOptionsUI();
        }
        if (typeof refreshWizardProjectId === 'function') refreshWizardProjectId(true);
      }, 40);
    }
  }

  async function submitGuidedProject() {
    if (pv2State._submittingGuided) return;
    pv2State._submittingGuided = true;
    try {
      const st = getStore();
      if (!st) return;
      const name = String(document.getElementById('pv2-gd-name')?.value || '').trim();
      if (!name) {
        if (typeof toast === 'function') toast('請填寫標案／契約名稱');
        document.getElementById('pv2-gd-name')?.focus?.();
        return;
      }

      const budgetNum = Math.max(0, Number(document.getElementById('pv2-gd-budget')?.value) || 0);
      const pmethod = document.getElementById('pv2-gd-method')?.value || '公開取得報價';
      const procType = document.getElementById('pv2-gd-type')?.value || '工程';
      const tplId = document.getElementById('pv2-gd-tpl')?.value || '';
      const fy = Number(document.getElementById('pv2-gd-fy')?.value) || (new Date().getFullYear() - 1911);
      const startDate = document.getElementById('pv2-gd-start')?.value || todayIso();
      const endDate = document.getElementById('pv2-gd-end')?.value || '';
      const cls = resolveGuidedClassification(budgetNum, pmethod);
      const awardMethod = document.getElementById('pv2-gd-award')?.value || cls.awardMethod;
      const pricingMode = document.getElementById('pv2-gd-pricing')?.value || '訂底價';
      const useCommittee = ['最有利標', '評分及格最低標', '取最有利標精神'].includes(awardMethod);

      const mutex = checkAwardMethodMutex(awardMethod, pricingMode, useCommittee);
      if (mutex.conflict) {
        if (typeof toast === 'function') toast(mutex.message);
        document.getElementById('pv2-gd-award')?.focus?.();
        return;
      }

      const rawPid = String(document.getElementById('pv2-gd-pid')?.value || '').trim().toUpperCase();
      const projectId = rawPid || computeNextCasePreview(fy, procType, cls.isMicroTrack);

      const existing = st.getTable('Projects');
      if (existing.some(p => String(p.project_id || '').toUpperCase() === projectId)) {
        if (typeof toast === 'function') toast(`⚠️ 案號 ${projectId} 已存在，請調整預配案號`);
        return;
      }

      const isMaint = Boolean(document.getElementById('pv2-gd-maint')?.checked);
      const maintPeriods = isMaint
        ? Math.max(1, Math.min(36, parseInt(document.getElementById('pv2-gd-periods')?.value || '4', 10) || 4))
        : 0;
      const spatialCode = String(document.getElementById('pv2-gd-spatial')?.value || '').trim().toUpperCase();

      const flags = {
        proc_track: cls.procTrack,
        is_maintenance: isMaint,
        has_grant: Boolean(document.getElementById('pv2-gd-grant')?.checked),
        is_green: Boolean(document.getElementById('pv2-gd-green')?.checked),
        is_priority: Boolean(document.getElementById('pv2-gd-prio')?.checked),
        use_committee: useCommittee,
        pricing_mode: pricingMode,
        paid_amount: 0
      };
      if (isMaint) flags.maint_periods = maintPeriods;
      if (spatialCode) flags.spatial_code = spatialCode;

      const engCat = procType === '工程' ? '一般公共工程' : '不適用';
      let stageDefs = [];
      if (tplId) {
        const tpl = st.getTable('Templates').find(t => String(t.template_id) === String(tplId));
        const offsets = safeJson(tpl && tpl.stages_offset_json, []);
        stageDefs = offsets.map((s, idx) => ({
          stage_order: s.order || idx + 1,
          stage_name: s.name,
          plan_start: shiftToWorkday(addDaysIso(startDate, Number(s.offset_start || 0))),
          plan_end: shiftToWorkday(addDaysIso(startDate, Number(s.offset_end || 0))),
          actual_start: idx === 0 ? startDate : '',
          actual_end: '',
          sla_deadline: '',
          blocker_note: '',
          status: idx === 0 ? '進行中' : '未開始',
          checklist_json: JSON.stringify((s.checklist || []).map((c, j) => ({
            id: c.id || `chk_${idx + 1}_${j + 1}`,
            text: c.text,
            required: Boolean(c.required),
            done: false,
            doc_no: '',
            done_date: ''
          })))
        }));
      }
      if (!stageDefs.length) {
        stageDefs = buildFallbackStages({
          tier: cls.tier,
          type: procType,
          awardMethod,
          flags,
          startDate,
          endDate,
          engCat
        });
      }

      const resolvedEndDate = endDate || (isMaint && stageDefs.length ? stageDefs[stageDefs.length - 1].plan_end : '');
      const projRec = {
        project_id: projectId,
        fiscal_year: fy,
        project_name: name,
        procurement_type: procType,
        procurement_method: pmethod,
        threshold_tier: cls.tier,
        award_method: awardMethod,
        supervision_mode: procType === '工程' ? '委外監造' : '不適用',
        engineering_category: engCat,
        funding_source: flags.has_grant ? '上級補助款' : '校內預算',
        grant_deadline: '',
        spatial_code: spatialCode,
        flags_json: JSON.stringify(flags),
        budget_amount: budgetNum,
        award_amount: '',
        paid_amount: 0,
        vendor_name: '',
        vendor_contact: '',
        designer_contact: '',
        supervisor_contact: '',
        duration_type: '日曆天',
        duration_days: '',
        start_date: tplId ? '' : startDate,
        orig_end_date: resolvedEndDate,
        actual_completion_date: '',
        acceptance_date: '',
        retention_rate: isMaint ? 0 : (procType === '工程' ? 0.05 : 0),
        warranty_years: procType === '勞務' ? 0 : 1,
        warranty_end_date: '',
        status: '籌備中',
        source_template_id: tplId,
        drive_folder_url: '',
        is_deleted: false
      };

      // 產生不衝突的 task_id 序列（掃描含軟刪除之原始 Project_Tasks）
      const maxTaskSeq = getMaxTaskSeq(st);

      if (typeof closeModal === 'function') closeModal();

      pv2State.trackFilter = cls.procTrack;
      pv2State.postFilter = '';
      pv2State.activeProjectId = projectId;
      pv2State._lastExtProjectId = projectId;
      st.setSelectedProjectId(projectId);

      await st.upsert('Projects', projRec, 'project_id', { silent: true });
      const createdTaskIds = [];
      for (let i = 0; i < stageDefs.length; i++) {
        const tid = `TSK-${String(maxTaskSeq + i + 1).padStart(4, '0')}`;
        createdTaskIds.push(tid);
        const tRec = Object.assign({
          task_id: tid,
          project_id: projectId,
          planned_end: stageDefs[i].plan_end || '',
          actual_date: stageDefs[i].actual_end || '',
          note: stageDefs[i].blocker_note || '',
          is_deleted: false
        }, stageDefs[i]);
        await st.upsert('Project_Tasks', tRec, 'task_id', { silent: i < stageDefs.length - 1 });
      }

      st.pushUndo(`已建立${cls.isMicroTrack ? '小額契約' : '招標標案'}「${smart(name).cleanTitle}」`, async () => {
        for (const tid of createdTaskIds) {
          await st.softDelete('Project_Tasks', tid, 'task_id', tid);
        }
        await st.softDelete('Projects', projectId, 'project_id', name);
      });
    } finally {
      pv2State._submittingGuided = false;
    }
  }

  window.spvOpenTenderWizard = function() {
    openGuidedNewProjectModal('公開取得報價');
  };

  // --------------------------------------------------------------------------
  // 7. 階段、檢核、已付金額、母子連動喚醒、8 紅線與法定 SLA 控制器
  // --------------------------------------------------------------------------
  async function maybeWakeLinkedChildProject(st, prevTask, nextTask) {
    if (!st || !prevTask || !nextTask) return null;
    if (prevTask.status === '已完成' || nextTask.status !== '已完成') return null;
    if (!/交付核定預算書圖|核定預算書圖/.test(String(nextTask.stage_name || ''))) return null;

    const allProjects = st.getTable('Projects');
    const mother = allProjects.find(x => String(x.project_id) === String(nextTask.project_id));
    if (!mother) return null;
    const mFlg = safeJson(mother.flags_json, {});
    const childId = String(mFlg.linked_project_id || '').trim();
    if (!childId) return null;

    const child = allProjects.find(x => String(x.project_id) === childId);
    if (!child || ['已結案', '廢標撤案'].includes(child.status)) return null;

    const childTasks = getTasksForProject(child.project_id);
    const announceTask = childTasks.find(ct => /上網公告/.test(String(ct.stage_name || '')) && ct.status === '未開始');
    if (!announceTask) return null;

    const prevChildTask = cloneDeep(announceTask);
    const prevChildProj = cloneDeep(child);
    const tdy = todayIso();

    const updatedChildTask = Object.assign({}, announceTask, {
      status: '進行中',
      actual_start: announceTask.actual_start || tdy
    });
    const childFlg = Object.assign({}, safeJson(child.flags_json, {}), {
      woken_by_mother: {
        mother_id: mother.project_id,
        mother_name: mother.project_name,
        woken_at: tdy,
        stage_name: announceTask.stage_name
      }
    });
    const updatedChildProj = Object.assign({}, child, {
      flags_json: JSON.stringify(childFlg)
    });

    await st.upsert('Project_Tasks', updatedChildTask, 'task_id', { silent: true });
    await st.upsert('Projects', updatedChildProj, 'project_id', { silent: true });
    if (typeof toast === 'function') {
      toast(`🔔 母案「${smart(mother.project_name).cleanTitle}」核定書圖完成，已自動喚醒子案「${smart(child.project_name).cleanTitle}」之「${announceTask.stage_name}」階段！`);
    }
    return { prevChildTask, prevChildProj };
  }

  async function togglePccRedline(projectId, code, checked) {
    const st = getStore();
    if (!st || !code) return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const prevSnap = JSON.parse(JSON.stringify(p));
    const flg = Object.assign({}, safeJson(p.flags_json, {}));
    const curMap = Object.assign({}, (flg.pcc_redlines && typeof flg.pcc_redlines === 'object') ? flg.pcc_redlines : {});
    curMap[code] = Boolean(checked);
    flg.pcc_redlines = curMap;
    const updated = Object.assign({}, p, { flags_json: JSON.stringify(flg) });

    await st.upsert('Projects', updated, 'project_id');
    st.pushUndo(`已${checked ? '確認' : '取消'}紅線檢核 [${code}]`, async () => {
      await st.upsert('Projects', prevSnap, 'project_id');
    });
  }

  async function syncRedlinesToTaskChecklist(taskId, projectId) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!t || !p) return;

    const prevSnap = JSON.parse(JSON.stringify(t));
    const flg = safeJson(p.flags_json, {});
    const redlineState = (flg && flg.pcc_redlines && typeof flg.pcc_redlines === 'object') ? flg.pcc_redlines : {};
    const items = cloneDeep(safeJson(t.checklist_json, []));
    const tdy = todayIso();
    let added = 0;

    PCC_REDLINES_8.forEach(r => {
      const codeRe = new RegExp(`\\[${r.code}\\b`);
      const existing = items.find(it => it && codeRe.test(String(it.text || '')));
      if (!existing) {
        items.push({
          id: `pcc_${r.code.toLowerCase()}`,
          text: r.text,
          required: p.procurement_type === '工程' ? r.required : (r.scope === 'ALL_TENDER' ? r.required : false),
          done: Boolean(redlineState[r.code]),
          doc_no: '',
          done_date: redlineState[r.code] ? tdy : ''
        });
        added++;
      } else if (redlineState[r.code] && !existing.done) {
        existing.done = true;
        if (!existing.done_date) existing.done_date = tdy;
      }
    });

    const updated = Object.assign({}, t, { checklist_json: JSON.stringify(items) });
    await st.upsert('Project_Tasks', updated, 'task_id');
    if (added > 0) {
      st.pushUndo(`已補寫 ${added} 項工程會紅線檢核至階段清單`, async () => {
        await st.upsert('Project_Tasks', prevSnap, 'task_id');
      });
    } else if (typeof toast === 'function') {
      toast('本階段已包含全部 8 項工程會紅線檢核');
    }
  }

  async function applyStatutorySlaToTasks(projectId, opts = {}) {
    const st = getStore();
    if (!st) return 0;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return 0;

    const slaMap = computeStatutorySlaMap(p);
    if (!slaMap.items.length) {
      if (!opts.silent && typeof toast === 'function') toast('請先設定決標日、實際竣工日或驗收合格日再推算法定死線');
      return 0;
    }

    const tasks = getTasksForProject(projectId);
    const changedPairs = [];

    tasks.forEach(t => {
      if (!opts.overwrite && String(t.sla_deadline || '').trim()) return;
      const sn = String(t.stage_name || '');
      let matchedSla = '';

      if (/開標|決標公告|決標與訂約|決標簽核|決標/.test(sn) && !/履約|施工|驗收/.test(sn)) {
        matchedSla = slaMap.award_pub;
      } else if (/初驗/.test(sn)) {
        matchedSla = slaMap.has_prelim_acceptance ? slaMap.prelim_accept : slaMap.formal_accept;
      } else if (/結算驗收證明|核銷歸檔|保固移交/.test(sn)) {
        matchedSla = slaMap.accept_cert;
      } else if (/驗收/.test(sn)) {
        if (slaMap.accept_cert && /核銷|請款|證明/.test(sn)) matchedSla = slaMap.accept_cert;
        else matchedSla = slaMap.formal_accept || slaMap.accept_cert;
      } else if (/竣工確認|確認竣工|竣工報告|履約管理與查驗|施工.*控管/.test(sn)) {
        matchedSla = slaMap.confirm_done;
      }

      if (matchedSla && matchedSla !== String(t.sla_deadline || '').slice(0, 10)) {
        changedPairs.push({
          prev: cloneDeep(t),
          next: Object.assign({}, t, { sla_deadline: matchedSla })
        });
      }
    });

    if (!changedPairs.length) {
      if (!opts.silent && typeof toast === 'function') toast('目前無空白的對應階段死線需要補入');
      return 0;
    }

    for (let i = 0; i < changedPairs.length; i++) {
      const silentThis = Boolean(opts.silent) || i < changedPairs.length - 1;
      await st.upsert('Project_Tasks', changedPairs[i].next, 'task_id', { silent: silentThis });
    }

    if (!opts.noUndo) {
      st.pushUndo(`已套用 ${changedPairs.length} 項法定 SLA 死線`, async () => {
        for (let i = 0; i < changedPairs.length; i++) {
          await st.upsert('Project_Tasks', changedPairs[i].prev, 'task_id', { silent: i < changedPairs.length - 1 });
        }
      });
    }
    return changedPairs.length;
  }

  function openProjectMetaModal(projectId) {
    const st = getStore();
    if (!st || typeof openModal !== 'function') return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;
    const flg = safeJson(p.flags_json, {});
    const spatialCode = String(p.spatial_code || flg.spatial_code || '');
    const awardDate = String(p.award_date || flg.award_date || '');
    const hasPrelim = flg.has_prelim_acceptance !== undefined
      ? Boolean(flg.has_prelim_acceptance)
      : (p.has_prelim_acceptance !== undefined ? Boolean(p.has_prelim_acceptance) : (p.procurement_type === '工程' || p.threshold_tier === '公開(150萬以上)'));

    openModal('📍 空間鎖場代碼與法定 SLA 關鍵日期', `
      <div class="legal-hint" style="margin-bottom:10px">
        設定「空間代碼」後，工程狀態為「施工中」時場地看板將自動標記 🚧 施工鎖場禁借；填入決標日／竣工日／驗收日後，儲存即自動填入階段空白法定死線（§84、§92、§93/§94、§101）。
      </div>
      <div class="form-grid">
        <div class="field">
          <label>案件狀態</label>
          <select id="pv2-meta-status">
            ${['籌備中', '招標中', '施工中', '履約中', '驗收中', '保固追蹤中', '已結案', '廢標撤案'].map(s => `<option value="${s}" ${p.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>場地／3D 空間代碼 (spatial_code)</label>
          <input id="pv2-meta-spatial" type="text" list="pv2-spatial-datalist" value="${escH(spatialCode)}" placeholder="例：FAC-TRACK、FAC-COURT、BLD-HALL">
          <datalist id="pv2-spatial-datalist">
            ${SPATIAL_PRESETS.map(([c, lbl]) => `<option value="${escH(c)}">${escH(lbl)}</option>`).join('')}
          </datalist>
        </div>
        <div class="field">
          <label>決標日期（§84 決標+30日公告）</label>
          <input id="pv2-meta-award-date" type="date" value="${escH(awardDate)}">
        </div>
        <div class="field">
          <label>實際竣工日（§92 確認+7日／初驗+30日）</label>
          <input id="pv2-meta-comp-date" type="date" value="${escH(p.actual_completion_date || '')}">
        </div>
        <div class="field">
          <label>驗收合格日（§101 證明書+15日）</label>
          <input id="pv2-meta-acc-date" type="date" value="${escH(p.acceptance_date || '')}">
        </div>
        <div class="field">
          <label>初驗程序（決定 §93 vs §94 算法）</label>
          <select id="pv2-meta-prelim">
            <option value="1" ${hasPrelim ? 'selected' : ''}>含初驗（+30日初驗 / +20日正式驗收）</option>
            <option value="0" ${!hasPrelim ? 'selected' : ''}>無初驗（+30日直接正式驗收）</option>
          </select>
        </div>
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="window.GA_PROJECTS_V2.saveProjectMetaModal('${escH(projectId)}')">💾 儲存並自動推算死線</button>
    `);
  }

  async function saveProjectMetaModal(projectId) {
    const st = getStore();
    if (!st) return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const prevSnap = JSON.parse(JSON.stringify(p));
    const status = document.getElementById('pv2-meta-status')?.value || p.status;
    const spatialCode = (document.getElementById('pv2-meta-spatial')?.value || '').trim().toUpperCase();
    const awardDate = document.getElementById('pv2-meta-award-date')?.value || '';
    const compDate = document.getElementById('pv2-meta-comp-date')?.value || '';
    const accDate = document.getElementById('pv2-meta-acc-date')?.value || '';
    const hasPrelim = document.getElementById('pv2-meta-prelim')?.value !== '0';

    const flg = Object.assign({}, safeJson(p.flags_json, {}), { has_prelim_acceptance: hasPrelim });
    if (spatialCode) flg.spatial_code = spatialCode;
    else delete flg.spatial_code;
    if (awardDate) flg.award_date = awardDate;
    else delete flg.award_date;

    const updated = Object.assign({}, p, {
      status,
      spatial_code: spatialCode,
      award_date: awardDate,
      actual_completion_date: compDate,
      acceptance_date: accDate,
      has_prelim_acceptance: hasPrelim,
      flags_json: JSON.stringify(flg)
    });

    if (typeof closeModal === 'function') closeModal();
    await st.upsert('Projects', updated, 'project_id', { silent: true });
    const slaCnt = await applyStatutorySlaToTasks(projectId, { silent: true, noUndo: true });
    st.notifyChange();
    st.pushUndo(`已更新空間／關鍵日期${slaCnt ? `並套用 ${slaCnt} 項死線` : ''}`, async () => {
      await st.upsert('Projects', prevSnap, 'project_id');
    });
  }

  async function toggleStageComplete(taskId, triggerBtn) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    if (!t) return;

    const prevSnap = cloneDeep(t);
    const markingDone = t.status !== '已完成';
    const tdy = todayIso();

    const updated = Object.assign({}, t, {
      status: markingDone ? '已完成' : '進行中',
      actual_start: markingDone ? (t.actual_start || tdy) : t.actual_start,
      actual_end: markingDone ? tdy : '',
      actual_date: markingDone ? tdy : ''
    });

    if (markingDone && triggerBtn) {
      getFx().celebrateCheck(triggerBtn);
    }

    // 若完成當前展開階段，自動將焦點推進到下一個未完成階段
    if (markingDone) {
      const siblings = getTasksForProject(t.project_id);
      const nextUnfinished = siblings.find(s => s.task_id !== taskId && s.status !== '已完成');
      if (nextUnfinished) {
        pv2State.expandedStageByProj[t.project_id] = nextUnfinished.task_id;
      }
    }

    await st.upsert('Project_Tasks', updated, 'task_id', { silent: markingDone });
    const wakeInfo = markingDone ? await maybeWakeLinkedChildProject(st, prevSnap, updated) : null;
    if (markingDone) st.notifyChange();

    st.pushUndo(
      markingDone ? `已完成階段「${t.stage_name}」（帶入今日 ${roc(tdy)}）` : `已將「${t.stage_name}」改回進行中`,
      async () => {
        pv2State.expandedStageByProj[t.project_id] = taskId;
        if (wakeInfo && wakeInfo.prevChildTask) await st.upsert('Project_Tasks', wakeInfo.prevChildTask, 'task_id', { silent: true });
        if (wakeInfo && wakeInfo.prevChildProj) await st.upsert('Projects', wakeInfo.prevChildProj, 'project_id', { silent: true });
        await st.upsert('Project_Tasks', prevSnap, 'task_id');
      }
    );
  }

  async function saveInlineTaskField(taskId, fieldKind, rawValue) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    pv2State.inlineEditKey = '';
    if (!t) { st.notifyChange(); return; }

    const val = String(rawValue ?? '').trim();
    const prevSnap = cloneDeep(t);
    let updated = null;
    let undoMsg = '';

    if (fieldKind === 'plan_end') {
      const oldVal = getTaskPlannedEnd(t);
      if (val === oldVal) { st.notifyChange(); return; }
      updated = Object.assign({}, t, { plan_end: val, planned_end: val });
      undoMsg = `已更新「${t.stage_name}」預定迄日為 ${val ? roc(val) : '未設定'}`;
    } else if (fieldKind === 'actual_date') {
      const oldVal = getTaskActualDate(t);
      if (val === oldVal) { st.notifyChange(); return; }
      updated = Object.assign({}, t, { actual_end: val, actual_date: val });
      undoMsg = `已更新「${t.stage_name}」完成日為 ${val ? roc(val) : '未設定'}`;
    } else if (fieldKind === 'sla_deadline') {
      const oldVal = String(t.sla_deadline || '').slice(0, 10);
      if (val === oldVal) { st.notifyChange(); return; }
      updated = Object.assign({}, t, { sla_deadline: val });
      undoMsg = `已更新「${t.stage_name}」法定死線為 ${val ? roc(val) : '未設定'}`;
    } else if (fieldKind === 'note') {
      const oldVal = getTaskNote(t);
      if (val === oldVal) { st.notifyChange(); return; }
      updated = Object.assign({}, t, { blocker_note: val, note: val });
      undoMsg = val ? `已更新「${t.stage_name}」階段備註` : `已清除「${t.stage_name}」階段備註`;
    } else if (fieldKind === 'status') {
      if (val === t.status) return;
      const tdy = todayIso();
      updated = Object.assign({}, t, {
        status: val,
        actual_end: val === '已完成' ? (getTaskActualDate(t) || tdy) : t.actual_end,
        actual_date: val === '已完成' ? (getTaskActualDate(t) || tdy) : (t.actual_date || '')
      });
      undoMsg = `已將「${t.stage_name}」狀態設為 ${val}`;
    }

    if (!updated) return;
    const transitionedDone = prevSnap.status !== '已完成' && updated.status === '已完成';
    await st.upsert('Project_Tasks', updated, 'task_id', { silent: transitionedDone });
    const wakeInfo = transitionedDone ? await maybeWakeLinkedChildProject(st, prevSnap, updated) : null;
    if (transitionedDone) st.notifyChange();

    st.pushUndo(undoMsg, async () => {
      if (wakeInfo && wakeInfo.prevChildTask) await st.upsert('Project_Tasks', wakeInfo.prevChildTask, 'task_id', { silent: true });
      if (wakeInfo && wakeInfo.prevChildProj) await st.upsert('Projects', wakeInfo.prevChildProj, 'project_id', { silent: true });
      await st.upsert('Project_Tasks', prevSnap, 'task_id');
    });
  }

  async function toggleChecklistItemV2(taskId, idx, checked, chkEl) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    if (!t) return;

    const prevSnap = cloneDeep(t);
    const items = cloneDeep(safeJson(t.checklist_json, []));
    if (!items[idx]) return;

    const tdy = todayIso();
    items[idx].done = Boolean(checked);
    if (checked && !items[idx].done_date) items[idx].done_date = tdy;

    let nextStatus = t.status;
    let nextActualStart = t.actual_start || '';
    let nextActualEnd = getTaskActualDate(t);

    if (checked && nextStatus === '未開始') {
      nextStatus = '進行中';
      if (!nextActualStart) nextActualStart = tdy;
    }
    if (items.length > 0 && items.every(i => i && i.done)) {
      nextStatus = '已完成';
      if (!nextActualEnd) nextActualEnd = tdy;
    } else if (!checked && nextStatus === '已完成') {
      nextStatus = '進行中';
    }

    if (checked && chkEl) {
      getFx().celebrateCheck(chkEl);
    }

    const updated = Object.assign({}, t, {
      checklist_json: JSON.stringify(items),
      status: nextStatus,
      actual_start: nextActualStart,
      actual_end: nextActualEnd,
      actual_date: nextActualEnd
    });

    const transitionedDone = prevSnap.status !== '已完成' && updated.status === '已完成';
    await st.upsert('Project_Tasks', updated, 'task_id', { silent: transitionedDone });
    const wakeInfo = transitionedDone ? await maybeWakeLinkedChildProject(st, prevSnap, updated) : null;
    if (transitionedDone) st.notifyChange();

    const shortTxt = String(items[idx].text || '').slice(0, 18);
    st.pushUndo(`${checked ? '已勾選' : '已取消勾選'}「${shortTxt}」`, async () => {
      if (wakeInfo && wakeInfo.prevChildTask) await st.upsert('Project_Tasks', wakeInfo.prevChildTask, 'task_id', { silent: true });
      if (wakeInfo && wakeInfo.prevChildProj) await st.upsert('Projects', wakeInfo.prevChildProj, 'project_id', { silent: true });
      await st.upsert('Project_Tasks', prevSnap, 'task_id');
    });
  }

  async function updateChecklistItemMetaV2(taskId, idx, key, newVal) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    if (!t) return;

    const items = cloneDeep(safeJson(t.checklist_json, []));
    if (!items[idx]) return;
    const trimmed = String(newVal ?? '').trim();
    if (String(items[idx][key] || '') === trimmed) return;

    const prevSnap = cloneDeep(t);
    items[idx][key] = trimmed;
    const updated = Object.assign({}, t, { checklist_json: JSON.stringify(items) });

    await st.upsert('Project_Tasks', updated, 'task_id');
    st.pushUndo(`已更新檢核項${key === 'done_date' ? '日期' : '文號／備註'}`, async () => {
      await st.upsert('Project_Tasks', prevSnap, 'task_id');
    });
  }

  async function addChecklistItemInline(taskId, rawText) {
    const st = getStore();
    const text = String(rawText ?? '').trim();
    if (!st || !text) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    if (!t) return;

    const prevSnap = cloneDeep(t);
    const items = cloneDeep(safeJson(t.checklist_json, []));
    items.push({
      id: `chk_${Date.now()}`,
      text,
      required: false,
      done: false,
      doc_no: '',
      done_date: ''
    });

    const updated = Object.assign({}, t, { checklist_json: JSON.stringify(items) });
    await st.upsert('Project_Tasks', updated, 'task_id');
    st.pushUndo(`已新增檢核項「${text.slice(0, 16)}」`, async () => {
      await st.upsert('Project_Tasks', prevSnap, 'task_id');
    });
  }

  async function removeChecklistItemV2(taskId, idx) {
    const st = getStore();
    if (!st) return;
    const t = st.getTable('Project_Tasks').find(x => String(x.task_id) === String(taskId));
    if (!t) return;
    const prevSnap = cloneDeep(t);
    const items = cloneDeep(safeJson(t.checklist_json, []));
    const removed = items[idx];
    if (!removed) return;
    items.splice(idx, 1);

    const updated = Object.assign({}, t, { checklist_json: JSON.stringify(items) });
    await st.upsert('Project_Tasks', updated, 'task_id');
    st.pushUndo(`已移除檢核項「${String(removed.text || '').slice(0, 16)}」`, async () => {
      await st.upsert('Project_Tasks', prevSnap, 'task_id');
    });
  }

  async function savePaidAmount(projectId, mode, rawInputVal) {
    const st = getStore();
    if (!st) return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const inputNum = Number(rawInputVal);
    if (Number.isNaN(inputNum) || String(rawInputVal ?? '').trim() === '') {
      if (typeof toast === 'function') toast('請輸入有效的金額數字');
      return;
    }

    const prevSnap = cloneDeep(p);
    const prevPaid = getPaidAmount(p);
    const nextPaid = mode === 'ADD'
      ? Math.max(0, Math.round(prevPaid + inputNum))
      : Math.max(0, Math.round(inputNum));

    pv2State.paidEditorProjId = '';
    if (nextPaid === prevPaid) {
      st.notifyChange();
      return;
    }

    const flg = Object.assign({}, safeJson(p.flags_json, {}), { paid_amount: nextPaid });
    const updated = Object.assign({}, p, {
      paid_amount: nextPaid,
      flags_json: JSON.stringify(flg)
    });

    await st.upsert('Projects', updated, 'project_id');
    const actionDesc = mode === 'ADD'
      ? `已累加付款 ${money(inputNum)}（累計已付 ${money(nextPaid)}）`
      : `已設定總已付金額為 ${money(nextPaid)}`;

    st.pushUndo(actionDesc, async () => {
      await st.upsert('Projects', prevSnap, 'project_id');
    });
  }

  async function saveInlineProjectName(projectId, rawName, container) {
    const st = getStore();
    if (!st) return;
    const nextName = String(rawName || '').trim();
    if (!nextName) {
      if (typeof toast === 'function') toast('⚠️ 案件名稱不可為空');
      return;
    }
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;

    const prevSnap = JSON.parse(JSON.stringify(p));
    const prevName = String(p.project_name || '');
    pv2State.inlineEditKey = '';
    if (nextName === prevName) {
      if (typeof toast === 'function') toast('名稱未變更');
      return;
    }

    const updated = Object.assign({}, p, {
      project_name: nextName,
      updated_at: typeof nowStr === 'function' ? nowStr() : new Date().toISOString()
    });
    const prevFyMatch = prevName.match(/^(\d{3})\s*年度?/);
    const fyMatch = nextName.match(/^(\d{3})\s*年度?/);
    if (fyMatch) {
      updated.fiscal_year = Number(fyMatch[1]);
    } else if (prevFyMatch && Number(p.fiscal_year) === Number(prevFyMatch[1])) {
      const startY = String(p.start_date || '').match(/^(\d{4})-/);
      updated.fiscal_year = startY ? (Number(startY[1]) - 1911) : '';
    }

    // 若原本搜尋字詞會因改名而過濾掉此案件，主動清空搜尋條件避免畫面消失
    if (pv2State.searchQuery.trim()) {
      const q = pv2State.searchQuery.trim().toLowerCase();
      const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(updated) : updated.project_id;
      const hay = `${updated.project_name || ''} ${updated.project_id || ''} ${caseNo || ''} ${updated.vendor_name || ''} ${updated.procurement_type || ''}`.toLowerCase();
      if (!hay.includes(q)) {
        pv2State.searchQuery = '';
      }
    }

    pv2State.activeProjectId = projectId;
    pv2State._lastExtProjectId = projectId;
    st.setSelectedProjectId(projectId);

    await st.upsert('Projects', updated, 'project_id', { silent: true });
    st.pushUndo(`已更名為「${smart(updated.project_name).cleanTitle}」`, async () => {
      await st.upsert('Projects', prevSnap, 'project_id');
    });

    const mainEl = typeof document !== 'undefined' ? document.getElementById('main-view') : null;
    const targetContainer = (container && container.isConnected)
      ? container
      : (pv2State.lastContainer && pv2State.lastContainer.isConnected)
        ? pv2State.lastContainer
        : (container && container.isConnected !== false && !mainEl)
          ? container
          : mainEl;
    if (targetContainer) {
      renderView(targetContainer);
      if (window.GA_CORE && typeof window.GA_CORE.runRenderHooks === 'function') {
        window.GA_CORE.runRenderHooks('after', st.getCurrentTab ? st.getCurrentTab() : 'projects');
      }
    } else if (typeof renderCurrentView === 'function') {
      renderCurrentView();
    }
  }

  window.pv2OpenRenameModal = function(projectId) {
    const st = getStore();
    const p = st ? st.getTable('Projects').find(x => String(x.project_id) === String(projectId)) : null;
    if (!p) return;
    if (typeof openModal !== 'function') {
      const next = typeof prompt === 'function' ? prompt('請輸入新的案件名稱：', p.project_name || '') : '';
      if (next && next.trim()) saveInlineProjectName(projectId, next.trim(), pv2State.lastContainer);
      return;
    }
    openModal('✎ 修改採購案件名稱', `
      <div class="field full">
        <label>案件完整名稱（若開頭含 3 碼民國年如 116年度，將自動同步年度徽章）</label>
        <input id="pv2-modal-rename-input" type="text" value="${escH(p.project_name || '')}"
               style="width:100%;font-size:15px;font-weight:700;padding:8px 10px"
               onkeydown="if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();window.pv2SubmitRenameModal('${escH(projectId)}');}">
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="window.pv2SubmitRenameModal('${escH(projectId)}')">✓ 儲存新名稱</button>
    `);
    setTimeout(() => {
      const inp = document.getElementById('pv2-modal-rename-input');
      if (inp) { inp.focus(); inp.select(); }
    }, 30);
  };

  window.pv2SubmitRenameModal = async function(projectId) {
    const inp = document.getElementById('pv2-modal-rename-input');
    const val = (inp ? inp.value : '').trim();
    if (!val) {
      if (typeof toast === 'function') toast('⚠️ 案件名稱不可為空');
      return;
    }
    if (typeof closeModal === 'function') closeModal();
    await saveInlineProjectName(projectId, val, pv2State.lastContainer);
  };

  async function deleteProjectV2(projectId) {
    const st = getStore();
    if (!st) return;
    const p = st.getTable('Projects').find(x => String(x.project_id) === String(projectId));
    if (!p) return;
    if (typeof confirm === 'function' && !confirm(`確定要刪除「${p.project_name}」（${projectId}）嗎？（支援雲端軟刪除與 8 秒復原）`)) {
      return;
    }
    pv2State.activeProjectId = '';
    st.setSelectedProjectId(null);
    await st.softDelete('Projects', projectId, 'project_id', smart(p.project_name).cleanTitle);
  }

  // --------------------------------------------------------------------------
  // 8. 篩選、排序與渲染局部組裝函式
  // --------------------------------------------------------------------------
  function getFilteredAndSortedProjects() {
    const st = getStore();
    const allProjects = st ? st.getTable('Projects') : [];
    const allTasks = st ? st.getTable('Project_Tasks') : [];
    const tdy = todayIso();

    const enrichedAll = allProjects.map(p => ({
      p,
      snap: computeProjectSnapshot(p, getTasksForProject(p.project_id, allTasks), tdy),
      isMicro: isMicro(p),
      isFormal: isFormal(p),
      pendAccept: isPendingAcceptance(p),
      pendPay: isPendingPayment(p),
      inWarranty: isInWarranty(p, tdy)
    }));

    // 計算各頁籤與履約後段膠囊統計數
    const tenderCount = enrichedAll.filter(x => x.isFormal && !['已結案', '廢標撤案'].includes(x.p.status)).length;
    const microCount = enrichedAll.filter(x => x.isMicro && !['已結案', '廢標撤案'].includes(x.p.status)).length;
    const allCount = enrichedAll.length;

    // 依當前分流計算履約後段膠囊數
    const trackScoped = enrichedAll.filter(x => {
      if (pv2State.trackFilter === 'TENDER') return x.isFormal;
      if (pv2State.trackFilter === 'MICRO') return x.isMicro;
      return true;
    });
    const postCounts = {
      PENDING_ACCEPT: trackScoped.filter(x => x.pendAccept).length,
      PENDING_PAY: trackScoped.filter(x => x.pendPay).length,
      IN_WARRANTY: trackScoped.filter(x => x.inWarranty).length
    };

    // 收集可選的「目前卡關階段」清單
    const stageNamesSet = new Set();
    trackScoped.forEach(x => {
      if (x.snap.firstUnfinished && x.snap.firstUnfinished.stage_name) {
        stageNamesSet.add(x.snap.firstUnfinished.stage_name);
      }
      if (x.snap.blockedTask && x.snap.blockedTask.stage_name) {
        stageNamesSet.add(x.snap.blockedTask.stage_name);
      }
    });
    const stageOptions = [...stageNamesSet];

    const q = pv2State.searchQuery.trim().toLowerCase();

    const filtered = enrichedAll.filter(item => {
      const { p, snap } = item;

      // 1. 分流頁籤篩選
      if (pv2State.trackFilter === 'TENDER') {
        if (!item.isFormal) return false;
        if (!pv2State.postFilter && ['已結案', '廢標撤案'].includes(p.status)) return false;
      } else if (pv2State.trackFilter === 'MICRO') {
        if (!item.isMicro) return false;
        if (!pv2State.postFilter && ['已結案', '廢標撤案'].includes(p.status)) return false;
      }

      // 2. 採購性質篩選
      if (pv2State.typeFilter !== 'ALL' && p.procurement_type !== pv2State.typeFilter) {
        return false;
      }

      // 3. 履約後段膠囊篩選
      if (pv2State.postFilter === 'PENDING_ACCEPT' && !item.pendAccept) return false;
      if (pv2State.postFilter === 'PENDING_PAY' && !item.pendPay) return false;
      if (pv2State.postFilter === 'IN_WARRANTY' && !item.inWarranty) return false;

      // 4. 目前卡關階段下拉篩選
      if (pv2State.stageFilter === 'BLOCKED_ONLY') {
        if (!snap.blockedTask) return false;
      } else if (pv2State.stageFilter !== 'ALL') {
        const matchCur = snap.firstUnfinished && snap.firstUnfinished.stage_name === pv2State.stageFilter;
        const matchBlk = snap.blockedTask && snap.blockedTask.stage_name === pv2State.stageFilter;
        if (!matchCur && !matchBlk) return false;
      }

      // 5. 到期區間下拉篩選
      if (pv2State.dueFilter === 'OVERDUE') {
        if (snap.nearestDays === null || snap.nearestDays >= 0) return false;
      } else if (pv2State.dueFilter === 'DAYS7') {
        if (snap.nearestDays === null || snap.nearestDays < 0 || snap.nearestDays > 7) return false;
      } else if (pv2State.dueFilter === 'DAYS30') {
        if (snap.nearestDays === null || snap.nearestDays < 0 || snap.nearestDays > 30) return false;
      }

      // 6. 關鍵字搜尋（案名、案號、廠商）
      if (q) {
        const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : p.project_id;
        const hay = `${p.project_name || ''} ${p.project_id || ''} ${caseNo || ''} ${p.vendor_name || ''} ${p.procurement_type || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    // 7. 排序（依急迫度 / 依進度 / 依金額）
    filtered.sort((a, b) => {
      if (pv2State.sortBy === 'AMOUNT') {
        if (b.snap.amountVal !== a.snap.amountVal) return b.snap.amountVal - a.snap.amountVal;
      } else if (pv2State.sortBy === 'PROGRESS') {
        const aClosed = ['已結案', '廢標撤案'].includes(a.p.status) ? 1 : 0;
        const bClosed = ['已結案', '廢標撤案'].includes(b.p.status) ? 1 : 0;
        if (aClosed !== bClosed) return aClosed - bClosed;
        if (a.snap.pct !== b.snap.pct) return a.snap.pct - b.snap.pct;
      } else {
        // 依急迫度
        if (a.snap.urgencyRank !== b.snap.urgencyRank) return a.snap.urgencyRank - b.snap.urgencyRank;
      }
      return String(b.p.updated_at || '').localeCompare(String(a.p.updated_at || ''));
    });

    return {
      enrichedAll,
      filtered,
      tenderCount,
      microCount,
      allCount,
      postCounts,
      stageOptions
    };
  }

  function renderLeftListCardsHTML(filtered, activeId) {
    if (!filtered.length) {
      const hasAnyFilter = Boolean(
        pv2State.searchQuery.trim()
        || pv2State.postFilter
        || pv2State.typeFilter !== 'ALL'
        || pv2State.stageFilter !== 'ALL'
        || pv2State.dueFilter !== 'ALL'
      );
      const actBtns = `
        <div style="display:inline-flex;gap:8px;flex-wrap:wrap;justify-content:center">
          ${hasAnyFilter ? '<button type="button" class="pv2-btn" data-pv2-act="reset-filters">↺ 清除篩選條件</button>' : ''}
          <button type="button" class="pv2-btn pv2-btn-primary" data-pv2-act="open-guided-modal">＋ 新增採購案（分流導引）</button>
        </div>
      `;
      return getFx().emptyStateSvg(
        'projects',
        hasAnyFilter ? '沒有符合目前篩選條件的案件' : '目前尚無此分類之採購案件',
        hasAnyFilter ? '可嘗試清除關鍵字或切換分流頁籤檢視全部標案' : '點擊下方按鈕透過分流導引快速建立標案或小額契約',
        actBtns
      );
    }

    return filtered.map(({ p, snap, isMicro: microFlag, pendAccept, pendPay, inWarranty }) => {
      const sm = smart(p.project_name);
      const isSel = String(p.project_id) === String(activeId);
      const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : p.project_id;
      const flg = safeJson(p.flags_json, {});

      let dueBadge = '';
      if (snap.nearestDays !== null && snap.nearestDue) {
        if (snap.nearestDays < 0) {
          dueBadge = `<span class="pv2-badge is-danger">逾期 ${Math.abs(snap.nearestDays)} 天（${roc(snap.nearestDue)}）</span>`;
        } else if (snap.nearestDays === 0) {
          dueBadge = `<span class="pv2-badge is-danger">今日到期（${roc(snap.nearestDue)}）</span>`;
        } else if (snap.nearestDays <= 7) {
          dueBadge = `<span class="pv2-badge is-warn">剩 ${snap.nearestDays} 天（${roc(snap.nearestDue)}）</span>`;
        } else {
          dueBadge = `<span class="pv2-badge">${escH(snap.nearestLabel)} ${roc(snap.nearestDue)}</span>`;
        }
      }

      return `
        <article class="pv2-proj-card ${isSel ? 'is-selected' : ''}"
                 data-pv2-act="select-proj"
                 data-proj-id="${escH(p.project_id)}"
                 title="${escH(sm.fullTitle)}">
          <div class="pv2-card-top">
            <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
              <span class="pv2-badge ${microFlag ? 'is-micro' : 'is-tender'}">${microFlag ? '🔧 小額契約' : '🏛️ 上網招標'}</span>
              <span class="pv2-badge">${escH(caseNo)}</span>
              ${sm.yearBadge ? `<span class="pv2-badge">${escH(sm.yearBadge)}年</span>` : ''}
              <span class="pv2-badge">${escH(p.procurement_type || '-')}</span>
              ${flg.linked_project_id ? '<span class="pv2-badge is-ok" title="已設定母子關聯標案">🔗 連動</span>' : ''}
              ${snap.blockedTask ? '<span class="pv2-badge is-danger">⚠️ 卡關</span>' : ''}
            </div>
            <span class="tabular-nums" style="font-size:14px;font-weight:800;color:var(--brand-accent,#0D9488)">${snap.pct}%</span>
          </div>

          <div class="pv2-card-title">${escH(sm.cleanTitle)}</div>

          <div class="pv2-card-meta">
            <span>階段：<strong>${escH(snap.currentStageName)}</strong></span>
            <span>${p.award_amount ? `決標 ${money(p.award_amount)}` : `預算 ${money(p.budget_amount)}`}</span>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;margin-top:5px">
            <div style="display:flex;gap:4px;flex-wrap:wrap">
              ${pendAccept ? '<span class="pv2-badge is-warn">待驗收</span>' : ''}
              ${pendPay ? `<span class="pv2-badge is-warn">待請款（已付${snap.execPct}%）</span>` : ''}
              ${inWarranty ? `<span class="pv2-badge is-ok">保固至 ${roc(p.warranty_end_date)}</span>` : ''}
              ${p.vendor_name ? `<span class="pv2-badge">🏢 ${escH(p.vendor_name)}</span>` : ''}
            </div>
            ${dueBadge}
          </div>

          <div class="pv2-prog-bar" aria-hidden="true">
            <div class="pv2-prog-fill" style="width:${Math.min(100, Math.max(0, snap.pct))}%"></div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderNextStepCardHTML(p, snap) {
    const tdy = todayIso();
    if (!snap.tasks.length) {
      return `
        <div class="ga-next-step-card">
          <div>
            <div style="font-size:12.5px;font-weight:800;color:var(--brand-primary,#7C4A21)">🧭 下一步行動指引</div>
            <div style="font-size:16px;font-weight:800;color:var(--text-primary,#1C1917);margin-top:2px">此案件尚未建立履約檢核階段</div>
            <div style="font-size:13px;color:var(--text-secondary,#44403C);margin-top:2px">可一鍵自動依採購性質展開標準階段，或透過核定期程匯入。</div>
          </div>
          <button type="button" class="pv2-btn pv2-btn-primary" data-pv2-act="init-default-stages" data-proj-id="${escH(p.project_id)}">✨ 自動展開標準階段</button>
        </div>
      `;
    }

    if (snap.allStagesDone) {
      const denom = Number(p.award_amount) || Number(p.budget_amount) || 0;
      const paid = snap.paidVal;
      const postHint = !p.acceptance_date
        ? '提醒：請於「✎ 基本資料」補登驗收合格日以利保固追蹤。'
        : (denom > 0 && paid < denom)
          ? `提醒：尚有未付餘額 ${money(denom - paid)}，撥款後請點下方「已付金額」累加登錄。`
          : (p.warranty_end_date ? `保固追蹤中（保固期至民國 ${roc(p.warranty_end_date)}）。` : '全數檢核階段皆已順利完成！');
      return `
        <div class="ga-next-step-card is-done">
          <div style="min-width:0">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="pv2-badge is-ok">🎉 全階段完案</span>
              <span style="font-size:16.5px;font-weight:800;color:var(--status-ok,#047857)">本案 ${snap.tasks.length} 個採購履約階段已全數完成！</span>
            </div>
            <div style="font-size:13.5px;color:var(--text-secondary,#44403C);margin-top:4px">${escH(postHint)}</div>
          </div>
          ${p.status !== '已結案' ? `<button type="button" class="pv2-btn pv2-btn-accent" data-pv2-act="mark-project-closed" data-proj-id="${escH(p.project_id)}">✓ 標記整案已結案</button>` : '<span class="pv2-badge is-ok">✓ 已結案歸檔</span>'}
        </div>
      `;
    }

    const nextTask = snap.firstUnfinished;
    const items = safeJson(nextTask.checklist_json, []);
    const nextItem = items.find(i => i && !i.done && i.required) || items.find(i => i && !i.done);
    const dueIso = String(nextTask.sla_deadline || getTaskPlannedEnd(nextTask) || p.grant_deadline || p.orig_end_date || '').slice(0, 10);
    const isSla = Boolean(nextTask.sla_deadline);
    const dLeft = dueIso ? daysDiff(tdy, dueIso) : null;
    const isUrgent = (dLeft !== null && dLeft <= 3) || nextTask.status === '缺件卡關';
    const noteTxt = getTaskNote(nextTask);

    let dueSummary = '尚未設定預定迄日（可於下方階段列點一下直接設定）';
    if (dueIso) {
      const rel = dLeft < 0
        ? `已逾期 ${Math.abs(dLeft)} 天`
        : dLeft === 0
          ? '今日到期'
          : `剩餘 ${dLeft} 天`;
      dueSummary = `${isSla ? '🚨 法定／上級死線' : '📅 預定迄日'}：${roc(dueIso)}（${rel}）`;
    }

    return `
      <div class="ga-next-step-card ${isUrgent ? 'is-urgent' : ''}">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="pv2-badge ${isUrgent ? 'is-danger' : 'is-tender'}">下一步行動・第 ${escH(nextTask.stage_order)} 階段</span>
            <span class="tabular-nums" style="font-size:13.5px;font-weight:800;color:${isUrgent ? 'var(--status-danger,#DC2626)' : 'var(--brand-primary,#7C4A21)'}">${escH(dueSummary)}</span>
          </div>
          <div style="font-size:17px;font-weight:800;color:var(--text-primary,#1C1917);margin-top:4px;line-height:1.35">
            ${escH(nextTask.stage_name)}${nextItem ? ` — ${escH(nextItem.text)}` : ''}
          </div>
          ${noteTxt ? `<div style="font-size:13px;font-weight:700;color:var(--status-warn,#B45309);margin-top:3px">⚠️ 備註／卡關：${escH(noteTxt)}</div>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <button type="button" class="pv2-btn pv2-btn-accent" data-pv2-act="complete-stage-today" data-task-id="${escH(nextTask.task_id)}">
            ✓ 完成此階段（帶入今日）
          </button>
        </div>
      </div>
    `;
  }

  function renderFundStripHTML(p, eng) {
    const budget = Number(p.budget_amount) || 0;
    const award = Number(p.award_amount) || 0;
    const paid = getPaidAmount(p);
    const denom = award || budget || 0;
    const pct = denom > 0 ? Math.min(999, Math.round((paid / denom) * 1000) / 10) : 0;
    const unpaid = denom - paid;
    const isEditingPaid = String(pv2State.paidEditorProjId) === String(p.project_id);

    const st = getStore();
    const billings = st ? st.getTable('Project_Billings').filter(b => String(b.project_id) === String(p.project_id)) : [];
    const billingsPaidSum = billings.reduce((acc, b) => acc + (Number(b.net_payable) || Number(b.period_amount) || 0), 0);

    return `
      <div class="ga-fund-strip" role="region" aria-label="標案經費與執行率橫條">
        <div class="ga-fund-cell">
          <div class="ga-fund-lbl">① 預算金額</div>
          <div class="ga-fund-val tabular-nums">${budget ? money(budget) : '未填預算'}</div>
          <div class="pv2-fund-sub">${escH(p.funding_source || '校內預算')}${p.grant_deadline ? `・死線 ${roc(p.grant_deadline)}` : ''}</div>
        </div>

        <div class="ga-fund-cell">
          <div class="ga-fund-lbl">② 決標金額</div>
          <div class="ga-fund-val tabular-nums">${award ? money(award) : '尚未決標'}</div>
          <div class="pv2-fund-sub">
            ${eng && eng.effectiveContract > 0 && eng.approvedNet !== 0
              ? `變更後契約 ${money(eng.effectiveContract)}`
              : (award && budget > 0 ? `標餘款 ${money(Math.max(0, budget - award))}` : '決標後可於基本資料設定')}
          </div>
        </div>

        <div class="ga-fund-cell pv2-fund-paid-cell ${isEditingPaid ? 'is-editing' : ''}"
             data-pv2-act="toggle-paid-editor"
             data-proj-id="${escH(p.project_id)}"
             title="點一下原地累加本次付款或直接設定總已付金額（支援 8 秒復原）">
          <div class="ga-fund-lbl" style="display:flex;justify-content:space-between;align-items:center;gap:4px">
            <span>③ 已付金額</span>
            <span style="color:var(--brand-primary,#7C4A21);font-weight:800">✎ 點擊記帳</span>
          </div>
          <div class="ga-fund-val tabular-nums" style="color:var(--brand-primary,#7C4A21)">${money(paid)}</div>
          <div class="pv2-fund-sub">${p.acceptance_date ? `驗收日 ${roc(p.acceptance_date)}` : '點此累加或設定已付額'}</div>
        </div>

        <div class="ga-fund-cell">
          <div class="ga-fund-lbl">④ 經費執行率</div>
          <div class="ga-fund-val tabular-nums" style="color:${unpaid < 0 ? 'var(--status-danger,#DC2626)' : 'var(--brand-accent,#0D9488)'}">
            ${denom > 0 ? `${pct}%` : '0%'}
          </div>
          <div class="pv2-fund-sub tabular-nums" style="${unpaid < 0 ? 'color:var(--status-danger,#DC2626);font-weight:700' : ''}">
            ${denom > 0
              ? (unpaid >= 0 ? `未付餘額 ${money(unpaid)}` : `超付警示 ${money(Math.abs(unpaid))}`)
              : '待輸入預算／決標金額'}
          </div>
        </div>
      </div>

      ${isEditingPaid ? `
        <div class="pv2-paid-editor" id="pv2-paid-editor-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:13.5px;font-weight:800;color:var(--brand-primary,#7C4A21)">💰 登錄「已付金額」：</span>
              <div class="pv2-seg-group">
                <button type="button" class="pv2-seg-btn ${pv2State.paidEditorMode === 'ADD' ? 'is-active' : ''}"
                        data-pv2-act="set-paid-mode" data-mode="ADD">＋ 新增本次付款（自動累加）</button>
                <button type="button" class="pv2-seg-btn ${pv2State.paidEditorMode === 'SET' ? 'is-active' : ''}"
                        data-pv2-act="set-paid-mode" data-mode="SET">＝ 直接設定總已付金額</button>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${denom > 0 && paid < denom ? `<button type="button" class="pv2-btn" data-pv2-act="quick-pay-full" data-proj-id="${escH(p.project_id)}" data-amount="${denom}">帶入全額 (${money(denom)})</button>` : ''}
              ${billingsPaidSum > 0 && billingsPaidSum !== paid ? `<button type="button" class="pv2-btn" data-pv2-act="quick-pay-full" data-proj-id="${escH(p.project_id)}" data-amount="${Math.round(billingsPaidSum)}">同步分期實付 (${money(billingsPaidSum)})</button>` : ''}
              <button type="button" class="pv2-btn" data-pv2-act="close-paid-editor">取消</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="tabular-nums" style="font-size:13px;color:var(--text-secondary,#44403C)">
              ${pv2State.paidEditorMode === 'ADD'
                ? `目前累計 <strong>${money(paid)}</strong> ＋ 本次新增：`
                : `目前累計 ${money(paid)}，改設總已付為：`}
            </span>
            <input id="pv2-paid-input" type="number" min="0" step="1"
                   value="${pv2State.paidEditorMode === 'SET' ? paid : ''}"
                   placeholder="${pv2State.paidEditorMode === 'ADD' ? '輸入本次撥付金額（元）' : '輸入總已付金額（元）'}"
                   class="pv2-inline-input tabular-nums"
                   style="width:210px;font-size:14.5px;font-weight:700"
                   data-pv2-paid-Enter="${escH(p.project_id)}">
            <button type="button" class="pv2-btn pv2-btn-primary"
                    data-pv2-act="commit-paid" data-proj-id="${escH(p.project_id)}">
              ✓ 儲存已付金額
            </button>
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderStagesWorkbenchHTML(p, snap) {
    if (!snap.tasks.length) return '';

    // 決定目前展開聚焦之階段（預設第一個未完成階段）
    let activeTaskId = pv2State.expandedStageByProj[p.project_id];
    if (!activeTaskId || !snap.tasks.some(t => t.task_id === activeTaskId)) {
      const target = snap.blockedTask || snap.firstUnfinished || snap.tasks[0];
      activeTaskId = target ? target.task_id : '';
      pv2State.expandedStageByProj[p.project_id] = activeTaskId;
    }

    const flg = safeJson(p.flags_json, {});
    const redlineState = (flg && flg.pcc_redlines && typeof flg.pcc_redlines === 'object') ? flg.pcc_redlines : {};
    const slaMap = computeStatutorySlaMap(p);
    const emptySlaCount = snap.tasks.filter(t => !String(t.sla_deadline || '').trim()).length;

    const slaStripHTML = slaMap.items.length ? `
      <div style="padding:8px 12px;border-radius:9px;margin-bottom:10px;border:1px solid var(--border-strong,#D6CBB9);background:var(--bg-subtle,#FAF6F0);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px">
          <strong style="color:var(--brand-primary,#7C4A21)">⚖️ 法定 SLA 死線試算：</strong>
          ${slaMap.items.map(it => `<span class="pv2-badge is-warn" title="${escH(it.law)}">${escH(it.label)} ${escH(roc(it.dueDate))}</span>`).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          ${emptySlaCount > 0 ? `<button type="button" class="pv2-btn pv2-btn-primary" data-pv2-act="apply-sla-deadlines" data-proj-id="${escH(p.project_id)}">⚡ 套用法定死線至階段</button>` : ''}
          <button type="button" class="pv2-btn" data-pv2-act="open-meta-modal" data-proj-id="${escH(p.project_id)}">✎ 關鍵日期</button>
        </div>
      </div>
    ` : '';

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <div style="font-size:14px;font-weight:800;color:var(--text-primary,#1C1917)">
          📋 履約階段與檢核清單（已完成 ${snap.doneStages}/${snap.tasks.length} 階段・檢核 ${snap.doneChecks}/${snap.totalChecks} 項）
          <span style="font-size:12.5px;font-weight:600;color:var(--text-muted,#57534E);margin-left:6px">💡 點圓鈕 ✓ 秒勾完成，點預定迄日／備註可直接原地修改</span>
        </div>
        <button type="button" class="pv2-btn" data-pv2-act="toggle-expand-all">
          ${pv2State.expandAllStages ? '▲ 僅聚焦單一階段' : '▼ 展開全部階段'}
        </button>
      </div>

      ${slaStripHTML}

      <div class="pv2-stage-list">
        ${snap.tasks.map(t => {
          const isDone = t.status === '已完成';
          const isExpanded = pv2State.expandAllStages || String(t.task_id) === String(activeTaskId);
          const items = safeJson(t.checklist_json, []);
          const doneCnt = items.filter(i => i && i.done).length;
          const planEnd = getTaskPlannedEnd(t);
          const actualDt = getTaskActualDate(t);
          const noteTxt = getTaskNote(t);

          const editPlanKey = `plan_end:${t.task_id}`;
          const editActualKey = `actual_date:${t.task_id}`;
          const editNoteKey = `note:${t.task_id}`;

          const statusCls = isDone ? 'is-ok' : t.status === '缺件卡關' ? 'is-danger' : t.status === '進行中' ? 'is-tender' : '';
          const isPreTenderStage = /招標文件|上網公告|評選|評審/.test(String(t.stage_name || ''))
            || (/請購/.test(String(t.stage_name || '')) && p.threshold_tier !== '小額(15萬以下)');
          const redlineCheckedCount = PCC_REDLINES_8.filter(r => Boolean(redlineState[r.code])).length;

          return `
            <section class="pv2-stage-card ${isExpanded ? 'is-expanded' : ''} ${isDone ? 'is-done' : ''}" data-stage-card="${escH(t.task_id)}">
              <div class="pv2-stage-hd" data-pv2-act="focus-stage" data-proj-id="${escH(p.project_id)}" data-task-id="${escH(t.task_id)}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                  <button type="button"
                          class="pv2-stage-check-btn ${isDone ? 'is-done' : ''}"
                          data-pv2-act="toggle-stage-done"
                          data-task-id="${escH(t.task_id)}"
                          title="${isDone ? '點擊改回進行中（支援 8 秒復原）' : '點擊標記此階段已完成並帶入今日'}">
                    ✓
                  </button>
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span class="tabular-nums" style="font-size:15.5px;font-weight:800;color:var(--text-primary,#1C1917)">
                        ${escH(t.stage_order)}. ${escH(t.stage_name)}
                      </span>
                      <span class="pv2-badge ${statusCls}">${escH(t.status)}（${doneCnt}/${items.length}）</span>
                      ${t.sla_deadline ? `<span class="pv2-badge is-danger">🚨 死線 ${roc(t.sla_deadline)}</span>` : ''}
                    </div>
                  </div>
                </div>

                <!-- 原地零跳窗點選修改：預定迄日 / 完成日 / 階段備註 -->
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap" onclick="event.stopPropagation()">
                  ${pv2State.inlineEditKey === editPlanKey ? `
                    <input type="date" class="pv2-inline-input"
                           data-pv2-inline-commit="plan_end"
                           data-task-id="${escH(t.task_id)}"
                           value="${escH(planEnd)}"
                           aria-label="修改預定迄日">
                  ` : `
                    <button type="button" class="pv2-inline-pill"
                            data-pv2-act="start-inline-edit"
                            data-edit-key="${escH(editPlanKey)}"
                            title="點一下原地修改預定迄日">
                      📅 ${planEnd ? `預定迄 ${roc(planEnd)}` : '設預定迄日'}
                    </button>
                  `}

                  ${pv2State.inlineEditKey === editActualKey ? `
                    <input type="date" class="pv2-inline-input"
                           data-pv2-inline-commit="actual_date"
                           data-task-id="${escH(t.task_id)}"
                           value="${escH(actualDt)}"
                           aria-label="修改實際完成日">
                  ` : (isDone || actualDt ? `
                    <button type="button" class="pv2-inline-pill"
                            data-pv2-act="start-inline-edit"
                            data-edit-key="${escH(editActualKey)}"
                            title="點一下原地修改完成日">
                      ✓ 完成 ${actualDt ? roc(actualDt) : '補填日期'}
                    </button>
                  ` : '')}

                  ${pv2State.inlineEditKey === editNoteKey ? `
                    <input type="text" class="pv2-inline-input" style="min-width:190px"
                           data-pv2-inline-commit="note"
                           data-task-id="${escH(t.task_id)}"
                           value="${escH(noteTxt)}"
                           placeholder="輸入階段備註或卡關原因 (Enter儲存)">
                  ` : `
                    <button type="button" class="pv2-inline-pill"
                            data-pv2-act="start-inline-edit"
                            data-edit-key="${escH(editNoteKey)}"
                            title="點一下原地修改階段備註／卡關說明">
                      📝 ${noteTxt ? escH(noteTxt.length > 16 ? noteTxt.slice(0, 16) + '…' : noteTxt) : '新增備註'}
                    </button>
                  `}
                </div>
              </div>

              ${isExpanded ? `
                <div class="pv2-stage-bd">
                  <!-- 展開階段細部欄位列（全數原地編輯，零跳窗） -->
                  <div class="pv2-stage-meta-bar">
                    <label style="display:inline-flex;align-items:center;gap:4px;font-weight:700">
                      狀態
                      <select class="pv2-select" style="width:auto"
                              data-pv2-inline-select="status"
                              data-task-id="${escH(t.task_id)}">
                        ${['未開始', '進行中', '缺件卡關', '已完成'].map(s => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </label>

                    <label style="display:inline-flex;align-items:center;gap:4px;font-weight:700">
                      預定迄日
                      <input type="date" class="pv2-chk-input" style="width:138px"
                             data-pv2-inline-commit="plan_end"
                             data-task-id="${escH(t.task_id)}"
                             value="${escH(planEnd)}">
                      ${planEnd ? `<span class="tabular-nums" style="font-size:12px;color:var(--text-muted,#57534E)">(${roc(planEnd)})</span>` : ''}
                    </label>

                    <label style="display:inline-flex;align-items:center;gap:4px;font-weight:700">
                      法定／上級死線
                      <input type="date" class="pv2-chk-input" style="width:138px"
                             data-pv2-inline-commit="sla_deadline"
                             data-task-id="${escH(t.task_id)}"
                             value="${escH(String(t.sla_deadline || '').slice(0, 10))}">
                    </label>

                    <label style="display:inline-flex;align-items:center;gap:4px;font-weight:700;flex:1;min-width:190px">
                      備註／卡關
                      <input type="text" class="pv2-chk-input" style="flex:1"
                             data-pv2-inline-commit="note"
                             data-task-id="${escH(t.task_id)}"
                             value="${escH(noteTxt)}"
                             placeholder="輸入行政備忘或卡關原因，失焦或按 Enter 即自動儲存">
                    </label>
                  </div>

                  ${isPreTenderStage ? `
                    <div class="pv2-redline-banner" style="padding:10px 12px;border-radius:9px;border:1.5px solid ${redlineCheckedCount === 8 ? 'var(--status-ok,#047857)' : 'var(--status-danger,#DC2626)'};background:${redlineCheckedCount === 8 ? 'var(--status-ok-bg,#ECFDF5)' : 'var(--status-danger-bg,#FEF2F2)'}">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                          <span style="font-size:13.5px;font-weight:800;color:${redlineCheckedCount === 8 ? 'var(--status-ok,#047857)' : 'var(--status-danger,#DC2626)'}">
                            🛡️ 114–115 工程會 8 大紅線（R1–R8）招標上網前強制檢核
                          </span>
                          <span class="pv2-badge ${redlineCheckedCount === 8 ? 'is-ok' : 'is-danger'}">${redlineCheckedCount} / 8 項已確認</span>
                        </div>
                        <button type="button" class="pv2-btn" data-pv2-act="sync-redlines-to-task" data-task-id="${escH(t.task_id)}" data-proj-id="${escH(p.project_id)}">
                          ⚡ 補寫 R1–R8 至下方檢核項
                        </button>
                      </div>
                      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:6px">
                        ${PCC_REDLINES_8.map(r => {
                          const ok = Boolean(redlineState[r.code]);
                          return `
                            <label style="display:flex;align-items:flex-start;gap:6px;padding:6px 8px;border-radius:7px;border:1px solid var(--border-subtle,#E7DFD3);background:var(--bg-surface,#FFFFFF);cursor:pointer;font-size:12.5px;line-height:1.35">
                              <input type="checkbox" ${ok ? 'checked' : ''}
                                     style="width:16px;height:16px;margin-top:2px;flex-shrink:0;cursor:pointer"
                                     data-pv2-redline="${escH(p.project_id)}"
                                     data-code="${escH(r.code)}">
                              <span>
                                <strong style="color:${ok ? 'var(--status-ok,#047857)' : 'var(--status-danger,#DC2626)'}">[${escH(r.code)}・${escH(r.date)}]</strong>
                                <strong>${escH(r.title)}</strong>
                                <span style="display:block;font-size:12px;color:var(--text-muted,#57534E)">${escH(r.shortDesc)}</span>
                              </span>
                            </label>
                          `;
                        }).join('')}
                      </div>
                    </div>
                  ` : ''}

                  <!-- 檢核細項清單 -->
                  ${items.length ? items.map((it, idx) => `
                    <div class="pv2-chk-row ${it.done ? 'is-done' : ''}">
                      <input type="checkbox" ${it.done ? 'checked' : ''}
                             style="width:18px;height:18px;cursor:pointer"
                             data-pv2-chk-toggle="${escH(t.task_id)}"
                             data-chk-idx="${idx}"
                             aria-label="${escH(it.text)}">
                      <div class="pv2-chk-label">
                        ${it.required ? '<span style="color:var(--status-danger,#DC2626);font-weight:800;margin-right:3px" title="必備檢核項">*</span>' : ''}${escH(it.text)}
                      </div>
                      <input type="text" class="pv2-chk-input"
                             placeholder="公文文號／備註"
                             value="${escH(it.doc_no || '')}"
                             data-pv2-chk-meta="${escH(t.task_id)}"
                             data-chk-idx="${idx}"
                             data-meta-key="doc_no">
                      <input type="date" class="pv2-chk-input"
                             value="${escH(it.done_date || '')}"
                             title="${it.done_date ? `民國 ${roc(it.done_date)}` : '完成日期'}"
                             data-pv2-chk-meta="${escH(t.task_id)}"
                             data-chk-idx="${idx}"
                             data-meta-key="done_date">
                      <button type="button" class="pv2-btn" style="padding:3px 6px;border:none;background:transparent;color:var(--text-muted,#57534E)"
                              title="移除此檢核項（支援 8 秒復原）"
                              data-pv2-act="remove-chk"
                              data-task-id="${escH(t.task_id)}"
                              data-chk-idx="${idx}">✕</button>
                    </div>
                  `).join('') : '<div style="font-size:13px;color:var(--text-muted,#57534E);padding:4px 2px">此階段尚無細項，可由下方直接輸入新增。</div>'}

                  <!-- 零跳窗快速新增檢核項 -->
                  <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
                    <input type="text" class="pv2-chk-input" style="flex:1;background:var(--bg-surface,#FFFFFF)"
                           placeholder="＋ 輸入新檢核細項內容，按 Enter 立即加入（免跳窗）..."
                           data-pv2-add-chk-input="${escH(t.task_id)}">
                    <button type="button" class="pv2-btn"
                            data-pv2-act="add-chk-btn"
                            data-task-id="${escH(t.task_id)}">＋ 新增細項</button>
                  </div>
                </div>
              ` : ''}
            </section>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderSubtabContentHTML(p, snap, activeSubtab, isEng, isMaintOrService, eng) {
    if (activeSubtab === 'checklist') {
      const matGateBanner = (isEng && eng && eng.mats && eng.mats.length > 0 && eng.inspectedMats < eng.mats.length)
        ? `<div style="padding:9px 12px;border-radius:8px;margin-bottom:10px;font-size:13.5px;border:1px solid var(--status-warn,#B45309);background:color-mix(in srgb, var(--status-warn,#B45309) 12%, var(--bg-surface,#FFFFFF));color:var(--text-primary,#1C1917)">
            🧱 <strong>材料品管提醒：</strong>本工程共 ${eng.mats.length} 項送審材料，尚有 <strong>${eng.mats.length - eng.inspectedMats} 項</strong>未完成進場檢驗合格，估驗計價與驗收前請至「🧱 材料送審」確認。
          </div>`
        : '';
      return renderNextStepCardHTML(p, snap) + renderFundStripHTML(p, eng) + matGateBanner + renderStagesWorkbenchHTML(p, snap);
    }

    if (activeSubtab === 'materials' && typeof renderMaterialsTabHTML === 'function') {
      return renderMaterialsTabHTML(p, eng);
    }
    if (activeSubtab === 'responsibilities' && typeof renderResponsibilitiesTabHTML === 'function') {
      return renderResponsibilitiesTabHTML(p, eng);
    }
    if (activeSubtab === 'changes' && typeof renderChangeOrdersTabHTML === 'function') {
      return renderChangeOrdersTabHTML(p, eng);
    }
    if (activeSubtab === 'billings') {
      if (isEng && typeof renderBillingsTabHTML === 'function') {
        return renderFundStripHTML(p, eng) + renderBillingsTabHTML(p, eng);
      }
      const st = getStore();
      const billings = st ? st.getTable('Project_Billings').filter(b => String(b.project_id) === String(p.project_id)) : [];
      if (typeof renderMaintenanceBillingsHTML === 'function') {
        const extraMaintBtns = (typeof autoGenerateMaintBillings === 'function' || typeof openImportMaintSpecModal === 'function')
          ? `<div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;flex-wrap:wrap">
              ${typeof openImportMaintSpecModal === 'function' ? `<button type="button" class="pv2-btn" onclick="openImportMaintSpecModal('${escH(p.project_id)}')">📥 比對匯入分期明細</button>` : ''}
              ${typeof autoGenerateMaintBillings === 'function' ? `<button type="button" class="pv2-btn" onclick="autoGenerateMaintBillings('${escH(p.project_id)}')">⚡ 一鍵依期數產生請款排程</button>` : ''}
            </div>`
          : '';
        return renderFundStripHTML(p, eng) + extraMaintBtns + renderMaintenanceBillingsHTML(p, billings);
      }
    }
    if (activeSubtab === 'gantt' && typeof renderProjectGanttPreviewHTML === 'function') {
      return renderProjectGanttPreviewHTML(p, snap.tasks);
    }
    return renderNextStepCardHTML(p, snap) + renderFundStripHTML(p, eng) + renderStagesWorkbenchHTML(p, snap);
  }

  function renderRightPaneHTML(curEntry, allProjects) {
    if (!curEntry) {
      return `
        <span id="tp-banner" hidden></span>
        <div class="ga-md-scroll" style="display:flex;align-items:center;justify-content:center">
          ${getFx().emptyStateSvg(
            'projects',
            '請從左側選擇標案，或點擊「＋ 新增採購案」',
            '選取案件後，即可在此同屏執行下一步行動、原地勾選檢核與登錄已付金額',
            '<button type="button" class="pv2-btn pv2-btn-primary" data-pv2-act="open-guided-modal">＋ 新增採購案（分流導引）</button>'
          )}
        </div>
      `;
    }

    const { p, snap, isMicro: microFlag } = curEntry;
    const sm = smart(p.project_name);
    const flg = safeJson(p.flags_json, {});
    const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : p.project_id;
    const isEng = p.procurement_type === '工程' || p.engineering_category === '一般公共工程' || p.engineering_category === '公有建築物';
    const st = getStore();
    const billings = st ? st.getTable('Project_Billings').filter(b => String(b.project_id) === String(p.project_id)) : [];
    const isMaintOrService = !isEng && (Boolean(flg.is_maintenance) || p.procurement_type === '勞務' || billings.length > 0);
    const showMaintTools = Boolean(flg.is_maintenance) || p.procurement_type === '勞務';
    const eng = (isEng && typeof calcEngineeringSummary === 'function') ? calcEngineeringSummary(p.project_id) : null;
    const activeSubtab = getActiveSubtab(p.project_id, isEng, isMaintOrService);

    const linkedP = flg.linked_project_id
      ? allProjects.find(x => String(x.project_id) === String(flg.linked_project_id))
      : null;

    // 檢查雲端核定期程預設（同時放置 #tp-banner 避免舊版外部腳本於 .ga-md-shell 外重複插入橫幅造成外層捲軸）
    let presetBtnHTML = '';
    if (window.GA_CORE && typeof window.GA_CORE.getCloudPresets === 'function') {
      const uiPrefs = typeof window.GA_CORE.getUiPrefs === 'function' ? window.GA_CORE.getUiPrefs() : { dismissedPresets: [] };
      const cloudPresets = window.GA_CORE.getCloudPresets('PROJECT_TIMELINE') || [];
      const matched = cloudPresets.find(pr => typeof pr.match === 'function' && pr.match(p));
      if (matched && Array.isArray(matched.stages)) {
        const dismissKey = `PRJ:${matched.key}:${p.project_id}`;
        const existingNames = new Set(snap.tasks.map(t => String(t.stage_name || '').replace(/\s+/g, '')));
        const missingCnt = matched.stages.filter(s => !existingNames.has(String(s.name || '').replace(/\s+/g, ''))).length;
        if (missingCnt > 0 && !(uiPrefs.dismissedPresets || []).includes(dismissKey)) {
          presetBtnHTML = `
            <span style="display:inline-flex;align-items:center;gap:2px">
              <button type="button" class="pv2-btn pv2-btn-primary" onclick="if(window.openTimelinePresetModal)openTimelinePresetModal('${escH(p.project_id)}','${escH(matched.key)}')">📅 匯入核定期程 (${missingCnt})</button>
              <button type="button" class="pv2-btn" style="padding:5px 7px" title="隱藏此期程提示" onclick="window.spvDismissPreset('${escH(dismissKey)}','核定期程提示')">✕</button>
            </span>
          `;
        }
      }
    }

    // 收集其他模組透過 projectToolbarActions 註冊的條件式按鈕
    const reg = getRegistry();
    const extraToolbarBtns = [];
    if (reg) {
      reg.getModules().forEach(m => {
        if (!Array.isArray(m.projectToolbarActions)) return;
        m.projectToolbarActions.forEach((act, idx) => {
          try {
            if (!act.when || act.when(p)) {
              extraToolbarBtns.push({ modId: m.id, idx, id: act.id || '', label: act.label });
            }
          } catch { /* noop */ }
        });
      });
    }

    const spatialCode = String(p.spatial_code || flg.spatial_code || '').trim();
    const spatialFocusMap = {
      'FAC-TRACK': '跑道',
      'FAC-COURT': '風雨球場',
      'BLD-KITCHEN': '廚房',
      'BLD-RESTROOM': '廁所',
      'BLD-HALL': '穿堂'
    };

    // 3D 施工模擬連結參數推導（純字串運算，不讀取任何禁區檔案）
    const focusZone = spatialFocusMap[spatialCode]
      || (/跑道|運動場/.test(p.project_name) ? '跑道'
      : /廁所/.test(p.project_name) ? '廁所'
      : /廚房/.test(p.project_name) ? '廚房'
      : /風雨球場|球場/.test(p.project_name) ? '風雨球場'
      : '');
    const sim3dUrl = `./campus-3d.html?sim=construction&project=${encodeURIComponent(p.project_id)}&focus=${encodeURIComponent(focusZone)}${spatialCode ? `&spatial_code=${encodeURIComponent(spatialCode)}` : ''}`;

    return `
      <span id="tp-banner" hidden></span>
      <header class="pv2-right-hd">
        <div class="pv2-hd-main">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0">
            <span class="pv2-badge ${microFlag ? 'is-micro' : 'is-tender'}">${microFlag ? '🔧 小額契約' : '🏛️ 上網招標'}</span>
            <span class="pv2-badge">${escH(caseNo)}</span>
            <span class="pv2-badge">${escH(p.procurement_type || '-')}・${escH(p.status || '籌備中')}</span>
            ${spatialCode ? `<span class="pv2-badge is-warn" title="施工中將自動連動場地鎖場禁借">📍 ${escH(spatialCode)}</span>` : ''}
            <button type="button" class="pv2-btn pv2-btn-track"
                    data-pv2-act="toggle-track"
                    data-proj-id="${escH(p.project_id)}"
                    title="一鍵切換此案屬於「上網招標履約」或「小額分期契約」（支援 8 秒復原）">
              ${microFlag ? '⇄ 移至上網招標' : '⇄ 移至小額契約'}
            </button>
            ${linkedP
              ? `<button type="button" class="pv2-btn" style="border-color:var(--status-ok,#047857);color:var(--status-ok,#047857)"
                         data-pv2-act="jump-linked" data-proj-id="${escH(linkedP.project_id)}"
                         title="互跳至母子關聯標案：${escH(linkedP.project_name)}">
                   🔗 關聯案：${escH(smart(linkedP.project_name).cleanTitle)} →
                 </button>`
              : `<button type="button" class="pv2-btn" onclick="openLinkProjectModal('${escH(p.project_id)}')">🔗 母子關聯</button>`}
          </div>

          <div class="pv2-toolbar">
            ${presetBtnHTML}
            ${typeof window.openDocCopilotModal === 'function' ? `<button type="button" class="pv2-btn" data-pv2-act="open-doc-copilot" data-proj-id="${escH(p.project_id)}">📝 公文草稿</button>` : ''}
            ${typeof openEditProjectModal === 'function' ? `<button type="button" class="pv2-btn" onclick="openEditProjectModal('${escH(p.project_id)}')">✎ 基本資料</button>` : ''}
            <button type="button" class="pv2-btn" data-pv2-act="open-meta-modal" data-proj-id="${escH(p.project_id)}" title="設定空間代碼、決標日／竣工日／驗收日並推算法定死線">📍 空間／死線</button>
            ${typeof openSaveAsTemplateModal === 'function' ? `<button type="button" class="pv2-btn" onclick="openSaveAsTemplateModal('${escH(p.project_id)}')">🗂️ 存模板</button>` : ''}
            ${isEng ? `<button type="button" class="pv2-btn" data-pv2-act="open-3d-portal" data-url="${escH(sim3dUrl)}" data-title="${escH(p.project_name)}" title="開啟 3D 校舍施工圍籬與人車動線模擬">🏫 3D施工模擬 ↗</button>` : ''}
            ${extraToolbarBtns.map(eb => `<button type="button" ${eb.id === 'change-case-no' ? 'id="btn-change-caseno"' : ''} class="pv2-btn" data-pv2-act="ext-toolbar" data-mod-id="${escH(eb.modId)}" data-act-idx="${eb.idx}" data-proj-id="${escH(p.project_id)}">${escH(eb.label)}</button>`).join('')}
            ${typeof printSingleProjectPDF === 'function' ? `<button type="button" class="pv2-btn" onclick="printSingleProjectPDF('${escH(p.project_id)}')">🖨️ 甘特PDF</button>` : ''}
            <button type="button" class="pv2-btn pv2-btn-danger-ghost" data-pv2-act="delete-proj" data-proj-id="${escH(p.project_id)}" title="刪除此案件（支援 8 秒復原）">🗑️ 刪除</button>
          </div>
        </div>

        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;flex-direction:column;gap:2px;min-width:0">
            <div style="display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap">
              ${sm.yearBadge ? `<span class="pv2-badge">${escH(sm.yearBadge)}年</span>` : ''}
              <h2 class="pv2-proj-title" title="${escH(p.project_name)}（點擊可直接改名）" style="cursor:pointer" onclick="window.pv2OpenRenameModal('${escH(p.project_id)}')">${escH(sm.cleanTitle)}</h2>
              <button type="button" class="pv2-inline-pill" onclick="window.pv2OpenRenameModal('${escH(p.project_id)}')" title="直接修改此案件名稱">✎ 改名</button>
            </div>
            ${sm.fullTitle && sm.fullTitle !== sm.cleanTitle ? `<div class="pv2-proj-fulltitle" style="font-size:12px;color:var(--text-muted,#57534E);line-height:1.3">完整案名：${escH(p.project_name)}</div>` : ''}
          </div>
          <div class="tabular-nums" style="font-size:13px;color:var(--text-secondary,#44403C);display:flex;gap:10px;flex-wrap:wrap">
            <span>廠商：<strong>${escH(p.vendor_name || '尚未決標')}</strong>${p.vendor_contact ? `（${escH(p.vendor_contact)}）` : ''}</span>
            ${p.start_date || p.orig_end_date ? `<span>履約：${p.start_date ? roc(p.start_date) : '?'} ～ ${p.orig_end_date ? roc(p.orig_end_date) : '?'}</span>` : ''}
            ${p.warranty_end_date ? `<span style="color:var(--status-ok,#047857);font-weight:700">🛡️ 保固至 ${roc(p.warranty_end_date)}</span>` : ''}
            ${p.drive_folder_url ? `<a href="${escH(p.drive_folder_url)}" target="_blank" rel="noopener" style="color:var(--brand-primary,#7C4A21);font-weight:700">📁 雲端資料夾 ↗</a>` : ''}
          </div>
        </div>
      </header>

      <nav class="pv2-subbar" aria-label="標案子頁籤切換">
        <div class="pv2-subtabs">
          <button type="button" class="pv2-subtab ${activeSubtab === 'checklist' ? 'is-active' : ''}"
                  data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="checklist">
            ✅ 階段與檢核 (${snap.tasks.length})
          </button>
          ${isEng && eng ? `
            <button type="button" class="pv2-subtab ${activeSubtab === 'materials' ? 'is-active' : ''}"
                    data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="materials">
              🧱 材料送審 (${eng.approvedMats}/${eng.mats.length})
            </button>
            <button type="button" class="pv2-subtab ${activeSubtab === 'responsibilities' ? 'is-active' : ''}"
                    data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="responsibilities">
              👥 附表二權責 (${eng.doneRespsCount}/${eng.activeRespsCount})
            </button>
            <button type="button" class="pv2-subtab ${activeSubtab === 'changes' ? 'is-active' : ''}"
                    data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="changes">
              📐 變更設計 (${eng.changes.length})
            </button>
            <button type="button" class="pv2-subtab ${activeSubtab === 'billings' ? 'is-active' : ''}"
                    data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="billings">
              💰 估驗計價 (${eng.billings.length})
            </button>
          ` : ''}
          ${isMaintOrService ? `
            <button type="button" class="pv2-subtab ${activeSubtab === 'billings' ? 'is-active' : ''}"
                    data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="billings">
              💰 分期付款核銷 (${billings.length})
            </button>
          ` : ''}
          <button type="button" class="pv2-subtab ${activeSubtab === 'gantt' ? 'is-active' : ''}"
                  data-pv2-act="switch-subtab" data-proj-id="${escH(p.project_id)}" data-subtab="gantt">
            📊 單案甘特圖
          </button>
        </div>
        <span class="tabular-nums" style="font-size:13px;font-weight:800;color:var(--brand-accent,#0D9488)">
          總進度 ${snap.pct}%（${snap.doneChecks}/${snap.totalChecks}）
        </span>
      </nav>

      <div class="ga-md-scroll" id="pv2-right-scroll">
        ${renderSubtabContentHTML(p, snap, activeSubtab, isEng, isMaintOrService, eng)}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 9. 主視圖渲染 renderView(container) 與局部無閃爍更新（保護 IME 輸入焦點）
  // --------------------------------------------------------------------------
  function syncExternalSelection(enrichedAll) {
    const st = getStore();
    const extId = st ? st.getSelectedProjectId() : '';
    if (extId && extId !== pv2State._lastExtProjectId) {
      const target = enrichedAll.find(x => String(x.p.project_id) === String(extId));
      if (target) {
        pv2State.activeProjectId = extId;
        pv2State._lastExtProjectId = extId;
        // 確保從戰情首頁點 openProjectDetail(id) 進入時，不會被預設篩選條件擋住而看不見該案
        if (['已結案', '廢標撤案'].includes(target.p.status)) {
          pv2State.trackFilter = 'ALL';
        } else if (target.isMicro && pv2State.trackFilter === 'TENDER') {
          pv2State.trackFilter = 'MICRO';
        } else if (target.isFormal && pv2State.trackFilter === 'MICRO') {
          pv2State.trackFilter = 'TENDER';
        }
        pv2State.postFilter = '';
        pv2State.typeFilter = 'ALL';
        pv2State.stageFilter = 'ALL';
        pv2State.dueFilter = 'ALL';
      }
    }
  }

  function resolveActiveEntry(enrichedAll, filtered) {
    const st = getStore();
    let cur = filtered.find(x => String(x.p.project_id) === String(pv2State.activeProjectId));
    if (!cur && filtered.length > 0) {
      cur = filtered[0];
      pv2State.activeProjectId = cur.p.project_id;
    }
    if (!cur && pv2State.activeProjectId) {
      // 若篩選結果為空則右欄同步顯示空態或保留查找
      cur = null;
    }
    const nextSelId = cur ? cur.p.project_id : null;
    pv2State._lastExtProjectId = nextSelId || '';
    if (st) st.setSelectedProjectId(nextSelId);
    return cur;
  }

  function syncLeftSelectedCardScroll(container) {
    if (!container) return;
    const listBox = container.querySelector('#pv2-left-list');
    const selCard = listBox ? listBox.querySelector('.pv2-proj-card.is-selected') : null;
    if (!listBox || !selCard || listBox.clientHeight <= 0) return;
    let relTop = 0;
    let cur = selCard;
    while (cur && cur !== listBox) {
      relTop += cur.offsetTop || 0;
      cur = cur.offsetParent;
    }
    if (cur !== listBox) {
      relTop = selCard.offsetTop - listBox.offsetTop;
    }
    const relBottom = relTop + selCard.offsetHeight;
    const pad = 20;
    if (relTop < listBox.scrollTop + pad) {
      listBox.scrollTop = Math.max(0, relTop - pad);
    } else if (relBottom > listBox.scrollTop + listBox.clientHeight - pad) {
      listBox.scrollTop = relBottom - listBox.clientHeight + pad;
    }
  }

  function refreshResultsKeepingSearchInput(container) {
    if (!container) return;
    const dataBundle = getFilteredAndSortedProjects();
    const curEntry = resolveActiveEntry(dataBundle.enrichedAll, dataBundle.filtered);

    const listBox = container.querySelector('#pv2-left-list');
    const ftCount = container.querySelector('#pv2-left-count');
    const rightPane = container.querySelector('#pv2-right-pane');
    const clearBtn = container.querySelector('#pv2-search-clear-btn');

    if (clearBtn) clearBtn.style.display = pv2State.searchQuery ? 'block' : 'none';
    if (listBox) listBox.innerHTML = renderLeftListCardsHTML(dataBundle.filtered, curEntry ? curEntry.p.project_id : '');
    if (ftCount) ftCount.textContent = `顯示 ${dataBundle.filtered.length} 案 ／ 全校共 ${dataBundle.allCount} 案`;
    if (rightPane) rightPane.innerHTML = renderRightPaneHTML(curEntry, dataBundle.enrichedAll.map(x => x.p));
    syncLeftSelectedCardScroll(container, false);
  }

  function renderView(container) {
    if (!container) return;
    ensureStyles();
    pv2State.lastContainer = container;

    // 重繪前保留左欄捲動位置（以及同標案時的右欄捲動位置），杜絕點擊左欄卡片後跳回第一筆
    const prevLeftEl = container.querySelector('#pv2-left-list');
    const prevRightEl = container.querySelector('#pv2-right-scroll');
    const prevLeftTop = prevLeftEl ? prevLeftEl.scrollTop : null;
    const prevRightTop = prevRightEl ? prevRightEl.scrollTop : null;
    const prevRenderedProjId = pv2State._lastRenderedProjId || '';

    // 先同步外部（如戰情首頁 openProjectDetail(id)）指定之標案 ID
    const preBundle = getFilteredAndSortedProjects();
    syncExternalSelection(preBundle.enrichedAll);

    const bundle = getFilteredAndSortedProjects();
    const curEntry = resolveActiveEntry(bundle.enrichedAll, bundle.filtered);
    const activeId = curEntry ? curEntry.p.project_id : '';
    pv2State._lastRenderedProjId = activeId;

    container.innerHTML = `
      <div class="ga-md-shell pv2-shell" id="pv2-workbench-root">
        <!-- 左欄：搜尋、分流頁籤、履約後段膠囊、多維篩選與案件清單 -->
        <aside class="ga-md-pane" aria-label="採購案件搜尋與篩選清單">
          <div class="pv2-left-hd">
            <!-- 1. 關鍵字搜尋（IME isComposing 安全保護）＋ 分流導引開案鈕 -->
            <div class="pv2-search-row">
              <div class="pv2-search-wrap">
                <input id="pv2-search-input"
                       type="text"
                       class="pv2-search-input"
                       placeholder="🔍 搜尋案名、案號、廠商..."
                       value="${escH(pv2State.searchQuery)}"
                       aria-label="關鍵字搜尋案名、案號或廠商">
                <button type="button"
                        id="pv2-search-clear-btn"
                        class="pv2-search-clear"
                        style="display:${pv2State.searchQuery ? 'block' : 'none'}"
                        data-pv2-act="clear-search"
                        title="清除搜尋字詞">✕</button>
              </div>
              <button type="button" class="pv2-btn pv2-btn-primary" data-pv2-act="open-guided-modal" title="開啟分流導引建立新標案或小額契約">
                ＋ 新增採購案
              </button>
            </div>

            <!-- 2. 招標 vs 小額分流頁籤 ＋ 採購性質 -->
            <div class="pv2-track-row">
              <div class="pv2-seg-group" role="tablist" aria-label="採購分流頁籤">
                <button type="button" role="tab" aria-selected="${pv2State.trackFilter === 'TENDER'}"
                        class="pv2-seg-btn ${pv2State.trackFilter === 'TENDER' ? 'is-active' : ''}"
                        data-pv2-act="set-track" data-track="TENDER">🏛️ 上網招標 (${bundle.tenderCount})</button>
                <button type="button" role="tab" aria-selected="${pv2State.trackFilter === 'MICRO'}"
                        class="pv2-seg-btn ${pv2State.trackFilter === 'MICRO' ? 'is-active' : ''}"
                        data-pv2-act="set-track" data-track="MICRO">🔧 小額契約 (${bundle.microCount})</button>
                <button type="button" role="tab" aria-selected="${pv2State.trackFilter === 'ALL'}"
                        class="pv2-seg-btn ${pv2State.trackFilter === 'ALL' ? 'is-active' : ''}"
                        data-pv2-act="set-track" data-track="ALL">全部 (${bundle.allCount})</button>
              </div>

              <select class="pv2-select" style="width:auto;min-width:86px"
                      aria-label="採購性質篩選"
                      data-pv2-filter="typeFilter">
                <option value="ALL" ${pv2State.typeFilter === 'ALL' ? 'selected' : ''}>全部性質</option>
                <option value="工程" ${pv2State.typeFilter === '工程' ? 'selected' : ''}>🏗️ 工程</option>
                <option value="勞務" ${pv2State.typeFilter === '勞務' ? 'selected' : ''}>🤝 勞務</option>
                <option value="財物" ${pv2State.typeFilter === '財物' ? 'selected' : ''}>📦 財物</option>
              </select>
            </div>

            <!-- 3. 履約後段快速篩選膠囊 -->
            <div class="pv2-post-row" role="group" aria-label="履約後段快速篩選">
              <span class="pv2-post-lbl">履約後段：</span>
              <button type="button" class="pv2-capsule ${pv2State.postFilter === 'PENDING_ACCEPT' ? 'is-active' : ''}"
                      data-pv2-act="toggle-post" data-post="PENDING_ACCEPT"
                      title="已決標／履約中但尚未填寫驗收合格日">
                待驗收 (${bundle.postCounts.PENDING_ACCEPT})
              </button>
              <button type="button" class="pv2-capsule ${pv2State.postFilter === 'PENDING_PAY' ? 'is-active' : ''}"
                      data-pv2-act="toggle-post" data-post="PENDING_PAY"
                      title="已驗收或執行中，且已付金額小於決標／預算金額">
                待請款 (${bundle.postCounts.PENDING_PAY})
              </button>
              <button type="button" class="pv2-capsule ${pv2State.postFilter === 'IN_WARRANTY' ? 'is-active' : ''}"
                      data-pv2-act="toggle-post" data-post="IN_WARRANTY"
                      title="已設定保固到期日且保固尚未屆滿">
                保固中 (${bundle.postCounts.IN_WARRANTY})
              </button>
            </div>

            <!-- 4. 目前卡關階段下拉 × 到期區間 × 排序 -->
            <div class="pv2-selects-row">
              <select class="pv2-select" aria-label="目前卡關階段篩選" data-pv2-filter="stageFilter">
                <option value="ALL" ${pv2State.stageFilter === 'ALL' ? 'selected' : ''}>階段：全部</option>
                <option value="BLOCKED_ONLY" ${pv2State.stageFilter === 'BLOCKED_ONLY' ? 'selected' : ''}>⚠️ 僅缺件卡關</option>
                ${bundle.stageOptions.map(sn => `<option value="${escH(sn)}" ${pv2State.stageFilter === sn ? 'selected' : ''}>${escH(sn)}</option>`).join('')}
              </select>

              <select class="pv2-select" aria-label="到期區間篩選" data-pv2-filter="dueFilter">
                <option value="ALL" ${pv2State.dueFilter === 'ALL' ? 'selected' : ''}>到期：全部</option>
                <option value="DAYS7" ${pv2State.dueFilter === 'DAYS7' ? 'selected' : ''}>🟠 7日內</option>
                <option value="DAYS30" ${pv2State.dueFilter === 'DAYS30' ? 'selected' : ''}>🟡 30日內</option>
                <option value="OVERDUE" ${pv2State.dueFilter === 'OVERDUE' ? 'selected' : ''}>🔴 已逾期</option>
              </select>

              <select class="pv2-select" aria-label="案件排序方式" data-pv2-filter="sortBy">
                <option value="URGENCY" ${pv2State.sortBy === 'URGENCY' ? 'selected' : ''}>排序：依急迫度</option>
                <option value="PROGRESS" ${pv2State.sortBy === 'PROGRESS' ? 'selected' : ''}>排序：依進度</option>
                <option value="AMOUNT" ${pv2State.sortBy === 'AMOUNT' ? 'selected' : ''}>排序：依金額</option>
              </select>
            </div>
          </div>

          <div class="ga-md-scroll pv2-proj-list" id="pv2-left-list">
            ${renderLeftListCardsHTML(bundle.filtered, activeId)}
          </div>

          <footer class="ga-md-ft">
            <span id="pv2-left-count" class="tabular-nums">顯示 ${bundle.filtered.length} 案 ／ 全校共 ${bundle.allCount} 案</span>
            <div style="display:flex;gap:6px">
              ${typeof switchTab === 'function' ? `
                <button type="button" class="pv2-btn" style="padding:3px 8px;font-size:12px" onclick="switchTab('statutory-proc')">🧾 小額綠優台帳</button>
                <button type="button" class="pv2-btn" style="padding:3px 8px;font-size:12px" onclick="switchTab('annual-gantt')">📅 全校甘特圖</button>
              ` : ''}
            </div>
          </footer>
        </aside>

        <!-- 右欄：選中標案之「下一步行動卡 × 經費四格橫條 × 原地階段檢核工作台」 -->
        <section class="ga-md-pane" id="pv2-right-pane" aria-label="標案履約與檢核詳情工作台">
          ${renderRightPaneHTML(curEntry, bundle.enrichedAll.map(x => x.p))}
        </section>
      </div>
    `;

    bindContainerEvents(container);

    // 還原左欄捲動位置（若同標案內操作亦還原右欄捲動），並確保目前選中標案卡片自動對齊顯示於左欄可視區內
    const nextLeftEl = container.querySelector('#pv2-left-list');
    const nextRightEl = container.querySelector('#pv2-right-scroll');
    if (nextLeftEl && prevLeftTop !== null) {
      nextLeftEl.scrollTop = prevLeftTop;
    }
    if (nextRightEl && prevRightTop !== null && activeId && activeId === prevRenderedProjId) {
      nextRightEl.scrollTop = prevRightTop;
    }
    syncLeftSelectedCardScroll(container, prevLeftTop !== null);

    // 若剛點開原地編輯欄位，自動聚焦輸入框
    if (pv2State.inlineEditKey) {
      const inlineEl = container.querySelector('[data-pv2-inline-commit]');
      if (inlineEl && container.querySelector('.pv2-stage-hd [data-pv2-inline-commit]')) {
        const hdInput = container.querySelector('.pv2-stage-hd [data-pv2-inline-commit]');
        hdInput.focus();
        if (typeof hdInput.select === 'function' && hdInput.type === 'text') hdInput.select();
      }
    } else if (pv2State.paidEditorProjId) {
      const paidInp = container.querySelector('#pv2-paid-input');
      if (paidInp) paidInp.focus();
    }

    getFx().animateKpiNumbers(container);
  }

  // --------------------------------------------------------------------------
  // 10. 事件委派中心（統一處理點擊、IME 安全輸入與失焦自動儲存）
  // --------------------------------------------------------------------------
  function bindContainerEvents(container) {
    if (!container || container.__pv2Bound) return;
    container.__pv2Bound = true;

    // A. 搜尋框 IME 安全監聽
    container.addEventListener('compositionstart', ev => {
      if (ev.target && ev.target.id === 'pv2-search-input') {
        pv2State.imeComposing = true;
      }
    });

    container.addEventListener('compositionend', ev => {
      if (ev.target && ev.target.id === 'pv2-search-input') {
        pv2State.imeComposing = false;
        pv2State.searchQuery = ev.target.value || '';
        refreshResultsKeepingSearchInput(container);
      }
    });

    container.addEventListener('input', ev => {
      const el = ev.target;
      if (!el || el.id !== 'pv2-search-input') return;
      if (ev.isComposing || pv2State.imeComposing) return;
      pv2State.searchQuery = el.value || '';
      refreshResultsKeepingSearchInput(container);
    });

    // B. 下拉選單與 Checkbox 變更
    container.addEventListener('change', ev => {
      const el = ev.target;
      if (!el) return;

      const redlinePid = el.getAttribute('data-pv2-redline');
      if (redlinePid) {
        const code = el.getAttribute('data-code');
        togglePccRedline(redlinePid, code, el.checked);
        return;
      }

      const filterKey = el.getAttribute('data-pv2-filter');
      if (filterKey) {
        pv2State[filterKey] = el.value;
        renderView(container);
        return;
      }

      const inlineSelectField = el.getAttribute('data-pv2-inline-select');
      if (inlineSelectField) {
        const tid = el.getAttribute('data-task-id');
        saveInlineTaskField(tid, inlineSelectField, el.value);
        return;
      }

      const chkToggleTid = el.getAttribute('data-pv2-chk-toggle');
      if (chkToggleTid) {
        const idx = Number(el.getAttribute('data-chk-idx'));
        toggleChecklistItemV2(chkToggleTid, idx, el.checked, el);
        return;
      }

      const chkMetaTid = el.getAttribute('data-pv2-chk-meta');
      if (chkMetaTid && el.type === 'date') {
        const idx = Number(el.getAttribute('data-chk-idx'));
        const mKey = el.getAttribute('data-meta-key');
        updateChecklistItemMetaV2(chkMetaTid, idx, mKey, el.value);
      }
    });

    // C. 鍵盤事件（IME 安全 Enter 儲存、Escape 取消）
    container.addEventListener('keydown', ev => {
      const el = ev.target;
      if (!el) return;
      const dm = getDomain();
      const isSafeEnter = dm ? dm.isImeSafeEnter(ev) : (ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229);

      // 1. 階段預定迄日／完成日／備註原地編輯
      const inlineField = el.getAttribute('data-pv2-inline-commit');
      if (inlineField) {
        if (isSafeEnter) {
          ev.preventDefault();
          el.dataset.committed = '1';
          saveInlineTaskField(el.getAttribute('data-task-id'), inlineField, el.value);
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          el.dataset.committed = '1';
          pv2State.inlineEditKey = '';
          renderView(container);
        }
        return;
      }

      // 2. 檢核項文號原地編輯
      const chkMetaTid = el.getAttribute('data-pv2-chk-meta');
      if (chkMetaTid && isSafeEnter) {
        ev.preventDefault();
        el.blur();
        return;
      }

      // 3. 快速新增檢核項
      const addChkTid = el.getAttribute('data-pv2-add-chk-input');
      if (addChkTid && isSafeEnter) {
        ev.preventDefault();
        const val = el.value;
        el.value = '';
        addChecklistItemInline(addChkTid, val);
        return;
      }

      // 4. 已付金額輸入框按 Enter 儲存、Esc 關閉
      const paidProjId = el.getAttribute('data-pv2-paid-Enter');
      if (paidProjId) {
        if (isSafeEnter) {
          ev.preventDefault();
          savePaidAmount(paidProjId, pv2State.paidEditorMode, el.value);
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          pv2State.paidEditorProjId = '';
          renderView(container);
        }
        return;
      }

      // 5. 搜尋框按 Esc 清空
      if (el.id === 'pv2-search-input' && ev.key === 'Escape' && pv2State.searchQuery) {
        ev.preventDefault();
        pv2State.searchQuery = '';
        el.value = '';
        refreshResultsKeepingSearchInput(container);
      }
    });

    // D. 失焦（focusout）自動儲存階段欄位與檢核文號
    container.addEventListener('focusout', ev => {
      const el = ev.target;
      if (!el || el.dataset.committed === '1') return;

      const inlineField = el.getAttribute('data-pv2-inline-commit');
      if (inlineField) {
        el.dataset.committed = '1';
        saveInlineTaskField(el.getAttribute('data-task-id'), inlineField, el.value);
        return;
      }

      const chkMetaTid = el.getAttribute('data-pv2-chk-meta');
      if (chkMetaTid && el.type === 'text') {
        const idx = Number(el.getAttribute('data-chk-idx'));
        const mKey = el.getAttribute('data-meta-key');
        updateChecklistItemMetaV2(chkMetaTid, idx, mKey, el.value);
      }
    });

    // E. 所有按鈕與卡片點擊動作
    container.addEventListener('click', async ev => {
      const actEl = ev.target && ev.target.closest ? ev.target.closest('[data-pv2-act]') : null;
      if (!actEl) return;
      const act = actEl.getAttribute('data-pv2-act');
      const st = getStore();

      switch (act) {
        case 'select-proj': {
          const pid = actEl.getAttribute('data-proj-id');
          if (!pid) return;
          pv2State.activeProjectId = pid;
          pv2State._lastExtProjectId = pid;
          pv2State.inlineEditKey = '';
          if (pv2State.paidEditorProjId && pv2State.paidEditorProjId !== pid) {
            pv2State.paidEditorProjId = '';
          }
          if (st) st.setSelectedProjectId(pid);
          renderView(container);
          break;
        }
        case 'set-track': {
          pv2State.trackFilter = actEl.getAttribute('data-track') || 'TENDER';
          pv2State.postFilter = '';
          renderView(container);
          break;
        }
        case 'toggle-post': {
          const post = actEl.getAttribute('data-post') || '';
          pv2State.postFilter = pv2State.postFilter === post ? '' : post;
          renderView(container);
          break;
        }
        case 'clear-search': {
          pv2State.searchQuery = '';
          const inp = container.querySelector('#pv2-search-input');
          if (inp) {
            inp.value = '';
            inp.focus();
          }
          refreshResultsKeepingSearchInput(container);
          break;
        }
        case 'reset-filters': {
          pv2State.searchQuery = '';
          pv2State.typeFilter = 'ALL';
          pv2State.postFilter = '';
          pv2State.stageFilter = 'ALL';
          pv2State.dueFilter = 'ALL';
          renderView(container);
          break;
        }
        case 'open-guided-modal': {
          openGuidedNewProjectModal();
          break;
        }
        case 'toggle-track': {
          const pid = actEl.getAttribute('data-proj-id');
          if (pid) await toggleTrack(pid);
          break;
        }
        case 'jump-linked': {
          const linkedId = actEl.getAttribute('data-proj-id');
          if (linkedId) jumpToProject(linkedId);
          break;
        }
        case 'switch-subtab': {
          const pid = actEl.getAttribute('data-proj-id');
          const sub = actEl.getAttribute('data-subtab') || 'checklist';
          setActiveSubtab(pid, sub);
          renderView(container);
          break;
        }
        case 'complete-stage-today':
        case 'toggle-stage-done': {
          ev.stopPropagation();
          const tid = actEl.getAttribute('data-task-id');
          if (tid) await toggleStageComplete(tid, actEl);
          break;
        }
        case 'focus-stage': {
          const pid = actEl.getAttribute('data-proj-id');
          const tid = actEl.getAttribute('data-task-id');
          pv2State.expandedStageByProj[pid] = tid;
          pv2State.inlineEditKey = '';
          renderView(container);
          break;
        }
        case 'toggle-expand-all': {
          pv2State.expandAllStages = !pv2State.expandAllStages;
          renderView(container);
          break;
        }
        case 'start-inline-edit': {
          ev.stopPropagation();
          pv2State.inlineEditKey = actEl.getAttribute('data-edit-key') || '';
          renderView(container);
          break;
        }
        case 'apply-sla-deadlines': {
          const pid = actEl.getAttribute('data-proj-id');
          if (pid) await applyStatutorySlaToTasks(pid);
          break;
        }
        case 'open-meta-modal': {
          const pid = actEl.getAttribute('data-proj-id');
          if (pid) openProjectMetaModal(pid);
          break;
        }
        case 'sync-redlines-to-task': {
          const tid = actEl.getAttribute('data-task-id');
          const pid = actEl.getAttribute('data-proj-id');
          if (tid && pid) await syncRedlinesToTaskChecklist(tid, pid);
          break;
        }
        case 'add-chk-btn': {
          const tid = actEl.getAttribute('data-task-id');
          const inp = container.querySelector(`[data-pv2-add-chk-input="${CSS.escape ? CSS.escape(tid) : tid}"]`);
          if (inp && inp.value.trim()) {
            const txt = inp.value;
            inp.value = '';
            await addChecklistItemInline(tid, txt);
          } else if (inp) {
            inp.focus();
          }
          break;
        }
        case 'remove-chk': {
          const tid = actEl.getAttribute('data-task-id');
          const idx = Number(actEl.getAttribute('data-chk-idx'));
          await removeChecklistItemV2(tid, idx);
          break;
        }
        case 'toggle-paid-editor': {
          const pid = actEl.getAttribute('data-proj-id');
          pv2State.paidEditorProjId = pv2State.paidEditorProjId === pid ? '' : pid;
          pv2State.paidEditorMode = 'ADD';
          renderView(container);
          break;
        }
        case 'set-paid-mode': {
          pv2State.paidEditorMode = actEl.getAttribute('data-mode') || 'ADD';
          renderView(container);
          break;
        }
        case 'close-paid-editor': {
          pv2State.paidEditorProjId = '';
          renderView(container);
          break;
        }
        case 'commit-paid': {
          const pid = actEl.getAttribute('data-proj-id');
          const inp = container.querySelector('#pv2-paid-input');
          if (pid && inp) await savePaidAmount(pid, pv2State.paidEditorMode, inp.value);
          break;
        }
        case 'quick-pay-full': {
          const pid = actEl.getAttribute('data-proj-id');
          const amt = Number(actEl.getAttribute('data-amount')) || 0;
          if (pid) await savePaidAmount(pid, 'SET', amt);
          break;
        }
        case 'open-doc-copilot': {
          const pid = actEl.getAttribute('data-proj-id');
          const p = st ? st.getTable('Projects').find(x => String(x.project_id) === String(pid)) : null;
          if (p && typeof window.openDocCopilotModal === 'function') {
            window.openDocCopilotModal({
              tplId: p.acceptance_date ? 'ACCEPT_REC' : 'REQ_SIGN',
              title: p.project_name,
              vendor: p.vendor_name || '',
              amount: p.award_amount || p.budget_amount || '',
              dueDate: p.orig_end_date || ''
            });
          }
          break;
        }
        case 'open-3d-portal': {
          const url = actEl.getAttribute('data-url');
          const title = actEl.getAttribute('data-title') || '3D 施工模擬';
          getFx().openPortalTo3D(url, title);
          break;
        }
        case 'ext-toolbar': {
          const modId = actEl.getAttribute('data-mod-id');
          const idx = Number(actEl.getAttribute('data-act-idx'));
          const pid = actEl.getAttribute('data-proj-id');
          const reg = getRegistry();
          const mod = reg ? reg.getModule(modId) : null;
          const p = st ? st.getTable('Projects').find(x => String(x.project_id) === String(pid)) : null;
          const def = mod && Array.isArray(mod.projectToolbarActions) ? mod.projectToolbarActions[idx] : null;
          if (def && typeof def.onClick === 'function' && p) def.onClick(p);
          break;
        }
        case 'mark-project-closed': {
          const pid = actEl.getAttribute('data-proj-id');
          const p = st ? st.getTable('Projects').find(x => String(x.project_id) === String(pid)) : null;
          if (p && st) {
            const prev = cloneDeep(p);
            await st.upsert('Projects', Object.assign({}, p, { status: '已結案' }), 'project_id');
            st.pushUndo(`已將「${smart(p.project_name).cleanTitle}」標記為已結案`, async () => {
              await st.upsert('Projects', prev, 'project_id');
            });
          }
          break;
        }
        case 'init-default-stages': {
          if (pv2State._initStagesLock) break;
          pv2State._initStagesLock = true;
          try {
            const pid = actEl.getAttribute('data-proj-id');
            const p = st ? st.getTable('Projects').find(x => String(x.project_id) === String(pid)) : null;
            if (p && st) {
              if (getTasksForProject(pid).length > 0) {
                if (typeof toast === 'function') toast('⚠️ 此案件已有階段資料，請勿重複展開');
                break;
              }
              const stageDefs = buildFallbackStages({
                tier: p.threshold_tier || '未達(15-150萬)',
                type: p.procurement_type || '工程',
                awardMethod: p.award_method || '最低標',
                flags: safeJson(p.flags_json, {}),
                startDate: p.start_date || todayIso(),
                endDate: p.orig_end_date || '',
                engCat: p.engineering_category || '不適用'
              });
              const maxSeq = getMaxTaskSeq(st);
              const createdIds = [];
              for (let i = 0; i < stageDefs.length; i++) {
                const tid = `TSK-${String(maxSeq + i + 1).padStart(4, '0')}`;
                createdIds.push(tid);
                await st.upsert('Project_Tasks', Object.assign({
                  task_id: tid,
                  project_id: pid,
                  planned_end: stageDefs[i].plan_end || '',
                  actual_date: '',
                  note: '',
                  is_deleted: false
                }, stageDefs[i]), 'task_id', { silent: i < stageDefs.length - 1 });
              }
              st.pushUndo(`已展開 ${createdIds.length} 個標準履約階段`, async () => {
                for (const tid of createdIds) await st.softDelete('Project_Tasks', tid, 'task_id', tid);
              });
            }
          } finally {
            pv2State._initStagesLock = false;
          }
          break;
        }
        case 'delete-proj': {
          const pid = actEl.getAttribute('data-proj-id');
          if (pid) await deleteProjectV2(pid);
          break;
        }
      }
    });
  }

  // --------------------------------------------------------------------------
  // 11. 公開模組控制點與向 GA_V2.registry 註冊
  // --------------------------------------------------------------------------
  window.GA_V2 = window.GA_V2 || {};
  window.GA_V2.checkAwardMethodMutex = checkAwardMethodMutex;
  window.GA_V2.computeStatutorySlaMap = computeStatutorySlaMap;

  window.GA_PROJECTS_V2 = {
    openGuidedNewProjectModal,
    onGuidedBudgetInput,
    onGuidedMethodChange,
    onGuidedMaintToggle,
    onGuidedAwardOrPricingChange,
    refreshGuidedPreview,
    handoffToFullWizard,
    submitGuidedProject,
    saveLinkedProject,
    toggleTrack,
    savePaidAmount,
    checkAwardMethodMutex,
    computeStatutorySlaMap,
    applyStatutorySlaToTasks,
    openProjectMetaModal,
    saveProjectMetaModal,
    getSummaryTile,
    getAlerts,
    renderView
  };

  const reg = getRegistry();
  if (reg && typeof reg.registerModule === 'function') {
    reg.registerModule({
      id: 'projects',
      title: '招標採購履約',
      navGroup: 'procurement',
      icon: 'building',
      version: 'v2.1',
      getSummaryTile,
      getAlerts,
      renderView
    });
  } else if (window.GA_CORE && typeof window.GA_CORE.registerModule === 'function') {
    window.GA_CORE.registerModule({
      id: 'projects',
      title: '招標採購履約',
      navGroup: 'procurement',
      icon: 'building',
      version: 'v2.1',
      getSummaryTile,
      getAlerts,
      renderView
    });
  }

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/modules/projects-v2.js', 'v2.1', '招標採購履約 100dvh 雙欄工作台 v2（含決標互斥／8紅線／SLA推算／母子喚醒）');
  }
})();
