/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【模組 F5】場地與教室 10 節次雙視圖借用看板
 * File: src/modules/venues-v2.js
 * 遵循規範：UI_DESIGN_RULES.md §0–§7（100dvh 零外層捲動、純民國年、字級 >= 12px、@layer modules）
 *
 * 核心能力：
 * 1. 可自訂學校 10 節次時間模型（內建國小 40 分鐘／國中 45 分鐘範本，雲端儲存於 Venue_Rules，
 *    並自動將舊版僅有 start_time / end_time 之借用紀錄依時間重疊對映至 10 節次格）
 * 2. 雙視圖模式（📅 單日全場地格 ↔ 🗓️ 單場地週檢視），表頭 sticky、表身內部捲動、零外層捲軸
 * 3. 點擊空閒格即於右欄預帶「場地、日期、起始～連續結束節次（自動換算起迄時間）」，存檔支援 8 秒 Undo
 * 4. 嚴格兩級衝突防呆（/grill-me F4）：
 *    - 第一級 🚧 工程施工／管制鎖場：連動進行中工程標案與手動鎖場，紅底橫幅阻擋且儲存鈕強制 disabled
 *    - 第二級 ⚠️ 一般時段重疊衝突：紅框逐筆列出衝突單位、事由與時段，須勾選確認共用方塊始解鎖存檔
 * ============================================================================
 */
