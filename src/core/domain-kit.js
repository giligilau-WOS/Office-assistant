/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 學校總務領域工具箱（Domain Kit）
 * File: src/core/domain-kit.js
 *
 * 涵蓋：
 * 1. 民國年轉換、金額等寬格式化、XSS 轉義、智慧去校名前綴
 * 2. 招標 vs 小額採購分流判準（15 萬門檻與公開招標方式）
 * 3. ★ PR #19 例行排程保護（強制內建 `isCycleDone` 與不倒退 `last_done_cycle`）
 * 4. 跨模組統一急迫度計分與中文輸入法（IME `isComposing`）安全快捷鍵
 * ============================================================================
 */
(function initGaV2DomainKit() {
  function todayIso() {
    if (typeof todayStr === 'function') return todayStr();
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escHtml(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRoc(isoDate, opts = {}) {
    if (window.GA_CORE && typeof window.GA_CORE.formatRocDate === 'function') {
      return window.GA_CORE.formatRocDate(isoDate, opts);
    }
    if (!isoDate) return '';
    const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return String(isoDate);
    const rocY = Number(m[1]) - 1911;
    return opts.noYear ? `${m[2]}/${m[3]}` : `${rocY}/${m[2]}/${m[3]}`;
  }

  function parseRoc(raw) {
    if (window.GA_CORE && typeof window.GA_CORE.parseFlexibleRocDate === 'function') {
      return window.GA_CORE.parseFlexibleRocDate(raw);
    }
    return String(raw || '').trim();
  }

  function formatMoney(num) {
    if (typeof fmtMoney === 'function') return fmtMoney(num);
    const n = Number(num) || 0;
    return 'NT$ ' + Math.round(n).toLocaleString('en-US');
  }

  function smartTitle(rawTitle) {
    if (window.GA_CORE && typeof window.GA_CORE.formatSmartTitle === 'function') {
      return window.GA_CORE.formatSmartTitle(rawTitle);
    }
    const s = String(rawTitle || '').trim();
    return { yearBadge: '', cleanTitle: s, fullTitle: s };
  }

  function isFormalTender(project) {
    if (window.GA_CORE && typeof window.GA_CORE.isFormalTenderProject === 'function') {
      return window.GA_CORE.isFormalTenderProject(project);
    }
    return true;
  }

  function isMicroPurchase(project) {
    if (window.GA_CORE && typeof window.GA_CORE.isMicroPurchaseProject === 'function') {
      return window.GA_CORE.isMicroPurchaseProject(project);
    }
    return !isFormalTender(project);
  }

  // ★ PR #19 防循環核心：同格式期別（115、115-12、115-Q4、115-S1）依字串排序比較，較早與當期皆視為已辦結
  function checkCycleDone(cycle, lastDone) {
    if (typeof isCycleDone === 'function') return isCycleDone(cycle, lastDone);
    if (!lastDone) return false;
    const a = String(cycle), b = String(lastDone);
    if (a === b) return true;
    const shape = s => s.replace(/\d/g, '9');
    return shape(a) === shape(b) && a < b;
  }

  function computeRoutine(routine, refToday) {
    if (typeof computeRoutineSchedule === 'function') {
      return computeRoutineSchedule(routine, refToday);
    }
    return { cycle: '', dueDate: '', diffDays: 999, isVisible: false };
  }

  async function markRoutineCompleted(routineId, cycle) {
    const store = window.GA_V2 && window.GA_V2.store;
    const d = store ? store.getData() : (typeof appData !== 'undefined' ? appData : null);
    const r = ((d && d.tables && d.tables.Annual_Routines) || []).find(x => x.routine_id === routineId);
    if (!r) return false;
    const prevCycle = r.last_done_cycle || '';
    const prevDate = r.last_done_date || '';

    if (typeof markRoutineDone === 'function') {
      await markRoutineDone(routineId, cycle);
    } else {
      // PR #19 保護：補打較早期別時絕不倒退 last_done_cycle
      const keepNewer = prevCycle && checkCycleDone(cycle, prevCycle) && String(cycle) !== String(prevCycle);
      if (!keepNewer) {
        r.last_done_cycle = cycle;
        r.last_done_date = todayIso();
      }
      if (store) await store.upsert('Annual_Routines', r, 'routine_id');
    }

    if (store) {
      store.pushUndo(`已完成「${r.title}」（期別 ${cycle}）`, async () => {
        r.last_done_cycle = prevCycle;
        r.last_done_date = prevDate;
        await store.upsert('Annual_Routines', r, 'routine_id');
      });
    }
    return true;
  }

  function daysBetween(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    if (typeof diffDays === 'function') return diffDays(fromIso, toIso);
    const a = new Date(fromIso + 'T00:00:00');
    const b = new Date(toIso + 'T00:00:00');
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    return Math.round((b - a) / 86400000);
  }

  function scoreUrgency(alertItem, refToday) {
    const tdy = refToday || todayIso();
    const dLeft = alertItem && alertItem.dueDate ? daysBetween(tdy, alertItem.dueDate) : null;
    const isStatutory = /法定死線|上級死線|補助/.test(String(alertItem?.badge || '') + String(alertItem?.title || ''));
    let tier = 2;
    if (dLeft !== null) {
      if (dLeft < 0) tier = 0;
      else if (dLeft <= 7) tier = 1;
      else if (dLeft <= 30) tier = 2;
      else tier = 3;
    }
    return { daysLeft: dLeft, tier, isStatutory };
  }

  // 中文輸入法安全之 Enter 送出（避免注音／倉頡選字按 Enter 誤觸送出）
  function isImeSafeEnter(ev) {
    if (!ev || ev.key !== 'Enter') return false;
    if (ev.isComposing || ev.keyCode === 229) return false;
    return true;
  }

  window.GA_V2 = window.GA_V2 || {};
  window.GA_V2.domain = {
    todayIso,
    escHtml,
    formatRoc,
    parseRoc,
    formatMoney,
    smartTitle,
    isFormalTender,
    isMicroPurchase,
    isCycleDone: checkCycleDone,
    computeRoutineSchedule: computeRoutine,
    markRoutineDone: markRoutineCompleted,
    daysBetween,
    scoreUrgency,
    isImeSafeEnter
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/core/domain-kit.js', 'v2.0', '民國年、分流判準、PR#19例行保護與IME安全工具箱');
  }
})();
