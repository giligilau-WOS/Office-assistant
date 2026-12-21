/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【模組 F7 / P2-1】純前端職務交接清冊與校長一頁簡報
 * File: src/modules/handover-v2.js
 *
 * 遵循規範：UI_DESIGN_RULES.md §0–§7、§5.2 (F7)、AGENTS.md
 * 核心職責：
 * 1. 100% 純瀏覽器端彙整全校總務業務狀態（絕不外傳至未授權外部伺服器，絕不匯出任何敏感連線憑證）。
 * 2. 完整讀取並統整 13 項營運資料表：
 *    Projects, Project_Tasks, Annual_Routines, Safety_Compliance, Safety_Custom,
 *    Solar_Contracts, Solar_Records, Utilities_Meters, Utilities_Bills,
 *    Statutory_Purchases, Project_Billings, Venue_Bookings, Asset_Inventory
 * 3. 提供兩款預覽彈窗與一鍵列印／另存 PDF（含彈窗封鎖時之隱藏 iframe 備援）：
 *    - 📦 職務交接清冊（未結標案＋進度＋關聯案、開口維護契約餘額、例行排程、安檢矩陣、
 *      光電與水電異常及應收、三軌法定採購比率、雲端資料夾索引、交接簽章欄）
 *    - 👔 校長／主管一頁簡報（濃縮單頁 A4 排版，呈現最緊急紅橘燈事項、標案、法定比率與節能指標）
 * 4. 無樣式強制覆寫、無全域渲染函式覆寫、嚴格 XSS 轉義、全面民國年與 tabular-nums。
 * ============================================================================
 */
