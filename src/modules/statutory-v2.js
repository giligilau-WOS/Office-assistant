/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【模組 F1】小額與法定採購三軌精算工作台
 * File: src/modules/statutory-v2.js
 * 遵循規範：UI_DESIGN_RULES.md §0–§7、AGENTS.md
 *
 * 核心能力：
 * 1. 三軌獨立分母精算（嚴禁混算）：
 *    ① 《政府採購法》§14 同性質小額累計防拆單（上限 NT$ 150,000；120,000 橘燈預警）
 *    ② 🌿 綠色採購指定品項達成率（目標 >= 95%，自動精算尚差達標金額）
 *    ③ 🤝 身障優先採購義務品項達成率（法定 >= 5%，自動精算尚差達標金額）
 *    支援民國年度切換、與 Projects 小額／共契標案自動勾稽及排除重複計入切換。
 * 2. 頂部「單行快速新增列（.ga-quick-add-bar）」— 5 秒記完一筆發票：
 *    支援中文輸入法安全 Enter（isImeSafeEnter）連續入帳、自動清空品名與金額並回焦品名欄、
 *    呼叫 GA_V2.fx.celebrateCheck 微互動與 8 秒 Undo 復原。
 * 3. §14 即時超限防拆單預警橫條：
 *    於快速新增列與右側編輯表單輸入金額或切換 §14 分類時，當下即時試算累計與剩餘額度。
 * 4. 100% 雲端歷史動態記憶常用品項與廠商（零硬編碼真實廠商／統編／個資）：
 *    自動統計 Statutory_Purchases 與 Projects 出現頻率前 15 項品名與前 15 家廠商，
 *    智慧記憶品名對應之歷史 §14 分類與綠／優採勾選，提供 datalist 與快選膠囊。
 * 5. 100dvh 左右雙欄工作台（.ga-md-shell）：
 *    零外層捲動、可搜尋／五維篩選台帳清單 ＋ 右側完整檢視編輯面板與九大分類尺規。
 * ============================================================================
 */