(function initVenuesV2() {
  const store = window.GA_V2 && window.GA_V2.store;
  const domain = window.GA_V2 && window.GA_V2.domain;
  const registry = window.GA_V2 && window.GA_V2.registry;
  if (!store || !domain || !registry) return;

  const TABLE_BOOKINGS = 'Venue_Bookings';
  const TABLE_SPACES   = 'Venue_Spaces';
  const TABLE_RULES    = 'Venue_Rules';
  const TABLE_META     = 'Venue_Meta';

  const PERIOD_RULE_ID = 'PERIOD_SCHEDULE';
  const FEE_RULE_ID    = 'MAIN_RULES';
  const META_MAIN_ID   = 'MAIN';
  const META_LOCK_ID   = 'MANUAL_LOCKS';

  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

  // 既有 F5 預設全校 15 處場地與專科／普通教室清單（完整保留空間代碼、3D 錨點與工程關鍵字）
  const DEFAULT_SPACES = [
    { id: 'SP-GYM',    spatial_code: 'FAC-COURT',   spatial_aliases: ['FAC-COURT', 'SP-GYM'],     name: 'D4 風雨球場',       floor: '戶外館',  category: '戶外與球場',    room3d: '風雨球場',   keywords: ['風雨球場', '活動中心'] },
    { id: 'SP-TRACK',  spatial_code: 'FAC-TRACK',   spatial_aliases: ['FAC-TRACK', 'SP-TRACK'],   name: '戶外運動場＆跑道',   floor: '戶外區',  category: '戶外與球場',    room3d: '運動場',     keywords: ['跑道', '運動場', '操場'] },
    { id: 'SP-BASKET', spatial_code: 'FAC-COURT',   spatial_aliases: ['FAC-COURT', 'SP-BASKET'],  name: '戶外籃球場',         floor: '戶外區',  category: '戶外與球場',    room3d: '籃球場',     keywords: ['籃球場'] },
    { id: 'SP-HALL',   spatial_code: 'BLD-HALL',    spatial_aliases: ['BLD-HALL', 'SP-HALL'],     name: '1F 中央穿堂',        floor: '主棟 1F', category: '1F 教室與空間', room3d: '穿堂',       keywords: ['穿堂'] },
    { id: 'SP-101',    spatial_code: 'SP-101',      spatial_aliases: ['SP-101'],                  name: '1F 101 班教室',      floor: '主棟 1F', category: '1F 教室與空間', room3d: '101',        keywords: ['101班', '101教室'] },
    { id: 'SP-102',    spatial_code: 'SP-102',      spatial_aliases: ['SP-102'],                  name: '1F 102 班教室',      floor: '主棟 1F', category: '1F 教室與空間', room3d: '102',        keywords: ['102班', '102教室'] },
    { id: 'SP-LIB',    spatial_code: 'SP-LIB',      spatial_aliases: ['SP-LIB'],                  name: '1F 圖書室',          floor: '主棟 1F', category: '1F 教室與空間', room3d: '圖書室',     keywords: ['圖書室'] },
    { id: 'SP-FOOD',   spatial_code: 'BLD-KITCHEN', spatial_aliases: ['BLD-KITCHEN', 'SP-FOOD'],  name: '央廚 2-7 食育教室',  floor: '央廚 1F', category: '專科與會議室',  room3d: '食育教室',   keywords: ['食育教室'] },
    { id: 'SP-MTG',    spatial_code: 'BLD-HALL',    spatial_aliases: ['BLD-HALL', 'SP-MTG'],      name: '2F 會議室',          floor: '主棟 2F', category: '專科與會議室',  room3d: '會議室',     keywords: ['會議室'] },
    { id: 'SP-301',    spatial_code: 'SP-301',      spatial_aliases: ['SP-301'],                  name: '2F 301 班教室',      floor: '主棟 2F', category: '2F–3F 普通教室', room3d: '301',       keywords: ['301班', '301教室'] },
    { id: 'SP-302',    spatial_code: 'SP-302',      spatial_aliases: ['SP-302'],                  name: '2F 302 班教室',      floor: '主棟 2F', category: '2F–3F 普通教室', room3d: '302',       keywords: ['302班', '302教室'] },
    { id: 'SP-201',    spatial_code: 'SP-201',      spatial_aliases: ['SP-201'],                  name: '3F 201 班教室',      floor: '主棟 3F', category: '2F–3F 普通教室', room3d: '201',       keywords: ['201班', '201教室'] },
    { id: 'SP-202',    spatial_code: 'SP-202',      spatial_aliases: ['SP-202'],                  name: '3F 202 班教室',      floor: '主棟 3F', category: '2F–3F 普通教室', room3d: '202',       keywords: ['202班', '202教室'] },
    { id: 'SP-INFO',   spatial_code: 'SP-INFO',     spatial_aliases: ['SP-INFO'],                 name: '3F 資訊教室',        floor: '主棟 3F', category: '專科與會議室',  room3d: '資訊教室',   keywords: ['資訊教室', '電腦教室'] },
    { id: 'SP-SCI',    spatial_code: 'SP-SCI',      spatial_aliases: ['SP-SCI'],                  name: '3F 理化實驗室',      floor: '主棟 3F', category: '專科與會議室',  room3d: '理化實驗室', keywords: ['理化實驗室'] }
  ];

  const SPATIAL_CANONICAL = {
    'SP-TRACK': 'FAC-TRACK',
    'SP-GYM': 'FAC-COURT',
    'SP-BASKET': 'FAC-COURT',
    'SP-HALL': 'BLD-HALL',
    'SP-MTG': 'BLD-HALL',
    'SP-FOOD': 'BLD-KITCHEN'
  };

  function parseSpatialCodes(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map(v => String(v || '').trim().toUpperCase()).filter(Boolean);
    }
    return String(raw)
      .split(/[,\s;、|]+/)
      .map(v => v.trim().toUpperCase())
      .filter(Boolean);
  }

  function getSpaceSpatialCodes(sp) {
    const out = new Set();
    const addCode = (code) => {
      const c = String(code || '').trim().toUpperCase();
      if (!c) return;
      out.add(c);
      if (SPATIAL_CANONICAL[c]) out.add(SPATIAL_CANONICAL[c]);
    };
    addCode(sp.id);
    parseSpatialCodes(sp.spatial_code).forEach(addCode);
    if (Array.isArray(sp.spatial_aliases)) sp.spatial_aliases.forEach(addCode);
    return out;
  }

  function getProjectSpatialCodes(project, flags) {
    const flg = flags || safeJson(project && project.flags_json, {});
    const codes = new Set([
      ...parseSpatialCodes(project && project.spatial_code),
      ...parseSpatialCodes(flg && flg.spatial_code)
    ]);
    return [...codes];
  }

  const CATEGORIES = ['全部空間', '只看使用中', '戶外與球場', '1F 教室與空間', '2F–3F 普通教室', '專科與會議室'];

  // 學校 10 節次範本（預設採用國小 40 分鐘範本，亦可一鍵套用國中 45 分鐘範本或逐節自訂）
  const PERIOD_TEMPLATES = {
    ELEMENTARY_40: {
      label: '國小 40 分鐘範本',
      periods: [
        { code: 'P1',  name: '第1節',  start: '08:40', end: '09:20' },
        { code: 'P2',  name: '第2節',  start: '09:30', end: '10:10' },
        { code: 'P3',  name: '第3節',  start: '10:30', end: '11:10' },
        { code: 'P4',  name: '第4節',  start: '11:20', end: '12:00' },
        { code: 'P5',  name: '第5節',  start: '13:20', end: '14:00' },
        { code: 'P6',  name: '第6節',  start: '14:10', end: '14:50' },
        { code: 'P7',  name: '第7節',  start: '15:10', end: '15:50' },
        { code: 'P8',  name: '第8節',  start: '16:00', end: '16:40' },
        { code: 'P9',  name: '放學後', start: '16:40', end: '18:00' },
        { code: 'P10', name: '夜間',   start: '18:00', end: '21:00' }
      ]
    },
    JUNIOR_45: {
      label: '國中 45 分鐘範本',
      periods: [
        { code: 'P1',  name: '第1節',  start: '08:15', end: '09:00' },
        { code: 'P2',  name: '第2節',  start: '09:10', end: '09:55' },
        { code: 'P3',  name: '第3節',  start: '10:10', end: '10:55' },
        { code: 'P4',  name: '第4節',  start: '11:05', end: '11:50' },
        { code: 'P5',  name: '第5節',  start: '13:15', end: '14:00' },
        { code: 'P6',  name: '第6節',  start: '14:10', end: '14:55' },
        { code: 'P7',  name: '第7節',  start: '15:10', end: '15:55' },
        { code: 'P8',  name: '第8節',  start: '16:05', end: '16:50' },
        { code: 'P9',  name: '放學後', start: '16:50', end: '18:00' },
        { code: 'P10', name: '夜間',   start: '18:00', end: '21:00' }
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 工具函式（純本機時區安全日期運算、民國年含星期格式化、安全 JSON 解析）
  // --------------------------------------------------------------------------
  const h = s => domain.escHtml(s);

  function safeJson(raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    if (typeof raw === 'object') return raw;
    if (typeof parseJSON === 'function') return parseJSON(raw, fallback);
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function parseIsoLocal(ymd) {
    const m = String(ymd || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatIsoLocal(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function shiftIsoDays(ymd, deltaDays) {
    const dt = parseIsoLocal(ymd) || parseIsoLocal(domain.todayIso()) || new Date();
    dt.setDate(dt.getDate() + Number(deltaDays || 0));
    return formatIsoLocal(dt);
  }

  function getMondayOfWeek(ymd) {
    const dt = parseIsoLocal(ymd) || parseIsoLocal(domain.todayIso()) || new Date();
    const dow = dt.getDay(); // 0=Sun..6=Sat
    const diffToMon = dow === 0 ? -6 : (1 - dow);
    dt.setDate(dt.getDate() + diffToMon);
    return formatIsoLocal(dt);
  }

  function roc(ymd, opts = {}) {
    const s = String(ymd || '').trim().slice(0, 10);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return domain.formatRoc(ymd, opts) || '-';
    const ry = Number(m[1]) - 1911;
    let out = opts.noYear ? `${m[2]}/${m[3]}` : `${ry}/${m[2]}/${m[3]}`;
    if (opts.withWeekday) {
      const dt = parseIsoLocal(s);
      if (dt) out += ` (${WEEKDAYS[dt.getDay()]})`;
    }
    return out;
  }

  function timeToMin(hhmm) {
    const parts = String(hhmm || '00:00').trim().split(':');
    const hh = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10);
    if (Number.isNaN(hh)) return 0;
    return hh * 60 + (Number.isNaN(mm) ? 0 : mm);
  }

  function showToast(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  function showModal(title, bodyHtml, footerHtml) {
    if (typeof openModal === 'function') {
      openModal(title, `<div class="vb2-modal-body">${bodyHtml}</div>`, footerHtml);
    }
  }

  function hideModal() {
    if (typeof closeModal === 'function') closeModal();
  }

  // --------------------------------------------------------------------------
  // 模組狀態（保留跨重繪之視圖、篩選、預帶節次與表單草稿）
  // --------------------------------------------------------------------------
  const initToday = domain.todayIso();
  const state = {
    viewMode: 'DAILY_ALL',        // 'DAILY_ALL' | 'WEEKLY_SINGLE'
    viewDate: initToday,
    category: '全部空間',
    weeklySpaceId: 'SP-GYM',
    rightTab: 'FORM',             // 'FORM' | 'LIST'

    // 右欄表單與預帶節次狀態
    editingBookingId: '',
    slotBookingCandidates: [],    // 當同格有多筆共用借用時供快速切換檢視
    formSpaceId: 'SP-GYM',
    formDate: initToday,
    formStartIdx: 0,              // 0..9 對應第 1~10 節次
    formEndIdx: 0,                // 連續結束節次索引 (>= formStartIdx)
    formStartTime: '08:40',
    formEndTime: '09:20',
    customTimeMode: false,        // 使用者是否手動微調起迄時間
    conflictAck: false,           // 第二級衝突確認核取狀態

    draft: {
      borrower_unit: '',
      event_title: '',
      contact_name: '',
      borrower_type: '校內處室／教學',
      fee_status: '校內／公務免收費',
      ac_key_note: ''
    }
  };

  let lastHostEl = null;

  // --------------------------------------------------------------------------
  // CSS 樣式注入（嚴格置於 @layer modules，兼容 sand / civic / dark 三主題）
  // --------------------------------------------------------------------------
  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('ga-venues-v2-styles')) return;
    const st = document.createElement('style');
    st.id = 'ga-venues-v2-styles';
    st.textContent = `
@layer modules {
  #vb2-root,
  .vb2-modal-body {
    --vb2-free-bg: var(--bg-surface, #FFFFFF);
    --vb2-free-hover: var(--brand-soft, #F5EDE3);
    --vb2-booked-bg: #E0F2FE;
    --vb2-booked-border: #38BDF8;
    --vb2-booked-fg: #0C4A6E;
    --vb2-sel-bg: #CCFBF1;
    --vb2-sel-border: #0D9488;
    --vb2-sel-fg: #115E59;
    --vb2-lock-a: #FEE2E2;
    --vb2-lock-b: #FECACA;
    --vb2-lock-border: #EF4444;
    --vb2-lock-fg: #991B1B;
    --vb2-danger-bg: #FEF2F2;
    --vb2-danger-border: #DC2626;
    --vb2-danger-fg: #991B1B;
    --vb2-warn-bg: #FFF1F2;
    --vb2-warn-border: #E11D48;
    --vb2-warn-fg: #881337;
  }

  [data-theme="civic"] #vb2-root,
  [data-theme="civic"] .vb2-modal-body {
    --vb2-booked-bg: #DBEAFE;
    --vb2-booked-border: #2563EB;
    --vb2-booked-fg: #1E3A8A;
  }

  [data-theme="dark"] #vb2-root,
  [data-theme="dark"] .vb2-modal-body,
  [data-nordic-theme="obsidian"] #vb2-root {
    --vb2-booked-bg: rgba(14, 165, 233, 0.22);
    --vb2-booked-border: rgba(56, 189, 248, 0.58);
    --vb2-booked-fg: #E0F2FE;
    --vb2-sel-bg: rgba(20, 184, 166, 0.26);
    --vb2-sel-border: #2DD4BF;
    --vb2-sel-fg: #CCFBF1;
    --vb2-lock-a: rgba(220, 38, 38, 0.24);
    --vb2-lock-b: rgba(185, 28, 28, 0.38);
    --vb2-lock-border: #F87171;
    --vb2-lock-fg: #FEE2E2;
    --vb2-danger-bg: rgba(127, 29, 29, 0.42);
    --vb2-danger-border: #F87171;
    --vb2-danger-fg: #FEE2E2;
    --vb2-warn-bg: rgba(136, 19, 55, 0.40);
    --vb2-warn-border: #FB7185;
    --vb2-warn-fg: #FFE4E6;
  }

  #vb2-root small,
  .vb2-modal-body small {
    font-size: 12px;
  }

  .vb2-shell {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1 1 auto;
    height: calc(100dvh - var(--header-height, 52px) - 28px);
    max-height: 100%;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  /* 頂部導覽與工具列 */
  .vb2-toolbar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding: 7px 12px;
    background: var(--bg-surface, #FFFFFF);
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: var(--radius-md, 12px);
    box-shadow: var(--shadow-card);
  }

  .vb2-tb-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .vb2-seg {
    display: inline-flex;
    padding: 2px;
    border-radius: 9px;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-strong, #D6CBB9);
    gap: 2px;
  }

  .vb2-seg-btn {
    border: none;
    background: transparent;
    color: var(--text-secondary, #44403C);
    padding: 4px 10px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .vb2-seg-btn.is-active {
    background: var(--brand-primary, #7C4A21);
    color: #FFFFFF;
  }

  .vb2-roc-headline {
    font-size: 15px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    padding: 0 2px;
  }

  .vb2-date-input,
  .vb2-space-select {
    padding: 4px 8px;
    border-radius: 8px;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .vb2-space-select {
    max-width: 210px;
  }

  /* 左右雙欄主體：左 68% 10節次看板 ＋ 右 32% 快速借用與衝突檢核台 */
  .vb2-body {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 2.12fr) minmax(306px, 1fr);
    gap: 10px;
    overflow: hidden;
  }

  .vb2-pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--bg-surface, #FFFFFF);
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: var(--radius-md, 12px);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  .vb2-pane-hd {
    flex: 0 0 auto;
    padding: 7px 11px;
    background: var(--bg-subtle, #FAF6F0);
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
  }

  .vb2-cat-pills {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .vb2-cat-pill {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-secondary, #44403C);
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .vb2-cat-pill.is-active {
    background: var(--brand-primary, #7C4A21);
    border-color: var(--brand-primary, #7C4A21);
    color: #FFFFFF;
  }

  .vb2-legend {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 12px;
    font-weight: 700;
    color: var(--text-muted, #57534E);
  }

  .vb2-stat-chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-secondary, #44403C);
  }

  /* 10 節次格狀表（使用語意 role="grid" CSS Grid，100% 鎖定容器寬度零水平溢出） */
  .vb2-grid-scroll {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .vb2-grid {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
  }

  .vb2-grid-head {
    position: sticky;
    top: 0;
    z-index: 4;
    background: var(--bg-subtle, #FAF6F0);
    border-bottom: 2px solid var(--border-strong, #D6CBB9);
  }

  .vb2-grid-row {
    display: grid;
    grid-template-columns: 128px repeat(10, minmax(0, 1fr));
    width: 100%;
    min-width: 0;
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
  }

  .vb2-grid-row.is-today-row {
    background: var(--brand-soft, #F5EDE3);
  }
  .vb2-grid-row.is-selected {
    background: color-mix(in srgb, var(--brand-accent, #0D9488) 7%, var(--bg-surface, #FFFFFF));
    box-shadow: inset 3px 0 0 var(--brand-accent, #0D9488);
  }

  .vb2-th {
    padding: 5px 2px;
    text-align: center;
    border-right: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    overflow: hidden;
  }

  .vb2-th:last-child {
    border-right: none;
  }

  .vb2-th-lead {
    padding: 5px 8px;
    align-items: flex-start;
    text-align: left;
    font-size: 12.5px;
    font-weight: 800;
    color: var(--text-primary, #1C1917);
  }

  .vb2-th-name {
    font-size: 12.5px;
    font-weight: 800;
    color: var(--text-primary, #1C1917);
    line-height: 1.2;
  }

  .vb2-th-time {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted, #57534E);
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    margin-top: 1px;
  }

  /* 左側首欄（場地名稱／星期與民國日期） */
  .vb2-row-lead {
    padding: 6px 7px;
    border-right: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-subtle, #FAF6F0);
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 3px;
    min-width: 0;
    overflow: hidden;
  }

  .vb2-space-name {
    font-size: 13px;
    font-weight: 800;
    color: var(--text-primary, #1C1917);
    line-height: 1.25;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: clip;
    cursor: pointer;
  }

  .vb2-space-name:hover {
    color: var(--brand-primary, #7C4A21);
    text-decoration: underline;
  }

  .vb2-space-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 12px;
    color: var(--text-muted, #57534E);
  }

  .vb2-mini-link {
    font-size: 12px;
    font-weight: 700;
    color: var(--brand-accent, #0D9488);
    cursor: pointer;
    background: transparent;
    border: none;
    padding: 0 2px;
  }

  /* 10 節次儲存格三態：空閒 / 已借用 / 🚧 施工鎖場（含預選高亮） */
  .vb2-cell {
    min-height: 50px;
    padding: 3px;
    border-right: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    min-width: 0;
    overflow: hidden;
    cursor: pointer;
    position: relative;
    transition: background 0.12s ease, box-shadow 0.12s ease;
    background: var(--vb2-free-bg);
  }

  .vb2-cell:last-child {
    border-right: none;
  }

  .vb2-cell.is-free:hover {
    background: var(--vb2-free-hover);
  }

  .vb2-cell-free-lbl {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted, #57534E);
    opacity: 0.55;
    text-align: center;
    line-height: 1.2;
    user-select: none;
  }

  .vb2-cell.is-free:hover .vb2-cell-free-lbl {
    opacity: 1;
    color: var(--brand-primary, #7C4A21);
    font-weight: 800;
  }

  .vb2-cell.is-draft-sel {
    background: var(--vb2-sel-bg);
    box-shadow: inset 0 0 0 2px var(--vb2-sel-border);
  }

  .vb2-cell.is-draft-sel .vb2-cell-free-lbl {
    opacity: 1;
    color: var(--vb2-sel-fg);
    font-weight: 800;
  }

  .vb2-cell.is-booked {
    background: var(--vb2-booked-bg);
    box-shadow: inset 3px 0 0 var(--vb2-booked-border);
    justify-content: flex-start;
    padding: 4px 4px 3px 5px;
  }

  .vb2-cell.is-booked.is-editing-hit {
    box-shadow: inset 0 0 0 2px var(--brand-primary, #7C4A21);
  }

  .vb2-cell-unit {
    font-size: 12px;
    font-weight: 800;
    color: var(--vb2-booked-fg);
    line-height: 1.22;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: clip;
    word-break: break-all;
  }

  .vb2-cell-sub {
    font-size: 12px;
    font-weight: 600;
    color: var(--vb2-booked-fg);
    opacity: 0.86;
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    margin-top: auto;
    overflow: hidden;
    text-overflow: clip;
    white-space: nowrap;
  }

  .vb2-cell.is-locked {
    background: repeating-linear-gradient(
      -45deg,
      var(--vb2-lock-a),
      var(--vb2-lock-a) 7px,
      var(--vb2-lock-b) 7px,
      var(--vb2-lock-b) 14px
    );
    box-shadow: inset 3px 0 0 var(--vb2-lock-border);
    justify-content: center;
    padding: 3px 4px;
  }

  .vb2-cell-lock-txt {
    font-size: 12px;
    font-weight: 800;
    color: var(--vb2-lock-fg);
    line-height: 1.2;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: clip;
    word-break: break-all;
  }

  /* 右欄：快速借用與兩級衝突防呆工作台 */
  .vb2-right-scroll {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .vb2-right-ft {
    flex: 0 0 auto;
    padding: 8px 12px;
    background: var(--bg-subtle, #FAF6F0);
    border-top: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .vb2-slot-summary {
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--brand-soft, #F5EDE3);
    border: 1px solid var(--border-strong, #D6CBB9);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .vb2-period-picker {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
  }

  .vb2-p-chip {
    padding: 4px 3px;
    border-radius: 7px;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-secondary, #44403C);
    font-size: 12px;
    font-weight: 700;
    text-align: center;
    cursor: pointer;
    line-height: 1.2;
    user-select: none;
  }

  .vb2-p-chip.is-in-range {
    background: var(--brand-accent, #0D9488);
    border-color: var(--brand-accent, #0D9488);
    color: #FFFFFF;
  }

  .vb2-p-chip.is-locked-slot {
    border-color: var(--vb2-lock-border);
    color: var(--vb2-lock-fg);
    background: var(--vb2-lock-a);
  }

  /* 第一級：🚧 工程施工鎖場紅色阻擋橫幅 */
  .vb2-lock-banner {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--vb2-danger-bg);
    border: 2px solid var(--vb2-danger-border);
    color: var(--vb2-danger-fg);
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .vb2-lock-banner-hd {
    font-size: 14px;
    font-weight: 800;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .vb2-lock-list,
  .vb2-overlap-list {
    margin: 0;
    padding-left: 18px;
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.4;
  }

  /* 第二級：⚠️ 一般時段重疊衝突紅字警告框 ＋ 強制確認核取方塊 */
  .vb2-overlap-box {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--vb2-warn-bg);
    border: 2px solid var(--vb2-warn-border);
    color: var(--vb2-warn-fg);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .vb2-overlap-hd {
    font-size: 14px;
    font-weight: 800;
  }

  .vb2-ack-label {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 7px 9px;
    border-radius: 8px;
    background: var(--bg-surface, #FFFFFF);
    border: 1.5px solid var(--vb2-warn-border);
    color: var(--text-primary, #1C1917);
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    line-height: 1.35;
  }

  .vb2-ack-label input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin-top: 2px;
    flex-shrink: 0;
    cursor: pointer;
  }

  .vb2-save-btn[disabled] {
    opacity: 0.48;
    cursor: not-allowed;
    filter: grayscale(0.35);
  }

  .vb2-list-card {
    padding: 9px 11px;
    border-radius: 9px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-left: 4px solid var(--brand-accent, #0D9488);
    background: var(--bg-surface, #FFFFFF);
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  /* 矮視窗與窄螢幕優雅降級 */
  @media (max-height: 599px), (max-width: 1023px) {
    .vb2-shell {
      height: auto;
      max-height: none;
      overflow: visible;
    }
    .vb2-body {
      grid-template-columns: 1fr;
      overflow: visible;
    }
    .vb2-grid-scroll {
      max-height: 460px;
      overflow-x: auto;
    }
  }
}
    `;
    document.head.appendChild(st);
  }

  // --------------------------------------------------------------------------
  // 資料讀寫層（完全透過 GA_V2.store 相容 v1 __SYS_EXT__ 與 v2 獨立分頁）
  // --------------------------------------------------------------------------
  function getPeriods() {
    const rec = store.getExtRecord(TABLE_RULES, PERIOD_RULE_ID)
      || store.getTable(TABLE_RULES).find(r => String(r.id) === PERIOD_RULE_ID);
    const rawList = rec ? (Array.isArray(rec.periods) ? rec.periods : safeJson(rec.periods_json || rec.config_json, null)) : null;
    const arr = Array.isArray(rawList) ? rawList : (rawList && Array.isArray(rawList.periods) ? rawList.periods : null);
    if (arr && arr.length === 10) {
      return arr.map((p, idx) => {
        const fb = PERIOD_TEMPLATES.ELEMENTARY_40.periods[idx];
        return {
          code: p.code || fb.code,
          name: String(p.name || fb.name).trim() || fb.name,
          start: /^\d{2}:\d{2}$/.test(String(p.start || '')) ? p.start : fb.start,
          end: /^\d{2}:\d{2}$/.test(String(p.end || '')) ? p.end : fb.end
        };
      });
    }
    return PERIOD_TEMPLATES.ELEMENTARY_40.periods.map(p => ({ ...p }));
  }

  function getFeeRules() {
    const rec = store.getExtRecord(TABLE_RULES, FEE_RULE_ID)
      || store.getTable(TABLE_RULES).find(r => String(r.id) === FEE_RULE_ID);
    return rec || {};
  }

  function getHiddenSpaceIds() {
    const meta = store.getExtRecord(TABLE_META, META_MAIN_ID)
      || store.getTable(TABLE_META).find(r => String(r.id) === META_MAIN_ID)
      || {};
    const list = Array.isArray(meta.hiddenIds) ? meta.hiddenIds : safeJson(meta.hidden_ids_json, []);
    return new Set(Array.isArray(list) ? list : []);
  }

  function getManualLocks() {
    const meta = store.getExtRecord(TABLE_META, META_LOCK_ID)
      || store.getTable(TABLE_META).find(r => String(r.id) === META_LOCK_ID)
      || {};
    const list = Array.isArray(meta.locks) ? meta.locks : safeJson(meta.locks_json, []);
    return Array.isArray(list) ? list.filter(x => x && x.id && x.space_id) : [];
  }

  function getAllSpaces(opts = {}) {
    const customList = store.getTable(TABLE_SPACES) || [];
    const customById = {};
    customList.forEach(c => {
      if (!c || !c.id) return;
      const kws = Array.isArray(c.keywords) ? c.keywords : safeJson(c.keywords_json, [c.name]);
      const aliases = Array.isArray(c.spatial_aliases)
        ? c.spatial_aliases
        : safeJson(c.spatial_aliases_json, parseSpatialCodes(c.spatial_code));
      customById[c.id] = {
        ...c,
        spatial_code: String(c.spatial_code || '').trim(),
        spatial_aliases: Array.isArray(aliases) ? aliases : [],
        keywords: Array.isArray(kws) && kws.length ? kws : [c.name]
      };
    });
    const hidden = getHiddenSpaceIds();
    const merged = DEFAULT_SPACES.map(d => {
      const cust = customById[d.id];
      if (!cust) return { ...d };
      return {
        ...d,
        ...cust,
        spatial_code: cust.spatial_code || d.spatial_code || d.id,
        spatial_aliases: cust.spatial_aliases && cust.spatial_aliases.length ? cust.spatial_aliases : (d.spatial_aliases || [d.id])
      };
    });
    customList.forEach(c => {
      if (c && c.id && !DEFAULT_SPACES.some(d => d.id === c.id)) {
        merged.push(customById[c.id]);
      }
    });
    return opts.includeHidden ? merged : merged.filter(sp => !hidden.has(sp.id));
  }

  function normalizeBooking(raw, spacesById) {
    if (!raw || typeof raw !== 'object') return null;
    const sid = String(raw.space_id || '').trim();
    const ymd = String(raw.booking_date || raw.date || '').trim().slice(0, 10);
    if (!sid || !ymd) return null;
    const parsedPeriods = Array.isArray(raw.periods) ? raw.periods : safeJson(raw.periods_json, []);
    const startTime = String(raw.start_time || '').trim() || '08:40';
    const endTime = String(raw.end_time || '').trim() || '09:20';
    return {
      ...raw,
      id: String(raw.id || ''),
      space_id: sid,
      space_name: raw.space_name || (spacesById[sid] && spacesById[sid].name) || sid,
      date: ymd,
      booking_date: ymd,
      start_time: startTime,
      end_time: endTime,
      periods: Array.isArray(parsedPeriods) ? parsedPeriods : [],
      borrower_unit: String(raw.org_name || raw.borrower_unit || '').trim() || '未具名單位',
      event_title: String(raw.purpose || raw.event_title || '').trim() || '場地借用',
      contact_name: String(raw.contact_name || '').trim(),
      borrower_type: String(raw.borrower_type || '校內處室／教學').trim(),
      fee_status: String(raw.fee_status || '校內／公務免收費').trim(),
      ac_key_note: String(raw.note ?? raw.ac_key_note ?? '').trim()
    };
  }

  function getAllBookings() {
    const spacesById = Object.fromEntries(getAllSpaces({ includeHidden: true }).map(s => [s.id, s]));
    return (store.getTable(TABLE_BOOKINGS) || [])
      .map(r => normalizeBooking(r, spacesById))
      .filter(Boolean)
      .sort((a, b) => `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`));
  }

  // --------------------------------------------------------------------------
  // 工程標案自動鎖場偵測 ＋ 手動施工／維護鎖場整合
  // --------------------------------------------------------------------------
  function getAutoProjectLocksForDate(ymd) {
    const locks = [];
    const data = store.getData();
    const projs = (data && data.tables && data.tables.Projects) || [];
    const tasks = (data && data.tables && data.tables.Project_Tasks) || [];
    const spaces = getAllSpaces({ includeHidden: true });
    const isDeletedRow = r => Boolean(r && (r.is_deleted === true || String(r.is_deleted).toUpperCase() === 'TRUE'));
    const lockedProjSpaceKeys = new Set();

    for (const p of projs) {
      if (!p || isDeletedRow(p) || ['已結案', '廢標撤案', '解約'].includes(p.status)) continue;
      const pName = String(p.project_name || '');
      const cleanProj = domain.smartTitle(pName).cleanTitle || pName;
      const flg = safeJson(p.flags_json, {});
      const projCodes = getProjectSpatialCodes(p, flg);
      const matchesSpace = (sp, stName = '') => {
        if (projCodes.length) {
          const spCodes = getSpaceSpatialCodes(sp);
          if (projCodes.some(c => spCodes.has(c))) return true;
        }
        return (sp.keywords || []).some(kw => kw && (pName.includes(kw) || (stName && stName.includes(kw))));
      };
      const pushConstructionLock = (sp, periodLabel) => {
        const key = `${sp.id}::${p.project_id || cleanProj}`;
        if (lockedProjSpaceKeys.has(key)) return;
        lockedProjSpaceKeys.add(key);
        locks.push({
          space_id: sp.id,
          start_time: '00:00',
          end_time: '23:59',
          all_day: true,
          project_id: p.project_id,
          project_name: cleanProj,
          period_label: periodLabel,
          status_badge: '🚧 工程施工鎖場禁借',
          title: `🚧 工程施工鎖場禁借：${cleanProj}`,
          source: 'PROJECT'
        });
      };

      const pTasks = tasks.filter(t => t && !isDeletedRow(t) && t.project_id === p.project_id && t.status !== '已完成');

      for (const t of pTasks) {
        const stName = String(t.stage_name || '');
        const tStart = String(t.plan_start || t.planned_start || '').slice(0, 10);
        const tEnd = String(t.plan_end || t.planned_end || '').slice(0, 10);
        // 1a. 工程施工階段工期內自動鎖定對應場地（全天施工管制）
        if (/施工|整建工程施工|修繕施工|工程施作/.test(stName) && tStart && tEnd && ymd >= tStart && ymd <= tEnd) {
          spaces.forEach(sp => {
            if (matchesSpace(sp, stName)) {
              pushConstructionLock(sp, `${roc(tStart)} ～ ${roc(tEnd)}`);
            }
          });
        }

        // 2. 檢核項載明特定民國日期與場域關鍵字（如開標／評選公務保留）
        const chks = safeJson(t.checklist_json, []);
        if (Array.isArray(chks)) {
          for (const chk of chks) {
            if (!chk || chk.done) continue;
            const txt = String(chk.text || '');
            const dm = txt.match(/(\d{3})\/(\d{1,2})\/(\d{1,2})\s*(\d{1,2}:\d{2})?/);
            if (!dm) continue;
            const chkYmd = `${parseInt(dm[1], 10) + 1911}-${String(parseInt(dm[2], 10)).padStart(2, '0')}-${String(parseInt(dm[3], 10)).padStart(2, '0')}`;
            if (chkYmd !== ymd) continue;
            spaces.forEach(sp => {
              if ((sp.keywords || []).some(kw => kw && txt.includes(kw))) {
                const st = dm[4] ? dm[4].padStart(5, '0') : '08:30';
                locks.push({
                  space_id: sp.id,
                  start_time: st,
                  end_time: '12:00',
                  all_day: false,
                  project_id: p.project_id,
                  project_name: `${cleanProj}（${stName}）`,
                  period_label: `${roc(chkYmd)} ${st}～12:00`,
                  title: `公務鎖場：${cleanProj}（${stName}）`,
                  source: 'PROJECT_TASK'
                });
              }
            });
          }
        }
      }

      // 1b. 主檔狀態為「施工中」且工期 [start_date, orig_end_date || plan_end] 涵蓋查詢日
      if (p.status === '施工中') {
        const pStart = String(p.start_date || '').slice(0, 10);
        const pEnd = String(p.orig_end_date || p.plan_end || '').slice(0, 10);
        const coversDate = (!pStart && !pEnd)
          ? true
          : ((!pStart || ymd >= pStart) && (!pEnd || ymd <= pEnd));
        if (coversDate) {
          const pPeriodLabel = (pStart || pEnd)
            ? `${pStart ? roc(pStart) : '未定'} ～ ${pEnd ? roc(pEnd) : '施工中'}`
            : '施工中';
          spaces.forEach(sp => {
            if (matchesSpace(sp)) {
              pushConstructionLock(sp, pPeriodLabel);
            }
          });
        }
      }
    }

    // 3. 手動登記之施工／養護鎖場（Venue_Meta: MANUAL_LOCKS）
    const manualLocks = getManualLocks();
    manualLocks.forEach(ml => {
      if (ymd >= ml.start_date && ymd <= ml.end_date) {
        const allDay = Boolean(ml.all_day !== false);
        locks.push({
          lock_id: ml.id,
          space_id: ml.space_id,
          start_time: allDay ? '00:00' : (ml.start_time || '08:00'),
          end_time: allDay ? '23:59' : (ml.end_time || '18:00'),
          all_day: allDay,
          project_name: ml.title,
          period_label: ml.start_date === ml.end_date
            ? `${roc(ml.start_date)}${allDay ? ' 全天' : ` ${ml.start_time}～${ml.end_time}`}`
            : `${roc(ml.start_date)} ～ ${roc(ml.end_date)}`,
          title: `施工／維護鎖場：${ml.title}`,
          source: 'MANUAL'
        });
      }
    });

    return locks;
  }

  // 相容舊版與自檢需求之全域時段衝突檢查函式（同時回傳兩級結構化資訊）
  function checkVenueTimeConflict(spaceIds, ymd, startTime, endTime, ignoreBookingId = '') {
    const ids = Array.isArray(spaceIds) ? spaceIds.filter(Boolean) : [spaceIds].filter(Boolean);
    const sMin = timeToMin(startTime);
    const eMin = timeToMin(endTime);
    if (eMin <= sMin) {
      return { ok: false, level: 'INVALID_TIME', reason: '結束時間必須晚於開始時間', locks: [], bookings: [] };
    }

    const spacesById = Object.fromEntries(getAllSpaces({ includeHidden: true }).map(s => [s.id, s]));
    const dayBookings = getAllBookings().filter(b => b.date === ymd && b.id !== ignoreBookingId);
    const dayLocks = getAutoProjectLocksForDate(ymd);

    const hitLocks = [];
    const hitBookings = [];

    for (const sid of ids) {
      const spName = spacesById[sid]?.name || sid;
      dayLocks.forEach(l => {
        if (l.space_id !== sid) return;
        const overlaps = l.all_day || (timeToMin(l.start_time) < eMin && timeToMin(l.end_time) > sMin);
        if (overlaps) {
          hitLocks.push({ ...l, space_name: spName });
        }
      });
      dayBookings.forEach(b => {
        if (b.space_id !== sid) return;
        if (timeToMin(b.start_time) < eMin && timeToMin(b.end_time) > sMin) {
          hitBookings.push({ ...b, space_name: spName });
        }
      });
    }

    if (hitLocks.length) {
      const firstL = hitLocks[0];
      return {
        ok: false,
        level: 'LOCK',
        conflict: firstL,
        locks: hitLocks,
        bookings: hitBookings,
        reason: `「${firstL.space_name}」處於施工／管制鎖場（${firstL.project_name || firstL.title}｜${firstL.period_label || roc(ymd)}）！`
      };
    }

    if (hitBookings.length) {
      const firstB = hitBookings[0];
      return {
        ok: false,
        level: 'OVERLAP',
        conflict: firstB,
        locks: [],
        bookings: hitBookings,
        reason: `「${firstB.space_name}」於 ${firstB.start_time}～${firstB.end_time} 已由「${firstB.borrower_unit}（${firstB.event_title}）」借用！`
      };
    }

    return { ok: true, level: 'OK', conflict: null, locks: [], bookings: [] };
  }

  window.checkVenueTimeConflict = checkVenueTimeConflict;

  // 判斷單筆借用單與單一節次是否重疊（完整相容無 periods 欄位之舊有紀錄）
  function doesBookingMatchPeriod(booking, period) {
    const pStart = timeToMin(period.start);
    const pEnd = timeToMin(period.end);
    if (booking.start_time && booking.end_time) {
      return timeToMin(booking.start_time) < pEnd && timeToMin(booking.end_time) > pStart;
    }
    return Array.isArray(booking.periods) && booking.periods.includes(period.code);
  }

  function doesLockMatchPeriod(lock, period) {
    if (lock.all_day) return true;
    return timeToMin(lock.start_time) < timeToMin(period.end)
      && timeToMin(lock.end_time) > timeToMin(period.start);
  }

  function inferCoveredPeriodCodes(startTime, endTime, periods) {
    const sMin = timeToMin(startTime);
    const eMin = timeToMin(endTime);
    return periods.filter(p => sMin < timeToMin(p.end) && eMin > timeToMin(p.start)).map(p => p.code);
  }

  function syncFormTimesFromPeriods() {
    const periods = getPeriods();
    const sIdx = Math.max(0, Math.min(9, state.formStartIdx));
    const eIdx = Math.max(sIdx, Math.min(9, state.formEndIdx));
    state.formStartIdx = sIdx;
    state.formEndIdx = eIdx;
    state.formStartTime = periods[sIdx].start;
    state.formEndTime = periods[eIdx].end;
    state.customTimeMode = false;
  }

  function rerender() {
    if (typeof renderCurrentView === 'function' && store.getCurrentTab() === 'venue-board') {
      renderCurrentView();
    } else if (lastHostEl) {
      renderView(lastHostEl);
    }
  }

  // --------------------------------------------------------------------------
  // 局部即時更新衝突區與儲存鈕（避免在輸入框打字／切換時間時跳焦點）
  // --------------------------------------------------------------------------
  function buildConflictBannerHTML(chk) {
    if (chk.level === 'INVALID_TIME') {
      return `
        <div class="vb2-lock-banner" role="alert">
          <div class="vb2-lock-banner-hd">⛔ 時間設定錯誤</div>
          <div style="font-size:12.5px;font-weight:700">${h(chk.reason)}</div>
        </div>
      `;
    }
    if (chk.level === 'LOCK') {
      return `
        <div class="vb2-lock-banner" role="alert">
          <div class="vb2-lock-banner-hd">🚧 工程施工鎖場禁借 — 嚴禁借用登記</div>
          <ul class="vb2-lock-list">
            ${chk.locks.map(l => `
              <li>${h(l.project_name || l.title)}（期間：${h(l.period_label || roc(state.formDate))}）</li>
            `).join('')}
          </ul>
          <div style="font-size:12.5px;font-weight:700">此場地於所選日期處於工程施工或公務管制鎖場狀態，系統已強制鎖定儲存按鈕。</div>
        </div>
      `;
    }
    if (chk.level === 'OVERLAP') {
      return `
        <div class="vb2-overlap-box" role="alert">
          <div class="vb2-overlap-hd">⚠️ 時段重疊衝突（與既有 ${chk.bookings.length} 筆借用重疊）</div>
          <ul class="vb2-overlap-list">
            ${chk.bookings.map(b => `
              <li>${h(b.borrower_unit)}｜${h(b.event_title)}（${h(b.start_time)}～${h(b.end_time)}）</li>
            `).join('')}
          </ul>
          <label class="vb2-ack-label">
            <input type="checkbox" id="vb2-conflict-ack" ${state.conflictAck ? 'checked' : ''}
                   onchange="vb2ToggleConflictAck(this.checked)">
            <span>我已知悉時段重疊（如共用場地／分半場），仍要登記</span>
          </label>
        </div>
      `;
    }
    return '';
  }

  function computeSaveButtonState(chk) {
    if (chk.level === 'LOCK') {
      return { disabled: true, label: '🚧 施工鎖場期間禁止存檔' };
    }
    if (chk.level === 'INVALID_TIME') {
      return { disabled: true, label: '⛔ 起迄時間無效' };
    }
    if (chk.level === 'OVERLAP' && !state.conflictAck) {
      return { disabled: true, label: '⚠️ 請先勾選上方重疊確認始可存檔' };
    }
    return {
      disabled: false,
      label: state.editingBookingId ? '💾 儲存借用修改' : '💾 確認登記借用'
    };
  }

  function refreshConflictDomOnly() {
    const chk = checkVenueTimeConflict([state.formSpaceId], state.formDate, state.formStartTime, state.formEndTime, state.editingBookingId);
    const zone = document.getElementById('vb2-conflict-zone');
    if (zone) zone.innerHTML = buildConflictBannerHTML(chk);
    const btn = document.getElementById('vb2-save-btn');
    if (btn) {
      const bs = computeSaveButtonState(chk);
      btn.disabled = bs.disabled;
      btn.textContent = bs.label;
    }
  }

  // --------------------------------------------------------------------------
  // UI 互動處理器（掛載於 window 供事件呼叫）
  // --------------------------------------------------------------------------
  window.vb2SetViewMode = function(mode, optionalSpaceId = '') {
    state.viewMode = mode === 'WEEKLY_SINGLE' ? 'WEEKLY_SINGLE' : 'DAILY_ALL';
    if (optionalSpaceId) {
      state.weeklySpaceId = optionalSpaceId;
      state.formSpaceId = optionalSpaceId;
      state.conflictAck = false;
    }
    rerender();
  };

  window.vb2SetDate = function(rawYmd) {
    const parsed = domain.parseRoc(rawYmd) || rawYmd;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(parsed || ''))) {
      state.viewDate = parsed;
      if (!state.editingBookingId) {
        state.formDate = parsed;
        state.conflictAck = false;
      }
      rerender();
    }
  };

  window.vb2ShiftDate = function(deltaDays) {
    state.viewDate = shiftIsoDays(state.viewDate, deltaDays);
    if (!state.editingBookingId) {
      state.formDate = state.viewDate;
      state.conflictAck = false;
    }
    rerender();
  };

  window.vb2SetCategory = function(cat) {
    state.category = cat;
    rerender();
  };

  window.vb2SetWeeklySpace = function(spaceId) {
    if (!spaceId) return;
    state.weeklySpaceId = spaceId;
    if (!state.editingBookingId) {
      state.formSpaceId = spaceId;
      state.conflictAck = false;
    }
    rerender();
  };

  window.vb2SetRightTab = function(tab) {
    state.rightTab = tab === 'LIST' ? 'LIST' : 'FORM';
    rerender();
  };

  // 點擊左欄「空閒格」或「施工鎖場格」→ 右欄立即預帶場地、日期與節次
  window.vb2SelectEmptySlot = function(spaceId, ymd, periodIdx) {
    const idx = Math.max(0, Math.min(9, Number(periodIdx) || 0));
    // 若使用者點在同一場地、同一天且在已選起始節次之後，支援直覺延伸連續節次；否則重設單節預帶
    const isExtendingSameContext = !state.editingBookingId
      && state.rightTab === 'FORM'
      && state.formSpaceId === spaceId
      && state.formDate === ymd
      && idx > state.formStartIdx
      && state.formStartIdx === state.formEndIdx;

    state.rightTab = 'FORM';
    state.editingBookingId = '';
    state.slotBookingCandidates = [];
    state.formSpaceId = spaceId;
    state.formDate = ymd;
    state.conflictAck = false;

    if (isExtendingSameContext) {
      state.formEndIdx = idx;
    } else {
      state.formStartIdx = idx;
      state.formEndIdx = idx;
    }
    syncFormTimesFromPeriods();
    rerender();

    setTimeout(() => {
      const unitInput = document.getElementById('vb2-f-unit');
      if (unitInput && window.innerWidth >= 1024) unitInput.focus();
    }, 20);
  };

  // 點擊左欄「已借用格」→ 右欄載入檢視／編輯模式
  window.vb2InspectBooking = function(bookingId, candidateIdsCsv = '') {
    const allB = getAllBookings();
    const hit = allB.find(b => b.id === bookingId);
    if (!hit) return;

    const periods = getPeriods();
    const matchedIndices = [];
    periods.forEach((p, i) => {
      if (doesBookingMatchPeriod(hit, p)) matchedIndices.push(i);
    });

    state.rightTab = 'FORM';
    state.editingBookingId = hit.id;
    state.slotBookingCandidates = candidateIdsCsv ? candidateIdsCsv.split(',').filter(Boolean) : [hit.id];
    state.formSpaceId = hit.space_id;
    state.formDate = hit.date;
    state.formStartIdx = matchedIndices.length ? matchedIndices[0] : 0;
    state.formEndIdx = matchedIndices.length ? matchedIndices[matchedIndices.length - 1] : 0;
    state.formStartTime = hit.start_time;
    state.formEndTime = hit.end_time;
    state.customTimeMode = true;
    state.conflictAck = false;

    state.draft = {
      borrower_unit: hit.borrower_unit || '',
      event_title: hit.event_title || '',
      contact_name: hit.contact_name || '',
      borrower_type: hit.borrower_type || '校內處室／教學',
      fee_status: hit.fee_status || '校內／公務免收費',
      ac_key_note: hit.ac_key_note || ''
    };
    rerender();
  };

  // 於已借用時段主動切換為「同格共用加登新借用」（觸發第二級衝突確認流程）
  window.vb2StartSharedBookingInSlot = function(spaceId, ymd, startTime, endTime) {
    const periods = getPeriods();
    const matched = [];
    periods.forEach((p, idx) => {
      if (timeToMin(startTime) < timeToMin(p.end) && timeToMin(endTime) > timeToMin(p.start)) matched.push(idx);
    });
    state.rightTab = 'FORM';
    state.editingBookingId = '';
    state.slotBookingCandidates = [];
    state.formSpaceId = spaceId;
    state.formDate = ymd;
    state.formStartIdx = matched.length ? matched[0] : 0;
    state.formEndIdx = matched.length ? matched[matched.length - 1] : 0;
    state.formStartTime = startTime;
    state.formEndTime = endTime;
    state.conflictAck = false;
    state.draft.borrower_unit = '';
    state.draft.event_title = '';
    rerender();
  };

  window.vb2ResetNewForm = function() {
    state.editingBookingId = '';
    state.slotBookingCandidates = [];
    state.conflictAck = false;
    state.draft = {
      borrower_unit: '',
      event_title: '',
      contact_name: '',
      borrower_type: '校內處室／教學',
      fee_status: '校內／公務免收費',
      ac_key_note: ''
    };
    syncFormTimesFromPeriods();
    rerender();
  };

  // 右欄 10 節次連續區間點選器（點第一下設起點或延伸連續結束節次）
  window.vb2ClickPeriodRange = function(idx, mode = 'AUTO') {
    const target = Math.max(0, Math.min(9, Number(idx) || 0));
    if (mode === 'START') {
      state.formStartIdx = target;
      if (state.formEndIdx < target) state.formEndIdx = target;
    } else if (mode === 'END') {
      if (target < state.formStartIdx) state.formStartIdx = target;
      state.formEndIdx = target;
    } else {
      if (target > state.formStartIdx && state.formStartIdx === state.formEndIdx) {
        state.formEndIdx = target;
      } else {
        state.formStartIdx = target;
        state.formEndIdx = target;
      }
    }
    state.conflictAck = false;
    syncFormTimesFromPeriods();
    rerender();
  };

  window.vb2OnFormSpaceOrDateChange = function() {
    const spEl = document.getElementById('vb2-f-space');
    const dtEl = document.getElementById('vb2-f-date');
    if (spEl && spEl.value) state.formSpaceId = spEl.value;
    if (dtEl && dtEl.value) {
      const parsed = domain.parseRoc(dtEl.value) || dtEl.value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(parsed)) state.formDate = parsed;
    }
    state.conflictAck = false;
    rerender();
  };

  window.vb2OnManualTimeChange = function() {
    const sEl = document.getElementById('vb2-f-start');
    const eEl = document.getElementById('vb2-f-end');
    if (sEl && sEl.value) state.formStartTime = sEl.value;
    if (eEl && eEl.value) state.formEndTime = eEl.value;
    state.customTimeMode = true;
    state.conflictAck = false;
    refreshConflictDomOnly();
  };

  window.vb2SyncDraftField = function(field, val) {
    state.draft[field] = val;
  };

  window.vb2ToggleConflictAck = function(checked) {
    state.conflictAck = Boolean(checked);
    refreshConflictDomOnly();
  };

  window.vb2CellKeydown = function(ev, actionType, a, b, c) {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      if (actionType === 'EMPTY') window.vb2SelectEmptySlot(a, b, c);
      else if (actionType === 'BOOKED') window.vb2InspectBooking(a, b);
    }
  };

  window.vb2FormEnterCheck = function(ev) {
    if (domain.isImeSafeEnter(ev)) {
      ev.preventDefault();
      window.vb2SaveBooking();
    }
  };

  // --------------------------------------------------------------------------
  // 儲存與刪除借用單（內建兩級防呆硬攔截 ＋ 8 秒 Undo 復原）
  // --------------------------------------------------------------------------
  window.vb2SaveBooking = async function() {
    const unit = String(document.getElementById('vb2-f-unit')?.value ?? state.draft.borrower_unit).trim();
    const purpose = String(document.getElementById('vb2-f-title')?.value ?? state.draft.event_title).trim();
    const contact = String(document.getElementById('vb2-f-contact')?.value ?? state.draft.contact_name).trim();
    const bType = String(document.getElementById('vb2-f-type')?.value ?? state.draft.borrower_type).trim();
    const feeSt = String(document.getElementById('vb2-f-fee')?.value ?? state.draft.fee_status).trim();
    const note = String(document.getElementById('vb2-f-note')?.value ?? state.draft.ac_key_note).trim();

    state.draft = { borrower_unit: unit, event_title: purpose, contact_name: contact, borrower_type: bType, fee_status: feeSt, ac_key_note: note };

    if (!state.formSpaceId) return showToast('請選擇借用場地／教室');
    if (!unit) {
      document.getElementById('vb2-f-unit')?.focus();
      return showToast('請填寫「借用單位／申請人」');
    }
    if (!purpose) {
      document.getElementById('vb2-f-title')?.focus();
      return showToast('請填寫「借用事由」');
    }

    const chk = checkVenueTimeConflict(
      [state.formSpaceId],
      state.formDate,
      state.formStartTime,
      state.formEndTime,
      state.editingBookingId
    );

    // 第一級：🚧 工程施工鎖場 → 絕對禁止存檔
    if (chk.level === 'LOCK') {
      refreshConflictDomOnly();
      return showToast(`⛔ 施工鎖場阻擋：${chk.reason}`);
    }
    if (chk.level === 'INVALID_TIME') {
      refreshConflictDomOnly();
      return showToast(`⛔ ${chk.reason}`);
    }
    // 第二級：⚠️ 一般時段重疊衝突 → 未勾選確認方塊時禁止存檔
    if (chk.level === 'OVERLAP' && !state.conflictAck) {
      refreshConflictDomOnly();
      return showToast('⚠️ 時段重疊：若確認共用場地，請先勾選確認核取方塊');
    }

    const spacesById = Object.fromEntries(getAllSpaces({ includeHidden: true }).map(s => [s.id, s]));
    const spName = spacesById[state.formSpaceId]?.name || state.formSpaceId;
    const periods = getPeriods();
    const coveredCodes = inferCoveredPeriodCodes(state.formStartTime, state.formEndTime, periods);

    const isEditing = Boolean(state.editingBookingId);
    const prevRecord = isEditing
      ? (store.getExtRecord(TABLE_BOOKINGS, state.editingBookingId)
        || getAllBookings().find(b => b.id === state.editingBookingId))
      : null;
    const prevSnapshot = prevRecord ? JSON.parse(JSON.stringify(prevRecord)) : null;

    const recId = isEditing ? state.editingBookingId : store.nextId(TABLE_BOOKINGS, 'id', 'VBK', 4);
    const record = {
      id: recId,
      space_id: state.formSpaceId,
      space_name: spName,
      date: state.formDate,
      booking_date: state.formDate,
      start_time: state.formStartTime,
      end_time: state.formEndTime,
      periods: coveredCodes,
      periods_json: JSON.stringify(coveredCodes),
      borrower_unit: unit,
      org_name: unit,
      event_title: purpose,
      purpose,
      contact_name: contact,
      borrower_type: bType,
      fee_status: feeSt,
      ac_key_note: note,
      note,
      shared_override: chk.level === 'OVERLAP' && state.conflictAck
    };

    state.viewDate = state.formDate;
    state.editingBookingId = '';
    state.slotBookingCandidates = [];
    state.conflictAck = false;
    state.draft.borrower_unit = '';
    state.draft.event_title = '';
    state.draft.ac_key_note = '';

    await store.upsert(TABLE_BOOKINGS, record, 'id', {
      summary: `${record.date} ${record.start_time}-${record.end_time}｜${spName}｜${unit} ${purpose}`,
      subType: state.formSpaceId
    });

    // 8 秒復原機制（Undo）
    if (isEditing && prevSnapshot) {
      store.pushUndo(`已更新「${spName}」借用單`, async () => {
        await store.upsert(TABLE_BOOKINGS, prevSnapshot, 'id', {
          summary: `復原借用單｜${spName}`,
          subType: prevSnapshot.space_id
        });
      });
    } else {
      store.pushUndo(`已登記「${spName}」${roc(record.date)} ${record.start_time}～${record.end_time}`, async () => {
        if (!store.hasNativeTable(TABLE_BOOKINGS) && window.GA_CORE && window.GA_CORE.extStore) {
          await window.GA_CORE.extStore.remove('VENUE_BOOKING', recId, `${spName} ${purpose}`);
        } else {
          await store.softDelete(TABLE_BOOKINGS, recId, 'id', `${spName} ${purpose}`);
        }
      });
    }
  };

  window.vb2DeleteBooking = async function(bookingId, label) {
    if (!bookingId) return;
    if (state.editingBookingId === bookingId) {
      state.editingBookingId = '';
      state.slotBookingCandidates = [];
      state.conflictAck = false;
    }
    await store.softDelete(TABLE_BOOKINGS, bookingId, 'id', label || '場地借用');
  };

  // --------------------------------------------------------------------------
  // 彈窗 1：⚙️ 節次時間設定（國小 40 分鐘／國中 45 分鐘範本 ＋ 逐節自訂，存 Venue_Rules）
  // --------------------------------------------------------------------------
  window.vb2OpenPeriodSettingsModal = function() {
    const cur = getPeriods();
    showModal('⚙️ 學校 10 節次時間模型設定（雲端同步）', `
      <div style="padding:8px 11px;border-radius:8px;background:var(--brand-soft,#F5EDE3);border:1px solid var(--border-strong,#D6CBB9);margin-bottom:10px;font-size:13px;font-weight:700;color:var(--text-secondary,#44403C)">
        💡 可一鍵套用標準範本，或依貴校作息逐節微調起迄時間；既有舊借用單會自動依時間重疊對映至對應節次格！
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <button type="button" class="btn-sm btn-primary" onclick="vb2ApplyPeriodTemplate('ELEMENTARY_40')">🏫 套用「國小 40 分鐘範本」</button>
        <button type="button" class="btn-sm" onclick="vb2ApplyPeriodTemplate('JUNIOR_45')">🏫 套用「國中 45 分鐘範本」</button>
      </div>
      <div class="form-grid" style="gap:8px 12px">
        ${cur.map((p, i) => `
          <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:var(--bg-subtle,#FAF6F0)">
            <span class="tabular-nums" style="font-size:12px;font-weight:800;color:var(--text-muted,#57534E);width:22px">#${i + 1}</span>
            <input type="text" id="vb2-ps-name-${i}" value="${h(p.name)}" aria-label="第${i + 1}欄節次名稱"
                   style="width:74px;padding:4px 6px;border:1px solid var(--border-strong,#D6CBB9);border-radius:6px;font-size:13px;font-weight:700;background:var(--bg-surface,#FFF);color:var(--text-primary,#1C1917)">
            <input type="time" id="vb2-ps-start-${i}" value="${h(p.start)}" aria-label="${h(p.name)}開始時間"
                   style="padding:4px 5px;border:1px solid var(--border-strong,#D6CBB9);border-radius:6px;font-size:12.5px;font-weight:700;background:var(--bg-surface,#FFF);color:var(--text-primary,#1C1917)">
            <span style="font-size:12px;font-weight:700">～</span>
            <input type="time" id="vb2-ps-end-${i}" value="${h(p.end)}" aria-label="${h(p.name)}結束時間"
                   style="padding:4px 5px;border:1px solid var(--border-strong,#D6CBB9);border-radius:6px;font-size:12.5px;font-weight:700;background:var(--bg-surface,#FFF);color:var(--text-primary,#1C1917)">
          </div>
        `).join('')}
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="vb2SavePeriodSettings()">💾 儲存節次時間表</button>
    `);
  };

  window.vb2ApplyPeriodTemplate = function(tplKey) {
    const tpl = PERIOD_TEMPLATES[tplKey];
    if (!tpl) return;
    tpl.periods.forEach((p, i) => {
      const nEl = document.getElementById(`vb2-ps-name-${i}`);
      const sEl = document.getElementById(`vb2-ps-start-${i}`);
      const eEl = document.getElementById(`vb2-ps-end-${i}`);
      if (nEl) nEl.value = p.name;
      if (sEl) sEl.value = p.start;
      if (eEl) eEl.value = p.end;
    });
    showToast(`已帶入「${tpl.label}」，確認無誤後請按儲存`);
  };

  window.vb2SavePeriodSettings = async function() {
    const prevPeriods = getPeriods();
    const next = [];
    for (let i = 0; i < 10; i++) {
      const fb = PERIOD_TEMPLATES.ELEMENTARY_40.periods[i];
      const name = String(document.getElementById(`vb2-ps-name-${i}`)?.value || fb.name).trim() || fb.name;
      const start = document.getElementById(`vb2-ps-start-${i}`)?.value || fb.start;
      const end = document.getElementById(`vb2-ps-end-${i}`)?.value || fb.end;
      if (timeToMin(end) <= timeToMin(start)) {
        return showToast(`⛔ 「${name}」結束時間（${end}）必須晚於開始時間（${start}）`);
      }
      next.push({ code: `P${i + 1}`, name, start, end });
    }
    hideModal();
    const rec = {
      id: PERIOD_RULE_ID,
      kind: 'PERIOD_SCHEDULE',
      periods: next,
      periods_json: JSON.stringify(next),
      config_json: JSON.stringify({ id: PERIOD_RULE_ID, periods: next })
    };
    await store.upsert(TABLE_RULES, rec, 'id', { summary: '學校 10 節次作息時間設定', subType: 'PERIOD_SCHEDULE' });
    if (!state.editingBookingId && !state.customTimeMode) {
      syncFormTimesFromPeriods();
      rerender();
    }
    store.pushUndo('已更新學校 10 節次時間設定', async () => {
      await store.upsert(TABLE_RULES, {
        id: PERIOD_RULE_ID,
        kind: 'PERIOD_SCHEDULE',
        periods: prevPeriods,
        periods_json: JSON.stringify(prevPeriods)
      }, 'id', { summary: '復原學校 10 節次作息時間設定', subType: 'PERIOD_SCHEDULE' });
    });
  };

  // --------------------------------------------------------------------------
  // 彈窗 2：🚧 手動施工／養護鎖場管理（連動第一級鎖場阻擋）
  // --------------------------------------------------------------------------
  window.vb2OpenManualLockModal = function() {
    const spaces = getAllSpaces({ includeHidden: true });
    const spacesById = Object.fromEntries(spaces.map(s => [s.id, s]));
    const locks = getManualLocks();
    showModal('🚧 施工／維護手動鎖場管理（第一級阻擋）', `
      <div style="padding:8px 11px;border-radius:8px;background:var(--vb2-danger-bg,#FEF2F2);border:1px solid var(--vb2-danger-border,#DC2626);color:var(--vb2-danger-fg,#991B1B);margin-bottom:10px;font-size:12.5px;font-weight:700">
        💡 除系統自動掃描《採購與工程》施工期鎖場外，亦可於此手動登記臨時修繕、地板打蠟或考場封閉鎖場。鎖場期間嚴禁任何借用存檔！
      </div>
      <div class="form-grid" style="margin-bottom:12px">
        <div class="field">
          <label>鎖場空間／教室 *</label>
          <select id="vb2-ml-space">
            ${spaces.map(s => `<option value="${h(s.id)}" ${s.id === state.formSpaceId ? 'selected' : ''}>${h(s.name)} (${h(s.floor)})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>施工案名／鎖場事由 *</label>
          <input type="text" id="vb2-ml-title" placeholder="例：風雨球場地坪修繕施工、視聽教室冷氣吊裝">
        </div>
        <div class="field">
          <label>鎖場開始日期 *</label>
          <input type="date" id="vb2-ml-start" value="${h(state.viewDate)}">
        </div>
        <div class="field">
          <label>鎖場結束日期 *</label>
          <input type="date" id="vb2-ml-end" value="${h(state.viewDate)}">
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <button type="button" class="btn-sm btn-primary" onclick="vb2AddManualLock()">＋ 新增施工鎖場</button>
      </div>
      <div style="font-size:13px;font-weight:800;margin-bottom:6px">目前手動鎖場清單（${locks.length} 筆）</div>
      <div style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
        ${locks.length ? locks.map(ml => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:var(--bg-subtle,#FAF6F0)">
            <div style="font-size:13px;font-weight:700">
              <strong>${h(spacesById[ml.space_id]?.name || ml.space_id)}</strong>｜${h(ml.title)}
              <div style="font-size:12px;color:var(--text-muted,#57534E)">期間：${h(roc(ml.start_date))} ～ ${h(roc(ml.end_date))}</div>
            </div>
            <button type="button" class="btn-sm btn-danger" onclick="vb2RemoveManualLock('${h(ml.id)}')">解除鎖場</button>
          </div>
        `).join('') : '<div style="font-size:12.5px;color:var(--text-muted,#57534E);padding:8px">目前無手動鎖場紀錄（進行中工程標案仍會自動偵測鎖場）。</div>'}
      </div>
    `, `<button type="button" onclick="closeModal()">關閉</button>`);
  };

  window.vb2AddManualLock = async function() {
    const spaceId = document.getElementById('vb2-ml-space')?.value || '';
    const title = String(document.getElementById('vb2-ml-title')?.value || '').trim();
    const startDate = document.getElementById('vb2-ml-start')?.value || state.viewDate;
    const endDate = document.getElementById('vb2-ml-end')?.value || startDate;
    if (!spaceId || !title) return showToast('請填寫鎖場空間與施工／鎖場事由');
    if (endDate < startDate) return showToast('結束日期不可早於開始日期');

    const prev = getManualLocks();
    const next = [
      ...prev,
      { id: `MLK-${Date.now().toString(36)}`, space_id: spaceId, title, start_date: startDate, end_date: endDate, all_day: true }
    ];
    hideModal();
    await store.upsert(TABLE_META, { id: META_LOCK_ID, locks: next, locks_json: JSON.stringify(next) }, 'id', {
      summary: `手動施工鎖場｜${title}`,
      subType: 'LOCK'
    });
    store.pushUndo(`已新增鎖場「${title}」`, async () => {
      await store.upsert(TABLE_META, { id: META_LOCK_ID, locks: prev, locks_json: JSON.stringify(prev) }, 'id', {
        summary: '復原手動鎖場清單',
        subType: 'LOCK'
      });
    });
  };

  window.vb2RemoveManualLock = async function(lockId) {
    const prev = getManualLocks();
    const hit = prev.find(x => x.id === lockId);
    const next = prev.filter(x => x.id !== lockId);
    hideModal();
    await store.upsert(TABLE_META, { id: META_LOCK_ID, locks: next, locks_json: JSON.stringify(next) }, 'id', {
      summary: '解除手動施工鎖場',
      subType: 'LOCK'
    });
    if (hit) {
      store.pushUndo(`已解除鎖場「${hit.title}」`, async () => {
        await store.upsert(TABLE_META, { id: META_LOCK_ID, locks: prev, locks_json: JSON.stringify(prev) }, 'id', {
          summary: '復原手動施工鎖場',
          subType: 'LOCK'
        });
      });
    }
  };

  // --------------------------------------------------------------------------
  // 彈窗 3 & 4：既有空間顯示管理（Venue_Meta）與自訂新增／改名（Venue_Spaces）
  // --------------------------------------------------------------------------
  window.vb2OpenManageSpacesModal = function() {
    const all = getAllSpaces({ includeHidden: true });
    const hidden = getHiddenSpaceIds();
    showModal('🗂️ 批次勾選看板顯示之場地與教室', `
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
        <button type="button" class="btn-sm" onclick="document.querySelectorAll('.vb2-sp-chk').forEach(c=>c.checked=true)">✓ 全部顯示</button>
        <button type="button" class="btn-sm" onclick="document.querySelectorAll('.vb2-sp-chk').forEach(c=>{c.checked=(c.dataset.cat==='戶外與球場'||c.dataset.cat==='專科與會議室')})">🏟️ 只留球場與專科</button>
        <button type="button" class="btn-sm" onclick="document.querySelectorAll('.vb2-sp-chk').forEach(c=>c.checked=false)">✕ 全部取消</button>
        <button type="button" class="btn-sm btn-primary" style="margin-left:auto" onclick="closeModal();vb2OpenSpaceModal('')">＋ 新增自訂空間</button>
      </div>
      <div style="max-height:310px;overflow-y:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
        ${all.map(sp => `
          <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:var(--bg-subtle,#FAF6F0);cursor:pointer;font-size:13px;font-weight:700">
            <input type="checkbox" class="vb2-sp-chk" value="${h(sp.id)}" data-cat="${h(sp.category)}" ${hidden.has(sp.id) ? '' : 'checked'} style="width:16px;height:16px">
            <span style="flex:1;min-width:0">${h(sp.name)} <small style="color:var(--text-muted,#57534E)">(${h(sp.floor)})</small></span>
          </label>
        `).join('')}
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="vb2SaveManagedSpaces()">💾 儲存顯示清單</button>
    `);
  };

  window.vb2SaveManagedSpaces = async function() {
    const all = getAllSpaces({ includeHidden: true });
    const checked = new Set([...document.querySelectorAll('.vb2-sp-chk:checked')].map(c => c.value));
    const hiddenIds = all.map(s => s.id).filter(id => !checked.has(id));
    hideModal();
    await store.upsert(TABLE_META, {
      id: META_MAIN_ID,
      hiddenIds,
      hidden_ids_json: JSON.stringify(hiddenIds)
    }, 'id', { summary: '場地看板空間顯示清單', subType: 'META' });
    showToast(`✅ 已更新場地顯示清單（顯示 ${checked.size} 處空間）`);
  };

  window.vb2OpenSpaceModal = function(editId = '', ev = null) {
    if (ev) ev.stopPropagation();
    const existing = editId ? getAllSpaces({ includeHidden: true }).find(s => s.id === editId) : null;
    showModal(existing ? `✎ 編輯空間：${existing.name}` : '＋ 新增自訂場地／專科教室', `
      <div class="form-grid">
        <div class="field"><label>空間或教室名稱 *</label><input id="vb2-sp-name" type="text" value="${h(existing?.name || '')}" placeholder="例：視聽教室、韻律教室"></div>
        <div class="field"><label>棟別與樓層 *</label><input id="vb2-sp-floor" type="text" value="${h(existing?.floor || '主棟 1F')}" placeholder="例：主棟 2F"></div>
        <div class="field"><label>空間分類</label>
          <select id="vb2-sp-cat">
            ${['戶外與球場', '專科與會議室', '1F 教室與空間', '2F–3F 普通教室'].map(c => `<option value="${c}" ${existing?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>工程鎖場比對關鍵字（逗號分隔）</label><input id="vb2-sp-kw" type="text" value="${h((existing?.keywords || []).join('、'))}" placeholder="例：視聽教室、禮堂"></div>
        <div class="field full"><label>空間代碼 spatial_code（選填，連動標案施工鎖場與 3D）</label><input id="vb2-sp-code" type="text" value="${h(existing?.spatial_code || '')}" placeholder="例：FAC-TRACK、FAC-COURT、BLD-HALL、BLD-KITCHEN"></div>
      </div>
    `, `
      ${existing ? `<button type="button" class="btn-danger" style="margin-right:auto" onclick="vb2HideSingleSpace('${h(existing.id)}')">🙈 隱藏此空間</button>` : ''}
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="vb2SaveCustomSpace('${h(editId)}')">💾 ${existing ? '儲存修改' : '新增空間'}</button>
    `);
  };

  window.vb2HideSingleSpace = async function(spaceId) {
    hideModal();
    const prev = [...getHiddenSpaceIds()];
    const next = [...new Set([...prev, spaceId])];
    const sp = getAllSpaces({ includeHidden: true }).find(s => s.id === spaceId);
    await store.upsert(TABLE_META, { id: META_MAIN_ID, hiddenIds: next, hidden_ids_json: JSON.stringify(next) }, 'id', {
      summary: `隱藏空間｜${sp?.name || spaceId}`,
      subType: 'META'
    });
    store.pushUndo(`已隱藏「${sp?.name || spaceId}」`, async () => {
      await store.upsert(TABLE_META, { id: META_MAIN_ID, hiddenIds: prev, hidden_ids_json: JSON.stringify(prev) }, 'id', {
        summary: '復原顯示空間',
        subType: 'META'
      });
    });
  };

  window.vb2SaveCustomSpace = async function(editId = '') {
    const name = String(document.getElementById('vb2-sp-name')?.value || '').trim();
    if (!name) return showToast('請輸入空間或教室名稱');
    const floor = String(document.getElementById('vb2-sp-floor')?.value || '校舍').trim();
    const category = document.getElementById('vb2-sp-cat')?.value || '專科與會議室';
    const rawKw = String(document.getElementById('vb2-sp-kw')?.value || '').trim();
    const kwList = [...new Set([name, ...rawKw.split(/[、,，\s]+/).filter(Boolean)])];
    const rawSpatialCode = String(document.getElementById('vb2-sp-code')?.value || '').trim().toUpperCase();

    const id = editId || store.nextId(TABLE_SPACES, 'id', 'VSP', 3);
    const prev = getAllSpaces({ includeHidden: true }).find(s => s.id === id);
    const spatialCode = rawSpatialCode || prev?.spatial_code || id;
    const aliases = parseSpatialCodes(spatialCode);
    const rec = {
      id,
      name,
      floor,
      category,
      spatial_code: spatialCode,
      spatial_aliases: aliases,
      spatial_aliases_json: JSON.stringify(aliases),
      room3d: prev?.room3d || name,
      keywords: kwList,
      keywords_json: JSON.stringify(kwList)
    };
    hideModal();
    await store.upsert(TABLE_SPACES, rec, 'id', { summary: `空間設定｜${name}`, subType: category });
    state.formSpaceId = id;
    showToast(`✅ 已${editId ? '更新' : '新增'}空間「${name}」`);
  };

  // --------------------------------------------------------------------------
  // 彈窗 5：📜 場地租借收費與保證金規則插槽（保留既有 Venue_Rules MAIN_RULES）
  // --------------------------------------------------------------------------
  window.vb2OpenFeeRulesModal = function() {
    const saved = getFeeRules();
    showModal('📜 場地開放收費與保證金規則（雲端同步）', `
      <div class="form-grid">
        <div class="field"><label>風雨球場／每時段場地費參考 (元)</label><input id="vb2-r-gym" type="number" value="${h(saved.gym_fee ?? '')}" placeholder="依學校場地開放辦法填入"></div>
        <div class="field"><label>教室／每間每時段場地費參考 (元)</label><input id="vb2-r-cls" type="number" value="${h(saved.cls_fee ?? '')}" placeholder="依學校場地開放辦法填入"></div>
        <div class="field"><label>冷氣電費計收標準</label><input id="vb2-r-ac" type="text" value="${h(saved.ac_rule ?? '')}" placeholder="例：每小時 XX 元或冷氣卡計費"></div>
        <div class="field"><label>保證金與復原退還規則</label><input id="vb2-r-dep" type="text" value="${h(saved.deposit_rule ?? '')}" placeholder="例：檢查場地復原清潔後無息退還"></div>
        <div class="field full"><label>辦法補充備註</label><textarea id="vb2-r-note" rows="3" placeholder="可記錄校內場地外借注意事項...">${h(saved.note ?? '')}</textarea></div>
      </div>
    `, `
      <button type="button" onclick="closeModal()">關閉</button>
      <button type="button" class="btn-primary" onclick="vb2SaveFeeRules()">💾 儲存收費規則</button>
    `);
  };

  window.vb2SaveFeeRules = async function() {
    const rec = {
      id: FEE_RULE_ID,
      gym_fee: document.getElementById('vb2-r-gym')?.value || '',
      cls_fee: document.getElementById('vb2-r-cls')?.value || '',
      ac_rule: document.getElementById('vb2-r-ac')?.value || '',
      deposit_rule: document.getElementById('vb2-r-dep')?.value || '',
      note: document.getElementById('vb2-r-note')?.value || ''
    };
    hideModal();
    await store.upsert(TABLE_RULES, rec, 'id', { summary: '場地租借收費規則設定', subType: 'RULES' });
    showToast('✅ 已儲存場地租借規則');
  };

  // --------------------------------------------------------------------------
  // 渲染單一節次格（共用給「單日全場地格」與「單場地週檢視」）
  // --------------------------------------------------------------------------
  function renderPeriodCellHTML(spaceId, ymd, period, pIdx, dayBookings, dayLocks) {
    const cellLocks = dayLocks.filter(l => l.space_id === spaceId && doesLockMatchPeriod(l, period));
    const cellBookings = dayBookings.filter(b => b.space_id === spaceId && doesBookingMatchPeriod(b, period));

    const isDraftSelected = !state.editingBookingId
      && state.rightTab === 'FORM'
      && state.formSpaceId === spaceId
      && state.formDate === ymd
      && timeToMin(state.formStartTime) < timeToMin(period.end)
      && timeToMin(state.formEndTime) > timeToMin(period.start);

    // 狀態 1：🚧 施工鎖場（斜紋紅底標示施工案名）
    if (cellLocks.length) {
      const lk = cellLocks[0];
      const shortProj = lk.project_name || lk.title;
      const rawTitle = String(lk.title || '');
      const titleText = rawTitle.startsWith('🚧') ? rawTitle : `🚧 ${rawTitle}`;
      const tip = `${titleText}（${lk.period_label || roc(ymd)}）— 點選檢視鎖場阻擋詳情`;
      return `
        <div class="vb2-cell is-locked" role="gridcell" tabindex="0"
             title="${h(tip)}" aria-label="${h(tip)}"
             onclick="vb2SelectEmptySlot('${h(spaceId)}','${h(ymd)}',${pIdx})"
             onkeydown="vb2CellKeydown(event,'EMPTY','${h(spaceId)}','${h(ymd)}',${pIdx})">
          <div class="vb2-cell-lock-txt">🚧 ${h(shortProj)}</div>
        </div>
      `;
    }

    // 狀態 2：🔵 已借用（顯示借用單位簡稱與時段，點選於右欄檢視／編輯）
    if (cellBookings.length) {
      const primary = cellBookings.find(b => b.id === state.editingBookingId) || cellBookings[0];
      const isEditingHit = state.editingBookingId && cellBookings.some(b => b.id === state.editingBookingId);
      const idsCsv = cellBookings.map(b => b.id).join(',');
      const tip = cellBookings.map(b => `${b.start_time}～${b.end_time}｜${b.borrower_unit}（${b.event_title}）`).join(' ／ ');
      const extraCnt = cellBookings.length > 1 ? ` +${cellBookings.length - 1}` : '';
      return `
        <div class="vb2-cell is-booked ${isEditingHit ? 'is-editing-hit' : ''}" role="gridcell" tabindex="0"
             title="${h(tip)}" aria-label="${h(tip)}"
             onclick="vb2InspectBooking('${h(primary.id)}','${h(idsCsv)}')"
             onkeydown="vb2CellKeydown(event,'BOOKED','${h(primary.id)}','${h(idsCsv)}',0)">
          <div class="vb2-cell-unit">${h(primary.borrower_unit)}${extraCnt}</div>
          <div class="vb2-cell-sub">${h(primary.start_time)}-${h(primary.end_time)}</div>
        </div>
      `;
    }

    // 狀態 3：🟢 空閒（可點選預帶登記）
    const freeTip = `${roc(ymd)} ${period.name}（${period.start}～${period.end}）空閒，點選預帶登記`;
    return `
      <div class="vb2-cell is-free ${isDraftSelected ? 'is-draft-sel' : ''}" role="gridcell" tabindex="0"
           title="${h(freeTip)}" aria-label="${h(freeTip)}"
           onclick="vb2SelectEmptySlot('${h(spaceId)}','${h(ymd)}',${pIdx})"
           onkeydown="vb2CellKeydown(event,'EMPTY','${h(spaceId)}','${h(ymd)}',${pIdx})">
        <span class="vb2-cell-free-lbl">${isDraftSelected ? '✓ 預選' : '＋ 空閒'}</span>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 主視圖渲染（100dvh 零外層捲動・雙視圖切換・右欄快速借用與兩級衝突防呆）
  // --------------------------------------------------------------------------
  function renderView(container) {
    if (!container) return;
    lastHostEl = container;
    injectStyles();

    const tdy = domain.todayIso();
    const periods = getPeriods();
    const allSpaces = getAllSpaces();
    const allSpacesInclHidden = getAllSpaces({ includeHidden: true });
    const hiddenCount = getHiddenSpaceIds().size;
    const allBookings = getAllBookings();

    // 確保選中空間合法
    if (allSpaces.length && !allSpacesInclHidden.some(s => s.id === state.formSpaceId)) {
      state.formSpaceId = allSpaces[0].id;
    }
    if (allSpaces.length && !allSpaces.some(s => s.id === state.weeklySpaceId)) {
      state.weeklySpaceId = allSpaces[0].id;
    }

    const spacesById = Object.fromEntries(allSpacesInclHidden.map(s => [s.id, s]));

    // 單日資料快取
    const dayBookings = allBookings.filter(b => b.date === state.viewDate);
    const dayLocks = getAutoProjectLocksForDate(state.viewDate);

    // 空間統計與類別篩選（供「📅 單日全場地格」使用）
    let lockedSpaceCnt = 0;
    let bookedSpaceCnt = 0;
    let freeSpaceCnt = 0;
    allSpaces.forEach(sp => {
      const hasL = dayLocks.some(l => l.space_id === sp.id);
      const hasB = dayBookings.some(b => b.space_id === sp.id);
      if (hasL) lockedSpaceCnt++;
      else if (hasB) bookedSpaceCnt++;
      else freeSpaceCnt++;
    });

    let visibleSpaces = allSpaces;
    if (state.category === '只看使用中') {
      visibleSpaces = allSpaces.filter(sp =>
        dayLocks.some(l => l.space_id === sp.id) || dayBookings.some(b => b.space_id === sp.id)
      );
    } else if (state.category !== '全部空間') {
      visibleSpaces = allSpaces.filter(sp => sp.category === state.category);
    }

    // 週檢視（週一～週日 7 列）資料準備
    const weekMon = getMondayOfWeek(state.viewDate);
    const weekSun = shiftIsoDays(weekMon, 6);
    const weekDays = Array.from({ length: 7 }, (_, i) => shiftIsoDays(weekMon, i));
    const weekBookingsMap = {};
    const weekLocksMap = {};
    if (state.viewMode === 'WEEKLY_SINGLE') {
      weekDays.forEach(d => {
        weekBookingsMap[d] = allBookings.filter(b => b.date === d && b.space_id === state.weeklySpaceId);
        weekLocksMap[d] = getAutoProjectLocksForDate(d).filter(l => l.space_id === state.weeklySpaceId);
      });
    }

    // 右欄即時衝突狀態
    const chk = checkVenueTimeConflict(
      [state.formSpaceId],
      state.formDate,
      state.formStartTime,
      state.formEndTime,
      state.editingBookingId
    );
    const saveBtnState = computeSaveButtonState(chk);
    const formLocksToday = getAutoProjectLocksForDate(state.formDate).filter(l => l.space_id === state.formSpaceId);
    const feeRules = getFeeRules();
    const hasFeeHint = Boolean(feeRules.gym_fee || feeRules.cls_fee || feeRules.ac_rule);

    // 右欄明細清單（依當前視圖顯示當日或該場地整週預約）
    const listScopeBookings = state.viewMode === 'WEEKLY_SINGLE'
      ? allBookings.filter(b => b.space_id === state.weeklySpaceId && b.date >= weekMon && b.date <= weekSun)
      : dayBookings;

    container.innerHTML = `
      <div class="vb2-shell" id="vb2-root">
        <!-- 頂部導覽與工具列 -->
        <header class="vb2-toolbar">
          <div class="vb2-tb-group">
            <div class="vb2-seg" role="tablist" aria-label="場地檢視模式切換">
              <button type="button" role="tab" aria-selected="${state.viewMode === 'DAILY_ALL'}"
                      class="vb2-seg-btn ${state.viewMode === 'DAILY_ALL' ? 'is-active' : ''}"
                      onclick="vb2SetViewMode('DAILY_ALL')">📅 單日全場地格</button>
              <button type="button" role="tab" aria-selected="${state.viewMode === 'WEEKLY_SINGLE'}"
                      class="vb2-seg-btn ${state.viewMode === 'WEEKLY_SINGLE' ? 'is-active' : ''}"
                      onclick="vb2SetViewMode('WEEKLY_SINGLE')">🗓️ 單場地週檢視</button>
            </div>

            ${state.viewMode === 'DAILY_ALL' ? `
              <span class="vb2-roc-headline">${h(roc(state.viewDate, { withWeekday: true }))}</span>
              <button type="button" class="btn-sm" onclick="vb2ShiftDate(-1)">◀ 前一天</button>
              <button type="button" class="btn-sm ${state.viewDate === tdy ? 'btn-primary' : ''}" onclick="vb2SetDate('${tdy}')">今日</button>
              <button type="button" class="btn-sm" onclick="vb2ShiftDate(1)">後一天 ▶</button>
              <input type="date" class="vb2-date-input" aria-label="選擇檢視日期" value="${h(state.viewDate)}" onchange="vb2SetDate(this.value)">
            ` : `
              <select class="vb2-space-select" aria-label="選擇週檢視場地" onchange="vb2SetWeeklySpace(this.value)">
                ${allSpaces.map(sp => `<option value="${h(sp.id)}" ${sp.id === state.weeklySpaceId ? 'selected' : ''}>${h(sp.name)} (${h(sp.floor)})</option>`).join('')}
              </select>
              <span class="vb2-roc-headline">${h(roc(weekMon, { withWeekday: true }))} ～ ${h(roc(weekSun, { withWeekday: true }))}</span>
              <button type="button" class="btn-sm" onclick="vb2ShiftDate(-7)">◀ 上一週</button>
              <button type="button" class="btn-sm ${tdy >= weekMon && tdy <= weekSun ? 'btn-primary' : ''}" onclick="vb2SetDate('${tdy}')">本週</button>
              <button type="button" class="btn-sm" onclick="vb2ShiftDate(7)">下一週 ▶</button>
              <input type="date" class="vb2-date-input" aria-label="跳至指定日期所在週" value="${h(state.viewDate)}" onchange="vb2SetDate(this.value)">
            `}
          </div>

          <div class="vb2-tb-group">
            <button type="button" class="btn-sm" onclick="vb2OpenPeriodSettingsModal()">⚙️ 節次時間設定</button>
            <button type="button" class="btn-sm" onclick="vb2OpenManualLockModal()">🚧 施工鎖場</button>
            <button type="button" class="btn-sm" onclick="vb2OpenManageSpacesModal()">🗂️ 空間管理${hiddenCount ? ` (藏${hiddenCount})` : ''}</button>
            <button type="button" class="btn-sm" onclick="vb2OpenFeeRulesModal()">📜 租用規則</button>
          </div>
        </header>

        <!-- 主體雙欄：左欄 68% 10 節次格狀看板 ＋ 右欄 32% 快速預帶借用與衝突防呆 -->
        <div class="vb2-body">
          <!-- 左欄 -->
          <section class="vb2-pane" aria-label="學校 10 節次場地借用時段格">
            <div class="vb2-pane-hd">
              ${state.viewMode === 'DAILY_ALL' ? `
                <div class="vb2-cat-pills">
                  ${CATEGORIES.map(cat => `
                    <button type="button" class="vb2-cat-pill ${state.category === cat ? 'is-active' : ''}"
                            onclick="vb2SetCategory('${h(cat)}')">${h(cat)}</button>
                  `).join('')}
                </div>
                <div class="vb2-legend">
                  <span class="vb2-stat-chip">🟢 全空 ${freeSpaceCnt}</span>
                  <span class="vb2-stat-chip">🔵 已借 ${bookedSpaceCnt}</span>
                  ${lockedSpaceCnt ? `<span class="vb2-stat-chip" style="border-color:var(--vb2-lock-border);color:var(--vb2-lock-fg)">🚧 鎖場 ${lockedSpaceCnt}</span>` : ''}
                  <button type="button" class="btn-sm btn-primary" onclick="vb2OpenSpaceModal('')">＋ 新增空間</button>
                </div>
              ` : `
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong style="font-size:14px;color:var(--text-primary,#1C1917)">🏟️ ${h(spacesById[state.weeklySpaceId]?.name || '')} — 整週 10 節次空檔總覽</strong>
                  <span class="vb2-stat-chip">${h(spacesById[state.weeklySpaceId]?.floor || '')}・${h(spacesById[state.weeklySpaceId]?.category || '')}</span>
                </div>
                <div class="vb2-legend">
                  <span>點選任一「＋ 空閒」格即可於右欄預帶登記</span>
                  <button type="button" class="btn-sm" onclick="vb2OpenSpaceModal('${h(state.weeklySpaceId)}')">✎ 編輯此空間</button>
                </div>
              `}
            </div>

            <div class="vb2-grid-scroll ga-pane-scroll">
              <div class="vb2-grid" role="grid" aria-label="10節次場地時段表">
                <div class="vb2-grid-head" role="rowgroup">
                  <div class="vb2-grid-row" role="row">
                    <div class="vb2-th vb2-th-lead" role="columnheader">
                      ${state.viewMode === 'DAILY_ALL' ? '場地／教室' : '星期／民國日'}
                    </div>
                    ${periods.map(p => `
                      <div class="vb2-th" role="columnheader" title="${h(p.name)} ${h(p.start)}～${h(p.end)}">
                        <span class="vb2-th-name">${h(p.name)}</span>
                        <span class="vb2-th-time">${h(p.start)}</span>
                        <span class="vb2-th-time">${h(p.end)}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <div class="vb2-grid-body" role="rowgroup">
                  ${state.viewMode === 'DAILY_ALL' ? (
                    visibleSpaces.length ? visibleSpaces.map(sp => `
                      <div class="vb2-grid-row ${sp.id === state.formSpaceId ? 'is-selected' : ''}" role="row">
                        <div class="vb2-row-lead" role="rowheader">
                          <div class="vb2-space-name" title="點擊切換「${h(sp.name)}」單場地週檢視"
                               onclick="vb2SetViewMode('WEEKLY_SINGLE','${h(sp.id)}')">${h(sp.name)}</div>
                          <div class="vb2-space-meta">
                            <span>${h(sp.floor)}</span>
                            <span style="display:inline-flex;gap:4px">
                              <button type="button" class="vb2-mini-link" title="編輯空間名稱與分類" onclick="vb2OpenSpaceModal('${h(sp.id)}', event)">✎</button>
                              <a class="vb2-mini-link" href="./campus-3d.html?focus=${encodeURIComponent(sp.spatial_code || sp.id)}&room=${encodeURIComponent(sp.room3d || sp.name)}"
                                 target="_blank" rel="noopener" title="開啟 3D 校舍定位">3D↗</a>
                            </span>
                          </div>
                        </div>
                        ${periods.map((p, pIdx) => renderPeriodCellHTML(sp.id, state.viewDate, p, pIdx, dayBookings, dayLocks)).join('')}
                      </div>
                    `).join('') : `
                      <div style="padding:28px 16px;text-align:center;font-size:14px;color:var(--text-muted,#57534E)">
                        目前篩選分類下尚無場地資料。
                        <div style="margin-top:8px">
                          <button type="button" class="btn-sm" onclick="vb2SetCategory('全部空間')">顯示全部空間</button>
                          <button type="button" class="btn-sm btn-primary" onclick="vb2OpenManageSpacesModal()">🗂️ 開啟空間管理</button>
                        </div>
                      </div>
                    `
                  ) : (
                    weekDays.map(d => {
                      const dt = parseIsoLocal(d);
                      const wd = dt ? WEEKDAYS[dt.getDay()] : '';
                      const isToday = d === tdy;
                      return `
                        <div class="vb2-grid-row ${isToday ? 'is-today-row' : ''}" role="row">
                          <div class="vb2-row-lead" role="rowheader">
                            <div style="font-size:13px;font-weight:800;color:var(--text-primary,#1C1917)">
                              週${h(wd)}${isToday ? '・今日' : ''}
                            </div>
                            <div class="tabular-nums" style="font-size:12.5px;font-weight:700;color:var(--brand-primary,#7C4A21)">
                              ${h(roc(d))}
                            </div>
                          </div>
                          ${periods.map((p, pIdx) => renderPeriodCellHTML(
                            state.weeklySpaceId,
                            d,
                            p,
                            pIdx,
                            weekBookingsMap[d] || [],
                            weekLocksMap[d] || []
                          )).join('')}
                        </div>
                      `;
                    }).join('')
                  )}
                </div>
              </div>
            </div>
          </section>

          <!-- 右欄：快速借用登記 ／ 詳情編輯面板 -->
          <section class="vb2-pane" aria-label="快速借用登記與衝突檢核面板">
            <div class="vb2-pane-hd">
              <div class="vb2-seg" role="tablist">
                <button type="button" class="vb2-seg-btn ${state.rightTab === 'FORM' ? 'is-active' : ''}"
                        onclick="vb2SetRightTab('FORM')">
                  ${state.editingBookingId ? '🔵 檢視／編輯借用' : '✍️ 快速借用登記'}
                </button>
                <button type="button" class="vb2-seg-btn ${state.rightTab === 'LIST' ? 'is-active' : ''}"
                        onclick="vb2SetRightTab('LIST')">
                  📋 ${state.viewMode === 'WEEKLY_SINGLE' ? '本週明細' : '當日明細'} (${listScopeBookings.length})
                </button>
              </div>
              ${state.editingBookingId ? `
                <button type="button" class="btn-sm" onclick="vb2ResetNewForm()">＋ 改登新單</button>
              ` : ''}
            </div>

            ${state.rightTab === 'LIST' ? `
              <div class="vb2-right-scroll ga-pane-scroll">
                <div style="font-size:13.5px;font-weight:800;color:var(--brand-primary,#7C4A21)">
                  ${state.viewMode === 'WEEKLY_SINGLE'
                    ? `🗓️ ${h(spacesById[state.weeklySpaceId]?.name || '')} 本週預約 (${listScopeBookings.length} 筆)`
                    : `📅 ${h(roc(state.viewDate, { withWeekday: true }))} 當日預約 (${listScopeBookings.length} 筆)`}
                </div>
                ${listScopeBookings.length ? listScopeBookings.map(b => `
                  <div class="vb2-list-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <strong style="font-size:13.5px;color:var(--text-primary,#1C1917)">${h(b.space_name)}</strong>
                      <span class="vb2-stat-chip">${h(roc(b.date, { noYear: true }))} ${h(b.start_time)}～${h(b.end_time)}</span>
                    </div>
                    <div style="font-size:13px;font-weight:700;color:var(--text-secondary,#44403C)">
                      ${h(b.borrower_unit)} — ${h(b.event_title)}
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:2px">
                      <span style="font-size:12px;color:var(--text-muted,#57534E)">${h(b.fee_status)}${b.ac_key_note ? `｜🔑 ${h(b.ac_key_note)}` : ''}</span>
                      <span style="display:inline-flex;gap:4px">
                        <button type="button" class="btn-sm" onclick="vb2InspectBooking('${h(b.id)}')">編輯</button>
                        <button type="button" class="btn-sm btn-danger" onclick="vb2DeleteBooking('${h(b.id)}','${h(b.space_name + ' ' + b.event_title)}')">取消</button>
                      </span>
                    </div>
                  </div>
                `).join('') : `
                  <div style="padding:20px 10px;text-align:center;font-size:13px;color:var(--text-muted,#57534E)">
                    尚無預約紀錄，直接點選左側「＋ 空閒」節次格即可快速預帶登記！
                  </div>
                `}
              </div>
            ` : `
              <div class="vb2-right-scroll ga-pane-scroll">
                <!-- 兩級衝突防呆橫幅區（即時反映施工鎖場阻擋或時段重疊核取方塊） -->
                <div id="vb2-conflict-zone">${buildConflictBannerHTML(chk)}</div>

                ${state.editingBookingId && state.slotBookingCandidates.length > 1 ? `
                  <div style="padding:6px 9px;border-radius:8px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;font-weight:700">
                    <span>同節次共用單切換：</span>
                    ${state.slotBookingCandidates.map((cid, idx) => `
                      <button type="button" class="btn-sm ${cid === state.editingBookingId ? 'btn-primary' : ''}"
                              onclick="vb2InspectBooking('${h(cid)}','${h(state.slotBookingCandidates.join(','))}')">第 ${idx + 1} 筆</button>
                    `).join('')}
                  </div>
                ` : ''}

                <!-- 預帶場地、民國日期與連續節次摘要卡 -->
                <div class="vb2-slot-summary">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                    <span style="font-size:12px;font-weight:800;color:var(--text-muted,#57534E)">
                      ${state.editingBookingId ? `編輯單號：${h(state.editingBookingId)}` : '點選左側空格自動預帶（再點後續節次可連選）'}
                    </span>
                    ${state.editingBookingId ? `
                      <button type="button" class="vb2-mini-link"
                              onclick="vb2StartSharedBookingInSlot('${h(state.formSpaceId)}','${h(state.formDate)}','${h(state.formStartTime)}','${h(state.formEndTime)}')">
                        ＋ 同格共用加登
                      </button>
                    ` : ''}
                  </div>
                  <div class="tabular-nums" style="font-size:14px;font-weight:800;color:var(--brand-primary,#7C4A21)">
                    ${h(spacesById[state.formSpaceId]?.name || state.formSpaceId)}｜${h(roc(state.formDate, { withWeekday: true }))} ${h(state.formStartTime)}～${h(state.formEndTime)}
                  </div>
                </div>

                <!-- 場地與日期（預帶後仍可微調） -->
                <div class="form-grid" style="gap:8px 10px">
                  <div class="field">
                    <label>借用場地／教室 *</label>
                    <select id="vb2-f-space" onchange="vb2OnFormSpaceOrDateChange()">
                      ${allSpacesInclHidden.map(sp => `
                        <option value="${h(sp.id)}" ${sp.id === state.formSpaceId ? 'selected' : ''}>${h(sp.name)}</option>
                      `).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label>借用日期（${h(roc(state.formDate))}）*</label>
                    <input id="vb2-f-date" type="date" value="${h(state.formDate)}" onchange="vb2OnFormSpaceOrDateChange()">
                  </div>
                </div>

                <!-- 10 節次連續勾選器 ＋ 自動換算精確起迄時間 -->
                <div class="field">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                    <label>連續節次選擇（起：${h(periods[state.formStartIdx]?.name || '')} ～ 迄：${h(periods[state.formEndIdx]?.name || '')}）</label>
                    <select aria-label="快速選擇連續結束節次" style="padding:2px 6px;border-radius:6px;border:1px solid var(--border-strong,#D6CBB9);font-size:12px;font-weight:700;background:var(--bg-surface,#FFF);color:var(--text-primary,#1C1917)"
                            onchange="vb2ClickPeriodRange(this.value, 'END')">
                      ${periods.map((p, idx) => idx >= state.formStartIdx ? `
                        <option value="${idx}" ${idx === state.formEndIdx ? 'selected' : ''}>連續至：${h(p.name)} (${h(p.end)})</option>
                      ` : '').join('')}
                    </select>
                  </div>
                  <div class="vb2-period-picker" role="group" aria-label="點選起始與連續結束節次">
                    ${periods.map((p, idx) => {
                      const inRange = timeToMin(state.formStartTime) < timeToMin(p.end) && timeToMin(state.formEndTime) > timeToMin(p.start);
                      const isLockedSlot = formLocksToday.some(l => doesLockMatchPeriod(l, p));
                      return `
                        <div class="vb2-p-chip ${inRange ? 'is-in-range' : ''} ${isLockedSlot ? 'is-locked-slot' : ''}"
                             role="button" tabindex="0"
                             title="${h(p.name)}（${h(p.start)}～${h(p.end)}）"
                             onclick="vb2ClickPeriodRange(${idx}, 'AUTO')"
                             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();vb2ClickPeriodRange(${idx},'AUTO');}">
                          ${h(p.name)}
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>

                <div class="form-grid" style="gap:8px 10px">
                  <div class="field">
                    <label>開始時間</label>
                    <input id="vb2-f-start" type="time" value="${h(state.formStartTime)}" onchange="vb2OnManualTimeChange()">
                  </div>
                  <div class="field">
                    <label>結束時間</label>
                    <input id="vb2-f-end" type="time" value="${h(state.formEndTime)}" onchange="vb2OnManualTimeChange()">
                  </div>
                  <div class="field">
                    <label>借用單位／申請人 *</label>
                    <input id="vb2-f-unit" type="text" value="${h(state.draft.borrower_unit)}"
                           placeholder="例：教務處／羽球社 王老師"
                           oninput="vb2SyncDraftField('borrower_unit', this.value)"
                           onkeydown="vb2FormEnterCheck(event)">
                  </div>
                  <div class="field">
                    <label>借用事由 *</label>
                    <input id="vb2-f-title" type="text" value="${h(state.draft.event_title)}"
                           placeholder="例：公開觀課、週末社團練習"
                           oninput="vb2SyncDraftField('event_title', this.value)"
                           onkeydown="vb2FormEnterCheck(event)">
                  </div>
                  <div class="field">
                    <label>借用性質</label>
                    <select id="vb2-f-type" onchange="vb2SyncDraftField('borrower_type', this.value)">
                      ${['校內處室／教學', '校外短期租借', '社區運動團體', '國家考試／試場'].map(opt => `
                        <option value="${opt}" ${state.draft.borrower_type === opt ? 'selected' : ''}>${opt}</option>
                      `).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label>收費／保證金狀態</label>
                    <select id="vb2-f-fee" onchange="vb2SyncDraftField('fee_status', this.value)">
                      ${['校內／公務免收費', '待核計場地費', '已收訖場地費及保證金'].map(opt => `
                        <option value="${opt}" ${state.draft.fee_status === opt ? 'selected' : ''}>${opt}</option>
                      `).join('')}
                    </select>
                  </div>
                  <div class="field full">
                    <label>冷氣卡／鑰匙與聯絡備註（選填）</label>
                    <input id="vb2-f-note" type="text" value="${h(state.draft.ac_key_note)}"
                           placeholder="例：總務處領冷氣卡 1 張、活動後復原桌椅"
                           oninput="vb2SyncDraftField('ac_key_note', this.value)"
                           onkeydown="vb2FormEnterCheck(event)">
                  </div>
                </div>

                ${hasFeeHint ? `
                  <div style="font-size:12px;color:var(--text-muted,#57534E);padding:5px 8px;border-radius:7px;background:var(--bg-subtle,#FAF6F0)">
                    📜 收費參考：${feeRules.gym_fee ? `球場 $${h(feeRules.gym_fee)} ` : ''}${feeRules.cls_fee ? `教室 $${h(feeRules.cls_fee)} ` : ''}${feeRules.ac_rule ? `｜冷氣：${h(feeRules.ac_rule)}` : ''}
                  </div>
                ` : ''}
              </div>

              <div class="vb2-right-ft">
                ${state.editingBookingId ? `
                  <button type="button" class="btn-sm btn-danger"
                          onclick="vb2DeleteBooking('${h(state.editingBookingId)}','${h((spacesById[state.formSpaceId]?.name || '') + ' ' + state.draft.event_title)}')">
                    🗑️ 取消此筆借用
                  </button>
                ` : `
                  <span style="font-size:12px;font-weight:600;color:var(--text-muted,#57534E)">存檔後 8 秒內可復原</span>
                `}
                <button type="button" id="vb2-save-btn" class="btn-primary vb2-save-btn"
                        ${saveBtnState.disabled ? 'disabled' : ''}
                        onclick="vb2SaveBooking()">${h(saveBtnState.label)}</button>
              </div>
            `}
          </section>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 戰情室黃金指標磚與急迫度提醒對接
  // --------------------------------------------------------------------------
  function getSummaryTile() {
    const tdy = domain.todayIso();
    const allB = getAllBookings();
    const todayB = allB.filter(b => b.date === tdy);
    const weekB = allB.filter(b => {
      const d = domain.daysBetween(tdy, b.date);
      return d !== null && d >= 0 && d <= 7;
    });
    const locks = getAutoProjectLocksForDate(tdy);
    const unpaid = weekB.filter(b => b.fee_status === '待核計場地費').length;
    const subText = todayB.length
      ? `今日：${todayB[0].space_name} ${todayB[0].start_time}`
      : locks.length
      ? `🚧 今日施工／管制鎖場 ${locks.length} 處`
      : `全校 ${getAllSpaces().length} 處空間 10 節次可借`;

    return {
      id: 'venue-board',
      icon: 'map',
      title: '場地與教室',
      count: todayB.length || weekB.length,
      kpi: String(todayB.length || weekB.length),
      unit: todayB.length ? '場今日借用' : '場本週預約',
      tone: unpaid > 0 || locks.length > 0 ? 'amber' : 'teal',
      redCount: 0,
      amberCount: unpaid,
      hint: subText,
      subText
    };
  }

  function getAlerts(_appData, today) {
    const tdy = today || domain.todayIso();
    const upcoming = getAllBookings().filter(b => {
      const d = domain.daysBetween(tdy, b.date);
      return d !== null && d >= 0 && d <= 3 && b.fee_status === '待核計場地費';
    });
    return upcoming.map(b => {
      const navFn = () => {
        state.viewDate = b.date;
        state.formDate = b.date;
        if (typeof switchTab === 'function') switchTab('venue-board');
      };
      return {
        id: `venue-fee-${b.id}`,
        module: 'venue-board',
        level: 'amber',
        badge: '場地待收費',
        title: `${b.space_name}｜${b.borrower_unit}（${b.event_title}）`,
        dueDate: b.date,
        isStatutorySla: false,
        actionHint: `${roc(b.date)} ${b.start_time}～${b.end_time} 借用，請確認場地費與冷氣卡／鑰匙交接`,
        action: navFn,
        onAction: navFn
      };
    });
  }

  registry.registerModule({
    id: 'venue-board',
    title: '場地與教室',
    navGroup: 'ops',
    icon: 'map',
    getSummaryTile,
    getAlerts,
    renderView
  });

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/modules/venues-v2.js', 'v2.0', '學校 10 節次雙視圖場地借用看板與兩級衝突防呆');
  }
})();