(function initHandoverV2() {
  window.GA_V2 = window.GA_V2 || {};

  const DEFAULT_SAFETY_ITEMS = [
    { id: 'SAF-FIRE', icon: '🧯', name: '消防安全設備檢修申報', law: '消防法第 9 條', matchRegex: /消防.*申報|消防.*檢修/ },
    { id: 'SAF-ELEC', icon: '⚡', name: '高低壓用電設備定期檢驗', law: '電業法第 32 條', matchRegex: /高低壓.*檢|用電設備.*檢/ },
    { id: 'SAF-WATER', icon: '🚰', name: '飲用水設備水質檢測', law: '飲用水條例第 12 條', matchRegex: /水質檢驗|飲用水.*檢驗/ },
    { id: 'SAF-ELEV', icon: '🛗', name: '昇降設備（電梯）許可證', law: '建築法第 77-4 條', matchRegex: /電梯.*許可|昇降.*許可|電梯.*安檢/ },
    { id: 'SAF-BLDG', icon: '🏢', name: '建築物公共安全檢查申報', law: '建築法第 77 條', matchRegex: /建築物公共安全|公安申報/ },
    { id: 'SAF-PLAY', icon: '🏃', name: '兒童遊戲場與運動設施檢核', law: '遊戲場安全管理規範', matchRegex: /遊戲場.*檢|遊具.*檢|運動設施.*安檢/ },
    { id: 'SAF-TANK', icon: '💧', name: '蓄水池與水塔清洗消毒', law: '學校衛生法規範', matchRegex: /水塔.*清洗|蓄水池/ },
    { id: 'SAF-DRILL', icon: '🚨', name: '自衛消防編組演練計畫', law: '消防法第 13 條', matchRegex: /自衛消防|防災演練/ },
    { id: 'SAF-TYPHOON', icon: '🌀', name: '汛期防颱／豪雨三階段巡檢', law: '校園災害防救要點', matchRegex: /防颱|汛期|排水清淤/ }
  ];

  const ELEC_CO2_FACTOR = 0.494;
  const WATER_CO2_FACTOR = 0.156;

  // --------------------------------------------------------------------------
  // 1. 安全資料讀取、日期、金額與轉義工具
  // --------------------------------------------------------------------------
  function getStore() {
    return window.GA_V2 && window.GA_V2.store ? window.GA_V2.store : null;
  }

  function getDomain() {
    return window.GA_V2 && window.GA_V2.domain ? window.GA_V2.domain : null;
  }

  function escH(s) {
    const dom = getDomain();
    if (dom && typeof dom.escHtml === 'function') return dom.escHtml(s);
    if (typeof window.esc === 'function') return window.esc(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeJson(raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(raw); } catch (_e) { return fallback; }
  }

  function todayIso() {
    const dom = getDomain();
    if (dom && typeof dom.todayIso === 'function') return dom.todayIso();
    if (typeof todayStr === 'function') return todayStr();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatRoc(ymd, opts = {}) {
    if (!ymd) return '-';
    const dom = getDomain();
    if (dom && typeof dom.formatRoc === 'function') return dom.formatRoc(ymd, opts) || '-';
    const m = String(ymd).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(ymd);
    const ry = Number(m[1]) - 1911;
    return opts.noYear ? `${m[2]}/${m[3]}` : `${ry}/${m[2]}/${m[3]}`;
  }

  function daysBetween(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    const dom = getDomain();
    if (dom && typeof dom.daysBetween === 'function') return dom.daysBetween(fromIso, toIso);
    const a = new Date(`${String(fromIso).slice(0, 10)}T00:00:00`);
    const b = new Date(`${String(toIso).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    return Math.round((b - a) / 86400000);
  }

  function smartTitle(raw) {
    const dom = getDomain();
    if (dom && typeof dom.smartTitle === 'function') return dom.smartTitle(raw);
    const s = String(raw || '').trim();
    return { yearBadge: '', cleanTitle: s, fullTitle: s };
  }

  function fmtMoney(n) {
    const num = Math.round(Number(n) || 0);
    return `NT$ ${num.toLocaleString('zh-TW')}`;
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString('zh-TW');
  }

  function isSafeHttpUrl(url) {
    return /^https?:\/\//i.test(String(url || '').trim());
  }

  function isDeletedRow(r) {
    return Boolean(!r || r.is_deleted === true || String(r.is_deleted).toLowerCase() === 'true');
  }

  function readTable(tableName) {
    const st = getStore();
    let rows = [];
    if (st && typeof st.getTable === 'function') {
      const fromStore = st.getTable(tableName);
      if (Array.isArray(fromStore) && fromStore.length > 0) {
        rows = fromStore;
      } else {
        const d = typeof st.getData === 'function' ? st.getData() : null;
        if (d && d.tables && Array.isArray(d.tables[tableName])) {
          rows = d.tables[tableName];
        } else {
          rows = Array.isArray(fromStore) ? fromStore : [];
        }
      }
    } else if (typeof appData !== 'undefined' && appData && appData.tables && Array.isArray(appData.tables[tableName])) {
      rows = appData.tables[tableName];
    }
    return rows.filter(r => !isDeletedRow(r));
  }

  function getSchoolName() {
    const st = getStore();
    const d = st && typeof st.getData === 'function' ? st.getData() : (typeof appData !== 'undefined' ? appData : null);
    const raw = (d && d.schoolName) || '國民中小學總務處';
    return String(raw || '國民中小學總務處').trim();
  }

  function isMicroProj(p) {
    const dom = getDomain();
    if (dom && typeof dom.isMicroPurchase === 'function') return dom.isMicroPurchase(p);
    if (window.GA_CORE && typeof window.GA_CORE.isMicroPurchaseProject === 'function') {
      return window.GA_CORE.isMicroPurchaseProject(p);
    }
    const flg = safeJson(p && p.flags_json, {});
    if (flg.proc_track === 'MICRO') return true;
    if (flg.proc_track === 'TENDER') return false;
    return String(p && p.threshold_tier || '').includes('15萬以下');
  }

  // --------------------------------------------------------------------------
  // 2. 純前端快照聚合引擎 (buildHandoverSnapshot)
  // --------------------------------------------------------------------------
  function buildHandoverSnapshot(opts = {}) {
    const tdy = opts.today || todayIso();
    const adYear = Number(tdy.slice(0, 4)) || new Date().getFullYear();
    const rocYear = Number(opts.rocYear) || (adYear - 1911);
    const schoolName = getSchoolName();

    // 1. Projects, Project_Tasks, Project_Billings
    const projects = readTable('Projects');
    const tasks = readTable('Project_Tasks');
    const billings = readTable('Project_Billings');
    const projById = Object.fromEntries(projects.map(p => [String(p.project_id), p]));

    const tasksByProj = {};
    tasks.forEach(t => {
      const pid = String(t.project_id || '');
      if (!pid) return;
      if (!tasksByProj[pid]) tasksByProj[pid] = [];
      tasksByProj[pid].push(t);
    });

    const billingsByProj = {};
    billings.forEach(b => {
      const pid = String(b.project_id || '');
      if (!pid) return;
      if (!billingsByProj[pid]) billingsByProj[pid] = [];
      billingsByProj[pid].push(b);
    });

    const unclosedRaw = projects.filter(p => !['已結案', '廢標撤案'].includes(p.status));
    const folderLinks = [];
    const seenFolderUrls = new Set();
    const pushFolder = (source, id, title, url) => {
      const u = String(url || '').trim();
      if (!u || seenFolderUrls.has(`${source}:${id}:${u}`)) return;
      seenFolderUrls.add(`${source}:${id}:${u}`);
      folderLinks.push({ source, id, title, url: u, safeHttp: isSafeHttpUrl(u) });
    };

    const unclosedProjects = unclosedRaw.map(p => {
      const pid = String(p.project_id || '');
      const flg = safeJson(p.flags_json, {});
      const pTasks = (tasksByProj[pid] || []).slice().sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
      let totalChecks = 0;
      let doneChecks = 0;
      let firstOpen = null;
      let nearestDue = '';
      pTasks.forEach(t => {
        const chks = safeJson(t.checklist_json, []);
        if (Array.isArray(chks)) {
          totalChecks += chks.length;
          doneChecks += chks.filter(c => c && c.done).length;
        }
        if (!firstOpen && t.status !== '已完成') firstOpen = t;
        const candDue = t.sla_deadline || t.plan_end || t.planned_end || '';
        if (t.status !== '已完成' && candDue && (!nearestDue || candDue < nearestDue)) {
          nearestDue = candDue;
        }
      });
      if (p.grant_deadline && (!nearestDue || p.grant_deadline < nearestDue)) {
        nearestDue = p.grant_deadline;
      }
      const doneStages = pTasks.filter(t => t.status === '已完成').length;
      const pct = totalChecks > 0
        ? Math.round((doneChecks / totalChecks) * 100)
        : (pTasks.length > 0 ? Math.round((doneStages / pTasks.length) * 100) : 0);

      const pBillings = billingsByProj[pid] || [];
      const billingPaidSum = pBillings.reduce((s, b) => s + (Number(b.net_payable) || Number(b.period_amount) || 0), 0);
      const paidAmt = Math.max(Number(p.paid_amount) || 0, Number(flg.paid_amount) || 0);
      const effectivePaid = paidAmt > 0 ? paidAmt : billingPaidSum;
      const contractAmt = Number(p.award_amount) || Number(p.budget_amount) || 0;
      const unpaidAmt = Math.max(0, contractAmt - effectivePaid);
      const daysLeft = nearestDue ? daysBetween(tdy, nearestDue) : null;
      const sm = smartTitle(p.project_name);
      const linkedProj = flg.linked_project_id ? projById[String(flg.linked_project_id)] : null;
      const spatialCode = p.spatial_code || flg.spatial_code || '';

      if (p.drive_folder_url) {
        pushFolder('採購標案', pid, sm.cleanTitle || p.project_name, p.drive_folder_url);
      }

      return {
        project_id: pid,
        project_name: p.project_name || '',
        cleanTitle: sm.cleanTitle || p.project_name || pid,
        yearBadge: sm.yearBadge || (p.fiscal_year ? String(p.fiscal_year) : ''),
        status: p.status || '籌備中',
        procurement_type: p.procurement_type || '-',
        award_method: p.award_method || '',
        threshold_tier: p.threshold_tier || '',
        vendor_name: p.vendor_name || '尚未決標',
        vendor_contact: p.vendor_contact || '',
        budget_amount: Number(p.budget_amount) || 0,
        award_amount: Number(p.award_amount) || 0,
        paid_amount: effectivePaid,
        unpaid_amount: unpaidAmt,
        pct,
        doneChecks,
        totalChecks,
        doneStages,
        totalStages: pTasks.length,
        currentStage: firstOpen ? firstOpen.stage_name : (pTasks.length ? '全部階段已完成' : '尚未建立階段'),
        nearestDue,
        nearestDueRoc: nearestDue ? formatRoc(nearestDue) : '-',
        daysLeft,
        grant_deadline: p.grant_deadline || '',
        orig_end_date: p.orig_end_date || '',
        linked_project_id: flg.linked_project_id || '',
        linked_project_title: linkedProj ? smartTitle(linkedProj.project_name).cleanTitle : '',
        spatial_code: spatialCode,
        drive_folder_url: p.drive_folder_url || '',
        isMicro: isMicroProj(p),
        isMaintenance: Boolean(flg.is_maintenance || flg.is_open_end || Number(flg.maint_periods) > 1 || /維護|保養|開口|清潔|保全/.test(p.project_name || '') || pBillings.length > 0),
        billingCount: pBillings.length
      };
    });

    const openEndContracts = unclosedProjects
      .filter(p => p.isMaintenance)
      .map(p => ({
        project_id: p.project_id,
        title: p.cleanTitle,
        vendor_name: p.vendor_name,
        contract_amount: p.award_amount || p.budget_amount,
        paid_amount: p.paid_amount,
        balance: p.unpaid_amount,
        billing_count: p.billingCount,
        orig_end_date: p.orig_end_date,
        orig_end_roc: p.orig_end_date ? formatRoc(p.orig_end_date) : '-'
      }));

    // 2. Annual_Routines
    const routinesRaw = readTable('Annual_Routines').filter(r => r.is_active !== false);
    const dom = getDomain();
    const routines = routinesRaw.map(r => {
      let sch = { cycle: '', dueDate: '', diffDays: null };
      if (dom && typeof dom.computeRoutineSchedule === 'function') {
        sch = dom.computeRoutineSchedule(r, tdy) || sch;
      } else if (typeof computeRoutineSchedule === 'function') {
        sch = computeRoutineSchedule(r, tdy) || sch;
      }
      if (r.drive_folder_url) {
        pushFolder('例行業務', r.routine_id || '', r.title || '', r.drive_folder_url);
      }
      return {
        routine_id: r.routine_id || '',
        title: r.title || '',
        category: r.category || '例行事務',
        recurrence_type: r.recurrence_type || '-',
        due_rule: r.due_rule || '',
        cycle: sch.cycle || '-',
        dueDate: sch.dueDate || '',
        dueRoc: sch.dueDate ? formatRoc(sch.dueDate) : '-',
        diffDays: typeof sch.diffDays === 'number' ? sch.diffDays : null,
        last_done_cycle: r.last_done_cycle || '',
        last_done_date: r.last_done_date || ''
      };
    }).sort((a, b) => (a.diffDays ?? 9999) - (b.diffDays ?? 9999));

    // 3. Safety_Compliance + Safety_Custom (+ Safety_Meta hidden)
    const safetySaved = Object.fromEntries(readTable('Safety_Compliance').map(s => [s.id, s]));
    const safetyCustom = readTable('Safety_Custom');
    const customMap = Object.fromEntries(safetyCustom.map(c => [c.id, c]));
    const safetyMetaList = readTable('Safety_Meta');
    const safetyMetaRaw = safetyMetaList.find(m => m.id === 'MAIN') || safetyMetaList[0] || {};
    const hiddenSafety = new Set(Array.isArray(safetyMetaRaw.hiddenIds) ? safetyMetaRaw.hiddenIds : safeJson(safetyMetaRaw.hiddenIds, []));

    const mergedSafetyDefs = [
      ...DEFAULT_SAFETY_ITEMS.map(d => (customMap[d.id] ? { ...d, ...customMap[d.id] } : d)),
      ...safetyCustom.filter(c => !DEFAULT_SAFETY_ITEMS.some(d => d.id === c.id))
    ].filter(it => !hiddenSafety.has(it.id));

    const safetyItems = mergedSafetyDefs.map(it => {
      const sv = safetySaved[it.id] || {};
      let linkedRtn = null;
      if (sv.linked_routine_id && sv.linked_routine_id !== '__NONE__') {
        linkedRtn = routines.find(r => r.routine_id === sv.linked_routine_id) || null;
      } else if (it.matchRegex) {
        linkedRtn = routines.find(r => it.matchRegex.test(`${r.title} ${r.category}`)) || null;
      }
      const expiryYmd = sv.expiry_date || sv.next_due_date || (linkedRtn && linkedRtn.dueDate) || '';
      const lastCheckYmd = sv.last_check_date || (linkedRtn && linkedRtn.last_done_date) || '';
      const dLeft = expiryYmd ? daysBetween(tdy, expiryYmd) : null;
      let tone = 'ok';
      let statusLabel = '🟢 有效';
      if (dLeft !== null) {
        if (dLeft < 0) { tone = 'red'; statusLabel = `🔴 逾期 ${Math.abs(dLeft)} 天`; }
        else if (dLeft <= 30) { tone = 'amber'; statusLabel = `🟡 剩 ${dLeft} 天`; }
        else { tone = 'ok'; statusLabel = `🟢 剩 ${dLeft} 天`; }
      } else if (!sv.cert_no && !linkedRtn) {
        tone = 'gray';
        statusLabel = '⚪ 待設定';
      }
      if (sv.drive_folder_url || sv.scan_url) {
        pushFolder('法定安檢', it.id, it.name, sv.drive_folder_url || sv.scan_url);
      }
      return {
        id: it.id,
        icon: it.icon || '🛡️',
        name: it.name,
        law: it.law || '',
        cert_no: sv.cert_no || '',
        inspector: sv.inspector || sv.vendor_name || '',
        lastCheckDate: lastCheckYmd,
        lastCheckRoc: lastCheckYmd ? formatRoc(lastCheckYmd) : '-',
        expiryDate: expiryYmd,
        expiryRoc: expiryYmd ? formatRoc(expiryYmd) : '-',
        daysLeft: dLeft,
        tone,
        statusLabel,
        note: sv.note || sv.status_note || ''
      };
    });

    // 4. Solar_Contracts & Solar_Records (+ rent_terms_json)
    const solarContracts = readTable('Solar_Contracts');
    const solarRecords = readTable('Solar_Records');
    const activeSolar = solarContracts.filter(c => !['已屆滿', '已期滿', '已解約'].includes(c.status));
    const totalKwp = activeSolar.reduce((s, c) => s + (Number(c.capacity_kwp) || 0), 0);
    const solarMap = Object.fromEntries(solarContracts.map(c => [c.solar_id, c]));

    let solarReceivable = 0;
    let solarPaid = 0;
    const countedInstKeys = new Set();
    const solarAnomalies = [];

    solarRecords.forEach(r => {
      const c = solarMap[r.solar_id] || {};
      const recYearStr = String(r.period_end || r.due_date || r.payment_date || '').slice(0, 4);
      const isCurYr = recYearStr === String(adYear) || Number(r.roc_year) === rocYear;
      let calcRent = Number(r.calculated_rent) || 0;
      let actualPaid = (r.actual_feedback !== '' && r.actual_feedback !== null && r.actual_feedback !== undefined)
        ? Number(r.actual_feedback) : null;
      if (typeof calcSolarBillV2 === 'function') {
        const k = calcSolarBillV2(r, c);
        calcRent = Number(k.calculatedRent) || calcRent;
        if (k.hasActual) actualPaid = Number(k.actualPaid);
      } else if (!calcRent && Number(r.taipower_revenue) > 0 && Number(c.feedback_rate) > 0) {
        const rate = Number(c.feedback_rate) > 1 ? Number(c.feedback_rate) / 100 : Number(c.feedback_rate);
        calcRent = Math.round(Number(r.taipower_revenue) * rate);
      }

      if (isCurYr) {
        solarReceivable += calcRent;
        if (actualPaid !== null) solarPaid += actualPaid;
        if (r.due_date) countedInstKeys.add(`${r.solar_id}:${String(r.due_date).slice(0, 10)}`);
      }
      if (r.due_date && (actualPaid === null || actualPaid < calcRent)) {
        const dOver = daysBetween(r.due_date, tdy);
        if (dOver !== null && dOver > 0) {
          solarAnomalies.push({
            level: 'red',
            solar_id: r.solar_id,
            title: `${c.building_name || r.solar_id} ${r.period_label || ''}`,
            detail: `應收 ${fmtMoney(calcRent)} 尚未入帳（逾期 ${dOver} 天，期限 ${formatRoc(r.due_date)}）`,
            daysLeft: -dOver
          });
        }
      }
    });

    activeSolar.forEach(c => {
      let terms = null;
      if (typeof window.getSolarRentTerms === 'function') {
        terms = window.getSolarRentTerms(c);
      } else if (c.rent_terms_json) {
        terms = safeJson(c.rent_terms_json, null);
      }
      if (terms && Array.isArray(terms.schedule)) {
        terms.schedule.forEach(inst => {
          const due = String(inst.due_date || '').slice(0, 10);
          if (!due.startsWith(`${adYear}-`)) return;
          if (countedInstKeys.has(`${c.solar_id}:${due}`)) return;
          const amt = Number(inst.amount) || 0;
          solarReceivable += amt;
          if (Number(terms.prior_settled_through) >= Number(inst.no)) {
            solarPaid += amt;
          } else {
            const dLeft = daysBetween(tdy, due);
            if (dLeft !== null && dLeft <= 30) {
              solarAnomalies.push({
                level: dLeft < 0 ? 'red' : 'amber',
                solar_id: c.solar_id,
                title: `${c.building_name || c.solar_id}（第 ${inst.no} 期排程租金）`,
                detail: `${dLeft < 0 ? `逾期 ${Math.abs(dLeft)} 天` : `剩 ${dLeft} 天到期`}・應收 ${fmtMoney(amt)}（${formatRoc(due)}）`,
                daysLeft: dLeft
              });
            }
          }
        });
      }
      if (c.insurance_expiry) {
        const insLeft = daysBetween(tdy, c.insurance_expiry);
        if (insLeft !== null && insLeft <= 60) {
          solarAnomalies.push({
            level: insLeft <= 30 ? 'red' : 'amber',
            solar_id: c.solar_id,
            title: `${c.building_name || c.solar_id}（保單效期追蹤）`,
            detail: insLeft < 0
              ? `保單已於 ${formatRoc(c.insurance_expiry)} 到期（逾期 ${Math.abs(insLeft)} 天）`
              : `保單將於 ${formatRoc(c.insurance_expiry)} 到期（剩 ${insLeft} 天）`,
            daysLeft: insLeft
          });
        }
      }
      if (c.contract_end) {
        const endLeft = daysBetween(tdy, c.contract_end);
        if (endLeft !== null && endLeft <= 180) {
          solarAnomalies.push({
            level: endLeft <= 60 ? 'red' : 'amber',
            solar_id: c.solar_id,
            title: `${c.building_name || c.solar_id}（租約屆滿前 6 個月換約檢查）`,
            detail: `契約將於 ${formatRoc(c.contract_end)} 屆滿（剩 ${endLeft} 天）`,
            daysLeft: endLeft
          });
        }
      }
      if (c.drive_folder_url) {
        pushFolder('太陽能租賃', c.solar_id || '', c.building_name || '', c.drive_folder_url);
      }
    });

    // 5. Utilities_Meters & Utilities_Bills
    const meters = readTable('Utilities_Meters').filter(m => m.is_active !== false);
    const bills = readTable('Utilities_Bills');
    const meterMap = Object.fromEntries(meters.map(m => [m.meter_id, m]));
    const curBills = bills.filter(b => String(b.billing_ym || '').startsWith(`${adYear}-`));
    const prevBills = bills.filter(b => String(b.billing_ym || '').startsWith(`${adYear - 1}-`));

    let yearSpent = 0;
    let elecKwh = 0;
    let waterM3 = 0;
    let prevElecKwh = 0;
    let prevWaterM3 = 0;
    const utilAnomalies = [];

    curBills.forEach(b => {
      const m = meterMap[b.meter_id] || {};
      const amt = Number(b.bill_amount) || 0;
      const units = Number(b.usage_units) || 0;
      yearSpent += amt;
      if (m.utility_type === '水費') waterM3 += units;
      else elecKwh += units;

      const ym = String(b.billing_ym || '');
      const prevYm = ym.length >= 7 ? `${adYear - 1}${ym.slice(4, 7)}` : '';
      const prevSame = prevYm ? bills.find(x => x.meter_id === b.meter_id && x.billing_ym === prevYm) : null;
      const yoyPct = prevSame && Number(prevSame.usage_units) > 0
        ? Math.round(((units - Number(prevSame.usage_units)) / Number(prevSame.usage_units)) * 1000) / 10
        : null;

      const demandPct = (m.utility_type === '電費' && Number(m.contract_demand_kw) > 0 && Number(b.max_demand_kw) > 0)
        ? Math.round((Number(b.max_demand_kw) / Number(m.contract_demand_kw)) * 100)
        : null;

      if ((yoyPct !== null && yoyPct > 20) || (demandPct !== null && demandPct >= 90) || b.is_anomaly) {
        const reasons = [];
        if (yoyPct !== null && yoyPct > 20) reasons.push(`同期度數 +${yoyPct}%`);
        if (demandPct !== null && demandPct >= 90) reasons.push(`需量達契約容量 ${demandPct}%`);
        if (!reasons.length && b.is_anomaly) reasons.push('異常標記');
        utilAnomalies.push({
          level: (yoyPct !== null && yoyPct >= 30) || (demandPct !== null && demandPct >= 100) ? 'red' : 'amber',
          bill_id: b.bill_id || '',
          ym,
          rocYm: ym.replace(/^(\d{4})-(\d{2})$/, (_, y, mm) => `${Number(y) - 1911}/${mm}`),
          meterLabel: m.meter_label || b.meter_id,
          reason: reasons.join('・'),
          note: b.handling_note || ''
        });
      }
    });

    prevBills.forEach(b => {
      const m = meterMap[b.meter_id] || {};
      const units = Number(b.usage_units) || 0;
      if (m.utility_type === '水費') prevWaterM3 += units;
      else prevElecKwh += units;
    });

    const totalUtilBudget = meters.reduce((s, m) => s + (Number(m.annual_budget) || 0), 0);
    const budgetPct = totalUtilBudget > 0 ? Math.round((yearSpent / totalUtilBudget) * 100) : 0;
    const carbonTons = (elecKwh * ELEC_CO2_FACTOR + waterM3 * WATER_CO2_FACTOR) / 1000;
    const prevCarbonTons = (prevElecKwh * ELEC_CO2_FACTOR + prevWaterM3 * WATER_CO2_FACTOR) / 1000;
    const yoyElecPct = prevElecKwh > 0 ? Math.round(((elecKwh - prevElecKwh) / prevElecKwh) * 1000) / 10 : null;

    // 6. Statutory_Purchases (三軌法定比率)
    let statutorySummary = null;
    if (typeof window.calcStatutoryProcurementStats === 'function') {
      try {
        statutorySummary = window.calcStatutoryProcurementStats(String(rocYear));
      } catch (_e) { statutorySummary = null; }
    }
    if (!statutorySummary) {
      const spRows = readTable('Statutory_Purchases').filter(r => !r.fiscal_year || String(r.fiscal_year) === String(rocYear));
      const catSums = {};
      let microCount = 0;
      let microSum = 0;
      let greenN = 0;
      let greenD = 0;
      let prioN = 0;
      let prioD = 0;

      const addRow = (amt, cat, countSec14, gTrack, pTrack) => {
        if (amt <= 0) return;
        if (countSec14) {
          const cKey = cat || '其他庶務採購';
          catSums[cKey] = (catSums[cKey] || 0) + amt;
          microCount += 1;
          microSum += amt;
        }
        if (gTrack === 'CERTIFIED') { greenN += amt; greenD += amt; }
        else if (gTrack === 'UNCERTIFIED') { greenD += amt; }
        if (pTrack === 'PRIORITY_ORG') { prioN += amt; prioD += amt; }
        else if (pTrack === 'GENERAL_VENDOR') { prioD += amt; }
      };

      spRows.forEach(r => {
        addRow(Number(r.amount) || 0, r.category, r.count_in_sec14 !== false, r.green_track || 'NONE', r.priority_track || 'NONE');
      });
      projects.forEach(p => {
        if (!isMicroProj(p)) return;
        if (p.fiscal_year && String(p.fiscal_year) !== String(rocYear)) return;
        const flg = safeJson(p.flags_json, {});
        if (flg.exclude_from_sp_ledger) return;
        const amt = Number(p.award_amount) || Number(p.budget_amount) || 0;
        addRow(amt, flg.sec14_category || '其他庶務採購', amt <= 150000, flg.green_track || 'NONE', flg.priority_track || 'NONE');
      });

      const catList = Object.entries(catSums)
        .map(([category, sum]) => ({
          category,
          sum,
          pct: Math.min(100, Math.round((sum / 150000) * 1000) / 10),
          remain: Math.max(0, 150000 - sum),
          tone: sum >= 150000 ? 'red' : sum >= 120000 ? 'amber' : 'green'
        }))
        .sort((a, b) => b.sum - a.sum);

      const greenPct = greenD > 0 ? Math.round((greenN / greenD) * 1000) / 10 : 100;
      const prioPct = prioD > 0 ? Math.round((prioN / prioD) * 1000) / 10 : 100;
      statutorySummary = {
        fiscalYear: String(rocYear),
        microCount,
        microSum,
        catList,
        topCat: catList[0] || { category: '尚無紀錄', sum: 0, pct: 0, remain: 150000, tone: 'green' },
        sec14DangerCount: catList.filter(c => c.sum >= 150000).length,
        sec14WarnCount: catList.filter(c => c.sum >= 120000 && c.sum < 150000).length,
        greenNumer: greenN,
        greenDenom: greenD,
        greenPct,
        greenPass: greenD === 0 || greenPct >= 95,
        greenNeedAdd: greenD > 0 && greenPct < 95 ? Math.max(0, Math.ceil((0.95 * greenD - greenN) / 0.05)) : 0,
        prioNumer: prioN,
        prioDenom: prioD,
        prioPct,
        prioPass: prioD === 0 || prioPct >= 5,
        prioShortfallDirect: prioD > 0 && prioPct < 5 ? Math.max(0, Math.ceil(prioD * 0.05 - prioN)) : 0,
        prioNeedNewPurchase: prioD > 0 && prioPct < 5 ? Math.max(0, Math.ceil((0.05 * prioD - prioN) / 0.95)) : 0
      };
    }

    // 7. Venue_Bookings & Asset_Inventory
    const venueBookings = readTable('Venue_Bookings');
    const upcomingBookings = venueBookings.filter(b => String(b.date || '') >= tdy);
    const assets = readTable('Asset_Inventory');
    const lowStockAssets = assets.filter(a => a.kind === '庶務耗材' && Number(a.qty) <= Number(a.safety_qty || 0));
    const maintLinkedAssets = assets.filter(a => Boolean(a.linked_project_id));

    // 8. Top 急迫事項彙整（供校長一頁簡報用）
    const urgentHighlights = [];
    unclosedProjects.forEach(p => {
      if (p.daysLeft !== null && p.daysLeft <= 14) {
        urgentHighlights.push({
          level: p.daysLeft < 0 ? 'red' : 'amber',
          badge: '採購標案',
          title: `${p.cleanTitle}（${p.currentStage}）`,
          hint: p.daysLeft < 0 ? `已逾期 ${Math.abs(p.daysLeft)} 天（${p.nearestDueRoc}）` : `剩 ${p.daysLeft} 天（${p.nearestDueRoc}）`,
          sortKey: p.daysLeft
        });
      }
    });
    routines.forEach(r => {
      if (r.diffDays !== null && r.diffDays <= 14) {
        urgentHighlights.push({
          level: r.diffDays < 0 ? 'red' : 'amber',
          badge: '例行續約',
          title: r.title,
          hint: r.diffDays < 0 ? `逾期 ${Math.abs(r.diffDays)} 天（${r.dueRoc}）` : `剩 ${r.diffDays} 天（${r.dueRoc}）`,
          sortKey: r.diffDays
        });
      }
    });
    safetyItems.forEach(s => {
      if (s.daysLeft !== null && s.daysLeft <= 30) {
        urgentHighlights.push({
          level: s.daysLeft < 0 ? 'red' : 'amber',
          badge: '法定安檢',
          title: s.name,
          hint: s.statusLabel,
          sortKey: s.daysLeft
        });
      }
    });
    solarAnomalies.forEach(a => {
      urgentHighlights.push({
        level: a.level,
        badge: '太陽能',
        title: a.title,
        hint: a.detail,
        sortKey: a.daysLeft ?? 0
      });
    });
    utilAnomalies.forEach(u => {
      urgentHighlights.push({
        level: u.level,
        badge: '水電異常',
        title: `${u.rocYm} ${u.meterLabel}`,
        hint: u.reason,
        sortKey: u.level === 'red' ? -1 : 5
      });
    });
    urgentHighlights.sort((a, b) => (a.sortKey ?? 99) - (b.sortKey ?? 99));

    return {
      meta: {
        generatedAtIso: tdy,
        generatedRoc: formatRoc(tdy),
        rocYear,
        adYear,
        schoolName
      },
      projects: {
        unclosed: unclosedProjects,
        totalUnclosedCount: unclosedProjects.length,
        tenderCount: unclosedProjects.filter(p => !p.isMicro).length,
        microCount: unclosedProjects.filter(p => p.isMicro).length,
        behindCount: unclosedProjects.filter(p => p.daysLeft !== null && p.daysLeft < 0).length,
        openEndContracts,
        folderLinks
      },
      routines: {
        items: routines,
        activeCount: routines.length,
        overdueCount: routines.filter(r => r.diffDays !== null && r.diffDays < 0).length,
        soonCount: routines.filter(r => r.diffDays !== null && r.diffDays >= 0 && r.diffDays <= 30).length
      },
      safety: {
        items: safetyItems,
        totalCount: safetyItems.length,
        compliantCount: safetyItems.filter(s => s.tone === 'ok').length,
        overdueCount: safetyItems.filter(s => s.tone === 'red').length,
        soonCount: safetyItems.filter(s => s.tone === 'amber').length,
        unsetCount: safetyItems.filter(s => s.tone === 'gray').length
      },
      energy: {
        solar: {
          activeCount: activeSolar.length,
          totalCount: solarContracts.length,
          totalKwp: Number(totalKwp.toFixed(2)),
          yearReceivable: solarReceivable,
          yearPaid: solarPaid,
          outstanding: Math.max(0, solarReceivable - solarPaid),
          anomalies: solarAnomalies
        },
        utilities: {
          meterCount: meters.length,
          yearSpent,
          totalBudget: totalUtilBudget,
          budgetPct,
          elecKwh,
          waterM3,
          carbonTons: Number(carbonTons.toFixed(2)),
          prevCarbonTons: Number(prevCarbonTons.toFixed(2)),
          yoyElecPct,
          anomalies: utilAnomalies
        }
      },
      statutory: statutorySummary,
      venuesAndAssets: {
        totalBookings: venueBookings.length,
        upcomingBookings: upcomingBookings.length,
        constructionLocks: unclosedProjects.filter(p => p.status === '施工中' || p.spatial_code).map(p => ({
          project_id: p.project_id,
          title: p.cleanTitle,
          spatial_code: p.spatial_code || '依關鍵字對映',
          status: p.status
        })),
        assetCount: assets.length,
        lowStockAssets,
        maintLinkedCount: maintLinkedAssets.length
      },
      urgentHighlights: urgentHighlights.slice(0, 8)
    };
  }

  // --------------------------------------------------------------------------
  // 3. 彈窗樣式注入（@layer modules・無樣式強制覆寫・字級 >= 12.5px）
  // --------------------------------------------------------------------------
  function injectHandoverStyles() {
    if (typeof document === 'undefined' || document.getElementById('ga-handover-v2-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'ga-handover-v2-styles';
    styleEl.textContent = `
@layer modules {
  .hov-wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 70vh;
    overflow-y: auto;
    padding-right: 4px;
    color: var(--text-primary, #1C1917);
  }

  .hov-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }

  @media (max-width: 820px) {
    .hov-kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .hov-kpi-card {
    padding: 9px 11px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-top: 3px solid var(--brand-primary, #7C4A21);
    background: var(--bg-subtle, #FAF6F0);
  }

  .hov-kpi-lbl {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--text-muted, #57534E);
  }

  .hov-kpi-val {
    font-size: 20px;
    font-weight: 800;
    margin-top: 2px;
    font-variant-numeric: tabular-nums;
  }

  .hov-kpi-sub {
    font-size: 12.5px;
    color: var(--text-secondary, #44403C);
    margin-top: 2px;
  }

  .hov-sec {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 10px;
    padding: 10px 12px;
    background: var(--bg-surface, #FFFFFF);
  }

  .hov-sec-hd {
    margin: 0 0 8px;
    font-size: 15.5px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .hov-tbl {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }

  .hov-tbl th,
  .hov-tbl td {
    padding: 6px 8px;
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    text-align: left;
    vertical-align: top;
    line-height: 1.4;
  }

  .hov-tbl th {
    background: var(--bg-subtle, #FAF6F0);
    font-weight: 800;
    white-space: nowrap;
  }

  .hov-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 700;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-subtle, #E7DFD3);
    white-space: nowrap;
  }

  .hov-pill.is-red {
    background: var(--status-danger-bg, #FEF2F2);
    border-color: var(--status-danger, #DC2626);
    color: var(--status-danger, #DC2626);
  }

  .hov-pill.is-amber {
    background: var(--status-warn-bg, #FFFBEB);
    border-color: var(--status-warn, #B45309);
    color: var(--status-warn, #B45309);
  }

  .hov-pill.is-ok {
    background: var(--status-ok-bg, #ECFDF5);
    border-color: var(--status-ok, #047857);
    color: var(--status-ok, #047857);
  }

  .hov-two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  @media (max-width: 820px) {
    .hov-two-col {
      grid-template-columns: 1fr;
    }
  }
}
    `;
    document.head.appendChild(styleEl);
  }

  // --------------------------------------------------------------------------
  // 4. 預覽 HTML 產生器（職務交接清冊 & 校長一頁簡報）
  // --------------------------------------------------------------------------
  function renderHandoverPreviewHTML(snap) {
    const { meta, projects, routines, safety, energy, statutory, venuesAndAssets } = snap;

    return `
      <div class="hov-wrap">
        <div class="hov-kpi-grid">
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🏛️ 未結標案現況</div>
            <div class="hov-kpi-val">${projects.totalUnclosedCount} 件</div>
            <div class="hov-kpi-sub">招標 ${projects.tenderCount} / 小額 ${projects.microCount}${projects.behindCount ? `（${projects.behindCount} 逾期）` : ''}</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🛡️ 法定安檢合規</div>
            <div class="hov-kpi-val">${safety.compliantCount}/${safety.totalCount}</div>
            <div class="hov-kpi-sub">逾期 ${safety.overdueCount}・30日內 ${safety.soonCount}</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">☀️ 光電應收／水電</div>
            <div class="hov-kpi-val">${fmtMoney(energy.solar.outstanding)}</div>
            <div class="hov-kpi-sub">待收租金｜水電異常 ${energy.utilities.anomalies.length} 筆</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🌿 綠採 ／ 🤝 優採</div>
            <div class="hov-kpi-val">${statutory.greenPct}% / ${statutory.prioPct}%</div>
            <div class="hov-kpi-sub">§14最高 ${escH(statutory.topCat.category)} ${fmtMoney(statutory.topCat.sum)}</div>
          </div>
        </div>

        <section class="hov-sec">
          <h4 class="hov-sec-hd">
            <span>一、未結標案與進度總表（${projects.unclosed.length} 件）</span>
            <span class="hov-pill">民國 ${escH(meta.generatedRoc)} 彙整</span>
          </h4>
          ${projects.unclosed.length ? `
            <table class="hov-tbl">
              <thead><tr><th>案號／性質</th><th>標案名稱與現況</th><th>廠商與金額</th><th>最近期限</th><th>關聯／空間</th></tr></thead>
              <tbody>
                ${projects.unclosed.map(p => `
                  <tr>
                    <td class="tabular-nums"><strong>${escH(p.project_id)}</strong><br><span class="hov-pill">${p.isMicro ? '小額' : '招標'}・${escH(p.procurement_type)}</span></td>
                    <td><strong>${escH(p.cleanTitle)}</strong><br><span style="color:var(--text-secondary)">階段：${escH(p.currentStage)}（進度 ${p.pct}%）</span></td>
                    <td class="tabular-nums">${escH(p.vendor_name)}<br>契約 ${fmtMoney(p.award_amount || p.budget_amount)} / 未付 ${fmtMoney(p.unpaid_amount)}</td>
                    <td class="tabular-nums">${escH(p.nearestDueRoc)}${p.daysLeft !== null && p.daysLeft < 0 ? `<br><span class="hov-pill is-red">逾 ${Math.abs(p.daysLeft)} 天</span>` : ''}</td>
                    <td>${p.linked_project_id ? `🔗 ${escH(p.linked_project_id)}` : '-'}${p.spatial_code ? `<br>📍 ${escH(p.spatial_code)}` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div style="font-size:13.5px;color:var(--text-muted)">目前無未結標案。</div>'}
        </section>

        <section class="hov-sec">
          <h4 class="hov-sec-hd"><span>二、開口／維護契約餘額（${projects.openEndContracts.length} 件）</span></h4>
          ${projects.openEndContracts.length ? `
            <table class="hov-tbl">
              <thead><tr><th>案號</th><th>維護／開口契約名稱</th><th>承攬廠商</th><th>契約金額</th><th>已付累計</th><th>剩餘餘額</th></tr></thead>
              <tbody>
                ${projects.openEndContracts.map(c => `
                  <tr>
                    <td class="tabular-nums">${escH(c.project_id)}</td>
                    <td><strong>${escH(c.title)}</strong></td>
                    <td>${escH(c.vendor_name)}</td>
                    <td class="tabular-nums">${fmtMoney(c.contract_amount)}</td>
                    <td class="tabular-nums">${fmtMoney(c.paid_amount)}</td>
                    <td class="tabular-nums"><strong>${fmtMoney(c.balance)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<div style="font-size:13.5px;color:var(--text-muted)">尚無進行中之開口或年度維護契約。</div>'}
        </section>

        <div class="hov-two-col">
          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>三、年度例行排程（${routines.activeCount} 項）</span></h4>
            ${routines.items.length ? `
              <table class="hov-tbl">
                <thead><tr><th>例行項目</th><th>週期</th><th>應辦民國日</th><th>前次完成</th></tr></thead>
                <tbody>
                  ${routines.items.slice(0, 12).map(r => `
                    <tr>
                      <td><strong>${escH(r.title)}</strong></td>
                      <td>${escH(r.recurrence_type)}</td>
                      <td class="tabular-nums">${escH(r.dueRoc)}${r.diffDays !== null && r.diffDays < 0 ? ` <span class="hov-pill is-red">逾${Math.abs(r.diffDays)}天</span>` : ''}</td>
                      <td class="tabular-nums">${escH(r.last_done_cycle || '-')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<div style="font-size:13.5px;color:var(--text-muted)">尚無例行項目。</div>'}
          </section>

          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>四、校園法定安檢效期矩陣（${safety.totalCount} 項）</span></h4>
            <table class="hov-tbl">
              <thead><tr><th>法定安檢項目</th><th>字號／備註</th><th>到期日</th><th>狀態</th></tr></thead>
              <tbody>
                ${safety.items.map(s => `
                  <tr>
                    <td>${escH(s.icon)} <strong>${escH(s.name)}</strong></td>
                    <td>${escH(s.cert_no || s.law || '-')}</td>
                    <td class="tabular-nums">${escH(s.expiryRoc)}</td>
                    <td><span class="hov-pill ${s.tone === 'red' ? 'is-red' : s.tone === 'amber' ? 'is-amber' : s.tone === 'ok' ? 'is-ok' : ''}">${escH(s.statusLabel)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </section>
        </div>

        <div class="hov-two-col">
          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>五、光電應收與水電異常（${energy.solar.anomalies.length + energy.utilities.anomalies.length} 筆）</span></h4>
            <div style="font-size:13.5px;margin-bottom:6px" class="tabular-nums">
              ☀️ 光電 ${energy.solar.activeCount} 約 (${energy.solar.totalKwp} kWp)：${meta.rocYear}年應收 <strong>${fmtMoney(energy.solar.yearReceivable)}</strong>／已收 <strong>${fmtMoney(energy.solar.yearPaid)}</strong><br>
              ⚡ 水電 ${energy.utilities.meterCount} 錶：年支出 <strong>${fmtMoney(energy.utilities.yearSpent)}</strong>（預算 ${energy.utilities.budgetPct}%）｜碳排 <strong>${energy.utilities.carbonTons} tCO₂e</strong>
            </div>
            ${(energy.solar.anomalies.length || energy.utilities.anomalies.length) ? `
              <table class="hov-tbl">
                <thead><tr><th>類別</th><th>標的／月份</th><th>異常或待辦說明</th></tr></thead>
                <tbody>
                  ${energy.solar.anomalies.map(a => `<tr><td><span class="hov-pill ${a.level === 'red' ? 'is-red' : 'is-amber'}">光電</span></td><td>${escH(a.title)}</td><td>${escH(a.detail)}</td></tr>`).join('')}
                  ${energy.utilities.anomalies.map(u => `<tr><td><span class="hov-pill ${u.level === 'red' ? 'is-red' : 'is-amber'}">水電</span></td><td>${escH(u.rocYm)} ${escH(u.meterLabel)}</td><td>${escH(u.reason)}${u.note ? `（${escH(u.note)}）` : ''}</td></tr>`).join('')}
                </tbody>
              </table>
            ` : '<div style="font-size:13.5px;color:var(--status-ok)">🟢 目前無光電欠繳或水電暴增異常。</div>'}
          </section>

          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>六、法定比率・場地設備・雲端資料夾索引</span></h4>
            <div style="font-size:13.5px;line-height:1.55" class="tabular-nums">
              • <strong>§14 防拆單</strong>：最高類「${escH(statutory.topCat.category)}」累計 ${fmtMoney(statutory.topCat.sum)}（超限 ${statutory.sec14DangerCount} 類／預警 ${statutory.sec14WarnCount} 類）<br>
              • <strong>🌿 綠色採購</strong>：<strong>${statutory.greenPct}%</strong>（目標 ≥95%${statutory.greenNeedAdd > 0 ? `，尚需補標章 ${fmtMoney(statutory.greenNeedAdd)}` : '，已達標'}）<br>
              • <strong>🤝 身障優採</strong>：<strong>${statutory.prioPct}%</strong>（法定 ≥5%${statutory.prioNeedNewPurchase > 0 ? `，尚差淨採購 ${fmtMoney(statutory.prioNeedNewPurchase)}` : '，已達標'}）<br>
              • <strong>🏟️ 場地與財產</strong>：有效借用 ${venuesAndAssets.upcomingBookings} 筆・施工鎖場 ${venuesAndAssets.constructionLocks.length} 案・列管設備耗材 ${venuesAndAssets.assetCount} 項（低庫存 ${venuesAndAssets.lowStockAssets.length} 項）
            </div>
            ${projects.folderLinks.length ? `
              <div style="margin-top:8px;font-size:13px">
                <strong>📁 雲端資料夾連結索引（${projects.folderLinks.length} 筆）：</strong>
                <ul style="margin:4px 0 0;padding-left:18px">
                  ${projects.folderLinks.map(f => `
                    <li>[${escH(f.source)}] ${escH(f.title)}：${f.safeHttp ? `<a href="${escH(f.url)}" target="_blank" rel="noopener">${escH(f.url)}</a>` : escH(f.url)}</li>
                  `).join('')}
                </ul>
              </div>
            ` : '<div style="margin-top:6px;font-size:13px;color:var(--text-muted)">📁 尚未登錄外部雲端資料夾連結。</div>'}
          </section>
        </div>
      </div>
    `;
  }

  function renderPrincipalBriefPreviewHTML(snap) {
    const { meta, projects, routines, safety, energy, statutory, urgentHighlights } = snap;
    return `
      <div class="hov-wrap">
        <div class="hov-kpi-grid">
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🏛️ 執行中標案</div>
            <div class="hov-kpi-val">${projects.totalUnclosedCount} 件</div>
            <div class="hov-kpi-sub">招標 ${projects.tenderCount} / 小額 ${projects.microCount}</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🛡️ 校園安檢合規</div>
            <div class="hov-kpi-val">${safety.compliantCount}/${safety.totalCount}</div>
            <div class="hov-kpi-sub">${safety.overdueCount ? `🔴 ${safety.overdueCount} 項逾期` : '🟢 無逾期證照'}</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">🌿 綠採 / 🤝 優採</div>
            <div class="hov-kpi-val">${statutory.greenPct}% / ${statutory.prioPct}%</div>
            <div class="hov-kpi-sub">目標 ≥95% / ≥5%</div>
          </div>
          <div class="hov-kpi-card">
            <div class="hov-kpi-lbl">☀️ 光電應收 / ⚡ 碳排</div>
            <div class="hov-kpi-val">${fmtMoney(energy.solar.yearReceivable)}</div>
            <div class="hov-kpi-sub">未收 ${fmtMoney(energy.solar.outstanding)}｜${energy.utilities.carbonTons} tCO₂e</div>
          </div>
        </div>

        <div class="hov-two-col">
          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>🚨 近期急迫與須裁示事項（Top ${urgentHighlights.length}）</span></h4>
            ${urgentHighlights.length ? `
              <table class="hov-tbl">
                <thead><tr><th>類別</th><th>業務事項</th><th>時限與處置</th></tr></thead>
                <tbody>
                  ${urgentHighlights.map(u => `
                    <tr>
                      <td><span class="hov-pill ${u.level === 'red' ? 'is-red' : 'is-amber'}">${escH(u.badge)}</span></td>
                      <td><strong>${escH(u.title)}</strong></td>
                      <td>${escH(u.hint)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<div style="font-size:14px;color:var(--status-ok)">🎉 目前全校各業務無 14 日內急迫紅橘燈異常！</div>'}
          </section>

          <section class="hov-sec">
            <h4 class="hov-sec-hd"><span>🏛️ 重點執行中標案與法定指標摘要</span></h4>
            ${projects.unclosed.length ? `
              <table class="hov-tbl">
                <thead><tr><th>標案名稱</th><th>目前階段</th><th>進度</th></tr></thead>
                <tbody>
                  ${projects.unclosed.slice(0, 6).map(p => `
                    <tr>
                      <td><strong>${escH(p.cleanTitle)}</strong></td>
                      <td>${escH(p.currentStage)}</td>
                      <td class="tabular-nums"><strong>${p.pct}%</strong></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<div style="font-size:13.5px;color:var(--text-muted)">目前無在辦採購標案。</div>'}
            <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--bg-subtle);font-size:13px;line-height:1.5" class="tabular-nums">
              • <strong>年度用電／水資源</strong>：用電 ${fmtInt(energy.utilities.elecKwh)} 度・用水 ${fmtInt(energy.utilities.waterM3)} 度（碳排 ${energy.utilities.carbonTons} tCO₂e）<br>
              • <strong>例行與續約</strong>：列管 ${routines.activeCount} 項（逾期 ${routines.overdueCount}・30日內 ${routines.soonCount}）<br>
              • <strong>§14 最高累計類</strong>：${escH(statutory.topCat.category)}（${fmtMoney(statutory.topCat.sum)} / 上限 15萬）
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 5. 列印用獨立 HTML 文件（無樣式強制覆寫・A4 完整排版）
  // --------------------------------------------------------------------------
  function buildBasePrintCss(landscape = false, compactOnePage = false) {
    return `
      @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: ${compactOnePage ? '8mm 10mm' : '10mm 11mm'}; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { margin: 0; font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif; background: #E7E5E4; color: #1C1917; font-size: ${compactOnePage ? '10.5px' : '11px'}; line-height: 1.4; }
      .num { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
      .hov-no-print-bar { position: sticky; top: 0; z-index: 50; background: #1C1917; color: #FFFFFF; padding: 10px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
      .hov-no-print-bar button { border: 0; border-radius: 8px; padding: 7px 14px; font-weight: 700; font-size: 13px; cursor: pointer; }
      .btn-go { background: #0D9488; color: #FFFFFF; }
      .btn-cl { background: #44403C; color: #E7E5E4; }
      .sheet { width: ${landscape ? '277mm' : '190mm'}; margin: 12px auto; padding: ${compactOnePage ? '7mm 9mm' : '9mm 10mm'}; background: #FFFFFF; box-shadow: 0 6px 20px rgba(0,0,0,0.12); }
      .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2.5px solid #7C4A21; padding-bottom: 6px; margin-bottom: 8px; }
      .hdr h1 { margin: 2px 0 0; font-size: ${compactOnePage ? '17px' : '18px'}; color: #1C1917; }
      .sub { font-size: 10.5px; color: #57534E; font-weight: 600; }
      .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 8px; }
      .kpi { border: 1px solid #D6CBB9; border-top: 3px solid #7C4A21; border-radius: 6px; padding: 5px 8px; background: #FBF8F3; }
      .kpi .l { font-size: 10px; color: #57534E; font-weight: 700; }
      .kpi .v { font-size: ${compactOnePage ? '15px' : '16px'}; font-weight: 800; margin: 1px 0; }
      .sec { border: 1px solid #E7DFD3; border-radius: 6px; padding: 7px 9px; margin-bottom: 8px; break-inside: avoid; }
      .sec h2 { margin: 0 0 5px; font-size: 12px; color: #7C4A21; }
      table { width: 100%; border-collapse: collapse; font-size: 10px; }
      th, td { border: 1px solid #D6CBB9; padding: 3.5px 5px; text-align: left; vertical-align: top; }
      th { background: #F5EFE6; font-weight: 800; }
      .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .sign { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 10px; }
      .sign > div { border: 1px solid #D6CBB9; border-radius: 6px; height: ${compactOnePage ? '44px' : '54px'}; padding: 4px 7px; font-size: 10px; color: #57534E; background: #FBF8F3; }
      .badge { display: inline-block; padding: 1px 5px; border-radius: 4px; font-weight: 700; font-size: 9.5px; border: 1px solid #D6CBB9; }
      .badge.red { background: #FEF2F2; color: #DC2626; border-color: #FCA5A5; }
      .badge.amber { background: #FFFBEB; color: #B45309; border-color: #FCD34D; }
      .badge.ok { background: #ECFDF5; color: #047857; border-color: #6EE7B7; }
      @media print {
        body.hov-print-body { background: #FFFFFF; }
        body.hov-print-body .hov-no-print-bar { display: none; }
        body.hov-print-body .sheet { width: 100%; margin: 0; padding: 0; box-shadow: none; }
      }
    `;
  }

  function buildHandoverPrintHTML(snap) {
    const { meta, projects, routines, safety, energy, statutory, venuesAndAssets } = snap;
    return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<title>${escH(meta.schoolName)} 總務處職務交接清冊（民國 ${escH(meta.generatedRoc)}）</title>
<style>${buildBasePrintCss(false, false)}</style>
</head>
<body class="hov-print-body">
  <div class="hov-no-print-bar">
    <div><strong>📦 總務處職務交接清冊列印預覽</strong>（純本機產生・建議勾選背景圖形後另存為 PDF）</div>
    <div style="display:flex;gap:8px">
      <button type="button" class="btn-go" onclick="window.print()">🖨️ 列印 ／ 另存 PDF</button>
      <button type="button" class="btn-cl" onclick="window.close()">✕ 關閉</button>
    </div>
  </div>
  <main class="sheet">
    <div class="hdr">
      <div>
        <div class="sub">${escH(meta.schoolName)} ｜ 純本機彙整・無敏感連線憑證</div>
        <h1>📦 總務處業務職務交接清冊</h1>
      </div>
      <div class="sub num" style="text-align:right">產製日期：民國 ${escH(meta.generatedRoc)}<br>列管會計年度：民國 ${meta.rocYear} 年度</div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="l">未結採購標案</div><div class="v num">${projects.totalUnclosedCount} 件</div><div class="sub">招標 ${projects.tenderCount} / 小額 ${projects.microCount}</div></div>
      <div class="kpi"><div class="l">法定安檢合規</div><div class="v num">${safety.compliantCount}/${safety.totalCount}</div><div class="sub">逾期 ${safety.overdueCount}・近期 ${safety.soonCount}</div></div>
      <div class="kpi"><div class="l">光電年度應收／未收</div><div class="v num">${fmtMoney(energy.solar.yearReceivable)}</div><div class="sub num">未收 ${fmtMoney(energy.solar.outstanding)}</div></div>
      <div class="kpi"><div class="l">綠採 ／ 優採達成率</div><div class="v num">${statutory.greenPct}% / ${statutory.prioPct}%</div><div class="sub">法定目標 ≥95% / ≥5%</div></div>
    </div>

    <div class="sec">
      <h2>一、未結採購標案履約進度與關聯標案（${projects.unclosed.length} 件）</h2>
      <table>
        <thead><tr><th>案號</th><th>標案名稱</th><th>類別／廠商</th><th>契約／未付</th><th>目前階段（進度）</th><th>最近死線</th><th>關聯／空間</th></tr></thead>
        <tbody>
          ${projects.unclosed.length ? projects.unclosed.map(p => `
            <tr>
              <td class="num">${escH(p.project_id)}</td>
              <td><strong>${escH(p.cleanTitle)}</strong></td>
              <td>${escH(p.procurement_type)}・${escH(p.vendor_name)}</td>
              <td class="num">${fmtMoney(p.award_amount || p.budget_amount)}<br>未付 ${fmtMoney(p.unpaid_amount)}</td>
              <td>${escH(p.currentStage)}（${p.pct}%）</td>
              <td class="num">${escH(p.nearestDueRoc)}</td>
              <td>${escH(p.linked_project_id || '-')} ${escH(p.spatial_code || '')}</td>
            </tr>
          `).join('') : '<tr><td colspan="7">無未結採購標案</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="sec">
      <h2>二、開口／年度維護契約餘額清冊（${projects.openEndContracts.length} 件）</h2>
      <table>
        <thead><tr><th>案號</th><th>契約名稱</th><th>承攬廠商</th><th>契約總額</th><th>累計已付</th><th>剩餘餘額</th><th>契約迄日</th></tr></thead>
        <tbody>
          ${projects.openEndContracts.length ? projects.openEndContracts.map(c => `
            <tr>
              <td class="num">${escH(c.project_id)}</td>
              <td>${escH(c.title)}</td>
              <td>${escH(c.vendor_name)}</td>
              <td class="num">${fmtMoney(c.contract_amount)}</td>
              <td class="num">${fmtMoney(c.paid_amount)}</td>
              <td class="num"><strong>${fmtMoney(c.balance)}</strong></td>
              <td class="num">${escH(c.orig_end_roc)}</td>
            </tr>
          `).join('') : '<tr><td colspan="7">無進行中之開口／維護契約</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="two">
      <div class="sec">
        <h2>三、年度例行業務排程（${routines.activeCount} 項）</h2>
        <table>
          <thead><tr><th>項目</th><th>週期</th><th>應辦日</th><th>前次完成</th></tr></thead>
          <tbody>
            ${routines.items.length ? routines.items.map(r => `
              <tr><td>${escH(r.title)}</td><td>${escH(r.recurrence_type)}</td><td class="num">${escH(r.dueRoc)}</td><td class="num">${escH(r.last_done_cycle || '-')}</td></tr>
            `).join('') : '<tr><td colspan="4">無例行項目</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="sec">
        <h2>四、校園法定安檢證照效期（${safety.totalCount} 項）</h2>
        <table>
          <thead><tr><th>項目</th><th>證號／法規</th><th>效期</th><th>狀態</th></tr></thead>
          <tbody>
            ${safety.items.map(s => `
              <tr><td>${escH(s.name)}</td><td>${escH(s.cert_no || s.law)}</td><td class="num">${escH(s.expiryRoc)}</td><td><span class="badge ${s.tone}">${escH(s.statusLabel)}</span></td></tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="sec">
      <h2>五、光電水電異常、法定比率、場地設備與雲端資料夾索引</h2>
      <div class="num" style="margin-bottom:5px">
        • <strong>§14 同性質防拆單最高類</strong>：${escH(statutory.topCat.category)}（累計 ${fmtMoney(statutory.topCat.sum)}）｜<strong>綠採</strong> ${statutory.greenPct}%｜<strong>身障優採</strong> ${statutory.prioPct}%<br>
        • <strong>太陽能光電</strong>：併聯 ${energy.solar.totalKwp} kWp｜${meta.rocYear}年應收 ${fmtMoney(energy.solar.yearReceivable)}／未收 ${fmtMoney(energy.solar.outstanding)}｜異常 ${energy.solar.anomalies.length} 筆<br>
        • <strong>水電碳盤查</strong>：年支出 ${fmtMoney(energy.utilities.yearSpent)}（用電 ${fmtInt(energy.utilities.elecKwh)} 度・用水 ${fmtInt(energy.utilities.waterM3)} 度・碳排 ${energy.utilities.carbonTons} tCO₂e）｜異常 ${energy.utilities.anomalies.length} 筆<br>
        • <strong>場地與財產</strong>：待辦借用 ${venuesAndAssets.upcomingBookings} 筆・施工鎖場 ${venuesAndAssets.constructionLocks.length} 案・設備耗材 ${venuesAndAssets.assetCount} 項（低庫存 ${venuesAndAssets.lowStockAssets.length} 項）
      </div>
      ${projects.folderLinks.length ? `
        <table>
          <thead><tr><th>來源模組</th><th>標的名稱</th><th>雲端資料夾路徑／網址</th></tr></thead>
          <tbody>${projects.folderLinks.map(f => `<tr><td>${escH(f.source)}</td><td>${escH(f.title)}</td><td>${escH(f.url)}</td></tr>`).join('')}</tbody>
        </table>
      ` : '<div class="sub">尚未登錄雲端資料夾索引。</div>'}
    </div>

    <div class="sign">
      <div><span>移交人</span></div>
      <div><span>接任人</span></div>
      <div><span>監交人（總務主任）</span></div>
      <div><span>會計主任</span></div>
      <div><span>校長</span></div>
    </div>
  </main>
</body>
</html>`;
  }

  function buildPrincipalBriefPrintHTML(snap) {
    const { meta, projects, routines, safety, energy, statutory, urgentHighlights, venuesAndAssets } = snap;
    return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<title>${escH(meta.schoolName)} 校長／主管總務一頁簡報（民國 ${escH(meta.generatedRoc)}）</title>
<style>${buildBasePrintCss(false, true)}</style>
</head>
<body class="hov-print-body">
  <div class="hov-no-print-bar">
    <div><strong>👔 校長／主管總務一頁簡報（單頁 A4 精簡版）</strong></div>
    <div style="display:flex;gap:8px">
      <button type="button" class="btn-go" onclick="window.print()">🖨️ 列印單頁簡報 ／ PDF</button>
      <button type="button" class="btn-cl" onclick="window.close()">✕ 關閉</button>
    </div>
  </div>
  <main class="sheet">
    <div class="hdr">
      <div>
        <div class="sub">${escH(meta.schoolName)} ｜ 總務處定期彙報（1頁A4版）</div>
        <h1>👔 總務行政重點進度與風險一頁簡報</h1>
      </div>
      <div class="sub num" style="text-align:right">報告日期：民國 ${escH(meta.generatedRoc)}<br>會計年度：民國 ${meta.rocYear} 年度</div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="l">在辦標案（招標/小額）</div><div class="v num">${projects.totalUnclosedCount} 件 (${projects.tenderCount}/${projects.microCount})</div><div class="sub">${projects.behindCount ? `逾期落後 ${projects.behindCount} 件` : '全數依期推進'}</div></div>
      <div class="kpi"><div class="l">校園法定安檢合規</div><div class="v num">${safety.compliantCount}/${safety.totalCount} 項</div><div class="sub">逾期 ${safety.overdueCount}・30日內 ${safety.soonCount}</div></div>
      <div class="kpi"><div class="l">綠採(≥95%) / 優採(≥5%)</div><div class="v num">${statutory.greenPct}% / ${statutory.prioPct}%</div><div class="sub">§14最高 ${fmtMoney(statutory.topCat.sum)}</div></div>
      <div class="kpi"><div class="l">光電應收 / 年度碳排</div><div class="v num">${fmtMoney(energy.solar.yearReceivable)}</div><div class="sub num">未收 ${fmtMoney(energy.solar.outstanding)}｜${energy.utilities.carbonTons} tCO₂e</div></div>
    </div>

    <div class="sec">
      <h2>一、近期急迫紅橘燈與須核示事項（Top ${urgentHighlights.length}）</h2>
      <table>
        <thead><tr><th>類別</th><th>重要事項標題</th><th>現況／時限與擬辦建議</th></tr></thead>
        <tbody>
          ${urgentHighlights.length ? urgentHighlights.slice(0, 6).map(u => `
            <tr>
              <td><span class="badge ${u.level === 'red' ? 'red' : 'amber'}">${escH(u.badge)}</span></td>
              <td><strong>${escH(u.title)}</strong></td>
              <td>${escH(u.hint)}</td>
            </tr>
          `).join('') : '<tr><td colspan="3">目前全校總務各業務無 14 日內緊急異常事項。</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="two">
      <div class="sec">
        <h2>二、重點執行標案進度（前 6 案）</h2>
        <table>
          <thead><tr><th>標案名稱</th><th>目前階段</th><th>進度</th><th>期限</th></tr></thead>
          <tbody>
            ${projects.unclosed.length ? projects.unclosed.slice(0, 6).map(p => `
              <tr>
                <td><strong>${escH(p.cleanTitle)}</strong></td>
                <td>${escH(p.currentStage)}</td>
                <td class="num">${p.pct}%</td>
                <td class="num">${escH(p.nearestDueRoc)}</td>
              </tr>
            `).join('') : '<tr><td colspan="4">目前無在辦標案</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="sec">
        <h2>三、能源、例行續約與校園安全指標</h2>
        <table>
          <tbody>
            <tr><th>年度用電／碳盤查</th><td class="num">用電 ${fmtInt(energy.utilities.elecKwh)} 度・水 ${fmtInt(energy.utilities.waterM3)} 度（碳排 ${energy.utilities.carbonTons} tCO₂e），預算執行 ${energy.utilities.budgetPct}%</td></tr>
            <tr><th>光電與水電異常</th><td class="num">光電異常 ${energy.solar.anomalies.length} 筆・水電同期暴增／超約 ${energy.utilities.anomalies.length} 筆</td></tr>
            <tr><th>例行與年末續約</th><td class="num">列管 ${routines.activeCount} 項（逾期 ${routines.overdueCount}・30日內 ${routines.soonCount}）</td></tr>
            <tr><th>場地施工鎖場／庫存</th><td class="num">施工鎖場 ${venuesAndAssets.constructionLocks.length} 案・低安全庫存耗材 ${venuesAndAssets.lowStockAssets.length} 項</td></tr>
            <tr><th>法定採購達成概況</th><td class="num">綠採 ${statutory.greenPct}%（${statutory.greenPass ? '達標' : `差 ${fmtMoney(statutory.greenNeedAdd)}`}）／ 優採 ${statutory.prioPct}%（${statutory.prioPass ? '達標' : `差 ${fmtMoney(statutory.prioNeedNewPurchase)}`}）</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="sign" style="grid-template-columns: 1fr 1fr 1.6fr">
      <div><span>事務／總務主任</span></div>
      <div><span>會計主任</span></div>
      <div><span>校長裁示</span></div>
    </div>
  </main>
</body>
</html>`;
  }

  function printHtmlDocument(html) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return { ok: false, mode: 'headless-nodom' };
    }
    try {
      const w = typeof window.open === 'function' ? window.open('', '_blank', 'width=1120,height=840') : null;
      if (w && w.document) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        return { ok: true, mode: 'window' };
      }
    } catch (_err) { /* fallback to hidden iframe */ }

    let frame = document.getElementById('ga-handover-print-frame');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'ga-handover-print-frame';
      frame.style.position = 'fixed';
      frame.style.right = '0';
      frame.style.bottom = '0';
      frame.style.width = '0';
      frame.style.height = '0';
      frame.style.border = '0';
      frame.style.visibility = 'hidden';
      document.body.appendChild(frame);
    }
    const fDoc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
    if (fDoc) {
      fDoc.open();
      fDoc.write(html);
      fDoc.close();
      setTimeout(() => {
        try {
          if (frame.contentWindow) {
            frame.contentWindow.focus();
            frame.contentWindow.print();
          }
        } catch (_e) { /* noop */ }
      }, 200);
      return { ok: true, mode: 'iframe' };
    }
    return { ok: false, mode: 'unavailable' };
  }

  // --------------------------------------------------------------------------
  // 6. 公開 Modal 入口 (openHandoverModal / openPrincipalBriefModal)
  // --------------------------------------------------------------------------
  function openHandoverModal(opts = {}) {
    injectHandoverStyles();
    const snap = buildHandoverSnapshot(opts);
    const bodyHtml = renderHandoverPreviewHTML(snap);

    if (typeof openModal === 'function') {
      openModal(
        `📦 總務處職務交接清冊（民國 ${snap.meta.generatedRoc}・純本機彙整）`,
        bodyHtml,
        `
          <button type="button" onclick="window.GA_V2.handover.openPrincipalBriefModal()">👔 切換校長一頁簡報</button>
          <button type="button" onclick="closeModal()">關閉</button>
          <button type="button" class="btn-primary" onclick="window.GA_V2.handover.printHandover()">🖨️ 一鍵列印 ／ 另存 PDF</button>
        `
      );
    }
    return snap;
  }

  function openPrincipalBriefModal(opts = {}) {
    injectHandoverStyles();
    const snap = buildHandoverSnapshot(opts);
    const bodyHtml = renderPrincipalBriefPreviewHTML(snap);

    if (typeof openModal === 'function') {
      openModal(
        `👔 校長／主管總務一頁簡報（民國 ${snap.meta.generatedRoc}・單頁 A4）`,
        bodyHtml,
        `
          <button type="button" onclick="window.GA_V2.handover.openHandoverModal()">📦 切換職務交接清冊</button>
          <button type="button" onclick="closeModal()">關閉</button>
          <button type="button" class="btn-primary" onclick="window.GA_V2.handover.printPrincipalBrief()">🖨️ 列印單頁簡報 ／ PDF</button>
        `
      );
    }
    return snap;
  }

  window.GA_V2.handover = {
    buildHandoverSnapshot,
    openHandoverModal,
    openPrincipalBriefModal,
    buildHandoverPrintHTML,
    buildPrincipalBriefPrintHTML,
    printHandover(opts = {}) {
      return printHtmlDocument(buildHandoverPrintHTML(buildHandoverSnapshot(opts)));
    },
    printPrincipalBrief(opts = {}) {
      return printHtmlDocument(buildPrincipalBriefPrintHTML(buildHandoverSnapshot(opts)));
    }
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule(
      'src/modules/handover-v2.js',
      'v2.0',
      'F7 純前端一鍵職務交接清冊與校長一頁簡報（含隱藏 iframe 列印備援）'
    );
  }
})();
