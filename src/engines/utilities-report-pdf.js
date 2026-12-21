/**
 * ============================================================================
 * 總務行政戰情助理 — 水電費歷年分析與預算控管專業報表引擎（A4 橫式向量 PDF）
 * File: utilities-report-pdf.js (v1.0)
 *
 * 特色：
 *  1. 獨立 A4 橫式排版列印視窗（含防阻擋 iframe 備援），徹底告別「網頁截圖式列印」
 *  2. 預設自民國 111 年（2022 班班有冷氣完成）起跨年度歷年數據分析
 *  3. 4 頁 × 6 張純向量 SVG 高解析圖表（離線可用、列印銳利、文字可選取搜尋）
 *  4. 內建：當月用電／用水評價、全年季節曲線預估、用電提醒 ＆ 下月注意事項預告
 *  5. 全報表採純民國年月與等寬數字對齊（遵循 UI_DESIGN_RULES.md §0.6）
 * ============================================================================
 */
(function () {
  const ELEC_CO2_FACTOR = 0.494;  // 經濟部能源署電力排碳係數 (kgCO2e/kWh)
  const WATER_CO2_FACTOR = 0.156; // 自來水排碳係數 (kgCO2e/度)
  const YEAR_COLORS = ['#94A3B8', '#64748B', '#0284C7', '#0D9488', '#D97706', '#7C4A21'];
  const METER_COLORS = ['#7C4A21', '#0D9488', '#0284C7', '#D97706', '#7C3AED', '#DC2626', '#059669'];

  // ⚠️ appData / opsUtilYear / appConfig 在 index.html、ops-module.js 以頂層 `let` 宣告，
  // 不會掛在 window 上；必須以「裸名稱」讀取全域詞法環境，否則報表會全部空白。
  function getAppData() {
    try { if (typeof appData !== 'undefined' && appData) return appData; } catch (e) { /* noop */ }
    return window.appData || { tables: {} };
  }
  function getTables() { return getAppData().tables || {}; }
  function getCurRocYear() {
    try { if (typeof opsUtilYear !== 'undefined' && opsUtilYear) return Number(opsUtilYear); } catch (e) { /* noop */ }
    return new Date().getFullYear() - 1911;
  }
  function getSchoolName() {
    const d = getAppData();
    let cfgName = '';
    try { if (typeof appConfig !== 'undefined' && appConfig) cfgName = appConfig.schoolName || ''; } catch (e) { /* noop */ }
    return d.schoolName || cfgName || '學校總務處';
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString('zh-TW');
  }

  function fmtMoneyNtd(n) {
    return 'NT$ ' + fmtInt(n);
  }

  function fmtRocYm(adYm) {
    const m = String(adYm || '').match(/^(\d{4})-(\d{2})/);
    if (!m) return String(adYm || '-');
    return `${parseInt(m[1], 10) - 1911}/${m[2]}`;
  }

  function todayRocFull() {
    const d = new Date();
    return `民國 ${d.getFullYear() - 1911} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  }

  function getSchoolSeasonalReminder(nextMonth) {
    const map = {
      1:  '寒假與期末結算期：請巡檢各教室總開關與飲水機休眠排程，避免空校待機耗電，並留意寒流加熱設備用電。',
      2:  '開學前夕：寒假結束前請先測試各班冷氣與電錶讀數，確認水錶靜止時無暗管微漏。',
      3:  '春季氣溫回升：提醒各班優先開窗自然通風，檢查高耗能老舊設備與電容器功因狀態。',
      4:  '夏月電價前哨戰：建議於 4～5 月完成全校冷氣濾網清洗與室外機散熱檢查，可降低 8%～12% 冷氣耗電。',
      5:  '進入冷氣啟用高峰：班班有冷氣開機率大幅上升，請密切監控「冷氣專錶」最高需量避免逼近契約容量 90%。',
      6:  '台電夏月電價啟動（6/1–9/30）：電價上調且期末氣溫攀升，建議設定冷氣 26～28°C 搭配吊扇並啟動需量控制。',
      7:  '暑假期間：除暑期輔導與辦公室集中空調外，其餘棟別請確實關閉分路電源與飲水機，檢視是否出現異常待機底載。',
      8:  '開學前高溫高峰：返校日與開學週冷氣集中併開，為全年最高需量最易「超約受罰」時段，務必啟動分區錯峰開機。',
      9:  '夏月電價最後一月＋正式開學：全校滿載上課且仍屬夏月高電價，請嚴控中午 11:00–15:00 尖峰需量與廚房電熱設備錯峰。',
      10: '切換非夏月電價（10/1 起）：電價回落，建議逐錶檢討今年夏月最高需量紀錄，評估是否需調整下年度契約容量。',
      11: '年度預算結算與明年度編列期：請依全年季節推估檢核各專款餘額，並確認 11～12 月帳單能於會計關帳日前完成核銷。',
      12: '會計關帳與歲末稽核：請追蹤未撥款水電單據，整理全年度用電與減碳佐證資料，供校務會議與能源署申報使用。'
    };
    return map[nextMonth] || '';
  }

  // --------------------------------------------------------------------------
  // 1. 歷年數據聚合引擎（預設自 2022 / 民國 111 年起）
  // --------------------------------------------------------------------------
  function buildUtilitiesReportData(opts = {}) {
    const allMeters = (getTables().Utilities_Meters || [])
      .filter(m => m.is_active !== false);
    const allBillsRaw = getTables().Utilities_Bills || [];

    const curRocYear = Number(opts.rocYear) || getCurRocYear();
    const targetAdYear = curRocYear + 1911;
    const scope = opts.scope || 'ALL'; // 'ALL' | 'ELEC' | 'WATER' | meter_id

    const meters = allMeters.filter(m => {
      if (scope === 'ALL') return true;
      if (scope === 'ELEC') return m.utility_type === '電費';
      if (scope === 'WATER') return m.utility_type === '水費';
      return m.meter_id === scope;
    });
    const meterMap = {};
    meters.forEach(m => { meterMap[m.meter_id] = m; });
    const allMeterMap = {};
    allMeters.forEach(m => { allMeterMap[m.meter_id] = m; });

    const scopedBills = allBillsRaw.filter(b => meterMap[b.meter_id] && /^\d{4}-\d{2}/.test(String(b.billing_ym || '')));

    // 決定起始年度（預設 2022 = 民國 111 年班班有冷氣完成）
    const availableAdYears = [...new Set(scopedBills.map(b => parseInt(String(b.billing_ym).slice(0, 4), 10)).filter(y => y >= 2015 && y <= targetAdYear))].sort((a, b) => a - b);
    let startAdYear = 2022;
    if (opts.historyRange === '3y') startAdYear = Math.max(2022, targetAdYear - 2);
    else if (opts.historyRange === 'all') startAdYear = availableAdYears.length ? availableAdYears[0] : 2022;
    else startAdYear = 2022;

    const years = [];
    for (let y = startAdYear; y <= targetAdYear; y++) {
      if (y === targetAdYear || availableAdYears.includes(y)) years.push(y);
    }
    if (!years.includes(targetAdYear)) years.push(targetAdYear);

    const billsInRange = scopedBills.filter(b => {
      const y = parseInt(String(b.billing_ym).slice(0, 4), 10);
      return y >= startAdYear && y <= targetAdYear;
    });

    // 建立 年度 × 月份 矩陣
    const byYM = {};
    years.forEach(y => {
      byYM[y] = {};
      for (let m = 1; m <= 12; m++) {
        byYM[y][m] = { amount: 0, units: 0, elecAmt: 0, elecUnits: 0, waterAmt: 0, waterUnits: 0, maxKw: 0, pfSum: 0, pfCnt: 0, billCnt: 0 };
      }
    });

    billsInRange.forEach(b => {
      const y = parseInt(String(b.billing_ym).slice(0, 4), 10);
      const m = parseInt(String(b.billing_ym).slice(5, 7), 10);
      if (!byYM[y] || !byYM[y][m]) return;
      const cell = byYM[y][m];
      const mt = meterMap[b.meter_id];
      const amt = Number(b.bill_amount) || 0;
      const qty = Number(b.usage_units) || 0;
      cell.amount += amt;
      cell.units += qty;
      cell.billCnt++;
      if (mt?.utility_type === '電費') {
        cell.elecAmt += amt;
        cell.elecUnits += qty;
        const kw = Number(b.max_demand_kw) || 0;
        if (kw > cell.maxKw) cell.maxKw = kw;
        const pf = b.power_factor !== '' && b.power_factor != null ? Number(b.power_factor) : 0;
        if (pf > 0) { cell.pfSum += pf; cell.pfCnt++; }
      } else {
        cell.waterAmt += amt;
        cell.waterUnits += qty;
      }
    });

    // 歷年年度總覽
    const yearRows = years.map((y, idx) => {
      let amount = 0, units = 0, elecAmt = 0, elecUnits = 0, waterAmt = 0, waterUnits = 0, monthsWithData = 0;
      let summerElec = 0, nonSummerElec = 0;
      for (let m = 1; m <= 12; m++) {
        const c = byYM[y][m];
        amount += c.amount; units += c.units;
        elecAmt += c.elecAmt; elecUnits += c.elecUnits;
        waterAmt += c.waterAmt; waterUnits += c.waterUnits;
        if (c.billCnt > 0) monthsWithData++;
        if (m >= 5 && m <= 10) summerElec += c.elecUnits;
        else nonSummerElec += c.elecUnits;
      }
      const avgElecPrice = elecUnits > 0 ? (elecAmt / elecUnits) : (units > 0 ? amount / units : 0);
      const carbonTons = ((elecUnits * ELEC_CO2_FACTOR) + (waterUnits * WATER_CO2_FACTOR)) / 1000;
      return {
        adYear: y, rocYear: y - 1911, amount, units, elecAmt, elecUnits, waterAmt, waterUnits,
        avgElecPrice, carbonTons, monthsWithData, summerElec, nonSummerElec,
        yoyAmtPct: null, yoyUnitPct: null, color: YEAR_COLORS[idx % YEAR_COLORS.length]
      };
    });
    // 計算同月基準 YoY（針對本年度未滿 12 個月時，與去年「相同已入帳月份」比較才公平！）
    const curFilledMonths = [];
    for (let m = 1; m <= 12; m++) if (byYM[targetAdYear][m].billCnt > 0) curFilledMonths.push(m);
    yearRows.forEach((yr, idx) => {
      if (idx === 0) return;
      const prev = yearRows[idx - 1];
      if (yr.adYear === targetAdYear && curFilledMonths.length > 0 && curFilledMonths.length < 12 && byYM[prev.adYear]) {
        const prevSameAmt = curFilledMonths.reduce((s, m) => s + byYM[prev.adYear][m].amount, 0);
        const prevSameUnits = curFilledMonths.reduce((s, m) => s + byYM[prev.adYear][m].units, 0);
        yr.yoyAmtPct = prevSameAmt > 0 ? Number((((yr.amount - prevSameAmt) / prevSameAmt) * 100).toFixed(1)) : null;
        yr.yoyUnitPct = prevSameUnits > 0 ? Number((((yr.units - prevSameUnits) / prevSameUnits) * 100).toFixed(1)) : null;
        yr.yoyBasis = `同期(${curFilledMonths.length}個月)`;
      } else {
        yr.yoyAmtPct = prev.amount > 0 ? Number((((yr.amount - prev.amount) / prev.amount) * 100).toFixed(1)) : null;
        yr.yoyUnitPct = prev.units > 0 ? Number((((yr.units - prev.units) / prev.units) * 100).toFixed(1)) : null;
        yr.yoyBasis = '全年';
      }
    });

    const curYearRow = yearRows[yearRows.length - 1];
    const prevYearRow = yearRows.length >= 2 ? yearRows[yearRows.length - 2] : null;

    // 預算推估（沿用系統核心 calcUtilitiesBudgetProjection，再依篩選範圍濾出）
    const baseProj = typeof window.calcUtilitiesBudgetProjection === 'function'
      ? window.calcUtilitiesBudgetProjection(curRocYear)
      : { adYear: targetAdYear, groups: [], totalBudget: 0, totalActual: curYearRow.amount, totalProj: curYearRow.amount, mMap: allMeterMap };
    const scopedCats = new Set(meters.map(m => m.budget_category || (m.utility_type === '電費' ? '校內電費預算' : '校內水費預算')));
    const projGroups = (baseProj.groups || []).filter(g => scope === 'ALL' || scopedCats.has(g.category));
    const totalBudget = projGroups.reduce((s, g) => s + (Number(g.budget) || 0), 0);
    const totalActual = scope === 'ALL' ? (baseProj.totalActual || curYearRow.amount) : curYearRow.amount;
    const totalProj = projGroups.length ? projGroups.reduce((s, g) => s + (Number(g.projected) || 0), 0) : totalActual;

    // 逐期評估與異常彙整
    const evalFn = typeof window.evaluateUtilityBill === 'function'
      ? window.evaluateUtilityBill
      : () => ({ days: 30, daily: 0, yoyPct: null, demandPct: null, flags: [], alertText: '正常', level: 'ok' });

    const curBillsDetailed = billsInRange
      .filter(b => String(b.billing_ym || '').startsWith(String(targetAdYear)))
      .map(b => {
        const mt = meterMap[b.meter_id];
        const ev = evalFn(b, mt, allBillsRaw);
        const u = Number(b.usage_units) || 0;
        const a = Number(b.bill_amount) || 0;
        return { ...b, _meter: mt, _eval: ev, _unitPrice: u > 0 ? (a / u) : 0 };
      })
      .sort((a, b) => String(a.billing_ym).localeCompare(String(b.billing_ym)) || String(a.meter_id).localeCompare(String(b.meter_id)));

    const anomalyBills = billsInRange
      .map(b => ({ ...b, _meter: meterMap[b.meter_id], _eval: evalFn(b, meterMap[b.meter_id], allBillsRaw) }))
      .filter(b => b._eval.level !== 'ok')
      .sort((a, b) => String(b.billing_ym).localeCompare(String(a.billing_ym)));

    const curAnomalyCount = curBillsDetailed.filter(b => b._eval.level !== 'ok').length;

    // 多錶號歷年拆解
    const meterRows = meters.map((mt, idx) => {
      const perYear = {};
      years.forEach(y => {
        const ys = billsInRange.filter(b => b.meter_id === mt.meter_id && String(b.billing_ym).startsWith(String(y)));
        perYear[y] = {
          amount: ys.reduce((s, b) => s + (Number(b.bill_amount) || 0), 0),
          units: ys.reduce((s, b) => s + (Number(b.usage_units) || 0), 0)
        };
      });
      const curAmt = perYear[targetAdYear]?.amount || 0;
      const sharePct = curYearRow.amount > 0 ? Number(((curAmt / curYearRow.amount) * 100).toFixed(1)) : 0;
      return {
        meter: mt,
        color: METER_COLORS[idx % METER_COLORS.length],
        perYear,
        curAmt,
        curUnits: perYear[targetAdYear]?.units || 0,
        sharePct
      };
    }).sort((a, b) => b.curAmt - a.curAmt);

    // ------------------------------------------------------------------------
    // 當月用電／用水評價（自動抓本年度最新已入帳月份）
    // ------------------------------------------------------------------------
    const latestMonth = curFilledMonths.length ? curFilledMonths[curFilledMonths.length - 1] : (new Date().getMonth() + 1);
    const latestCell = byYM[targetAdYear][latestMonth];
    const histYears = years.filter(y => y < targetAdYear && byYM[y][latestMonth].billCnt > 0);
    const histAvgAmt = histYears.length
      ? histYears.reduce((s, y) => s + byYM[y][latestMonth].amount, 0) / histYears.length
      : 0;
    const histAvgUnits = histYears.length
      ? histYears.reduce((s, y) => s + byYM[y][latestMonth].units, 0) / histYears.length
      : 0;
    const prevCell = prevYearRow && byYM[prevYearRow.adYear] ? byYM[prevYearRow.adYear][latestMonth] : null;
    const vsHistAmtPct = histAvgAmt > 0 ? Number((((latestCell.amount - histAvgAmt) / histAvgAmt) * 100).toFixed(1)) : null;
    const vsHistUnitPct = histAvgUnits > 0 ? Number((((latestCell.units - histAvgUnits) / histAvgUnits) * 100).toFixed(1)) : null;
    const vsPrevAmtPct = prevCell && prevCell.amount > 0 ? Number((((latestCell.amount - prevCell.amount) / prevCell.amount) * 100).toFixed(1)) : null;

    let gradeLabel = '尚無當月資料', gradeTone = 'slate', gradeSummary = '本年度尚無入帳帳單可供評價。';
    if (latestCell.billCnt > 0) {
      const refPct = vsHistUnitPct !== null ? vsHistUnitPct : (vsHistAmtPct !== null ? vsHistAmtPct : 0);
      if (refPct <= -5) {
        gradeLabel = '🟢 節能優良';
        gradeTone = 'ok';
      } else if (refPct <= 8) {
        gradeLabel = '🔵 符合歷年常態';
        gradeTone = 'info';
      } else if (refPct <= 18) {
        gradeLabel = '🟡 略高於歷年均線';
        gradeTone = 'warn';
      } else {
        gradeLabel = '🔴 顯著偏高需查核';
        gradeTone = 'danger';
      }

      const latestYmStr = `${targetAdYear}-${String(latestMonth).padStart(2, '0')}`;
      const topLatestBill = curBillsDetailed
        .filter(b => String(b.billing_ym).startsWith(latestYmStr))
        .sort((a, b) => (Number(b.bill_amount) || 0) - (Number(a.bill_amount) || 0))[0];
      const topMeterTxt = topLatestBill ? `支出最高為「${topLatestBill._meter?.meter_label || topLatestBill.meter_id}」（${fmtMoneyNtd(topLatestBill.bill_amount)}）` : '';

      let driverTxt = '';
      if (vsHistAmtPct !== null && vsHistUnitPct !== null) {
        if (vsHistAmtPct > vsHistUnitPct + 5) driverTxt = '金額增幅高於度數增幅，主因受台電電價調漲或單價上升影響。';
        else if (vsHistUnitPct > 10) driverTxt = '用電／用水度數明顯高於歷年同期均線，建議檢視高耗能設備與冷氣啟用時數。';
        else if (vsHistUnitPct < -5) driverTxt = '度數低於 111 年起歷年同期平均，節能成效良好。';
        else driverTxt = '度數與金額皆落在歷年同期合理區間。';
      }
      const sgn = v => (v > 0 ? '+' : '') + v + '%';
      const cmpTxt = (vsHistUnitPct !== null || vsHistAmtPct !== null)
        ? `，較 ${years[0] - 1911} 年起歷年同月均線：度數 ${vsHistUnitPct !== null ? sgn(vsHistUnitPct) : '—'}、金額 ${vsHistAmtPct !== null ? sgn(vsHistAmtPct) : '—'}（評價以度數為準，排除電價調整影響）`
        : '';
      gradeSummary = `${curRocYear}/${String(latestMonth).padStart(2, '0')} 實支 ${fmtMoneyNtd(latestCell.amount)}（${fmtInt(latestCell.units)} 度）${cmpTxt}。${driverTxt} ${topMeterTxt}`;
    }

    // ------------------------------------------------------------------------
    // 下個月預估 ＆ 總務注意事項預告
    // ------------------------------------------------------------------------
    const nextMonth = (latestMonth % 12) + 1;
    const nextRocYear = nextMonth === 1 ? curRocYear + 1 : curRocYear;
    const nextHistYears = years.filter(y => y < targetAdYear && byYM[y][nextMonth].billCnt > 0);
    const nextHistAvgAmt = nextHistYears.length
      ? nextHistYears.reduce((s, y) => s + byYM[y][nextMonth].amount, 0) / nextHistYears.length
      : 0;
    const nextHistPeakAmt = nextHistYears.length
      ? Math.max(...nextHistYears.map(y => byYM[y][nextMonth].amount))
      : 0;
    const nextHistPeakKw = nextHistYears.length
      ? Math.max(...nextHistYears.map(y => byYM[y][nextMonth].maxKw))
      : 0;
    const trendFactor = curYearRow.yoyAmtPct !== null ? Math.max(0.85, Math.min(1.25, 1 + curYearRow.yoyAmtPct / 100)) : 1.0;
    const nextProjectedAmt = nextHistAvgAmt > 0 ? Math.round(nextHistAvgAmt * trendFactor) : Math.round(latestCell.amount || 0);

    // 契約容量體檢
    const elecMeters = meters.filter(m => m.utility_type === '電費');
    const demandCheckups = elecMeters.map(mt => {
      const cap = Number(mt.contract_kw) || 0;
      const mBills = billsInRange.filter(b => b.meter_id === mt.meter_id && Number(b.max_demand_kw) > 0);
      const curMBills = mBills.filter(b => String(b.billing_ym).startsWith(String(targetAdYear)));
      const peakAll = mBills.length ? Math.max(...mBills.map(b => Number(b.max_demand_kw) || 0)) : 0;
      const peakCur = curMBills.length ? Math.max(...curMBills.map(b => Number(b.max_demand_kw) || 0)) : 0;
      const overCnt = cap > 0 ? mBills.filter(b => Number(b.max_demand_kw) > cap).length : 0;
      const peakPct = cap > 0 && peakAll > 0 ? Number(((peakAll / cap) * 100).toFixed(1)) : null;
      let advice = '資料不足，待補登最高需量';
      let adviceTone = 'slate';
      if (cap > 0 && peakAll > 0) {
        if (overCnt > 0) {
          const recKw = Math.ceil((peakAll * 1.05) / 5) * 5;
          advice = `⚠️ 歷年超約 ${overCnt} 期（峰值 ${peakAll}kW），建議評估調升至 ${recKw}kW 或加強尖峰卸載，避免 2～3 倍超約罰款。`;
          adviceTone = 'danger';
        } else if (peakPct !== null && peakPct < 70 && mBills.length >= 6) {
          const recKw = Math.max(20, Math.ceil((peakAll * 1.15) / 5) * 5);
          const saveKw = Math.max(0, cap - recKw);
          const estSaveYear = Math.round(saveKw * 200 * 12);
          advice = saveKw >= 5
            ? `💡 歷年峰值僅占契約 ${peakPct}%，可評估調降至 ${recKw}kW（預估年省基本電費約 ${fmtMoneyNtd(estSaveYear)}）。`
            : `✅ 契約容量配置合理（峰值占比 ${peakPct}%）。`;
          adviceTone = saveKw >= 5 ? 'warn' : 'ok';
        } else {
          advice = `✅ 契約容量配置適中（歷年最高需量 ${peakAll}kW，占比 ${peakPct}%，無超約紀錄）。`;
          adviceTone = 'ok';
        }
      }
      return { meter: mt, cap, peakAll, peakCur, peakPct, overCnt, advice, adviceTone };
    });

    // 組合下月注意事項清單
    const reminders = [getSchoolSeasonalReminder(nextMonth)];
    if (nextProjectedAmt > 0) {
      reminders.push(`預估下月（${nextRocYear}/${String(nextMonth).padStart(2, '0')}）總支出約 ${fmtMoneyNtd(nextProjectedAmt)}（111 年起同期平均 ${fmtMoneyNtd(nextHistAvgAmt)}、歷史最高 ${fmtMoneyNtd(nextHistPeakAmt)}）${nextHistPeakKw > 0 ? `，歷年同期需量峰值達 ${nextHistPeakKw} kW` : ''}。`);
    }
    const overloadMeters = demandCheckups.filter(d => d.overCnt > 0);
    if (overloadMeters.length) {
      reminders.push(`契約容量警戒：${overloadMeters.map(d => d.meter.meter_label).join('、')} 曾發生超約，請於下月尖峰時段留意冷氣與大功率設備錯峰啟用。`);
    }
    const lowPfBills = curBillsDetailed.filter(b => Number(b.power_factor) > 0 && Number(b.power_factor) < 85);
    if (lowPfBills.length) {
      reminders.push(`功率因數提醒：本年度有 ${lowPfBills.length} 期功因低於 85%，建議請水電維護廠商檢查受電室進相電容器，避免低於 80% 遭加收電費。`);
    }
    const leakBills = curBillsDetailed.filter(b => b._meter?.utility_type === '水費' && b._eval.level !== 'ok');
    if (leakBills.length) {
      reminders.push(`用水查漏提醒：本年度水錶出現 ${leakBills.length} 期異常增幅，請持續追蹤廁所水箱、中庭管線及水塔浮球閥是否仍有滲漏。`);
    }
    const budgetOver = projGroups.filter(g => g.projPct > 95);
    if (budgetOver.length) {
      reminders.push(`預算預警：${budgetOver.map(g => `${g.category}(推估${g.projPct}%)`).join('、')} 逼近或超出核定預算，請提前向會計室研議勻支或追加。`);
    }

    return {
      schoolName: getSchoolName(),
      curRocYear, targetAdYear, startAdYear, startRocYear: startAdYear - 1911,
      scope, scopeLabel: scope === 'ALL' ? '全校水電合併' : scope === 'ELEC' ? '全校電費' : scope === 'WATER' ? '全校水費' : (meterMap[scope]?.meter_label || scope),
      years, byYM, yearRows, curYearRow, prevYearRow,
      projGroups, totalBudget, totalActual, totalProj,
      meterRows, curBillsDetailed, anomalyBills, curAnomalyCount,
      latestMonth, latestCell, histAvgAmt, histAvgUnits, vsHistAmtPct, vsHistUnitPct, vsPrevAmtPct,
      gradeLabel, gradeTone, gradeSummary,
      nextMonth, nextRocYear, nextHistAvgAmt, nextHistPeakAmt, nextHistPeakKw, nextProjectedAmt,
      demandCheckups, reminders
    };
  }

  // --------------------------------------------------------------------------
  // 2. 六大高解析純向量 SVG 圖表產生器（專為 A4 橫式列印最佳化）
  // --------------------------------------------------------------------------
  function svgMonthlyOverlay(d) {
    const W = 540, H = 195, pad = { l: 54, r: 16, t: 18, b: 26 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    let maxVal = 1000;
    d.years.forEach(y => {
      for (let m = 1; m <= 12; m++) {
        if (d.byYM[y][m].amount > maxVal) maxVal = d.byYM[y][m].amount;
      }
    });
    if (d.nextProjectedAmt > maxVal) maxVal = d.nextProjectedAmt;
    maxVal = Math.ceil((maxVal * 1.12) / 10000) * 10000 || 10000;

    const xOf = m => pad.l + ((m - 1) / 11) * iw;
    const yOf = v => pad.t + ih - (Math.max(0, v) / maxVal) * ih;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = (maxVal / 4) * i;
      const y = yOf(val);
      grid += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="#E7DFD3" stroke-width="1"/>`;
      grid += `<text x="${pad.l - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#57534E">${val >= 10000 ? (val / 10000).toFixed(1) + '萬' : fmtInt(val)}</text>`;
    }
    // 夏月電價區間底色 (6–9月)
    const sx0 = xOf(6) - 10, sx1 = xOf(9) + 10;
    grid += `<rect x="${sx0.toFixed(1)}" y="${pad.t}" width="${(sx1 - sx0).toFixed(1)}" height="${ih}" fill="#FEF3C7" opacity="0.55"/>`;
    grid += `<text x="${((sx0 + sx1) / 2).toFixed(1)}" y="${pad.t + 11}" text-anchor="middle" font-size="9" font-weight="700" fill="#B45309">台電夏月高電價區 (6–9月)</text>`;

    for (let m = 1; m <= 12; m++) {
      grid += `<text x="${xOf(m).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="#44403C">${m}月</text>`;
    }

    let lines = '';
    d.yearRows.forEach(yr => {
      const isCur = yr.adYear === d.targetAdYear;
      const pts = [];
      for (let m = 1; m <= 12; m++) {
        const c = d.byYM[yr.adYear][m];
        if (c.billCnt > 0) pts.push({ m, v: c.amount });
      }
      if (!pts.length) return;
      const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.m).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ');
      lines += `<path d="${pathD}" fill="none" stroke="${isCur ? '#7C4A21' : yr.color}" stroke-width="${isCur ? 2.8 : 1.5}" ${isCur ? '' : 'stroke-dasharray="4 3"'} opacity="${isCur ? 1 : 0.85}"/>`;
      if (isCur) {
        pts.forEach(p => {
          lines += `<circle cx="${xOf(p.m).toFixed(1)}" cy="${yOf(p.v).toFixed(1)}" r="3.4" fill="#7C4A21" stroke="#fff" stroke-width="1.2"/>`;
        });
      }
    });

    // 下月預估點（若本年尚未滿 12 月）
    if (d.latestMonth < 12 && d.nextProjectedAmt > 0 && d.latestCell.billCnt > 0) {
      const nx = xOf(d.nextMonth), ny = yOf(d.nextProjectedAmt);
      const lx = xOf(d.latestMonth), ly = yOf(d.latestCell.amount);
      lines += `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#DC2626" stroke-width="2" stroke-dasharray="3 3"/>`;
      lines += `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="4.2" fill="#DC2626" stroke="#fff" stroke-width="1.3"/>`;
      lines += `<text x="${Math.min(W - 36, nx).toFixed(1)}" y="${Math.max(pad.t + 12, ny - 7).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#DC2626">預估 ${(d.nextProjectedAmt / 10000).toFixed(1)}萬</text>`;
    }

    const legend = d.yearRows.map(yr => {
      const isCur = yr.adYear === d.targetAdYear;
      return `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:8px;font-size:10px;font-weight:${isCur ? 700 : 500};color:${isCur ? '#7C4A21' : '#57534E'}"><i style="display:inline-block;width:14px;height:${isCur ? 3 : 2}px;background:${isCur ? '#7C4A21' : yr.color}"></i>${yr.rocYear}年</span>`;
    }).join('') + `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;color:#DC2626;font-weight:700"><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#DC2626"></i>下月預估</span>`;

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <div class="sec-title">① 歷年（${d.startRocYear}～${d.curRocYear}年）1–12月水電支出疊加曲線</div>
        <div>${legend}</div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:192px">${grid}${lines}</svg>
    `;
  }

  function svgBudgetBars(d) {
    const groups = d.projGroups.length ? d.projGroups : [{ category: d.scopeLabel, budget: d.totalBudget, ytdActual: d.totalActual, projected: d.totalProj, execPct: 0, projPct: 0, level: 'ok', modeLabel: '依實支統計' }];
    const rowsHtml = groups.map(g => {
      const maxPct = Math.max(115, g.projPct || 0, g.execPct || 0);
      const actW = Math.min(100, ((g.execPct || 0) / maxPct) * 100);
      const projW = Math.min(100, ((g.projPct || 0) / maxPct) * 100);
      const line100 = (100 / maxPct) * 100;
      const barCol = g.level === 'red' ? '#DC2626' : g.level === 'amber' ? '#D97706' : '#0D9488';
      return `
        <div style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px">
            <strong style="color:#1C1917">${escHtml(g.category)}</strong>
            <span class="num" style="color:#44403C">實支 <strong>${fmtMoneyNtd(g.ytdActual)}</strong>（${g.execPct}%）｜推估全年 <strong style="color:${barCol}">${fmtMoneyNtd(g.projected)}（${g.projPct}%）</strong></span>
          </div>
          <div style="position:relative;height:14px;background:#F3ECE2;border-radius:7px;overflow:hidden;border:1px solid #E7DFD3">
            <div style="position:absolute;left:0;top:0;bottom:0;width:${projW.toFixed(1)}%;background:${barCol};opacity:0.26"></div>
            <div style="position:absolute;left:0;top:0;bottom:0;width:${actW.toFixed(1)}%;background:${barCol};border-radius:7px"></div>
            ${g.budget > 0 ? `<div style="position:absolute;left:${line100.toFixed(1)}%;top:0;bottom:0;width:2px;background:#DC2626" title="100%預算線"></div>` : ''}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:9.5px;color:#57534E;margin-top:2px">
            <span>核定預算：${g.budget > 0 ? fmtMoneyNtd(g.budget) : '未設定'}</span>
            <span>${escHtml(g.modeLabel || '')}</span>
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="sec-title" style="margin-bottom:8px">② 各專款預算執行率與全年季節推估（紅線＝100%核定預算）</div>
      ${rowsHtml}
    `;
  }

  function svgYearlyCombo(d) {
    const W = 520, H = 200, pad = { l: 52, r: 46, t: 24, b: 28 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const rows = d.yearRows;
    const maxAmt = Math.max(10000, ...rows.map(r => r.amount)) * 1.15;
    const maxPrice = Math.max(4, ...rows.map(r => r.avgElecPrice)) * 1.2;

    const slotW = iw / Math.max(1, rows.length);
    const barW = Math.min(34, slotW * 0.44);
    const yAmt = v => pad.t + ih - (v / maxAmt) * ih;
    const yPr = v => pad.t + ih - (v / maxPrice) * ih;

    let svg = '';
    for (let i = 0; i <= 4; i++) {
      const v = (maxAmt / 4) * i;
      const y = yAmt(v);
      svg += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="#E7DFD3"/>`;
      svg += `<text x="${pad.l - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="#57534E">${(v / 10000).toFixed(0)}萬</text>`;
      const pv = (maxPrice / 4) * i;
      svg += `<text x="${W - pad.r + 6}" y="${(y + 3).toFixed(1)}" text-anchor="start" font-size="9.5" fill="#B45309">${pv.toFixed(1)}元</text>`;
    }

    const pricePts = [];
    rows.forEach((r, i) => {
      const cx = pad.l + slotW * (i + 0.5);
      const y = yAmt(r.amount);
      const bh = pad.t + ih - y;
      const isCur = r.adYear === d.targetAdYear;
      svg += `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, bh).toFixed(1)}" rx="3" fill="${isCur ? '#7C4A21' : '#0D9488'}" opacity="${isCur ? 0.95 : 0.72}"/>`;
      svg += `<text x="${cx.toFixed(1)}" y="${Math.max(pad.t + 9, y - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#1C1917">${(r.amount / 10000).toFixed(1)}萬</text>`;
      svg += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" font-weight="${isCur ? 700 : 500}" fill="#1C1917">${r.rocYear}年</text>`;
      if (r.avgElecPrice > 0) pricePts.push({ cx, y: yPr(r.avgElecPrice), v: r.avgElecPrice });
    });

    if (pricePts.length >= 2) {
      svg += `<path d="${pricePts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.cx.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="#D97706" stroke-width="2.4"/>`;
    }
    pricePts.forEach(p => {
      svg += `<circle cx="${p.cx.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="#D97706" stroke="#fff" stroke-width="1.2"/>`;
      svg += `<text x="${p.cx.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="middle" font-size="8.8" font-weight="700" fill="#B45309">${p.v.toFixed(2)}</text>`;
    });

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <div class="sec-title">③ 歷年總支出（長條）vs 平均單價（橘線 元/度）— 拆解「量增」或「漲價」</div>
        <span style="font-size:9.5px;color:#57534E">左軸：年度總金額｜右軸：平均元/度</span>
      </div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:200px">${svg}</svg>
    `;
  }

  function svgMeterDonut(d) {
    const active = d.meterRows.filter(r => r.curAmt > 0);
    const total = active.reduce((s, r) => s + r.curAmt, 0) || 1;
    const R = 58, r = 34, cx = 74, cy = 74;
    let acc = -Math.PI / 2;
    let paths = '';
    active.forEach(row => {
      const ang = (row.curAmt / total) * Math.PI * 2;
      const x1 = cx + R * Math.cos(acc), y1 = cy + R * Math.sin(acc);
      const x2 = cx + R * Math.cos(acc + ang), y2 = cy + R * Math.sin(acc + ang);
      const ix1 = cx + r * Math.cos(acc + ang), iy1 = cy + r * Math.sin(acc + ang);
      const ix2 = cx + r * Math.cos(acc), iy2 = cy + r * Math.sin(acc);
      const lg = ang > Math.PI ? 1 : 0;
      if (active.length === 1) {
        paths += `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${row.color}" stroke-width="${R - r}"/>`;
      } else {
        paths += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${R},${R} 0 ${lg},1 ${x2.toFixed(1)},${y2.toFixed(1)} L${ix1.toFixed(1)},${iy1.toFixed(1)} A${r},${r} 0 ${lg},0 ${ix2.toFixed(1)},${iy2.toFixed(1)} Z" fill="${row.color}" stroke="#fff" stroke-width="1.2"/>`;
      }
      acc += ang;
    });
    const legendRows = d.meterRows.map(row => `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:10.5px;padding:3px 0;border-bottom:1px dashed #EFE8DD">
        <span style="display:inline-flex;align-items:center;gap:5px"><i style="width:9px;height:9px;border-radius:2px;background:${row.color};display:inline-block"></i><strong>${escHtml(row.meter.meter_label)}</strong></span>
        <span class="num">${fmtMoneyNtd(row.curAmt)}（<strong>${row.sharePct}%</strong>）</span>
      </div>
    `).join('');

    return `
      <div class="sec-title" style="margin-bottom:6px">④ ${d.curRocYear} 年度各錶號支出占比結構</div>
      <div style="display:flex;align-items:center;gap:14px">
        <svg viewBox="0 0 148 148" width="146" height="146" style="flex-shrink:0">
          ${paths || `<circle cx="${cx}" cy="${cy}" r="46" fill="none" stroke="#E7DFD3" stroke-width="24"/>`}
          <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="9.5" fill="#57534E">${d.curRocYear}年合計</text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#1C1917">${(d.curYearRow.amount / 10000).toFixed(1)}萬</text>
        </svg>
        <div style="flex:1;min-width:0">${legendRows || '<div style="font-size:11px;color:#57534E">尚無本年度分錶資料</div>'}</div>
      </div>
    `;
  }

  function svgDemandChart(d) {
    const W = 520, H = 175, pad = { l: 46, r: 16, t: 18, b: 26 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const primary = d.demandCheckups.slice().sort((a, b) => b.cap - a.cap)[0];
    const cap = primary ? primary.cap : 0;
    const maxKw = Math.max(cap * 1.18, 50, ...d.years.flatMap(y => Array.from({ length: 12 }, (_, i) => d.byYM[y][i + 1].maxKw)));
    const xOf = m => pad.l + ((m - 1) / 11) * iw;
    const yOf = v => pad.t + ih - (Math.max(0, v) / maxKw) * ih;

    let svg = '';
    for (let i = 0; i <= 4; i++) {
      const v = (maxKw / 4) * i;
      const y = yOf(v);
      svg += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="#E7DFD3"/>`;
      svg += `<text x="${pad.l - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#57534E">${Math.round(v)}kW</text>`;
    }
    if (cap > 0) {
      const y100 = yOf(cap), y75 = yOf(cap * 0.75);
      svg += `<line x1="${pad.l}" y1="${y100.toFixed(1)}" x2="${W - pad.r}" y2="${y100.toFixed(1)}" stroke="#DC2626" stroke-width="1.6" stroke-dasharray="5 3"/>`;
      svg += `<text x="${W - pad.r - 2}" y="${(y100 - 4).toFixed(1)}" text-anchor="end" font-size="9" font-weight="700" fill="#DC2626">100% 契約容量 (${cap}kW)</text>`;
      svg += `<line x1="${pad.l}" y1="${y75.toFixed(1)}" x2="${W - pad.r}" y2="${y75.toFixed(1)}" stroke="#D97706" stroke-width="1.2" stroke-dasharray="3 3"/>`;
      svg += `<text x="${W - pad.r - 2}" y="${(y75 - 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#B45309">75% 偏低參考線</text>`;
    }
    for (let m = 1; m <= 12; m++) {
      svg += `<text x="${xOf(m).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="#44403C">${m}月</text>`;
    }
    d.yearRows.forEach(yr => {
      const isCur = yr.adYear === d.targetAdYear;
      const pts = [];
      for (let m = 1; m <= 12; m++) {
        const kw = d.byYM[yr.adYear][m].maxKw;
        if (kw > 0) pts.push({ m, v: kw });
      }
      if (!pts.length) return;
      svg += `<path d="${pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.m).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="${isCur ? '#DC2626' : yr.color}" stroke-width="${isCur ? 2.4 : 1.3}" ${isCur ? '' : 'stroke-dasharray="4 3"'}/>`;
      if (isCur) pts.forEach(p => { svg += `<circle cx="${xOf(p.m).toFixed(1)}" cy="${yOf(p.v).toFixed(1)}" r="3" fill="#DC2626"/>`; });
    });

    return `
      <div class="sec-title" style="margin-bottom:4px">⑤ 歷年每月最高需量 (kW) vs 台電契約容量體檢線</div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:175px">${svg}</svg>
    `;
  }

  function svgPowerFactorChart(d) {
    const W = 470, H = 148, pad = { l: 42, r: 14, t: 16, b: 24 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const minP = 70, maxP = 102;
    const xOf = m => pad.l + ((m - 1) / 11) * iw;
    const yOf = v => pad.t + ih - ((Math.max(minP, Math.min(maxP, v)) - minP) / (maxP - minP)) * ih;

    let svg = '';
    // 95–100% 折減獎勵區
    svg += `<rect x="${pad.l}" y="${yOf(100).toFixed(1)}" width="${iw}" height="${(yOf(95) - yOf(100)).toFixed(1)}" fill="#ECFDF5"/>`;
    // 80% 罰款紅線
    const y80 = yOf(80);
    svg += `<line x1="${pad.l}" y1="${y80.toFixed(1)}" x2="${W - pad.r}" y2="${y80.toFixed(1)}" stroke="#DC2626" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    svg += `<text x="${W - pad.r - 2}" y="${(y80 - 3).toFixed(1)}" text-anchor="end" font-size="8.8" font-weight="700" fill="#DC2626">80% 罰款門檻（高於 80% 享台電折減）</text>`;

    [75, 80, 90, 100].forEach(v => {
      const y = yOf(v);
      svg += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="#E7DFD3" stroke-width="0.8"/>`;
      svg += `<text x="${pad.l - 5}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#57534E">${v}%</text>`;
    });
    for (let m = 1; m <= 12; m++) {
      svg += `<text x="${xOf(m).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="9" fill="#44403C">${m}月</text>`;
    }

    const curPts = [];
    for (let m = 1; m <= 12; m++) {
      const c = d.byYM[d.targetAdYear][m];
      if (c.pfCnt > 0) curPts.push({ m, v: c.pfSum / c.pfCnt });
    }
    if (curPts.length) {
      svg += `<path d="${curPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.m).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="#0D9488" stroke-width="2.4"/>`;
      curPts.forEach(p => {
        const col = p.v < 80 ? '#DC2626' : '#0D9488';
        svg += `<circle cx="${xOf(p.m).toFixed(1)}" cy="${yOf(p.v).toFixed(1)}" r="3.4" fill="${col}" stroke="#fff" stroke-width="1.1"/>`;
        svg += `<text x="${xOf(p.m).toFixed(1)}" y="${(yOf(p.v) - 6).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${col}">${p.v.toFixed(0)}%</text>`;
      });
    } else {
      svg += `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="10.5" fill="#78716C">本年度尚無功率因數登錄紀錄</text>`;
    }

    return `
      <div class="sec-title" style="margin-bottom:4px">⑥ ${d.curRocYear} 年度功率因數 (%) 走勢與 80% 罰款門檻</div>
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:148px">${svg}</svg>
    `;
  }

  // --------------------------------------------------------------------------
  // 3. 產製完整 A4 橫式獨立列印 HTML（4 頁結構）
  // --------------------------------------------------------------------------
  function buildReportDocumentHTML(d, opts = {}) {
    const pages = opts.pages || { p1: true, p2: true, p3: true, p4: true };
    const showSignoff = opts.showSignoff !== false;
    const budgetGap = d.totalBudget > 0 ? (d.totalBudget - d.totalProj) : null;

    const headerBar = (subTitle, pageLabel) => `
      <div class="rpt-hdr">
        <div>
          <div class="rpt-sub">${escHtml(d.schoolName)} ｜ 水電費歷年分析與預算控管報告（基準：民國 ${d.startRocYear} 年班班有冷氣起）</div>
          <h1>民國 ${d.curRocYear} 年度・${escHtml(subTitle)}</h1>
        </div>
        <div class="rpt-meta">
          <div>範圍：<strong>${escHtml(d.scopeLabel)}</strong> ｜ ${pageLabel}</div>
          <div>產製日期：${todayRocFull()}</div>
        </div>
      </div>
    `;

    const toneColors = {
      ok: { bg: '#ECFDF5', bd: '#A7F3D0', fg: '#047857' },
      info: { bg: '#F0F9FF', bd: '#BAE6FD', fg: '#0369A1' },
      warn: { bg: '#FFFBEB', bd: '#FDE68A', fg: '#B45309' },
      danger: { bg: '#FEF2F2', bd: '#FECACA', fg: '#DC2626' },
      slate: { bg: '#F8FAFC', bd: '#E2E8F0', fg: '#475569' }
    };
    const gt = toneColors[d.gradeTone] || toneColors.slate;

    const page1 = pages.p1 ? `
      <section class="report-page">
        ${headerBar('年度執行總覽、當月評價 ＆ 下月預告', '第 1 頁')}
        <div class="kpi-row">
          <div class="kpi-card">
            <div class="kpi-lbl">${d.curRocYear} 年累計實支（${d.curYearRow.monthsWithData} 個月）</div>
            <div class="kpi-val num">${fmtMoneyNtd(d.totalActual)}</div>
            <div class="kpi-sub">較去年${escHtml(d.curYearRow.yoyBasis || '')}：<strong>${d.curYearRow.yoyAmtPct !== null ? (d.curYearRow.yoyAmtPct > 0 ? '+' : '') + d.curYearRow.yoyAmtPct + '%' : '尚無同期'}</strong></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-lbl">累計總度數 ＆ 平均單價</div>
            <div class="kpi-val num">${fmtInt(d.curYearRow.units)} <small>度</small></div>
            <div class="kpi-sub">平均單價：<strong>${d.curYearRow.avgElecPrice > 0 ? d.curYearRow.avgElecPrice.toFixed(2) + ' 元/度' : '-'}</strong></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-lbl">全年季節推估總支出</div>
            <div class="kpi-val num" style="color:${budgetGap !== null && budgetGap < 0 ? '#DC2626' : '#047857'}">${fmtMoneyNtd(d.totalProj)}</div>
            <div class="kpi-sub">${budgetGap !== null ? (budgetGap >= 0 ? `預估結餘 ${fmtMoneyNtd(budgetGap)}` : `預估缺口 ${fmtMoneyNtd(-budgetGap)}`) : '核定預算未設定'}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-lbl">本年度異常警訊（超約／漏水／功因）</div>
            <div class="kpi-val num" style="color:${d.curAnomalyCount > 0 ? '#DC2626' : '#047857'}">${d.curAnomalyCount} <small>筆</small></div>
            <div class="kpi-sub">含歷年累計異常 ${d.anomalyBills.length} 筆</div>
          </div>
        </div>

        <div class="two-col" style="margin-bottom:10px">
          <div class="box" style="background:${gt.bg};border-color:${gt.bd}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <div class="sec-title" style="color:${gt.fg}">📋 最新月份用電／用水評價（${d.curRocYear}/${String(d.latestMonth).padStart(2, '0')}）</div>
              <span style="padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:800;background:#fff;color:${gt.fg};border:1px solid ${gt.bd}">${d.gradeLabel}</span>
            </div>
            <p style="margin:0;font-size:11px;line-height:1.55;color:#1C1917">${escHtml(d.gradeSummary)}</p>
          </div>
          <div class="box" style="background:#FFFDF7;border-color:#FDE68A">
            <div class="sec-title" style="color:#92400E;margin-bottom:4px">🔔 用電提醒 ＆ 下月（${d.nextRocYear}/${String(d.nextMonth).padStart(2, '0')}）注意事項預告</div>
            <ul style="margin:0;padding-left:16px;font-size:10.8px;line-height:1.5;color:#1C1917">
              ${d.reminders.slice(0, 4).map(r => `<li>${escHtml(r)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="two-col-wide">
          <div class="box">${svgMonthlyOverlay(d)}</div>
          <div class="box">${svgBudgetBars(d)}</div>
        </div>
      </section>
    ` : '';

    const page2 = pages.p2 ? `
      <section class="report-page">
        ${headerBar('跨年度趨勢（111 年起）＆ 多錶號耗能結構', '第 2 頁')}
        <div class="two-col-wide" style="margin-bottom:10px">
          <div class="box">${svgYearlyCombo(d)}</div>
          <div class="box">${svgMeterDonut(d)}</div>
        </div>
        <div class="two-col">
          <div class="box">
            <div class="sec-title" style="margin-bottom:5px">📅 111 年（2022）起歷年水電總量與單價對照表</div>
            <table class="rpt-tbl">
              <thead><tr><th>民國年度</th><th>入帳月數</th><th>總度數</th><th>總金額(元)</th><th>平均元/度</th><th>金額 YoY</th><th>度數 YoY</th></tr></thead>
              <tbody>
                ${d.yearRows.map(yr => `
                  <tr ${yr.adYear === d.targetAdYear ? 'style="background:#FFF8EE;font-weight:700"' : ''}>
                    <td class="c">${yr.rocYear} 年</td>
                    <td class="c num">${yr.monthsWithData} 月</td>
                    <td class="r num">${fmtInt(yr.units)}</td>
                    <td class="r num">${fmtInt(yr.amount)}</td>
                    <td class="r num">${yr.avgElecPrice > 0 ? yr.avgElecPrice.toFixed(2) : '-'}</td>
                    <td class="c num">${yr.yoyAmtPct !== null ? (yr.yoyAmtPct > 0 ? '+' : '') + yr.yoyAmtPct + '%' : '-'}</td>
                    <td class="c num">${yr.yoyUnitPct !== null ? (yr.yoyUnitPct > 0 ? '+' : '') + yr.yoyUnitPct + '%' : '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="box">
            <div class="sec-title" style="margin-bottom:5px">🔌 各錶號歷年支出比較表（元）</div>
            <table class="rpt-tbl">
              <thead><tr><th>錶號用途</th><th>類型</th>${d.years.map(y => `<th>${y - 1911}年</th>`).join('')}<th>本年占比</th></tr></thead>
              <tbody>
                ${d.meterRows.map(row => `
                  <tr>
                    <td><strong>${escHtml(row.meter.meter_label)}</strong></td>
                    <td class="c">${escHtml(row.meter.utility_type)}</td>
                    ${d.years.map(y => `<td class="r num">${row.perYear[y]?.amount ? fmtInt(row.perYear[y].amount) : '-'}</td>`).join('')}
                    <td class="c num"><strong>${row.sharePct}%</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    ` : '';

    const page3 = pages.p3 ? `
      <section class="report-page">
        ${headerBar('台電契約容量體檢、功率因數 ＆ 異常查修追蹤', '第 3 頁')}
        <div class="two-col" style="margin-bottom:10px">
          <div class="box">${svgDemandChart(d)}</div>
          <div class="box">${svgPowerFactorChart(d)}</div>
        </div>
        <div class="two-col">
          <div class="box">
            <div class="sec-title" style="margin-bottom:5px">⚡ 各電錶契約容量體檢與優化建議</div>
            <table class="rpt-tbl">
              <thead><tr><th>電錶用途</th><th>契約(kW)</th><th>歷年峰值</th><th>占比</th><th>體檢與節費建議</th></tr></thead>
              <tbody>
                ${d.demandCheckups.length ? d.demandCheckups.map(c => `
                  <tr>
                    <td><strong>${escHtml(c.meter.meter_label)}</strong></td>
                    <td class="r num">${c.cap || '-'}</td>
                    <td class="r num">${c.peakAll || '-'}</td>
                    <td class="c num">${c.peakPct !== null ? c.peakPct + '%' : '-'}</td>
                    <td style="font-size:10px;line-height:1.4">${escHtml(c.advice)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="5" class="c">無電錶資料</td></tr>'}
              </tbody>
            </table>
          </div>
          <div class="box">
            <div class="sec-title" style="margin-bottom:5px">🚨 異常突波／疑似漏水／超約查修追蹤（近 12 筆）</div>
            <table class="rpt-tbl">
              <thead><tr><th>民國年月</th><th>錶號用途</th><th>金額(元)</th><th>異常警訊</th><th>處理與核銷</th></tr></thead>
              <tbody>
                ${d.anomalyBills.length ? d.anomalyBills.slice(0, 10).map(b => `
                  <tr>
                    <td class="c num">${fmtRocYm(b.billing_ym)}</td>
                    <td>${escHtml(b._meter?.meter_label || b.meter_id)}</td>
                    <td class="r num">${fmtInt(b.bill_amount)}</td>
                    <td style="color:#DC2626;font-weight:700;font-size:10px">${escHtml(b._eval.alertText)}</td>
                    <td style="font-size:10px">${escHtml(b.paid_status || '')}${b.handling_note ? '｜' + escHtml(b.handling_note) : ''}</td>
                  </tr>
                `).join('') : '<tr><td colspan="5" class="c" style="color:#047857;font-weight:700">✅ 歷年資料均無異常警訊</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    ` : '';

    const summerTotal = d.curYearRow.summerElec + d.curYearRow.nonSummerElec;
    const summerPct = summerTotal > 0 ? ((d.curYearRow.summerElec / summerTotal) * 100).toFixed(1) : '0.0';
    const page4 = pages.p4 ? `
      <section class="report-page">
        ${headerBar('節能減碳指標 ＆ 本年度逐期核銷明細總表', '第 4 頁')}
        <div class="box" style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:14px;background:#F5FAF8;border-color:#A7F3D0">
          <div style="font-size:11px;line-height:1.5">
            <strong style="color:#047857">🌿 校園淨零減碳估算（經濟部能源署排碳係數）</strong>：
            ${d.curRocYear} 年累計碳排約 <strong class="num">${d.curYearRow.carbonTons.toFixed(2)} tCO₂e</strong>
            ${d.prevYearRow ? `（${d.prevYearRow.rocYear} 年全年 ${d.prevYearRow.carbonTons.toFixed(2)} tCO₂e）` : ''}
            ｜夏月冷氣期（5–10月）用電占比 <strong class="num">${summerPct}%</strong>（${fmtInt(d.curYearRow.summerElec)} 度 vs 非夏月 ${fmtInt(d.curYearRow.nonSummerElec)} 度）。
          </div>
        </div>

        <div class="box" style="margin-bottom:10px">
          <div class="sec-title" style="margin-bottom:5px">📑 民國 ${d.curRocYear} 年度各錶號逐期明細表（共 ${d.curBillsDetailed.length} 筆）</div>
          <table class="rpt-tbl">
            <thead>
              <tr><th>民國年月</th><th>類別／錶號用途</th><th>度數（日均）</th><th>平均元/度</th><th>同期 YoY</th><th>實付金額</th><th>需量／功因</th><th>異常判斷</th><th>核銷與備註</th></tr>
            </thead>
            <tbody>
              ${d.curBillsDetailed.length ? d.curBillsDetailed.map(b => `
                <tr>
                  <td class="c num">${fmtRocYm(b.billing_ym)}</td>
                  <td>[${escHtml(b._meter?.utility_type || '')}] ${escHtml(b._meter?.meter_label || b.meter_id)}</td>
                  <td class="r num">${fmtInt(b.usage_units)} (${b._eval.daily})</td>
                  <td class="r num">${b._unitPrice > 0 ? b._unitPrice.toFixed(2) : '-'}</td>
                  <td class="c num">${b._eval.yoyPct !== null ? (b._eval.yoyPct > 0 ? '+' : '') + b._eval.yoyPct + '%' : '-'}</td>
                  <td class="r num"><strong>${fmtInt(b.bill_amount)}</strong></td>
                  <td class="c num">${b._meter?.utility_type === '電費' ? `${b.max_demand_kw || '-'}kW / ${b.power_factor || '-'}%` : '-'}</td>
                  <td style="font-weight:700;color:${b._eval.level === 'red' ? '#DC2626' : b._eval.level === 'amber' ? '#B45309' : '#047857'}">${escHtml(b._eval.alertText)}</td>
                  <td>${escHtml(b.paid_status || '')}${b.handling_note ? '｜' + escHtml(b.handling_note) : ''}</td>
                </tr>
              `).join('') : '<tr><td colspan="9" class="c">本年度尚無入帳明細</td></tr>'}
            </tbody>
          </table>
        </div>

        ${showSignoff ? `
          <div class="signoff-grid">
            <div><span>承辦人</span></div>
            <div><span>事務組長</span></div>
            <div><span>總務主任</span></div>
            <div><span>會計主任</span></div>
            <div><span>校　　長</span></div>
          </div>
        ` : ''}
      </section>
    ` : '';

    return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<title>${escHtml(d.schoolName)} 民國${d.curRocYear}年度水電費歷年分析報表（A4橫式）</title>
<style>
  @page { size: A4 landscape; margin: 9mm 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif; background: #E7E5E4; color: #1C1917; font-size: 11px; }
  .num { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
  .no-print-bar {
    position: sticky; top: 0; z-index: 50; background: #1C1917; color: #fff;
    padding: 10px 18px; display: flex; justify-content: space-between; align-items: center; gap: 12px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
  .no-print-bar button {
    border: 0; border-radius: 8px; padding: 7px 14px; font-weight: 700; font-size: 13px; cursor: pointer;
  }
  .btn-print-go { background: #0D9488; color: #fff; }
  .btn-print-close { background: #44403C; color: #E7E5E4; }
  .report-page {
    width: 277mm; min-height: 190mm; margin: 12px auto; padding: 10mm 11mm;
    background: #FFFFFF; box-shadow: 0 6px 20px rgba(0,0,0,0.12); page-break-after: always;
  }
  .report-page:last-of-type { page-break-after: auto; }
  .rpt-hdr {
    display: flex; justify-content: space-between; align-items: flex-end;
    border-bottom: 2.5px solid #7C4A21; padding-bottom: 6px; margin-bottom: 10px;
  }
  .rpt-hdr h1 { margin: 2px 0 0; font-size: 17px; color: #1C1917; }
  .rpt-sub { font-size: 11px; color: #57534E; font-weight: 600; }
  .rpt-meta { text-align: right; font-size: 10.5px; color: #57534E; line-height: 1.45; }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
  .kpi-card { background: #FBF8F3; border: 1px solid #E7DFD3; border-top: 3px solid #7C4A21; border-radius: 8px; padding: 7px 10px; }
  .kpi-lbl { font-size: 10.5px; color: #57534E; font-weight: 600; }
  .kpi-val { font-size: 18px; font-weight: 800; color: #1C1917; margin: 2px 0; }
  .kpi-val small { font-size: 11px; font-weight: 600; }
  .kpi-sub { font-size: 10px; color: #57534E; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .two-col-wide { display: grid; grid-template-columns: 1.35fr 1fr; gap: 10px; }
  .box { background: #fff; border: 1px solid #E7DFD3; border-radius: 8px; padding: 8px 10px; }
  .sec-title { font-size: 12px; font-weight: 800; color: #7C4A21; }
  .rpt-tbl { width: 100%; border-collapse: collapse; font-size: 10.2px; }
  .rpt-tbl th { background: #F5EFE6; color: #1C1917; font-weight: 700; border: 1px solid #D6CBB9; padding: 4px 5px; text-align: center; }
  .rpt-tbl td { border: 1px solid #E7DFD3; padding: 3.5px 5px; }
  .rpt-tbl .c { text-align: center; }
  .rpt-tbl .r { text-align: right; }
  .signoff-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 12px; }
  .signoff-grid > div { border: 1px solid #D6CBB9; border-radius: 6px; height: 52px; padding: 4px 8px; font-size: 10.5px; color: #57534E; background: #FBF8F3; }
  @media print {
    body { background: #fff; }
    html body > .no-print-bar { display: none; }
    .report-page { width: 100%; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
  }
</style>
</head>
<body>
  <div class="no-print-bar">
    <div><strong>📊 A4 橫式水電費歷年分析報表預覽</strong>（建議於列印視窗勾選「背景圖形」並選擇「另存為 PDF」）</div>
    <div style="display:flex;gap:8px">
      <button type="button" class="btn-print-go" onclick="window.print()">🖨️ 列印 ／ 另存 PDF</button>
      <button type="button" class="btn-print-close" onclick="window.close()">✕ 關閉</button>
    </div>
  </div>
  ${page1}${page2}${page3}${page4}
</body>
</html>`;
  }

  function launchUtilitiesReportWindow(opts) {
    const data = buildUtilitiesReportData(opts);
    const html = buildReportDocumentHTML(data, opts);
    const w = window.open('', '_blank', 'width=1220,height=840');
    if (w && w.document) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      return { ok: true, mode: 'window', data };
    }
    // 備援：若瀏覽器阻擋彈出視窗，改以隱藏 iframe 乾淨列印（絕不截圖主畫面）
    let frame = document.getElementById('ga-util-print-frame');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'ga-util-print-frame';
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
      document.body.appendChild(frame);
    }
    const fDoc = frame.contentDocument || frame.contentWindow.document;
    fDoc.open();
    fDoc.write(html);
    fDoc.close();
    setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); }, 250);
    return { ok: true, mode: 'iframe', data };
  }

  // --------------------------------------------------------------------------
  // 4. 輸出設定彈窗（綁定至 printUtilitiesPDF）
  // --------------------------------------------------------------------------
  function openUtilitiesReportModal() {
    const curRoc = getCurRocYear();
    const meters = (getTables().Utilities_Meters || [])
      .filter(m => m.is_active !== false);
    const bills = getTables().Utilities_Bills || [];
    const rocYears = [...new Set([
      curRoc,
      ...bills.map(b => parseInt(String(b.billing_ym || '').slice(0, 4), 10) - 1911).filter(y => y >= 105 && y <= 130)
    ])].sort((a, b) => b - a);

    if (typeof window.openModal !== 'function') {
      launchUtilitiesReportWindow({ rocYear: curRoc, historyRange: '2022', scope: 'ALL' });
      return;
    }

    window.openModal('📊 水電費歷年分析報表（A4 橫式向量 PDF）', `
      <div class="gate-banner amber" style="margin-bottom:12px;font-size:13.5px">
        ✨ 採用<strong>獨立 A4 橫式排版 ＋ 純向量 SVG 圖表</strong>（非網頁截圖），整合民國 111 年（2022 班班有冷氣完成）起歷年數據、當月評價、預算預估與下月注意事項。
      </div>
      <div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:10px;margin-bottom:12px">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700">
          基準民國年度
          <select id="urpt-year" style="padding:7px 8px;border:1px solid var(--border-strong);border-radius:8px">
            ${rocYears.map(y => `<option value="${y}" ${y === curRoc ? 'selected' : ''}>民國 ${y} 年</option>`).join('')}
          </select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700">
          歷年對照起算基準
          <select id="urpt-range" style="padding:7px 8px;border:1px solid var(--border-strong);border-radius:8px">
            <option value="2022" selected>111年（2022 班班有冷氣起）</option>
            <option value="3y">近 3 個年度</option>
            <option value="all">全部歷史年度</option>
          </select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:700">
          水電／錶號範圍
          <select id="urpt-scope" style="padding:7px 8px;border:1px solid var(--border-strong);border-radius:8px">
            <option value="ALL" selected>全校水電合併</option>
            <option value="ELEC">僅全校電費</option>
            <option value="WATER">僅全校水費</option>
            ${meters.map(m => `<option value="${escHtml(m.meter_id)}">[${escHtml(m.utility_type)}] ${escHtml(m.meter_label)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div style="font-size:13.5px;font-weight:800;color:var(--brand-primary);margin-bottom:6px">📑 勾選輸出頁面（A4 橫式自動分頁）</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;font-size:13px">
        <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer">
          <input type="checkbox" id="urpt-p1" checked style="width:16px;height:16px"> <span><strong>第 1 頁</strong>：總覽、當月評價、預算推估 ＆ 下月預告</span>
        </label>
        <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer">
          <input type="checkbox" id="urpt-p2" checked style="width:16px;height:16px"> <span><strong>第 2 頁</strong>：111 年起跨年趨勢（量/價拆解）＆ 錶號占比</span>
        </label>
        <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer">
          <input type="checkbox" id="urpt-p3" checked style="width:16px;height:16px"> <span><strong>第 3 頁</strong>：契約容量體檢、功率因數 ＆ 異常追蹤</span>
        </label>
        <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;cursor:pointer">
          <input type="checkbox" id="urpt-p4" checked style="width:16px;height:16px"> <span><strong>第 4 頁</strong>：減碳指標 ＆ 本年度民國年月逐期明細</span>
        </label>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-secondary);cursor:pointer">
        <input type="checkbox" id="urpt-signoff" checked style="width:16px;height:16px"> <span>第 4 頁底部附公文簽核欄（承辦人／事務組長／總務主任／會計主任／校長）</span>
      </label>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" onclick="window.GA_UTIL_REPORT.submitFromModal()">🖨️ 開啟 A4 橫式報表預覽（另存 PDF）</button>
    `);
  }

  function submitFromModal() {
    const opts = {
      rocYear: Number(document.getElementById('urpt-year')?.value) || (new Date().getFullYear() - 1911),
      historyRange: document.getElementById('urpt-range')?.value || '2022',
      scope: document.getElementById('urpt-scope')?.value || 'ALL',
      pages: {
        p1: document.getElementById('urpt-p1')?.checked !== false,
        p2: document.getElementById('urpt-p2')?.checked !== false,
        p3: document.getElementById('urpt-p3')?.checked !== false,
        p4: document.getElementById('urpt-p4')?.checked !== false
      },
      showSignoff: document.getElementById('urpt-signoff')?.checked !== false
    };
    if (typeof window.closeModal === 'function') window.closeModal();
    launchUtilitiesReportWindow(opts);
  }

  // --------------------------------------------------------------------------
  // 5. 互動式「年度溫室氣體碳盤查與四省節能」頁籤引擎（P1-2b）
  // --------------------------------------------------------------------------
  function injectCarbonTabStyles() {
    if (typeof document === 'undefined' || !document.head || document.getElementById('ga-util-carbon-styles')) return;
    const st = document.createElement('style');
    st.id = 'ga-util-carbon-styles';
    st.textContent = `
@layer modules {
  .urpt-ghg-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }
  .urpt-ghg-kpis {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  .urpt-ghg-kpi {
    background: var(--bg-surface, #FFFFFF);
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-top: 4px solid var(--brand-primary, #7C4A21);
    border-radius: 12px;
    padding: 9px 12px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .urpt-ghg-kpi.tone-ok { border-top-color: var(--status-ok, #047857); }
  .urpt-ghg-kpi.tone-warn { border-top-color: var(--status-warn, #B45309); }
  .urpt-ghg-kpi.tone-danger { border-top-color: var(--status-danger, #DC2626); }
  .urpt-ghg-kpi.tone-info { border-top-color: var(--brand-accent, #0D9488); }
  .urpt-ghg-kpi-lbl {
    font-size: 13px;
    font-weight: 700;
    color: var(--text-muted, #57534E);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .urpt-ghg-kpi-val {
    font-size: 23px;
    font-weight: 800;
    color: var(--text-primary, #1C1917);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }
  .urpt-ghg-kpi-val small {
    font-size: 13px;
    font-weight: 700;
    color: var(--text-secondary, #44403C);
  }
  .urpt-ghg-kpi-sub {
    font-size: 12.5px;
    color: var(--text-secondary, #44403C);
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }
  .urpt-ghg-split {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr);
    gap: 10px;
    overflow: hidden;
  }
  .urpt-ghg-pane {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: var(--bg-surface, #FFFFFF);
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 12px;
    overflow: hidden;
  }
  .urpt-ghg-pane-hd {
    flex: 0 0 auto;
    padding: 8px 12px;
    background: var(--bg-subtle, #FAF6F0);
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .urpt-ghg-pane-hd h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
  }
  .urpt-ghg-pane-bd {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .urpt-ghg-summer-bar {
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-subtle, #FAF6F0);
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
  }
  .urpt-ghg-meter-track {
    height: 10px;
    border-radius: 999px;
    background: #CBD5E1;
    overflow: hidden;
    display: flex;
  }
  .urpt-ghg-meter-summer {
    background: #D97706;
    height: 100%;
  }
  .urpt-ghg-meter-nonsummer {
    background: #0D9488;
    height: 100%;
  }
  .urpt-ghg-tbl {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .urpt-ghg-tbl th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--bg-subtle, #FAF6F0);
    color: var(--text-primary, #1C1917);
    border-bottom: 1.5px solid var(--border-strong, #D6CBB9);
    padding: 6px 8px;
    text-align: left;
    font-weight: 800;
    white-space: nowrap;
  }
  .urpt-ghg-tbl td {
    padding: 6px 8px;
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    vertical-align: middle;
  }
  .urpt-ghg-tbl tr.is-spike {
    background: var(--status-danger-bg, #FEF2F2);
  }
  .urpt-ghg-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 700;
    white-space: nowrap;
  }
  .urpt-ghg-pill.ok { background: var(--status-ok-bg, #ECFDF5); color: var(--status-ok, #047857); }
  .urpt-ghg-pill.warn { background: var(--status-warn-bg, #FFFBEB); color: var(--status-warn, #B45309); }
  .urpt-ghg-pill.danger { background: var(--status-danger-bg, #FEF2F2); color: var(--status-danger, #DC2626); }
  .urpt-ghg-pill.neutral { background: var(--bg-subtle, #FAF6F0); color: var(--text-muted, #57534E); }
  .urpt-ghg-anomaly-card {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-left: 4px solid var(--status-danger, #DC2626);
    border-radius: 10px;
    padding: 9px 11px;
    background: var(--bg-surface, #FFFFFF);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .urpt-ghg-anomaly-row {
    display: flex;
    gap: 6px;
    align-items: center;
    flex-wrap: wrap;
  }
  .urpt-note-input {
    flex: 1 1 180px;
    min-width: 0;
    padding: 6px 9px;
    border-radius: 8px;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
    font-size: 13.5px;
  }
  .urpt-ghg-portal-box {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 10px;
    padding: 10px 12px;
    background: var(--bg-subtle, #FAF6F0);
    font-size: 13px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  @media (max-width: 1023px), (max-height: 599px) {
    .urpt-ghg-wrap { overflow: visible; }
    .urpt-ghg-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .urpt-ghg-split { grid-template-columns: 1fr; overflow: visible; }
  }
}
    `;
    document.head.appendChild(st);
  }

  function isRowDeleted(r) {
    return Boolean(r && (r.is_deleted === true || String(r.is_deleted).toUpperCase() === 'TRUE'));
  }

  function calcDaysSpan(startYmd, endYmd, fallbackDays) {
    const s = String(startYmd || '').slice(0, 10);
    const e = String(endYmd || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(e)) {
      const dt1 = new Date(s + 'T00:00:00');
      const dt2 = new Date(e + 'T00:00:00');
      const diff = Math.round((dt2 - dt1) / 86400000) + 1;
      if (diff > 0 && diff < 400) return diff;
    }
    return fallbackDays;
  }

  function evaluateBillFallback(bill, meter, allBills) {
    const isElec = (meter?.utility_type || bill?.utility_type || '電費') === '電費';
    const defDays = isElec ? 30 : 60;
    const days = calcDaysSpan(bill.bill_start, bill.bill_end, defDays);
    const usage = Number(bill.usage_units) || 0;
    const daily = days > 0 ? Number((usage / days).toFixed(2)) : 0;
    let prevBill = null;
    if (bill.billing_ym && /^\d{4}-\d{2}/.test(String(bill.billing_ym))) {
      const prevYm = `${parseInt(String(bill.billing_ym).slice(0, 4), 10) - 1}-${String(bill.billing_ym).slice(5, 7)}`;
      prevBill = allBills.find(b => b.bill_id !== bill.bill_id && b.meter_id === bill.meter_id && String(b.billing_ym || '').slice(0, 7) === prevYm) || null;
    }
    let yoyPct = null;
    if (prevBill) {
      const pDays = calcDaysSpan(prevBill.bill_start, prevBill.bill_end, defDays);
      const prevDaily = pDays > 0 ? (Number(prevBill.usage_units) || 0) / pDays : 0;
      if (prevDaily > 0) yoyPct = Number((((daily - prevDaily) / prevDaily) * 100).toFixed(1));
    }
    const flags = [];
    let level = 'ok';
    if (yoyPct !== null && yoyPct > 20) {
      flags.push(`同期增 ${yoyPct > 0 ? '+' : ''}${yoyPct}% (>20%)`);
      level = yoyPct > 25 ? 'red' : 'amber';
    }
    const capKw = Number(meter?.contract_kw) || 0;
    const maxKw = Number(bill.max_demand_kw) || 0;
    if (isElec && capKw > 0 && maxKw > 0) {
      const dp = (maxKw / capKw) * 100;
      if (dp > 100) { flags.push(`超約(${dp.toFixed(1)}%)`); level = 'red'; }
      else if (dp >= 90) { flags.push(`需量預警(${dp.toFixed(1)}%)`); if (level === 'ok') level = 'amber'; }
    }
    return { days, daily, yoyPct, flags, alertText: flags.length ? flags.join('；') : '正常', level };
  }

  function calcCarbonInventory(appDataInput, state = {}) {
    const data = (appDataInput && appDataInput.tables) ? appDataInput : getAppData();
    const tables = data.tables || {};
    const allMetersRaw = (tables.Utilities_Meters || []).filter(m => m && !isRowDeleted(m));
    const activeMeters = allMetersRaw.filter(m => m.is_active !== false);
    const allBillsRaw = (tables.Utilities_Bills || []).filter(b => b && !isRowDeleted(b) && /^\d{4}-\d{2}/.test(String(b.billing_ym || '')));

    const rocYear = Number(state?.rocYear || state?.year || getCurRocYear());
    const adYear = rocYear + 1911;
    const prevAdYear = adYear - 1;
    const scope = state?.scope || 'ALL';

    const allMeterById = {};
    allMetersRaw.forEach(m => { allMeterById[m.meter_id] = m; });

    const scopedMeters = activeMeters.filter(m => {
      if (scope === 'ALL') return true;
      if (scope === 'ELEC') return m.utility_type === '電費';
      if (scope === 'WATER') return m.utility_type === '水費';
      return m.meter_id === scope;
    });
    const scopedMeterMap = {};
    scopedMeters.forEach(m => { scopedMeterMap[m.meter_id] = m; });

    const resolveMeter = (b) => {
      if (scopedMeterMap[b.meter_id]) return scopedMeterMap[b.meter_id];
      if (!allMeterById[b.meter_id] && scope === 'ALL' && (b.utility_type === '電費' || b.utility_type === '水費')) {
        return { meter_id: b.meter_id || 'DEFAULT', meter_label: b.meter_label || b.meter_id || '校區錶號', utility_type: b.utility_type };
      }
      return null;
    };

    const curMonthAgg = {};
    const prevMonthAgg = {};
    for (let m = 1; m <= 12; m++) {
      curMonthAgg[m] = { elecKwh: 0, elecAmt: 0, elecCnt: 0, waterM3: 0, waterAmt: 0, waterCnt: 0 };
      prevMonthAgg[m] = { elecKwh: 0, elecAmt: 0, elecCnt: 0, waterM3: 0, waterAmt: 0, waterCnt: 0 };
    }

    const curBillsEnriched = [];
    const evalExtFn = typeof window !== 'undefined' && typeof window.evaluateUtilityBill === 'function'
      ? window.evaluateUtilityBill
      : null;

    allBillsRaw.forEach(b => {
      const mt = resolveMeter(b);
      if (!mt) return;
      const y = parseInt(String(b.billing_ym).slice(0, 4), 10);
      const m = parseInt(String(b.billing_ym).slice(5, 7), 10);
      if (m < 1 || m > 12) return;
      const qty = Number(b.usage_units) || 0;
      const amt = Number(b.bill_amount) || 0;
      const isElec = mt.utility_type === '電費';

      if (y === adYear) {
        const cell = curMonthAgg[m];
        if (isElec) { cell.elecKwh += qty; cell.elecAmt += amt; cell.elecCnt++; }
        else { cell.waterM3 += qty; cell.waterAmt += amt; cell.waterCnt++; }

        const fbEval = evaluateBillFallback(b, mt, allBillsRaw);
        const extEv = evalExtFn ? evalExtFn(b, mt, allBillsRaw) : null;
        const yoyPct = fbEval.yoyPct !== null ? fbEval.yoyPct : (extEv && extEv.yoyPct !== null ? extEv.yoyPct : null);
        const isSpike20 = yoyPct !== null && yoyPct > 20;
        const combinedFlags = [...new Set([...(extEv?.flags || []), ...(isSpike20 ? [`同期增 +${yoyPct}% (>20%)`] : [])])];
        let level = extEv?.level || fbEval.level;
        if (isSpike20 && level === 'ok') level = 'amber';
        curBillsEnriched.push({
          ...b,
          _month: m,
          _meter: mt,
          _eval: {
            ...(extEv || fbEval),
            yoyPct,
            isSpike20,
            flags: combinedFlags,
            alertText: combinedFlags.length ? combinedFlags.join('；') : (extEv?.alertText || fbEval.alertText),
            level
          }
        });
      } else if (y === prevAdYear) {
        const pcell = prevMonthAgg[m];
        if (isElec) { pcell.elecKwh += qty; pcell.elecAmt += amt; pcell.elecCnt++; }
        else { pcell.waterM3 += qty; pcell.waterAmt += amt; pcell.waterCnt++; }
      }
    });

    let totalElecKwh = 0, totalWaterM3 = 0, summerElecKwh = 0, nonSummerElecKwh = 0;
    let prevFullElecKwh = 0, prevFullWaterM3 = 0;
    let curElecCompSum = 0, prevElecCompSum = 0;
    let curWaterCompSum = 0, prevWaterCompSum = 0;

    const monthlyRows = [];
    for (let m = 1; m <= 12; m++) {
      const c = curMonthAgg[m];
      const p = prevMonthAgg[m];
      const isSummer = m >= 5 && m <= 10;
      totalElecKwh += c.elecKwh;
      totalWaterM3 += c.waterM3;
      prevFullElecKwh += p.elecKwh;
      prevFullWaterM3 += p.waterM3;
      if (isSummer) summerElecKwh += c.elecKwh;
      else nonSummerElecKwh += c.elecKwh;

      if (c.elecCnt > 0 && p.elecCnt > 0) {
        curElecCompSum += c.elecKwh;
        prevElecCompSum += p.elecKwh;
      }
      if (c.waterCnt > 0 && p.waterCnt > 0) {
        curWaterCompSum += c.waterM3;
        prevWaterCompSum += p.waterM3;
      }

      const elecYoyPct = (c.elecCnt > 0 && p.elecKwh > 0)
        ? Number((((c.elecKwh - p.elecKwh) / p.elecKwh) * 100).toFixed(1))
        : null;
      const waterYoyPct = (c.waterCnt > 0 && p.waterM3 > 0)
        ? Number((((c.waterM3 - p.waterM3) / p.waterM3) * 100).toFixed(1))
        : null;
      const carbonTons = ((c.elecKwh * ELEC_CO2_FACTOR) + (c.waterM3 * WATER_CO2_FACTOR)) / 1000;
      const monthHasSpike = (elecYoyPct !== null && elecYoyPct > 20)
        || (waterYoyPct !== null && waterYoyPct > 20)
        || curBillsEnriched.some(b => b._month === m && (b._eval.isSpike20 || b._eval.level !== 'ok'));

      monthlyRows.push({
        month: m,
        rocYm: `${rocYear}/${String(m).padStart(2, '0')}`,
        isSummer,
        elecKwh: c.elecKwh,
        prevElecKwh: p.elecKwh,
        elecCnt: c.elecCnt,
        elecYoyPct,
        waterM3: c.waterM3,
        prevWaterM3: p.waterM3,
        waterCnt: c.waterCnt,
        waterYoyPct,
        carbonTons,
        hasData: c.elecCnt > 0 || c.waterCnt > 0,
        isSpike: monthHasSpike
      });
    }

    const elecYoyPct = prevElecCompSum > 0
      ? Number((((curElecCompSum - prevElecCompSum) / prevElecCompSum) * 100).toFixed(1))
      : null;
    const waterYoyPct = prevWaterCompSum > 0
      ? Number((((curWaterCompSum - prevWaterCompSum) / prevWaterCompSum) * 100).toFixed(1))
      : null;

    const elecCarbonTons = (totalElecKwh * ELEC_CO2_FACTOR) / 1000;
    const waterCarbonTons = (totalWaterM3 * WATER_CO2_FACTOR) / 1000;
    const totalCarbonTons = elecCarbonTons + waterCarbonTons;
    const prevCarbonTons = ((prevFullElecKwh * ELEC_CO2_FACTOR) + (prevFullWaterM3 * WATER_CO2_FACTOR)) / 1000;

    const elecSplitTotal = summerElecKwh + nonSummerElecKwh;
    const summerPct = elecSplitTotal > 0 ? Number(((summerElecKwh / elecSplitTotal) * 100).toFixed(1)) : 0;
    const nonSummerPct = elecSplitTotal > 0 ? Number((100 - summerPct).toFixed(1)) : 0;

    const spikeBills = curBillsEnriched
      .filter(b => b._eval.isSpike20 || b._eval.level !== 'ok')
      .sort((a, b) => String(b.billing_ym || '').localeCompare(String(a.billing_ym || '')));

    let fourSavingsStatus;
    if (curBillsEnriched.length === 0) {
      fourSavingsStatus = { label: '尚無帳單資料', tone: 'neutral', hint: '請先於帳單監控頁登錄本年度水電帳單，系統將自動計算碳排與四省指標。' };
    } else if (spikeBills.some(b => b._eval.isSpike20 || b._eval.level === 'red')) {
      fourSavingsStatus = { label: '⚠️ 有異常增幅 (>20%)', tone: 'danger', hint: `偵測 ${spikeBills.length} 筆同期增幅逾 20% 或需量／水質異常，請補充原因說明備查。` };
    } else if (elecYoyPct === null && waterYoyPct === null) {
      fourSavingsStatus = { label: '🔵 建立基準年度中', tone: 'info', hint: '尚無去年同期帳單可比對，已累計本年度用電與用水碳排基準。' };
    } else if ((elecYoyPct === null || elecYoyPct <= 0) && (waterYoyPct === null || waterYoyPct <= 0)) {
      fourSavingsStatus = { label: '✅ 四省節能達標', tone: 'ok', hint: '用電與用水皆較去年同期持平或減量，符合四省專案節能目標。' };
    } else {
      fourSavingsStatus = { label: '🟡 略高於去年同期', tone: 'warn', hint: '年度總量略高於去年同期（未逾 20% 異常線），請持續落實空調與查漏節能。' };
    }

    return {
      schoolName: data.schoolName || getSchoolName(),
      rocYear,
      adYear,
      prevRocYear: rocYear - 1,
      prevAdYear,
      scope,
      billCount: curBillsEnriched.length,
      totalElecKwh,
      prevFullElecKwh,
      elecYoyPct,
      totalWaterM3,
      prevFullWaterM3,
      waterYoyPct,
      elecCarbonTons,
      waterCarbonTons,
      totalCarbonTons,
      prevCarbonTons,
      summerElecKwh,
      nonSummerElecKwh,
      summerPct,
      nonSummerPct,
      fourSavingsStatus,
      monthlyRows,
      spikeBills
    };
  }

  function fmtYoyBadge(yoyPct) {
    if (yoyPct === null || yoyPct === undefined || Number.isNaN(yoyPct)) {
      return '<span class="urpt-ghg-pill neutral">無同期</span>';
    }
    const sign = yoyPct > 0 ? '+' : '';
    const cls = yoyPct > 20 ? 'danger' : yoyPct > 0 ? 'warn' : 'ok';
    return `<span class="urpt-ghg-pill ${cls}">${sign}${yoyPct}%</span>`;
  }

  function renderCarbonTabHTML(appDataInput, state = {}) {
    injectCarbonTabStyles();
    const inv = calcCarbonInventory(appDataInput, state);
    const carbonDisplay = inv.totalCarbonTons === 0 ? '0.0' : inv.totalCarbonTons.toFixed(2);
    const elecCarbonDisplay = inv.elecCarbonTons === 0 ? '0.0' : inv.elecCarbonTons.toFixed(2);
    const waterCarbonDisplay = inv.waterCarbonTons === 0 ? '0.0' : inv.waterCarbonTons.toFixed(2);
    const prevCarbonDisplay = inv.prevCarbonTons === 0 ? '0.0' : inv.prevCarbonTons.toFixed(2);
    const elecYoyStr = inv.elecYoyPct === null ? '無同期' : `${inv.elecYoyPct > 0 ? '+' : ''}${inv.elecYoyPct}%`;
    const waterYoyStr = inv.waterYoyPct === null ? '無同期' : `${inv.waterYoyPct > 0 ? '+' : ''}${inv.waterYoyPct}%`;
    const explainedCnt = inv.spikeBills.filter(b => String(b.handling_note || '').trim().length > 0).length;

    const kpiToneElec = inv.elecYoyPct === null ? 'info' : inv.elecYoyPct > 20 ? 'danger' : inv.elecYoyPct > 0 ? 'warn' : 'ok';
    const kpiToneWater = inv.waterYoyPct === null ? 'info' : inv.waterYoyPct > 20 ? 'danger' : inv.waterYoyPct > 0 ? 'warn' : 'ok';

    return `
      <div class="urpt-ghg-wrap" id="urpt-ghg-root" data-roc-year="${inv.rocYear}">
        <div class="urpt-ghg-kpis">
          <div class="urpt-ghg-kpi tone-${kpiToneElec}">
            <div class="urpt-ghg-kpi-lbl">
              <span>⚡ ${inv.rocYear} 年總用電度數</span>
              ${fmtYoyBadge(inv.elecYoyPct)}
            </div>
            <div class="urpt-ghg-kpi-val">${fmtInt(inv.totalElecKwh)} <small>kWh</small></div>
            <div class="urpt-ghg-kpi-sub">較去年同期：<strong>${escHtml(elecYoyStr)}</strong>（係數 ${ELEC_CO2_FACTOR}）</div>
          </div>

          <div class="urpt-ghg-kpi tone-${kpiToneWater}">
            <div class="urpt-ghg-kpi-lbl">
              <span>💧 ${inv.rocYear} 年總用水度數</span>
              ${fmtYoyBadge(inv.waterYoyPct)}
            </div>
            <div class="urpt-ghg-kpi-val">${fmtInt(inv.totalWaterM3)} <small>m³</small></div>
            <div class="urpt-ghg-kpi-sub">較去年同期：<strong>${escHtml(waterYoyStr)}</strong>（係數 ${WATER_CO2_FACTOR}）</div>
          </div>

          <div class="urpt-ghg-kpi tone-info">
            <div class="urpt-ghg-kpi-lbl">
              <span>🌿 年度溫室氣體碳排當量</span>
              <span class="urpt-ghg-pill neutral">${inv.billCount} 筆帳單</span>
            </div>
            <div class="urpt-ghg-kpi-val">${carbonDisplay} <small>tCO₂e</small></div>
            <div class="urpt-ghg-kpi-sub">電 ${elecCarbonDisplay} ＋ 水 ${waterCarbonDisplay} tCO₂e${inv.prevCarbonTons > 0 ? `｜去年 ${prevCarbonDisplay}` : ''}</div>
          </div>

          <div class="urpt-ghg-kpi tone-${inv.fourSavingsStatus.tone}">
            <div class="urpt-ghg-kpi-lbl">
              <span>🎯 四省節能達標狀態</span>
              <span class="urpt-ghg-pill ${inv.fourSavingsStatus.tone === 'neutral' ? 'neutral' : inv.fourSavingsStatus.tone === 'info' ? 'neutral' : inv.fourSavingsStatus.tone}">${inv.rocYear}年度</span>
            </div>
            <div class="urpt-ghg-kpi-val" style="font-size:18px;padding:3px 0">${escHtml(inv.fourSavingsStatus.label)}</div>
            <div class="urpt-ghg-kpi-sub">夏月 ${inv.summerPct}% ／ 非夏月 ${inv.nonSummerPct}%</div>
          </div>
        </div>

        <div class="urpt-ghg-split">
          <!-- 左欄：1~12 月用電／用水同期比較 ＋ 夏月／非夏月結構 ＋ >20% 突波標記 -->
          <section class="urpt-ghg-pane" aria-label="年度各月用電用水碳排明細">
            <div class="urpt-ghg-pane-hd">
              <h3>📊 年度溫室氣體碳盤查與四省節能（${inv.rocYear} 年逐月對照）</h3>
              <span class="urpt-ghg-pill neutral">電 ${ELEC_CO2_FACTOR} ／ 水 ${WATER_CO2_FACTOR} kgCO₂e</span>
            </div>
            <div class="urpt-ghg-pane-bd ga-pane-scroll">
              <div class="urpt-ghg-summer-bar">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong>☀️ 夏月 (5–10月) vs ❄️ 非夏月 (11–4月) 用電結構</strong>
                  <span>夏月 <strong>${fmtInt(inv.summerElecKwh)}</strong> kWh (${inv.summerPct}%) ｜ 非夏月 <strong>${fmtInt(inv.nonSummerElecKwh)}</strong> kWh (${inv.nonSummerPct}%)</span>
                </div>
                <div class="urpt-ghg-meter-track" aria-hidden="true">
                  <div class="urpt-ghg-meter-summer" style="width:${inv.summerPct}%"></div>
                  <div class="urpt-ghg-meter-nonsummer" style="width:${inv.nonSummerPct}%"></div>
                </div>
              </div>

              <table class="urpt-ghg-tbl">
                <thead>
                  <tr>
                    <th>民國年月</th>
                    <th style="text-align:right">用電 (kWh)</th>
                    <th>電 YoY</th>
                    <th style="text-align:right">用水 (m³)</th>
                    <th>水 YoY</th>
                    <th style="text-align:right">碳排 (tCO₂e)</th>
                    <th>狀態</th>
                  </tr>
                </thead>
                <tbody>
                  ${inv.monthlyRows.map(r => {
                    const rowTone = r.isSpike ? 'danger' : (r.hasData ? 'ok' : 'neutral');
                    const statusTxt = r.isSpike ? '🚨 異常>20%' : (r.hasData ? '✅ 正常' : '-');
                    const mCarbon = r.carbonTons === 0 ? '0.0' : r.carbonTons.toFixed(2);
                    return `
                      <tr class="${r.isSpike ? 'is-spike' : ''}">
                        <td>
                          <strong>${escHtml(r.rocYm)}</strong>
                          ${r.isSummer ? '<span class="urpt-ghg-pill warn" style="margin-left:4px">夏月</span>' : ''}
                        </td>
                        <td style="text-align:right">${r.elecCnt > 0 ? fmtInt(r.elecKwh) : '-'}</td>
                        <td>${r.elecCnt > 0 ? fmtYoyBadge(r.elecYoyPct) : '<span class="urpt-ghg-pill neutral">無同期</span>'}</td>
                        <td style="text-align:right">${r.waterCnt > 0 ? fmtInt(r.waterM3) : '-'}</td>
                        <td>${r.waterCnt > 0 ? fmtYoyBadge(r.waterYoyPct) : '<span class="urpt-ghg-pill neutral">無同期</span>'}</td>
                        <td style="text-align:right"><strong>${mCarbon}</strong></td>
                        <td><span class="urpt-ghg-pill ${rowTone}">${statusTxt}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <!-- 右欄：>20% 異常說明填報 ＋ 年度四省與碳盤查申報助手 -->
          <section class="urpt-ghg-pane" aria-label="異常原因說明與年度申報">
            <div class="urpt-ghg-pane-hd">
              <h3>📝 異常說明 (>20%) 與年度申報備查</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn-xs" onclick="window.GA_UTIL_REPORT.copyCarbonSummary(${inv.rocYear})">📋 複製申報摘要</button>
                <button type="button" class="btn-xs btn-primary" onclick="window.GA_UTIL_REPORT.launchUtilitiesReportWindow({ rocYear: ${inv.rocYear}, historyRange: '2022', scope: 'ALL' })">🖨️ 列印報表</button>
              </div>
            </div>
            <div class="urpt-ghg-pane-bd ga-pane-scroll">
              <div class="urpt-ghg-portal-box">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong>🏛️ ${inv.rocYear} 年度四省／能源署填報摘要</strong>
                  <span class="urpt-ghg-pill ${inv.spikeBills.length === 0 || explainedCnt === inv.spikeBills.length ? 'ok' : 'warn'}">已說明 ${explainedCnt} / ${inv.spikeBills.length} 筆</span>
                </div>
                <div>${escHtml(inv.fourSavingsStatus.hint)}</div>
                <div style="color:var(--text-secondary,#44403C)">
                  建議填報項目：① 年度總用電 <strong>${fmtInt(inv.totalElecKwh)} kWh</strong>（YoY ${escHtml(elecYoyStr)}）
                  ② 年度總用水 <strong>${fmtInt(inv.totalWaterM3)} m³</strong>（YoY ${escHtml(waterYoyStr)}）
                  ③ 碳排總量 <strong>${carbonDisplay} tCO₂e</strong>
                </div>
              </div>

              ${inv.spikeBills.length ? inv.spikeBills.map((b, idx) => {
                const rocYm = fmtRocYm(b.billing_ym);
                const mLbl = b._meter?.meter_label || b.meter_id || '錶號';
                const uType = b._meter?.utility_type || b.utility_type || '電費';
                const unitUnit = uType === '水費' ? 'm³' : 'kWh';
                const safeDomId = `b${idx}_${Array.from(String(b.bill_id || idx), ch => (/[a-zA-Z0-9_-]/.test(ch) ? ch : '_')).join('')}`;
                return `
                  <div class="urpt-ghg-anomaly-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                      <strong style="font-size:14px">${escHtml(rocYm)}｜[${escHtml(uType)}] ${escHtml(mLbl)}</strong>
                      <span class="urpt-ghg-pill danger">${escHtml(b._eval.alertText)}</span>
                    </div>
                    <div style="font-size:13px;color:var(--text-secondary,#44403C)">
                      用量：<strong>${fmtInt(b.usage_units)} ${unitUnit}</strong> ｜ 金額：<strong>${fmtMoneyNtd(b.bill_amount)}</strong>
                      ${b._eval.yoyPct !== null ? ` ｜ 同期：<strong>${b._eval.yoyPct > 0 ? '+' : ''}${b._eval.yoyPct}%</strong>` : ''}
                    </div>
                    <div class="urpt-ghg-anomaly-row">
                      <input type="text"
                             id="urpt-note-${safeDomId}"
                             class="urpt-note-input"
                             value="${escHtml(b.handling_note || '')}"
                             placeholder="填寫異常原因（例：暑期冷氣增開、管線滲漏已修復）"
                             aria-label="${escHtml(rocYm + ' ' + mLbl)} 異常原因說明">
                      <button type="button"
                              class="btn-sm btn-primary"
                              data-bill-id="${escHtml(b.bill_id)}"
                              data-dom-id="${safeDomId}"
                              onclick="window.GA_UTIL_REPORT.saveUtilityAnomalyNote(this.dataset.billId, document.getElementById('urpt-note-' + this.dataset.domId)?.value ?? '')">
                        💾 儲存說明
                      </button>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="urpt-ghg-portal-box" style="background:var(--status-ok-bg,#ECFDF5);border-color:var(--status-ok,#047857)">
                  <strong style="color:var(--status-ok,#047857)">✅ 本年度尚無同期暴增 (>20%) 或異常帳單</strong>
                  <div>若後續登錄水電單據出現較去年同期增加逾 20%、超約或疑似漏水，將自動顯示於此供補充異常說明。</div>
                </div>
              `}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  async function saveUtilityAnomalyNote(billId, note, appDataOverride) {
    const data = (appDataOverride && appDataOverride.tables) ? appDataOverride : getAppData();
    const bills = (data && data.tables && data.tables.Utilities_Bills) || [];
    const idx = bills.findIndex(b => String(b.bill_id) === String(billId));
    const toastFn = (typeof toast === 'function') ? toast : (typeof window !== 'undefined' && typeof window.toast === 'function' ? window.toast : null);
    if (idx < 0) {
      if (toastFn) toastFn('找不到指定水電帳單紀錄');
      return { ok: false };
    }
    const prevRec = { ...bills[idx] };
    const cleanNote = String(note == null ? '' : note).trim();
    const nowFn = (typeof nowStr === 'function') ? nowStr : (typeof window !== 'undefined' && typeof window.nowStr === 'function' ? window.nowStr : null);
    const stamp = nowFn ? nowFn() : new Date().toISOString().slice(0, 19).split('T').join(' ');
    const updated = { ...prevRec, handling_note: cleanNote, updated_at: stamp };

    const upsertFn = !appDataOverride
      ? ((typeof upsertLocal === 'function') ? upsertLocal : (typeof window !== 'undefined' && typeof window.upsertLocal === 'function' ? window.upsertLocal : null))
      : null;
    if (upsertFn) upsertFn('Utilities_Bills', updated, 'bill_id');
    else bills[idx] = updated;

    const persistFn = (typeof persistCache === 'function') ? persistCache : (typeof window !== 'undefined' && typeof window.persistCache === 'function' ? window.persistCache : null);
    if (persistFn) persistFn();

    const pushFn = (typeof pushToCloud === 'function') ? pushToCloud : (typeof window !== 'undefined' && typeof window.pushToCloud === 'function' ? window.pushToCloud : null);
    const renderFn = (typeof renderCurrentView === 'function') ? renderCurrentView : (typeof window !== 'undefined' && typeof window.renderCurrentView === 'function' ? window.renderCurrentView : null);

    if (typeof window !== 'undefined' && window.GA_V2?.store?.pushUndo) {
      window.GA_V2.store.pushUndo('已更新水電異常說明', async () => {
        if (upsertFn) upsertFn('Utilities_Bills', prevRec, 'bill_id');
        else {
          const curIdx = bills.findIndex(b => String(b.bill_id) === String(billId));
          if (curIdx >= 0) bills[curIdx] = prevRec;
        }
        if (persistFn) persistFn();
        if (renderFn) renderFn();
        if (pushFn) await pushFn({ action: 'upsert', table: 'Utilities_Bills', record: prevRec });
      });
    }

    if (renderFn) renderFn();
    if (pushFn) await pushFn({ action: 'upsert', table: 'Utilities_Bills', record: updated });
    if (toastFn) toastFn('✅ 已儲存水電異常說明');
    return { ok: true, record: updated };
  }

  function copyCarbonSummary(rocYear) {
    const inv = calcCarbonInventory(getAppData(), { rocYear: rocYear || getCurRocYear() });
    const carbonDisplay = inv.totalCarbonTons === 0 ? '0.0' : inv.totalCarbonTons.toFixed(2);
    const elecYoy = inv.elecYoyPct === null ? '無同期' : `${inv.elecYoyPct > 0 ? '+' : ''}${inv.elecYoyPct}%`;
    const waterYoy = inv.waterYoyPct === null ? '無同期' : `${inv.waterYoyPct > 0 ? '+' : ''}${inv.waterYoyPct}%`;
    const spikeLines = inv.spikeBills.map(b =>
      `- ${fmtRocYm(b.billing_ym)} ${b._meter?.meter_label || b.meter_id}：${b._eval.alertText}${b.handling_note ? `（說明：${b.handling_note}）` : '（待補充說明）'}`
    );
    const text = [
      `【${inv.schoolName} 民國 ${inv.rocYear} 年度溫室氣體碳盤查與四省節能摘要】`,
      `1. 年度總用電：${fmtInt(inv.totalElecKwh)} kWh（較去年同期 ${elecYoy}；夏月占比 ${inv.summerPct}%）`,
      `2. 年度總用水：${fmtInt(inv.totalWaterM3)} m³（較去年同期 ${waterYoy}）`,
      `3. 碳排當量：${carbonDisplay} tCO₂e（電力係數 ${ELEC_CO2_FACTOR}、自來水係數 ${WATER_CO2_FACTOR}）`,
      `4. 四省狀態：${inv.fourSavingsStatus.label}`,
      spikeLines.length ? `5. 異常月份與說明：\n${spikeLines.join('\n')}` : '5. 異常月份：無 >20% 異常突波'
    ].join('\n');
    const toastFn = (typeof toast === 'function') ? toast : (typeof window !== 'undefined' && typeof window.toast === 'function' ? window.toast : null);
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (toastFn) toastFn('📋 已複製年度碳盤查與四省節能申報摘要');
      }).catch(() => {
        if (toastFn) toastFn('⚠️ 無法自動存取剪貼簿，請手動複製');
      });
    } else if (toastFn) {
      toastFn('📋 已產生年度碳盤查摘要');
    }
    return text;
  }

  window.GA_UTIL_REPORT = {
    ELEC_CO2_FACTOR,
    WATER_CO2_FACTOR,
    buildUtilitiesReportData,
    buildReportDocumentHTML,
    launchUtilitiesReportWindow,
    openUtilitiesReportModal,
    submitFromModal,
    calcCarbonInventory,
    renderCarbonTabHTML,
    saveUtilityAnomalyNote,
    copyCarbonSummary
  };

  // 接管原本的陽春 printUtilitiesPDF()，讓全站所有「報表PDF」按鈕一律升級為 A4 橫式專業報表
  window.printUtilitiesPDF = openUtilitiesReportModal;

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('utilities-report-pdf.js', 'v1.1', '水電費歷年分析 A4 橫式向量 PDF 與年度碳盤查／四省節能互動頁籤');
  }
})();