(function initStatutoryV2() {
  const TABLE_NAME = 'Statutory_Purchases';
  const EXT_KEY = 'STAT_PROC';

  const CATEGORIES = [
    '水電零星修繕',
    '冷氣空調維修',
    '印刷與文宣品',
    '資訊耗材設備',
    '清潔與環境衛生',
    '教學與體育用品',
    '便當餐盒與茶點',
    '校舍土木零星修繕',
    '其他庶務採購'
  ];

  const GREEN_OPTIONS = [
    { value: 'NONE', label: '非指定品項（不計入綠採分母）', short: '非指定' },
    { value: 'CERTIFIED', label: '🌿 指定品項・具環保標章（進分子＋分母）', short: '🌿 環保標章' },
    { value: 'UNCERTIFIED', label: '⚠️ 指定品項・無標章未專簽（只進分母，拉低達成率）', short: '⚠️ 指定無標章' },
    { value: 'EXEMPT_APPROVED', label: '📄 指定品項・已專簽核准不統計（不進分母）', short: '專簽免計' }
  ];

  const PRIO_OPTIONS = [
    { value: 'NONE', label: '非義務品項（不計入優採分母）', short: '非義務' },
    { value: 'PRIORITY_ORG', label: '🤝 義務品項・優採合格機構／庇護工場（進分子＋分母）', short: '🤝 優採機構' },
    { value: 'GENERAL_VENDOR', label: '⚠️ 義務品項（餐盒／印刷／清潔等）・一般廠商（只進分母）', short: '⚠️ 義務一般廠' }
  ];

  const PRIO_ORG_TYPES = [
    '',
    '庇護工場',
    '身心障礙福利機構',
    '身心障礙福利團體',
    '優採網路平台合格廠商'
  ];

  // --------------------------------------------------------------------------
  // 底座橋接與安全工具函式
  // --------------------------------------------------------------------------
  function getStore() {
    return (window.GA_V2 && window.GA_V2.store) || null;
  }

  function getDomain() {
    return (window.GA_V2 && window.GA_V2.domain) || null;
  }

  function getFx() {
    return (window.GA_V2 && window.GA_V2.fx) || null;
  }

  function getRegistry() {
    return (window.GA_V2 && window.GA_V2.registry) || window.GA_CORE || null;
  }

  function cloneDeep(obj) {
    return obj ? JSON.parse(JSON.stringify(obj)) : obj;
  }

  function esc(val) {
    const dom = getDomain();
    if (dom && typeof dom.escHtml === 'function') return dom.escHtml(val);
    if (typeof window.esc === 'function') return window.esc(val);
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    const dom = getDomain();
    if (dom && typeof dom.todayIso === 'function') return dom.todayIso();
    if (typeof todayStr === 'function') return todayStr();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatRoc(isoDate, opts = {}) {
    const dom = getDomain();
    if (dom && typeof dom.formatRoc === 'function') return dom.formatRoc(isoDate, opts);
    if (window.GA_CORE && typeof window.GA_CORE.formatRocDate === 'function') {
      return window.GA_CORE.formatRocDate(isoDate, opts);
    }
    if (!isoDate) return '-';
    const m = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(isoDate);
    const ry = Number(m[1]) - 1911;
    return opts.noYear ? `${m[2]}/${m[3]}` : `${ry}/${m[2]}/${m[3]}`;
  }

  function parseRoc(raw) {
    const dom = getDomain();
    if (dom && typeof dom.parseRoc === 'function') return dom.parseRoc(raw);
    if (window.GA_CORE && typeof window.GA_CORE.parseFlexibleRocDate === 'function') {
      return window.GA_CORE.parseFlexibleRocDate(raw);
    }
    return String(raw || '').trim();
  }

  function fmtNt(num) {
    const n = Math.round(Number(num) || 0);
    return 'NT$ ' + n.toLocaleString('zh-TW');
  }

  function fmtNum(num) {
    return Math.round(Number(num) || 0).toLocaleString('zh-TW');
  }

  function safeParseJson(raw, fallback) {
    if (typeof parseJSON === 'function') return parseJSON(raw, fallback);
    if (!raw) return fallback;
    if (typeof raw === 'object') return raw;
    try {
      return JSON.parse(raw);
    } catch (_e) {
      return fallback;
    }
  }

  function cloneDeep(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_e) {
      return Array.isArray(obj) ? obj.slice() : { ...obj };
    }
  }

  function toSafeAmount(val) {
    if (val === null || val === undefined || val === '') return 0;
    const cleaned = typeof val === 'string' ? val.replace(/[,\s]/g, '') : val;
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n;
  }

  function notifyToast(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  function isImeSafeEnter(ev) {
    const dom = getDomain();
    if (dom && typeof dom.isImeSafeEnter === 'function') return dom.isImeSafeEnter(ev);
    if (!ev || ev.key !== 'Enter') return false;
    if (ev.isComposing || ev.keyCode === 229) return false;
    return true;
  }

  function isMicroProject(project) {
    const dom = getDomain();
    if (dom && typeof dom.isMicroPurchase === 'function') return dom.isMicroPurchase(project);
    if (window.GA_CORE && typeof window.GA_CORE.isMicroPurchaseProject === 'function') {
      return window.GA_CORE.isMicroPurchaseProject(project);
    }
    return false;
  }

  function inferQuarter(ymd) {
    const m = parseInt(String(ymd || '').slice(5, 7), 10);
    if (!m || Number.isNaN(m)) return 'Q4';
    if (m <= 3) return 'Q1';
    if (m <= 6) return 'Q2';
    if (m <= 9) return 'Q3';
    return 'Q4';
  }

  function inferFiscalYear(ymd) {
    const m = String(ymd || '').trim().match(/^(\d{4})-/);
    if (m) {
      const ry = parseInt(m[1], 10) - 1911;
      if (ry > 0) return String(ry);
    }
    return '';
  }

  function inferProjectCategory(p) {
    const nm = String((p && p.project_name) || '');
    if (/冷氣|空調/.test(nm)) return '冷氣空調維修';
    if (/水電|照明|燈具|電力/.test(nm)) return '水電零星修繕';
    if (/印刷|聯絡簿|講義|畢業紀念冊|海報|文宣/.test(nm)) return '印刷與文宣品';
    if (/資訊|電腦|網路|碳粉|印表機|投影|平板/.test(nm)) return '資訊耗材設備';
    if (/清潔|消毒|水塔|環境|垃圾|除草|病媒/.test(nm)) return '清潔與環境衛生';
    if (/餐盒|便當|點心|茶水|餐點/.test(nm)) return '便當餐盒與茶點';
    if (/體育|球|教學|圖書|教具|實驗/.test(nm)) return '教學與體育用品';
    if (/工程|修繕|廁所|跑道|防水|油漆|門窗|地坪/.test(nm)) return '校舍土木零星修繕';
    return '其他庶務採購';
  }

  function normalizeGreenTrack(r) {
    if (!r) return 'NONE';
    const gt = String(r.green_track || '').trim();
    if (['NONE', 'CERTIFIED', 'UNCERTIFIED', 'EXEMPT_APPROVED'].includes(gt)) return gt;
    const ig = r.is_green;
    if (ig === true || String(ig).toUpperCase() === 'TRUE' || ig === 'CERTIFIED') return 'CERTIFIED';
    if (ig === 'UNCERTIFIED' || ig === 'EXEMPT_APPROVED') return ig;
    if (r.green_mark_no && String(r.green_mark_no).trim()) return 'CERTIFIED';
    return 'NONE';
  }

  function normalizePriorityTrack(r) {
    if (!r) return 'NONE';
    const pt = String(r.priority_track || '').trim();
    if (['NONE', 'PRIORITY_ORG', 'GENERAL_VENDOR'].includes(pt)) return pt;
    const ip = r.is_priority;
    if (ip === true || String(ip).toUpperCase() === 'TRUE' || ip === 'PRIORITY_ORG') return 'PRIORITY_ORG';
    if (ip === 'GENERAL_VENDOR') return 'GENERAL_VENDOR';
    if (r.priority_org_type && String(r.priority_org_type).trim()) return 'PRIORITY_ORG';
    return 'NONE';
  }

  function normalizeCountInSec14(val) {
    if (val === false) return false;
    const s = String(val ?? '').trim().toUpperCase();
    if (s === 'FALSE' || s === '0' || s === 'NO' || s === '否') return false;
    return true;
  }

  function normalizeManualRecord(r, fallbackFy) {
    if (!r || typeof r !== 'object') return null;
    const rawDate = String(r.purchase_date || '').slice(0, 10);
    const fy = String(r.fiscal_year || inferFiscalYear(rawDate) || fallbackFy || '');
    const title = String(r.item_name || r.item_title || '').trim();
    const cat = CATEGORIES.includes(r.category) ? r.category : '其他庶務採購';
    const greenTrack = normalizeGreenTrack(r);
    const prioTrack = normalizePriorityTrack(r);
    return {
      ...r,
      id: String(r.id || ''),
      fiscal_year: fy,
      purchase_date: rawDate,
      quarter: r.quarter || inferQuarter(rawDate),
      item_name: title,
      item_title: title,
      category: cat,
      vendor_name: String(r.vendor_name || '').trim(),
      amount: toSafeAmount(r.amount),
      count_in_sec14: normalizeCountInSec14(r.count_in_sec14),
      green_track: greenTrack,
      is_green: greenTrack === 'CERTIFIED' ? true : (greenTrack === 'NONE' ? false : greenTrack),
      green_mark_no: String(r.green_mark_no || '').trim(),
      priority_track: prioTrack,
      is_priority: prioTrack === 'PRIORITY_ORG' ? true : (prioTrack === 'NONE' ? false : prioTrack),
      priority_org_type: String(r.priority_org_type || '').trim(),
      voucher_no: String(r.voucher_no || '').trim(),
      note: String(r.note || '').trim(),
      source: 'MANUAL'
    };
  }

  // --------------------------------------------------------------------------
  // 模組狀態管理
  // --------------------------------------------------------------------------
  const currentRocYear = String(new Date().getFullYear() - 1911);

  const state = {
    fiscalYear: currentRocYear,
    filterTab: 'ALL',      // ALL | SEC14 | GREEN | PRIO | PROJECT
    quarter: 'ALL',        // ALL | Q1 | Q2 | Q3 | Q4
    categoryFilter: '',    // 點選九大分類尺規時可聚焦單一類別
    searchQuery: '',
    selectedId: '',        // 選中之紀錄 ID，或 '__NEW__' 代表右側新增完整表單
    rightTab: 'DETAIL',    // DETAIL | SEC14_BARS
    showExcludedProjects: false,
    showChipsTray: true,
    qaCatDirty: false,
    formCatDirty: false,
    qaAutoHint: '',
    newFormDraft: null,    // 用於安全牆轉開搶修等預填新增表單草稿
    qaDraft: {
      dateRoc: formatRoc(todayIso()),
      itemName: '',
      amount: '',
      vendorName: '',
      category: '資訊耗材設備',
      isGreen: false,
      isPriority: false
    }
  };

  // --------------------------------------------------------------------------
  // 讀取與合併雲端資料（Statutory_Purchases + Projects 小額／共契勾稽）
  // --------------------------------------------------------------------------
  function isSoftDeleted(row) {
    if (!row || typeof row !== 'object') return true;
    return row.is_deleted === true || String(row.is_deleted || '').trim().toUpperCase() === 'TRUE';
  }

  function readRawManualList() {
    const store = getStore();
    let list = [];
    if (store && typeof store.getTable === 'function') {
      list = store.getTable(TABLE_NAME) || [];
    } else if (window.GA_CORE && window.GA_CORE.extStore) {
      list = window.GA_CORE.extStore.list(EXT_KEY) || [];
    }
    return (Array.isArray(list) ? list : []).filter(r => !isSoftDeleted(r));
  }

  function readProjectsList() {
    const store = getStore();
    const d = store ? store.getData() : (typeof appData !== 'undefined' ? appData : null);
    const list = (d && d.tables && Array.isArray(d.tables.Projects)) ? d.tables.Projects : [];
    return list.filter(p => !isSoftDeleted(p));
  }

  function getUnifiedRecordsWithExcluded(fiscalYear) {
    const fy = String(fiscalYear || state.fiscalYear);
    const manual = readRawManualList()
      .map(r => normalizeManualRecord(r, fy))
      .filter(r => r && r.fiscal_year === fy);

    const linkedProjIds = new Set(manual.map(m => m.linked_project_id).filter(Boolean));
    const excludedProjects = [];
    const autoFromProjects = [];

    readProjectsList().forEach(p => {
      if (['廢標撤案'].includes(p.status)) return;
      const pFy = String(p.fiscal_year || inferFiscalYear(p.start_date || p.award_date || '') || '');
      if (pFy !== fy || linkedProjIds.has(p.project_id)) return;

      const flg = safeParseJson(p.flags_json, {});
      const isMicroProj = isMicroProject(p);
      const greenTrack = flg.green_track || (flg.is_green ? 'CERTIFIED' : 'NONE');
      const prioTrack = flg.priority_track || (flg.is_priority ? 'PRIORITY_ORG' : 'NONE');

      // 上網公開招標案若無標記綠優採，不混入小額台帳
      if (!isMicroProj && greenTrack === 'NONE' && prioTrack === 'NONE') return;

      const amt = toSafeAmount(p.award_amount) || toSafeAmount(p.contract_amount) || toSafeAmount(p.budget_amount) || 0;
      const isCoSupply = String(p.award_method || '').includes('共同供應契約');
      const countSec14 = flg.count_in_sec14 !== undefined
        ? Boolean(flg.count_in_sec14)
        : (isMicroProj && !isCoSupply && amt <= 150000);
      const dt = String(p.start_date || p.award_date || (p.created_at && p.created_at.slice(0, 10)) || todayIso()).slice(0, 10);

      const projRec = {
        id: `AUTO-${p.project_id}`,
        fiscal_year: fy,
        purchase_date: dt,
        quarter: inferQuarter(dt),
        item_name: String(p.project_name || ''),
        item_title: String(p.project_name || ''),
        category: CATEGORIES.includes(flg.sec14_category) ? flg.sec14_category : inferProjectCategory(p),
        vendor_name: String(p.vendor_name || '').trim() || (isMicroProj ? '（小額契約廠商）' : '（標案決標廠商）'),
        amount: amt,
        count_in_sec14: countSec14,
        is_micro_contract: isMicroProj,
        is_co_supply: isCoSupply,
        award_method: String(p.award_method || p.procurement_method || ''),
        green_track: greenTrack,
        green_mark_no: String(flg.green_mark_no || '').trim(),
        priority_track: prioTrack,
        priority_org_type: String(flg.priority_org_type || '').trim(),
        voucher_no: (typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : String(p.project_id || '')),
        note: String(flg.sp_note || '').trim(),
        linked_project_id: p.project_id,
        source: 'PROJECT'
      };

      if (flg.exclude_from_sp_ledger) {
        excludedProjects.push(projRec);
      } else {
        autoFromProjects.push(projRec);
      }
    });

    const records = [...manual, ...autoFromProjects].sort((a, b) => {
      const cmp = String(b.purchase_date || '').localeCompare(String(a.purchase_date || ''));
      if (cmp !== 0) return cmp;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });

    return { records, excludedProjects };
  }

  // --------------------------------------------------------------------------
  // 三軌法定指標精算引擎（保留全域 window.calcStatutoryProcurementStats 相容契約）
  // --------------------------------------------------------------------------
  function calcStatutoryProcurementStats(fiscalYear = state.fiscalYear, simRecord = null, opts = {}) {
    const fy = String(fiscalYear || state.fiscalYear);
    const { records: baseRecords, excludedProjects } = getUnifiedRecordsWithExcluded(fy);
    const excludeId = opts && opts.excludeId ? String(opts.excludeId) : '';

    const working = excludeId
      ? baseRecords.filter(r => String(r.id) !== excludeId)
      : baseRecords.slice();

    const simAmt = simRecord ? toSafeAmount(simRecord.amount) : 0;
    if (simRecord && simAmt > 0) {
      working.push({
        id: '__SIM__',
        fiscal_year: fy,
        amount: simAmt,
        category: CATEGORIES.includes(simRecord.category) ? simRecord.category : '其他庶務採購',
        count_in_sec14: simRecord.count_in_sec14 !== undefined ? Boolean(simRecord.count_in_sec14) : true,
        green_track: simRecord.green_track || 'NONE',
        priority_track: simRecord.priority_track || 'NONE',
        source: 'SIM'
      });
    }

    // Track 1: 採購法 §14 同性質分類累計
    const catTotals = {};
    CATEGORIES.forEach(c => { catTotals[c] = 0; });
    let microCount = 0;
    let microSum = 0;

    // Track 2: 綠色採購指定品項（獨立分母）
    let greenNumer = 0;
    let greenDenom = 0;
    let greenExemptCount = 0;

    // Track 3: 身障優先採購義務品項（獨立分母）
    let prioNumer = 0;
    let prioDenom = 0;

    for (const r of working) {
      if (!r || isSoftDeleted(r)) continue;
      const amt = toSafeAmount(r.amount);
      if (amt <= 0) continue;

      const isSec14 = r.count_in_sec14 !== false && (r.source === 'PROJECT' ? amt <= 150000 : true);
      if (isSec14) {
        const cat = catTotals[r.category] !== undefined ? r.category : '其他庶務採購';
        catTotals[cat] += amt;
        microCount++;
        microSum += amt;
      }

      if (r.green_track === 'CERTIFIED') {
        greenNumer += amt;
        greenDenom += amt;
      } else if (r.green_track === 'UNCERTIFIED') {
        greenDenom += amt;
      } else if (r.green_track === 'EXEMPT_APPROVED') {
        greenExemptCount++;
      }

      if (r.priority_track === 'PRIORITY_ORG') {
        prioNumer += amt;
        prioDenom += amt;
      } else if (r.priority_track === 'GENERAL_VENDOR') {
        prioDenom += amt;
      }
    }

    const catList = Object.entries(catTotals)
      .map(([category, sum]) => ({
        category,
        sum,
        pct: Math.min(100, Math.round((sum / 150000) * 1000) / 10),
        rawPct: Math.round((sum / 150000) * 1000) / 10,
        remain: Math.max(0, 150000 - sum),
        tone: sum >= 150000 ? 'red' : sum >= 120000 ? 'amber' : 'green'
      }))
      .sort((a, b) => b.sum - a.sum);

    const topCat = catList[0] || { category: '尚無紀錄', sum: 0, pct: 0, rawPct: 0, remain: 150000, tone: 'green' };

    const greenTarget = 95;
    const greenPass = greenDenom === 0 || (greenNumer * 100 >= greenTarget * greenDenom - 1e-9);
    const greenPct = greenDenom === 0
      ? 100
      : greenPass
      ? Math.round((greenNumer / greenDenom) * 1000) / 10
      : Math.min(94.9, Math.floor((greenNumer / greenDenom) * 1000) / 10);
    const greenNeedAdd = (!greenPass && greenDenom > 0)
      ? Math.max(0, Math.ceil((95 * greenDenom - 100 * greenNumer) / 5))
      : 0;

    const prioTarget = 5;
    const prioPass = prioDenom === 0 || (prioNumer * 100 >= prioTarget * prioDenom - 1e-9);
    const prioPct = prioDenom === 0
      ? 100
      : prioPass
      ? Math.round((prioNumer / prioDenom) * 1000) / 10
      : Math.min(4.9, Math.floor((prioNumer / prioDenom) * 1000) / 10);
    const prioShortfallDirect = (!prioPass && prioDenom > 0)
      ? Math.max(0, Math.ceil((5 * prioDenom - 100 * prioNumer) / 100))
      : 0;
    const prioNeedNewPurchase = (!prioPass && prioDenom > 0)
      ? Math.max(0, Math.ceil((5 * prioDenom - 100 * prioNumer) / 95))
      : 0;

    return {
      fiscalYear: fy,
      records: baseRecords,
      excludedProjects,
      microCount,
      microSum,
      catList,
      topCat,
      sec14DangerCount: catList.filter(c => c.sum >= 150000).length,
      sec14WarnCount: catList.filter(c => c.sum >= 120000 && c.sum < 150000).length,
      greenNumer,
      greenDenom,
      greenExemptCount,
      greenTarget,
      greenPct,
      greenPass,
      greenNeedAdd,
      prioNumer,
      prioDenom,
      prioTarget,
      prioPct,
      prioPass,
      prioShortfallDirect,
      prioNeedNewPurchase
    };
  }

  window.calcStatutoryProcurementStats = calcStatutoryProcurementStats;

  // --------------------------------------------------------------------------
  // §14 即時超限防拆單預警橫條計算器
  // --------------------------------------------------------------------------
  function evaluateSec14Live({ fiscalYear, category, amount, countInSec14 = true, greenTrack = 'NONE', prioTrack = 'NONE', excludeId = '' }) {
    const amt = toSafeAmount(amount);
    const cat = CATEGORIES.includes(category) ? category : '其他庶務採購';
    const fy = String(fiscalYear || state.fiscalYear);

    const baseStats = calcStatutoryProcurementStats(fy, null, { excludeId });
    const baseCat = baseStats.catList.find(c => c.category === cat) || { sum: 0, remain: 150000 };

    if (amt <= 0) {
      return {
        tone: 'idle',
        projectedSum: baseCat.sum,
        remain: baseCat.remain,
        html: `<span>🛡️ 目前「<strong>${esc(cat)}</strong>」已累計 <strong class="tabular-nums">${fmtNt(baseCat.sum)}</strong>，尚餘 <strong class="tabular-nums">${fmtNt(baseCat.remain)}</strong> 可採購（輸入金額即時試算防拆單）</span>`
      };
    }

    const simStats = calcStatutoryProcurementStats(fy, {
      amount: amt,
      category: cat,
      count_in_sec14: countInSec14,
      green_track: greenTrack,
      priority_track: prioTrack
    }, { excludeId });

    const extraBadges = [];
    if (greenTrack && greenTrack !== 'NONE' && greenTrack !== 'EXEMPT_APPROVED') {
      extraBadges.push(`<span class="sp2-sim-pill ${simStats.greenPass ? 'is-ok' : 'is-bad'}">🌿 綠採將為 ${simStats.greenPct}%</span>`);
    }
    if (prioTrack && prioTrack !== 'NONE') {
      extraBadges.push(`<span class="sp2-sim-pill ${simStats.prioPass ? 'is-ok' : 'is-warn'}">🤝 優採將為 ${simStats.prioPct}%</span>`);
    }
    const extraHtml = extraBadges.length ? ` <span class="sp2-sim-extras">${extraBadges.join(' ')}</span>` : '';

    if (countInSec14 === false) {
      return {
        tone: 'exempt',
        projectedSum: baseCat.sum,
        remain: baseCat.remain,
        html: `<span>ℹ️ 本筆設為免計入 §14 小額累計（如共同供應契約），「<strong>${esc(cat)}</strong>」維持 <strong class="tabular-nums">${fmtNt(baseCat.sum)}</strong>（尚餘 <strong class="tabular-nums">${fmtNt(baseCat.remain)}</strong>）</span>${extraHtml}`
      };
    }

    const projectedSum = baseCat.sum + amt;
    const remain = Math.max(0, 150000 - projectedSum);

    if (projectedSum >= 150000) {
      return {
        tone: 'danger',
        projectedSum,
        remain: 0,
        html: `<span>🚨 <strong>超過採購法 §14 同性質 15 萬上限！請改走公開取得報價或確認是否屬不同標的／共契</strong>（「${esc(cat)}」累計將達 <strong class="tabular-nums">${fmtNt(projectedSum)}</strong>）</span>${extraHtml}`
      };
    }

    if (projectedSum >= 120000) {
      return {
        tone: 'warn',
        projectedSum,
        remain,
        html: `<span>⚠️ <strong>逼近 §14 15 萬上限！此類僅剩 <span class="tabular-nums">${fmtNt(remain)}</span></strong>（「${esc(cat)}」累計將為 <strong class="tabular-nums">${fmtNt(projectedSum)}</strong>）</span>${extraHtml}`
      };
    }

    return {
      tone: 'safe',
      projectedSum,
      remain,
      html: `<span>✓ 「<strong>${esc(cat)}</strong>」此類累計將為 <strong class="tabular-nums">${fmtNt(projectedSum)}</strong>，尚餘 <strong class="tabular-nums">${fmtNt(remain)}</strong> 可採購</span>${extraHtml}`
    };
  }

  // --------------------------------------------------------------------------
  // 100% 雲端歷史動態記憶（常用品名 Top 15 ＋ 常用廠商 Top 15，零硬編碼個資）
  // --------------------------------------------------------------------------
  function isValidLearnedVendor(name) {
    const s = String(name || '').trim();
    if (!s || s === '-' || s === '無' || s === '未填' || s === '未填廠商') return false;
    if (/^[（(].*[）)]$/.test(s)) return false;
    return true;
  }

  function pickTopKey(counterObj, fallback = '') {
    let bestKey = fallback;
    let bestVal = -1;
    Object.entries(counterObj || {}).forEach(([k, v]) => {
      if (k && v > bestVal) {
        bestVal = v;
        bestKey = k;
      }
    });
    return bestKey;
  }

  function learnCloudHistory() {
    const itemMap = new Map();
    const vendorMap = new Map();
    const dom = getDomain();

    const recordItem = (rawName, cat, greenTrack, prioTrack, prioOrgType, vendor, dateStr) => {
      const name = String(rawName || '').trim();
      if (!name || name === '-') return;
      let entry = itemMap.get(name);
      if (!entry) {
        entry = {
          name,
          count: 0,
          lastDate: '',
          cats: {},
          greens: {},
          prios: {},
          vendors: {},
          prioOrgType: ''
        };
        itemMap.set(name, entry);
      }
      entry.count += 1;
      if (dateStr && String(dateStr) > entry.lastDate) entry.lastDate = String(dateStr);
      if (cat && CATEGORIES.includes(cat)) entry.cats[cat] = (entry.cats[cat] || 0) + 1;
      if (greenTrack) entry.greens[greenTrack] = (entry.greens[greenTrack] || 0) + 1;
      if (prioTrack) entry.prios[prioTrack] = (entry.prios[prioTrack] || 0) + 1;
      if (isValidLearnedVendor(vendor)) entry.vendors[vendor] = (entry.vendors[vendor] || 0) + 1;
      if (prioOrgType) entry.prioOrgType = String(prioOrgType).trim();
    };

    const recordVendor = (rawVendor, cat, prioTrack, prioOrgType, dateStr) => {
      const name = String(rawVendor || '').trim();
      if (!isValidLearnedVendor(name)) return;
      let entry = vendorMap.get(name);
      if (!entry) {
        entry = {
          name,
          count: 0,
          lastDate: '',
          cats: {},
          prios: {},
          prioOrgType: ''
        };
        vendorMap.set(name, entry);
      }
      entry.count += 1;
      if (dateStr && String(dateStr) > entry.lastDate) entry.lastDate = String(dateStr);
      if (cat && CATEGORIES.includes(cat)) entry.cats[cat] = (entry.cats[cat] || 0) + 1;
      if (prioTrack) entry.prios[prioTrack] = (entry.prios[prioTrack] || 0) + 1;
      if (prioOrgType) entry.prioOrgType = String(prioOrgType).trim();
    };

    // 1. 掃描 Statutory_Purchases 全歷史紀錄
    readRawManualList().forEach(raw => {
      const r = normalizeManualRecord(raw, state.fiscalYear);
      recordItem(r.item_name, r.category, r.green_track, r.priority_track, r.priority_org_type, r.vendor_name, r.purchase_date);
      recordVendor(r.vendor_name, r.category, r.priority_track, r.priority_org_type, r.purchase_date);
    });

    // 2. 掃描 Projects 既有雲端紀錄
    readProjectsList().forEach(p => {
      if (p.status === '廢標撤案') return;
      const flg = safeParseJson(p.flags_json, {});
      const cat = CATEGORIES.includes(flg.sec14_category) ? flg.sec14_category : inferProjectCategory(p);
      const greenTrack = flg.green_track || (flg.is_green ? 'CERTIFIED' : 'NONE');
      const prioTrack = flg.priority_track || (flg.is_priority ? 'PRIORITY_ORG' : 'NONE');
      const dt = String(p.start_date || p.award_date || '');
      const cleanName = dom && typeof dom.smartTitle === 'function'
        ? dom.smartTitle(p.project_name).cleanTitle
        : String(p.project_name || '').trim();
      if (isMicroProject(p) || greenTrack !== 'NONE' || prioTrack !== 'NONE') {
        recordItem(cleanName, cat, greenTrack, prioTrack, flg.priority_org_type || '', p.vendor_name, dt);
      }
      recordVendor(p.vendor_name, cat, prioTrack, flg.priority_org_type || '', dt);
    });

    const finalizeItem = e => {
      const bestCategory = pickTopKey(e.cats, '其他庶務採購');
      const bestGreenTrack = pickTopKey(e.greens, 'NONE');
      const bestPriorityTrack = pickTopKey(e.prios, 'NONE');
      const bestVendor = pickTopKey(e.vendors, '');
      return {
        name: e.name,
        count: e.count,
        lastDate: e.lastDate,
        bestCategory,
        bestGreenTrack,
        isGreen: bestGreenTrack === 'CERTIFIED',
        bestPriorityTrack,
        isPriority: bestPriorityTrack === 'PRIORITY_ORG',
        bestPrioOrgType: e.prioOrgType || '',
        bestVendor
      };
    };

    const finalizeVendor = e => {
      const bestCategory = pickTopKey(e.cats, '');
      const bestPriorityTrack = pickTopKey(e.prios, 'NONE');
      return {
        name: e.name,
        count: e.count,
        lastDate: e.lastDate,
        bestCategory,
        isPriority: bestPriorityTrack === 'PRIORITY_ORG',
        bestPrioOrgType: e.prioOrgType || ''
      };
    };

    const topItems = [...itemMap.values()]
      .sort((a, b) => (b.count - a.count) || String(b.lastDate).localeCompare(String(a.lastDate)))
      .slice(0, 15)
      .map(finalizeItem);

    const topVendors = [...vendorMap.values()]
      .sort((a, b) => (b.count - a.count) || String(b.lastDate).localeCompare(String(a.lastDate)))
      .slice(0, 15)
      .map(finalizeVendor);

    const learnedItemLookup = new Map();
    itemMap.forEach((v, k) => learnedItemLookup.set(k, finalizeItem(v)));

    const learnedVendorLookup = new Map();
    vendorMap.forEach((v, k) => learnedVendorLookup.set(k, finalizeVendor(v)));

    return {
      topItems,
      topVendors,
      itemLookup: learnedItemLookup,
      vendorLookup: learnedVendorLookup
    };
  }

  function getAvailableFiscalYears() {
    const baseY = new Date().getFullYear() - 1911;
    const set = new Set([String(baseY - 1), String(baseY), String(baseY + 1), String(state.fiscalYear)]);
    readRawManualList().forEach(r => {
      const fy = String(r.fiscal_year || inferFiscalYear(r.purchase_date) || '').trim();
      if (/^\d{2,3}$/.test(fy)) set.add(fy);
    });
    readProjectsList().forEach(p => {
      const fy = String(p.fiscal_year || '').trim();
      if (/^\d{2,3}$/.test(fy)) set.add(fy);
    });
    return [...set].sort((a, b) => Number(b) - Number(a));
  }

  // --------------------------------------------------------------------------
  // 資料寫入與 8 秒 Undo 復原輔助
  // --------------------------------------------------------------------------
  async function undoNewlyInsertedRecord(recId) {
    const store = getStore();
    if (state.selectedId === recId) state.selectedId = '';
    if (store && store.hasNativeTable(TABLE_NAME)) {
      const d = store.getData();
      const arr = (d.tables && d.tables[TABLE_NAME]) || [];
      const hit = arr.find(x => String(x.id) === String(recId));
      if (hit) hit.is_deleted = true;
      store.notifyChange();
      if (typeof pushToCloud === 'function') {
        await pushToCloud({ action: 'softDelete', table: TABLE_NAME, id: recId });
      }
      return;
    }
    if (typeof appData !== 'undefined' && appData?.tables?.Project_Responsibilities) {
      const pk = `EXT-${EXT_KEY}-${recId}-REC`;
      appData.tables.Project_Responsibilities = appData.tables.Project_Responsibilities.filter(r => r && r.resp_id !== pk);
      if (store) store.notifyChange();
      else if (typeof renderCurrentView === 'function') renderCurrentView();
      if (typeof pushToCloud === 'function') {
        await pushToCloud({ action: 'softDelete', table: 'Project_Responsibilities', id: pk, cascade: false });
      }
    }
  }

  async function savePurchaseRecord(payload, { isNew = false, celebrateEl = null, focusQuickAdd = false } = {}) {
    const store = getStore();
    const id = payload.id || (store ? store.nextId(TABLE_NAME, 'id', 'SP', 4) : `SP-${Date.now()}`);
    const fy = String(payload.fiscal_year || inferFiscalYear(payload.purchase_date) || state.fiscalYear);
    const title = String(payload.item_name || payload.item_title || '').trim();
    const greenTrack = payload.green_track || 'NONE';
    const prioTrack = payload.priority_track || 'NONE';

    const prevRaw = !isNew && store ? store.getExtRecord(TABLE_NAME, id) : null;
    const prevSnapshot = prevRaw ? cloneDeep(prevRaw) : null;

    const record = {
      id,
      fiscal_year: fy,
      purchase_date: payload.purchase_date,
      quarter: inferQuarter(payload.purchase_date),
      item_name: title,
      item_title: title,
      category: CATEGORIES.includes(payload.category) ? payload.category : '其他庶務採購',
      vendor_name: String(payload.vendor_name || '').trim(),
      amount: Math.round(toSafeAmount(payload.amount)),
      count_in_sec14: payload.count_in_sec14 !== false,
      green_track: greenTrack,
      is_green: greenTrack === 'CERTIFIED' ? true : (greenTrack === 'NONE' ? false : greenTrack),
      green_mark_no: String(payload.green_mark_no || '').trim(),
      priority_track: prioTrack,
      is_priority: prioTrack === 'PRIORITY_ORG' ? true : (prioTrack === 'NONE' ? false : prioTrack),
      priority_org_type: String(payload.priority_org_type || '').trim(),
      voucher_no: String(payload.voucher_no || '').trim(),
      note: String(payload.note || '').trim()
    };

    if (state.fiscalYear !== fy) state.fiscalYear = fy;
    state.selectedId = id;
    state.rightTab = 'DETAIL';
    state.newFormDraft = null;

    const upsertPromise = store
      ? store.upsert(TABLE_NAME, record, 'id', {
          summary: `${fy}小額｜${record.item_name} ${fmtNt(record.amount)}`,
          subType: record.category
        })
      : window.GA_CORE.extStore.upsert(EXT_KEY, id, record, `${fy}小額｜${record.item_name} ${fmtNt(record.amount)}`, record.category);

    // store.upsert 會先同步更新本地快取並觸發 renderCurrentView，此時立即可對新 DOM 聚焦與播放慶祝微互動
    if (focusQuickAdd) {
      const qaItem = document.getElementById('sp2-qa-item');
      if (qaItem) qaItem.focus();
    }
    const fx = getFx();
    const safeIdSel = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') ? CSS.escape(id) : id;
    const targetForFx = celebrateEl && document.body.contains(celebrateEl)
      ? celebrateEl
      : (document.getElementById('sp2-qa-submit') || document.querySelector(`[data-sp2-row="${safeIdSel}"]`));
    if (fx && typeof fx.celebrateCheck === 'function' && targetForFx) {
      fx.celebrateCheck(targetForFx);
    }

    await upsertPromise;

    if (focusQuickAdd) {
      const qaItemAfter = document.getElementById('sp2-qa-item');
      if (qaItemAfter && document.activeElement !== qaItemAfter) qaItemAfter.focus();
    }

    if (store && typeof store.pushUndo === 'function') {
      if (isNew) {
        store.pushUndo(`已記帳「${record.item_name}」（${fmtNt(record.amount)}）`, async () => {
          await undoNewlyInsertedRecord(id);
        });
      } else if (prevSnapshot) {
        const snapCopy = cloneDeep(prevSnapshot);
        store.pushUndo(`已更新「${record.item_name}」（${fmtNt(record.amount)}）`, async () => {
          await store.upsert(TABLE_NAME, cloneDeep(snapCopy), 'id', {
            summary: `${snapCopy.fiscal_year || fy}小額｜${snapCopy.item_name || snapCopy.item_title || id}`,
            subType: snapCopy.category || ''
          });
        });
      }
    } else {
      notifyToast(`✅ 已儲存「${record.item_name}」（${fmtNt(record.amount)}）`);
    }

    return record;
  }

  // --------------------------------------------------------------------------
  // 篩選邏輯
  // --------------------------------------------------------------------------
  function filterRecords(allRecords, stats) {
    let list = allRecords.slice();

    if (state.quarter !== 'ALL') {
      list = list.filter(r => r.quarter === state.quarter);
    }

    if (state.categoryFilter) {
      list = list.filter(r => r.category === state.categoryFilter);
    }

    if (state.filterTab === 'SEC14') {
      const catRank = new Map(stats.catList.map(c => [c.category, c.sum]));
      list = list
        .filter(r => {
          const amt = toSafeAmount(r.amount);
          return amt > 0 && r.count_in_sec14 !== false && (r.source !== 'PROJECT' || amt <= 150000);
        })
        .sort((a, b) => {
          const diff = (catRank.get(b.category) || 0) - (catRank.get(a.category) || 0);
          if (diff !== 0) return diff;
          return String(b.purchase_date || '').localeCompare(String(a.purchase_date || ''));
        });
    } else if (state.filterTab === 'GREEN') {
      list = list.filter(r => r.green_track && r.green_track !== 'NONE');
    } else if (state.filterTab === 'PRIO') {
      list = list.filter(r => r.priority_track && r.priority_track !== 'NONE');
    } else if (state.filterTab === 'PROJECT') {
      list = list.filter(r => r.source === 'PROJECT');
    }

    const q = String(state.searchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter(r => {
        const hay = [
          r.item_name,
          r.vendor_name,
          r.category,
          r.voucher_no,
          r.green_mark_no,
          r.priority_org_type,
          r.note,
          formatRoc(r.purchase_date)
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }

    return list;
  }

  // --------------------------------------------------------------------------
  // 樣式注入（嚴格封裝於 @layer modules，字級全數 >= 12px，零硬編碼破壞變數）
  // --------------------------------------------------------------------------
  function ensureStylesInjected() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('ga-statutory-v2-style')) return;
    const style = document.createElement('style');
    style.id = 'ga-statutory-v2-style';
    style.textContent = `
      @layer modules {
        .sp2-root {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1 1 0%;
          height: calc(100dvh - var(--header-height, 52px) - 24px);
          max-height: 100%;
          min-height: 0;
          min-width: 0;
          overflow: hidden;
        }

        /* 頂部三軌法定尺規列 */
        .sp2-top-deck {
          flex: 0 0 auto;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          min-width: 0;
        }

        .sp2-gauge {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 4px;
          padding: 8px 12px;
          border-radius: var(--radius-md, 12px);
          background: var(--bg-surface, #FFFFFF);
          border: 1px solid var(--border-subtle, #E7DFD3);
          border-top: 3.5px solid var(--brand-accent, #0D9488);
          box-shadow: var(--shadow-card);
          min-width: 0;
          overflow: hidden;
        }
        .sp2-gauge.tone-red {
          border-top-color: var(--status-danger, #DC2626);
          background: linear-gradient(180deg, var(--status-danger-bg, #FEF2F2) 0%, var(--bg-surface, #FFFFFF) 62%);
        }
        .sp2-gauge.tone-amber {
          border-top-color: var(--status-warn, #B45309);
          background: linear-gradient(180deg, var(--status-warn-bg, #FFFBEB) 0%, var(--bg-surface, #FFFFFF) 62%);
        }
        .sp2-gauge.tone-green {
          border-top-color: var(--status-ok, #047857);
        }

        .sp2-gauge-hd {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          min-width: 0;
        }
        .sp2-gauge-title {
          font-size: 13px;
          font-weight: 800;
          color: var(--text-secondary, #44403C);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }
        .sp2-gauge-main {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          min-width: 0;
          flex-wrap: wrap;
        }
        .sp2-gauge-kpi {
          font-size: 20px;
          font-weight: 900;
          line-height: 1.15;
          color: var(--text-primary, #1C1917);
          font-variant-numeric: tabular-nums;
        }
        .sp2-gauge-kpi small {
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text-muted, #57534E);
          margin-left: 3px;
        }
        .sp2-gauge-sub {
          font-size: 12.5px;
          color: var(--text-secondary, #44403C);
          line-height: 1.3;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          min-width: 0;
        }
        .sp2-gauge-sub-txt {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sp2-prog-track {
          height: 5px;
          border-radius: 999px;
          background: var(--border-subtle, #E7DFD3);
          overflow: hidden;
          margin-top: 2px;
        }
        .sp2-prog-fill {
          height: 100%;
          border-radius: 999px;
          background: var(--brand-accent, #0D9488);
          transition: width 0.25s var(--ease-standard, ease);
        }
        .sp2-prog-fill.tone-red { background: var(--status-danger, #DC2626); }
        .sp2-prog-fill.tone-amber { background: var(--status-warn, #B45309); }
        .sp2-prog-fill.tone-green { background: var(--status-ok, #047857); }

        /* 單行快速新增艙 ＋ 即時預警橫條 ＋ 智慧歷史膠囊 */
        .sp2-quick-deck {
          flex: 0 0 auto;
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }
        .sp2-quick-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: nowrap;
          padding: 7px 10px;
          border-radius: var(--radius-md, 12px);
          background: var(--bg-surface, #FFFFFF);
          border: 1.5px solid var(--border-strong, #D6CBB9);
          box-shadow: var(--shadow-card);
          min-width: 0;
        }
        .sp2-qa-inp {
          height: 34px;
          padding: 4px 8px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-primary, #1C1917);
          font-size: 13.5px;
          font-weight: 600;
          box-sizing: border-box;
          min-width: 0;
        }
        .sp2-qa-inp:focus {
          background: var(--bg-surface, #FFFFFF);
          border-color: var(--brand-primary, #7C4A21);
        }
        .sp2-qa-date {
          flex: 0 0 96px;
          width: 96px;
          text-align: center;
          font-variant-numeric: tabular-nums;
        }
        .sp2-qa-item {
          flex: 1.45 1 130px;
        }
        .sp2-qa-amt {
          flex: 0 0 108px;
          width: 108px;
          text-align: right;
          font-variant-numeric: tabular-nums;
          font-weight: 800;
        }
        .sp2-qa-vendor {
          flex: 1 1 110px;
        }
        .sp2-qa-cat {
          flex: 0 0 136px;
          width: 136px;
          cursor: pointer;
        }
        .sp2-qa-chk {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 34px;
          padding: 0 8px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-primary, #1C1917);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          user-select: none;
          white-space: nowrap;
        }
        .sp2-qa-chk:has(input:checked) {
          background: var(--status-ok-bg, #ECFDF5);
          border-color: var(--status-ok, #047857);
          color: var(--status-ok, #047857);
        }
        .sp2-qa-chk input {
          width: 15px;
          height: 15px;
          margin: 0;
          accent-color: var(--status-ok, #047857);
          cursor: pointer;
        }
        .sp2-qa-btn {
          flex: 0 0 auto;
          height: 34px;
          padding: 0 13px;
          border-radius: var(--radius-sm, 8px);
          font-size: 13.5px;
          font-weight: 800;
          white-space: nowrap;
        }

        /* §14 即時超限預警橫條 ＋ 歷史學習膠囊複合列 */
        .sp2-sub-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          min-width: 0;
        }
        .sp2-sim-banner {
          flex: 1 1 auto;
          min-width: 0;
          padding: 5px 11px;
          border-radius: var(--radius-sm, 8px);
          font-size: 13px;
          line-height: 1.35;
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          color: var(--text-secondary, #44403C);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .sp2-sim-banner.tone-safe {
          background: var(--status-ok-bg, #ECFDF5);
          border-color: #A7F3D0;
          color: var(--status-ok, #047857);
          font-weight: 700;
        }
        .sp2-sim-banner.tone-warn {
          background: var(--status-warn-bg, #FFFBEB);
          border-color: #F59E0B;
          color: var(--status-warn, #B45309);
          font-weight: 800;
        }
        .sp2-sim-banner.tone-danger {
          background: var(--status-danger-bg, #FEF2F2);
          border-color: var(--status-danger, #DC2626);
          color: var(--status-danger, #DC2626);
          font-weight: 800;
        }
        .sp2-sim-banner.tone-exempt {
          background: var(--status-info-bg, #F0F9FF);
          border-color: #BAE6FD;
          color: var(--status-info, #0369A1);
        }
        .sp2-sim-extras {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }
        .sp2-sim-pill {
          display: inline-flex;
          align-items: center;
          padding: 1px 7px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .sp2-sim-pill.is-ok { background: #D1FAE5; color: #065F46; }
        .sp2-sim-pill.is-warn { background: #FEF3C7; color: #92400E; }
        .sp2-sim-pill.is-bad { background: #FEE2E2; color: #991B1B; }

        /* 雲端歷史學習快選膠囊列 */
        .sp2-chips-strip {
          display: flex;
          align-items: center;
          gap: 5px;
          overflow-x: auto;
          scrollbar-width: none;
          padding: 1px 2px;
          min-width: 0;
          flex: 0 1 auto;
          max-width: 52%;
        }
        .sp2-chips-strip::-webkit-scrollbar { display: none; }
        .sp2-chip-lbl {
          font-size: 12.5px;
          font-weight: 800;
          color: var(--text-muted, #57534E);
          white-space: nowrap;
          flex-shrink: 0;
        }
        .sp2-suggest-chip {
          --surface: var(--bg-surface, #FFFFFF);
          --text: var(--text-secondary, #44403C);
          --border: var(--border-strong, #D6CBB9);
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-secondary, #44403C);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .sp2-suggest-chip:hover {
          --surface: var(--brand-soft, #F5EDE3);
          --text: var(--brand-primary, #7C4A21);
          --border: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
          color: var(--brand-primary, #7C4A21);
          border-color: var(--brand-primary, #7C4A21);
        }

        /* 下方 Master-Detail 雙欄工作台（覆寫 .ga-md-shell 高度以自適應剩餘視窗空間） */
        .sp2-root > .ga-md-shell {
          flex: 1 1 0%;
          height: auto;
          max-height: none;
          min-height: 0;
          grid-template-columns: minmax(0, 1.32fr) minmax(350px, 1fr);
          gap: 10px;
        }

        /* 左欄篩選列與搜尋框 */
        .sp2-left-hd {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 12px;
          border-bottom: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-subtle, #FAF6F0);
          flex: 0 0 auto;
        }
        .sp2-left-hd-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          flex-wrap: wrap;
        }
        .sp2-search-input {
          flex: 1 1 160px;
          min-width: 120px;
          height: 31px;
          padding: 3px 9px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          font-size: 13px;
          box-sizing: border-box;
        }
        .sp2-mini-select {
          height: 31px;
          padding: 2px 7px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .sp2-filter-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          flex-wrap: wrap;
        }
        .sp2-tab-btn {
          --surface: var(--bg-surface, #FFFFFF);
          --text: var(--text-secondary, #44403C);
          --border: var(--border-subtle, #E7DFD3);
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
        .sp2-tab-btn.is-active {
          --surface: var(--brand-primary, #7C4A21);
          --text: #FFFFFF;
          --border: var(--brand-primary, #7C4A21);
          background: var(--brand-primary, #7C4A21);
          color: #FFFFFF;
          border-color: var(--brand-primary, #7C4A21);
          font-weight: 800;
        }

        /* 左欄台帳清單項目（反單行腰斬：品名最多 2 行完整呈現） */
        .sp2-ledger-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .sp2-ledger-row {
          display: grid;
          grid-template-columns: 84px minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-surface, #FFFFFF);
          cursor: pointer;
          transition: border-color 0.14s ease, background-color 0.14s ease;
          min-width: 0;
        }
        .sp2-ledger-row:hover {
          border-color: var(--border-strong, #D6CBB9);
          background: var(--bg-subtle, #FAF6F0);
        }
        .sp2-ledger-row.is-selected {
          border-color: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
          box-shadow: inset 3px 0 0 var(--brand-primary, #7C4A21);
        }
        .sp2-row-date {
          font-size: 13px;
          font-weight: 800;
          color: var(--text-primary, #1C1917);
          font-variant-numeric: tabular-nums;
          line-height: 1.25;
        }
        .sp2-row-qtr {
          font-size: 12.5px;
          color: var(--text-muted, #57534E);
          margin-top: 2px;
          font-variant-numeric: tabular-nums;
        }
        .sp2-row-main {
          min-width: 0;
        }
        .sp2-row-title {
          font-size: 14.5px;
          font-weight: 800;
          color: var(--text-primary, #1C1917);
          line-height: 1.32;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          word-break: break-word;
        }
        .sp2-row-meta {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: wrap;
          margin-top: 3px;
          font-size: 12.5px;
          color: var(--text-muted, #57534E);
        }
        .sp2-row-amt-col {
          text-align: right;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .sp2-row-amt {
          font-size: 15px;
          font-weight: 900;
          color: var(--text-primary, #1C1917);
          font-variant-numeric: tabular-nums;
        }
        .sp2-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 1px 7px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 700;
          white-space: nowrap;
          line-height: 1.35;
        }
        .sp2-badge.gray { background: var(--bg-subtle, #FAF6F0); border: 1px solid var(--border-subtle, #E7DFD3); color: var(--text-secondary, #44403C); }
        .sp2-badge.green { background: var(--status-ok-bg, #ECFDF5); color: var(--status-ok, #047857); }
        .sp2-badge.amber { background: var(--status-warn-bg, #FFFBEB); color: var(--status-warn, #B45309); }
        .sp2-badge.red { background: var(--status-danger-bg, #FEF2F2); color: var(--status-danger, #DC2626); }
        .sp2-badge.blue { background: var(--status-info-bg, #F0F9FF); color: var(--status-info, #0369A1); }

        /* 右欄表單與 §14 九大分類進度條 */
        .sp2-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px 11px;
          min-width: 0;
        }
        .sp2-field {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }
        .sp2-field.full {
          grid-column: 1 / -1;
        }
        .sp2-field label {
          font-size: 12.5px;
          font-weight: 800;
          color: var(--text-secondary, #44403C);
        }
        .sp2-field input[type="text"],
        .sp2-field input[type="number"],
        .sp2-field select,
        .sp2-field textarea {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 6px 9px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          font-size: 14px;
        }
        .sp2-check-row {
          grid-column: 1 / -1;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: var(--radius-sm, 8px);
          background: var(--bg-subtle, #FAF6F0);
          border: 1px solid var(--border-subtle, #E7DFD3);
          font-size: 13px;
          font-weight: 700;
          color: var(--text-primary, #1C1917);
          cursor: pointer;
        }
        .sp2-check-row input {
          width: 16px;
          height: 16px;
          margin: 0;
          accent-color: var(--brand-primary, #7C4A21);
          flex-shrink: 0;
        }

        .sp2-cat-ruler-list {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .sp2-cat-card {
          padding: 8px 11px;
          border-radius: var(--radius-sm, 8px);
          border: 1px solid var(--border-subtle, #E7DFD3);
          background: var(--bg-surface, #FFFFFF);
          cursor: pointer;
        }
        .sp2-cat-card:hover {
          border-color: var(--brand-primary, #7C4A21);
          background: var(--bg-subtle, #FAF6F0);
        }
        .sp2-cat-card-hd {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 13.5px;
          font-weight: 800;
        }

        .sp2-excluded-box {
          margin-top: 10px;
          padding: 8px 10px;
          border-radius: var(--radius-sm, 8px);
          border: 1px dashed var(--border-strong, #D6CBB9);
          background: var(--bg-subtle, #FAF6F0);
        }
        .sp2-emergency-draft {
          margin-bottom: 10px;
          padding: 9px 12px;
          border-radius: var(--radius-sm, 8px);
          border: 1.5px solid var(--status-danger, #DC2626);
          background: var(--status-danger-bg, #FEF2F2);
          color: var(--status-danger, #DC2626);
          font-size: 13.5px;
          font-weight: 800;
          line-height: 1.45;
        }

        /* 響應式降級：窄螢幕或矮視窗 (<600px) 保護 */
        @media (max-width: 1180px) {
          .sp2-quick-bar {
            flex-wrap: wrap;
          }
          .sp2-chips-strip {
            max-width: 100%;
          }
          .sp2-sub-bar {
            flex-direction: column;
            align-items: stretch;
          }
        }

        @media (max-width: 1023px), (max-height: 599px) {
          .sp2-root {
            height: auto;
            max-height: none;
            overflow: visible;
          }
          .sp2-top-deck {
            grid-template-columns: 1fr;
          }
          .sp2-root > .ga-md-shell {
            grid-template-columns: 1fr;
            height: auto;
            overflow: visible;
          }
        }
      }
    `;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // 局部即時 DOM 更新（避免輸入搜尋或試算金額時重繪整頁導致中文輸入法斷字）
  // --------------------------------------------------------------------------
  function refreshQuickSimDom() {
    const banner = document.getElementById('sp2-qa-sim-banner');
    if (!banner) return;
    const amt = toSafeAmount(document.getElementById('sp2-qa-amount')?.value);
    const cat = document.getElementById('sp2-qa-cat')?.value || state.qaDraft.category;
    const isGreen = Boolean(document.getElementById('sp2-qa-green')?.checked);
    const isPrio = Boolean(document.getElementById('sp2-qa-prio')?.checked);
    const rawDate = document.getElementById('sp2-qa-date')?.value || state.qaDraft.dateRoc;
    const parsedIso = parseRoc(rawDate);
    const fy = inferFiscalYear(parsedIso) || state.fiscalYear;

    const res = evaluateSec14Live({
      fiscalYear: fy,
      category: cat,
      amount: amt,
      countInSec14: true,
      greenTrack: isGreen ? 'CERTIFIED' : 'NONE',
      prioTrack: isPrio ? 'PRIORITY_ORG' : 'NONE'
    });

    banner.className = `sp2-sim-banner tone-${res.tone}`;
    const autoTag = state.qaAutoHint && amt <= 0
      ? ` <span class="sp2-sim-pill is-ok">${esc(state.qaAutoHint)}</span>`
      : '';
    banner.innerHTML = res.html + autoTag;
  }

  function refreshFormSimDom(excludeId = '') {
    const banner = document.getElementById('sp2-form-sim-banner');
    if (!banner) return;
    const amt = toSafeAmount(document.getElementById('sp2-f-amount')?.value);
    const cat = document.getElementById('sp2-f-category')?.value || '其他庶務採購';
    const sec14 = document.getElementById('sp2-f-sec14') ? Boolean(document.getElementById('sp2-f-sec14').checked) : true;
    const grn = document.getElementById('sp2-f-green')?.value || 'NONE';
    const pri = document.getElementById('sp2-f-prio')?.value || 'NONE';
    const rawDate = document.getElementById('sp2-f-date')?.value || '';
    const parsedIso = parseRoc(rawDate);
    const fy = inferFiscalYear(parsedIso) || state.fiscalYear;

    const res = evaluateSec14Live({
      fiscalYear: fy,
      category: cat,
      amount: amt,
      countInSec14: sec14,
      greenTrack: grn,
      prioTrack: pri,
      excludeId
    });
    banner.className = `sp2-sim-banner tone-${res.tone}`;
    banner.innerHTML = res.html;
  }

  // --------------------------------------------------------------------------
  // 子區塊 HTML 渲染器
  // --------------------------------------------------------------------------
  function renderLedgerListHtml(filtered, st) {
    const fx = getFx();
    if (!filtered.length) {
      const emptyTitle = state.searchQuery
        ? `找不到符合「${state.searchQuery}」的小額採購紀錄`
        : '目前此篩選條件下尚無採購紀錄';
      const emptySub = state.filterTab === 'PROJECT'
        ? '當標案管理中有 15 萬以下逕洽／小額分期契約或共契標案時，系統將自動勾稽匯入此處。'
        : '可直接使用上方「單行快速新增列」輸入品名與金額按 Enter，5 秒完成登帳並即時檢核 §14 額度！';
      const actionBtn = state.searchQuery || state.filterTab !== 'ALL' || state.quarter !== 'ALL' || state.categoryFilter
        ? `<button type="button" class="btn-sm" onclick="window.GA_STAT_V2.resetFilters()">↺ 清除篩選條件</button>`
        : `<button type="button" class="btn-sm btn-primary" onclick="document.getElementById('sp2-qa-item')?.focus()">＋ 立即記第一筆</button>`;
      if (fx && typeof fx.emptyStateSvg === 'function') {
        return fx.emptyStateSvg('receipt', emptyTitle, emptySub, actionBtn);
      }
      return `<div class="empty-state">${esc(emptyTitle)}<div style="margin-top:8px">${actionBtn}</div></div>`;
    }

    const catMap = new Map(st.catList.map(c => [c.category, c]));

    const rowsHtml = filtered.map(r => {
      const isSelected = String(r.id) === String(state.selectedId);
      const gOpt = GREEN_OPTIONS.find(o => o.value === r.green_track);
      const pOpt = PRIO_OPTIONS.find(o => o.value === r.priority_track);
      const catInfo = catMap.get(r.category);
      const catBadgeCls = r.count_in_sec14 === false
        ? 'gray'
        : (catInfo?.tone === 'red' ? 'red' : catInfo?.tone === 'amber' ? 'amber' : 'gray');

      return `
        <div class="sp2-ledger-row ${isSelected ? 'is-selected' : ''}"
             role="option"
             tabindex="0"
             aria-selected="${isSelected ? 'true' : 'false'}"
             data-sp2-row="${esc(r.id)}"
             onclick="window.GA_STAT_V2.selectRecord('${esc(r.id)}')"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.GA_STAT_V2.selectRecord('${esc(r.id)}');}">
          <div>
            <div class="sp2-row-date">${esc(formatRoc(r.purchase_date))}</div>
            <div class="sp2-row-qtr">${esc(r.quarter)}${r.voucher_no ? '・' + esc(r.voucher_no.slice(0, 8)) : ''}</div>
          </div>
          <div class="sp2-row-main">
            <div class="sp2-row-title" title="${esc(r.item_name)}">${esc(r.item_name)}</div>
            <div class="sp2-row-meta">
              <span>${esc(r.vendor_name || '未填廠商')}</span>
              <span class="sp2-badge ${catBadgeCls}">${esc(r.category)}</span>
              ${r.source === 'PROJECT' ? '<span class="sp2-badge blue">🔗 標案勾稽</span>' : ''}
              ${r.count_in_sec14 === false ? '<span class="sp2-badge gray">免計§14</span>' : ''}
              ${r.green_track && r.green_track !== 'NONE'
                ? `<span class="sp2-badge ${r.green_track === 'CERTIFIED' ? 'green' : r.green_track === 'UNCERTIFIED' ? 'red' : 'gray'}">${esc(gOpt?.short || '')}</span>`
                : ''}
              ${r.priority_track && r.priority_track !== 'NONE'
                ? `<span class="sp2-badge ${r.priority_track === 'PRIORITY_ORG' ? 'green' : 'amber'}">${esc(pOpt?.short || '')}</span>`
                : ''}
            </div>
          </div>
          <div class="sp2-row-amt-col">
            <div class="sp2-row-amt tabular-nums">${fmtNt(r.amount)}</div>
          </div>
        </div>
      `;
    }).join('');

    const excludedBoxHtml = st.excludedProjects.length > 0 && (state.filterTab === 'PROJECT' || state.showExcludedProjects)
      ? `
        <div class="sp2-excluded-box">
          <div style="font-size:12.5px;font-weight:800;color:var(--text-secondary,#44403C);margin-bottom:6px">
            👁️‍🗨️ 已手動排除重複計入之標案（${st.excludedProjects.length} 筆）
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${st.excludedProjects.map(ep => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                  ${esc(ep.item_name)}（<span class="tabular-nums">${fmtNt(ep.amount)}</span>）
                </span>
                <button type="button" class="btn-xs" onclick="window.GA_STAT_V2.restoreProjectToLedger('${esc(ep.linked_project_id)}')">↩ 恢復納列</button>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    return `<div class="sp2-ledger-list" role="listbox" aria-label="小額與綠優採台帳清單">${rowsHtml}</div>${excludedBoxHtml}`;
  }

  function renderLedgerFooterHtml(filtered, st) {
    const sum = filtered.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    return `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span>顯示 <strong class="tabular-nums">${filtered.length}</strong> / <span class="tabular-nums">${st.records.length}</span> 筆</span>
        <span>｜小計 <strong class="tabular-nums">${fmtNt(sum)}</strong></span>
        ${st.excludedProjects.length > 0 && state.filterTab !== 'PROJECT'
          ? `<button type="button" class="btn-xs" onclick="window.GA_STAT_V2.toggleExcludedProjects()">${state.showExcludedProjects ? '收合已排除標案' : `已排除勾稽 (${st.excludedProjects.length})`}</button>`
          : ''}
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
        <button type="button" class="btn-xs" onclick="exportStatutoryProcCSV('ALL')" title="匯出全部台帳 CSV">⬇️ 全部CSV</button>
        <button type="button" class="btn-xs" onclick="exportStatutoryProcCSV('GREEN')" title="匯出綠色採購申報對帳 CSV">🌿 綠採CSV</button>
        <button type="button" class="btn-xs" onclick="exportStatutoryProcCSV('PRIO')" title="匯出優先採購申報對帳 CSV">🤝 優採CSV</button>
      </div>
    `;
  }

  function renderRightPaneContent(selectedRec, st) {
    if (state.rightTab === 'SEC14_BARS') {
      return {
        bodyHtml: `
          <div style="font-size:13px;color:var(--text-secondary,#44403C);margin-bottom:8px;line-height:1.45">
            依《政府採購法》第 14 條，機關不得意圖規避本法而分批辦理 15 萬元以下同性質採購。點選任一分類可篩選左側明細：
          </div>
          <div class="sp2-cat-ruler-list">
            ${st.catList.map(c => {
              const isFocused = state.categoryFilter === c.category;
              const statusTxt = c.sum >= 150000
                ? `🚨 已超限（累計 ${fmtNt(c.sum)}）`
                : `尚餘 ${fmtNt(c.remain)}`;
              return `
                <div class="sp2-cat-card"
                     style="${isFocused ? 'border-color:var(--brand-primary,#7C4A21);background:var(--brand-soft,#F5EDE3)' : ''}"
                     onclick="window.GA_STAT_V2.toggleCategoryFilter('${esc(c.category)}')">
                  <div class="sp2-cat-card-hd">
                    <span>${esc(c.category)} ${isFocused ? '（篩選中 ✕）' : ''}</span>
                    <span class="tabular-nums" style="color:${c.tone === 'red' ? 'var(--status-danger,#DC2626)' : c.tone === 'amber' ? 'var(--status-warn,#B45309)' : 'var(--text-primary,#1C1917)'}">
                      ${fmtNt(c.sum)} / 150,000（${c.rawPct}%）
                    </span>
                  </div>
                  <div class="sp2-prog-track" style="height:7px;margin:5px 0 4px">
                    <div class="sp2-prog-fill tone-${c.tone}" style="width:${c.pct}%"></div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--text-muted,#57534E)" class="tabular-nums">
                    <span>${c.tone === 'red' ? '不得再以小額逕洽拆單' : c.tone === 'amber' ? '⚠️ 達 80% 警戒區' : '安全額度內'}</span>
                    <span>${statusTxt}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `,
        footerHtml: `
          <span style="color:var(--text-muted,#57534E)">年度小額列管共 <strong class="tabular-nums">${st.microCount}</strong> 筆（合計 <strong class="tabular-nums">${fmtNt(st.microSum)}</strong>）</span>
          <button type="button" class="btn-xs btn-primary" onclick="window.GA_STAT_V2.setRightTab('DETAIL')">返回單筆檢視編輯 →</button>
        `
      };
    }

    // 選中「標案自動勾稽 (AUTO-*)」紀錄
    if (selectedRec && selectedRec.source === 'PROJECT') {
      const simRes = evaluateSec14Live({
        fiscalYear: st.fiscalYear,
        category: selectedRec.category,
        amount: selectedRec.amount,
        countInSec14: selectedRec.count_in_sec14,
        greenTrack: selectedRec.green_track,
        prioTrack: selectedRec.priority_track,
        excludeId: selectedRec.id
      });
      return {
        bodyHtml: `
          <div id="sp2-form-sim-banner" class="sp2-sim-banner tone-${simRes.tone}" style="margin-bottom:10px">
            ${simRes.html}
          </div>
          <div style="padding:10px 12px;border-radius:var(--radius-sm,8px);background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);margin-bottom:10px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span class="sp2-badge blue">🔗 由採購標案自動勾稽</span>
              <span class="tabular-nums" style="font-size:12.5px;color:var(--text-muted,#57534E)">案號：${esc(selectedRec.voucher_no || selectedRec.linked_project_id)}｜日期：${esc(formatRoc(selectedRec.purchase_date))}</span>
            </div>
            <div style="font-size:15.5px;font-weight:800;margin-top:6px;color:var(--text-primary,#1C1917)">${esc(selectedRec.item_name)}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px;font-size:13.5px">
              <span>廠商：<strong>${esc(selectedRec.vendor_name)}</strong>${selectedRec.award_method ? `（${esc(selectedRec.award_method)}）` : ''}</span>
              <strong class="tabular-nums" style="font-size:16px;color:var(--brand-primary,#7C4A21)">${fmtNt(selectedRec.amount)}</strong>
            </div>
          </div>

          <input type="hidden" id="sp2-f-amount" value="${esc(selectedRec.amount)}">
          <input type="hidden" id="sp2-f-date" value="${esc(formatRoc(selectedRec.purchase_date))}">

          <div class="sp2-form-grid">
            <div class="sp2-field full">
              <label for="sp2-f-category">🛡️ 採購法 §14 同性質分類</label>
              <select id="sp2-f-category" onchange="window.GA_STAT_V2.onFormSimInput('${esc(selectedRec.id)}')">
                ${CATEGORIES.map(c => `<option value="${esc(c)}" ${selectedRec.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>

            <label class="sp2-check-row" for="sp2-f-sec14">
              <input type="checkbox" id="sp2-f-sec14" ${selectedRec.count_in_sec14 !== false ? 'checked' : ''} onchange="window.GA_STAT_V2.onFormSimInput('${esc(selectedRec.id)}')">
              <span>計入本年度 §14 同性質 15 萬小額累計（若屬臺銀共同供應契約或公開招標可取消勾選）</span>
            </label>

            <div class="sp2-field full">
              <label for="sp2-f-green">🌿 綠色採購統計軌跡</label>
              <select id="sp2-f-green" onchange="window.GA_STAT_V2.onFormSimInput('${esc(selectedRec.id)}')">
                ${GREEN_OPTIONS.map(o => `<option value="${o.value}" ${selectedRec.green_track === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
              </select>
            </div>

            <div class="sp2-field">
              <label for="sp2-f-green-no">環保標章字號／專簽文號</label>
              <input id="sp2-f-green-no" type="text" value="${esc(selectedRec.green_mark_no || '')}" placeholder="選填，如標章字號">
            </div>

            <div class="sp2-field">
              <label for="sp2-f-prio-org">優採機構別</label>
              <select id="sp2-f-prio-org">
                ${PRIO_ORG_TYPES.map(t => `<option value="${esc(t)}" ${(selectedRec.priority_org_type || '') === t ? 'selected' : ''}>${esc(t || '— 未指定／非優採機構 —')}</option>`).join('')}
              </select>
            </div>

            <div class="sp2-field full">
              <label for="sp2-f-prio">🤝 身障優先採購統計軌跡</label>
              <select id="sp2-f-prio" onchange="window.GA_STAT_V2.onFormSimInput('${esc(selectedRec.id)}')">
                ${PRIO_OPTIONS.map(o => `<option value="${o.value}" ${selectedRec.priority_track === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
              </select>
            </div>
          </div>
        `,
        footerHtml: `
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-xs" style="--text:var(--status-danger,#DC2626);color:var(--status-danger,#DC2626)"
                    onclick="window.GA_STAT_V2.excludeProject('${esc(selectedRec.linked_project_id)}')"
                    title="若已手動逐期記帳，可排除此契約避免金額重複計入（支援 8 秒復原）">👁️‍🗨️ 排除重複計入</button>
            <button type="button" class="btn-xs" onclick="if(typeof openProjectDetail==='function')openProjectDetail('${esc(selectedRec.linked_project_id)}')">🏛️ 標案檢核台</button>
          </div>
          <button type="button" class="btn-sm btn-primary" id="sp2-proj-save-btn" onclick="window.GA_STAT_V2.saveProjectLinkConfig('${esc(selectedRec.linked_project_id)}')">💾 儲存勾稽屬性</button>
        `
      };
    }

    // 選中手動紀錄 (SP-XXXX) 或 新增完整紀錄 (__NEW__)
    const editing = selectedRec && selectedRec.source === 'MANUAL' ? selectedRec : null;
    const draft = !editing && state.newFormDraft ? state.newFormDraft : null;
    const defaultDateRoc = editing
      ? formatRoc(editing.purchase_date)
      : (draft && draft.purchase_date ? formatRoc(draft.purchase_date) : formatRoc(todayIso()));
    const initCat = editing
      ? editing.category
      : (draft && CATEGORIES.includes(draft.category) ? draft.category : '資訊耗材設備');
    const initAmt = editing ? editing.amount : (draft ? toSafeAmount(draft.amount) : 0);
    const initSec14 = editing
      ? editing.count_in_sec14 !== false
      : (draft ? draft.count_in_sec14 !== false : true);
    const initGreen = editing ? editing.green_track : (draft?.green_track || 'NONE');
    const initPrio = editing ? editing.priority_track : (draft?.priority_track || 'NONE');
    const simRes = evaluateSec14Live({
      fiscalYear: st.fiscalYear,
      category: initCat,
      amount: initAmt,
      countInSec14: initSec14,
      greenTrack: initGreen,
      prioTrack: initPrio,
      excludeId: editing ? editing.id : ''
    });

    const emergencyDraftBanner = draft && draft.isEmergencyHighlight
      ? `<div id="sp2-emergency-draft-banner" class="sp2-emergency-draft" role="status">🚨 已由安全牆／防颱檢核帶入緊急搶修採購草稿${draft.spatialCode ? `（空間：${esc(draft.spatialCode)}）` : ''} — 請確認金額與廠商後儲存入帳</div>`
      : '';

    return {
      bodyHtml: `
        ${emergencyDraftBanner}
        <div id="sp2-form-sim-banner" class="sp2-sim-banner tone-${simRes.tone}" style="margin-bottom:10px">
          ${simRes.html}
        </div>

        <div class="sp2-form-grid">
          <div class="sp2-field">
            <label for="sp2-f-date">請購／核銷日期（民國年）*</label>
            <input id="sp2-f-date" class="tabular-nums" type="text"
                   value="${esc(defaultDateRoc)}"
                   placeholder="例：115/12/02"
                   oninput="window.GA_STAT_V2.onFormSimInput('${esc(editing?.id || '')}')">
          </div>

          <div class="sp2-field">
            <label for="sp2-f-voucher">動支單號／傳票號</label>
            <input id="sp2-f-voucher" type="text"
                   value="${esc(editing?.voucher_no ?? draft?.voucher_no ?? '')}"
                   placeholder="例：115-動-082">
          </div>

          <div class="sp2-field full">
            <label for="sp2-f-title">採購品名／動支事由 *</label>
            <input id="sp2-f-title" type="text" list="sp2-dl-items"
                   value="${esc(editing?.item_name ?? draft?.item_name ?? '')}"
                   placeholder="例：辦公室環保影印紙、校慶志工餐盒、水龍頭零件更換"
                   oninput="window.GA_STAT_V2.onFormItemInput(this.value, '${esc(editing?.id || '')}')">
          </div>

          <div class="sp2-field">
            <label for="sp2-f-amount">核銷／決標金額 (NT$) *</label>
            <input id="sp2-f-amount" class="tabular-nums" type="number" min="1" step="1"
                   value="${esc(editing ? editing.amount : (draft && draft.amount ? draft.amount : ''))}"
                   placeholder="輸入正整數金額"
                   oninput="window.GA_STAT_V2.onFormSimInput('${esc(editing?.id || '')}')">
          </div>

          <div class="sp2-field">
            <label for="sp2-f-vendor">廠商名稱</label>
            <input id="sp2-f-vendor" type="text" list="sp2-dl-vendors"
                   value="${esc(editing?.vendor_name ?? draft?.vendor_name ?? '')}"
                   placeholder="例：合格庇護工場、庶務供應商">
          </div>

          <div class="sp2-field full">
            <label for="sp2-f-category">🛡️ 採購法 §14 同性質分類</label>
            <select id="sp2-f-category" onchange="window.GA_STAT_V2.onFormCategoryChange('${esc(editing?.id || '')}')">
              ${CATEGORIES.map(c => `<option value="${esc(c)}" ${initCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>

          <label class="sp2-check-row" for="sp2-f-sec14">
            <input id="sp2-f-sec14" type="checkbox" ${initSec14 ? 'checked' : ''} onchange="window.GA_STAT_V2.onFormSimInput('${esc(editing?.id || '')}')">
            <span>計入採購法 §14 年度 15 萬同性質累計（若屬共同供應契約下訂可取消勾選）</span>
          </label>

          <div class="sp2-field full">
            <label for="sp2-f-green">🌿 綠色採購法定統計軌跡（僅環境部指定品項計入分母）</label>
            <select id="sp2-f-green" onchange="window.GA_STAT_V2.onFormSimInput('${esc(editing?.id || '')}')">
              ${GREEN_OPTIONS.map(o => `<option value="${o.value}" ${initGreen === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
            </select>
          </div>

          <div class="sp2-field">
            <label for="sp2-f-green-no">環保標章字號／不統計專簽文號</label>
            <input id="sp2-f-green-no" type="text"
                   value="${esc(editing?.green_mark_no ?? draft?.green_mark_no ?? '')}"
                   placeholder="例：環保標章第 12345 號">
          </div>

          <div class="sp2-field">
            <label for="sp2-f-prio-org">優採機構別</label>
            <select id="sp2-f-prio-org">
              ${PRIO_ORG_TYPES.map(t => `<option value="${esc(t)}" ${(editing?.priority_org_type ?? draft?.priority_org_type ?? '') === t ? 'selected' : ''}>${esc(t || '— 未指定／一般廠商 —')}</option>`).join('')}
            </select>
          </div>

          <div class="sp2-field full">
            <label for="sp2-f-prio">🤝 身障優先採購統計軌跡（餐盒／印刷／清潔／禮品等義務品項計入分母）</label>
            <select id="sp2-f-prio" onchange="window.GA_STAT_V2.onFormSimInput('${esc(editing?.id || '')}')">
              ${PRIO_OPTIONS.map(o => `<option value="${o.value}" ${initPrio === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
            </select>
          </div>

          <div class="sp2-field full">
            <label for="sp2-f-note">備註說明（選填）</label>
            <input id="sp2-f-note" type="text"
                   value="${esc(editing?.note ?? draft?.note ?? '')}"
                   placeholder="例：二樓影印室紙張補充、附核銷單據影本">
          </div>
        </div>
      `,
      footerHtml: editing
        ? `
          <button type="button" class="btn-xs" style="--text:var(--status-danger,#DC2626);color:var(--status-danger,#DC2626)"
                  onclick="window.GA_STAT_V2.deleteManualRecord('${esc(editing.id)}', '${esc(editing.item_name)}')">🗑️ 刪除此筆（8秒復原）</button>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn-xs" onclick="window.GA_STAT_V2.startNewForm()">＋ 新增空白紀錄</button>
            <button type="button" class="btn-sm btn-primary" id="sp2-form-save-btn" onclick="window.GA_STAT_V2.saveDetailForm('${esc(editing.id)}')">💾 儲存變更</button>
          </div>
        `
        : `
          <button type="button" class="btn-xs" onclick="window.GA_STAT_V2.startNewForm()">↺ 清空表單</button>
          <button type="button" class="btn-sm btn-primary" id="sp2-form-save-btn" onclick="window.GA_STAT_V2.saveDetailForm('')">＋ 儲存入帳（計入三軌指標）</button>
        `
    };
  }

  // --------------------------------------------------------------------------
  // 主視圖渲染（100dvh 零外層捲動 Master-Detail 雙欄工作台）
  // --------------------------------------------------------------------------
  let _latestLearned = null;

  function renderView(container) {
    if (!container) return;
    ensureStylesInjected();

    const years = getAvailableFiscalYears();
    const st = calcStatutoryProcurementStats(state.fiscalYear);
    const learned = learnCloudHistory();
    _latestLearned = learned;

    const filtered = filterRecords(st.records, st);

    // 自動校正右欄選中項目：若未特別切至 __NEW__，預設聚焦清單第一筆方便立即檢視編輯
    let selectedRec = null;
    if (state.selectedId && state.selectedId !== '__NEW__') {
      selectedRec = st.records.find(r => String(r.id) === String(state.selectedId)) || null;
    }
    if (!selectedRec && state.selectedId !== '__NEW__' && filtered.length > 0) {
      selectedRec = filtered[0];
      state.selectedId = selectedRec.id;
    }

    const sec14Count = st.records.filter(r => {
      const amt = toSafeAmount(r.amount);
      return amt > 0 && r.count_in_sec14 !== false && (r.source !== 'PROJECT' || amt <= 150000);
    }).length;
    const greenCount = st.records.filter(r => r.green_track && r.green_track !== 'NONE').length;
    const prioCount = st.records.filter(r => r.priority_track && r.priority_track !== 'NONE').length;
    const projCount = st.records.filter(r => r.source === 'PROJECT').length;

    const qaSim = evaluateSec14Live({
      fiscalYear: inferFiscalYear(parseRoc(state.qaDraft.dateRoc)) || state.fiscalYear,
      category: state.qaDraft.category,
      amount: toSafeAmount(state.qaDraft.amount),
      countInSec14: true,
      greenTrack: state.qaDraft.isGreen ? 'CERTIFIED' : 'NONE',
      prioTrack: state.qaDraft.isPriority ? 'PRIORITY_ORG' : 'NONE'
    });

    const rightPane = renderRightPaneContent(selectedRec, st);

    const chipsHtml = (learned.topItems.length > 0 || learned.topVendors.length > 0)
      ? `
        <div class="sp2-chips-strip" aria-label="雲端歷史常用快選建議">
          <span class="sp2-chip-lbl">⚡ 常用快選：</span>
          ${learned.topItems.slice(0, 5).map((it, idx) => `
            <button type="button" class="sp2-suggest-chip"
                    title="自動填入品名，並依歷史預帶「${esc(it.bestCategory)}」"
                    onclick="window.GA_STAT_V2.pickLearnedItem(${idx})">
              📦 ${esc(it.name.length > 10 ? it.name.slice(0, 10) + '…' : it.name)}
            </button>
          `).join('')}
          ${learned.topVendors.slice(0, 4).map((vd, idx) => `
            <button type="button" class="sp2-suggest-chip"
                    title="自動填入常用廠商：${esc(vd.name)}"
                    onclick="window.GA_STAT_V2.pickLearnedVendor(${idx})">
              🏢 ${esc(vd.name.length > 9 ? vd.name.slice(0, 9) + '…' : vd.name)}
            </button>
          `).join('')}
        </div>
      `
      : `<div class="sp2-chips-strip"><span class="sp2-chip-lbl">✨ 隨登帳自動從雲端歷史學習貴校常用品項與廠商</span></div>`;

    container.innerHTML = `
      <div class="sp2-root" id="sp2-module-root">
        <!-- Datalists：100% 動態從雲端歷史統計 Top 15 常用品項與廠商 -->
        <datalist id="sp2-dl-items">
          ${learned.topItems.map(it => `<option value="${esc(it.name)}">${esc(it.bestCategory)}${it.isGreen ? '・🌿綠採' : ''}${it.isPriority ? '・🤝優採' : ''}（歷史 ${it.count} 次）</option>`).join('')}
        </datalist>
        <datalist id="sp2-dl-vendors">
          ${learned.topVendors.map(vd => `<option value="${esc(vd.name)}">歷史採購 ${vd.count} 次${vd.bestCategory ? '・常屬 ' + esc(vd.bestCategory) : ''}</option>`).join('')}
        </datalist>

        <!-- 1. 頂部三軌法定控管儀表 -->
        <div class="sp2-top-deck">
          <!-- 軌跡 ①：採購法 §14 同性質累計 -->
          <div class="sp2-gauge tone-${st.topCat.tone}">
            <div class="sp2-gauge-hd">
              <span class="sp2-gauge-title">🛡️ 採購法 §14 同性質累計（上限 15 萬）</span>
              <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
                <span class="sp2-badge ${st.topCat.tone === 'red' ? 'red' : st.topCat.tone === 'amber' ? 'amber' : 'green'}">
                  ${st.topCat.sum >= 150000 ? '🚨 超上限' : st.topCat.sum >= 120000 ? '⚠️ 80%警戒' : '✓ 安全額內'}
                </span>
                <button type="button" class="btn-xs" onclick="window.GA_STAT_V2.setRightTab('${state.rightTab === 'SEC14_BARS' ? 'DETAIL' : 'SEC14_BARS'}')" title="檢視九大分類各自累計進度條">
                  ${state.rightTab === 'SEC14_BARS' ? '📝 表單' : '📊 各類進度'}
                </button>
              </div>
            </div>
            <div class="sp2-gauge-main">
              <div class="sp2-gauge-kpi tabular-nums">${fmtNt(st.topCat.sum)} <small>/ 150,000（${st.topCat.rawPct}%）</small></div>
            </div>
            <div class="sp2-gauge-sub">
              <span class="sp2-gauge-sub-txt" title="最高類別：${esc(st.topCat.category)}｜剩餘可買額度 ${fmtNt(st.topCat.remain)}">
                最高：<strong>${esc(st.topCat.category)}</strong>｜尚餘 <strong class="tabular-nums">${fmtNt(st.topCat.remain)}</strong>
              </span>
              <span class="tabular-nums" style="flex-shrink:0;color:var(--text-muted,#57534E)">共 ${st.microCount} 筆</span>
            </div>
            <div class="sp2-prog-track">
              <div class="sp2-prog-fill tone-${st.topCat.tone}" style="width:${st.topCat.pct}%"></div>
            </div>
          </div>

          <!-- 軌跡 ②：綠色採購指定品項達成率 -->
          <div class="sp2-gauge tone-${st.greenDenom === 0 ? 'green' : st.greenPass ? 'green' : 'red'}">
            <div class="sp2-gauge-hd">
              <span class="sp2-gauge-title">🌿 綠色採購指定品項（目標 ≥ ${st.greenTarget}%）</span>
              <span class="sp2-badge ${st.greenDenom === 0 ? 'blue' : st.greenPass ? 'green' : 'red'}">
                ${st.greenDenom === 0 ? '尚無指定品' : st.greenPass ? '法規達標 ✓' : '低於目標'}
              </span>
            </div>
            <div class="sp2-gauge-main">
              <div class="sp2-gauge-kpi tabular-nums">
                ${st.greenDenom === 0 ? '—' : `${st.greenPct}%`}
                <small>標章 ${fmtNum(st.greenNumer)} / 指定分母 ${fmtNum(st.greenDenom)}</small>
              </div>
            </div>
            <div class="sp2-gauge-sub">
              <span class="sp2-gauge-sub-txt">
                ${st.greenDenom === 0
                  ? '非指定品項不入分母，買環保標章品自動計入'
                  : st.greenPass
                  ? `已達 ${st.greenTarget}% 考核標準（專簽免計 ${st.greenExemptCount} 筆）`
                  : `⚠️ <strong>尚差 ${fmtNt(st.greenNeedAdd)}</strong> 環保標章採購達標`}
              </span>
            </div>
            <div class="sp2-prog-track">
              <div class="sp2-prog-fill tone-${st.greenPass ? 'green' : 'red'}" style="width:${st.greenDenom === 0 ? 0 : Math.min(100, st.greenPct)}%"></div>
            </div>
          </div>

          <!-- 軌跡 ③：身障優先採購義務品項達成率 -->
          <div class="sp2-gauge tone-${st.prioDenom === 0 ? 'green' : st.prioPass ? 'green' : 'amber'}">
            <div class="sp2-gauge-hd">
              <span class="sp2-gauge-title">🤝 身障優先採購義務品（法定 ≥ ${st.prioTarget}%）</span>
              <span class="sp2-badge ${st.prioDenom === 0 ? 'blue' : st.prioPass ? 'green' : 'amber'}">
                ${st.prioDenom === 0 ? '尚無義務品' : st.prioPass ? '已達 5% ✓' : '待補足 5%'}
              </span>
            </div>
            <div class="sp2-gauge-main">
              <div class="sp2-gauge-kpi tabular-nums">
                ${st.prioDenom === 0 ? '—' : `${st.prioPct}%`}
                <small>優採 ${fmtNum(st.prioNumer)} / 義務分母 ${fmtNum(st.prioDenom)}</small>
              </div>
            </div>
            <div class="sp2-gauge-sub">
              <span class="sp2-gauge-sub-txt">
                ${st.prioDenom === 0
                  ? '餐盒、印刷、清潔等義務品優先選用庇護工場'
                  : st.prioPass
                  ? '已符合身權法 ≥ 5% 法定義務比率'
                  : `⚠️ <strong>尚差 ${fmtNt(st.prioShortfallDirect)}</strong>（新購優採需 ${fmtNt(st.prioNeedNewPurchase)}）`}
              </span>
            </div>
            <div class="sp2-prog-track">
              <div class="sp2-prog-fill tone-${st.prioPass ? 'green' : 'amber'}" style="width:${st.prioDenom === 0 ? 0 : Math.min(100, Math.round((st.prioPct / st.prioTarget) * 100))}%"></div>
            </div>
          </div>
        </div>

        <!-- 2. 頂部「單行快速新增列（.ga-quick-add-bar）」＋ 即時 §14 超限預警橫條 -->
        <div class="sp2-quick-deck">
          <div class="ga-quick-add-bar sp2-quick-bar" role="region" aria-label="小額與綠優採 5 秒快速記帳列">
            <input id="sp2-qa-date" class="sp2-qa-inp sp2-qa-date tabular-nums" type="text"
                   aria-label="採購日期（民國年）"
                   title="民國日期（如 115/12/02 或 1151202）"
                   value="${esc(state.qaDraft.dateRoc)}"
                   placeholder="115/12/02"
                   oninput="window.GA_STAT_V2.onQuickDraftChange()"
                   onkeydown="window.GA_STAT_V2.onQuickKeydown(event)">

            <input id="sp2-qa-item" class="sp2-qa-inp sp2-qa-item" type="text" list="sp2-dl-items"
                   aria-label="採購品名"
                   value="${esc(state.qaDraft.itemName)}"
                   placeholder="品名／摘要（選歷史品名自動預帶分類，Enter 速記）"
                   oninput="window.GA_STAT_V2.onQuickItemInput(this.value)"
                   onkeydown="window.GA_STAT_V2.onQuickKeydown(event)">

            <input id="sp2-qa-amount" class="sp2-qa-inp sp2-qa-amt tabular-nums" type="number" min="1" step="1"
                   aria-label="採購金額"
                   value="${esc(state.qaDraft.amount)}"
                   placeholder="金額 (NT$)"
                   oninput="window.GA_STAT_V2.onQuickDraftChange()"
                   onkeydown="window.GA_STAT_V2.onQuickKeydown(event)">

            <input id="sp2-qa-vendor" class="sp2-qa-inp sp2-qa-vendor" type="text" list="sp2-dl-vendors"
                   aria-label="廠商名稱"
                   value="${esc(state.qaDraft.vendorName)}"
                   placeholder="廠商名稱（常用建議）"
                   oninput="window.GA_STAT_V2.onQuickDraftChange()"
                   onkeydown="window.GA_STAT_V2.onQuickKeydown(event)">

            <select id="sp2-qa-cat" class="sp2-qa-inp sp2-qa-cat" aria-label="採購法第14條同性質分類"
                    onchange="window.GA_STAT_V2.onQuickCatChange(this.value)">
              ${CATEGORIES.map(c => `<option value="${esc(c)}" ${state.qaDraft.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>

            <label class="sp2-qa-chk" title="環境部指定品項且具環保標章（進綠採分子＋分母）">
              <input id="sp2-qa-green" type="checkbox" ${state.qaDraft.isGreen ? 'checked' : ''} onchange="window.GA_STAT_V2.onQuickDraftChange()">
              <span>🌿 綠採</span>
            </label>

            <label class="sp2-qa-chk" title="身障優先採購義務品項且由合格優採機構／庇護工場承作（進優採分子＋分母）">
              <input id="sp2-qa-prio" type="checkbox" ${state.qaDraft.isPriority ? 'checked' : ''} onchange="window.GA_STAT_V2.onQuickDraftChange()">
              <span>🤝 優採</span>
            </label>

            <button type="button" id="sp2-qa-submit" class="btn-primary sp2-qa-btn" onclick="window.GA_STAT_V2.submitQuickAdd()">＋記一筆</button>
          </div>

          <div class="sp2-sub-bar">
            <div id="sp2-qa-sim-banner" class="sp2-sim-banner tone-${qaSim.tone}" role="status" aria-live="polite">
              ${qaSim.html}${state.qaAutoHint && !(toSafeAmount(state.qaDraft.amount) > 0) ? ` <span class="sp2-sim-pill is-ok">${esc(state.qaAutoHint)}</span>` : ''}
            </div>
            ${chipsHtml}
          </div>
        </div>

        <!-- 3. 下方 100dvh 左右雙欄工作台（.ga-md-shell） -->
        <div class="ga-md-shell">
          <!-- 左欄：可搜尋／五維篩選台帳清單 -->
          <section class="ga-md-pane" aria-label="小額與綠優採台帳清單">
            <div class="sp2-left-hd">
              <div class="sp2-left-hd-top">
                <div style="display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0">
                  <select class="sp2-mini-select tabular-nums" aria-label="切換民國會計年度" onchange="window.GA_STAT_V2.setYear(this.value)">
                    ${years.map(y => `<option value="${esc(y)}" ${y === state.fiscalYear ? 'selected' : ''}>民國 ${esc(y)} 年度</option>`).join('')}
                  </select>
                  <select class="sp2-mini-select" aria-label="季度篩選" onchange="window.GA_STAT_V2.setQuarter(this.value)">
                    <option value="ALL" ${state.quarter === 'ALL' ? 'selected' : ''}>全年 (Q1~Q4)</option>
                    ${['Q1', 'Q2', 'Q3', 'Q4'].map(q => `<option value="${q}" ${state.quarter === q ? 'selected' : ''}>${q} 季報</option>`).join('')}
                  </select>
                  <input id="sp2-search" class="sp2-search-input" type="search"
                         aria-label="搜尋品名、廠商、傳票號或分類"
                         value="${esc(state.searchQuery)}"
                         placeholder="🔍 搜尋品名／廠商／傳票號..."
                         oninput="window.GA_STAT_V2.onSearchInput(this.value)">
                </div>
                <button type="button" class="btn-xs btn-primary" onclick="spOpenMicroProjectWizard()" title="建立如飲水機保養、清潔等 15 萬以下分期履約小額契約">＋ 小額分期契約</button>
              </div>

              <div class="sp2-filter-tabs" role="tablist" aria-label="台帳篩選分類">
                <button type="button" class="sp2-tab-btn ${state.filterTab === 'ALL' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setFilter('ALL')">全部 (${st.records.length})</button>
                <button type="button" class="sp2-tab-btn ${state.filterTab === 'SEC14' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setFilter('SEC14')">§14列管 (${sec14Count})</button>
                <button type="button" class="sp2-tab-btn ${state.filterTab === 'GREEN' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setFilter('GREEN')">🌿 綠採 (${greenCount})</button>
                <button type="button" class="sp2-tab-btn ${state.filterTab === 'PRIO' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setFilter('PRIO')">🤝 優採 (${prioCount})</button>
                <button type="button" class="sp2-tab-btn ${state.filterTab === 'PROJECT' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setFilter('PROJECT')">🔗 標案勾稽 (${projCount})</button>
                ${state.categoryFilter
                  ? `<button type="button" class="sp2-tab-btn is-active" onclick="window.GA_STAT_V2.toggleCategoryFilter('')" title="點擊取消分類過濾">分類：${esc(state.categoryFilter)} ✕</button>`
                  : ''}
              </div>
            </div>

            <div class="ga-md-scroll ga-pane-scroll" id="sp2-ledger-scroll">
              ${renderLedgerListHtml(filtered, st)}
            </div>

            <div class="ga-md-ft" id="sp2-ledger-ft">
              ${renderLedgerFooterHtml(filtered, st)}
            </div>
          </section>

          <!-- 右欄：選中紀錄完整檢視／編輯面板 ↔ §14 九大分類進度尺規 -->
          <section class="ga-md-pane" aria-label="單筆採購紀錄詳情與編輯面板">
            <div class="ga-md-hd">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <button type="button" class="sp2-tab-btn ${state.rightTab === 'DETAIL' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setRightTab('DETAIL')">
                  ${selectedRec
                    ? (selectedRec.source === 'PROJECT' ? '🔗 標案勾稽屬性' : '📝 檢視與編輯紀錄')
                    : '＋ 完整欄位新增'}
                </button>
                <button type="button" class="sp2-tab-btn ${state.rightTab === 'SEC14_BARS' ? 'is-active' : ''}" onclick="window.GA_STAT_V2.setRightTab('SEC14_BARS')">
                  📊 §14 九大分類尺規
                </button>
              </div>
              ${selectedRec && state.rightTab === 'DETAIL'
                ? `<button type="button" class="btn-xs" onclick="window.GA_STAT_V2.startNewForm()">＋ 新增空白表單</button>`
                : ''}
            </div>

            <div class="ga-md-scroll ga-pane-scroll" id="sp2-detail-scroll">
              ${rightPane.bodyHtml}
            </div>

            <div class="ga-md-ft" id="sp2-detail-ft">
              ${rightPane.footerHtml}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 互動事件處理器（掛載於 window.GA_STAT_V2 供視圖呼叫，零污染全域命名空間）
  // --------------------------------------------------------------------------
  function rerender() {
    if (typeof renderCurrentView === 'function') {
      renderCurrentView();
      return;
    }
    const main = document.getElementById('main-view');
    if (main) renderView(main);
  }

  function syncQuickDraftFromDom() {
    const dEl = document.getElementById('sp2-qa-date');
    const iEl = document.getElementById('sp2-qa-item');
    const aEl = document.getElementById('sp2-qa-amount');
    const vEl = document.getElementById('sp2-qa-vendor');
    const cEl = document.getElementById('sp2-qa-cat');
    const gEl = document.getElementById('sp2-qa-green');
    const pEl = document.getElementById('sp2-qa-prio');
    if (dEl) state.qaDraft.dateRoc = dEl.value;
    if (iEl) state.qaDraft.itemName = iEl.value;
    if (aEl) state.qaDraft.amount = aEl.value;
    if (vEl) state.qaDraft.vendorName = vEl.value;
    if (cEl) state.qaDraft.category = cEl.value;
    if (gEl) state.qaDraft.isGreen = gEl.checked;
    if (pEl) state.qaDraft.isPriority = pEl.checked;
  }

  function applyLearnedItemToQuickBar(hit) {
    if (!hit) return;
    if (!state.qaCatDirty) {
      state.qaDraft.category = hit.bestCategory;
      state.qaDraft.isGreen = Boolean(hit.isGreen);
      state.qaDraft.isPriority = Boolean(hit.isPriority);
      const cEl = document.getElementById('sp2-qa-cat');
      const gEl = document.getElementById('sp2-qa-green');
      const pEl = document.getElementById('sp2-qa-prio');
      if (cEl) cEl.value = hit.bestCategory;
      if (gEl) gEl.checked = Boolean(hit.isGreen);
      if (pEl) pEl.checked = Boolean(hit.isPriority);
      state.qaAutoHint = `✨ 已依雲端歷史預帶「${hit.bestCategory}」`;
    }
  }

  window.GA_STAT_V2 = {
    setYear(fy) {
      syncQuickDraftFromDom();
      state.fiscalYear = String(fy);
      state.selectedId = '';
      // 若切換至其他年度，預設快速新增日期同步對齊該年度以便補登
      const curToday = todayIso();
      if (String(fy) === inferFiscalYear(curToday)) {
        state.qaDraft.dateRoc = formatRoc(curToday);
      } else {
        const gy = Number(fy) + 1911;
        state.qaDraft.dateRoc = formatRoc(`${gy}-12-01`);
      }
      rerender();
    },

    setQuarter(q) {
      syncQuickDraftFromDom();
      state.quarter = q || 'ALL';
      rerender();
    },

    setFilter(tab) {
      syncQuickDraftFromDom();
      state.filterTab = tab || 'ALL';
      rerender();
    },

    toggleCategoryFilter(cat) {
      syncQuickDraftFromDom();
      state.categoryFilter = (state.categoryFilter === cat) ? '' : String(cat || '');
      rerender();
    },

    resetFilters() {
      syncQuickDraftFromDom();
      state.filterTab = 'ALL';
      state.quarter = 'ALL';
      state.categoryFilter = '';
      state.searchQuery = '';
      rerender();
    },

    toggleExcludedProjects() {
      syncQuickDraftFromDom();
      state.showExcludedProjects = !state.showExcludedProjects;
      rerender();
    },

    onSearchInput(val) {
      state.searchQuery = String(val ?? '');
      // 僅局部更新清單與頁尾統計，保護中文輸入法組字（IME）不中斷、焦點不跳失
      const st = calcStatutoryProcurementStats(state.fiscalYear);
      const filtered = filterRecords(st.records, st);
      const listWrap = document.getElementById('sp2-ledger-scroll');
      const ftWrap = document.getElementById('sp2-ledger-ft');
      if (listWrap) listWrap.innerHTML = renderLedgerListHtml(filtered, st);
      if (ftWrap) ftWrap.innerHTML = renderLedgerFooterHtml(filtered, st);
    },

    selectRecord(id) {
      syncQuickDraftFromDom();
      state.selectedId = String(id || '');
      state.rightTab = 'DETAIL';
      state.formCatDirty = false;
      state.newFormDraft = null;
      rerender();
    },

    startNewForm() {
      syncQuickDraftFromDom();
      state.selectedId = '__NEW__';
      state.rightTab = 'DETAIL';
      state.formCatDirty = false;
      state.newFormDraft = null;
      rerender();
      setTimeout(() => document.getElementById('sp2-f-title')?.focus(), 20);
    },

    prefillEmergencyPurchase(opts = {}) {
      const amt = toSafeAmount(opts && opts.amount);
      const title = String((opts && (opts.title || opts.item_name)) || '校園安檢／防颱緊急搶修採購').trim();
      const cat = CATEGORIES.includes(opts && opts.category) ? opts.category : '水電零星修繕';
      const spatialCode = String((opts && opts.spatialCode) || '').trim();
      const defectNote = String((opts && (opts.defectNote || opts.note)) || '').trim();
      const combinedNote = [spatialCode ? `空間代碼:${spatialCode}` : '', defectNote].filter(Boolean).join('｜');

      if (amt > 150000) {
        if (window.GA_PROJECTS_V2 && typeof window.GA_PROJECTS_V2.openGuidedNewProjectModal === 'function') {
          window.GA_PROJECTS_V2.openGuidedNewProjectModal('15萬~150萬公開取得');
          const budgetEl = document.getElementById('pv2-gd-budget');
          const methodEl = document.getElementById('pv2-gd-method');
          const nameEl = document.getElementById('pv2-gd-name');
          const spEl = document.getElementById('pv2-gd-spatial');
          if (methodEl) {
            methodEl.value = amt >= 1500000 ? '公開招標' : '公開取得報價';
            if (typeof window.GA_PROJECTS_V2.onGuidedMethodChange === 'function') {
              window.GA_PROJECTS_V2.onGuidedMethodChange(methodEl.value);
            }
          }
          if (budgetEl) {
            budgetEl.value = String(Math.round(amt));
            if (typeof window.GA_PROJECTS_V2.onGuidedBudgetInput === 'function') {
              window.GA_PROJECTS_V2.onGuidedBudgetInput(budgetEl.value);
            }
          }
          if (nameEl && !nameEl.value) nameEl.value = title;
          if (spEl && spatialCode) spEl.value = spatialCode;
          if (typeof window.GA_PROJECTS_V2.refreshGuidedPreview === 'function') {
            window.GA_PROJECTS_V2.refreshGuidedPreview();
          }
          return { routedTo: 'projects', mode: '15萬~150萬公開取得', title, amount: amt };
        }
        notifyToast('⚠️ 金額逾 15 萬，請改至「招標採購履約」辦理公開取得報價');
        if (typeof switchTab === 'function') switchTab('projects');
        return { routedTo: 'projects', mode: '15萬~150萬公開取得', title, amount: amt };
      }

      const isoDate = parseRoc(opts && (opts.purchase_date || opts.date)) || todayIso();
      const fy = inferFiscalYear(isoDate) || state.fiscalYear;
      state.fiscalYear = fy;
      state.selectedId = '__NEW__';
      state.rightTab = 'DETAIL';
      state.formCatDirty = true;
      state.newFormDraft = {
        purchase_date: isoDate,
        item_name: title,
        category: cat,
        vendor_name: String((opts && opts.vendor_name) || '').trim(),
        amount: amt > 0 ? Math.round(amt) : '',
        count_in_sec14: opts?.count_in_sec14 !== false,
        green_track: opts?.green_track || 'NONE',
        green_mark_no: String((opts && opts.green_mark_no) || '').trim(),
        priority_track: opts?.priority_track || 'NONE',
        priority_org_type: String((opts && opts.priority_org_type) || '').trim(),
        voucher_no: String((opts && opts.voucher_no) || '').trim(),
        note: combinedNote,
        spatialCode,
        isEmergencyHighlight: true
      };

      const store = getStore();
      const curTab = store && typeof store.getCurrentTab === 'function'
        ? store.getCurrentTab()
        : (typeof currentTab !== 'undefined' ? currentTab : '');
      if (typeof switchTab === 'function' && curTab !== 'statutory-proc') {
        switchTab('statutory-proc');
      } else {
        rerender();
      }

      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          const targetEl = amt > 0
            ? document.getElementById('sp2-f-vendor')
            : (document.getElementById('sp2-f-amount') || document.getElementById('sp2-f-title'));
          if (targetEl && typeof targetEl.focus === 'function') targetEl.focus();
        }, 30);
      }
      notifyToast(`🚨 已預填搶修草稿「${title}」，請確認金額後儲存入帳`);
      return state.newFormDraft;
    },

    setRightTab(tab) {
      syncQuickDraftFromDom();
      state.rightTab = tab === 'SEC14_BARS' ? 'SEC14_BARS' : 'DETAIL';
      rerender();
    },

    onQuickDraftChange() {
      syncQuickDraftFromDom();
      refreshQuickSimDom();
    },

    onQuickCatChange(val) {
      state.qaCatDirty = true;
      state.qaAutoHint = '';
      state.qaDraft.category = val;
      syncQuickDraftFromDom();
      refreshQuickSimDom();
    },

    onQuickItemInput(val) {
      state.qaDraft.itemName = val;
      const trimmed = String(val || '').trim();
      if (_latestLearned && _latestLearned.itemLookup.has(trimmed)) {
        applyLearnedItemToQuickBar(_latestLearned.itemLookup.get(trimmed));
      } else if (!trimmed) {
        state.qaAutoHint = '';
      }
      refreshQuickSimDom();
    },

    pickLearnedItem(idx) {
      const hit = _latestLearned && _latestLearned.topItems[idx];
      if (!hit) return;
      const iEl = document.getElementById('sp2-qa-item');
      if (iEl) iEl.value = hit.name;
      state.qaDraft.itemName = hit.name;
      applyLearnedItemToQuickBar(hit);
      if (!state.qaDraft.vendorName && hit.bestVendor) {
        state.qaDraft.vendorName = hit.bestVendor;
        const vEl = document.getElementById('sp2-qa-vendor');
        if (vEl) vEl.value = hit.bestVendor;
      }
      refreshQuickSimDom();
      document.getElementById('sp2-qa-amount')?.focus();
    },

    pickLearnedVendor(idx) {
      const hit = _latestLearned && _latestLearned.topVendors[idx];
      if (!hit) return;
      const vEl = document.getElementById('sp2-qa-vendor');
      if (vEl) vEl.value = hit.name;
      state.qaDraft.vendorName = hit.name;
      if (!state.qaCatDirty && hit.bestCategory) {
        state.qaDraft.category = hit.bestCategory;
        const cEl = document.getElementById('sp2-qa-cat');
        if (cEl) cEl.value = hit.bestCategory;
      }
      if (!state.qaCatDirty && hit.isPriority) {
        state.qaDraft.isPriority = true;
        const pEl = document.getElementById('sp2-qa-prio');
        if (pEl) pEl.checked = true;
      }
      refreshQuickSimDom();
      const target = state.qaDraft.itemName
        ? document.getElementById('sp2-qa-amount')
        : document.getElementById('sp2-qa-item');
      target?.focus();
    },

    onQuickKeydown(ev) {
      if (!isImeSafeEnter(ev)) return;
      ev.preventDefault();
      this.submitQuickAdd();
    },

    async submitQuickAdd() {
      syncQuickDraftFromDom();
      const itemName = String(state.qaDraft.itemName || '').trim();
      const amount = Math.round(toSafeAmount(state.qaDraft.amount));
      if (!itemName) {
        notifyToast('⚠️ 請輸入採購品名／摘要');
        document.getElementById('sp2-qa-item')?.focus();
        return;
      }
      if (!(amount > 0)) {
        notifyToast('⚠️ 請輸入大於 0 之採購金額');
        document.getElementById('sp2-qa-amount')?.focus();
        return;
      }

      const isoDate = parseRoc(state.qaDraft.dateRoc) || todayIso();
      const learnedItem = _latestLearned && _latestLearned.itemLookup.get(itemName);
      const learnedVendor = _latestLearned && _latestLearned.vendorLookup.get(String(state.qaDraft.vendorName || '').trim());
      const prioOrgType = state.qaDraft.isPriority
        ? (learnedVendor?.bestPrioOrgType || learnedItem?.bestPrioOrgType || '優採網路平台合格廠商')
        : '';

      const payload = {
        fiscal_year: inferFiscalYear(isoDate) || state.fiscalYear,
        purchase_date: isoDate,
        item_name: itemName,
        category: state.qaDraft.category || '其他庶務採購',
        vendor_name: String(state.qaDraft.vendorName || '').trim(),
        amount,
        count_in_sec14: true,
        green_track: state.qaDraft.isGreen ? 'CERTIFIED' : 'NONE',
        priority_track: state.qaDraft.isPriority ? 'PRIORITY_ORG' : 'NONE',
        priority_org_type: prioOrgType
      };

      // 立即清空品名與金額（保留日期方便連續登打同批發票），重置自動分類狀態並回焦品名欄
      state.qaDraft.itemName = '';
      state.qaDraft.amount = '';
      state.qaDraft.isGreen = false;
      state.qaDraft.isPriority = false;
      state.qaCatDirty = false;
      state.qaAutoHint = '';

      const btnEl = document.getElementById('sp2-qa-submit');
      await savePurchaseRecord(payload, { isNew: true, celebrateEl: btnEl, focusQuickAdd: true });
    },

    onFormSimInput(excludeId) {
      refreshFormSimDom(excludeId || '');
    },

    onFormCategoryChange(excludeId) {
      state.formCatDirty = true;
      refreshFormSimDom(excludeId || '');
    },

    onFormItemInput(val, excludeId) {
      if (!excludeId && !state.formCatDirty && _latestLearned) {
        const hit = _latestLearned.itemLookup.get(String(val || '').trim());
        if (hit) {
          const cEl = document.getElementById('sp2-f-category');
          const gEl = document.getElementById('sp2-f-green');
          const pEl = document.getElementById('sp2-f-prio');
          const orgEl = document.getElementById('sp2-f-prio-org');
          if (cEl) cEl.value = hit.bestCategory;
          if (gEl) gEl.value = hit.bestGreenTrack || 'NONE';
          if (pEl) pEl.value = hit.bestPriorityTrack || 'NONE';
          if (orgEl && hit.bestPrioOrgType) orgEl.value = hit.bestPrioOrgType;
        }
      }
      refreshFormSimDom(excludeId || '');
    },

    async saveDetailForm(existingId) {
      const title = String(document.getElementById('sp2-f-title')?.value || '').trim();
      const amount = Math.round(toSafeAmount(document.getElementById('sp2-f-amount')?.value));
      if (!title) {
        notifyToast('⚠️ 請輸入採購品名／動支事由');
        document.getElementById('sp2-f-title')?.focus();
        return;
      }
      if (!(amount > 0)) {
        notifyToast('⚠️ 請輸入有效採購金額');
        document.getElementById('sp2-f-amount')?.focus();
        return;
      }

      const rawDate = String(document.getElementById('sp2-f-date')?.value || '').trim();
      const isoDate = parseRoc(rawDate);
      if (!isoDate) {
        notifyToast('⚠️ 日期格式無法辨識，請輸入民國日期如 115/12/02');
        document.getElementById('sp2-f-date')?.focus();
        return;
      }

      syncQuickDraftFromDom();
      const saveBtn = document.getElementById('sp2-form-save-btn');
      await savePurchaseRecord({
        id: existingId || '',
        fiscal_year: inferFiscalYear(isoDate) || state.fiscalYear,
        purchase_date: isoDate,
        item_name: title,
        category: document.getElementById('sp2-f-category')?.value || '其他庶務採購',
        vendor_name: document.getElementById('sp2-f-vendor')?.value || '',
        amount,
        count_in_sec14: document.getElementById('sp2-f-sec14')?.checked !== false,
        green_track: document.getElementById('sp2-f-green')?.value || 'NONE',
        green_mark_no: document.getElementById('sp2-f-green-no')?.value || '',
        priority_track: document.getElementById('sp2-f-prio')?.value || 'NONE',
        priority_org_type: document.getElementById('sp2-f-prio-org')?.value || '',
        voucher_no: document.getElementById('sp2-f-voucher')?.value || '',
        note: document.getElementById('sp2-f-note')?.value || ''
      }, { isNew: !existingId, celebrateEl: saveBtn, focusQuickAdd: false });
    },

    async deleteManualRecord(id, title) {
      if (!id) return;
      syncQuickDraftFromDom();
      if (state.selectedId === id) state.selectedId = '';
      const store = getStore();
      if (store && typeof store.softDelete === 'function') {
        await store.softDelete(TABLE_NAME, id, 'id', title || id);
      } else if (window.GA_CORE && window.GA_CORE.extStore) {
        await window.GA_CORE.extStore.remove(EXT_KEY, id, title || id);
      }
    },

    async saveProjectLinkConfig(projectId) {
      const store = getStore();
      const p = readProjectsList().find(x => String(x.project_id) === String(projectId));
      if (!p) return;
      const prevSnap = cloneDeep(p);
      const updated = cloneDeep(p);
      const nextFlags = {
        ...safeParseJson(prevSnap.flags_json, {}),
        sec14_category: document.getElementById('sp2-f-category')?.value || '其他庶務採購',
        count_in_sec14: Boolean(document.getElementById('sp2-f-sec14')?.checked),
        green_track: document.getElementById('sp2-f-green')?.value || 'NONE',
        green_mark_no: String(document.getElementById('sp2-f-green-no')?.value || '').trim(),
        priority_track: document.getElementById('sp2-f-prio')?.value || 'NONE',
        priority_org_type: String(document.getElementById('sp2-f-prio-org')?.value || '').trim(),
        exclude_from_sp_ledger: false
      };
      updated.flags_json = JSON.stringify(nextFlags);
      syncQuickDraftFromDom();

      const btn = document.getElementById('sp2-proj-save-btn');
      const fx = getFx();
      if (fx && typeof fx.celebrateCheck === 'function' && btn) fx.celebrateCheck(btn);

      if (store) {
        await store.upsert('Projects', cloneDeep(updated), 'project_id');
        store.pushUndo(`已更新標案「${String(prevSnap.project_name || '').slice(0, 14)}」勾稽屬性`, async () => {
          await store.upsert('Projects', cloneDeep(prevSnap), 'project_id');
        });
      }
    },

    async excludeProject(projectId) {
      const store = getStore();
      const p = readProjectsList().find(x => String(x.project_id) === String(projectId));
      if (!p) return;
      const prevSnap = cloneDeep(p);
      const updated = cloneDeep(p);
      updated.flags_json = JSON.stringify({
        ...safeParseJson(prevSnap.flags_json, {}),
        exclude_from_sp_ledger: true
      });
      if (state.selectedId === `AUTO-${projectId}`) state.selectedId = '';
      syncQuickDraftFromDom();

      if (store) {
        await store.upsert('Projects', cloneDeep(updated), 'project_id');
        store.pushUndo(`已從小額台帳排除「${String(prevSnap.project_name || '').slice(0, 14)}」`, async () => {
          await store.upsert('Projects', cloneDeep(prevSnap), 'project_id');
        });
      }
    },

    async restoreProjectToLedger(projectId) {
      const store = getStore();
      const p = readProjectsList().find(x => String(x.project_id) === String(projectId));
      if (!p) return;
      const prevSnap = cloneDeep(p);
      const updated = cloneDeep(p);
      updated.flags_json = JSON.stringify({
        ...safeParseJson(prevSnap.flags_json, {}),
        exclude_from_sp_ledger: false
      });
      state.selectedId = `AUTO-${projectId}`;
      syncQuickDraftFromDom();

      if (store) {
        await store.upsert('Projects', cloneDeep(updated), 'project_id');
        store.pushUndo(`已恢復納列「${String(prevSnap.project_name || '').slice(0, 14)}」`, async () => {
          await store.upsert('Projects', cloneDeep(prevSnap), 'project_id');
        });
      }
    }
  };

  // --------------------------------------------------------------------------
  // 相容跨模組既有全域輔助函式（零功能流失）
  // --------------------------------------------------------------------------
  window.spOpenMicroProjectWizard = function spOpenMicroProjectWizard() {
    if (window.GA_PROJECTS_V2 && typeof window.GA_PROJECTS_V2.openGuidedNewProjectModal === 'function') {
      return window.GA_PROJECTS_V2.openGuidedNewProjectModal('15萬以下逕洽');
    }
    if (typeof openProjectWizard !== 'function') return;
    openProjectWizard();
    setTimeout(() => {
      const tierEl = document.getElementById('wiz-tier');
      const awardEl = document.getElementById('wiz-award');
      const maintChk = document.getElementById('flg-maint');
      if (tierEl) {
        tierEl.value = '小額(15萬以下)';
        if (typeof refreshWizardAwardOptions === 'function') refreshWizardAwardOptions('逕洽');
        if (typeof refreshWizardProjectId === 'function') refreshWizardProjectId();
        if (typeof onWizardTierChange === 'function') onWizardTierChange();
      }
      if (awardEl) awardEl.value = '逕洽';
      if (maintChk && !maintChk.checked) {
        maintChk.checked = true;
        if (typeof toggleMaintOptionsUI === 'function') toggleMaintOptionsUI();
      }
    }, 60);
  };

  window.spOpenProjectTrackModal = function spOpenProjectTrackModal(projectId) {
    if (!projectId) return;
    if (typeof switchTab === 'function') switchTab('statutory-proc');
    window.GA_STAT_V2.selectRecord(`AUTO-${projectId}`);
  };

  window.exportStatutoryProcCSV = function exportStatutoryProcCSV(mode = 'ALL') {
    const stats = calcStatutoryProcurementStats(state.fiscalYear);
    let rows = stats.records;
    if (mode === 'GREEN') rows = rows.filter(r => r.green_track && r.green_track !== 'NONE');
    if (mode === 'PRIO') rows = rows.filter(r => r.priority_track && r.priority_track !== 'NONE');

    const header = [
      '民國年度',
      '季度',
      '請購或核銷日期(民國)',
      '品項名稱',
      '§14同性質分類',
      '廠商名稱',
      '金額(NT$)',
      '計入§14小額',
      '綠色採購軌跡',
      '環保標章或專簽字號',
      '優先採購軌跡',
      '優採機構別',
      '傳票或動支單號',
      '備註',
      '資料來源'
    ];
    const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      header.join(','),
      ...rows.map(r => [
        r.fiscal_year,
        r.quarter,
        formatRoc(r.purchase_date),
        csvCell(r.item_name),
        csvCell(r.category),
        csvCell(r.vendor_name),
        r.amount,
        r.count_in_sec14 !== false ? '是' : '否',
        csvCell(GREEN_OPTIONS.find(o => o.value === r.green_track)?.short || '非指定'),
        csvCell(r.green_mark_no || ''),
        csvCell(PRIO_OPTIONS.find(o => o.value === r.priority_track)?.short || '非義務'),
        csvCell(r.priority_org_type || ''),
        csvCell(r.voucher_no || ''),
        csvCell(r.note || ''),
        r.source === 'PROJECT' ? '標案自動勾稽' : '小額台帳登錄'
      ].join(','))
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `總務小額與綠優採對帳表_${state.fiscalYear}年度_${mode}.csv`;
    a.click();
    notifyToast(`⬇️ 已匯出 ${rows.length} 筆對帳 CSV（純民國日期格式，可直接開啟核對申報網）`);
  };

  // --------------------------------------------------------------------------
  // 戰情室黃金指標磚與全站急迫度預警插槽
  // --------------------------------------------------------------------------
  function getSummaryTile() {
    const fyNow = String(new Date().getFullYear() - 1911);
    const st = calcStatutoryProcurementStats(fyNow);
    const redCount = (st.sec14DangerCount > 0 ? 1 : 0) + (!st.greenPass && st.greenDenom > 0 ? 1 : 0);
    const amberCount = (st.sec14WarnCount > 0 ? 1 : 0) + (!st.prioPass && st.prioDenom > 0 ? 1 : 0);
    const gTxt = st.greenDenom > 0 ? `綠採 ${st.greenPct}%` : '綠採待登錄';
    const pTxt = st.prioDenom > 0
      ? (st.prioPass ? `優採 ${st.prioPct}%✓` : `優採差 ${fmtNum(st.prioShortfallDirect)}元`)
      : '優採待登錄';
    const subText = `${gTxt}｜${pTxt}｜§14最高 ${Math.round(st.topCat.sum / 1000)}k`;

    return {
      id: 'statutory-proc',
      icon: 'receipt',
      title: '小額與綠優採',
      kpi: st.greenDenom > 0 ? `${st.greenPct}%` : `${st.microCount}`,
      count: st.microCount,
      unit: st.greenDenom > 0 ? '綠採達成' : '筆小額列管',
      tone: redCount > 0 ? 'red' : amberCount > 0 ? 'amber' : 'teal',
      redCount,
      amberCount,
      subText,
      hint: subText
    };
  }

  function getAlerts(_data, today) {
    const isoToday = today || todayIso();
    const gy = parseInt(isoToday.slice(0, 4), 10) || new Date().getFullYear();
    const fy = String(gy - 1911);
    const st = calcStatutoryProcurementStats(fy);
    const alerts = [];

    if (st.topCat.sum >= 120000) {
      alerts.push({
        level: st.topCat.sum >= 150000 ? 'red' : 'amber',
        badge: '小額§14預警',
        title: `小額同性質「${st.topCat.category}」已累計 ${fmtNt(st.topCat.sum)}`,
        dueDate: `${gy}-12-31`,
        actionHint: st.topCat.sum >= 150000
          ? '已達採購法 §14 之 15 萬上限，後續同性質採購請改走公開取得報價單或確認共契'
          : `逼近 15 萬上限，此類僅剩 ${fmtNt(st.topCat.remain)} 可採購，請留意勿分批拆單`,
        action: () => { if (typeof switchTab === 'function') switchTab('statutory-proc'); }
      });
    }

    if (st.greenDenom > 0 && !st.greenPass) {
      alerts.push({
        level: 'red',
        badge: '綠採未達標',
        title: `年度綠色採購達成率 ${st.greenPct}%（低於目標 ${st.greenTarget}%）`,
        dueDate: `${gy}-12-20`,
        actionHint: `尚需補購具環保標章指定品約 ${fmtNt(st.greenNeedAdd)} 或檢視是否漏登專簽免計`,
        action: () => { if (typeof switchTab === 'function') switchTab('statutory-proc'); }
      });
    }

    if (st.prioDenom > 0 && !st.prioPass) {
      alerts.push({
        level: 'amber',
        badge: '優採差額提醒',
        title: `年度身障優先採購比率 ${st.prioPct}%（尚差 ${fmtNt(st.prioShortfallDirect)} 達標 5%）`,
        dueDate: `${gy}-12-20`,
        actionHint: `建議後續餐盒、印刷或清潔用品優先向合格優採機構採購約 ${fmtNt(st.prioNeedNewPurchase)}`,
        action: () => { if (typeof switchTab === 'function') switchTab('statutory-proc'); }
      });
    }

    return alerts;
  }

  // --------------------------------------------------------------------------
  // 向 GA_V2.registry 註冊插槽模組
  // --------------------------------------------------------------------------
  const reg = getRegistry();
  if (reg && typeof reg.registerModule === 'function') {
    reg.registerModule({
      id: 'statutory-proc',
      title: '小額與綠優採',
      navGroup: 'procurement',
      icon: 'receipt',
      version: 'v2.0',
      getSummaryTile,
      getAlerts,
      renderView
    });
  }

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule(
      'src/modules/statutory-v2.js',
      'v2.0',
      '小額與綠優採三軌精算工作台（5秒快速記帳・§14即時防拆單・雲端智慧記憶）'
    );
  }
})();
