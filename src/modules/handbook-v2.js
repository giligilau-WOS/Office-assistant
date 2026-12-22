/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【P1-4】SOP 手冊工作台、年度節奏雷達與公文範本庫
 * File: src/modules/handbook-v2.js
 *
 * 遵循規範：UI_DESIGN_RULES.md §0–§7、AGENTS.md
 * 核心職責：
 * 1. 平行載入 `./data/sop-handbook.json`（10 篇／50 階段／21 JP）與
 *    `./data/ga-domain-rules.json`（12 月節奏／12 死線／6 範本／6 跨模組規則），
 *    在不覆蓋既有預載規則的前提下掛載 `window.GA_V2.domainRules`，並提供離線安全降級。
 * 2. 嚴格防呆：`sop-tools` (`docs[9]`) 之 `related_jp` 為 `null`，全面使用 `(doc.related_jp || [])`；
 *    優雅呈現 5 篇 0 階段參考規範（含 `sop-templates` 32 項表件與 21 項 JP 內控對照）。
 * 3. 三大分頁同屏工作台（100dvh Master-Detail、零外層捲動、無強制覆寫樣式、>=12.5px）：
 *    ① 📖 SOP 10篇 / 50階段檢核 ＋ 無覆蓋「📥 匯入至標案階段」寫入 Project_Tasks
 *    ② 📅 年度節奏雷達（會計／學年度雙曆切換、本月＋下月高亮、12 法定死線檢索、6 跨模組規則）
 *    ③ 📋 催辦與公文範本（分類與關鍵字篩選、密等與保存年限提醒、一鍵複製純文字）
 * 4. 透過 `GA_V2.registry.registerModule` 掛載 `projectToolbarActions`（📖 採購SOP與紅線）。
 * ============================================================================
 */
