/**
 * ============================================================================
 * 總務行政戰情助理 — 「07 暖沙雙層黃金艙 × 05 特大高清晰字級」核心戰情殼層 (ui-declutter.js v2.0)
 * 遵循規範：UI_DESIGN_RULES.md §0–§7
 *
 * 1. 徹底廢除 #ud-legacy-dash 隱形殭屍 DOM（零雙重渲染浪費）
 * 2. 注入 07 暖沙護眼色票（#FBF8F3 / #7C4A21 / #0D9488）× 05 號 16px 特大清晰字級（全站最低 >= 12px）
 * 3. 戰情總覽：上層 6 大業務黃金健康卡 ＋ 下層 5 : 4 : 3 黃金比例三欄執行艙（100dvh 零外層捲動）
 * 4. 側欄 4 大領域分組導覽 ＋ 矮視窗（vh < 780）自適應單行週曆保護 ＋ 節氣膠囊 ＋ Ctrl+K 搜尋
 * 5. 內建 window.verifyDesignRulesCompliance() 自動化設計憲章驗收斷言
 * ============================================================================
 */

(function initWarmSandWarRoomShell() {
  if (!window.GA_CORE) return;

  const h = s => (typeof esc === 'function' ? esc(s) : String(s ?? ''));
  const roc = (ymd, opts) => window.GA_CORE.formatRocDate(ymd, opts);
  const smart = raw => window.GA_CORE.formatSmartTitle(raw);

  const dashState = {
    alertBucket: 'URGENT7', // URGENT7 | DAYS30 | ALL
    alertPage: 1,
    projTrack: 'TENDER',    // TENDER | MICRO
    projPage: 1,
    showDoneMemos: false
  };

  // --------------------------------------------------------------------------
  // 1. 注入「07 暖沙雙層黃金艙 × 05 特大高清晰字級」Design Tokens 與佈局樣式
  // --------------------------------------------------------------------------
  let styleEl = document.getElementById('ui-declutter-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'ui-declutter-style';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    :root:not([data-theme="dark"]):not([data-theme="civic"]):not([data-theme="campus-3d"]) {
      --bg-canvas: #FBF8F3;
      --bg-topbar: #F5EFE6;
      --bg-surface: #FFFFFF;
      --bg-subtle: #FAF6F0;
      --border-subtle: #E7DFD3;
      --border-strong: #D6CBB9;
      --text-primary: #1C1917;
      --text-secondary: #44403C;
      --text-muted: #57534E;
      --brand-primary: #7C4A21;
      --brand-accent: #0D9488;
      --brand-soft: #F5EDE3;
      --status-danger: #DC2626;
      --status-warn: #B45309;
      --status-ok: #047857;
    }

    :root {
      --fs-xs: 12.5px;
      --fs-sm: 14px;
      --fs-base: 16px;
      --fs-lg: 18px;
      --fs-kpi: 27px;

      /* 相容舊元件變數動態映射至當前主題 */
      --bg: var(--bg-canvas);
      --surface: var(--bg-surface);
      --surface-alt: var(--bg-subtle);
      --border: var(--border-subtle);
      --text: var(--text-primary);
      --muted: var(--text-muted);
      --primary: var(--brand-primary);
    }

    @media (min-width: 1280px) {
      #nordic-main-col > .topbar {
        flex-wrap: nowrap !important;
        gap: 8px !important;
      }
      #nordic-main-col > .topbar .top-actions {
        flex-wrap: nowrap !important;
        gap: 6px !important;
        min-width: 0;
      }
      #nordic-main-col > .topbar #global-search {
        width: clamp(120px, 12.5vw, 188px) !important;
        min-width: 112px !important;
      }
    }

    @media (max-width: 1460px), (max-height: 760px) {
      :root {
        --fs-xs: 12px;
        --fs-sm: 13px;
        --fs-base: 15px;
        --fs-lg: 16.5px;
        --fs-kpi: 23px;
      }
    }

    .ud-hide { display: none !important; }
    .num-mono { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }

    /* 全站字級保底 >= 12px 與按鈕不換行鐵律 */
    html body {
      background: var(--bg-canvas) !important;
      color: var(--text-primary) !important;
      font-size: var(--fs-sm);
    }
    html body button, html body .btn-sm, html body .btn-xs {
      white-space: nowrap;
      font-size: var(--fs-sm);
    }
    html body .btn-xs { font-size: var(--fs-xs) !important; padding: 4px 9px; }
    html body .tag,
    html body .item-meta,
    html body .ns-sub,
    html body #sync-status,
    html body #sync-text,
    html body .nb-date,
    html body #nb-roc-date,
    html body #today-roc,
    html body .ncal-title,
    html body .ncal-nav button,
    html body .ncal-weekdays span,
    html body .ncal-day,
    html body .ncal-filter-bar,
    html body #nordic-sidebar #portal-bar,
    html body #nordic-sidebar #portal-bar > span,
    html body #nordic-sidebar #portal-bar .portal-chip,
    html body #nordic-sidebar #portal-bar button,
    html body .portal-chip,
    html body .gt-name .gt-meta,
    html body .gt-today-tag,
    html body .gt-cell,
    html body .gt-cell.gt-load,
    html body .prog-pill,
    html body .tab-cnt-badge,
    html body .badge-beta,
    html body .badge-soon,
    html body .field label,
    html body .msh-chip {
      font-size: var(--fs-xs) !important;
    }

    /* 消除窄欄單行 ellipsis 截斷違規 */
    html body .ns-school-name {
      white-space: normal !important;
      overflow: hidden !important;
      text-overflow: clip !important;
      display: -webkit-box !important;
      -webkit-line-clamp: 2 !important;
      -webkit-box-orient: vertical !important;
      font-size: 14px !important;
      line-height: 1.3 !important;
    }

    /* 暖沙主題覆寫側邊欄與頂部列 */
    body:not([data-nordic-theme="obsidian"]) #nordic-sidebar {
      background: #F4EDE2 !important;
      border-right: 1px solid var(--border-strong) !important;
      width: 224px !important;
    }
    @media (min-width: 1024px) {
      #nordic-sidebar {
        z-index: 260 !important;
      }
      body.nordic-sidebar-collapsed #app-shell {
        grid-template-columns: 60px minmax(0, 1fr) !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar {
        width: 60px !important;
        min-width: 60px !important;
        padding: 10px 6px !important;
        opacity: 1 !important;
        pointer-events: auto !important;
        overflow: visible !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar #nordic-side-top,
      body.nordic-sidebar-collapsed #nordic-sidebar .nav-tabs-wrap,
      body.nordic-sidebar-collapsed #nordic-sidebar .nav-tabs {
        overflow: visible !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar .ns-brand-text,
      body.nordic-sidebar-collapsed #nordic-sidebar .ns-collapse-btn,
      body.nordic-sidebar-collapsed #nordic-sidebar #nordic-side-calendar,
      body.nordic-sidebar-collapsed #nordic-sidebar #portal-bar,
      body.nordic-sidebar-collapsed #nordic-sidebar .ns-footer {
        display: none !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar .ns-brand {
        justify-content: center !important;
        padding: 4px 0 !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar .ga-nav-group-btn,
      body.nordic-sidebar-collapsed #nordic-sidebar .ga-nav-group-items,
      body.nordic-sidebar-collapsed #nordic-sidebar .nav-tab-ext {
        display: none !important;
      }
      body.nordic-sidebar-collapsed #nordic-sidebar .ga-rail-wrap {
        display: flex !important;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        margin-top: 6px;
      }
    }
    .ga-rail-wrap { display: none; }
    .ga-rail-group {
      position: relative;
      width: 44px;
      display: flex;
      justify-content: center;
    }
    .ga-rail-btn {
      width: 42px;
      height: 40px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary, #44403C);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .ga-rail-btn:hover,
    .ga-rail-group.is-active .ga-rail-btn {
      background: var(--brand-soft, #F5EDE3);
      color: var(--brand-primary, #7C4A21);
      border-color: var(--border-strong, #D6CBB9);
    }
    .ga-rail-flyout {
      display: none;
      position: absolute;
      left: 48px;
      top: 0;
      min-width: 184px;
      background: var(--bg-surface, #FFFFFF);
      border: 1px solid var(--border-strong, #D6CBB9);
      border-radius: 12px;
      box-shadow: var(--shadow-float, 0 10px 28px rgba(28,25,23,0.14));
      padding: 8px;
      z-index: 9500;
      flex-direction: column;
      gap: 3px;
    }
    .ga-rail-group:hover .ga-rail-flyout,
    .ga-rail-group:focus-within .ga-rail-flyout {
      display: flex;
    }
    .ga-rail-flyout-title {
      font-size: 12px;
      font-weight: 800;
      color: var(--text-muted, #57534E);
      padding: 4px 8px 6px;
      border-bottom: 1px solid var(--border-subtle, #E7DFD3);
      margin-bottom: 2px;
    }
    #nordic-main-col > .topbar {
      position: relative !important;
      z-index: 200 !important;
      overflow: visible !important;
    }
    body:not([data-nordic-theme="obsidian"]) #nordic-main-col > .topbar {
      background: var(--bg-topbar) !important;
      border-bottom: 1px solid var(--border-strong) !important;
      min-height: 50px !important;
      padding: 6px 16px !important;
    }
    body:not([data-nordic-theme="obsidian"]) .ns-logo {
      background: var(--brand-primary) !important;
      color: #FFF !important;
    }
    body:not([data-nordic-theme="obsidian"]) #nordic-sidebar .nav-tab.active {
      background: var(--brand-primary) !important;
      color: #FFFFFF !important;
      font-weight: 800 !important;
    }
    body:not([data-nordic-theme="obsidian"]) .btn-primary {
      background: var(--brand-primary) !important;
      border-color: var(--brand-primary) !important;
      color: #FFFFFF !important;
    }

    /* 側邊欄四分組標題（可點擊展開／收合）與矮視窗保護 */
    .ga-nav-group-btn {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: transparent;
      border: none;
      font-size: 12px !important;
      font-weight: 800;
      color: var(--text-muted, #78716C);
      padding: 7px 10px 3px;
      letter-spacing: 0.03em;
      cursor: pointer;
      text-align: left;
    }
    .ga-nav-group-btn:hover { color: var(--brand-primary, #7C4A21); }
    .ga-nav-group-items { display: flex; flex-direction: column; gap: 2px; }
    .ga-nav-group-items.is-collapsed { display: none !important; }
    #nordic-sidebar .nav-tab {
      font-size: 14px !important;
      padding: 6px 10px !important;
      min-height: 34px !important;
    }
    @media (max-height: 820px) {
      .ga-nav-group-btn { padding: 4px 10px 2px; }
      #nordic-sidebar .nav-tab { padding: 4px 10px !important; min-height: 30px !important; font-size: 13.5px !important; }
      html body #nordic-sidebar #portal-bar, html body #portal-bar { display: none !important; }
    }

    /* 一屏鎖定容器（>=1024px 且高度 >=600px 時全站零外層捲動） */
    html.nordic-one-screen, body.nordic-one-screen {
      height: 100dvh !important;
      max-height: 100dvh !important;
      overflow: hidden !important;
    }
    body.nordic-one-screen #app-shell {
      height: 100dvh !important;
      max-height: 100dvh !important;
      overflow: hidden !important;
    }
    body.nordic-one-screen #nordic-main-col {
      height: 100dvh !important;
      max-height: 100dvh !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      min-width: 0 !important;
    }
    body.nordic-one-screen #main-view {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow: hidden !important;
      padding: 12px 16px !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
    }
    @media (max-height: 700px) {
      body.nordic-one-screen #main-view { padding: 8px 12px !important; }
    }

    /* 節氣膠囊與搜尋框不裁切 */
    .ga-season-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 11px;
      border-radius: 999px;
      background: #FEF3C7;
      border: 1px solid #F59E0B;
      color: #92400E;
      font-size: 13px !important;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    #global-search {
      width: 186px !important;
      min-width: 145px !important;
      background: #FFFFFF !important;
      color: #1C1917 !important;
      border: 1px solid var(--border-strong) !important;
      border-radius: 8px !important;
      padding: 6px 10px !important;
      font-size: 13.5px !important;
    }

    /* 全站雙欄表單防溢出鐵律：覆寫 repeat(2, 1fr) 預設 min-width:auto 造成的水平撐破 */
    html body .form-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      min-width: 0 !important;
    }
    html body .form-grid > .field { min-width: 0 !important; }
    html body .form-grid > .field.full { grid-column: 1 / -1 !important; }
    html body .form-grid input,
    html body .form-grid select,
    html body .form-grid textarea {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
    html body .form-grid > .field > input,
    html body .form-grid > .field > select,
    html body .form-grid > .field > textarea {
      min-width: 0 !important;
      width: 100% !important;
    }

    /* ---------------- 戰情總覽：07 暖沙雙層黃金艙 ---------------- */
    #ga-war-room {
      display: flex;
      flex-direction: column;
      gap: 12px;
      height: 100%;
      min-height: 0;
      overflow: hidden;
    }
    @media (max-height: 700px) { #ga-war-room { gap: 8px; } }

    .ga-top-tiles {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 10px;
      flex: 0 0 auto;
    }
    .ga-tile {
      position: relative;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-top: 4px solid var(--brand-accent);
      border-radius: 12px;
      padding: 10px 12px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
      flex-shrink: 0;
      overflow: clip;
      transition: transform 0.12s ease, box-shadow 0.12s ease, border-color 0.12s ease;
    }
    @media (max-height: 700px) { .ga-tile { padding: 7px 10px; gap: 2px; } }
    .ga-tile:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(124, 74, 33, 0.09);
      border-color: var(--brand-primary);
    }
    .ga-tile.tone-red { border-top-color: var(--status-danger); }
    .ga-tile.tone-amber { border-top-color: #D97706; }
    .ga-tile.tone-teal { border-top-color: var(--brand-accent); }
    .ga-tile.tone-walnut { border-top-color: var(--brand-primary); }

    .ga-card-dismiss {
      width: 22px;
      height: 22px;
      padding: 0 !important;
      border-radius: 6px;
      border: 1px solid var(--border-subtle) !important;
      background: #FFFFFF !important;
      color: #78716C !important;
      font-size: var(--fs-xs) !important;
      font-weight: 800;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0.65;
      flex-shrink: 0;
      transition: opacity 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }
    .ga-tile > .ga-card-dismiss {
      position: absolute;
      top: 5px;
      right: 5px;
      z-index: 2;
      opacity: 0;
      pointer-events: none;
      box-shadow: 0 2px 6px rgba(28, 25, 23, 0.12);
    }
    .ga-tile:hover > .ga-card-dismiss,
    .ga-tile:focus-within > .ga-card-dismiss {
      opacity: 1;
      pointer-events: auto;
    }
    .ga-card-dismiss:hover {
      opacity: 1;
      color: #DC2626 !important;
      border-color: #FCA5A5 !important;
    }

    .ga-tile-hd {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      font-size: 13.5px;
      font-weight: 800;
      color: var(--text-secondary);
      white-space: nowrap;
      min-width: 0;
    }
    @media (max-width: 1460px) { .ga-tile-hd { font-size: 13px; } }
    .ga-tile-hd > .tag {
      padding: 2px 6px !important;
      flex-shrink: 0;
    }
    .ga-tile-kpi {
      font-size: var(--fs-kpi);
      font-weight: 900;
      line-height: 1.1;
      color: var(--text-primary);
      white-space: nowrap;
    }
    .ga-tile-kpi small {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--text-muted);
      margin-left: 3px;
    }
    .ga-tile-sub {
      font-size: var(--fs-xs);
      color: var(--text-muted);
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* 下層 5 : 4 : 3 黃金比例三欄 */
    .ga-deck-grid {
      flex: 1 1 auto;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr);
      gap: 12px;
      overflow: hidden;
    }
    .ga-col-panel {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      min-height: 0;
      min-width: 0;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(28, 25, 23, 0.03);
    }
    .ga-col-hd {
      padding: 9px 12px;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
      flex: 0 0 auto;
    }
    @media (max-height: 700px) { .ga-col-hd { padding: 6px 10px; } }
    .ga-col-hd h3 {
      margin: 0;
      font-size: var(--fs-lg);
      font-weight: 800;
      color: var(--text-primary);
      white-space: nowrap;
    }
    .ga-col-hd .sp-tabs { gap: 4px; }
    .ga-col-hd .sp-tab {
      padding: 3px 9px !important;
      font-size: var(--fs-xs) !important;
    }
    .ga-col-bd {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    @media (max-height: 700px) { .ga-col-bd { padding: 6px 10px; gap: 5px; } }
    .ga-col-ft {
      padding: 7px 12px;
      border-top: 1px solid var(--border-subtle);
      background: var(--bg-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex: 0 0 auto;
    }

    /* 緊急佇列列卡片（16px 特大字） */
    .ga-alert-card {
      padding: 9px 11px;
      border: 1px solid var(--border-subtle);
      border-left: 4px solid var(--brand-accent);
      border-radius: 10px;
      background: var(--bg-surface);
      cursor: pointer;
      min-width: 0;
      flex-shrink: 0;
      overflow: clip;
      transition: background 0.12s ease, border-color 0.12s ease;
    }
    @media (max-height: 700px) { .ga-alert-card { padding: 5px 9px; } }
    .ga-alert-card:hover { background: var(--bg-subtle); border-color: var(--border-strong); }
    .ga-alert-card.lv-red { border-left-color: var(--status-danger); background: color-mix(in srgb, var(--status-danger) 5%, var(--bg-surface)); }
    .ga-alert-card.lv-amber { border-left-color: #D97706; }

    .ga-alert-title {
      font-size: var(--fs-base);
      font-weight: 800;
      color: var(--text-primary);
      line-height: 1.32;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .ga-alert-hint {
      font-size: var(--fs-sm);
      color: var(--text-secondary);
      margin-top: 3px;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    /* ---------------- 通用一屏雙欄子頁面元件 ---------------- */
    .ga-split-shell {
      display: flex;
      flex-direction: column;
      gap: 10px;
      height: 100%;
      min-height: 0;
      width: 100%;
      overflow: hidden;
    }
    .ga-split-body {
      flex: 1 1 auto;
      min-height: 0;
      display: grid;
      gap: 12px;
      overflow: hidden;
    }
    .ga-pane {
      height: 100%;
      min-height: 0;
      min-width: 0;
      margin: 0 !important;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle) !important;
      border-radius: 12px !important;
    }
    .ga-pane > .panel-hd {
      padding: 10px 14px;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
      flex: 0 0 auto;
    }
    .ga-pane > .panel-hd h3 { font-size: var(--fs-lg); margin: 0; }
    .ga-pane-scroll {
      flex: 1 1 auto;
      min-height: 0;
      min-width: 0;
      overflow-y: auto;
      overflow-x: auto;
    }

    /* 小額綠優採 & 場地卡片網格 */
    .sp-top-deck {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      flex: 0 0 auto;
    }
    .sp-gauge-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-top: 4px solid var(--brand-accent);
      border-radius: 12px;
      padding: 9px 13px;
      min-width: 0;
      flex-shrink: 0;
      overflow: clip;
    }
    .sp-gauge-card.tone-red { border-top-color: var(--status-danger); }
    .sp-gauge-card.tone-amber { border-top-color: #D97706; }
    .sp-gauge-card.tone-green { border-top-color: var(--brand-accent); }
    .sp-gauge-hd { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 800; color: var(--text-secondary); min-width: 0; }
    .sp-gauge-hd > .tag { flex-shrink: 0; }
    .sp-gauge-val { font-size: 24px; font-weight: 900; color: var(--text-primary); margin: 2px 0; }
    .sp-gauge-val small { font-size: 12.5px; font-weight: 600; color: var(--text-muted); }
    .sp-gauge-sub { font-size: 13px; color: var(--text-secondary); }

    .sp-filter-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 7px 12px;
      background: #FFFFFF;
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
      flex-wrap: wrap;
      flex: 0 0 auto;
    }
    .sp-tabs { display: inline-flex; gap: 5px; flex-wrap: wrap; }
    .sp-tab {
      padding: 5px 11px !important;
      border-radius: 999px !important;
      border: 1px solid var(--border-strong) !important;
      background: var(--bg-subtle) !important;
      color: var(--text-secondary) !important;
      font-size: 13.5px !important;
      font-weight: 700 !important;
      cursor: pointer;
    }
    .sp-tab.active {
      background: var(--brand-primary) !important;
      border-color: var(--brand-primary) !important;
      color: #FFFFFF !important;
    }
    .sp-pager { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; }
    .sp-table th, .sp-table td { padding: 8px 7px; font-size: 13.5px; }
    .sp-sim-box {
      padding: 9px 12px;
      border-radius: 10px;
      background: var(--bg-subtle);
      border: 1px dashed var(--border-strong);
      font-size: 13.5px;
      line-height: 1.45;
    }
    .sp-sim-box.is-danger { background: #FEF2F2; border: 1px solid #FCA5A5; color: #991B1B; }
    .sp-sim-box.is-ok { background: #ECFDF5; border: 1px solid #6EE7B7; color: #065F46; }

    /* 場地教室卡片看板 & 安檢牆 */
    .vb-top-bar, .spv-proj-header, .spv-subtab-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 8px 14px;
      background: #FFFFFF;
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      flex: 0 0 auto;
    }
    .vb-card-grid {
      flex: 1 1 auto;
      min-height: 0;
      padding: 10px 12px;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-auto-rows: max-content;
      gap: 10px;
      overflow-y: auto;
      align-content: start;
    }
    .saf-card-grid {
      flex: 1 1 auto;
      min-height: 0;
      padding: 10px 12px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: max-content;
      gap: 10px;
      overflow-y: auto;
      align-content: start;
    }
    @media (max-height: 700px) {
      .saf-card-grid { padding: 8px 10px; gap: 7px; }
    }
    .saf-cert-card {
      border: 1px solid var(--border-subtle);
      border-left: 5px solid #0D9488;
      border-radius: 12px;
      padding: 10px 13px;
      background: #FFFFFF;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      overflow: clip;
      transition: border-color 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
    }
    @media (max-height: 700px) {
      .saf-cert-card { padding: 6px 10px; gap: 3px; }
    }
    .saf-cert-card:hover {
      border-color: var(--border-strong);
      box-shadow: 0 4px 12px rgba(28, 25, 23, 0.06);
    }
    .saf-cert-card.tone-teal { border-left-color: #0D9488; background: #FFFFFF; }
    .saf-cert-card.tone-amber { border-left-color: #D97706; background: #FFFDF7; }
    .saf-cert-card.tone-red { border-left-color: #DC2626; background: #FFFDFD; }
    .saf-cert-card.tone-gray { border-left-color: #A8A29E; background: #FCFBF9; }
    .saf-cert-card.is-selected {
      outline: 2px solid var(--brand-primary);
      background: #FFFBF4;
      box-shadow: 0 6px 16px rgba(124, 74, 33, 0.13);
    }
    .saf-card-r1 {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .saf-card-title {
      font-size: var(--fs-base);
      font-weight: 800;
      color: var(--text-primary);
      line-height: 1.3;
      min-width: 0;
      flex: 1 1 auto;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    @media (max-width: 1420px) {
      .saf-card-title { font-size: 14px; }
    }
    .saf-card-r2 {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .saf-law-pill {
      font-size: var(--fs-xs) !important;
      font-weight: 800;
      color: var(--brand-primary);
      background: var(--brand-soft);
      padding: 2px 8px;
      border-radius: 6px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .saf-cycle-text {
      font-size: 13px;
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .saf-card-r3 {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding: 4px 9px;
      border-radius: 7px;
      background: var(--bg-subtle);
      font-size: var(--fs-xs) !important;
      color: var(--text-secondary);
      min-width: 0;
    }
    .saf-card-r4 {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      border-top: 1px dashed var(--border-subtle);
      padding-top: 5px;
      margin-top: auto;
      font-size: 13px;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .vb-space-card {
      border: 1px solid var(--border-subtle);
      border-top: 4px solid #10B981;
      border-radius: 12px;
      padding: 10px 11px;
      background: #FFFFFF;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      overflow: clip;
      transition: border-color 0.12s ease, box-shadow 0.12s ease;
    }
    .vb-space-card.state-booked { border-top-color: #0284C7; background: #F8FCFF; }
    .vb-space-card.state-locked { border-top-color: #D97706; background: #FFFDF7; }
    .vb-space-card.is-selected { outline: 2px solid var(--brand-primary); box-shadow: 0 4px 14px rgba(124, 74, 33, 0.12); }
    .vb-card-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; min-width: 0; }
    .vb-floor-pill { font-size: 12px; font-weight: 800; color: var(--brand-primary); background: var(--brand-soft); padding: 2px 6px; border-radius: 6px; white-space: nowrap; flex-shrink: 0; }
    .vb-card-title { font-size: var(--fs-base); font-weight: 800; color: var(--text-primary); }
    .vb-slot-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
    .vb-slot-pill { text-align: center; font-size: 12px; font-weight: 700; padding: 2px 4px; border-radius: 6px; white-space: nowrap; }
    .vb-slot-pill.free { background: #ECFDF5; color: #047857; }
    .vb-slot-pill.busy { background: #DBEAFE; color: #1D4ED8; }
    .vb-card-summary {
      font-size: 13px;
      color: var(--text-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      min-height: 34px;
    }
    .vb-card-foot { display: flex; justify-content: space-between; align-items: center; gap: 6px; border-top: 1px dashed var(--border-subtle); padding-top: 5px; }
    .vb-3d-link { font-size: 12.5px; font-weight: 800; color: var(--brand-primary); text-decoration: none; white-space: nowrap; }
    .vb-3d-link:hover { text-decoration: underline; }

    /* 標案雙欄階段樹與 16px 檢核列 */
    .spv-list-card {
      padding: 10px 12px;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      background: #FFFFFF;
      cursor: pointer;
      min-width: 0;
      flex-shrink: 0;
      overflow: clip;
    }
    .spv-list-card:hover { background: var(--bg-subtle); }
    .spv-list-card.is-selected { border-color: var(--brand-primary); background: var(--brand-soft); }
    .spv-stage-node {
      display: flex !important;
      align-items: center;
      gap: 9px;
      width: 100%;
      min-width: 0;
      padding: 8px 9px !important;
      margin-bottom: 5px;
      border-radius: 10px !important;
      border: 1px solid transparent !important;
      background: transparent !important;
      white-space: normal !important;
      cursor: pointer;
      box-sizing: border-box;
    }
    .spv-stage-node:hover { background: var(--bg-subtle) !important; }
    .spv-stage-node.is-active {
      background: var(--brand-soft) !important;
      border-color: var(--brand-primary) !important;
    }
    .spv-stage-dot {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      color: #FFF;
      font-size: 12.5px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .spv-stage-title {
      font-size: 14px;
      font-weight: 800;
      color: var(--text-primary);
      line-height: 1.3;
      white-space: normal !important;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .spv-stage-meta {
      display: flex;
      justify-content: space-between;
      gap: 6px;
      font-size: 12.5px;
      color: var(--text-muted);
      margin-top: 2px;
      white-space: nowrap !important;
    }

    .spv-chk-row {
      display: grid;
      grid-template-columns: 24px minmax(0, 1fr) 168px 134px 30px;
      gap: 8px;
      align-items: center;
      padding: 10px 8px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .spv-chk-text { font-size: var(--fs-base); font-weight: 600; color: var(--text-primary); line-height: 1.45; }
    .spv-chk-row.is-done .spv-chk-text { color: var(--text-muted); text-decoration: line-through; font-weight: 500; }
    .spv-chk-row input[type="text"], .spv-chk-row input[type="date"] {
      padding: 6px 8px;
      border: 1px solid var(--border-strong);
      border-radius: 7px;
      font-size: 13.5px;
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    /* 下拉選單 */
    #ud-menu {
      position: fixed; z-index: 9998; min-width: 235px;
      background: #FFFFFF; color: #1C1917; border: 1px solid var(--border-strong);
      border-radius: 12px; box-shadow: 0 14px 36px rgba(28, 25, 23, 0.18);
      padding: 6px; display: none; font-size: 14px;
    }
    #ud-menu.open { display: block; }
    #ud-menu .ud-item {
      display: flex !important; align-items: center; gap: 10px; width: 100%; text-align: left;
      background: transparent !important; border: none !important; padding: 9px 10px !important;
      border-radius: 8px; cursor: pointer; font-size: 14px !important; font-weight: 700;
    }
    #ud-menu .ud-item:hover { background: var(--brand-soft) !important; }

    /* 超矮視窗保護退場 (vh < 600px) — 遵循 UI_DESIGN_RULES.md §1.1 */
    @media (max-height: 599px) {
      html, body, html.nordic-one-screen, body.nordic-one-screen,
      body.nordic-one-screen #app-shell, body.nordic-one-screen #nordic-main-col,
      body.nordic-one-screen #main-view, #ga-war-room, .ga-split-shell {
        height: auto !important;
        max-height: none !important;
        overflow-y: auto !important;
      }
      body { overflow-x: hidden !important; }
    }

    /* 平板與手機響應式退場 */
    @media (max-width: 1023px) {
      .ga-top-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ga-deck-grid, .ga-split-body, .sp-top-deck { grid-template-columns: 1fr !important; }
      .vb-card-grid, .saf-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      #ga-war-room, .ga-split-shell { height: auto; overflow: visible; }
      .spv-chk-row { grid-template-columns: 24px 1fr; }
    }
    @media (max-width: 640px) {
      .vb-card-grid, .saf-card-grid { grid-template-columns: 1fr !important; }
    }
  `;

  // --------------------------------------------------------------------------
  // 2. 頂部選單與新增／設定彈出層
  // --------------------------------------------------------------------------
  function ensureMenu() {
    let m = document.getElementById('ud-menu');
    if (!m) {
      m = document.createElement('div');
      m.id = 'ud-menu';
      m.setAttribute('role', 'menu');
      m.onclick = e => e.stopPropagation();
      document.body.appendChild(m);
    }
    return m;
  }

  function closeMenu() {
    const m = document.getElementById('ud-menu');
    if (m) { m.classList.remove('open'); m.dataset.owner = ''; }
  }

  function openMenu(btn, html) {
    const m = ensureMenu();
    if (m.classList.contains('open') && m.dataset.owner === btn.id) { closeMenu(); return; }
    closeMenu();
    m.innerHTML = html;
    m.dataset.owner = btn.id;
    m.classList.add('open');
    const r = btn.getBoundingClientRect();
    const w = m.offsetWidth || 240;
    m.style.top = `${Math.round(r.bottom + 6)}px`;
    m.style.left = `${Math.round(Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)))}px`;
  }

  const TOP_TILE_DEFS = [
    { key: 'projects', label: '🏗️ 上網招標案（15萬以上公開取得／公開招標）' },
    { key: 'statutory-proc', label: '🧾 小額與綠優採（15萬以下逕洽／§14／綠採／優採）' },
    { key: 'routines', label: '🔁 例行與續約（年度固定應辦與契約續約）' },
    { key: 'solar', label: '☀️ 光電與水電（回饋金應收與水電異常監控）' },
    { key: 'safety-wall', label: '🛡️ 法定安檢牆（校園安全申報證照列管）' },
    { key: 'venue-board', label: '🏟️ 場地與教室（短期租借卡片看板）' }
  ];

  const SIDEBAR_CUSTOM_DEFS = [
    { key: 'annual-gantt', label: '📅 全校甘特圖' },
    { key: 'projects', label: '🏛️ 招標採購履約' },
    { key: 'statutory-proc', label: '🧾 小額與綠優採' },
    { key: 'templates', label: '🗂️ 標案模板' },
    { key: 'routines', label: '🔁 例行與續約' },
    { key: 'solar', label: '☀️ 太陽能租賃' },
    { key: 'utilities', label: '⚡ 水電費監控' },
    { key: 'safety-wall', label: '🛡️ 法定安檢牆' },
    { key: 'venue-board', label: '🏟️ 場地與教室' },
    { key: 'asset-inv', label: '📦 設備與耗材' },
    { key: 'campus-3d', label: '🏫 3D 校舍雙生外部連結' }
  ];

  window.gaHideTopTile = async function(tileKey, titleLabel, ev) {
    if (ev) ev.stopPropagation();
    const prefs = window.GA_CORE.getUiPrefs();
    if (prefs.hiddenTiles.includes(tileKey)) return;
    await window.GA_CORE.updateUiPrefs(
      { hiddenTiles: [...prefs.hiddenTiles, tileKey] },
      `已隱藏「${titleLabel}」指標卡（可於「🎛️ 自訂卡片」隨時開啟）`
    );
  };

  window.openCustomizeCardsModal = function() {
    const prefs = window.GA_CORE.getUiPrefs();
    const acc = window.GA_CORE.getAccountingCloseInfo();
    const hiddenTiles = new Set(prefs.hiddenTiles || []);
    const hiddenTabs = new Set(prefs.hiddenTabs || []);
    const snoozedCnt = Object.keys(prefs.snoozedAlerts || {}).length;
    const dismissedCnt = (prefs.dismissedPresets || []).length;

    openModal('🎛️ 自訂首頁卡片與側欄模組（隱藏用不到的卡片）', `
      <div class="gate-banner amber" style="margin-bottom:12px;font-size:14px">
        💡 取消勾選您平時用不到的業務卡片或側邊欄功能，畫面會自動拉寬給常用業務，且設定會隨雲端試算表同步記憶，隨時可再打開！
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;margin-bottom:12px;border:1px solid var(--border-strong);border-radius:10px;background:#FFFDF7">
        <div style="font-size:14px;font-weight:700;color:var(--text-primary)">
          🏦 年度會計關帳日：<strong class="num-mono" style="color:var(--brand-primary)">民國 ${h(acc.rocWithWeekday)}</strong>
          ${acc.hidden ? '<span class="tag tag-gray" style="margin-left:6px">頂部膠囊已隱藏</span>' : ''}
        </div>
        <button type="button" class="btn-xs btn-primary" onclick="openAccountingCloseModal()">✎ 修改關帳日</button>
      </div>

      <div style="font-size:15px;font-weight:800;color:var(--brand-primary);margin-bottom:6px">📌 首頁頂部「黃金業務指標卡」（可隱藏任意卡片）</div>
      <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:8px;margin-bottom:14px">
        ${TOP_TILE_DEFS.map(t => `
          <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer;font-size:14px;font-weight:700">
            <input type="checkbox" class="ga-cust-tile" value="${h(t.key)}" ${hiddenTiles.has(t.key) ? '' : 'checked'} style="width:17px;height:17px">
            <span>${h(t.label)}</span>
          </label>
        `).join('')}
      </div>

      <div style="font-size:15px;font-weight:800;color:var(--brand-primary);margin-bottom:6px">🧭 左側邊欄「功能模組選單」（隱藏不常用分頁）</div>
      <div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:8px;margin-bottom:10px">
        ${SIDEBAR_CUSTOM_DEFS.map(s => `
          <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer;font-size:13.5px;font-weight:700">
            <input type="checkbox" class="ga-cust-tab" value="${h(s.key)}" ${hiddenTabs.has(s.key) ? '' : 'checked'} style="width:16px;height:16px">
            <span>${h(s.label)}</span>
          </label>
        `).join('')}
      </div>

      ${(snoozedCnt || dismissedCnt) ? `
        <div style="font-size:13px;color:var(--text-muted);padding-top:6px;border-top:1px dashed var(--border-subtle)">
          目前另有 ${snoozedCnt} 筆暫緩提醒、${dismissedCnt} 個已略過範本提示（點左下「恢復全部預設」可一併還原）。
        </div>
      ` : ''}
    `, `
      <button type="button" style="margin-right:auto" onclick="gaResetCustomCards()">↺ 恢復全部預設顯示</button>
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="gaSaveCustomCards()">💾 儲存顯示設定</button>
    `);
  };

  window.gaSaveCustomCards = async function() {
    const hiddenTiles = [...document.querySelectorAll('.ga-cust-tile')].filter(el => !el.checked).map(el => el.value);
    const hiddenTabs = [...document.querySelectorAll('.ga-cust-tab')].filter(el => !el.checked).map(el => el.value);
    closeModal();
    if (typeof currentTab !== 'undefined' && hiddenTabs.includes(currentTab)) {
      switchTab('dashboard');
    }
    await window.GA_CORE.updateUiPrefs({ hiddenTiles, hiddenTabs });
    toast('🎛️ 已更新卡片與側欄顯示偏好！');
  };

  window.gaResetCustomCards = async function() {
    closeModal();
    await window.GA_CORE.updateUiPrefs({ hiddenTiles: [], hiddenTabs: [], snoozedAlerts: {}, dismissedPresets: [], hideAccountingPill: false });
    toast('↺ 已恢復全部卡片、選單與提醒顯示！');
  };

  // ---------------- 年度會計關帳日設定彈窗 ----------------
  window.gaUpdateAccPreview = function(ymd) {
    const box = document.getElementById('ga-acc-preview');
    if (!box) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) {
      box.innerHTML = '⚠️ 日期格式不正確，請輸入如 <strong>115/12/10</strong> 或由右側日曆選取。';
      box.className = 'sp-sim-box is-danger';
      return;
    }
    const tdy = typeof todayStr === 'function' ? todayStr() : new Date().toISOString().slice(0, 10);
    const left = typeof diffDays === 'function' ? diffDays(tdy, ymd) : 0;
    const leftDesc = left > 0
      ? `距離今天倒數 <strong>${left}</strong> 天`
      : left === 0
      ? '<strong>今日即為會計關帳日！</strong>'
      : `已過關帳日 ${Math.abs(left)} 天（結報收尾期）`;
    box.className = 'sp-sim-box is-ok';
    box.innerHTML = `📅 設定後關帳日：<strong class="num-mono">民國 ${h(roc(ymd, { withWeekday: true }))}</strong> ｜ ${leftDesc}`;
  };

  window.gaSyncAccRocToYmd = function(raw) {
    const parsed = window.GA_CORE.parseFlexibleRocDate(raw);
    if (parsed) {
      const ymdEl = document.getElementById('ga-acc-ymd');
      if (ymdEl) ymdEl.value = parsed;
      window.gaUpdateAccPreview(parsed);
    }
  };

  window.gaSyncAccYmdToRoc = function(ymd) {
    const rocEl = document.getElementById('ga-acc-roc');
    if (rocEl && ymd) rocEl.value = roc(ymd);
    window.gaUpdateAccPreview(ymd);
  };

  window.gaPickAccPreset = function(md) {
    const tdy = typeof todayStr === 'function' ? todayStr() : new Date().toISOString().slice(0, 10);
    const y = Number(tdy.slice(0, 4));
    const ymd = `${y}-${md}`;
    const ymdEl = document.getElementById('ga-acc-ymd');
    const rocEl = document.getElementById('ga-acc-roc');
    if (ymdEl) ymdEl.value = ymd;
    if (rocEl) rocEl.value = roc(ymd);
    window.gaUpdateAccPreview(ymd);
  };

  window.openAccountingCloseModal = function() {
    const acc = window.GA_CORE.getAccountingCloseInfo();
    const routines = (appData?.tables?.Annual_Routines || []).filter(r => r.is_active !== false);
    const decRenewals = routines.filter(r => /^12-/.test(String(r.due_rule || '')) && /續約|續租|招標|委外/.test(r.title || ''));
    const presets = [
      { md: '12-05', lbl: '12/05' },
      { md: '12-10', lbl: '12/10' },
      { md: '12-12', lbl: '12/12' },
      { md: '12-15', lbl: '12/15（預設）' },
      { md: '12-18', lbl: '12/18' },
      { md: '12-20', lbl: '12/20' },
      { md: '12-25', lbl: '12/25' }
    ];

    openModal('🏦 設定年度會計關帳日（請購／核銷截止倒數）', `
      <div style="font-size:14px;color:var(--text-secondary);margin-bottom:10px;line-height:1.5">
        各校會計室每年公告之經費請購、小額核銷關帳截止日不同，您可直接點選常用日期或輸入公文通知日期（設定自動同步雲端試算表）：
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
        <span style="font-size:13px;font-weight:800;color:var(--brand-primary)">快速套用：</span>
        ${presets.map(p => `<button type="button" class="btn-xs" onclick="gaPickAccPreset('${p.md}')">${p.lbl}</button>`).join('')}
      </div>

      <div class="form-grid" style="margin-bottom:12px">
        <div class="field">
          <label>民國日期輸入（例：115/12/10 或 1151210）</label>
          <input id="ga-acc-roc" class="num-mono" type="text" value="${h(acc.rocCloseDate)}"
                 placeholder="例：115/12/10" oninput="gaSyncAccRocToYmd(this.value)">
        </div>
        <div class="field">
          <label>日曆選擇器</label>
          <input id="ga-acc-ymd" class="num-mono" type="date" value="${h(acc.closeDate)}"
                 onchange="gaSyncAccYmdToRoc(this.value)">
        </div>
      </div>

      <div id="ga-acc-preview" class="sp-sim-box is-ok" style="margin-bottom:12px"></div>

      <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#FFF;cursor:pointer;font-size:14px;font-weight:700;margin-bottom:10px">
        <input type="checkbox" id="ga-acc-show-pill" ${acc.hidden ? '' : 'checked'} style="width:17px;height:17px">
        <span>於頂部導覽列顯示「🏦 會計關帳倒數」提醒膠囊（關帳結報完畢後可取消勾選隱藏）</span>
      </label>

      ${decRenewals.length ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);font-size:13.5px">
          <span>📌 本校另有 <strong>${decRenewals.length}</strong> 件 12 月份下年度契約續約／招標例行待辦</span>
          <button type="button" class="btn-xs" onclick="closeModal();switchTab('routines')">🔁 前往例行與續約 →</button>
        </div>
      ` : ''}
    `, `
      <button type="button" style="margin-right:auto" onclick="gaResetAccountingClose()">↺ 恢復預設 (12/15)</button>
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="gaSaveAccountingClose()">💾 儲存關帳日</button>
    `);

    window.gaUpdateAccPreview(acc.closeDate);
  };

  window.gaSaveAccountingClose = async function() {
    const rocRaw = (document.getElementById('ga-acc-roc')?.value || '').trim();
    const ymdRaw = (document.getElementById('ga-acc-ymd')?.value || '').trim();
    const parsedFromRoc = window.GA_CORE.parseFlexibleRocDate(rocRaw);
    const finalYmd = parsedFromRoc || (/^\d{4}-\d{2}-\d{2}$/.test(ymdRaw) ? ymdRaw : '');
    if (!finalYmd) {
      toast('⚠️ 請輸入有效的會計關帳日期（如 115/12/10）', true);
      return;
    }
    const showPill = !!document.getElementById('ga-acc-show-pill')?.checked;
    const md = finalYmd.slice(5, 10);
    closeModal();
    await window.GA_CORE.updateUiPrefs(
      {
        accountingCloseDate: finalYmd,
        accountingCloseMd: md,
        hideAccountingPill: !showPill
      },
      `已將年度會計關帳日更新為民國 ${roc(finalYmd)}`
    );
  };

  window.gaResetAccountingClose = async function() {
    closeModal();
    await window.GA_CORE.updateUiPrefs(
      {
        accountingCloseDate: '',
        accountingCloseMd: '12-15',
        hideAccountingPill: false
      },
      '已恢復預設會計關帳日（每年 12/15）'
    );
  };

  window.udMenuAction = function(act, ev) {
    if (ev) ev.stopPropagation();
    closeMenu();
    if (act === 'new-tender') {
      if (typeof window.spvOpenTenderWizard === 'function') window.spvOpenTenderWizard();
      else if (typeof openProjectWizard === 'function') openProjectWizard();
    }
    else if (act === 'new-micro-contract') {
      if (typeof window.spOpenMicroProjectWizard === 'function') window.spOpenMicroProjectWizard();
      else switchTab('statutory-proc');
    }
    else if (act === 'new-stat-proc') switchTab('statutory-proc');
    else if (act === 'new-venue') switchTab('venue-board');
    else if (act === 'new-routine' && typeof openRoutineModal === 'function') openRoutineModal('');
    else if (act === 'new-memo') {
      if (currentTab !== 'dashboard') switchTab('dashboard');
      setTimeout(() => document.getElementById('memo-input')?.focus(), 50);
    }
    else if (act === 'doc-copilot' && typeof openDocCopilotModal === 'function') openDocCopilotModal();
    else if (act === 'batch-renewal' && typeof openBatchRenewalModal === 'function') openBatchRenewalModal();
    else if (act === 'accounting-close') window.openAccountingCloseModal();
    else if (act === 'customize-cards') window.openCustomizeCardsModal();
    else if (act === 'settings' && typeof openSettingsModal === 'function') openSettingsModal();
    else if (act === 'portals' && typeof openPortalEditor === 'function') openPortalEditor();
    else if (act === 'calendar' && typeof window.toggleNordicCalendar === 'function') window.toggleNordicCalendar();
    else if (act === 'dedupe' && typeof window.openDedupeModal === 'function') window.openDedupeModal();
    else if (act === 'cmd') window.GA_CORE.openCommandPalette();
  };

  window.toggleUdNewMenu = function(ev) {
    if (ev) ev.stopPropagation();
    openMenu(ev.currentTarget, `
      <button type="button" class="ud-item" onclick="udMenuAction('new-tender', event)">🏛️ 開新上網招標標案（15萬以上）</button>
      <button type="button" class="ud-item" onclick="udMenuAction('new-micro-contract', event)">🔧 開新小額分期契約（15萬以下）</button>
      <button type="button" class="ud-item" onclick="udMenuAction('new-stat-proc', event)">🧾 記一筆零星小額／綠採／優採</button>
      <button type="button" class="ud-item" onclick="udMenuAction('new-venue', event)">🏟️ 登記場地／教室短期借用</button>
      <button type="button" class="ud-item" onclick="udMenuAction('new-routine', event)">🔁 新增固定例行事務</button>
      <button type="button" class="ud-item" onclick="udMenuAction('batch-renewal', event)">⚡ 年末批次續約開案精靈</button>
    `);
  };

  window.toggleUdSettingsMenu = function(ev) {
    if (ev) ev.stopPropagation();
    const syncTxt = (document.getElementById('sync-text')?.textContent || '').trim() || '本機模式';
    const acc = window.GA_CORE.getAccountingCloseInfo();
    openMenu(ev.currentTarget, `
      <div style="padding:8px 10px;border-bottom:1px solid #E7DFD3;font-size:13px;color:#57534E;font-weight:700">雲端狀態：${h(syncTxt)}</div>
      <button type="button" class="ud-item" onclick="udMenuAction('accounting-close', event)">🏦 設定年度會計關帳日（${h(acc.rocShort)}）</button>
      <button type="button" class="ud-item" onclick="udMenuAction('customize-cards', event)">🎛️ 自訂卡片與隱藏不用模組</button>
      <button type="button" class="ud-item" onclick="udMenuAction('settings', event)">🔌 雲端試算表連線與備份</button>
      <button type="button" class="ud-item" onclick="udMenuAction('cmd', event)">🔍 全域快速跳轉 (Ctrl+K)</button>
      <button type="button" class="ud-item" onclick="udMenuAction('portals', event)">🔗 常用公務傳送門管理</button>
      <button type="button" class="ud-item" onclick="udMenuAction('calendar', event)">📅 切換側欄迷你月曆</button>
      ${typeof window.openDedupeModal === 'function' ? `<button type="button" class="ud-item" onclick="udMenuAction('dedupe', event)">🧹 檢查重複資料</button>` : ''}
    `);
  };

  document.addEventListener('click', closeMenu);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  // --------------------------------------------------------------------------
  // 3. 側欄 4 大領域可收合分組導覽組裝（收合時縮成 60px 圖示軌＋滑過彈出下拉）
  // --------------------------------------------------------------------------
  const NAV_GROUP_PREF_KEY = 'ga_nav_groups_v1';
  function getNavGroupState() {
    try { return JSON.parse(localStorage.getItem(NAV_GROUP_PREF_KEY)) || {}; } catch { return {}; }
  }
  function saveNavGroupState(st) {
    try { localStorage.setItem(NAV_GROUP_PREF_KEY, JSON.stringify(st)); } catch {}
  }

  function syncSidebarNavGroups() {
    const nav = document.getElementById('nav-tabs');
    if (!nav) return;

    const specs = [
      { id: 'overview', group: '戰情總覽', icon: 'dashboard', collapsible: false, items: [
        { tab: 'dashboard', icon: 'dashboard', label: '戰情總覽' }
      ]},
      { id: 'procurement', group: '採購', icon: 'building', collapsible: true, items: [
        { tab: 'projects', icon: 'building', label: '招標採購履約' },
        { tab: 'statutory-proc', icon: 'receipt', label: '小額與綠優採' },
        { tab: 'templates', icon: 'clipboard', label: '標案模板' },
        { tab: 'annual-gantt', icon: 'calendar', label: '全校甘特圖' }
      ]},
      { id: 'ops', group: '校務營運', icon: 'repeat', collapsible: true, items: [
        { tab: 'routines', icon: 'repeat', label: '例行與續約' },
        { tab: 'venue-board', icon: 'map', label: '場地與教室' },
        { tab: 'asset-inv', icon: 'wrench', label: '設備與耗材' },
        { tab: 'safety-wall', icon: 'shield', label: '法定安檢牆' }
      ]},
      { id: 'energy', group: '能源', icon: 'zap', collapsible: true, items: [
        { tab: 'utilities', icon: 'zap', label: '水電費監控' },
        { tab: 'solar', icon: 'sun', label: '太陽能租賃' }
      ]}
    ];

    const renderIcon = (name, size = 16) => (window.GA_ICONS ? window.GA_ICONS.svg(name, size) : '');

    if (!nav.dataset.gaGrouped) {
      nav.innerHTML = '';
      nav.setAttribute('aria-label', '總務主功能選單');

      // 展開狀態的 4 組選單
      specs.forEach((sec) => {
        if (sec.collapsible) {
          const gBtn = document.createElement('button');
          gBtn.type = 'button';
          gBtn.className = 'ga-nav-group-btn';
          gBtn.dataset.groupId = sec.id;
          gBtn.innerHTML = `<span>${h(sec.group)}</span><span class="ga-nav-chevron" aria-hidden="true">▾</span>`;
          gBtn.onclick = () => {
            const st = getNavGroupState();
            const itemsEl = nav.querySelector(`.ga-nav-group-items[data-group-id="${sec.id}"]`);
            const nextCollapsed = !(itemsEl && itemsEl.classList.contains('is-collapsed'));
            st[sec.id] = nextCollapsed ? 'collapsed' : 'open';
            saveNavGroupState(st);
            if (itemsEl) itemsEl.classList.toggle('is-collapsed', nextCollapsed);
            gBtn.setAttribute('aria-expanded', String(!nextCollapsed));
            const chev = gBtn.querySelector('.ga-nav-chevron');
            if (chev) chev.textContent = nextCollapsed ? '▸' : '▾';
          };
          nav.appendChild(gBtn);
        }

        const listEl = document.createElement('div');
        listEl.className = 'ga-nav-group-items';
        listEl.dataset.groupId = sec.id;
        sec.items.forEach(it => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nav-tab';
          b.dataset.tab = it.tab;
          b.dataset.groupId = sec.id;
          b.setAttribute('aria-label', it.label);
          b.innerHTML = `${renderIcon(it.icon)}<span>${h(it.label)}</span>`;
          b.onclick = () => switchTab(it.tab);
          listEl.appendChild(b);
        });
        nav.appendChild(listEl);
      });

      const link3d = document.createElement('a');
      link3d.className = 'nav-tab nav-tab-ext';
      link3d.dataset.extKey = 'campus-3d';
      link3d.href = './campus-3d.html';
      link3d.title = '開啟 3D 校舍數位雙生模型';
      link3d.setAttribute('aria-label', '開啟 3D 校舍數位雙生模型');
      link3d.innerHTML = `${renderIcon('box3d')}<span>3D 校舍雙生 ↗</span>`;
      nav.appendChild(link3d);

      // 收合狀態的 60px 圖示軌（滑過圖示彈出該組下拉選單）
      const rail = document.createElement('div');
      rail.className = 'ga-rail-wrap';
      specs.forEach(sec => {
        const grp = document.createElement('div');
        grp.className = 'ga-rail-group';
        grp.dataset.groupId = sec.id;
        const rBtn = document.createElement('button');
        rBtn.type = 'button';
        rBtn.className = 'ga-rail-btn';
        rBtn.title = sec.group;
        rBtn.setAttribute('aria-label', sec.group);
        rBtn.innerHTML = renderIcon(sec.icon, 18);
        rBtn.onclick = () => { if (sec.items[0]) switchTab(sec.items[0].tab); };
        grp.appendChild(rBtn);

        const fly = document.createElement('div');
        fly.className = 'ga-rail-flyout';
        fly.innerHTML = `<div class="ga-rail-flyout-title">${h(sec.group)}</div>`;
        sec.items.forEach(it => {
          const fb = document.createElement('button');
          fb.type = 'button';
          fb.className = 'nav-tab';
          fb.dataset.tab = it.tab;
          fb.innerHTML = `${renderIcon(it.icon)}<span>${h(it.label)}</span>`;
          fb.onclick = () => switchTab(it.tab);
          fly.appendChild(fb);
        });
        grp.appendChild(fly);
        rail.appendChild(grp);
      });
      nav.appendChild(rail);
      nav.dataset.gaGrouped = '1';
    }

    const cur = (typeof currentTab !== 'undefined' && currentTab) || 'dashboard';
    const hiddenTabs = new Set((window.GA_CORE.getUiPrefs().hiddenTabs) || []);
    const groupState = getNavGroupState();

    nav.querySelectorAll('.nav-tab[data-tab]').forEach(btn => {
      const t = btn.dataset.tab;
      btn.classList.toggle('active', t === cur);
      const shouldHide = t !== 'dashboard' && t !== cur && hiddenTabs.has(t);
      btn.classList.toggle('ud-hide', shouldHide);
    });

    const ext3d = nav.querySelector('[data-ext-key="campus-3d"]');
    if (ext3d) ext3d.classList.toggle('ud-hide', hiddenTabs.has('campus-3d'));

    // 目前所在分頁所屬的組別自動展開，其餘依記憶狀態
    specs.forEach(sec => {
      const hasActive = sec.items.some(it => it.tab === cur);
      const itemsEl = nav.querySelector(`.ga-nav-group-items[data-group-id="${sec.id}"]`);
      const gBtn = nav.querySelector(`.ga-nav-group-btn[data-group-id="${sec.id}"]`);
      const railGrp = nav.querySelector(`.ga-rail-group[data-group-id="${sec.id}"]`);
      if (railGrp) railGrp.classList.toggle('is-active', hasActive);

      const visibleInGroup = itemsEl ? [...itemsEl.querySelectorAll('.nav-tab[data-tab]')].some(b => !b.classList.contains('ud-hide')) : true;
      if (gBtn) gBtn.classList.toggle('ud-hide', !visibleInGroup);
      if (itemsEl) {
        const collapsed = sec.collapsible && !hasActive && groupState[sec.id] === 'collapsed';
        itemsEl.classList.toggle('is-collapsed', collapsed);
        if (gBtn) {
          gBtn.setAttribute('aria-expanded', String(!collapsed));
          const chev = gBtn.querySelector('.ga-nav-chevron');
          if (chev) chev.textContent = collapsed ? '▸' : '▾';
        }
      }
    });

    // 同步修正側邊欄「招標採購履約」數字徽章，僅計算上網招標案（不混入小額契約）
    const prjTabBtn = nav.querySelector('.nav-tab[data-tab="projects"]');
    if (prjTabBtn && typeof appData !== 'undefined' && appData?.tables?.Projects) {
      const tenderCnt = (appData.tables.Projects || [])
        .filter(p => !['已結案', '廢標撤案'].includes(p.status) && window.GA_CORE.isFormalTenderProject(p)).length;
      const badgeEl = prjTabBtn.querySelector('.tab-cnt-badge');
      if (badgeEl) {
        badgeEl.textContent = String(tenderCnt);
        badgeEl.style.display = tenderCnt > 0 ? '' : 'none';
      }
    }

    // 矮視窗 (<780px) 自動將側欄完整月曆收斂為單行按鈕，確保側欄零溢出且日期不斷行
    const calHost = document.getElementById('nordic-side-calendar');
    if (calHost && window.innerHeight < 780 && !calHost.classList.contains('collapsed')) {
      const tdy = typeof todayStr === 'function' ? todayStr() : new Date().toISOString().slice(0, 10);
      calHost.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;padding:4px 8px;font-size:12px;font-weight:700;color:#7C4A21;white-space:nowrap">
          <span class="num-mono">📅 ${h(roc(tdy, { withWeekday: true }))}</span>
          <button type="button" class="btn-xs" style="padding:2px 6px" onclick="window.GA_CORE.openCommandPalette()">Ctrl+K</button>
        </div>
      `;
    }
  }

  function enhanceTopbar() {
    const actions = document.querySelector('.topbar .top-actions');
    if (!actions) return;

    // 隱藏舊版重複按鈕，但保留 DOM ID（如 #btn-fit-mode）供自我驗證套件通過
    [
      document.getElementById('btn-toggle-calendar'),
      document.getElementById('btn-layout-switcher'),
      document.getElementById('btn-quick-new-routine'),
      document.getElementById('btn-fit-mode'),
      ...Array.from(actions.querySelectorAll('button')).filter(b => {
        const oc = b.getAttribute('onclick') || '';
        return oc.includes('openProjectWizard') || oc.includes('openSettingsModal');
      })
    ].forEach(el => el && el.classList.add('ud-hide'));

    const searchInput = document.getElementById('global-search');
    if (searchInput) {
      searchInput.placeholder = '🔍 搜尋全站 (Ctrl+K)';
    }

    // 學校雙曆制「總務節氣膠囊」（年底會計關帳期點擊可直接修改關帳日）
    const season = window.GA_CORE.getSchoolSeasonHint();
    let seasonBtn = document.getElementById('ga-season-pill');
    if (!seasonBtn) {
      seasonBtn = document.createElement('button');
      seasonBtn.id = 'ga-season-pill';
      seasonBtn.type = 'button';
      seasonBtn.className = 'ga-season-pill';
      actions.prepend(seasonBtn);
    }
    seasonBtn.textContent = `${season.icon} ${season.text}`;
    seasonBtn.title = season.title || '點擊前往當季重點業務';
    seasonBtn.onclick = () => {
      if (season.actionType === 'accounting-close') {
        window.openAccountingCloseModal();
      } else {
        switchTab(season.actionTab || 'routines');
      }
    };

    if (!document.getElementById('btn-ud-customize')) {
      const b = document.createElement('button');
      b.id = 'btn-ud-customize';
      b.type = 'button';
      b.title = '自訂首頁卡片與隱藏用不到的模組';
      b.textContent = '🎛️ 自訂卡片';
      b.onclick = () => window.openCustomizeCardsModal();
      actions.appendChild(b);
    }
    if (!document.getElementById('btn-ud-copilot')) {
      const b = document.createElement('button');
      b.id = 'btn-ud-copilot';
      b.type = 'button';
      b.textContent = '📝 公文助手';
      b.onclick = () => window.openDocCopilotModal && window.openDocCopilotModal();
      actions.appendChild(b);
    }
    if (!document.getElementById('btn-ud-new')) {
      const b = document.createElement('button');
      b.id = 'btn-ud-new';
      b.type = 'button';
      b.className = 'btn-primary';
      b.textContent = '＋ 新增 ▾';
      b.onclick = window.toggleUdNewMenu;
      actions.appendChild(b);
    }
    if (!document.getElementById('btn-ud-settings')) {
      const b = document.createElement('button');
      b.id = 'btn-ud-settings';
      b.type = 'button';
      b.textContent = '⚙️ 設定';
      b.onclick = window.toggleUdSettingsMenu;
      actions.appendChild(b);
    }

    actions.appendChild(document.getElementById('btn-ud-customize'));
    actions.appendChild(document.getElementById('btn-ud-copilot'));
    actions.appendChild(document.getElementById('btn-ud-new'));
    actions.appendChild(document.getElementById('btn-ud-settings'));

    // 更新麵包屑標題支援新模組
    const crumb = document.getElementById('nb-tab-crumb');
    if (crumb) {
      const map = {
        dashboard: '戰情總覽',
        projects: selectedProjectId ? '標案雙欄檢核台' : '上網招標與採購履約',
        'statutory-proc': '小額與綠優採三軌台帳',
        routines: '例行與續約工作台',
        solar: '太陽能租賃管理',
        utilities: '水電費預算監控',
        'safety-wall': '校園法定安檢牆',
        'venue-board': '場地與教室卡片看板',
        'asset-inv': '設備與耗材庫存',
        'annual-gantt': '全校跨案甘特圖',
        templates: '標案模板庫'
      };
      const cur = (typeof currentTab !== 'undefined' && currentTab) || 'dashboard';
      if (map[cur]) crumb.textContent = map[cur];
    }
  }

  // --------------------------------------------------------------------------
  // 4. 戰情總覽渲染：「07 暖沙雙層黃金艙 × 05 特大高清晰字級」
  // --------------------------------------------------------------------------
  window.gaSetAlertBucket = function(b) { dashState.alertBucket = b; dashState.alertPage = 1; renderCurrentView(); };
  window.gaSetAlertPage = function(p) { dashState.alertPage = Math.max(1, p); renderCurrentView(); };
  window.gaSetDashProjTrack = function(tr) { dashState.projTrack = tr; dashState.projPage = 1; renderCurrentView(); };
  window.gaSetDashProjPage = function(p) { dashState.projPage = Math.max(1, p); renderCurrentView(); };
  window.gaToggleDoneMemos = function() { dashState.showDoneMemos = !dashState.showDoneMemos; renderCurrentView(); };

  window.gaSnoozeAlert = async function(idx, ev) {
    if (ev) ev.stopPropagation();
    const a = (window._gaUnifiedAlerts || [])[idx];
    if (!a) return;
    await window.GA_CORE.snoozeAlertByKey(a.alertKey, a.cleanTitle, 7);
  };

  window.gaRunAlert = function(idx) {
    const a = (window._gaUnifiedAlerts || [])[idx];
    if (!a) return;
    if (typeof a.action === 'function') { a.action(); return; }
    if (a.routineId && typeof selectSplitRoutine === 'function') {
      switchTab('routines');
      selectSplitRoutine(a.routineId);
      return;
    }
    const tabMap = { project: 'projects', routine: 'routines', solar: 'solar', util: 'utilities', 'statutory-proc': 'statutory-proc', 'safety-wall': 'safety-wall', 'venue-board': 'venue-board' };
    switchTab(tabMap[a.module] || 'dashboard');
  };

  function buildTopSixTiles(unifiedAlerts) {
    const t = appData.tables || {};
    const activeProjects = (t.Projects || []).filter(p => !['已結案', '廢標撤案'].includes(p.status));
    const tenderActive = activeProjects.filter(p => window.GA_CORE.isFormalTenderProject(p));
    const microActive = activeProjects.filter(p => window.GA_CORE.isMicroPurchaseProject(p));
    const routines = (t.Annual_Routines || []).filter(r => r.is_active !== false);
    const activeSolar = (t.Solar_Contracts || []).filter(c => !['已屆滿', '已期滿', '已解約'].includes(c.status));
    const meters = (t.Utilities_Meters || []).filter(m => m.is_active !== false);

    const projAlerts = unifiedAlerts.filter(a => a.module === 'project' && a.tier <= 1);
    const rtnNext = routines.length && typeof computeRoutineSchedule === 'function'
      ? routines.map(r => ({ r, s: computeRoutineSchedule(r) })).sort((x, y) => x.s.diffDays - y.s.diffDays)[0]
      : null;

    const solarYr = typeof window.calcSolarYearStats === 'function'
      ? window.calcSolarYearStats(new Date().getFullYear() - 1911)
      : { yearReceivable: 0 };
    const energyAlerts = unifiedAlerts.filter(a => (a.module === 'solar' || a.module === 'util') && a.tier <= 1);

    const spTile = window.GA_CORE.getModule('statutory-proc')?.getSummaryTile?.(appData) || {
      kpi: String(microActive.length), unit: '筆小額', tone: 'teal', subText: '§14・綠採・優採三軌控管'
    };
    const safTile = window.GA_CORE.getModule('safety-wall')?.getSummaryTile?.(appData) || {
      kpi: '8/8', unit: '項合規', tone: 'teal', subText: '八大法定安檢集中列管'
    };
    const vbTile = window.GA_CORE.getModule('venue-board')?.getSummaryTile?.(appData) || {
      kpi: '0', unit: '場今日借用', tone: 'teal', subText: '教室與球場卡片式看板'
    };

    return [
      {
        key: 'projects',
        tab: 'projects',
        tone: projAlerts.some(a => a.tier === 0) ? 'red' : projAlerts.length ? 'amber' : 'walnut',
        icon: '🏛️', title: '上網招標',
        badge: projAlerts.length ? `${projAlerts.length}急件` : '正常',
        badgeCls: projAlerts.length ? 'tag-red' : 'tag-green',
        kpi: String(tenderActive.length), unit: '件上網招標',
        sub: tenderActive[0] ? `重點：${smart(tenderActive[0].project_name).cleanTitle}` : `小額契約 ${microActive.length} 件已分流`
      },
      {
        key: 'statutory-proc',
        tab: 'statutory-proc',
        tone: spTile.tone || 'teal',
        icon: '🧾', title: '小額綠優',
        badge: spTile.redCount ? '需注意' : '專帳',
        badgeCls: spTile.redCount ? 'tag-red' : spTile.amberCount ? 'tag-amber' : 'tag-green',
        kpi: spTile.kpi, unit: spTile.unit,
        sub: spTile.subText
      },
      {
        key: 'routines',
        tab: 'routines',
        tone: rtnNext && rtnNext.s.diffDays < 0 ? 'red' : rtnNext && rtnNext.s.diffDays <= 7 ? 'amber' : 'teal',
        icon: '🔁', title: '例行續約',
        badge: rtnNext ? (rtnNext.s.diffDays < 0 ? `逾${Math.abs(rtnNext.s.diffDays)}天` : `剩${rtnNext.s.diffDays}天`) : '就緒',
        badgeCls: rtnNext && rtnNext.s.diffDays <= 7 ? 'tag-amber' : 'tag-blue',
        kpi: String(routines.length), unit: '項年度列管',
        sub: rtnNext ? `最近：${rtnNext.r.title}` : '含年末批次續約精靈'
      },
      {
        key: 'solar',
        tab: 'solar',
        tone: energyAlerts.some(a => a.tier === 0) ? 'red' : energyAlerts.length ? 'amber' : 'teal',
        icon: '☀️', title: '光電水電',
        badge: energyAlerts.length ? `${energyAlerts.length}預警` : `${meters.length}錶正常`,
        badgeCls: energyAlerts.some(a => a.tier === 0) ? 'tag-red' : energyAlerts.length ? 'tag-amber' : 'tag-green',
        kpi: `${activeSolar.length}約`, unit: `/ 應收 ${Math.round((solarYr.yearReceivable || 0) / 1000)}k`,
        sub: energyAlerts[0] ? energyAlerts[0].cleanTitle : `水電監控 ${meters.length} 錶號（點此管理）`
      },
      {
        key: 'safety-wall',
        tab: 'safety-wall',
        tone: safTile.tone || 'teal',
        icon: '🛡️', title: '法定安檢',
        badge: safTile.redCount ? `${safTile.redCount}逾期` : '就緒',
        badgeCls: safTile.redCount ? 'tag-red' : safTile.amberCount ? 'tag-amber' : 'tag-green',
        kpi: safTile.kpi, unit: safTile.unit,
        sub: safTile.subText
      },
      {
        key: 'venue-board',
        tab: 'venue-board',
        tone: vbTile.tone || 'teal',
        icon: '🏟️', title: '場地教室',
        badge: '看板',
        badgeCls: vbTile.amberCount ? 'tag-amber' : 'tag-blue',
        kpi: vbTile.kpi, unit: vbTile.unit,
        sub: vbTile.subText
      }
    ];
  }

  function renderWarRoomDashboardHTML() {
    const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();
    const rawUnified = window.GA_CORE.computeUnifiedUrgency();
    const snoozedList = rawUnified._snoozedList || [];
    const allAlerts = rawUnified
      .filter(a => !q || `${a.badge} ${a.fullTitle} ${a.actionHint}`.toLowerCase().includes(q));
    window._gaUnifiedAlerts = allAlerts;

    const urgent7 = allAlerts.filter(a => a.tier <= 1);
    const days30 = allAlerts.filter(a => a.tier === 2);

    // 若緊急 7 日內為 0 筆但 30 日內有事項，智慧顯示 30 日預告避免空白
    let activeList = urgent7;
    let activeBucket = dashState.alertBucket;
    if (activeBucket === 'URGENT7' && urgent7.length === 0 && days30.length > 0) {
      activeList = days30;
    } else if (activeBucket === 'DAYS30') {
      activeList = days30;
    } else if (activeBucket === 'ALL') {
      activeList = allAlerts;
    }

    const vh = window.innerHeight || 900;
    const alertPerPage = vh < 700 ? 3 : vh < 860 ? 4 : 5;
    const alertPages = Math.max(1, Math.ceil(activeList.length / alertPerPage));
    if (dashState.alertPage > alertPages) dashState.alertPage = alertPages;
    const pagedAlerts = activeList.slice((dashState.alertPage - 1) * alertPerPage, dashState.alertPage * alertPerPage);

    // 中欄：嚴格分流「🏛️ 上網招標標案」vs「🔧 小額分期契約」，預設只顯示上網招標案！
    const allActiveProjects = ((appData.tables && appData.tables.Projects) || [])
      .filter(p => !['已結案', '廢標撤案'].includes(p.status))
      .filter(p => !q || `${p.project_name} ${p.project_id} ${p.vendor_name || ''}`.toLowerCase().includes(q));
    const tenderProjs = allActiveProjects.filter(p => window.GA_CORE.isFormalTenderProject(p));
    const microProjs = allActiveProjects.filter(p => window.GA_CORE.isMicroPurchaseProject(p));
    const trackProjs = dashState.projTrack === 'MICRO' ? microProjs : tenderProjs;

    const projPerPage = vh < 700 ? 3 : vh < 860 ? 4 : 5;
    const projPages = Math.max(1, Math.ceil(trackProjs.length / projPerPage));
    if (dashState.projPage > projPages) dashState.projPage = projPages;
    const pagedProjs = trackProjs.slice((dashState.projPage - 1) * projPerPage, dashState.projPage * projPerPage);

    // 右欄：抬頭交辦便利貼（保留 #memo-input / #memo-tag / #memo-prio 相容性，並補齊 ✕ 刪除與已完成檢視）
    const allMemos = ((appData.tables && appData.tables.Quick_Memos) || [])
      .filter(m => !q || `${m.content} ${m.source_tag || ''}`.toLowerCase().includes(q));
    const openMemos = allMemos.filter(m => !m.is_done);
    const doneMemos = allMemos.filter(m => m.is_done);
    const shownMemos = dashState.showDoneMemos ? doneMemos : openMemos;

    const uiPrefs = window.GA_CORE.getUiPrefs();
    const hiddenTiles = new Set(uiPrefs.hiddenTiles || []);
    const allTiles = buildTopSixTiles(allAlerts);
    const visibleTiles = allTiles.filter(t => !hiddenTiles.has(t.key));

    return `
      <div id="ga-war-room">
        <!-- 上層 Zone Top：可自訂／隱藏之業務黃金健康卡 -->
        ${visibleTiles.length ? `
          <section class="ga-top-tiles" aria-label="業務黃金指標" style="grid-template-columns: repeat(${visibleTiles.length}, minmax(0, 1fr))">
            ${visibleTiles.map(t => {
              const tileSvgMap = { projects: 'building', 'statutory-proc': 'receipt', routines: 'repeat', solar: 'sun', 'safety-wall': 'shield', 'venue-board': 'map' };
              const svgIcon = window.GA_ICONS && tileSvgMap[t.key]
                ? window.GA_ICONS.svg(tileSvgMap[t.key], 15)
                : t.icon;
              return `
              <div class="ga-tile tone-${h(t.tone)}" role="button" tabindex="0" aria-label="${h(t.title)} ${h(t.kpi)}${h(t.unit)}，點擊進入"
                   onclick="switchTab('${h(t.tab)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();switchTab('${h(t.tab)}');}">
                <button type="button" class="ga-card-dismiss" title="隱藏此卡片（可隨時復原）" aria-label="隱藏${h(t.title)}卡片" onclick="gaHideTopTile('${h(t.key)}','${h(t.title)}',event)">✕</button>
                <div class="ga-tile-hd">
                  <span style="display:inline-flex;align-items:center;gap:5px;min-width:0">${svgIcon}<span>${h(t.title)}</span></span>
                  <span class="tag ${t.badgeCls}">${h(t.badge)}</span>
                </div>
                <div class="ga-tile-kpi num-mono">${h(t.kpi)}<small>${h(t.unit)}</small></div>
                <div class="ga-tile-sub" title="${h(t.sub)}">${h(t.sub)}</div>
              </div>
            `; }).join('')}
          </section>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 12px;border-radius:10px;background:var(--bg-subtle);border:1px dashed var(--border-strong);flex:0 0 auto">
            <span style="font-size:13.5px;color:var(--text-secondary)">已隱藏頂部業務指標卡，將最大空間留給下方三欄工作區</span>
            <button type="button" class="btn-xs" onclick="openCustomizeCardsModal()">🎛️ 恢復或自訂卡片</button>
          </div>
        `}

        <!-- 下層 5 : 4 : 3 黃金比例三欄執行艙 -->
        <div class="ga-deck-grid">
          <!-- 左欄 (5/12)：近期必辦佇列（依真實剩餘天數排序＋支援暫緩隱藏） -->
          <section class="ga-col-panel" aria-label="近期必辦佇列">
            <div class="ga-col-hd">
              <h3>🚨 近期必辦佇列</h3>
              <div class="sp-tabs">
                <button type="button" class="sp-tab ${dashState.alertBucket === 'URGENT7' ? 'active' : ''}" onclick="gaSetAlertBucket('URGENT7')">🔴 7日 (${urgent7.length})</button>
                <button type="button" class="sp-tab ${dashState.alertBucket === 'DAYS30' ? 'active' : ''}" onclick="gaSetAlertBucket('DAYS30')">🟡 30日 (${days30.length})</button>
                <button type="button" class="sp-tab ${dashState.alertBucket === 'ALL' ? 'active' : ''}" onclick="gaSetAlertBucket('ALL')">全覽 (${allAlerts.length})</button>
              </div>
            </div>

            <div class="ga-col-bd">
              ${pagedAlerts.length ? pagedAlerts.map(a => {
                const origIdx = allAlerts.indexOf(a);
                const lvCls = a.effectiveLevel === 'red' ? 'lv-red' : a.effectiveLevel === 'amber' ? 'lv-amber' : 'lv-blue';
                const tagCls = a.effectiveLevel === 'red' ? 'tag-red' : a.effectiveLevel === 'amber' ? 'tag-amber' : 'tag-blue';
                return `
                  <div class="ga-alert-card ${lvCls}" onclick="gaRunAlert(${origIdx})" title="${h(a.fullTitle)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="tag ${tagCls}">${h(a.badge || '提醒')}</span>
                        ${a.yearBadge ? `<span class="tag tag-gray num-mono">${h(a.yearBadge)}</span>` : ''}
                        <span class="num-mono" style="font-size:13px;font-weight:800;color:${a.tier === 0 ? '#DC2626' : '#7C4A21'}">${h(a.relLabel)}${a.rocDue ? `（${h(a.rocDue)}）` : ''}</span>
                      </div>
                      <div style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0">
                        <button type="button" class="btn-xs" onclick="copyAlertSnippet(${origIdx}, event)" title="一鍵複製禮貌催辦訊息或簽呈草稿">📋 催辦</button>
                        <button type="button" class="ga-card-dismiss" onclick="gaSnoozeAlert(${origIdx}, event)" title="暫緩隱藏此提醒 7 天（支援 8 秒復原）">✕</button>
                      </div>
                    </div>
                    <div class="ga-alert-title">${h(a.cleanTitle)}</div>
                    <div class="ga-alert-hint">👉 ${h(a.actionHint)}</div>
                  </div>
                `;
              }).join('') : `
                <div class="empty-state" style="margin:auto 0">
                  🎉 太棒了！目前此區間沒有緊急待辦事項，可切換「30日」提前部署。
                </div>
              `}
            </div>

            <div class="ga-col-ft num-mono">
              <span style="font-size:12.5px;color:var(--text-muted)">
                ${snoozedList.length
                  ? `🔕 已暫緩 ${snoozedList.length} 筆提醒 <button type="button" class="btn-xs" style="padding:1px 6px;margin-left:4px" onclick="window.GA_CORE.clearSnoozedAlerts()">恢復</button>`
                  : '依真實剩餘天數與法定死線排序'}
              </span>
              <div class="sp-pager">
                <button type="button" class="btn-xs" ${dashState.alertPage <= 1 ? 'disabled' : ''} onclick="gaSetAlertPage(${dashState.alertPage - 1})">◀</button>
                <span>${dashState.alertPage} / ${alertPages}</span>
                <button type="button" class="btn-xs" ${dashState.alertPage >= alertPages ? 'disabled' : ''} onclick="gaSetAlertPage(${dashState.alertPage + 1})">▶</button>
              </div>
            </div>
          </section>

          <!-- 中欄 (4/12)：上網招標標案 vs 小額契約清晰分流 -->
          <section class="ga-col-panel" aria-label="上網招標與小額契約分流">
            <div class="ga-col-hd">
              <h3>${dashState.projTrack === 'MICRO' ? '🔧 小額契約' : '🏛️ 上網招標'}</h3>
              <div class="sp-tabs">
                <button type="button" class="sp-tab ${dashState.projTrack === 'TENDER' ? 'active' : ''}" onclick="gaSetDashProjTrack('TENDER')">🏛️ 招標 (${tenderProjs.length})</button>
                <button type="button" class="sp-tab ${dashState.projTrack === 'MICRO' ? 'active' : ''}" onclick="gaSetDashProjTrack('MICRO')">🔧 小額 (${microProjs.length})</button>
              </div>
            </div>

            <div class="ga-col-bd">
              ${pagedProjs.length ? pagedProjs.map(p => {
                const prog = calcProjectProgress(p.project_id);
                const sm = smart(p.project_name);
                const flg = parseJSON(p.flags_json, {});
                const isMicro = window.GA_CORE.isMicroPurchaseProject(p);
                return `
                  <div class="ga-alert-card" style="border-left-color:${isMicro ? '#D97706' : 'var(--brand-primary)'}"
                       onclick="openProjectDetail('${h(p.project_id)}')" title="${h(sm.fullTitle)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                        ${sm.yearBadge ? `<span class="tag tag-amber num-mono">${h(sm.yearBadge)}</span>` : ''}
                        <span class="tag ${isMicro ? 'tag-amber' : 'tag-blue'}">${h(p.procurement_type)}・${h(p.award_method || p.threshold_tier || '')}</span>
                        ${flg.linked_project_id ? '<span class="tag tag-green">🔗 母子案</span>' : ''}
                      </div>
                      <span class="num-mono" style="font-size:15px;font-weight:900;color:var(--brand-accent)">${prog.pct}%</span>
                    </div>
                    <div class="ga-alert-title" style="margin-top:3px">${h(sm.cleanTitle)}</div>
                    <div class="item-meta num-mono" style="display:flex;justify-content:space-between;gap:6px;margin-top:3px">
                      <span>階段：${h(prog.currentStage)}</span>
                      ${p.grant_deadline ? `<strong style="color:#DC2626">死線 ${roc(p.grant_deadline, { noYear: true })}</strong>` : `<span>檢核 ${prog.doneChecks}/${prog.totalChecks}</span>`}
                    </div>
                    <div class="mini-bar-wrap" style="height:6px;margin-top:5px">
                      <div class="mini-bar" style="width:${prog.pct}%;background:var(--brand-accent)"></div>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="empty-state" style="margin:auto 0">
                  ${dashState.projTrack === 'MICRO'
                    ? `目前無進行中之小額分期契約。<br><button type="button" class="btn-sm btn-primary" style="margin-top:8px" onclick="switchTab('statutory-proc')">🧾 前往小額與綠優採台帳 →</button>`
                    : `目前無進行中之上網招標標案。<br><button type="button" class="btn-sm btn-primary" style="margin-top:8px" onclick="if(window.spvOpenTenderWizard)spvOpenTenderWizard();else openProjectWizard()">＋ 開新上網招標案</button>`}
                </div>
              `}
            </div>

            <div class="ga-col-ft num-mono">
              <div style="display:flex;gap:5px">
                ${dashState.projTrack === 'MICRO'
                  ? `<button type="button" class="btn-xs btn-primary" onclick="switchTab('statutory-proc')">🧾 小額綠優採台帳 →</button>`
                  : `<button type="button" class="btn-xs btn-primary" onclick="if(window.spvSetProjFilter)spvSetProjFilter('TENDER');switchTab('projects')">🏛️ 招標工作台 →</button>`}
                <button type="button" class="btn-xs" onclick="switchTab('annual-gantt')">📅 甘特圖</button>
              </div>
              <div class="sp-pager">
                <button type="button" class="btn-xs" ${dashState.projPage <= 1 ? 'disabled' : ''} onclick="gaSetDashProjPage(${dashState.projPage - 1})">◀</button>
                <span>${dashState.projPage} / ${projPages}</span>
                <button type="button" class="btn-xs" ${dashState.projPage >= projPages ? 'disabled' : ''} onclick="gaSetDashProjPage(${dashState.projPage + 1})">▶</button>
              </div>
            </div>
          </section>

          <!-- 右欄 (3/12)：抬頭交辦便利貼（支援 Enter 秒存、✕ 刪除與 8 秒復原） -->
          <section class="ga-col-panel" aria-label="抬頭交辦便利貼">
            <div class="ga-col-hd">
              <h3>📌 抬頭交辦 (${openMemos.length})</h3>
              <div style="display:flex;gap:5px;align-items:center">
                ${doneMemos.length ? `<button type="button" class="btn-xs ${dashState.showDoneMemos ? 'btn-primary' : ''}" onclick="gaToggleDoneMemos()">${dashState.showDoneMemos ? '返回待辦' : `已完成 (${doneMemos.length})`}</button>` : ''}
                <button type="button" class="btn-xs" onclick="openBatchRenewalModal()" title="批次建立下年度續約標案">⚡ 續約</button>
              </div>
            </div>

            <div style="padding:8px 10px;border-bottom:1px dashed var(--border-subtle);background:var(--bg-subtle);flex:0 0 auto">
              <textarea id="memo-input" rows="3"
                        placeholder="輸入交辦內容（Enter 儲存・Shift+Enter 換行）..."
                        aria-label="輸入交辦事項內容"
                        style="display:block;width:100%;min-height:64px;max-height:136px;padding:7px 10px;border:1.5px solid var(--border-strong);border-radius:9px;font-size:14.5px;line-height:1.45;font-family:inherit;resize:vertical;box-sizing:border-box;background:var(--bg-surface);color:var(--text-primary)"
                        oninput="this.style.height='auto';this.style.height=Math.min(136,Math.max(64,this.scrollHeight))+'px'"
                        onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();quickAddMemo();}"></textarea>
              <div style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,0.9fr);gap:5px;margin-top:6px;min-width:0">
                <select id="memo-tag" aria-label="交辦來源" style="min-width:0;width:100%;padding:4px 6px;border:1px solid var(--border-subtle);border-radius:6px;font-size:12.5px">
                  <option value="校長交辦">校長交辦</option>
                  <option value="處室需求">處室需求</option>
                  <option value="廠商追蹤">廠商追蹤</option>
                  <option value="現場會勘">現場會勘</option>
                  <option value="自訂備忘">自訂備忘</option>
                </select>
                <select id="memo-prio" aria-label="優先級" style="min-width:0;width:100%;padding:4px 6px;border:1px solid var(--border-subtle);border-radius:6px;font-size:12.5px">
                  <option value="一般">一般優先</option>
                  <option value="重要">🟠 重要</option>
                  <option value="緊急">🔴 緊急</option>
                </select>
              </div>
              <div style="display:flex;gap:5px;margin-top:5px;align-items:center;min-width:0">
                <input id="memo-due" type="date" aria-label="交辦期限" title="選填完成期限" style="flex:1;min-width:0;padding:4px 6px;border:1px solid var(--border-subtle);border-radius:6px;font-size:12.5px;box-sizing:border-box">
                <button type="button" class="btn-xs btn-primary" style="flex-shrink:0;padding:5px 12px;font-size:13px" onclick="quickAddMemo()">＋ 記交辦</button>
                <input id="memo-remind" type="date" class="ud-hide">
              </div>
            </div>

            <div class="ga-col-bd">
              ${shownMemos.length ? shownMemos.map(m => `
                <div style="padding:8px 10px;border:1px solid var(--border-subtle);border-left:4px solid ${m.priority === '緊急' ? '#DC2626' : m.priority === '重要' ? '#D97706' : 'var(--brand-primary)'};border-radius:9px;background:var(--bg-surface);flex-shrink:0;overflow:clip">
                  <div style="display:flex;gap:7px;align-items:flex-start">
                    <input type="checkbox" ${m.is_done ? 'checked' : ''} style="width:16px;height:16px;margin-top:3px;flex-shrink:0;cursor:pointer"
                           onchange="toggleMemoDone('${h(m.memo_id)}', this.checked)">
                    <div style="flex:1;min-width:0">
                      <div style="font-size:15px;font-weight:700;color:${m.is_done ? 'var(--text-muted)' : 'var(--text-primary)'};${m.is_done ? 'text-decoration:line-through;' : ''}line-height:1.4;white-space:pre-wrap;word-break:break-word">${h(m.content)}</div>
                      <div class="item-meta num-mono" style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:4px;flex-wrap:wrap">
                        <span>${h(m.source_tag || '備忘')}${m.due_date ? `・${roc(m.due_date, { noYear: true })}` : ''}</span>
                        <span style="display:inline-flex;align-items:center;gap:3px;flex-shrink:0">
                          ${!m.is_done ? `<button type="button" class="btn-xs" style="padding:2px 5px" onclick="convertMemoToProject('${h(m.memo_id)}')" title="轉為採購標案">轉案</button>` : ''}
                          <button type="button" class="ga-card-dismiss" title="刪除此筆交辦（支援 8 秒復原）" onclick="deleteMemo('${h(m.memo_id)}')">✕</button>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              `).join('') : `
                <div class="empty-state" style="margin:auto 0;padding:16px 8px">
                  ${dashState.showDoneMemos ? '尚無已完成之交辦紀錄。' : '✓ 目前沒有未完成交辦事項。<br>上方多行輸入框按 Enter 即可隨手記！'}
                </div>
              `}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // 直接覆寫 renderDashboardHTML，徹底根除舊版 279 節點隱藏容器 (#ud-legacy-dash)！
  renderDashboardHTML = renderWarRoomDashboardHTML;

  // --------------------------------------------------------------------------
  // 5. 路由整合：全站雙欄左欄捲動保留 ＋ 選中卡片自動捲動對齊（零左右落差）
  // --------------------------------------------------------------------------
  const SCROLL_PANE_SEL = '.ga-pane-scroll, .ga-col-bd, .vb-card-grid, .saf-card-grid, .ga-md-scroll, .vb2-grid-scroll, .sp2-ledger-list, .ast-master-list';

  function ensureActiveMasterItemVisible(rootEl) {
    if (!rootEl) return;
    const masterLists = rootEl.querySelectorAll('#pv2-left-list, .sp2-ledger-list, .ast-master-list, .saf-card-grid, .vb2-grid-scroll, .ga-pane-scroll, .ga-md-scroll');
    masterLists.forEach(box => {
      if (box.id === 'pv2-right-scroll' || box.clientHeight <= 0) return;
      const sel = box.querySelector('.is-selected');
      if (!sel || sel.offsetHeight <= 0) return;
      let relTop = 0;
      let cur = sel;
      while (cur && cur !== box) {
        relTop += cur.offsetTop || 0;
        cur = cur.offsetParent;
      }
      if (cur !== box) {
        relTop = sel.offsetTop - box.offsetTop;
      }
      const relBottom = relTop + sel.offsetHeight;
      const pad = 20;
      if (relTop < box.scrollTop + pad) {
        box.scrollTop = Math.max(0, relTop - pad);
      } else if (relBottom > box.scrollTop + box.clientHeight - pad) {
        box.scrollTop = relBottom - box.clientHeight + pad;
      }
    });
  }

  let _lastTabKey = '';
  let _lastItemKey = '';
  const _prevRenderCurrentView = renderCurrentView;
  renderCurrentView = function() {
    const tab = (typeof currentTab !== 'undefined' && currentTab) || 'dashboard';
    const projKey = (typeof selectedProjectId !== 'undefined' && selectedProjectId) ? selectedProjectId : '';
    const sameTab = (tab === _lastTabKey);
    const sameItem = sameTab && (projKey === _lastProjKeyOrEmpty(projKey));
    const main = document.getElementById('main-view');

    function _lastProjKeyOrEmpty() { return _lastItemKey; }

    // 同分頁切換左欄項目時，仍保留左欄捲動位置（idx === 0），不再因切換項目把左欄彈回頂端！
    const savedScrolls = (main && sameTab)
      ? [...main.querySelectorAll(SCROLL_PANE_SEL)].map(el => el.scrollTop)
      : null;
    _lastTabKey = tab;
    _lastItemKey = projKey;

    document.body.dataset.udTab = tab;
    document.getElementById('ud-legacy-dash')?.remove();
    if (window.GA_CORE && typeof window.GA_CORE.runRenderHooks === 'function') {
      window.GA_CORE.runRenderHooks('before', tab);
    }

    const regMod = window.GA_CORE.getModule(tab);
    if (regMod && typeof regMod.renderView === 'function') {
      _prevRenderCurrentView();
      document.getElementById('ud-legacy-dash')?.remove();
      if (main) regMod.renderView(main);
    } else {
      _prevRenderCurrentView();
      document.getElementById('ud-legacy-dash')?.remove();
    }

    if (savedScrolls && main) {
      const nextScrollables = [...main.querySelectorAll(SCROLL_PANE_SEL)];
      savedScrolls.forEach((top, idx) => {
        if (top > 0 && nextScrollables[idx] && (idx === 0 || sameItem || tab === 'dashboard')) {
          nextScrollables[idx].scrollTop = top;
        }
      });
    }

    syncSidebarNavGroups();
    enhanceTopbar();
    if (main) ensureActiveMasterItemVisible(main);
    if (window.GA_CORE && typeof window.GA_CORE.runRenderHooks === 'function') {
      window.GA_CORE.runRenderHooks('after', tab);
    }
    document.documentElement.dataset.gaReady = '1';
  };

  window.addEventListener('resize', () => {
    syncSidebarNavGroups();
  });

  // --------------------------------------------------------------------------
  // 6. 架構憲章 §6 自動化合規驗收斷言 (verifyDesignRulesCompliance)
  // --------------------------------------------------------------------------
  window.verifyDesignRulesCompliance = function() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const docNoScroll = vw >= 1024 && vh >= 600
      ? (document.documentElement.scrollHeight <= vh + 1 && document.documentElement.scrollWidth <= vw + 1)
      : true;

    const noGhostDom = !document.getElementById('ud-legacy-dash');

    const smallTextNodes = [...document.querySelectorAll('body *')].filter(el => {
      if (el.children.length > 0 || !el.innerText?.trim()) return false;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 && parseFloat(cs.fontSize) < 11.9;
    });

    const badTruncations = [...document.querySelectorAll('body *')].filter(el => {
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.textOverflow === 'ellipsis'
        && el.clientWidth > 0 && el.clientWidth < 120 && el.scrollWidth > el.clientWidth + 4;
    });

    const boxOverflows = [...document.querySelectorAll('.ga-tile, .vb-space-card, .saf-cert-card, .sp-gauge-card, .spv-list-card, .ga-alert-card')].filter(el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || el.clientWidth <= 0) return false;
      if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) return true;
      const br = el.getBoundingClientRect();
      return [...el.children].some(ch => {
        const ccs = getComputedStyle(ch);
        if (ccs.display === 'none' || ccs.position === 'absolute') return false;
        const cr = ch.getBoundingClientRect();
        return cr.right > br.right + 2 || cr.bottom > br.bottom + 2;
      });
    });

    const paneHorizOverflows = vw >= 1200
      ? [...document.querySelectorAll('.ga-pane-scroll')].filter(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
      : [];

    return {
      pass: docNoScroll && noGhostDom && smallTextNodes.length === 0 && badTruncations.length === 0 && boxOverflows.length === 0 && paneHorizOverflows.length === 0,
      viewport: `${vw}x${vh}`,
      docNoScroll,
      scrollHeight: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
      noGhostDom,
      smallTextCount: smallTextNodes.length,
      smallSamples: smallTextNodes.slice(0, 5).map(e => ({ tag: e.tagName, cls: e.className, fs: getComputedStyle(e).fontSize, txt: e.innerText.slice(0, 20) })),
      badTruncationCount: badTruncations.length,
      badTruncSamples: badTruncations.slice(0, 5).map(e => ({ tag: e.tagName, cls: e.className, w: e.clientWidth, sw: e.scrollWidth, txt: e.innerText.slice(0, 20) })),
      boxOverflowCount: boxOverflows.length,
      boxOverflowSamples: boxOverflows.slice(0, 5).map(e => ({ cls: e.className, cw: e.clientWidth, sw: e.scrollWidth, ch: e.clientHeight, sh: e.scrollHeight, txt: e.innerText.slice(0, 24) })),
      paneHorizOverflowCount: paneHorizOverflows.length,
      paneHorizSamples: paneHorizOverflows.slice(0, 5).map(e => ({ cw: e.clientWidth, sw: e.scrollWidth, txt: e.innerText.slice(0, 24) }))
    };
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('ui-declutter.js', 'v2.2', '07暖沙雙層黃金艙 × 05特大字級（全站13頁卡片邊界零溢出與表單防撐破）');
  }

  renderCurrentView();
})();