(function initHandbookV2() {
  window.GA_V2 = window.GA_V2 || {};

  const store = window.GA_V2.store || null;
  const domain = window.GA_V2.domain || null;
  const registry = window.GA_V2.registry || window.GA_CORE || null;

  // --------------------------------------------------------------------------
  // 0. 內建離線降級規則預設（僅當 fetch 失敗或尚未載入時使用，絕不覆蓋外部預載）
  // --------------------------------------------------------------------------
  const FALLBACK_DOMAIN_RULES = {
    version: '1.0.0-fallback',
    updated: '2026-12-14',
    scope: '台灣國民中小學總務處通用去識別業務規則（離線降級備援）',
    __isFallback: true,
    monthly_rhythm: [
      { month: 1, theme: '新年度契約啟用與寒假施工窗', capsule: '🏗️ 寒假修繕施工與新年度契約啟用期', modules: ['projects', 'venues', 'statutory'], focus: ['核對新年度例行維護契約生效日與保單影本', '寒假小型修繕工程開工並於場地平面圖標記施工鎖場', '追蹤上年度歲出保留款案件履約與核銷進度'] },
      { month: 2, theme: '開學前校園安全整備期', capsule: '🏫 開學前安檢、水質檢測與環境整備期', modules: ['statutory', 'assets'], focus: ['辦理飲水機水質檢驗、濾心更換與水塔清洗消毒', '完成教室冷氣、燈具、課桌椅與門窗安全巡檢', '彙報新學期各類校園安全檢核表與無菸校園檢核'] },
      { month: 3, theme: '年度補助計畫提報與財物採購啟動', capsule: '📋 補助計畫申請、安檢排程與碳盤查啟動', modules: ['projects', 'statutory'], focus: ['提報年度校舍修繕／教學設備補助計畫與概算', '確認年度建築物公安與消防安全設備檢修申報時程', '啟動年度政府機關溫室氣體碳盤查資料蒐集'] },
      { month: 4, theme: '汛期前校樹評估與碳盤查填報', capsule: '🌿 碳盤查彙報、校樹評估與 Q1 綠採檢視', modules: ['statutory', 'utilities'], focus: ['彙整前年度用電、公務車油料與冷媒數據，完成碳盤查填報', '汛期前評估校園高大喬木修剪與排水清淤需求', '檢視第一季水電同期比較與綠色採購達成率（目標 >= 95%）'] },
      { month: 5, theme: '汛期防颱整備與暑假工程上網公告', capsule: '🌧️ 汛期防颱巡檢與暑假工程招標黃金期', modules: ['projects', 'statutory'], focus: ['完成頂樓排水孔、水溝清淤、光電板固定與防災庫存檢視', '暑假大型工程完成招標文件審查（114-115 工程會 8 大紅線）並上網公告', '確認公告金額以上等標期至少 14 日、未達公告至少 5 日'] },
      { month: 6, theme: '暑假工程決標訂約與學期末盤點', capsule: '🔨 暑假工程決標開工準備與期末盤點期', modules: ['projects', 'assets', 'venues'], focus: ['暑假工程完成開標、評選／評審、決標簽核與 30 日內決標公告', '召開施工前協調會、收妥營造綜合保險單並設定暑假場地施工鎖場', '辦理學期末安全檢核表與非消耗品／財產報廢清點'] },
      { month: 7, theme: '暑假校舍修繕施工與颱風應變期', capsule: '🏗️ 暑假工程施工督導與颱風防救巡檢期', modules: ['projects', 'venues', 'statutory'], focus: ['督導暑期工程施工進度、品管與材料送審', '颱風警報前中後落實校園排水、工地圍籬與光電棚架安全巡檢', '檢視上半年太陽能光電租金對帳與公共意外險保單效期'] },
      { month: 8, theme: '暑期工程竣工驗收與新學年開學整備', capsule: '🏫 暑期工程竣工驗收與開學前總整備期', modules: ['projects', 'statutory', 'assets'], focus: ['暑期工程報竣工後 7 日內會同確認竣工，安排初驗與驗收', '開學前完成環境消毒、水塔清洗、飲水質檢與班級設施巡檢', '啟動新學年度校外教學、露營等學生活動勞務招標作業'] },
      { month: 9, theme: '新學期開學報修高峰與活動勞務評審', capsule: '🎒 開學報修處理與學生活動勞務評審期', modules: ['projects', 'assets', 'statutory'], focus: ['快速處理開學初教室冷氣、照明、水電與課桌椅修繕報修', '辦理校外教學／露營勞務案開標評審（委員名單與底價列密件）', '檢視第三季身心障礙優先採購（>= 5%）與綠色採購（>= 95%）達成率'] },
      { month: 10, theme: '補助案結算請款與年底法定比率衝刺', capsule: '📊 補助案結算核銷與優採／綠採達標衝刺期', modules: ['projects', 'statutory'], focus: ['驗收合格後 15 日內填發結算驗收證明書並辦理補助款請款結報', '核對身障優先採購差額，提前安排合規義務項目採購確保達標 5%', '盤點年度同性質小額採購累計金額，嚴防超逾 15 萬元拆單紅線'] },
      { month: 11, theme: '次年度例行維護與常年勞務預簽啟動', capsule: '🏦 次年度契約預簽啟動與關帳準備期', modules: ['projects', 'statutory', 'handbook'], focus: ['盤點全部 12 月底到期之例行維護、保全與勞務委外契約', '啟動次年度預簽與公開取得上網公告，確保跨年履約無空窗期', '清查不動產／場地契約是否已屆「屆期前 6 個月」換約申請期'] },
      { month: 12, theme: '會計年度關帳、年末批次續約與保留款', capsule: '🏦 會計關帳倒數、年末批次續約與考核期', modules: ['projects', 'statutory', 'assets', 'handbook'], focus: ['完成次年度全部例行維護與常年勞務案開標、議價決標與訂約', '完成當年度最後一期分期核銷，跨年工程辦理歲出保留申請', '辦理校內工友考核、太陽能年底對帳與年度檔案歸檔'] }
    ],
    statutory_deadlines: [
      { id: 'thr-small', category: '採購門檻', name: '小額採購上限（§14 防拆單）', value: '新臺幣 15 萬元以下', note: '同性質年累計達 12 萬（80%）預警、達 15 萬須改公開取得' },
      { id: 'thr-public', category: '採購門檻', name: '公告金額門檻', value: '新臺幣 150 萬元', note: '150 萬以上走公開招標；逾 15 萬未達 150 萬走公開取得' },
      { id: 'bid-minor', category: '等標期', name: '未達公告金額公開取得等標期', value: '至少 5 日', note: '採電子領標為 5 日；第 1 次未達 3 家可當場改限制性招標' },
      { id: 'bid-major', category: '等標期', name: '公告金額以上公開招標等標期', value: '至少 14 日', note: '未達查核金額之公開招標（招標期限標準 §2）' },
      { id: 'award-pub', category: '決標公告', name: '決標公告刊登期限', value: '決標日起 30 日內', note: '政府採購法施行細則 §84' },
      { id: 'acc-done', category: '驗收時限', name: '會同確認竣工期限', value: '竣工通知後 7 日內', note: '政府採購法施行細則 §92' },
      { id: 'acc-pre', category: '驗收時限', name: '初驗辦理期限', value: '收受全部資料後 30 日內', note: '有初驗者；初驗合格後 20 日內完成正式驗收（§92、§93）' },
      { id: 'acc-final', category: '驗收時限', name: '正式驗收辦理期限（無初驗）', value: '收受全部資料後 30 日內', note: '政府採購法施行細則 §94；須延期者應事前簽准' },
      { id: 'acc-cert', category: '驗收時限', name: '結算驗收證明書填發期限', value: '驗收合格後 15 日內', note: '政府採購法施行細則 §101' },
      { id: 'ratio-green', category: '法定比率', name: '機關綠色採購年度達成率', value: '目標 >= 95%', note: '僅指定品項計入分母，無標章未專簽者會拉低達成率' },
      { id: 'ratio-prio', category: '法定比率', name: '身心障礙優先採購年度達成率', value: '法定 >= 5%', note: '義務採購項目須達 5%，建議於 10 月前完成差額檢核' },
      { id: 'lease-renew', category: '常態業務', name: '不動產借用契約續借申請', value: '契約屆期前 6 個月內', note: '函報上級機關同意換約續借，確保期間無空窗' }
    ],
    quick_templates: [
      { id: 'tpl-solar-ins', category: '光電與保險', title: '太陽能光電公共意外責任險／產險續保單催辦訊息', security: '普通（LINE／Email 聯繫廠商）', body: '您好，貴公司承攬本校「【標的名稱】」太陽光電標租案，依契約規定須維持有效之公共意外責任險（及相關保險）。經查現行保單將於民國【YYY】年【MM】月【DD】日屆期，敬請貴公司於【MM】月【DD】日前完成續保並送交本校總務處備查，感謝配合！' },
      { id: 'tpl-award-memo', category: '採購公文', title: '未達公告金額勞務／財物決標簽（三段式骨架）', security: '普通｜檔號：採購類｜保存年限：15年｜會辦：會計室', body: '主旨：為辦理「【標案全銜】」（案號：【案號】）決標一案，陳請鑒核。\n\n說明：\n一、本案依採購法第49條辦理公開取得書面報價或企劃書。\n二、經評審及議價結果，由「【得標廠商名稱】」以新臺幣【決標金額】元整決標。\n\n擬辦：奉核後依施行細則第84條規定於30日內刊登決標公告並辦理訂約事宜。' },
      { id: 'tpl-committee-memo', category: '採購公文', title: '採購評審小組成立及底價核定授權簽（密件骨架）', security: '密（本件於公布時解密）｜保存年限：15年｜後會：底價授權代理人', body: '主旨：為辦理「【標案全銜】」（案號：【案號】）成立採購評審小組及底價核定授權一案，陳請鑒核。\n\n說明：\n一、本案預算金額新臺幣【預算金額】元整，檢陳評審小組建議名單（密件）請鈞長勾選。\n二、依施行細則第54條第3項於評定後議價前核定底價。\n\n擬辦：擬請核可名單並授權代理人依規定核定底價。' }
    ],
    cross_module_rules: [
      { id: 'rule-venue-lock', trigger: '工程標案狀態為「施工中」且已綁定空間代碼 (spatial_code)', target_module: 'venues-v2', action: '於場地平面圖自動標示「🚧 工程施工鎖場禁借」並阻擋同時段外借登記' },
      { id: 'rule-parent-child', trigger: '設計監造母案（linked_project_id）交付核定預算書圖完成', target_module: 'projects-v2', action: '自動喚醒工程發包子案「上網公告」階段並重新檢核補助期限死線' },
      { id: 'rule-small-split', trigger: '同性質小額採購年度累計達 120,000 元 (80%) 或 150,000 元', target_module: 'statutory-v2', action: '80% 亮橘燈預警、達 150,000 元紅燈攔截並提示改走公開取得書面報價' },
      { id: 'rule-award-mutex', trigger: '建案精靈同時勾選「評分及格最低標」與「不訂底價／固定金額」', target_module: 'projects-v2', action: '紅字阻擋並提示採購法 §52-1-1（必訂底價、審查不含價格）與 §56 互斥' },
      { id: 'rule-asset-maint', trigger: '飲水機或冷氣等受維護設備辦理新增或報廢', target_module: 'assets-v2', action: '提示同步檢核對應年度維護契約之設備台數與後續分期金額' },
      { id: 'rule-batch-renew', trigger: '同月份到期之例行續約事項 >= 3 件（常見於 11～12 月）', target_module: 'maint-schedule-helper', action: '浮現「⚡ 年末續約批次開案精靈」，一鍵沿用檢核清單建立次年度案件' }
    ]
  };

  const FALLBACK_HANDBOOK = {
    schema_version: 1,
    generated: '2026-12-14',
    jp_modules: [],
    docs: [],
    _isFallback: true
  };

  // --------------------------------------------------------------------------
  // 1. 狀態與全域輔助工具
  // --------------------------------------------------------------------------
  const hbState = {
    activeTab: 'sop',               // 'sop' | 'radar' | 'templates'
    docCategory: 'ALL',             // 'ALL' | 'PROC' | 'OPS' | 'REF'
    searchQuery: '',
    activeDocId: '',
    activeStageOrder: 1,
    targetProjectId: '',
    tplRefFilter: '',               // 用於 sop-templates (32 範本) 關鍵字篩選
    radarCalendarMode: 'FISCAL',    // 'FISCAL' (1..12) | 'ACADEMIC' (8..7)
    radarDualMonth: true,           // 雙月對照（選擇月／本月 ＋ 下月）
    selectedMonth: new Date().getMonth() + 1,
    deadlineSearch: '',
    deadlineCat: 'ALL',
    annualTaskGroup: 'ALL',
    tplCategory: 'ALL',
    tplSearch: '',
    activeTplId: '',
    tplDraftById: {},
    isComposing: false,
    loaded: false,
    loading: false,
    loadError: '',
    lastContainer: null
  };

  let _loadPromise = null;
  let _handbookData = (window.GA_V2.sopHandbook && Array.isArray(window.GA_V2.sopHandbook.docs))
    ? window.GA_V2.sopHandbook
    : null;

  function stripBom(txt) {
    return String(txt || '').replace(/^\uFEFF/, '');
  }

  function hasValidRules(obj) {
    return Boolean(obj && typeof obj === 'object' && Array.isArray(obj.monthly_rhythm) && obj.monthly_rhythm.length > 0);
  }

  function getDomainRules() {
    if (hasValidRules(window.GA_V2.domainRules)) {
      return window.GA_V2.domainRules;
    }
    return FALLBACK_DOMAIN_RULES;
  }

  function getHandbook() {
    if (_handbookData && Array.isArray(_handbookData.docs)) {
      return _handbookData;
    }
    if (window.GA_V2.sopHandbook && Array.isArray(window.GA_V2.sopHandbook.docs)) {
      _handbookData = window.GA_V2.sopHandbook;
      return _handbookData;
    }
    return FALLBACK_HANDBOOK;
  }

  async function fetchJsonClean(url) {
    if (typeof fetch !== 'function') {
      throw new Error('fetch unavailable');
    }
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res || (res.ok === false)) {
      throw new Error(`HTTP ${(res && res.status) || 'ERR'}`);
    }
    if (typeof res.text === 'function') {
      const txt = stripBom(await res.text());
      return JSON.parse(txt);
    }
    if (typeof res.json === 'function') {
      return await res.json();
    }
    throw new Error('unsupported response');
  }

  async function ensureLoaded() {
    if (_loadPromise) return _loadPromise;
    hbState.loading = true;

    const rulesPreloaded = hasValidRules(window.GA_V2.domainRules) && !window.GA_V2.domainRules.__isFallback;
    const hbPreloaded = Boolean(_handbookData && !_handbookData._isFallback);

    const rulesPromise = rulesPreloaded
      ? Promise.resolve(window.GA_V2.domainRules)
      : fetchJsonClean('./data/ga-domain-rules.json')
          .then(data => {
            if (hasValidRules(data) && (!hasValidRules(window.GA_V2.domainRules) || window.GA_V2.domainRules.__isFallback)) {
              window.GA_V2.domainRules = data;
            }
            return getDomainRules();
          })
          .catch(() => {
            if (!hasValidRules(window.GA_V2.domainRules)) {
              window.GA_V2.domainRules = FALLBACK_DOMAIN_RULES;
            }
            return getDomainRules();
          });

    const hbPromise = hbPreloaded
      ? Promise.resolve(_handbookData)
      : fetchJsonClean('./data/sop-handbook.json')
          .then(data => {
            if (data && Array.isArray(data.docs)) {
              _handbookData = data;
              if (!window.GA_V2.sopHandbook) window.GA_V2.sopHandbook = data;
              hbState.loadError = '';
            }
            return getHandbook();
          })
          .catch(err => {
            hbState.loadError = (err && err.message) ? String(err.message) : '無法讀取 ./data/sop-handbook.json';
            if (!_handbookData) _handbookData = FALLBACK_HANDBOOK;
            return getHandbook();
          });

    _loadPromise = Promise.allSettled([rulesPromise, hbPromise]).then(() => {
      hbState.loading = false;
      hbState.loaded = true;
      const docs = getHandbook().docs || [];
      if (!hbState.activeDocId && docs.length) {
        const firstProc = docs.find(d => Array.isArray(d.stages) && d.stages.length > 0) || docs[0];
        hbState.activeDocId = firstProc.id;
        hbState.activeStageOrder = (firstProc.stages && firstProc.stages[0] && firstProc.stages[0].order) || 0;
      }
      const tpls = getDomainRules().quick_templates || [];
      if (!hbState.activeTplId && tpls.length) {
        hbState.activeTplId = tpls[0].id;
      }
      // 若使用者正在瀏覽 SOP 手冊，資料抵達後即時更新畫面
      const activeTab = store && typeof store.getCurrentTab === 'function' ? store.getCurrentTab() : '';
      if ((activeTab === 'handbook' || (hbState.lastContainer && hbState.lastContainer.isConnected))
          && hbState.lastContainer && hbState.lastContainer.isConnected) {
        renderHandbookView(hbState.lastContainer);
      }
      return { domainRules: getDomainRules(), sopHandbook: getHandbook() };
    });

    return _loadPromise;
  }

  function h(s) {
    if (domain && typeof domain.escHtml === 'function') return domain.escHtml(s);
    if (typeof window.esc === 'function') return window.esc(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRoc(ymd) {
    if (!ymd) return '-';
    if (domain && typeof domain.formatRoc === 'function') return domain.formatRoc(ymd);
    const m = String(ymd).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(ymd);
    return `${Number(m[1]) - 1911}/${m[2]}/${m[3]}`;
  }

  function smartTitle(raw) {
    if (domain && typeof domain.smartTitle === 'function') return domain.smartTitle(raw);
    const s = String(raw || '').trim();
    return { yearBadge: '', cleanTitle: s, fullTitle: s };
  }

  function safeToast(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  function safeSwitchTab(tabId) {
    if (typeof switchTab === 'function') {
      switchTab(tabId);
    } else if (window.GA_CORE && typeof window.GA_CORE.switchTab === 'function') {
      window.GA_CORE.switchTab(tabId);
    }
  }

  function mapRuleModuleToTab(modKey) {
    const k = String(modKey || '').toLowerCase();
    if (k === 'projects' || k === 'projects-v2') return { tab: 'projects', label: '🏛️ 前往採購履約' };
    if (k === 'venues' || k === 'venues-v2' || k === 'venue-board') return { tab: 'venue-board', label: '🏟️ 前往場地看板' };
    if (k === 'statutory' || k === 'statutory-v2' || k === 'statutory-proc') return { tab: 'statutory-proc', label: '🧾 前往小額綠優採' };
    if (k === 'assets' || k === 'assets-v2' || k === 'asset-inv') return { tab: 'asset-inv', label: '📦 前往設備與耗材' };
    if (k === 'safety' || k === 'safety-wall') return { tab: 'safety-wall', label: '🛡️ 前往法定安檢牆' };
    if (k === 'utilities') return { tab: 'utilities', label: '⚡ 前往水電監控' };
    if (k === 'solar') return { tab: 'solar', label: '☀️ 前往太陽能租賃' };
    if (k === 'maint-schedule-helper' || k === 'routines') return { tab: 'routines', label: '🔁 前往例行續約' };
    if (k === 'handbook') return { tab: 'handbook', label: '📚 留在本手冊' };
    return { tab: 'dashboard', label: '📊 返回戰情總覽' };
  }

  function getActiveMonthInfo() {
    const now = new Date();
    const curMonth = now.getMonth() + 1;
    const nextMonth = (curMonth % 12) + 1;
    return { curMonth, nextMonth };
  }

  function getAllProjects() {
    if (store && typeof store.getTable === 'function') {
      return (store.getTable('Projects') || []).filter(p => p && p.is_deleted !== true && String(p.is_deleted).toLowerCase() !== 'true');
    }
    const raw = (typeof appData !== 'undefined' && appData?.tables?.Projects) || [];
    return raw.filter(p => p && p.is_deleted !== true && String(p.is_deleted).toLowerCase() !== 'true');
  }

  function getRawProjectTasks() {
    if (store && typeof store.getData === 'function') {
      const d = store.getData();
      if (d && d.tables && Array.isArray(d.tables.Project_Tasks)) {
        return d.tables.Project_Tasks;
      }
    }
    if (typeof appData !== 'undefined' && appData?.tables && Array.isArray(appData.tables.Project_Tasks)) {
      return appData.tables.Project_Tasks;
    }
    return store && typeof store.getTable === 'function' ? (store.getTable('Project_Tasks') || []) : [];
  }

  function getActiveProjectTasks(projectId) {
    const raw = getRawProjectTasks();
    const list = raw.filter(t => t && t.is_deleted !== true && String(t.is_deleted).toLowerCase() !== 'true' && String(t.project_id) === String(projectId));
    return list.sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
  }

  // --------------------------------------------------------------------------
  // 2. 無覆蓋「匯入至標案階段」核心引擎
  // --------------------------------------------------------------------------
  function normalizeStageName(name) {
    return String(name || '')
      .trim()
      .replace(/^第\s*\d+\s*[階段期][\s:：．.、\-]*/g, '')
      .replace(/[\s・,，.。()（）【】\[\]／/、\-—_]+/g, '')
      .toLowerCase();
  }

  function normalizeFullStageName(name) {
    return String(name || '').trim().replace(/\s+/g, '').toLowerCase();
  }

  function extractPeriodNumber(name) {
    const m = String(name || '').match(/第\s*(\d+)\s*期/);
    return m ? parseInt(m[1], 10) : null;
  }

  function analyzeImportDiff(projectId, stagesList) {
    const existing = projectId ? getActiveProjectTasks(projectId) : [];
    const existingFull = new Set(existing.map(t => normalizeFullStageName(t.stage_name)).filter(Boolean));
    const existingClean = new Set(existing.map(t => normalizeStageName(t.stage_name)).filter(Boolean));
    const existingPeriods = new Set(existing.map(t => extractPeriodNumber(t.stage_name)).filter(n => n !== null));

    const toInsert = [];
    const skipped = [];

    (stagesList || []).forEach(st => {
      if (!st || !st.name) return;
      const fNorm = normalizeFullStageName(st.name);
      const cNorm = normalizeStageName(st.name);
      const pNo = extractPeriodNumber(st.name);
      const dupByName = (fNorm && existingFull.has(fNorm)) || (cNorm && existingClean.has(cNorm));
      const dupByPeriod = pNo !== null && existingPeriods.has(pNo);

      if (dupByName || dupByPeriod) {
        skipped.push(st);
      } else {
        toInsert.push(st);
        if (fNorm) existingFull.add(fNorm);
        if (cNorm) existingClean.add(cNorm);
        if (pNo !== null) existingPeriods.add(pNo);
      }
    });

    return { existing, toInsert, skipped };
  }

  async function importSopStagesToProject(projectId, docOrStages, opts = {}) {
    if (!projectId) {
      safeToast('⚠️ 請先選擇要匯入的目標標案');
      return { ok: false, inserted: [], skipped: [] };
    }
    if (!store || typeof store.upsert !== 'function') {
      safeToast('⚠️ 資料儲存引擎尚未就緒');
      return { ok: false, inserted: [], skipped: [] };
    }

    const stages = Array.isArray(docOrStages)
      ? docOrStages
      : (docOrStages && Array.isArray(docOrStages.stages) ? docOrStages.stages : []);

    if (!stages.length) {
      safeToast('ℹ️ 本篇為規範索引檔，無須匯入標案階段');
      return { ok: false, inserted: [], skipped: [] };
    }

    const { existing, toInsert, skipped } = analyzeImportDiff(projectId, stages);
    if (!toInsert.length) {
      safeToast(`ℹ️ 標案已具備全部階段（保留既有 ${skipped.length} 個階段未覆蓋）`);
      return { ok: true, inserted: [], skipped };
    }

    // 從原始資料表（含軟刪除紀錄）計算 maxTaskSeq，避免撞號
    let maxTaskSeq = 0;
    const rawTasks = getRawProjectTasks();
    rawTasks.forEach(t => {
      const m = String((t && t.task_id) || '').match(/(\d+)$/);
      if (m) maxTaskSeq = Math.max(maxTaskSeq, parseInt(m[1], 10));
    });
    if (typeof store.getTable === 'function') {
      (store.getTable('Project_Tasks') || []).forEach(t => {
        const m = String((t && t.task_id) || '').match(/(\d+)$/);
        if (m) maxTaskSeq = Math.max(maxTaskSeq, parseInt(m[1], 10));
      });
    }

    const maxOrder = existing.reduce((mx, t) => Math.max(mx, Number(t.stage_order) || 0), 0);
    const createdIds = [];
    const createdRecords = [];

    for (let i = 0; i < toInsert.length; i++) {
      const stg = toInsert[i];
      maxTaskSeq += 1;
      const tid = `TSK-${String(maxTaskSeq).padStart(4, '0')}`;
      const chkItems = (Array.isArray(stg.checklist) ? stg.checklist : []).map((c, idx) => ({
        id: `hb_${tid}_${idx + 1}`,
        text: String((c && c.text) || ''),
        required: Boolean(c && c.required),
        done: false,
        doc_no: '',
        done_date: ''
      }));

      const noteParts = [
        stg.deadline ? `時限：${stg.deadline}` : '',
        stg.archive ? `歸檔：${stg.archive}` : '',
        Array.isArray(stg.jp) && stg.jp.length ? `內控JP：${stg.jp.join(', ')}` : ''
      ].filter(Boolean);

      const tRec = {
        task_id: tid,
        project_id: projectId,
        stage_order: maxOrder + i + 1,
        stage_name: stg.name,
        plan_start: '',
        plan_end: '',
        planned_end: '',
        actual_start: '',
        actual_end: '',
        actual_date: '',
        sla_deadline: '',
        blocker_note: '',
        note: noteParts.join('｜'),
        status: '未開始',
        checklist_json: JSON.stringify(chkItems),
        is_deleted: false
      };

      const isLast = i === toInsert.length - 1;
      await store.upsert('Project_Tasks', tRec, 'task_id', { silent: !isLast });
      createdIds.push(tid);
      createdRecords.push(tRec);
    }

    if (typeof store.pushUndo === 'function' && createdIds.length) {
      store.pushUndo(`已補入 ${createdIds.length} 個 SOP 階段至標案`, async () => {
        for (const tid of createdIds) {
          await store.softDelete('Project_Tasks', tid, 'task_id', tid);
        }
      });
    }

    if (!opts.silent) {
      safeToast(`✅ 已無覆蓋補入 ${createdIds.length} 個 SOP 階段（保留既有 ${skipped.length} 個階段）`);
    }

    if (hbState.lastContainer && hbState.lastContainer.isConnected) {
      updateSopDetailArea(hbState.lastContainer);
    }
    return { ok: true, inserted: createdRecords, skipped };
  }

  // --------------------------------------------------------------------------
  // 3. 模組專屬 CSS（@layer modules・無強制覆寫語法・字級 >= 12.5px）
  // --------------------------------------------------------------------------
  function injectHandbookStyles() {
    if (typeof document === 'undefined' || document.getElementById('ga-handbook-v2-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'ga-handbook-v2-styles';
    styleEl.textContent = `
@layer modules {
  #hb2-module-root {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 100%;
    max-height: calc(100dvh - var(--header-height, 52px) - 24px);
    min-height: 0;
    overflow: hidden;
    color: var(--text-primary, #1C1917);
  }

  @media (max-height: 599px), (max-width: 1023px) {
    #hb2-module-root {
      height: auto;
      max-height: none;
      overflow: visible;
    }
  }

  .hb2-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 8px 14px;
    background: var(--bg-surface, #FFFFFF);
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: var(--radius-md, 12px);
    box-shadow: var(--shadow-card);
    flex: 0 0 auto;
  }

  .hb2-title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .hb2-main-title {
    margin: 0;
    font-size: 18px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
  }

  .hb2-tab-strip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px;
    border-radius: 10px;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-subtle, #E7DFD3);
    flex-wrap: wrap;
  }

  .hb2-tab-btn {
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-secondary, #44403C);
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .hb2-tab-btn.is-active {
    background: var(--brand-primary, #7C4A21);
    color: #FFFFFF;
  }

  .hb2-split-grid {
    display: grid;
    grid-template-columns: minmax(320px, 0.94fr) minmax(420px, 1.46fr);
    gap: 12px;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  @media (max-width: 1023px) {
    .hb2-split-grid {
      grid-template-columns: 1fr;
      overflow: visible;
    }
  }

  .hb2-pane {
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

  .hb2-pane-hd {
    flex: 0 0 auto;
    padding: 10px 14px;
    background: var(--bg-subtle, #FAF6F0);
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .hb2-pane-hd-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .hb2-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .hb2-scroll > * {
    flex-shrink: 0;
  }

  .hb2-input,
  .hb2-select {
    font-size: 14px;
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
    min-width: 0;
  }

  .hb2-input {
    width: 100%;
    box-sizing: border-box;
  }

  .hb2-pill-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .hb2-filter-pill {
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-secondary, #44403C);
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .hb2-filter-pill.is-active {
    background: var(--brand-soft, #F5EDE3);
    border-color: var(--brand-primary, #7C4A21);
    color: var(--brand-primary, #7C4A21);
  }

  .hb2-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
    font-size: 13.5px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }

  .hb2-btn-primary {
    background: var(--brand-primary, #7C4A21);
    border-color: var(--brand-primary, #7C4A21);
    color: #FFFFFF;
  }

  .hb2-btn-accent {
    background: var(--brand-accent, #0D9488);
    border-color: var(--brand-accent, #0D9488);
    color: #FFFFFF;
  }

  .hb2-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 700;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-subtle, #E7DFD3);
    color: var(--text-secondary, #44403C);
    white-space: nowrap;
  }

  .hb2-badge.is-primary {
    background: var(--brand-soft, #F5EDE3);
    border-color: var(--brand-primary, #7C4A21);
    color: var(--brand-primary, #7C4A21);
  }

  .hb2-badge.is-ok {
    background: var(--status-ok-bg, #ECFDF5);
    border-color: var(--status-ok, #047857);
    color: var(--status-ok, #047857);
  }

  .hb2-badge.is-warn {
    background: var(--status-warn-bg, #FFFBEB);
    border-color: var(--status-warn, #B45309);
    color: var(--status-warn, #B45309);
  }

  .hb2-badge.is-danger {
    background: var(--status-danger-bg, #FEF2F2);
    border-color: var(--status-danger, #DC2626);
    color: var(--status-danger, #DC2626);
  }

  .hb2-doc-card {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-left: 4px solid var(--border-strong, #D6CBB9);
    border-radius: 10px;
    padding: 10px 12px;
    background: var(--bg-surface, #FFFFFF);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .hb2-doc-card.is-selected {
    border-color: var(--brand-primary, #7C4A21);
    border-left-color: var(--brand-primary, #7C4A21);
    background: var(--brand-soft, #F5EDE3);
  }

  .hb2-doc-title {
    font-size: 15.5px;
    font-weight: 800;
    line-height: 1.35;
    color: var(--text-primary, #1C1917);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .hb2-stage-tree {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 6px 0 2px 10px;
    border-left: 2px solid var(--brand-primary, #7C4A21);
    margin-left: 6px;
  }

  .hb2-stage-node,
  #hb2-root button.hb2-stage-node {
    text-align: left;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-surface, #FFFFFF);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    white-space: normal;
    overflow: hidden;
    gap: 3px;
    color: var(--text-primary, #1C1917);
  }

  .hb2-stage-node.is-selected,
  #hb2-root button.hb2-stage-node.is-selected {
    border-color: var(--brand-accent, #0D9488);
    background: var(--status-ok-bg, #ECFDF5);
  }

  .hb2-stage-node-title {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.4;
    width: 100%;
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
    text-align: left;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .hb2-section-box {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 10px;
    padding: 12px 14px;
    background: var(--bg-surface, #FFFFFF);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .hb2-section-box.is-subtle {
    background: var(--bg-subtle, #FAF6F0);
  }

  .hb2-section-box.is-warn {
    background: var(--status-warn-bg, #FFFBEB);
    border-color: var(--status-warn, #B45309);
  }

  .hb2-section-box.is-danger {
    background: var(--status-danger-bg, #FEF2F2);
    border-color: var(--status-danger, #DC2626);
  }

  .hb2-section-hd {
    font-size: 15.5px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
    margin: 0;
  }

  .hb2-check-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-subtle, #FAF6F0);
    font-size: 14.5px;
    line-height: 1.45;
  }

  .hb2-pitfall-list {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--text-primary, #1C1917);
  }

  .hb2-jp-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 8px;
  }

  .hb2-jp-card {
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-subtle, #FAF6F0);
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 13.5px;
  }

  .hb2-month-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .hb2-month-card,
  #hb2-root button.hb2-month-card {
    text-align: left;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 9px 10px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-surface, #FFFFFF);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    white-space: normal;
    overflow: hidden;
    gap: 4px;
    color: var(--text-primary, #1C1917);
  }

  .hb2-month-card > div {
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
    min-width: 0;
  }

  .hb2-month-card.is-current {
    border-color: var(--brand-accent, #0D9488);
    background: var(--status-ok-bg, #ECFDF5);
  }

  .hb2-month-card.is-next {
    border-color: var(--status-warn, #B45309);
    background: var(--status-warn-bg, #FFFBEB);
  }

  .hb2-month-card.is-selected {
    outline: 2px solid var(--brand-primary, #7C4A21);
  }

  .hb2-dual-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  @media (max-width: 1200px) {
    .hb2-dual-cards {
      grid-template-columns: 1fr;
    }
  }

  .hb2-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13.5px;
  }

  .hb2-table th,
  .hb2-table td {
    padding: 7px 9px;
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    text-align: left;
    vertical-align: top;
    line-height: 1.45;
  }

  .hb2-table th {
    background: var(--bg-subtle, #FAF6F0);
    font-weight: 800;
    color: var(--text-primary, #1C1917);
    white-space: nowrap;
  }

  .hb2-tpl-textarea {
    width: 100%;
    min-height: 250px;
    box-sizing: border-box;
    padding: 12px 14px;
    border-radius: 10px;
    border: 1.5px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
    font-family: inherit;
    font-size: 15px;
    line-height: 1.6;
    resize: vertical;
  }

  @media (max-height: 700px) {
    .hb2-topbar { padding: 6px 12px; }
    .hb2-pane-hd { padding: 8px 12px; }
    .hb2-scroll { padding: 10px 12px; gap: 8px; }
  }
}
    `;
    document.head.appendChild(styleEl);
  }

  // --------------------------------------------------------------------------
  // 4. 分頁一：📖 SOP 10 篇 / 50 階段檢核工作台
  // --------------------------------------------------------------------------
  function getDocCategoryBucket(doc) {
    const cat = String((doc && doc.category) || '');
    if (['工程', '勞務', '財物'].includes(cat)) return 'PROC';
    if (['常態', '公文'].includes(cat)) return 'OPS';
    return 'REF';
  }

  function buildJpMap(hb) {
    const map = {};
    (hb.jp_modules || []).forEach(j => {
      if (j && j.code) map[j.code] = j;
    });
    return map;
  }

  function docMatchesSearch(doc, q) {
    if (!q) return true;
    const relJp = Array.isArray(doc.related_jp) ? doc.related_jp : [];
    const hay = [
      doc.id,
      doc.title,
      doc.category,
      doc.amount_band,
      ...relJp,
      ...(Array.isArray(doc.templates) ? doc.templates : [])
    ].join(' ').toLowerCase();
    if (hay.includes(q)) return true;
    return (doc.stages || []).some(st => stageMatchesSearch(st, q));
  }

  function stageMatchesSearch(st, q) {
    if (!q) return true;
    const hay = [
      st.name,
      st.deadline,
      st.archive,
      ...(Array.isArray(st.jp) ? st.jp : []),
      ...(Array.isArray(st.templates) ? st.templates : []),
      ...(Array.isArray(st.pitfalls) ? st.pitfalls : []),
      ...(Array.isArray(st.checklist) ? st.checklist.map(c => c && c.text) : [])
    ].join(' ').toLowerCase();
    return hay.includes(q);
  }

  function getFilteredDocs() {
    const hb = getHandbook();
    const q = String(hbState.searchQuery || '').trim().toLowerCase();
    return (hb.docs || []).filter(doc => {
      if (hbState.docCategory !== 'ALL' && getDocCategoryBucket(doc) !== hbState.docCategory) return false;
      return docMatchesSearch(doc, q);
    });
  }

  function renderSopLeftListHtml() {
    const hb = getHandbook();
    const docs = getFilteredDocs();
    const q = String(hbState.searchQuery || '').trim().toLowerCase();

    if (hbState.loading && !(hb.docs || []).length) {
      return '<div style="padding:18px;font-size:14px;color:var(--text-muted)">⏳ 正在載入 SOP 手冊與階段資料...</div>';
    }
    if (!(hb.docs || []).length) {
      return `
        <div class="hb2-section-box is-warn">
          <div style="font-size:15px;font-weight:800">⚠️ 尚未載入 SOP 手冊內容</div>
          <div style="font-size:13.5px;color:var(--text-secondary)">${h(hbState.loadError || '請確認 ./data/sop-handbook.json 位於網站目錄，或於本機伺服器下開啟。')}</div>
          <div><button type="button" class="hb2-btn hb2-btn-primary" data-hb2-act="retry-load">🔄 重新載入</button></div>
        </div>
      `;
    }
    if (!docs.length) {
      return '<div style="padding:18px;font-size:14px;color:var(--text-muted)">找不到符合篩選條件的 SOP 章節或階段。</div>';
    }

    return docs.map(doc => {
      const stages = Array.isArray(doc.stages) ? doc.stages : [];
      const relJp = Array.isArray(doc.related_jp) ? doc.related_jp : [];
      const tpls = Array.isArray(doc.templates) ? doc.templates : [];
      const isSelectedDoc = doc.id === hbState.activeDocId;
      const shownStages = q ? stages.filter(s => stageMatchesSearch(s, q)) : stages;

      const metaLabel = stages.length > 0
        ? `${stages.length} 階段`
        : tpls.length > 0
        ? `${tpls.length} 表件範本`
        : relJp.length > 0
        ? `${relJp.length} 內控 JP`
        : '工具與索引';

      return `
        <div style="display:flex;flex-direction:column;gap:5px">
          <div class="hb2-doc-card ${isSelectedDoc ? 'is-selected' : ''}"
               role="button" tabindex="0"
               data-hb2-act="select-doc" data-doc-id="${h(doc.id)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                <span class="hb2-badge is-primary">${h(doc.category || 'SOP')}</span>
                <span class="hb2-badge">${h(metaLabel)}</span>
              </div>
              <span class="tabular-nums" style="font-size:12.5px;color:var(--text-muted)">${h(doc.amount_band || '全部')}</span>
            </div>
            <div class="hb2-doc-title" title="${h(doc.title)}">${h(doc.title)}</div>
          </div>

          ${isSelectedDoc && shownStages.length > 0 ? `
            <div class="hb2-stage-tree" aria-label="${h(doc.title)}階段列表">
              ${shownStages.map(st => {
                const isSelStage = Number(hbState.activeStageOrder) === Number(st.order);
                const chkCnt = Array.isArray(st.checklist) ? st.checklist.length : 0;
                const pitCnt = Array.isArray(st.pitfalls) ? st.pitfalls.length : 0;
                return `
                  <button type="button" class="hb2-stage-node ${isSelStage ? 'is-selected' : ''}"
                          data-hb2-act="select-stage" data-doc-id="${h(doc.id)}" data-stage-order="${st.order}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%">
                      <span class="tabular-nums" style="font-size:12.5px;font-weight:800;color:var(--brand-primary)">第 ${st.order} 階段</span>
                      <span style="display:inline-flex;gap:4px;flex-wrap:wrap">
                        ${st.statutory ? '<span class="hb2-badge is-danger">法定</span>' : ''}
                        <span class="hb2-badge tabular-nums">${chkCnt}檢核${pitCnt ? `/${pitCnt}雷區` : ''}</span>
                      </span>
                    </div>
                    <div class="hb2-stage-node-title" title="${h(st.name)}">${h(st.name)}</div>
                  </button>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function renderSopImportBarHtml(doc, activeStage) {
    const projs = getAllProjects();
    if (!hbState.targetProjectId || !projs.some(p => String(p.project_id) === String(hbState.targetProjectId))) {
      const selId = store && typeof store.getSelectedProjectId === 'function' ? store.getSelectedProjectId() : '';
      const preferred = projs.find(p => String(p.project_id) === String(selId))
        || projs.find(p => !['已結案', '廢標撤案'].includes(p.status))
        || projs[0];
      hbState.targetProjectId = preferred ? preferred.project_id : '';
    }

    const stages = Array.isArray(doc.stages) ? doc.stages : [];
    const diff = hbState.targetProjectId ? analyzeImportDiff(hbState.targetProjectId, stages) : { toInsert: stages, skipped: [] };

    return `
      <div class="hb2-section-box is-subtle" id="hb2-import-bar">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="font-size:14.5px;font-weight:800;color:var(--brand-primary)">
            📥 無覆蓋匯入標案檢核階段（僅補入缺漏階段，完整保留既有勾選與日期）
          </div>
          <span id="hb2-import-status" class="hb2-badge ${diff.toInsert.length ? 'is-ok' : 'is-primary'} tabular-nums">
            ${hbState.targetProjectId
              ? (diff.toInsert.length
                ? `可補入 ${diff.toInsert.length} 階段（已含 ${diff.skipped.length} 階段將保留）`
                : `目標標案已含全部 ${stages.length} 階段`)
              : '請先建立標案後再匯入'}
          </span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <select id="hb2-target-proj" class="hb2-select" style="flex:1 1 240px" aria-label="選擇匯入目標標案">
            ${projs.length ? projs.map(p => {
              const sm = smartTitle(p.project_name);
              const label = `${sm.yearBadge ? `[${sm.yearBadge}] ` : ''}${sm.cleanTitle}（${p.project_id}・${p.status || '籌備中'}）`;
              return `<option value="${h(p.project_id)}" ${String(p.project_id) === String(hbState.targetProjectId) ? 'selected' : ''}>${h(label)}</option>`;
            }).join('') : '<option value="">（尚無可匯入的標案）</option>'}
          </select>
          <button type="button" class="hb2-btn hb2-btn-primary" data-hb2-act="import-chapter" ${!hbState.targetProjectId ? 'disabled' : ''}>
            📥 匯入至標案階段
          </button>
          ${activeStage ? `
            <button type="button" class="hb2-btn" data-hb2-act="import-single" ${!hbState.targetProjectId ? 'disabled' : ''} title="僅補入目前右側檢視的單一階段">
              ＋ 僅補入本階段
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderReferenceDocDetailHtml(doc, jpMap) {
    const relJp = Array.isArray(doc.related_jp) ? doc.related_jp : [];
    const tpls = Array.isArray(doc.templates) ? doc.templates : [];
    const tplQ = String(hbState.tplRefFilter || '').trim().toLowerCase();
    const filteredTpls = tplQ ? tpls.filter(t => String(t).toLowerCase().includes(tplQ)) : tpls;

    return `
      <div class="hb2-section-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="hb2-badge is-primary">${h(doc.category || '規範')}</span>
            <span class="hb2-badge">${h(doc.amount_band || '全部')}</span>
            <span class="hb2-badge">0 階段參考規範</span>
          </div>
          <span class="tabular-nums" style="font-size:13px;color:var(--text-muted)">更新：${h(formatRoc(doc.updated))}</span>
        </div>
        <h3 style="margin:0;font-size:18px;font-weight:800">${h(doc.title)}</h3>
        <div style="font-size:14px;color:var(--text-secondary);line-height:1.55">
          本篇屬於跨標案通用規則／對照索引文件，未綁定單一階段流程；請依業務性質查閱下方內控對照（JP）與表件清單。
        </div>
      </div>

      <div class="hb2-section-box">
        <h4 class="hb2-section-hd">🧭 關聯採購內控作業模組（${relJp.length} 項）</h4>
        ${relJp.length ? `
          <div class="hb2-jp-grid">
            ${relJp.map(code => {
              const jm = jpMap[code];
              return `
                <div class="hb2-jp-card">
                  <div style="display:flex;align-items:center;gap:6px">
                    <span class="hb2-badge is-primary tabular-nums">${h(code)}</span>
                    <strong>${h((jm && jm.name) || '內控作業項目')}</strong>
                  </div>
                  ${jm && jm.when ? `<div style="color:var(--text-secondary);line-height:1.4">適用：${h(jm.when)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="hb2-section-box is-subtle" style="font-size:14px;color:var(--text-secondary)">
            本篇（${h(doc.id)}）為總務通用工具與數位輔助導覽指引，未綁定特定 JP 作業代號；可直接切換上方「📅 年度節奏雷達」或「📋 催辦與公文範本」立即套用工具。
            <div class="hb2-pill-row" style="margin-top:6px">
              <button type="button" class="hb2-btn" data-hb2-act="switch-subtab" data-tab="radar">📅 前往年度節奏雷達</button>
              <button type="button" class="hb2-btn" data-hb2-act="switch-subtab" data-tab="templates">📋 前往催辦與公文範本</button>
            </div>
          </div>
        `}
      </div>

      ${tpls.length ? `
        <div class="hb2-section-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <h4 class="hb2-section-hd">📎 對應表件與範本索引（共 ${tpls.length} 項）</h4>
            <input id="hb2-ref-tpl-filter" class="hb2-input" type="search" style="width:220px"
                   value="${h(hbState.tplRefFilter)}" placeholder="篩選表件名稱...">
          </div>
          <div id="hb2-ref-tpl-grid" class="hb2-jp-grid">
            ${filteredTpls.map((t, idx) => `
              <div class="hb2-jp-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <span class="hb2-badge tabular-nums">#${idx + 1}</span>
                </div>
                <div style="font-weight:700;font-size:14px;color:var(--text-primary)">${h(t)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderSopDetailHtml() {
    const hb = getHandbook();
    const jpMap = buildJpMap(hb);
    const docs = hb.docs || [];
    const doc = docs.find(d => d.id === hbState.activeDocId) || docs[0];

    if (!doc) {
      return `
        <div class="hb2-section-box is-subtle">
          <div style="font-size:15px;font-weight:800">📚 尚未載入 SOP 章節</div>
          <div style="font-size:14px;color:var(--text-secondary)">請先於專案根目錄提供 <code>./data/sop-handbook.json</code>，或切換上方「📅 年度節奏雷達」與「📋 催辦與公文範本」。</div>
        </div>
      `;
    }

    const stages = Array.isArray(doc.stages) ? doc.stages : [];
    if (!stages.length) {
      return renderReferenceDocDetailHtml(doc, jpMap);
    }

    const stage = stages.find(s => Number(s.order) === Number(hbState.activeStageOrder)) || stages[0];
    hbState.activeStageOrder = stage.order;

    const stageJp = Array.isArray(stage.jp) ? stage.jp : [];
    const docJp = Array.isArray(doc.related_jp) ? doc.related_jp : [];
    const checklist = Array.isArray(stage.checklist) ? stage.checklist : [];
    const pitfalls = Array.isArray(stage.pitfalls) ? stage.pitfalls : [];
    const stageTpls = Array.isArray(stage.templates) ? stage.templates : [];
    const docTpls = Array.isArray(doc.templates) ? doc.templates : [];
    const allTpls = [...new Set([...stageTpls, ...docTpls])];

    return `
      ${renderSopImportBarHtml(doc, stage)}

      <div class="hb2-section-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="hb2-badge is-primary">${h(doc.title)}</span>
            <span class="hb2-badge tabular-nums">第 ${stage.order} / ${stages.length} 階段</span>
            ${stage.statutory ? '<span class="hb2-badge is-danger">⚖️ 具法定時限／紅線</span>' : '<span class="hb2-badge">一般作業階段</span>'}
          </div>
          <span class="tabular-nums" style="font-size:13px;color:var(--text-muted)">更新：${h(formatRoc(doc.updated))}</span>
        </div>

        <h3 style="margin:0;font-size:18px;font-weight:800;line-height:1.35">${h(stage.name)}</h3>

        <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:13.5px;color:var(--text-secondary)">
          <span>⏱️ <strong>作業時限：</strong>${h(stage.deadline || '依標案核定期程辦理')}</span>
          ${stage.archive ? `<span>📁 <strong>歸檔位置：</strong><code>${h(stage.archive)}</code></span>` : ''}
        </div>

        ${stageJp.length || docJp.length ? `
          <div class="hb2-pill-row">
            ${(stageJp.length ? stageJp : docJp).map(code => {
              const jm = jpMap[code];
              return `<span class="hb2-badge is-primary" title="${h((jm && jm.when) || '')}">${h(code)}${jm && jm.name ? `・${h(jm.name)}` : ''}</span>`;
            }).join('')}
          </div>
        ` : ''}
      </div>

      <div class="hb2-section-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <h4 class="hb2-section-hd">✅ 階段檢核要項（共 ${checklist.length} 項，必檢 ${checklist.filter(c => c && c.required).length} 項）</h4>
        </div>
        ${checklist.length ? checklist.map((item, idx) => `
          <div class="hb2-check-row">
            <span class="hb2-badge ${item && item.required ? 'is-danger' : 'is-primary'}" style="flex-shrink:0">
              ${item && item.required ? '必檢' : '建議'} #${idx + 1}
            </span>
            <span style="flex:1;min-width:0">${h((item && item.text) || '')}</span>
          </div>
        `).join('') : '<div style="font-size:14px;color:var(--text-muted)">本階段無列示檢核項。</div>'}
      </div>

      ${pitfalls.length ? `
        <div class="hb2-section-box is-warn">
          <h4 class="hb2-section-hd" style="color:var(--status-warn)">⚠️ 實務易錯點與避雷提醒（${pitfalls.length} 條）</h4>
          <ul class="hb2-pitfall-list">
            ${pitfalls.map(p => `<li>${h(p)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      ${allTpls.length ? `
        <div class="hb2-section-box is-subtle">
          <h4 class="hb2-section-hd">📎 建議搭配表件與範本（${allTpls.length}）</h4>
          <div class="hb2-pill-row">
            ${allTpls.map(t => `<span class="hb2-badge">${h(t)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderSopTabHtml() {
    const hb = getHandbook();
    const docs = hb.docs || [];
    const totalStages = docs.reduce((n, d) => n + ((d.stages && d.stages.length) || 0), 0);

    return `
      <div class="hb2-split-grid">
        <aside class="hb2-pane" aria-label="SOP 章節與階段樹">
          <div class="hb2-pane-hd">
            <div class="hb2-pane-hd-row">
              <strong style="font-size:15.5px">📚 SOP 全書索引（${docs.length} 篇／${totalStages} 階段）</strong>
            </div>
            <input id="hb2-sop-search" class="hb2-input" type="search"
                   value="${h(hbState.searchQuery)}"
                   placeholder="🔍 搜尋章節、階段、檢核要項、JP 編號或易錯點...">
            <div class="hb2-pill-row" id="hb2-sop-cats">
              ${[
                ['ALL', `全部 (${docs.length})`],
                ['PROC', '招標採購'],
                ['OPS', '常態／公文'],
                ['REF', '總則／內控／範本']
              ].map(([k, lbl]) => `
                <button type="button" class="hb2-filter-pill ${hbState.docCategory === k ? 'is-active' : ''}"
                        data-hb2-act="set-doc-cat" data-cat="${k}">${h(lbl)}</button>
              `).join('')}
            </div>
          </div>
          <div class="hb2-scroll" id="hb2-sop-tree">
            ${renderSopLeftListHtml()}
          </div>
        </aside>

        <section class="hb2-pane" aria-label="SOP 階段檢核明細">
          <div class="hb2-scroll" id="hb2-sop-detail">
            ${renderSopDetailHtml()}
          </div>
        </section>
      </div>
    `;
  }

  function updateSopListArea(root) {
    const tree = root.querySelector('#hb2-sop-tree');
    if (tree) tree.innerHTML = renderSopLeftListHtml();
  }

  function updateSopDetailArea(root) {
    const detail = root.querySelector('#hb2-sop-detail');
    if (detail) detail.innerHTML = renderSopDetailHtml();
  }

  // --------------------------------------------------------------------------
  // 5. 分頁二：📅 年度節奏雷達（雙曆切換 × 本月／下月高亮 × 12 死線 × 6 規則）
  // --------------------------------------------------------------------------
  function renderMonthCardSummaryHtml(item, badgeLabel, toneClass) {
    if (!item) return '';
    const focus = Array.isArray(item.focus) ? item.focus : [];
    const mods = Array.isArray(item.modules) ? item.modules : [];
    return `
      <div class="hb2-section-box ${toneClass}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span class="hb2-badge ${toneClass === 'is-subtle' ? 'is-primary' : 'is-ok'}">${h(badgeLabel)}・${item.month} 月</span>
          <span style="font-size:13px;color:var(--text-secondary);font-weight:700">${h(item.capsule || '')}</span>
        </div>
        <h4 style="margin:0;font-size:16.5px;font-weight:800">${h(item.theme || '')}</h4>
        <ul class="hb2-pitfall-list">
          ${focus.map(f => `<li>${h(f)}</li>`).join('')}
        </ul>
        <div class="hb2-pill-row">
          ${mods.map(m => {
            const target = mapRuleModuleToTab(m);
            return `<button type="button" class="hb2-btn" data-hb2-act="jump-module" data-tab="${h(target.tab)}">${h(target.label)}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderDeadlinesTableHtml() {
    const rules = getDomainRules();
    const list = Array.isArray(rules.statutory_deadlines) ? rules.statutory_deadlines : [];
    const q = String(hbState.deadlineSearch || '').trim().toLowerCase();
    const cat = hbState.deadlineCat || 'ALL';
    const filtered = list.filter(d => {
      if (cat !== 'ALL' && d.category !== cat) return false;
      if (!q) return true;
      return `${d.category} ${d.name} ${d.value} ${d.note}`.toLowerCase().includes(q);
    });

    if (!filtered.length) {
      return '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">查無符合條件的法定門檻或死線。</td></tr>';
    }
    return filtered.map(d => `
      <tr>
        <td><span class="hb2-badge is-primary">${h(d.category)}</span></td>
        <td><strong>${h(d.name)}</strong></td>
        <td class="tabular-nums" style="font-weight:800;color:var(--brand-primary);white-space:nowrap">${h(d.value)}</td>
        <td>${h(d.note)}</td>
      </tr>
    `).join('');
  }

  function renderRadarTabHtml() {
    const rules = getDomainRules();
    const months = Array.isArray(rules.monthly_rhythm) ? rules.monthly_rhythm : [];
    const { curMonth, nextMonth } = getActiveMonthInfo();
    const orderedMonths = hbState.radarCalendarMode === 'ACADEMIC'
      ? [8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7].map(m => months.find(x => Number(x.month) === m)).filter(Boolean)
      : months.slice().sort((a, b) => Number(a.month) - Number(b.month));

    const selMonthObj = months.find(m => Number(m.month) === Number(hbState.selectedMonth)) || months[0];
    const followMonthNum = ((Number(hbState.selectedMonth) || curMonth) % 12) + 1;
    const followMonthObj = months.find(m => Number(m.month) === followMonthNum) || months[1];

    const deadlines = Array.isArray(rules.statutory_deadlines) ? rules.statutory_deadlines : [];
    const dlCats = ['ALL', ...new Set(deadlines.map(d => d.category).filter(Boolean))];
    const crossRules = Array.isArray(rules.cross_module_rules) ? rules.cross_module_rules : [];

    return `
      <div class="hb2-split-grid">
        <aside class="hb2-pane" aria-label="1至12月雙曆制節奏選擇">
          <div class="hb2-pane-hd">
            <div class="hb2-pane-hd-row">
              <strong style="font-size:15.5px">📅 1～12 月雙曆制節奏</strong>
              <span class="hb2-badge is-ok tabular-nums">本月 ${curMonth} 月 / 下月 ${nextMonth} 月</span>
            </div>
            <div class="hb2-pill-row">
              <button type="button" class="hb2-filter-pill ${hbState.radarCalendarMode === 'FISCAL' ? 'is-active' : ''}"
                      data-hb2-act="set-radar-cal" data-cal="FISCAL">🏛️ 會計年度 (1–12月)</button>
              <button type="button" class="hb2-filter-pill ${hbState.radarCalendarMode === 'ACADEMIC' ? 'is-active' : ''}"
                      data-hb2-act="set-radar-cal" data-cal="ACADEMIC">🎓 學年度 (8–7月)</button>
              <button type="button" class="hb2-filter-pill ${hbState.radarDualMonth ? 'is-active' : ''}"
                      data-hb2-act="toggle-dual-month">${hbState.radarDualMonth ? '◫ 雙月對照中' : '▢ 單月檢視'}</button>
            </div>
          </div>
          <div class="hb2-scroll">
            <div class="hb2-month-grid">
              ${orderedMonths.map(m => {
                const isCur = Number(m.month) === curMonth;
                const isNext = Number(m.month) === nextMonth;
                const isSel = Number(m.month) === Number(hbState.selectedMonth);
                const semTag = (Number(m.month) >= 8 || Number(m.month) === 1) ? '上學期' : (Number(m.month) === 7 ? '暑假' : '下學期');
                return `
                  <button type="button"
                          class="hb2-month-card ${isCur ? 'is-current' : isNext ? 'is-next' : ''} ${isSel ? 'is-selected' : ''}"
                          data-hb2-act="select-month" data-month="${m.month}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                      <strong class="tabular-nums" style="font-size:15px">${m.month} 月</strong>
                      <span>
                        ${isCur ? '<span class="hb2-badge is-ok">本月</span>' : isNext ? '<span class="hb2-badge is-warn">下月</span>' : `<span class="hb2-badge">${semTag}</span>`}
                      </span>
                    </div>
                    <div style="font-size:13.5px;font-weight:700;line-height:1.35">${h(m.theme)}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </aside>

        <section class="hb2-pane" aria-label="月份焦點與法定死線規則">
          <div class="hb2-scroll">
            <div class="${hbState.radarDualMonth ? 'hb2-dual-cards' : ''}">
              ${renderMonthCardSummaryHtml(
                selMonthObj,
                Number(selMonthObj && selMonthObj.month) === curMonth ? '🌟 本月焦點' : '📌 選定月份',
                'is-subtle'
              )}
              ${hbState.radarDualMonth ? renderMonthCardSummaryHtml(
                followMonthObj,
                Number(followMonthObj && followMonthObj.month) === nextMonth ? '⏭️ 下月提前部署' : '⏭️ 次月銜接',
                ''
              ) : ''}
            </div>

            <div class="hb2-section-box">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <h4 class="hb2-section-hd">⚖️ 法定採購門檻與驗收時限速查（${deadlines.length} 項）</h4>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                  <select id="hb2-radar-cat" class="hb2-select" aria-label="篩選法規分類">
                    ${dlCats.map(c => `<option value="${h(c)}" ${hbState.deadlineCat === c ? 'selected' : ''}>${c === 'ALL' ? '全部分類' : h(c)}</option>`).join('')}
                  </select>
                  <input id="hb2-radar-search" class="hb2-input" type="search" style="width:190px"
                         value="${h(hbState.deadlineSearch)}" placeholder="搜尋法規或天數...">
                </div>
              </div>
              <table class="hb2-table">
                <thead>
                  <tr><th>類別</th><th>項目</th><th>法定基準</th><th>實務備註</th></tr>
                </thead>
                <tbody id="hb2-deadlines-body">
                  ${renderDeadlinesTableHtml()}
                </tbody>
              </table>
            </div>

            <div class="hb2-section-box">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <h4 class="hb2-section-hd" style="margin:0">🔁 歷年固定招標與常態續約清單（${Array.isArray(rules.annual_recurring_tasks) ? rules.annual_recurring_tasks.length : 0} 項）</h4>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                  <button type="button" class="hb2-filter-pill ${hbState.annualTaskGroup === 'ALL' ? 'is-active' : ''}"
                          data-hb2-act="set-annual-group" data-group="ALL">全部</button>
                  <button type="button" class="hb2-filter-pill ${hbState.annualTaskGroup === 'PROC' ? 'is-active' : ''}"
                          data-hb2-act="set-annual-group" data-group="PROC">常年勞務招標</button>
                  <button type="button" class="hb2-filter-pill ${hbState.annualTaskGroup === 'MAINT' ? 'is-active' : ''}"
                          data-hb2-act="set-annual-group" data-group="MAINT">例行維護續約</button>
                  <button type="button" class="hb2-btn is-primary" style="padding:4px 10px;font-size:12.5px"
                          data-hb2-act="import-all-annual-tasks">⚡ 批次匯入缺漏至例行事務</button>
                </div>
              </div>
              <table class="hb2-table">
                <thead>
                  <tr><th>類別</th><th>每年任務名稱</th><th>建議期程／基準日</th><th>採購與內控檢核重點</th><th>狀態</th></tr>
                </thead>
                <tbody>
                  ${(() => {
                    const allTasks = Array.isArray(rules.annual_recurring_tasks) ? rules.annual_recurring_tasks : [];
                    const shownTasks = allTasks.filter(t => hbState.annualTaskGroup === 'ALL' || t.group === hbState.annualTaskGroup);
                    const dataObj = (store && typeof store.getData === 'function' ? store.getData() : null) || (typeof appData !== 'undefined' ? appData : null);
                    const existingRoutines = (dataObj && dataObj.tables && Array.isArray(dataObj.tables.Annual_Routines))
                      ? dataObj.tables.Annual_Routines.filter(r => !r.is_deleted)
                      : [];
                    const existingTitles = new Set(existingRoutines.map(r => String(r.title || '').trim()));
                    if (!shownTasks.length) {
                      return '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:14px">尚無符合篩選條件的每年任務（請確認 ga-domain-rules.json 已載入）。</td></tr>';
                    }
                    return shownTasks.map(t => {
                      const isExist = existingTitles.has(String(t.title || '').trim());
                      const isThisMonth = Number(t.start_month) === Number(hbState.selectedMonth);
                      return `
                        <tr${isThisMonth ? ' style="background:rgba(217,119,6,0.08)"' : ''}>
                          <td><span class="hb2-badge ${t.group === 'PROC' ? 'is-primary' : 'is-warn'}">${h(t.category)}</span></td>
                          <td>
                            <div style="font-weight:700;color:var(--text-primary)">${h(t.title)}${isThisMonth ? ' <span class="hb2-badge is-ok">本月啟動</span>' : ''}</div>
                            <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${h(t.recurrence_type)}・基準 ${h(t.due_rule)}（提前 ${Number(t.lead_days) || 30} 日提醒）</div>
                          </td>
                          <td style="font-size:12.5px;line-height:1.45">${h(t.schedule)}</td>
                          <td style="font-size:12.5px;line-height:1.45">
                            <div style="color:var(--text-primary);font-weight:600">${h(t.procurement)}</div>
                            <div style="color:var(--text-secondary)">${h(t.note)}</div>
                          </td>
                          <td style="white-space:nowrap">
                            ${isExist
                              ? '<span class="hb2-badge is-ok">✓ 已納入</span>'
                              : `<button type="button" class="hb2-btn" style="padding:3px 9px;font-size:12.5px" data-hb2-act="import-annual-task" data-task-id="${h(t.id)}">＋ 匯入</button>`}
                          </td>
                        </tr>
                      `;
                    }).join('');
                  })()}
                </tbody>
              </table>
            </div>

            <div class="hb2-section-box">
              <h4 class="hb2-section-hd">🔗 全站跨模組防呆連動規則（${crossRules.length} 條）</h4>
              <div class="hb2-jp-grid">
                ${crossRules.map(r => {
                  const target = mapRuleModuleToTab(r.target_module);
                  return `
                    <div class="hb2-jp-card">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                        <span class="hb2-badge is-primary">${h(r.id)}</span>
                        <button type="button" class="hb2-btn" style="padding:3px 8px;font-size:12.5px"
                                data-hb2-act="jump-module" data-tab="${h(target.tab)}">${h(target.label)}</button>
                      </div>
                      <div style="font-weight:800;color:var(--text-primary);margin-top:3px">觸發：${h(r.trigger)}</div>
                      <div style="color:var(--text-secondary);line-height:1.45">處置：${h(r.action)}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 6. 分頁三：📋 催辦與公文範本（分類搜尋 × 密等保留提醒 × 一鍵複製）
  // --------------------------------------------------------------------------
  function getFilteredTemplates() {
    const rules = getDomainRules();
    const list = Array.isArray(rules.quick_templates) ? rules.quick_templates : [];
    const q = String(hbState.tplSearch || '').trim().toLowerCase();
    return list.filter(t => {
      if (hbState.tplCategory !== 'ALL' && t.category !== hbState.tplCategory) return false;
      if (!q) return true;
      return `${t.category} ${t.title} ${t.security} ${t.body}`.toLowerCase().includes(q);
    });
  }

  function renderTemplatesListHtml() {
    const shown = getFilteredTemplates();
    if (!shown.length) {
      return '<div style="padding:16px;font-size:14px;color:var(--text-muted)">找不到符合條件的公文或催辦範本。</div>';
    }
    return shown.map(tpl => {
      const isSel = tpl.id === hbState.activeTplId;
      const isSecret = /密/.test(String(tpl.security || ''));
      return `
        <div class="hb2-doc-card ${isSel ? 'is-selected' : ''}" role="button" tabindex="0"
             data-hb2-act="select-tpl" data-tpl-id="${h(tpl.id)}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
            <span class="hb2-badge is-primary">${h(tpl.category)}</span>
            ${isSecret ? '<span class="hb2-badge is-danger">🔒 含密件提醒</span>' : '<span class="hb2-badge">純文字骨架</span>'}
          </div>
          <div class="hb2-doc-title" title="${h(tpl.title)}">${h(tpl.title)}</div>
          <div style="font-size:12.5px;color:var(--text-muted)">${h(tpl.security)}</div>
        </div>
      `;
    }).join('');
  }

  function renderTemplateDetailHtml() {
    const rules = getDomainRules();
    const allTpls = Array.isArray(rules.quick_templates) ? rules.quick_templates : [];
    const shown = getFilteredTemplates();
    const tpl = allTpls.find(t => t.id === hbState.activeTplId) || shown[0] || allTpls[0];
    if (!tpl) {
      return '<div style="padding:18px;font-size:14px;color:var(--text-muted)">尚無可用公文範本。</div>';
    }
    hbState.activeTplId = tpl.id;
    const draft = hbState.tplDraftById[tpl.id] !== undefined ? hbState.tplDraftById[tpl.id] : (tpl.body || '');
    const isSecret = /密|解密|底價|委員/.test(`${tpl.security} ${tpl.title}`);

    return `
      <div class="hb2-section-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span class="hb2-badge is-primary">${h(tpl.category)}</span>
          <div class="hb2-pill-row">
            <button type="button" class="hb2-btn" data-hb2-act="reset-tpl" data-tpl-id="${h(tpl.id)}">↺ 還原原始骨架</button>
            <button type="button" class="hb2-btn hb2-btn-primary" data-hb2-act="copy-tpl">📋 一鍵複製純文字</button>
          </div>
        </div>
        <h3 style="margin:0;font-size:18px;font-weight:800">${h(tpl.title)}</h3>
      </div>

      <div class="hb2-section-box ${isSecret ? 'is-danger' : 'is-warn'}">
        <div style="font-size:14.5px;font-weight:800;color:${isSecret ? 'var(--status-danger)' : 'var(--status-warn)'}">
          ${isSecret ? '🔒 密等與檔案保存年限強制提醒' : '📁 公文屬性與保存年限提醒'}
        </div>
        <div style="font-size:14px;font-weight:700">${h(tpl.security || '普通')}</div>
        <div style="font-size:13px;color:var(--text-secondary)">
          純本機端編輯與複製（請依實際標的替換【】佔位符，絕不外傳至未授權外部伺服器）。
        </div>
      </div>

      <div class="hb2-section-box" style="flex:1 1 auto">
        <label for="hb2-tpl-editor" style="font-size:14px;font-weight:800;color:var(--brand-primary)">
          ✏️ 公文／催辦純文字預覽與微調區
        </label>
        <textarea id="hb2-tpl-editor" class="hb2-tpl-textarea">${h(draft)}</textarea>
      </div>
    `;
  }

  function renderTemplatesTabHtml() {
    const rules = getDomainRules();
    const list = Array.isArray(rules.quick_templates) ? rules.quick_templates : [];
    const cats = ['ALL', ...new Set(list.map(t => t.category).filter(Boolean))];

    return `
      <div class="hb2-split-grid">
        <aside class="hb2-pane" aria-label="公文與催辦範本清單">
          <div class="hb2-pane-hd">
            <div class="hb2-pane-hd-row">
              <strong style="font-size:15.5px">📋 去識別催辦與公文範本（${list.length}）</strong>
            </div>
            <input id="hb2-tpl-search" class="hb2-input" type="search"
                   value="${h(hbState.tplSearch)}" placeholder="🔍 搜尋範本標題、法條、關鍵字...">
            <div class="hb2-pill-row" id="hb2-tpl-cats">
              ${cats.map(c => `
                <button type="button" class="hb2-filter-pill ${hbState.tplCategory === c ? 'is-active' : ''}"
                        data-hb2-act="set-tpl-cat" data-cat="${h(c)}">${c === 'ALL' ? `全部 (${list.length})` : h(c)}</button>
              `).join('')}
            </div>
          </div>
          <div class="hb2-scroll" id="hb2-tpl-list">
            ${renderTemplatesListHtml()}
          </div>
        </aside>

        <section class="hb2-pane" aria-label="公文範本預覽與複製">
          <div class="hb2-scroll" id="hb2-tpl-detail">
            ${renderTemplateDetailHtml()}
          </div>
        </section>
      </div>
    `;
  }

  async function copyTemplatePlainText(root) {
    const ed = root && root.querySelector('#hb2-tpl-editor');
    const allTpls = getDomainRules().quick_templates || [];
    const cur = allTpls.find(t => t.id === hbState.activeTplId) || allTpls[0];
    const txt = ed ? ed.value : (cur ? cur.body : '');
    if (!txt) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(txt);
        safeToast('📋 已一鍵複製純文字範本至剪貼簿！');
        return true;
      }
    } catch (_err) { /* fallback below */ }
    try {
      if (ed && typeof ed.select === 'function') {
        ed.focus();
        ed.select();
        if (typeof document.execCommand === 'function') {
          document.execCommand('copy');
          safeToast('📋 已選取並複製純文字範本！');
          return true;
        }
      }
    } catch (_err2) { /* noop */ }
    safeToast('⚠️ 請手動全選編輯區文字複製');
    return false;
  }

  // --------------------------------------------------------------------------
  // 7. 主渲染函式與容器委派事件綁定
  // --------------------------------------------------------------------------
  function bindContainerEvents(container) {
    if (!container || container.dataset.hb2Bound === '1') return;
    container.dataset.hb2Bound = '1';

    container.addEventListener('compositionstart', e => {
      if (e.target && e.target.matches('.hb2-input')) hbState.isComposing = true;
    });

    container.addEventListener('compositionend', e => {
      hbState.isComposing = false;
      if (!e.target) return;
      if (e.target.id === 'hb2-sop-search') {
        hbState.searchQuery = e.target.value;
        updateSopListArea(container);
      } else if (e.target.id === 'hb2-radar-search') {
        hbState.deadlineSearch = e.target.value;
        const tb = container.querySelector('#hb2-deadlines-body');
        if (tb) tb.innerHTML = renderDeadlinesTableHtml();
      } else if (e.target.id === 'hb2-tpl-search') {
        hbState.tplSearch = e.target.value;
        const lst = container.querySelector('#hb2-tpl-list');
        if (lst) lst.innerHTML = renderTemplatesListHtml();
      } else if (e.target.id === 'hb2-ref-tpl-filter') {
        hbState.tplRefFilter = e.target.value;
        updateSopDetailArea(container);
      }
    });

    container.addEventListener('input', e => {
      const t = e.target;
      if (!t) return;
      if (t.id === 'hb2-tpl-editor') {
        if (hbState.activeTplId) hbState.tplDraftById[hbState.activeTplId] = t.value;
        return;
      }
      if (hbState.isComposing) return;
      if (t.id === 'hb2-sop-search') {
        hbState.searchQuery = t.value;
        updateSopListArea(container);
      } else if (t.id === 'hb2-radar-search') {
        hbState.deadlineSearch = t.value;
        const tb = container.querySelector('#hb2-deadlines-body');
        if (tb) tb.innerHTML = renderDeadlinesTableHtml();
      } else if (t.id === 'hb2-tpl-search') {
        hbState.tplSearch = t.value;
        const lst = container.querySelector('#hb2-tpl-list');
        if (lst) lst.innerHTML = renderTemplatesListHtml();
      } else if (t.id === 'hb2-ref-tpl-filter') {
        hbState.tplRefFilter = t.value;
        const grid = container.querySelector('#hb2-ref-tpl-grid');
        if (grid) {
          const doc = (getHandbook().docs || []).find(d => d.id === hbState.activeDocId);
          const tpls = Array.isArray(doc?.templates) ? doc.templates : [];
          const q = String(hbState.tplRefFilter || '').trim().toLowerCase();
          const shown = q ? tpls.filter(x => String(x).toLowerCase().includes(q)) : tpls;
          grid.innerHTML = shown.map((item, idx) => `
            <div class="hb2-jp-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><span class="hb2-badge tabular-nums">#${idx + 1}</span></div>
              <div style="font-weight:700;font-size:14px;color:var(--text-primary)">${h(item)}</div>
            </div>
          `).join('');
        }
      }
    });

    container.addEventListener('change', e => {
      const t = e.target;
      if (!t) return;
      if (t.id === 'hb2-target-proj') {
        hbState.targetProjectId = t.value;
        updateSopDetailArea(container);
      } else if (t.id === 'hb2-radar-cat') {
        hbState.deadlineCat = t.value;
        const tb = container.querySelector('#hb2-deadlines-body');
        if (tb) tb.innerHTML = renderDeadlinesTableHtml();
      }
    });

    container.addEventListener('click', e => {
      const gwBtn = e.target && e.target.closest ? e.target.closest('[data-gw-act]') : null;
      if (gwBtn && window.GA_V2.gongwenParser && typeof window.GA_V2.gongwenParser.handleAction === 'function') {
        if (window.GA_V2.gongwenParser.handleAction(gwBtn, container)) return;
      }
      const btn = e.target && e.target.closest ? e.target.closest('[data-hb2-act]') : null;
      if (!btn) return;
      const act = btn.dataset.hb2Act;

      if (act === 'switch-subtab') {
        hbState.activeTab = btn.dataset.tab || 'sop';
        renderHandbookView(container);
      } else if (act === 'retry-load') {
        _loadPromise = null;
        ensureLoaded().then(() => renderHandbookView(container));
      } else if (act === 'set-doc-cat') {
        hbState.docCategory = btn.dataset.cat || 'ALL';
        const filtered = getFilteredDocs();
        if (filtered.length && !filtered.some(d => d.id === hbState.activeDocId)) {
          hbState.activeDocId = filtered[0].id;
          hbState.activeStageOrder = (filtered[0].stages && filtered[0].stages[0] && filtered[0].stages[0].order) || 0;
        }
        renderHandbookView(container);
      } else if (act === 'select-doc') {
        const docId = btn.dataset.docId;
        const doc = (getHandbook().docs || []).find(d => d.id === docId);
        if (doc) {
          hbState.activeDocId = doc.id;
          hbState.activeStageOrder = (doc.stages && doc.stages[0] && doc.stages[0].order) || 0;
          hbState.tplRefFilter = '';
          updateSopListArea(container);
          updateSopDetailArea(container);
        }
      } else if (act === 'select-stage') {
        hbState.activeDocId = btn.dataset.docId || hbState.activeDocId;
        hbState.activeStageOrder = Number(btn.dataset.stageOrder) || 1;
        updateSopListArea(container);
        updateSopDetailArea(container);
      } else if (act === 'import-chapter') {
        const doc = (getHandbook().docs || []).find(d => d.id === hbState.activeDocId);
        if (doc) importSopStagesToProject(hbState.targetProjectId, doc);
      } else if (act === 'import-single') {
        const doc = (getHandbook().docs || []).find(d => d.id === hbState.activeDocId);
        const stg = (doc && Array.isArray(doc.stages))
          ? doc.stages.find(s => Number(s.order) === Number(hbState.activeStageOrder))
          : null;
        if (stg) importSopStagesToProject(hbState.targetProjectId, [stg]);
      } else if (act === 'set-radar-cal') {
        hbState.radarCalendarMode = btn.dataset.cal === 'ACADEMIC' ? 'ACADEMIC' : 'FISCAL';
        renderHandbookView(container);
      } else if (act === 'toggle-dual-month') {
        hbState.radarDualMonth = !hbState.radarDualMonth;
        renderHandbookView(container);
      } else if (act === 'select-month') {
        hbState.selectedMonth = Number(btn.dataset.month) || 1;
        renderHandbookView(container);
      } else if (act === 'set-annual-group') {
        hbState.annualTaskGroup = ['ALL', 'PROC', 'MAINT'].includes(btn.dataset.group) ? btn.dataset.group : 'ALL';
        renderHandbookView(container);
      } else if (act === 'import-annual-task' || act === 'import-all-annual-tasks') {
        const allTasks = Array.isArray(getDomainRules().annual_recurring_tasks) ? getDomainRules().annual_recurring_tasks : [];
        const targets = act === 'import-annual-task'
          ? allTasks.filter(t => t.id === btn.dataset.taskId)
          : allTasks.filter(t => hbState.annualTaskGroup === 'ALL' || t.group === hbState.annualTaskGroup);
        const dataObj = (store && typeof store.getData === 'function' ? store.getData() : null) || (typeof appData !== 'undefined' ? appData : null);
        if (!dataObj || !dataObj.tables) {
          if (typeof toast === 'function') toast('⚠️ 尚未初始化資料表，請稍後再試');
          return;
        }
        if (!Array.isArray(dataObj.tables.Annual_Routines)) dataObj.tables.Annual_Routines = [];
        const existingTitles = new Set(
          dataObj.tables.Annual_Routines.filter(r => !r.is_deleted).map(r => String(r.title || '').trim())
        );
        let added = 0;
        const addedRecs = [];
        targets.forEach(t => {
          const title = String(t.title || '').trim();
          if (!title || existingTitles.has(title)) return;
          const rid = typeof nextId === 'function'
            ? nextId('Annual_Routines', 'routine_id', 'RTN', 3)
            : `RTN-${String(Date.now()).slice(-4)}${added}`;
          const rec = {
            routine_id: rid,
            title,
            category: t.group === 'PROC' ? '例行招標預告' : '例行維護續約',
            recurrence_type: t.recurrence_type || '每年',
            due_rule: t.due_rule || '12-15',
            lead_days: Number(t.lead_days) || 30,
            portal_url: t.group === 'PROC' ? 'https://web.pcc.gov.tw/' : '',
            linked_template_id: '',
            last_done_cycle: '',
            last_done_date: '',
            note: `${t.schedule}｜${t.procurement}｜${t.note}`,
            is_active: true,
            updated_at: typeof nowStr === 'function' ? nowStr() : new Date().toISOString().slice(0, 19).replace('T', ' '),
            is_deleted: false
          };
          if (typeof upsertLocal === 'function') {
            upsertLocal('Annual_Routines', rec, 'routine_id');
          } else {
            dataObj.tables.Annual_Routines.push(rec);
          }
          existingTitles.add(title);
          addedRecs.push(rec);
          added++;
        });
        if (added > 0 && typeof pushToCloud === 'function') {
          addedRecs.forEach(rec => {
            try { pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: rec }); } catch (_) {}
          });
        }
        if (typeof toast === 'function') {
          toast(added > 0
            ? `✅ 已匯入 ${added} 項每年任務至「🔁 例行事務」`
            : 'ℹ️ 所選項目皆已在「🔁 例行事務」清單中');
        }
        renderHandbookView(container);
      } else if (act === 'jump-module') {
        const tab = btn.dataset.tab;
        if (tab === 'handbook') {
          hbState.activeTab = 'sop';
          renderHandbookView(container);
        } else if (tab) {
          safeSwitchTab(tab);
        }
      } else if (act === 'set-tpl-cat') {
        hbState.tplCategory = btn.dataset.cat || 'ALL';
        const shown = getFilteredTemplates();
        if (shown.length && !shown.some(t => t.id === hbState.activeTplId)) {
          hbState.activeTplId = shown[0].id;
        }
        renderHandbookView(container);
      } else if (act === 'select-tpl') {
        hbState.activeTplId = btn.dataset.tplId || '';
        const lst = container.querySelector('#hb2-tpl-list');
        const det = container.querySelector('#hb2-tpl-detail');
        if (lst) lst.innerHTML = renderTemplatesListHtml();
        if (det) det.innerHTML = renderTemplateDetailHtml();
      } else if (act === 'reset-tpl') {
        const tid = btn.dataset.tplId || hbState.activeTplId;
        delete hbState.tplDraftById[tid];
        const det = container.querySelector('#hb2-tpl-detail');
        if (det) det.innerHTML = renderTemplateDetailHtml();
        safeToast('↺ 已還原原始公文／催辦骨架');
      } else if (act === 'copy-tpl') {
        copyTemplatePlainText(container);
      }
    });

    container.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target && e.target.closest ? e.target.closest('.hb2-doc-card[data-hb2-act]') : null;
      if (card) {
        e.preventDefault();
        card.click();
      }
    });
  }

  function renderHandbookView(container) {
    if (!container) return;
    hbState.lastContainer = container;
    injectHandbookStyles();
    bindContainerEvents(container);

    // 觸發平行載入（若尚未啟動）
    if (!hbState.loaded && !hbState.loading) {
      ensureLoaded();
    }

    const hb = getHandbook();
    const docs = hb.docs || [];
    const stageCount = docs.reduce((n, d) => n + ((d.stages && d.stages.length) || 0), 0);
    const rules = getDomainRules();
    const tplCount = (rules.quick_templates || []).length;

    const bodyHtml = hbState.activeTab === 'radar'
      ? renderRadarTabHtml()
      : hbState.activeTab === 'templates'
      ? renderTemplatesTabHtml()
      : hbState.activeTab === 'parser'
      ? ((window.GA_V2.gongwenParser && typeof window.GA_V2.gongwenParser.renderHtml === 'function')
          ? window.GA_V2.gongwenParser.renderHtml()
          : '<div style="padding:20px;color:var(--text-muted)">尚未載入公文解析模組。</div>')
      : renderSopTabHtml();

    container.innerHTML = `
      <div id="hb2-module-root">
        <div class="hb2-topbar">
          <div class="hb2-title-wrap">
            <h2 class="hb2-main-title">📚 總務 SOP 手冊、節奏雷達與公文範本庫</h2>
            <span class="hb2-badge is-primary tabular-nums">${docs.length || 10} 篇 / ${stageCount || 50} 階段</span>
            <span class="hb2-badge tabular-nums">${(hb.jp_modules || []).length || 21} 內控 JP</span>
          </div>
          <nav class="hb2-tab-strip" aria-label="SOP 手冊功能切換">
            <button type="button" class="hb2-tab-btn ${hbState.activeTab === 'sop' ? 'is-active' : ''}"
                    data-hb2-act="switch-subtab" data-tab="sop">📖 SOP 10篇 / 50階段檢核</button>
            <button type="button" class="hb2-tab-btn ${hbState.activeTab === 'radar' ? 'is-active' : ''}"
                    data-hb2-act="switch-subtab" data-tab="radar">📅 年度節奏雷達</button>
            <button type="button" class="hb2-tab-btn ${hbState.activeTab === 'templates' ? 'is-active' : ''}"
                    data-hb2-act="switch-subtab" data-tab="templates">📋 催辦與公文範本 (${tplCount})</button>
            <button type="button" class="hb2-tab-btn ${hbState.activeTab === 'parser' ? 'is-active' : ''}"
                    data-hb2-act="switch-subtab" data-tab="parser">📄 公文 PDF 解析</button>
          </nav>
        </div>
        ${bodyHtml}
      </div>
    `;
    if (hbState.activeTab === 'parser' && window.GA_V2.gongwenParser && typeof window.GA_V2.gongwenParser.bindEvents === 'function') {
      window.GA_V2.gongwenParser.bindEvents(container);
    }
  }

  function openHandbookForProject(project) {
    const p = project || {};
    const isMicro = domain && typeof domain.isMicroPurchase === 'function' ? domain.isMicroPurchase(p) : false;
    let targetDocId = 'sop-eng';
    if (isMicro) targetDocId = 'sop-routine';
    else if (p.procurement_type === '勞務') targetDocId = 'sop-svc';
    else if (p.procurement_type === '財物') targetDocId = 'sop-goods';

    hbState.activeTab = 'sop';
    hbState.docCategory = 'ALL';
    hbState.searchQuery = '';
    hbState.activeDocId = targetDocId;
    const docs = getHandbook().docs || [];
    const doc = docs.find(d => d.id === targetDocId);
    hbState.activeStageOrder = (doc && doc.stages && doc.stages[0] && doc.stages[0].order) || 1;
    if (p.project_id) hbState.targetProjectId = p.project_id;

    safeSwitchTab('handbook');
    if (hbState.lastContainer && hbState.lastContainer.isConnected) {
      renderHandbookView(hbState.lastContainer);
    }
  }

  // --------------------------------------------------------------------------
  // 8. 模組註冊與公開 API
  // --------------------------------------------------------------------------
  window.GA_V2.handbook = {
    ensureLoaded,
    getHandbook,
    getDomainRules,
    importSopStagesToProject,
    analyzeImportDiff,
    openHandbookForProject,
    setSubTab(tab) {
      hbState.activeTab = ['sop', 'radar', 'templates', 'parser'].includes(tab) ? tab : 'sop';
      if (hbState.lastContainer && hbState.lastContainer.isConnected) {
        renderHandbookView(hbState.lastContainer);
      }
    },
    setTab(tab) {
      this.setSubTab(tab);
    },
    refresh() {
      if (hbState.lastContainer && hbState.lastContainer.isConnected) {
        renderHandbookView(hbState.lastContainer);
      }
    },
    getState() {
      return { ...hbState };
    }
  };

  if (registry && typeof registry.registerModule === 'function') {
    registry.registerModule({
      id: 'handbook',
      title: 'SOP手冊',
      navGroup: 'ops',
      icon: '📚',
      version: 'v2.0',
      getSummaryTile() {
        const hb = getHandbook();
        const docs = hb.docs || [];
        const stages = docs.reduce((n, d) => n + ((d.stages && d.stages.length) || 0), 0);
        return {
          id: 'handbook',
          icon: '📚',
          title: 'SOP手冊',
          count: docs.length || 10,
          kpi: `${docs.length || 10}篇`,
          unit: `/ ${stages || 50}階段`,
          tone: 'walnut',
          redCount: 0,
          amberCount: 0,
          subText: '50階段檢核・雙曆節奏・公文範本'
        };
      },
      getAlerts() {
        return [];
      },
      renderView: renderHandbookView,
      projectToolbarActions: [
        {
          id: 'handbook-sop',
          label: '📖 採購SOP與紅線',
          when: () => true,
          onClick: p => openHandbookForProject(p)
        }
      ]
    });
  }

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule(
      'src/modules/handbook-v2.js',
      'v2.0',
      'P1-4 SOP 手冊工作台、年度雙曆節奏雷達與去識別公文範本庫'
    );
  }

  // 啟動即平行背景預載
  ensureLoaded();
})();
