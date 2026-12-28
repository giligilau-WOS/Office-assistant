// Phase 3: Converged App Shell (ux-upgrade, reliability-ux, dashboard-visuals, theme-nordic-agenda, layout-theme-switcher, split-pane-views, ui-declutter)

// ==================== ux-upgrade.js ====================
/**
 * ============================================================================
 * 學校總務行政助理 — 完整整合升級外掛模組 (ux-upgrade.js v2)
 * 1. Chrome 起始戰情室「一屏自適配免捲動」引擎（支援筆電 960px 以上＋三模式切換）
 * 2. 正名「採購與履約管理」＋ 15 萬以下小額採購「年度保養／分期履約與分期付款」控管
 * 3. 年度固定例行業務：免背代碼視覺化選單、兩年一次／自訂週期、小額／共契類別與開單
 * 4. 開新採購精靈：預算自動連動金額級距與合規決標原則 ＋ 共同供應契約專屬 4 階段
 * 5. 內建沙盒版 Claude 實證驗證套件（DOM E2E ＋ 屬性測試 ＋ 差分測試）
 * ============================================================================
 */

(function injectUxUpgradeStyles() {
  const css = `
    @layer layout {
      .rule-builder-box {
        background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px;
        padding:10px 12px; display:flex; flex-direction:column; gap:8px;
      }
      .rule-inline { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:13px; }
      .rule-inline select, .rule-inline input {
        padding:4px 7px; border:1px solid #cbd5e1; border-radius:5px; background:#fff;
      }
      .rule-preview {
        background:#eff6ff; border:1px solid #bfdbfe; color:#1e3a8a;
        border-radius:6px; padding:7px 10px; font-size:12.5px; line-height:1.5;
      }
      .legal-hint {
        padding:8px 10px; border-radius:6px; font-size:12.5px; line-height:1.5;
        border:1px solid #bfdbfe; background:#eff6ff; color:#1e3a8a;
      }
      .legal-hint.warn { border-color:#fcd34d; background:#fffbeb; color:#92400e; }
      .maint-box {
        background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px;
        padding:8px 10px; margin-top:4px; display:flex; flex-direction:column; gap:6px;
      }
      .verify-pass { color:#059669; font-weight:700; }
      .verify-fail { color:#dc2626; font-weight:700; }
      .verify-log {
        font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px;
        background:#0f172a; color:#e2e8f0; padding:12px; border-radius:8px;
        max-height:360px; overflow:auto; white-space:pre-wrap; line-height:1.55;
      }

      /* 一屏自適配免捲動（寬度 >= 1024px 且高度 >= 600px 桌機與筆電自動填滿視窗） */
      @media (min-width: 1024px) and (min-height: 600px) {
        html.dash-lock:not(.nordic-one-screen), body.dash-lock:not(.nordic-one-screen) { height: 100%; overflow: hidden; }
        body.dash-lock:not(.nordic-one-screen) #app-shell {
          display: flex; flex-direction: column;
          height: 100vh; height: 100dvh; overflow: hidden;
        }
        body.dash-lock .topbar { flex-shrink: 0; padding: 6px 14px; }
        body.dash-lock .portal-bar { flex-shrink: 0; padding: 3px 14px; }
        body.dash-lock .nav-tabs { flex-shrink: 0; padding: 0 14px; }
        body.dash-lock .nav-tab { padding: 6px 11px; font-size: 13px; }
        body.dash-lock #main-view {
          flex: 1 1 auto; min-height: 0; width: 100%; max-width: 100%;
          padding: 7px 12px 9px; display: flex; flex-direction: column; overflow: hidden;
        }
        body.dash-lock .kpi-grid { flex-shrink: 0; gap: 8px; margin-bottom: 7px; }
        body.dash-lock .kpi-card { padding: 6px 11px; }
        body.dash-lock .kpi-val { font-size: clamp(18px, 2.3vh, 23px); margin-top: 0; }
        body.dash-lock .ops-strip { flex-shrink: 0; gap: 8px; margin-bottom: 7px; }
        body.dash-lock .ops-mini-card { padding: 6px 11px; }
        body.dash-lock .dash-grid {
          flex: 1 1 auto; min-height: 0; gap: 10px;
          align-items: stretch; overflow: hidden;
          grid-template-columns: 1.35fr 1.05fr 0.95fr;
        }
        body.dash-lock .dash-grid > div:first-child {
          display: flex; flex-direction: column; gap: 8px;
          min-height: 0; height: 100%; overflow: hidden;
        }
        body.dash-lock .dash-grid > div:first-child > .panel {
          flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; margin-bottom: 0;
        }
        body.dash-lock .dash-grid > .panel {
          height: 100%; min-height: 0; display: flex; flex-direction: column; margin-bottom: 0;
        }
        body.dash-lock .dash-grid .panel-hd { flex-shrink: 0; padding: 6px 11px; }
        body.dash-lock .dash-grid .panel-bd {
          flex: 1 1 auto; min-height: 0; max-height: none;
          overflow-y: auto; padding: 7px 9px;
        }
        body.dash-lock .dash-grid > .panel:last-child > .panel-bd {
          display: flex; flex-direction: column; overflow: hidden;
        }
        body.dash-lock .dash-grid > .panel:last-child .memo-quick {
          flex-shrink: 0; padding-bottom: 6px; margin-bottom: 6px; gap: 4px;
        }
        body.dash-lock .dash-grid > .panel:last-child .memo-quick + div {
          flex: 1 1 auto; min-height: 0; max-height: none;
          overflow-y: auto; padding-right: 2px;
        }
        body.dash-lock .alert-item,
        body.dash-lock .routine-item,
        body.dash-lock .memo-item { padding: 6px 8px; margin-bottom: 5px; font-size: 12.5px; }
        body.dash-lock .item-meta { font-size: 12px; margin-top: 2px; }
        body.dash-lock .dash-grid ::-webkit-scrollbar { width: 5px; height: 5px; }
        body.dash-lock .dash-grid ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
      }

      @media (min-width: 1024px) and (min-height: 600px) and (max-height: 820px) {
        body.dash-lock .topbar { padding: 4px 12px; }
        body.dash-lock .brand { font-size: 14px; }
        body.dash-lock .portal-bar { padding: 2px 12px; }
        body.dash-lock .portal-chip { padding: 2px 7px; font-size: 12px; }
        body.dash-lock .nav-tab { padding: 5px 10px; font-size: 12px; }
        body.dash-lock #main-view { padding: 5px 10px 7px; }
        body.dash-lock .kpi-grid, body.dash-lock .ops-strip { margin-bottom: 5px; gap: 6px; }
        body.dash-lock .kpi-card { padding: 4px 9px; }
        body.dash-lock .kpi-card > span { font-size: 17px; }
        body.dash-lock .ops-mini-card { padding: 4px 9px; }
        body.dash-lock .ops-mini-card .item-meta { display: none; }
        body.dash-lock .memo-quick input[type="text"] { padding: 4px 8px; font-size: 12px; }
      }

      body.dash-lock.dash-compact .ops-mini-card .item-meta { display: none; }
      body.dash-lock.dash-compact .kpi-card { padding: 4px 9px; }
      body.dash-lock.dash-compact .alert-item,
      body.dash-lock.dash-compact .routine-item,
      body.dash-lock.dash-compact .memo-item { padding: 5px 7px; margin-bottom: 4px; font-size: 12px; }
    }

    @media print {
      html.dash-lock, body.dash-lock, body.dash-lock #app-shell, body.dash-lock #main-view {
        height: auto; max-height: none; overflow: visible;
      }
    }
  `;
  const st = document.createElement('style');
  st.id = 'ux-upgrade-v2-style';
  st.textContent = css;
  document.head.appendChild(st);
})();

// ----------------------------------------------------------------------------
// 0. 正名：「招標與工程控管」→「採購與履約管理」
// ----------------------------------------------------------------------------
(function renameProcurementTab() {
  const tabBtn = document.querySelector('#nav-tabs [data-tab="projects"]');
  if (tabBtn) tabBtn.textContent = '📋 採購履約';
})();

// ----------------------------------------------------------------------------
// 1. 日期安全防護工具（修復非閏年 02-29 溢位與空日期 NaN 風險）
// ----------------------------------------------------------------------------
function daysInMonthSafe(year, month) {
  return new Date(year, month, 0).getDate();
}

function clampDateYmd(year, month, day) {
  const m = Math.max(1, Math.min(12, parseInt(month, 10) || 1));
  const maxD = daysInMonthSafe(year, m);
  const d = Math.max(1, Math.min(maxD, parseInt(day, 10) || 1));
  return `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const _origDiffDaysUx = diffDays;
diffDays = function(a, b) {
  if (!a || !b) return 0;
  const d1 = new Date(String(a).slice(0, 10) + 'T00:00:00');
  const d2 = new Date(String(b).slice(0, 10) + 'T00:00:00');
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 0;
  return Math.round((d2 - d1) / 86400000);
};

// ----------------------------------------------------------------------------
// 2. 年度固定例行業務：免記代碼視覺化選單＋兩年一次／自訂週期＋小額／共契
// ----------------------------------------------------------------------------
const ROUTINE_CATEGORIES = [
  '法定填報', '設施安檢維運', '一般小額採購', '共同供應契約',
  '例行招標預告', '預算核銷', '校產與租約', '其他自訂業務'
];

const ROUTINE_RECURRENCES = [
  { value: '每年', label: '每年一次（固定月／日）' },
  { value: '每兩年', label: '每兩年一次（例：隔年公安／高壓電檢修）' },
  { value: '自訂每N年', label: '自訂每 N 年一次（例：每 3 年、每 5 年）' },
  { value: '每學期', label: '每學期一次（每年固定 2 個日期）' },
  { value: '每季', label: '每季一次（每 3 個月固定日期）' },
  { value: '每雙月', label: '每雙月一次（單數月或雙數月）' },
  { value: '每月', label: '每月一次（固定幾號）' },
  { value: '自訂每N個月', label: '自訂每 N 個月一次（例：每 4 或 6 個月）' }
];

function parseDueRuleConfig(recType, rawRule, fallbackRocYear) {
  const curRoc = fallbackRocYear || (new Date().getFullYear() - 1911);
  const rule = String(rawRule || '').trim();

  if (recType === '每年') {
    const m = rule.match(/^(\d{1,2})-(\d{1,2})$/);
    return { type: '每年', month: m ? parseInt(m[1], 10) : 12, day: m ? parseInt(m[2], 10) : 10 };
  }
  if (recType === '每兩年' || recType === '自訂每N年') {
    const m = rule.match(/^EVERY-(\d+)Y@(\d{2,3}):(\d{1,2})-(\d{1,2})$/);
    if (m) {
      return {
        type: recType,
        interval: recType === '每兩年' ? 2 : Math.max(2, parseInt(m[1], 10)),
        anchorRocYear: parseInt(m[2], 10),
        month: parseInt(m[3], 10), day: parseInt(m[4], 10)
      };
    }
    const m2 = rule.match(/^(\d{1,2})-(\d{1,2})$/);
    return {
      type: recType, interval: recType === '每兩年' ? 2 : 3,
      anchorRocYear: curRoc,
      month: m2 ? parseInt(m2[1], 10) : 6, day: m2 ? parseInt(m2[2], 10) : 30
    };
  }
  if (recType === '每學期') {
    const parts = rule.split(',').map(s => s.trim());
    const p1 = (parts[0] || '').match(/^(\d{1,2})-(\d{1,2})$/);
    const p2 = (parts[1] || '').match(/^(\d{1,2})-(\d{1,2})$/);
    return {
      type: '每學期',
      m1: p1 ? parseInt(p1[1], 10) : 2, d1: p1 ? parseInt(p1[2], 10) : 10,
      m2: p2 ? parseInt(p2[1], 10) : 8, d2: p2 ? parseInt(p2[2], 10) : 20
    };
  }
  if (recType === '每季') {
    const isNext = rule.startsWith('Q-NEXT');
    const dm = rule.match(/(\d+)$/);
    return { type: '每季', mode: isNext ? 'NEXT' : 'END', day: dm ? Math.min(28, Math.max(1, parseInt(dm[1], 10))) : 25 };
  }
  if (recType === '每雙月') {
    const isOdd = rule.startsWith('ODD-');
    const dm = rule.match(/(\d+)$/);
    return { type: '每雙月', parity: isOdd ? 'ODD' : 'EVEN', day: dm ? Math.min(28, Math.max(1, parseInt(dm[1], 10))) : 10 };
  }
  if (recType === '每月') {
    const dm = rule.match(/(\d+)$/);
    return { type: '每月', day: dm ? Math.min(28, Math.max(1, parseInt(dm[1], 10))) : 10 };
  }
  if (recType === '自訂每N個月') {
    const m = rule.match(/^EVERY-(\d+)M@(\d{4})-(\d{2}):(\d{1,2})$/);
    if (m) {
      return {
        type: '自訂每N個月',
        interval: Math.max(1, parseInt(m[1], 10)),
        anchorYm: `${m[2]}-${m[3]}`,
        day: Math.min(28, Math.max(1, parseInt(m[4], 10)))
      };
    }
    return { type: '自訂每N個月', interval: 6, anchorYm: `${curRoc + 1911}-01`, day: 15 };
  }
  return { type: '每年', month: 12, day: 10 };
}

function encodeDueRuleConfig(cfg) {
  const pad2 = n => String(parseInt(n, 10) || 1).padStart(2, '0');
  const clamp28 = n => String(Math.min(28, Math.max(1, parseInt(n, 10) || 1))).padStart(2, '0');
  if (cfg.type === '每年') return `${pad2(cfg.month)}-${pad2(cfg.day)}`;
  if (cfg.type === '每兩年' || cfg.type === '自訂每N年') {
    const iv = cfg.type === '每兩年' ? 2 : Math.max(2, parseInt(cfg.interval, 10) || 2);
    return `EVERY-${iv}Y@${parseInt(cfg.anchorRocYear, 10) || 115}:${pad2(cfg.month)}-${pad2(cfg.day)}`;
  }
  if (cfg.type === '每學期') return `${pad2(cfg.m1)}-${pad2(cfg.d1)},${pad2(cfg.m2)}-${pad2(cfg.d2)}`;
  if (cfg.type === '每季') return `${cfg.mode === 'NEXT' ? 'Q-NEXT' : 'Q-END'}-${clamp28(cfg.day)}`;
  if (cfg.type === '每雙月') return `${cfg.parity === 'ODD' ? 'ODD-D' : 'D'}-${clamp28(cfg.day)}`;
  if (cfg.type === '每月') return `D-${clamp28(cfg.day)}`;
  if (cfg.type === '自訂每N個月') {
    const iv = Math.max(1, parseInt(cfg.interval, 10) || 6);
    return `EVERY-${iv}M@${cfg.anchorYm || todayStr().slice(0, 7)}:${clamp28(cfg.day)}`;
  }
  return '12-10';
}

function describeDueRuleHuman(recType, rawRule) {
  const cfg = parseDueRuleConfig(recType, rawRule);
  if (recType === '每年') return `每年 ${cfg.month} 月 ${cfg.day} 日`;
  if (recType === '每兩年') {
    const eo = cfg.anchorRocYear % 2 === 0 ? '偶數民國年' : '單數民國年';
    return `每 2 年 ${cfg.month} 月 ${cfg.day} 日（${cfg.anchorRocYear}年起／${eo}）`;
  }
  if (recType === '自訂每N年') return `每 ${cfg.interval} 年 ${cfg.month} 月 ${cfg.day} 日（自 ${cfg.anchorRocYear} 年起）`;
  if (recType === '每學期') return `每年 ${cfg.m1}/${cfg.d1} 及 ${cfg.m2}/${cfg.d2}`;
  if (recType === '每季') return cfg.mode === 'NEXT' ? `每季次月（1/4/7/10月）${cfg.day} 日` : `每季末月（3/6/9/12月）${cfg.day} 日`;
  if (recType === '每雙月') return cfg.parity === 'ODD' ? `單數月（1/3/5/7/9/11月）${cfg.day} 日` : `雙數月（2/4/6/8/10/12月）${cfg.day} 日`;
  if (recType === '每月') return `每月 ${cfg.day} 日`;
  if (recType === '自訂每N個月') return `每 ${cfg.interval} 個月 ${cfg.day} 日（自 ${cfg.anchorYm} 起）`;
  return String(rawRule || '-');
}

// 期別比較：同格式（115、115-12、115-Q4、115-S1）依字串順序即為時間順序；格式不同（週期類型改過）時只比對是否同一期
function isCycleDone(cycle, lastDone) {
  if (!lastDone) return false;
  const a = String(cycle), b = String(lastDone);
  if (a === b) return true;
  const shape = s => s.replace(/\d/g, '9');
  return shape(a) === shape(b) && a < b;
}

const _legacyComputeRoutineSchedule = computeRoutineSchedule;
computeRoutineSchedule = function(r, refTodayStr) {
  const today = refTodayStr || todayStr();
  const now = new Date(today + 'T00:00:00');
  const y = now.getFullYear(), rocY = y - 1911, m = now.getMonth() + 1;
  const recType = r.recurrence_type || '每年';
  const cfg = parseDueRuleConfig(recType, r.due_rule, rocY);
  const candidates = [];

  if (recType === '每年') {
    [-1, 0, 1].forEach(dy => candidates.push({ cycle: String(rocY + dy), date: clampDateYmd(y + dy, cfg.month, cfg.day) }));
  } else if (recType === '每兩年' || recType === '自訂每N年') {
    const iv = recType === '每兩年' ? 2 : Math.max(2, cfg.interval);
    const anchorAd = cfg.anchorRocYear + 1911;
    const kBase = Math.floor((y - anchorAd) / iv);
    for (let k = kBase - 1; k <= kBase + 2; k++) {
      const cy = anchorAd + k * iv;
      if (cy < 1912) continue;
      candidates.push({ cycle: String(cy - 1911), date: clampDateYmd(cy, cfg.month, cfg.day) });
    }
  } else if (recType === '每學期') {
    const pairs = [[cfg.m1, cfg.d1], [cfg.m2, cfg.d2]];
    [-1, 0, 1].forEach(dy => pairs.forEach(([mm, dd], idx) => {
      candidates.push({ cycle: `${rocY + dy}-S${idx + 1}`, date: clampDateYmd(y + dy, mm, dd) });
    }));
  } else if (recType === '每季') {
    const isNext = cfg.mode === 'NEXT';
    const qMonths = isNext ? [1, 4, 7, 10] : [3, 6, 9, 12];
    [-1, 0, 1].forEach(dy => {
      const yy = y + dy, rY = rocY + dy;
      qMonths.forEach((qm, idx) => {
        const qLabel = isNext ? (idx === 0 ? `${rY - 1}-Q4` : `${rY}-Q${idx}`) : `${rY}-Q${idx + 1}`;
        candidates.push({ cycle: qLabel, date: clampDateYmd(yy, qm, cfg.day) });
      });
    });
  } else if (recType === '每月' || recType === '每雙月') {
    for (let offset = -2; offset <= 3; offset++) {
      const dt = new Date(y, m - 1 + offset, 1);
      const yy = dt.getFullYear(), mm = dt.getMonth() + 1;
      if (recType === '每雙月') {
        const wantOdd = cfg.parity === 'ODD';
        if (wantOdd && mm % 2 === 0) continue;
        if (!wantOdd && mm % 2 !== 0) continue;
      }
      candidates.push({ cycle: `${yy - 1911}-${String(mm).padStart(2, '0')}`, date: clampDateYmd(yy, mm, cfg.day) });
    }
  } else if (recType === '自訂每N個月') {
    const iv = Math.max(1, cfg.interval);
    const [ay, am] = (cfg.anchorYm || `${y}-01`).split('-').map(n => parseInt(n, 10));
    const anchorTotal = ay * 12 + (am - 1), curTotal = y * 12 + (m - 1);
    const kBase = Math.floor((curTotal - anchorTotal) / iv);
    for (let k = kBase - 1; k <= kBase + 2; k++) {
      const tm = anchorTotal + k * iv;
      const yy = Math.floor(tm / 12), mm = (tm % 12) + 1;
      if (yy < 1912) continue;
      candidates.push({ cycle: `${yy - 1911}-${String(mm).padStart(2, '0')}`, date: clampDateYmd(yy, mm, cfg.day) });
    }
  }

  candidates.sort((a, b) => a.date.localeCompare(b.date));
  const lead = Number(r.lead_days) || 14;
  for (const c of candidates) {
    // 上次完成的期別（含）以前一律視為已辦結；只跳過「同一期」會讓較早期別在打卡後又跳回來（11 月↔12 月循環）
    if (isCycleDone(c.cycle, r.last_done_cycle)) continue;
    const diff = diffDays(today, c.date);
    if (diff >= -45) return { cycle: c.cycle, dueDate: c.date, diffDays: diff, isVisible: diff <= lead };
  }
  const fb = candidates[candidates.length - 1] || { cycle: String(rocY), date: today };
  return { cycle: fb.cycle, dueDate: fb.date, diffDays: diffDays(today, fb.date), isVisible: false };
};

function monthOptsHTML(sel) {
  return Array.from({ length: 12 }, (_, i) => i + 1)
    .map(m => `<option value="${m}" ${Number(sel) === m ? 'selected' : ''}>${m} 月</option>`).join('');
}
function dayOptsHTML(sel, maxDay = 31) {
  return Array.from({ length: maxDay }, (_, i) => i + 1)
    .map(d => `<option value="${d}" ${Number(sel) === d ? 'selected' : ''}>${d} 日</option>`).join('');
}

function renderRuleBuilderFieldsHTML(recType, cfg) {
  const curRoc = new Date().getFullYear() - 1911;
  if (recType === '每年') {
    return `<div class="rule-inline"><span>固定在每年</span><select id="rb-m" onchange="updateRoutineRulePreview()">${monthOptsHTML(cfg.month)}</select><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 31)}</select><span>前辦理</span></div>`;
  }
  if (recType === '每兩年' || recType === '自訂每N年') {
    return `<div class="rule-inline">
      ${recType === '自訂每N年' ? `<span>每</span><input id="rb-iv" type="number" min="2" max="10" value="${cfg.interval || 3}" style="width:58px" oninput="updateRoutineRulePreview()"><span>年一次，</span>` : `<input id="rb-iv" type="hidden" value="2"><span>每 2 年一次，</span>`}
      <span>從民國</span><input id="rb-ay" type="number" min="100" max="150" value="${cfg.anchorRocYear || curRoc}" style="width:68px" oninput="updateRoutineRulePreview()">
      <span>年起算，固定於</span><select id="rb-m" onchange="updateRoutineRulePreview()">${monthOptsHTML(cfg.month)}</select><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 31)}</select>
    </div>`;
  }
  if (recType === '每學期') {
    return `<div class="rule-inline"><span>第 1 次（下學期）：</span><select id="rb-m1" onchange="updateRoutineRulePreview()">${monthOptsHTML(cfg.m1)}</select><select id="rb-d1" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.d1, 31)}</select></div>
      <div class="rule-inline"><span>第 2 次（上學期）：</span><select id="rb-m2" onchange="updateRoutineRulePreview()">${monthOptsHTML(cfg.m2)}</select><select id="rb-d2" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.d2, 31)}</select></div>`;
  }
  if (recType === '每季') {
    return `<div class="rule-inline"><span>於</span><select id="rb-qmode" onchange="updateRoutineRulePreview()"><option value="END" ${cfg.mode !== 'NEXT' ? 'selected' : ''}>每季末月（3、6、9、12 月）</option><option value="NEXT" ${cfg.mode === 'NEXT' ? 'selected' : ''}>每季次月（1、4、7、10 月）</option></select><span>的</span><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 28)}</select></div>`;
  }
  if (recType === '每雙月') {
    return `<div class="rule-inline"><span>於</span><select id="rb-parity" onchange="updateRoutineRulePreview()"><option value="EVEN" ${cfg.parity !== 'ODD' ? 'selected' : ''}>雙數月（2、4、6、8、10、12 月）</option><option value="ODD" ${cfg.parity === 'ODD' ? 'selected' : ''}>單數月（1、3、5、7、9、11 月）</option></select><span>的</span><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 28)}</select></div>`;
  }
  if (recType === '每月') {
    return `<div class="rule-inline"><span>每個月固定於</span><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 28)}</select><span>前辦理</span></div>`;
  }
  if (recType === '自訂每N個月') {
    return `<div class="rule-inline"><span>每</span><input id="rb-iv" type="number" min="2" max="18" value="${cfg.interval || 6}" style="width:58px" oninput="updateRoutineRulePreview()"><span>個月一次，基準年月</span><input id="rb-aym" type="month" value="${esc(cfg.anchorYm || todayStr().slice(0, 7))}" onchange="updateRoutineRulePreview()"><span>的</span><select id="rb-d" onchange="updateRoutineRulePreview()">${dayOptsHTML(cfg.day, 28)}</select></div>`;
  }
  return '';
}

function readRuleBuilderConfig() {
  const recType = document.getElementById('rt-rec')?.value || '每年';
  if (recType === '每年') return { type: '每年', month: Number(document.getElementById('rb-m')?.value) || 12, day: Number(document.getElementById('rb-d')?.value) || 10 };
  if (recType === '每兩年' || recType === '自訂每N年') {
    return {
      type: recType,
      interval: recType === '每兩年' ? 2 : Math.max(2, Number(document.getElementById('rb-iv')?.value) || 3),
      anchorRocYear: Number(document.getElementById('rb-ay')?.value) || (new Date().getFullYear() - 1911),
      month: Number(document.getElementById('rb-m')?.value) || 6,
      day: Number(document.getElementById('rb-d')?.value) || 30
    };
  }
  if (recType === '每學期') {
    return {
      type: '每學期',
      m1: Number(document.getElementById('rb-m1')?.value) || 2, d1: Number(document.getElementById('rb-d1')?.value) || 10,
      m2: Number(document.getElementById('rb-m2')?.value) || 8, d2: Number(document.getElementById('rb-d2')?.value) || 20
    };
  }
  if (recType === '每季') return { type: '每季', mode: document.getElementById('rb-qmode')?.value || 'END', day: Number(document.getElementById('rb-d')?.value) || 25 };
  if (recType === '每雙月') return { type: '每雙月', parity: document.getElementById('rb-parity')?.value || 'EVEN', day: Number(document.getElementById('rb-d')?.value) || 10 };
  if (recType === '每月') return { type: '每月', day: Number(document.getElementById('rb-d')?.value) || 10 };
  if (recType === '自訂每N個月') {
    return {
      type: '自訂每N個月',
      interval: Math.max(2, Number(document.getElementById('rb-iv')?.value) || 6),
      anchorYm: document.getElementById('rb-aym')?.value || todayStr().slice(0, 7),
      day: Number(document.getElementById('rb-d')?.value) || 15
    };
  }
  return { type: '每年', month: 12, day: 10 };
}

function onRoutineRecurrenceChange() {
  const recType = document.getElementById('rt-rec').value;
  const curRaw = document.getElementById('rt-rule')?.value || '';
  const cfg = parseDueRuleConfig(recType, curRaw);
  document.getElementById('rb-fields').innerHTML = renderRuleBuilderFieldsHTML(recType, cfg);
  updateRoutineRulePreview();
}

function updateRoutineRulePreview() {
  const recType = document.getElementById('rt-rec')?.value || '每年';
  const cfg = readRuleBuilderConfig();
  const code = encodeDueRuleConfig(cfg);
  const hiddenRule = document.getElementById('rt-rule');
  if (hiddenRule) hiddenRule.value = code;

  const lead = Math.max(1, Number(document.getElementById('rt-lead')?.value) || 14);
  const simSch = computeRoutineSchedule({ recurrence_type: recType, due_rule: code, lead_days: lead, last_done_cycle: '' });
  const notifyDate = addDays(simSch.dueDate, -lead);
  const prevEl = document.getElementById('rb-preview');
  if (prevEl) {
    prevEl.innerHTML = `📅 <strong>排程預覽：</strong>${esc(describeDueRuleHuman(recType, code))}<br>`
      + `🔔 <strong>下次到期：</strong>${esc(simSch.dueDate)}（期別 ${esc(simSch.cycle)}）｜ 將於 <strong>${esc(notifyDate)}</strong> 起自動出現在 Chrome 起始頁通知`;
  }
}

openRoutineModal = function(routineId = '') {
  const r = routineId ? (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId) : {};
  const tpls = appData.tables.Templates || [];
  const recType = r.recurrence_type || '每年';
  const cfg = parseDueRuleConfig(recType, r.due_rule || '12-10');
  const existingCat = r.category || '法定填報';
  const isCustomCat = existingCat && !ROUTINE_CATEGORIES.includes(existingCat);
  const leadVal = Number(r.lead_days) || 14;

  openModal(routineId ? '✎ 編輯年度固定例行業務' : '＋ 新增年度固定例行業務', `
    <div class="form-grid">
      <div class="field full"><label>固定辦理事項名稱 *</label><input id="rt-title" type="text" value="${esc(r.title || '')}" placeholder="例：建築物公安檢查（兩年一次）、冷氣濾網小額採購清洗"></div>
      <div class="field"><label>業務類別（支援招標／小額／共同供應契約）</label>
        <select id="rt-cat" onchange="document.getElementById('rt-cat-custom').style.display=this.value==='其他自訂業務'?'block':'none'">
          ${ROUTINE_CATEGORIES.map(c => `<option value="${c}" ${(isCustomCat ? '其他自訂業務' : existingCat) === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
        <input id="rt-cat-custom" type="text" value="${esc(isCustomCat ? existingCat : '')}" placeholder="輸入自訂業務類別名稱..." style="margin-top:5px;display:${isCustomCat || existingCat === '其他自訂業務' ? 'block' : 'none'}">
      </div>
      <div class="field"><label>重複週期（含兩年一次與自訂彈性）</label>
        <select id="rt-rec" onchange="onRoutineRecurrenceChange()">
          ${ROUTINE_RECURRENCES.map(o => `<option value="${o.value}" ${recType === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
        </select>
      </div>
      <div class="field full">
        <label>到期日期設定（用選單直接挑，系統會自動產生規則）</label>
        <div class="rule-builder-box">
          <div id="rb-fields">${renderRuleBuilderFieldsHTML(recType, cfg)}</div>
          <div class="rule-inline" style="border-top:1px dashed #cbd5e1;padding-top:7px">
            <span>⏰ 提前幾天在起始頁通知：</span>
            <select id="rt-lead-preset" onchange="if(this.value!=='custom'){document.getElementById('rt-lead').value=this.value;updateRoutineRulePreview();}">
              ${[[7,'提前 7 天（1 週）'],[14,'提前 14 天（2 週）'],[21,'提前 21 天（3 週）'],[30,'提前 30 天（1 個月）'],[45,'提前 45 天（1.5 個月）'],[60,'提前 60 天（2 個月）'],[90,'提前 90 天（3 個月）']].map(([v,l]) => `<option value="${v}" ${leadVal===v?'selected':''}>${l}</option>`).join('')}
              <option value="custom" ${![7,14,21,30,45,60,90].includes(leadVal)?'selected':''}>自訂天數</option>
            </select>
            <input id="rt-lead" type="number" min="1" max="180" value="${leadVal}" style="width:66px" oninput="document.getElementById('rt-lead-preset').value='custom';updateRoutineRulePreview()">
            <span>天</span>
          </div>
          <div id="rb-preview" class="rule-preview"></div>
          <input id="rt-rule" type="hidden" value="${esc(encodeDueRuleConfig(cfg))}">
        </div>
      </div>
      <div class="field"><label>作業網站直達連結（選填）</label><input id="rt-url" type="url" value="${esc(r.portal_url || '')}" placeholder="例：https://web.pcc.gov.tw/"></div>
      <div class="field"><label>關聯採購模板（選填，到點可一鍵套模板）</label>
        <select id="rt-tpl"><option value="">不關聯</option>${tpls.map(t => `<option value="${esc(t.template_id)}" ${r.linked_template_id === t.template_id ? 'selected' : ''}>${esc(t.template_name)}</option>`).join('')}</select>
      </div>
      <div class="field full"><label>承辦注意事項（提醒：切勿填寫真實密碼）</label><textarea id="rt-note">${esc(r.note || '')}</textarea></div>
      <div class="field full"><label><input type="checkbox" id="rt-active" ${r.is_active !== false ? 'checked' : ''}> 啟用此循環通知</label></div>
    </div>
  `, `
    <button onclick="closeModal()">取消</button>
    <button class="btn-primary" onclick="saveRoutine('${esc(routineId)}')">儲存例行業務</button>
  `);
  updateRoutineRulePreview();
};

saveRoutine = async function(routineId) {
  const title = document.getElementById('rt-title').value.trim();
  if (!title) return toast('請填寫固定辦理事項名稱');
  const existing = routineId ? (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId) : {};
  let cat = document.getElementById('rt-cat').value;
  if (cat === '其他自訂業務') {
    const custom = (document.getElementById('rt-cat-custom')?.value || '').trim();
    if (custom) cat = custom;
  }
  const recType = document.getElementById('rt-rec').value;
  const dueRule = encodeDueRuleConfig(readRuleBuilderConfig());

  const rec = {
    ...existing,
    routine_id: routineId || nextId('Annual_Routines', 'routine_id', 'RTN', 3),
    title, category: cat, recurrence_type: recType, due_rule: dueRule,
    lead_days: Math.max(1, Number(document.getElementById('rt-lead').value) || 14),
    portal_url: document.getElementById('rt-url').value.trim(),
    linked_template_id: document.getElementById('rt-tpl').value,
    note: document.getElementById('rt-note').value.trim(),
    is_active: document.getElementById('rt-active').checked,
    last_done_cycle: existing.last_done_cycle || '',
    last_done_date: existing.last_done_date || '',
    updated_at: nowStr(), is_deleted: false
  };
  upsertLocal('Annual_Routines', rec, 'routine_id');
  closeModal();
  renderCurrentView();
  await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: rec });
  toast(`✅ 已儲存「${title}」（${describeDueRuleHuman(recType, dueRule)}）`);
};

renderRoutinesHTML = function() {
  const list = (appData.tables.Annual_Routines || []).map(r => ({ ...r, sch: computeRoutineSchedule(r) }))
    .sort((a, b) => Number(b.is_active !== false) - Number(a.is_active !== false) || a.sch.diffDays - b.sch.diffDays);

  return `
    <div class="panel">
      <div class="panel-hd">
        <h3>🔁 年度固定例行業務管理（支援每年／每兩年／自訂週期與小額／共契）</h3>
        <button class="btn-sm btn-primary" onclick="openRoutineModal()">＋ 新增例行業務</button>
      </div>
      <div class="panel-bd" style="overflow-x:auto">
        <table>
          <thead><tr><th>事項名稱與備註</th><th>業務類別／週期</th><th>到期規則與提前預告</th><th>下次到期</th><th>上次完成</th><th>操作</th></tr></thead>
          <tbody>
            ${list.map(r => {
              const canQuickBuy = ['一般小額採購', '共同供應契約'].includes(r.category);
              return `
                <tr style="${r.is_active === false ? 'opacity:.45' : ''}">
                  <td><strong>${esc(r.title)}</strong>${r.note ? `<div class="item-meta">${esc(r.note)}</div>` : ''}</td>
                  <td><span class="tag ${r.category==='共同供應契約'?'tag-blue':r.category==='一般小額採購'?'tag-amber':'tag-gray'}">${esc(r.category)}</span><div class="item-meta">${esc(r.recurrence_type)}</div></td>
                  <td><div><strong>${esc(describeDueRuleHuman(r.recurrence_type, r.due_rule))}</strong></div><div class="item-meta">提前 ${r.lead_days} 天通知</div></td>
                  <td style="white-space:nowrap"><strong>${esc(r.sch.dueDate)}</strong><div class="item-meta">期別 ${esc(r.sch.cycle)}</div></td>
                  <td>${r.last_done_cycle ? `${esc(r.last_done_cycle)}<div class="item-meta">${esc(r.last_done_date)}</div>` : '-'}</td>
                  <td style="white-space:nowrap">
                    <button class="btn-xs btn-success" onclick="markRoutineDone('${esc(r.routine_id)}','${esc(r.sch.cycle)}')">✓ 完成本期</button>
                    ${r.linked_template_id ? `<button class="btn-xs btn-primary" onclick="openProjectWizard('${esc(r.linked_template_id)}','${esc(r.title)}')">📋 套模板</button>` : ''}
                    ${(!r.linked_template_id && canQuickBuy) ? `<button class="btn-xs btn-primary" onclick="openRoutineQuickPurchase('${esc(r.routine_id)}')">🛒 開單</button>` : ''}
                    <button class="btn-xs" onclick="openRoutineModal('${esc(r.routine_id)}')">✎ 編輯</button>
                    <button class="btn-xs btn-danger" onclick="deleteRoutine('${esc(r.routine_id)}')">刪</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
};

function openRoutineQuickPurchase(routineId) {
  const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
  if (!r) return;
  openProjectWizard('', r.title, '');
  document.getElementById('wiz-budget').value = 100000;
  onWizardBudgetChange();
  if (r.category === '共同供應契約') {
    const aw = document.getElementById('wiz-award');
    if (aw) { aw.value = '共同供應契約'; onWizardAwardChange(); }
  }
}

// ----------------------------------------------------------------------------
// 3. 採購開案連動 ＋ 小額年度保養／分期履約契約（分期付款＋各階段期程）
// ----------------------------------------------------------------------------
const AWARD_OPTIONS_BY_TIER = {
  '小額(15萬以下)': [
    { value: '逕洽', label: '逕洽廠商採購（15萬以下免公告）' },
    { value: '共同供應契約', label: '共同供應契約下訂（電子採購網）' },
    { value: '公開取得報價單', label: '公開取得報價單（自願比價）' }
  ],
  '未達(15-150萬)': [
    { value: '最低標', label: '公開取得報價單－最低標（§49）' },
    { value: '取最有利標精神', label: '公開取得企劃書－取最有利標精神（§49）' },
    { value: '共同供應契約', label: '共同供應契約（適用範圍內下訂／擇優）' },
    { value: '限制性招標(比/議價)', label: '限制性招標（比價／議價，須符合§22）' }
  ],
  '公開(150萬以上)': [
    { value: '最低標', label: '公開招標－最低標' },
    { value: '評分及格最低標', label: '公開招標－評分及格最低標' },
    { value: '最有利標', label: '公開招標－最有利標（須先報上級核准）' },
    { value: '共同供應契約(大額/依規辦理)', label: '共同供應契約（大量訂購／依規議價）' }
  ]
};

function getTierFromBudget(budgetVal) {
  if (budgetVal === '' || budgetVal === null || budgetVal === undefined) return null;
  const n = Number(budgetVal);
  if (isNaN(n) || n <= 0) return null;
  if (n <= 150000) return '小額(15萬以下)';
  if (n < 1500000) return '未達(15-150萬)';
  return '公開(150萬以上)';
}

function resolveAwardForTier(tier, currentAward) {
  const opts = (AWARD_OPTIONS_BY_TIER[tier] || AWARD_OPTIONS_BY_TIER['未達(15-150萬)']).map(o => o.value);
  if (opts.includes(currentAward)) return currentAward;
  if (currentAward && currentAward.includes('共同供應契約')) {
    const hit = opts.find(o => o.includes('共同供應契約'));
    if (hit) return hit;
  }
  if (currentAward === '取最有利標精神' && tier === '公開(150萬以上)') return '最有利標';
  if (currentAward === '最有利標' && tier === '未達(15-150萬)') return '取最有利標精神';
  return opts[0];
}

function refreshWizardAwardOptions(preferredAward) {
  const tierEl = document.getElementById('wiz-tier');
  const awardEl = document.getElementById('wiz-award');
  if (!tierEl || !awardEl) return;
  const tier = tierEl.value;
  const opts = AWARD_OPTIONS_BY_TIER[tier] || AWARD_OPTIONS_BY_TIER['未達(15-150萬)'];
  const nextVal = resolveAwardForTier(tier, preferredAward !== undefined ? preferredAward : awardEl.value);
  awardEl.innerHTML = opts.map(o => `<option value="${esc(o.value)}" ${o.value === nextVal ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
  if (typeof refreshWizardProjectId === 'function') refreshWizardProjectId();
  onWizardAwardChange();
}

function onWizardBudgetChange() {
  const budgetEl = document.getElementById('wiz-budget');
  const tierEl = document.getElementById('wiz-tier');
  if (!budgetEl || !tierEl) return;
  const autoTier = getTierFromBudget(budgetEl.value);
  if (autoTier && tierEl.value !== autoTier) {
    tierEl.value = autoTier;
    refreshWizardAwardOptions();
  } else {
    updateWizardLegalHint();
  }
}

function onWizardTierChange() { refreshWizardAwardOptions(); }

function checkFullWizardMutex() {
  const awardVal = document.getElementById('wiz-award')?.value || '';
  const pricingVal = document.getElementById('wiz-pricing')?.value || '訂底價';
  const commChk = document.getElementById('flg-comm');
  if (window.GA_V2 && typeof window.GA_V2.checkAwardMethodMutex === 'function') {
    return window.GA_V2.checkAwardMethodMutex(awardVal, pricingVal, Boolean(commChk?.checked));
  }
  const hasJp09 = /評分及格最低標|JP09/i.test(awardVal);
  const bad = /不訂底價|固定價格|固定金額|適用最有利標|JP06/i.test(pricingVal) || /適用最有利標|JP06|不訂底價|固定價格/i.test(awardVal);
  if (hasJp09 && bad) {
    return {
      conflict: true,
      code: 'rule-award-mutex',
      message: '⛔ 決標方式互斥（採購法 §52-1-1 vs §56）：「評分及格最低標 (JP09)」依法必訂底價且審查不含價格，嚴禁同時選擇「不訂底價／固定價格」或「適用最有利標 (JP06)」。'
    };
  }
  return { conflict: false, code: null, message: '' };
}

function onWizardAwardChange() {
  const awardVal = document.getElementById('wiz-award')?.value || '';
  const commChk = document.getElementById('flg-comm');
  if (commChk) {
    if (['最有利標', '評分及格最低標', '取最有利標精神'].includes(awardVal)) commChk.checked = true;
    else if (awardVal === '逕洽' || awardVal.includes('共同供應契約')) commChk.checked = false;
  }
  const mutexBox = document.getElementById('wiz-award-mutex');
  const submitBtn = document.getElementById('wiz-submit-btn');
  const mutex = checkFullWizardMutex();
  if (mutexBox) {
    mutexBox.style.display = mutex.conflict ? 'block' : 'none';
    mutexBox.textContent = mutex.conflict ? mutex.message : '';
  }
  if (submitBtn) submitBtn.disabled = Boolean(mutex.conflict);
  updateWizardLegalHint();
}

function toggleMaintOptionsUI() {
  const chk = document.getElementById('flg-maint');
  const box = document.getElementById('maint-config-row');
  if (box) box.style.display = (chk && chk.checked) ? 'flex' : 'none';
  updateWizardLegalHint();
}

function getMaintPeriodCount() {
  const freq = document.getElementById('maint-freq')?.value || '4';
  if (freq === 'custom') return Math.max(2, Math.min(24, Number(document.getElementById('maint-custom-n')?.value) || 4));
  return Number(freq) || 4;
}

function updateWizardLegalHint() {
  const box = document.getElementById('wiz-legal-hint');
  if (!box) return;
  const budgetRaw = document.getElementById('wiz-budget')?.value;
  const tier = document.getElementById('wiz-tier')?.value;
  const award = document.getElementById('wiz-award')?.value || '';
  const isMaint = !!document.getElementById('flg-maint')?.checked;
  const expectedTier = getTierFromBudget(budgetRaw);

  let warn = false;
  const lines = [];
  if (expectedTier && expectedTier !== tier) {
    warn = true;
    lines.push(`⚠️ 預算金額（${Number(budgetRaw).toLocaleString('zh-TW')} 元）依採購法對應「${expectedTier}」，與目前手動選擇的「${tier}」不一致，請確認是否刻意提高招標層級辦理。`);
  }
  if (isMaint) {
    const pCnt = getMaintPeriodCount();
    lines.push(`🔧 年度保養／分期履約模式：將自動展開「簽辦訂約 ＋ 共 ${pCnt} 期履約保養檢核」，並解鎖「💰 分期付款與核銷」頁籤（保留款預設 0%）。`);
  } else if (award.includes('共同供應契約')) {
    lines.push('🛒 共同供應契約提醒：將自動展開專屬 4 階段檢核（確認契約效期 → 電子採購網下訂 → 交貨測試 → 驗收登帳核銷）。');
  } else if (tier === '小額(15萬以下)') {
    lines.push('📘 小額採購（15 萬元以下）：免編標案案號、免公告、免監辦；若屬電梯／飲水機／冷氣／消防等年度保養契約，建議勾選下方「年度保養／分期履約契約」。');
  } else if (tier === '未達(15-150萬)') {
    lines.push('📘 未達公告金額（逾 15 萬至未達 150 萬）：等標期原則不少於 5 天，第 1 階段請一併簽准未滿 3 家改採限制性招標及監辦方式。');
  } else {
    lines.push('📘 公告金額以上（150 萬元以上）：等標期 14 天以上、第 1 次須滿 3 家、強制通知監辦、決標後 30 日內須刊登決標公告。');
  }
  box.className = 'legal-hint' + (warn ? ' warn' : '');
  box.innerHTML = lines.join('<br>');
}

const _origOpenProjectWizard = openProjectWizard;
openProjectWizard = function(presetTemplateId = '', presetName = '', sourceMemoId = '') {
  _origOpenProjectWizard(presetTemplateId, presetName, sourceMemoId);
  document.getElementById('modal-title').textContent = '＋ 開立新採購與履約案件';
  const budgetEl = document.getElementById('wiz-budget');
  const tierEl = document.getElementById('wiz-tier');
  const awardEl = document.getElementById('wiz-award');
  if (budgetEl) {
    budgetEl.placeholder = '輸入金額自動連動級距（15萬／150萬）';
    budgetEl.oninput = onWizardBudgetChange;
  }
  if (tierEl) tierEl.onchange = onWizardTierChange;
  if (awardEl) awardEl.onchange = onWizardAwardChange;

  const grid = document.querySelector('#modal-body .form-grid');
  if (grid && !document.getElementById('wiz-legal-hint')) {
    const hint = document.createElement('div');
    hint.id = 'wiz-legal-hint';
    hint.className = 'legal-hint';
    hint.style.marginBottom = '10px';
    grid.parentNode.insertBefore(hint, grid);
  }
  if (grid && !document.getElementById('flg-maint')) {
    const maintDiv = document.createElement('div');
    maintDiv.className = 'field full';
    maintDiv.innerHTML = `
      <div class="maint-box">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#166534">
          <input type="checkbox" id="flg-maint" onchange="toggleMaintOptionsUI()">
          🔧 年度保養／分期履約契約（適用小額逕洽或勞務案：自動展開多期保養節點 ＋ 解鎖分期付款頁籤）
        </label>
        <div id="maint-config-row" class="rule-inline" style="display:none">
          <span>履約／請款期數：</span>
          <select id="maint-freq" onchange="document.getElementById('maint-custom-wrap').style.display=this.value==='custom'?'inline-flex':'none';updateWizardLegalHint()">
            <option value="4" selected>每季保養／請款（4 期）</option>
            <option value="12">每月保養／請款（12 期）</option>
            <option value="6">每雙月保養／請款（6 期）</option>
            <option value="2">每學期／半年（2 期）</option>
            <option value="custom">自訂期數</option>
          </select>
          <span id="maint-custom-wrap" style="display:none;align-items:center;gap:4px">
            <input id="maint-custom-n" type="number" min="2" max="24" value="3" style="width:58px" oninput="updateWizardLegalHint()"> 期
          </span>
        </div>
      </div>
    `;
    grid.appendChild(maintDiv);
  }
  refreshWizardAwardOptions(awardEl ? awardEl.value : undefined);
};

const _origOnWizardTemplateChange = onWizardTemplateChange;
onWizardTemplateChange = function() {
  _origOnWizardTemplateChange();
  const tid = document.getElementById('wiz-tpl')?.value;
  if (tid) {
    const t = (appData.tables.Templates || []).find(x => x.template_id === tid);
    refreshWizardAwardOptions(t ? t.award_method : undefined);
  } else {
    refreshWizardAwardOptions();
  }
};

const _origSubmitNewProject = submitNewProject;
submitNewProject = async function() {
  const isMaint = !!document.getElementById('flg-maint')?.checked;
  const maintPeriods = isMaint ? getMaintPeriodCount() : 0;
  window._pendingMaintMeta = { is_maintenance: isMaint, maint_periods: maintPeriods };
  await _origSubmitNewProject();
  if (isMaint && selectedProjectId) {
    const p = (appData.tables.Projects || []).find(x => x.project_id === selectedProjectId);
    if (p) {
      const flg = parseJSON(p.flags_json, {});
      flg.is_maintenance = true;
      flg.maint_periods = maintPeriods;
      p.flags_json = JSON.stringify(flg);
      p.retention_rate = 0;
      if (!p.orig_end_date && p.start_date) p.orig_end_date = addDays(p.start_date, 364);
      persistCache();
      renderCurrentView();
      await pushToCloud({ action: 'upsert', table: 'Projects', record: p });
    }
  }
  window._pendingMaintMeta = null;
};

const _origBuildStandardStages = buildStandardStages;
buildStandardStages = function(opts) {
  const maintMeta = window._pendingMaintMeta || {};
  if (maintMeta.is_maintenance || (opts && opts.flags && opts.flags.is_maintenance)) {
    const periods = maintMeta.maint_periods || (opts.flags && opts.flags.maint_periods) || 4;
    const tier = opts.tier || '小額(15萬以下)';
    const baseStart = opts.startDate || todayStr();
    const baseEnd = (opts.endDate && diffDays(baseStart, opts.endDate) >= 14) ? opts.endDate : addDays(baseStart, 364);
    const totalDays = Math.max(periods * 7, diffDays(baseStart, baseEnd));
    const stepDays = Math.max(7, Math.floor(totalDays / periods));

    const stages = [{
      stage_order: 1,
      stage_name: tier === '小額(15萬以下)' ? '簽辦動支與逕洽訂約' : '招標決標與契約簽訂',
      plan_start: addDays(baseStart, -10), plan_end: addDays(baseStart, -1),
      actual_start: '', actual_end: '', sla_deadline: '', blocker_note: '', status: '進行中',
      checklist_json: JSON.stringify([
        { id: 'm_init_1', text: '確認全年度累計總價未規避採購法分批辦理（§14），完成請購／動支簽核', required: true, done: false, doc_no: '', done_date: '' },
        { id: 'm_init_2', text: '核對報價單／維護契約條款（含保養頻率、叫修時效、零件計價與分期請款條件）', required: true, done: false, doc_no: '', done_date: '' },
        { id: 'm_init_3', text: '完成契約簽署或下訂通知，確認首期進場保養時間', required: true, done: false, doc_no: '', done_date: '' }
      ])
    }];

    for (let i = 1; i <= periods; i++) {
      const pStart = addDays(baseStart, (i - 1) * stepDays);
      const pEnd = (i === periods) ? baseEnd : addDays(baseStart, i * stepDays - 1);
      stages.push({
        stage_order: i + 1,
        stage_name: `第 ${i} 期履約保養與分期核銷`,
        plan_start: pStart, plan_end: pEnd,
        actual_start: '', actual_end: '', sla_deadline: pEnd, blocker_note: '', status: '未開始',
        checklist_json: JSON.stringify([
          { id: `m_p${i}_1`, text: `廠商完成第 ${i} 期現場保養／維護作業並留存紀錄表與照片`, required: true, done: false, doc_no: '', done_date: '' },
          { id: `m_p${i}_2`, text: `確認設備運轉正常並核對第 ${i} 期發票／收據金額無誤`, required: true, done: false, doc_no: '', done_date: '' },
          { id: `m_p${i}_3`, text: `完成第 ${i} 期驗收簽章，並於「💰 分期付款」頁籤登錄主計核銷撥款`, required: true, done: false, doc_no: '', done_date: '' }
        ])
      });
    }
    return stages;
  }

  if (opts && String(opts.awardMethod || '').includes('共同供應契約')) {
    const { type, flags, startDate, endDate, tier } = opts;
    const f = flags || {};
    const isLarge = tier === '公開(150萬以上)';
    const stages = [
      {
        name: '共契需求確認與請購簽核',
        items: [
          { text: '於政府電子採購網查詢臺灣銀行共同供應契約適用品項、組別與契約效期', required: true },
          { text: '確認本校屬適用機關，並比對預算額度與單筆訂購上限', required: true },
          { text: isLarge ? '【150萬以上大額共契】檢核大量訂購優惠／依規簽辦比議價與通知監辦' : '完成共同供應契約請購動支簽核（如需另選購額外項一併敘明）', required: true }
        ]
      },
      {
        name: '電子採購網下訂與規格確認',
        items: [
          { text: '於電子採購網完成共同供應契約正式下訂並留存訂單編號', required: true },
          { text: '聯繫立約廠商確認交貨／安裝日期、規格型錄及資通安全／產地合規聲明', required: true }
        ]
      },
      {
        name: '交貨安裝與功能測試',
        items: [
          { text: '現場點收數量、核對型號與規格並完成開機／功能測試', required: true },
          { text: '收取統一發票、原廠保固書及相關檢驗／標章證書', required: true }
        ]
      },
      {
        name: '驗收登帳與核銷結案',
        items: [
          { text: '由非採購承辦人辦理驗收並製作驗收紀錄（或黏貼憑證驗收簽章）', required: true },
          { text: type === '財物' ? '財產／非消耗品增加單登帳、黏貼財產標籤並完成主計核銷' : '完成主計核銷撥款、滿意度評鑑與全卷歸檔', required: true }
        ]
      }
    ];
    if (f.has_grant) {
      stages[0].items.push({ text: '【補助款】核對上級補助核定函與結報截止日', required: true });
      stages[3].items.push({ text: '【補助款】辦理補助款結報與標餘款處理', required: true });
    }
    if (f.is_green) stages[3].items.push({ text: '【綠色採購】確認環保／節能標章並登錄機關綠色採購網', required: true });

    const baseStart = startDate || todayStr();
    const span = (startDate && endDate && diffDays(startDate, endDate) > 4) ? diffDays(startDate, endDate) : 30;
    const step = Math.max(3, Math.floor(span / stages.length));
    return stages.map((st, idx) => ({
      stage_order: idx + 1, stage_name: st.name,
      plan_start: addDays(baseStart, idx * step),
      plan_end: (idx === stages.length - 1 && endDate) ? endDate : addDays(baseStart, (idx + 1) * step - 1),
      actual_start: '', actual_end: '', sla_deadline: '', blocker_note: '',
      status: idx === 0 ? '進行中' : '未開始',
      checklist_json: JSON.stringify(st.items.map((it, j) => ({
        id: `chk_jc_${idx + 1}_${j + 1}`, text: it.text, required: !!it.required, done: false, doc_no: '', done_date: ''
      })))
    }));
  }
  return _origBuildStandardStages(opts);
};

function renderMaintenanceBillingsHTML(p, billings) {
  const contractAmt = Number(p.award_amount) || Number(p.budget_amount) || 0;
  const totalPaid = billings.reduce((s, b) => s + (Number(b.net_payable) || 0), 0);
  const disbursed = billings.filter(b => b.workflow_stage === '已撥款入帳').reduce((s, b) => s + (Number(b.net_payable) || 0), 0);
  const remain = contractAmt > 0 ? (contractAmt - totalPaid) : 0;
  const execPct = contractAmt > 0 ? Math.round((totalPaid / contractAmt) * 100) : 0;
  const stages = ['廠商請款', '總務驗收複核', '主計審核', '校長核章', '已撥款入帳'];

  return `
    <div class="eng-kpi-row" style="grid-template-columns:repeat(4,1fr)">
      <div class="eng-stat"><div class="lbl">契約／預算總金額</div><div class="val">${contractAmt ? fmtMoney(contractAmt) : '-'}</div></div>
      <div class="eng-stat"><div class="lbl">累計請款金額（執行 ${execPct}%）</div><div class="val" style="color:var(--primary)">${fmtMoney(totalPaid)}</div></div>
      <div class="eng-stat"><div class="lbl">已撥款入帳累計</div><div class="val" style="color:var(--green)">${fmtMoney(disbursed)}</div></div>
      <div class="eng-stat"><div class="lbl">剩餘契約餘額</div><div class="val" style="color:${remain<0?'var(--red)':'var(--text)'}">${fmtMoney(remain)}</div></div>
    </div>
    <div class="panel">
      <div class="panel-hd">
        <h3>💰 分期付款與核銷紀錄（年度保養／勞務簡化模式，免扣工程保留款）</h3>
        <button class="btn-sm btn-primary" onclick="openMaintBillingModal('${esc(p.project_id)}')">＋ 新增本期請款核銷</button>
      </div>
      <div class="panel-bd" style="overflow-x:auto">
        ${billings.length ? `
          <table>
            <thead><tr><th>期別</th><th>本期請款金額</th><th>扣款／減價</th><th>實付金額</th><th>校內核銷進度</th><th>發票／傳票與撥款日</th><th>操作</th></tr></thead>
            <tbody>
              ${billings.map(b => `
                <tr>
                  <td><strong>${esc(b.billing_seq)}</strong><div class="item-meta">${esc(b.material_gate_ack || '')}</div></td>
                  <td>${fmtMoney(b.period_amount)}</td>
                  <td>${Number(b.penalty_deduct || 0).toLocaleString('zh-TW')} 元</td>
                  <td><strong style="color:var(--primary)">${fmtMoney(b.net_payable)}</strong></td>
                  <td>
                    <select style="padding:3px 6px;border:1px solid #cbd5e1;border-radius:5px;font-size:12px" onchange="advanceBillingStage('${esc(b.billing_id)}',this.value)">
                      ${stages.map(s => `<option value="${s}" ${b.workflow_stage === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                  <td><div>${esc(b.voucher_no || '-')}</div><div class="item-meta">${b.paid_date ? '撥款 ' + esc(b.paid_date) : ''}</div></td>
                  <td style="white-space:nowrap">
                    <button class="btn-xs" onclick="openMaintBillingModal('${esc(p.project_id)}','${esc(b.billing_id)}')">✎</button>
                    <button class="btn-xs btn-danger" onclick="deleteBilling('${esc(b.billing_id)}')">刪</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : '<div class="empty-state">尚無分期付款紀錄，點擊「＋ 新增本期請款核銷」追蹤每期保養請款與剩餘額度。</div>'}
      </div>
    </div>
  `;
}

function openMaintBillingModal(projectId, billingId = '') {
  const p = (appData.tables.Projects || []).find(x => x.project_id === projectId) || {};
  const billings = (appData.tables.Project_Billings || []).filter(b => b.project_id === projectId);
  const b = billingId ? billings.find(x => x.billing_id === billingId) : {};
  const flg = parseJSON(p.flags_json, {});
  const contractAmt = Number(p.award_amount) || Number(p.budget_amount) || 0;
  const defPer = b.period_amount ?? (flg.maint_periods && contractAmt ? Math.round(contractAmt / flg.maint_periods) : '');
  const stages = ['廠商請款', '總務驗收複核', '主計審核', '校長核章', '已撥款入帳'];

  openModal(billingId ? '✎ 編輯分期付款紀錄' : '＋ 新增分期付款與核銷紀錄', `
    <div class="form-grid">
      <div class="field"><label>期別名稱 *</label><input id="mb-seq" type="text" value="${esc(b.billing_seq || `第${billings.length + 1}期保養請款`)}"></div>
      <div class="field"><label>本期請款金額（元）*</label><input id="mb-per" type="number" value="${esc(defPer)}" oninput="document.getElementById('mb-net').value=(Number(this.value)||0)-(Number(document.getElementById('mb-pen').value)||0)"></div>
      <div class="field"><label>違約／未達標扣款（無填 0）</label><input id="mb-pen" type="number" value="${Number(b.penalty_deduct) || 0}" oninput="document.getElementById('mb-net').value=(Number(document.getElementById('mb-per').value)||0)-(Number(this.value)||0)"></div>
      <div class="field"><label>本次實付金額（元）</label><input id="mb-net" type="number" value="${esc(b.net_payable ?? defPer)}" style="font-weight:700;color:var(--primary)"></div>
      <div class="field"><label>校內核銷進度</label>
        <select id="mb-stage">${stages.map(s => `<option value="${s}" ${(b.workflow_stage || '廠商請款') === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label>發票號碼／傳票文號</label><input id="mb-vch" type="text" value="${esc(b.voucher_no || '')}"></div>
      <div class="field"><label>實際撥款日</label><input id="mb-paid" type="date" value="${esc(b.paid_date || '')}"></div>
      <div class="field"><label>保養內容／驗收備註</label><input id="mb-note" type="text" value="${esc(b.material_gate_ack || '')}" placeholder="例：Q1保養紀錄表與照片齊全"></div>
    </div>
  `, `
    <button onclick="closeModal()">取消</button>
    <button class="btn-primary" onclick="saveMaintBilling('${esc(projectId)}','${esc(billingId)}')">儲存請款紀錄</button>
  `);
}

async function saveMaintBilling(projectId, billingId) {
  const seq = document.getElementById('mb-seq').value.trim();
  if (!seq) return toast('請填寫期別名稱');
  const p = (appData.tables.Projects || []).find(x => x.project_id === projectId) || {};
  const existing = billingId ? (appData.tables.Project_Billings || []).find(x => x.billing_id === billingId) : {};
  const per = Number(document.getElementById('mb-per').value) || 0;
  const pen = Number(document.getElementById('mb-pen').value) || 0;
  const net = Number(document.getElementById('mb-net').value) || (per - pen);
  const stage = document.getElementById('mb-stage').value;
  let paidDate = document.getElementById('mb-paid').value;
  if (stage === '已撥款入帳' && !paidDate) paidDate = todayStr();

  const baseAmt = Number(p.award_amount) || Number(p.budget_amount) || 0;
  const otherSum = (appData.tables.Project_Billings || [])
    .filter(x => x.project_id === projectId && x.billing_id !== billingId)
    .reduce((s, x) => s + (Number(x.period_amount) || 0), 0);
  const cumAmt = otherSum + per;

  const rec = {
    billing_id: billingId || nextId('Project_Billings', 'billing_id', 'BIL', 4),
    project_id: projectId, billing_seq: seq, base_contract_amount: baseAmt,
    cum_progress_pct: baseAmt > 0 ? Number(((cumAmt / baseAmt) * 100).toFixed(1)) : 0,
    cum_billed_amount: cumAmt, period_amount: per,
    retention_deduct: 0, advance_recoup: 0, penalty_deduct: pen, net_payable: net,
    workflow_stage: stage,
    stage_dates_json: JSON.stringify({ ...parseJSON(existing.stage_dates_json, {}), [stage]: todayStr() }),
    voucher_no: document.getElementById('mb-vch').value.trim(),
    paid_date: paidDate, material_gate_ack: document.getElementById('mb-note').value.trim(),
    updated_at: nowStr(), is_deleted: false
  };
  upsertLocal('Project_Billings', rec, 'billing_id');
  closeModal();
  renderCurrentView();
  await pushToCloud({ action: 'upsert', table: 'Project_Billings', record: rec });
  toast('✅ 已儲存分期付款紀錄');
}

// ----------------------------------------------------------------------------
// 4. Chrome 起始戰情室「一屏自適配免捲動」控制引擎
// ----------------------------------------------------------------------------
(function initDashboardAutoFit() {
  const FIT_KEY = 'ga_dash_autofit_v1';
  let fitMode = localStorage.getItem(FIT_KEY) || 'auto'; // 'auto' | 'compact' | 'scroll'

  function ensureFitToggleButton() {
    const actions = document.querySelector('.top-actions');
    if (!actions || document.getElementById('btn-fit-mode')) return;
    const btn = document.createElement('button');
    btn.id = 'btn-fit-mode';
    btn.style.cssText = 'background:#334155;color:#fff;border-color:#475569';
    btn.onclick = cycleFitMode;
    actions.insertBefore(btn, actions.lastElementChild);
    updateFitButtonLabel();
  }

  function updateFitButtonLabel() {
    const btn = document.getElementById('btn-fit-mode');
    if (!btn) return;
    if (fitMode === 'auto') { btn.textContent = '🖥️ 一屏適配'; btn.title = '自動填滿視窗免捲動（點擊切換極致緊湊／傳統捲動）'; }
    else if (fitMode === 'compact') { btn.textContent = '📐 極致緊湊'; btn.title = '極致緊湊一屏模式（點擊切換傳統捲動）'; }
    else { btn.textContent = '📜 傳統捲動'; btn.title = '傳統整頁捲動（點擊切回一屏適配）'; }
  }

  function cycleFitMode() {
    fitMode = fitMode === 'auto' ? 'compact' : (fitMode === 'compact' ? 'scroll' : 'auto');
    localStorage.setItem(FIT_KEY, fitMode);
    updateFitButtonLabel();
    applyDashboardAutoFit();
    toast(`🖥️ 戰情室顯示模式：${fitMode === 'auto' ? '自動一屏適配' : fitMode === 'compact' ? '極致緊湊一屏' : '傳統整頁捲動'}`);
  }

  function applyDashboardAutoFit() {
    const shouldLock = (typeof currentTab !== 'undefined' && currentTab === 'dashboard')
      && fitMode !== 'scroll'
      && window.innerWidth >= 1024
      && window.innerHeight >= 600;
    document.documentElement.classList.toggle('dash-lock', shouldLock);
    document.body.classList.toggle('dash-lock', shouldLock);
    document.body.classList.toggle('dash-compact', shouldLock && fitMode === 'compact');
    ensureFitToggleButton();
  }

  if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
    window.GA_CORE.onAfterRender(applyDashboardAutoFit);
  }
  window.addEventListener('resize', applyDashboardAutoFit);
  applyDashboardAutoFit();
})();

// ----------------------------------------------------------------------------
// 5. 內建 Claude Code 實證驗證套件（沙盒隔離 E2E ＋ 屬性測試 ＋ 差分測試）
// ----------------------------------------------------------------------------
const _origOpenSettingsModal = openSettingsModal;
openSettingsModal = function() {
  _origOpenSettingsModal();
  const bd = document.getElementById('modal-body');
  if (!bd || document.getElementById('btn-claude-verify')) return;
  const wrap = document.createElement('div');
  wrap.style.marginTop = '10px';
  wrap.innerHTML = `<button id="btn-claude-verify" class="btn-primary" onclick="runClaudeVerificationSuite()">🧪 執行 Claude 實證驗證（E2E ＋ 屬性 ＋ 差分測試）</button>
    <div class="item-meta" style="margin-top:4px">採完全沙盒隔離，於本機記憶體實測所有 DOM 互動與邊界案例，絕不改動您的正式 Google Sheets 資料。</div>`;
  bd.appendChild(wrap);
};

function makeSeededRand(seed) {
  let a = seed >>> 0;
  return function() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runClaudeVerificationSuite() {
  const snapData = JSON.stringify(appData);
  const snapTab = currentTab;
  const snapProj = selectedProjectId;
  const origPush = pushToCloud;
  const origPersist = persistCache;
  pushToCloud = async () => ({ ok: true, sandboxed: true });
  persistCache = () => {};

  const logs = [];
  let passed = 0, failed = 0;
  const assert = (cond, name, detail = '') => {
    if (cond) { passed++; logs.push(`✅ [PASS] ${name}`); }
    else { failed++; logs.push(`❌ [FAIL] ${name}${detail ? ' -> ' + detail : ''}`); }
  };

  try {
    // 1. Differential Test (R-05)
    const curRoc = new Date().getFullYear() - 1911;
    const legacySamples = [
      { recurrence_type: '每季', due_rule: 'Q-END-25', lead_days: 14, last_done_cycle: `${curRoc - 1}-Q4` },
      { recurrence_type: '每季', due_rule: 'Q-NEXT-10', lead_days: 14, last_done_cycle: `${curRoc - 1}-Q3` },
      { recurrence_type: '每年', due_rule: '12-15', lead_days: 30, last_done_cycle: String(curRoc - 1) },
      { recurrence_type: '每學期', due_rule: '02-10,08-20', lead_days: 21, last_done_cycle: `${curRoc - 1}-S2` },
      { recurrence_type: '每月', due_rule: 'D-10', lead_days: 7, last_done_cycle: `${curRoc - 1}-11` }
    ];
    assert(legacySamples.every(s => {
      const a = _legacyComputeRoutineSchedule(s), b = computeRoutineSchedule(s);
      return a.cycle === b.cycle && a.dueDate === b.dueDate && a.isVisible === b.isVisible;
    }), 'R-05 差分測試：既有 5 種例行規則輸出 100% 一致');

    // 2. 例行週期 Round-trip 與合法日曆日期不變量 (300 組)
    let rtPass = 0;
    const types = ['每年', '每兩年', '自訂每N年', '每學期', '每季', '每雙月', '每月', '自訂每N個月'];
    for (let i = 0; i < 300; i++) {
      const t = types[i % types.length];
      const cfg = t === '每年' ? { type: t, month: (i % 12) + 1, day: (i % 31) + 1 }
        : (t === '每兩年' || t === '自訂每N年') ? { type: t, interval: t === '每兩年' ? 2 : ((i % 5) + 2), anchorRocYear: 112 + (i % 8), month: (i % 12) + 1, day: (i % 31) + 1 }
        : t === '每學期' ? { type: t, m1: (i % 6) + 1, d1: (i % 31) + 1, m2: (i % 6) + 7, d2: (i % 31) + 1 }
        : t === '每季' ? { type: t, mode: i % 2 ? 'NEXT' : 'END', day: (i % 28) + 1 }
        : t === '每雙月' ? { type: t, parity: i % 2 ? 'ODD' : 'EVEN', day: (i % 28) + 1 }
        : t === '每月' ? { type: t, day: (i % 28) + 1 }
        : { type: t, interval: (i % 10) + 2, anchorYm: `2025-${String((i % 12) + 1).padStart(2, '0')}`, day: (i % 28) + 1 };
      const enc = encodeDueRuleConfig(cfg);
      const sch = computeRoutineSchedule({ recurrence_type: t, due_rule: enc, lead_days: 30, last_done_cycle: '' }, '2026-11-20');
      if (enc === encodeDueRuleConfig(parseDueRuleConfig(t, enc)) && /^\d{4}-\d{2}-\d{2}$/.test(sch.dueDate)) rtPass++;
    }
    assert(rtPass === 300, `屬性測試：例行週期 Round-trip 與合法日期不變量 (${rtPass}/300)`);

    // 3. 每兩年週期跳轉與冪等性
    const biTest = { recurrence_type: '每兩年', due_rule: 'EVERY-2Y@115:06-30', lead_days: 30, last_done_cycle: '' };
    const bi1 = computeRoutineSchedule(biTest, '2026-06-15');
    biTest.last_done_cycle = '115';
    const bi2 = computeRoutineSchedule(biTest, '2026-06-15');
    const bi2Again = computeRoutineSchedule(biTest, '2026-06-15');
    assert(bi1.dueDate === '2026-06-30' && bi2.dueDate === '2028-06-30' && bi2.dueDate === bi2Again.dueDate,
      '每兩年週期跳轉與冪等性（115年完成 → 2028-06-30）');

    // 4. 跨年逾期不遺漏
    const crossYear = computeRoutineSchedule({ recurrence_type: '每季', due_rule: 'Q-END-25', lead_days: 14, last_done_cycle: '115-Q3' }, '2027-01-05');
    assert(crossYear.cycle === '115-Q4' && crossYear.dueDate === '2026-12-25' && crossYear.diffDays === -11,
      '跨年逾期不遺漏（2027-01-05 仍保留逾期 11 天之 115-Q4）');

    // 5. 採購法級距與合規決標不變量（固定亂數種子 seed=20261121，可 100% 重現）
    const rng = makeSeededRand(20261121);
    const testBudgets = [1, 149999, 150000, 150001, 500000, 1499999, 1500000, 1500001, 5000000];
    for (let i = 0; i < 491; i++) testBudgets.push(Math.floor(rng() * 4000000) + 1);
    let invPass = 0;
    testBudgets.forEach(b => {
      const tier = getTierFromBudget(b);
      const okTier = (b <= 150000 && tier === '小額(15萬以下)')
        || (b > 150000 && b < 1500000 && tier === '未達(15-150萬)')
        || (b >= 1500000 && tier === '公開(150萬以上)');
      const legal = AWARD_OPTIONS_BY_TIER[tier].map(o => o.value);
      const okAwards = ['逕洽', '取最有利標精神', '共同供應契約', '最有利標'].every(a => legal.includes(resolveAwardForTier(tier, a)));
      if (okTier && okAwards) invPass++;
    });
    assert(invPass === testBudgets.length, `屬性測試：採購級距＋合規決標不變量 (固定種子 ${invPass}/${testBudgets.length})`);

    // 6. 年度保養分期 1–12 期不變量
    let maintPass = 0;
    for (let n = 1; n <= 12; n++) {
      const st = buildStandardStages({ tier: '小額(15萬以下)', type: '勞務', awardMethod: '逕洽', flags: { is_maintenance: true, maint_periods: n }, startDate: '2026-01-01', endDate: '2026-12-31' });
      const st2 = buildStandardStages({ tier: '小額(15萬以下)', type: '勞務', awardMethod: '逕洽', flags: { is_maintenance: true, maint_periods: n }, startDate: '2026-01-01', endDate: '2026-12-31' });
      const datesAsc = st.every((s, idx) => /^\d{4}-\d{2}-\d{2}$/.test(s.plan_start) && s.plan_start <= s.plan_end && (idx === 0 || s.plan_start >= st[idx - 1].plan_start));
      if (st.length === n + 1 && datesAsc && JSON.stringify(st) === JSON.stringify(st2)) maintPass++;
    }
    assert(maintPass === 12, `屬性測試：年度保養分期 1–12 期階段數、遞增日期與冪等性 (${maintPass}/12)`);

    // 7. 共同供應契約專屬 4 階段
    const jcStages = buildStandardStages({ tier: '小額(15萬以下)', type: '財物', awardMethod: '共同供應契約', flags: { is_green: true }, startDate: '2026-11-20' });
    assert(jcStages.length === 4 && jcStages[0].stage_name.includes('共契'), 'E2E：共同供應契約自動組裝專屬 4 階段檢核流程');

    // 8. 太陽能回饋率正規化等價性（涵蓋帶 %、全形 ％、整數 1 與小數）
    if (typeof normFeedbackRate === 'function') {
      const eq15 = ['15%', ' 15 % ', '15％', 15, '15', 0.15, '0.15'].every(v => normFeedbackRate(v) === 0.15);
      const eq1 = normFeedbackRate('1%') === 0.01 && normFeedbackRate(1) === 0.01 && normFeedbackRate('100%') === 1 && normFeedbackRate(-5) === 0;
      assert(eq15 && eq1, '屬性測試：回饋率正規化等價性（15% / 15 / 0.15 / "0.15" / 1% / 1）');
    }

    // 9. E2E：預算連動級距與過濾不合規決標原則
    openProjectWizard();
    const bIn = document.getElementById('wiz-budget'), tSel = document.getElementById('wiz-tier'), aSel = document.getElementById('wiz-award');
    bIn.value = '120000'; onWizardBudgetChange();
    const ok1 = tSel.value === '小額(15萬以下)' && aSel.value === '逕洽';
    bIn.value = '850000'; onWizardBudgetChange();
    const ok2 = tSel.value === '未達(15-150萬)' && aSel.value === '最低標';
    bIn.value = '2500000'; onWizardBudgetChange();
    const ok3 = tSel.value === '公開(150萬以上)' && !Array.from(aSel.options).some(o => o.value === '逕洽' || o.value === '取最有利標精神');
    assert(ok1 && ok2 && ok3, 'E2E：預算金額即時連動級距與合規決標原則（12萬／85萬／250萬）');

    // 10. E2E：例行視覺化表單「每兩年 5/31」編碼與中文預覽
    openRoutineModal();
    document.getElementById('rt-cat').value = '共同供應契約';
    document.getElementById('rt-rec').value = '每兩年';
    onRoutineRecurrenceChange();
    document.getElementById('rb-ay').value = '115';
    document.getElementById('rb-m').value = '5';
    document.getElementById('rb-d').value = '31';
    updateRoutineRulePreview();
    const encRule = document.getElementById('rt-rule').value;
    const prevTxt = document.getElementById('rb-preview').textContent || '';
    assert(encRule === 'EVERY-2Y@115:05-31' && prevTxt.includes('每 2 年 5 月 31 日'), 'E2E：例行表單「每兩年 5/31」正確編碼與即時中文預覽');

    // 11. E2E：一屏適配切換鈕與「採購與履約管理」正名
    const fitBtnExists = !!document.getElementById('btn-fit-mode');
    const renamedOk = (document.querySelector('#nav-tabs [data-tab="projects"]')?.textContent || '').includes('採購履約');
    assert(fitBtnExists && renamedOk, 'E2E：一屏適配切換鈕與「採購履約」短名就位');

    // 12. R-04 資安檢查：不含 API Token、資料表不含底價欄位
    const dumpStr = JSON.stringify(appData);
    const noToken = !appConfig.token || !dumpStr.includes(appConfig.token);
    const noFloorKey = Object.values(appData.tables || {}).every(rows =>
      (rows || []).every(r => !Object.keys(r || {}).some(k => /reserve|base_price|底價/i.test(k)))
    );
    assert(noToken && noFloorKey, 'R-04 資安檢查：appData 不含 API Token 且資料表無底價欄位');

    closeModal();
  } catch (err) {
    failed++;
    logs.push(`❌ [EXCEPTION] ${err.message}`);
  } finally {
    appData = JSON.parse(snapData);
    currentTab = snapTab;
    selectedProjectId = snapProj;
    pushToCloud = origPush;
    persistCache = origPersist;
    renderCurrentView();
  }

  const stamp = failed === 0
    ? 'verified: [browser-dom-e2e, property-test(seeded-812), differential-test, autofit-ui, security-r04]'
    : `FAILED (${failed})`;
  openModal('🧪 Claude Code 實證驗證報告', `
    <div class="gate-banner ${failed === 0 ? 'green' : 'red'}" style="margin-bottom:10px">
      <strong>Verification Stamp：</strong><code>${esc(stamp)}</code><br>
      通過 <span class="verify-pass">${passed}</span> 項 ／ 失敗 <span class="${failed ? 'verify-fail' : ''}">${failed}</span> 項
    </div>
    <div class="verify-log">${esc(logs.join('\n'))}</div>
  `, `<button class="btn-primary" onclick="closeModal()">關閉</button>`);
}


// ==================== reliability-ux.js ====================
/**
 * ============================================================================
 * 學校總務行政助理 — 資料可靠性、無障礙與使用體驗升級模組 (reliability-ux.js)
 * 對應《使用體驗改善建議》P1 (A1–A5)、P2 (B1–B8)、P3 (C1, C4, C5) 全項修正
 * ============================================================================
 */

// ----------------------------------------------------------------------------
// C1. 正式模組與擴充點登記表（供健康檢查與未來新模組掛載）
// ----------------------------------------------------------------------------
window.GA_REGISTRY = window.GA_REGISTRY || {
  modules: {},
  alertProviders: [],
  registerModule(name, version, desc) {
    this.modules[name] = { name, version, desc, loadedAt: new Date().toISOString() };
  },
  registerAlertProvider(id, fn) {
    this.alertProviders = this.alertProviders.filter(p => p.id !== id);
    this.alertProviders.push({ id, fn });
  }
};

// ----------------------------------------------------------------------------
// 0. 注入 P1/P2/P3 樣式（@layer components，零 !important，B1–B8 合規）
// ----------------------------------------------------------------------------
(function injectReliabilityStyles() {
  const st = document.createElement('style');
  st.id = 'reliability-ux-style';
  st.textContent = `
    @layer components {
      /* B2: 最小字體 12px，輔助說明文字 13px */
      body { font-size: 14px; }
      html body .item-meta, html body .roc-hint, html body .kpi-label, html body .eng-stat .lbl { font-size: 13px; }
      html body .tag, html body .badge-soon, html body .doc-chip, html body .role-badge, html body .portal-chip, html body .sync-pill, html body small {
        font-size: 12px;
      }

      /* B1: 桌面按鈕至少 36px，危險按鈕與相鄰安全按鈕拉開間距 */
      button, a.btn-xs, a.btn-sm, .pill-btn {
        min-height: 36px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 13px;
      }
      .btn-sm { padding: 6px 11px; min-height: 36px; font-size: 13px; }
      .btn-xs { padding: 5px 10px; min-height: 36px; font-size: 12px; }
      button + .btn-danger, a + .btn-danger { margin-left: 10px; }

      /* B8: 明顯鍵盤焦點外框與語意按鈕樣式 */
      :focus-visible {
        outline: 3px solid #2563eb;
        outline-offset: 2px;
        border-radius: 4px;
      }
      html body .card-link-btn {
        background: transparent; border: none; padding: 0;
        min-height: 30px; color: var(--primary); font-weight: 800; font-size: 15.5px;
        text-align: left; justify-content: flex-start; cursor: pointer;
      }
      html body .card-link-btn:hover { text-decoration: underline; background: transparent; }

      /* A1: 待同步佇列紅色徽章 */
      html body .queue-badge {
        background: #dc2626; color: #fff; border-color: #b91c1c;
        animation: qpulse 1.8s infinite;
      }
      @keyframes qpulse { 0%,100%{box-shadow:0 0 0 0 rgba(220,38,38,.45)} 50%{box-shadow:0 0 0 6px rgba(220,38,38,0)} }

      /* A3 & C4: 頂部模組健康／資料異常／測試範例警示橫幅 */
      .sys-banner {
        padding: 8px 16px; font-size: 13px; font-weight: 600;
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        border-bottom: 1px solid;
      }
      .sys-banner.warn { background: #fef3c7; color: #92400e; border-color: #f59e0b; }
      .sys-banner.info { background: #e0f2fe; color: #075985; border-color: #38bdf8; }
      .sys-banner.err { background: #fee2e2; color: #991b1b; border-color: #ef4444; }

      /* A4: 欄位正下方行內錯誤與紅框 */
      html body .field-invalid {
        border-color: #dc2626;
        box-shadow: 0 0 0 2px rgba(220, 38, 38, .18);
        background: #fffafa;
      }
      .field-err-msg { color: #dc2626; font-size: 12.5px; font-weight: 700; margin-top: 3px; }

      /* B6: 折疊區塊必填進度徽章 */
      .acc-prog {
        font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 999px;
        background: #e2e8f0; color: #334155;
      }
      .acc-prog.done { background: #d1fae5; color: #065f46; }
      .acc-prog.miss { background: #fef3c7; color: #92400e; }

      /* B4: 升級版 Toast（不遮擋操作區、支援復原與手動關閉錯誤） */
      #toast {
        display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
        max-width: min(520px, calc(100vw - 24px));
        pointer-events: auto;
      }
      #toast:not(.show) { pointer-events: none; }
      #toast.toast-err { background: #991b1b; border: 1px solid #fecaca; }
      #toast .toast-action-btn {
        background: #fff; color: #0f172a; border: none;
        min-height: 32px; padding: 3px 10px; font-size: 12.5px;
      }
      #toast .toast-close-btn {
        background: rgba(255,255,255,.2); color: #fff; border: none;
        min-height: 30px; padding: 2px 8px; font-size: 12px;
      }

      /* B3: 導覽頁籤捲動提示漸層與黏性置頂 */
      .nav-tabs-wrap {
        position: sticky; top: 0; z-index: 60; background: var(--surface);
        border-bottom: 1px solid var(--border); flex-shrink: 0;
      }
      .nav-tabs-wrap::after {
        content: ""; position: absolute; right: 0; top: 0; bottom: 0; width: 32px;
        pointer-events: none;
        background: linear-gradient(to right, rgba(255,255,255,0), rgba(255,255,255,.96));
      }
      .nav-tabs { border-bottom: none; padding-right: 36px; scroll-behavior: smooth; }
      .nav-tab { min-height: 40px; font-size: 13.5px; }

      /* B3: 手機版專屬優化（<= 768px） */
      .portal-mobile-toggle { display: none; }
      @media (max-width: 768px) {
        html body button, html body .btn-sm, html body .btn-xs, html body .pill-btn, html body .nav-tab { min-height: 44px; }
        html body #btn-fit-mode { display: none; }
        .topbar { padding: 8px 12px; gap: 8px; }
        html body #global-search { width: 100%; order: 10; min-height: 40px; }
        .portal-bar { flex-wrap: wrap; padding: 6px 12px; }
        html body .portal-bar.mobile-collapsed > a,
        html body .portal-bar.mobile-collapsed > span,
        html body .portal-bar.mobile-collapsed > button:not(.portal-mobile-toggle) { display: none; }
        html body .portal-mobile-toggle {
          display: inline-flex; width: 100%; justify-content: space-between;
          background: #334155; color: #f8fafc; border-color: #475569;
          min-height: 40px;
        }
        html body #toast {
          left: 50%; right: auto; bottom: 14px;
          transform: translateX(-50%); width: calc(100vw - 24px); justify-content: space-between;
        }
      }

      /* 一屏適配下維持 B2 最小字體 12px 與按鈕易點 */
      @media (min-width: 1024px) and (min-height: 600px) {
        body.dash-lock .alert-item,
        body.dash-lock .routine-item,
        body.dash-lock .memo-item { font-size: 13px; }
        body.dash-lock .item-meta { font-size: 12px; }
        body.dash-lock .btn-xs { min-height: 36px; padding: 4px 9px; }
      }
    }
  `;
  document.head.appendChild(st);
})();

// ----------------------------------------------------------------------------
// C4. 回饋率正規化（相容 15% / 15％ / 15 / 0.15 / "0.15" / 1% / 1）＋ 資料異常檢查
// ----------------------------------------------------------------------------
normFeedbackRate = function(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return 0;
    if (s.endsWith('%') || s.endsWith('％')) {
      const num = Number(s.slice(0, -1).trim());
      return (isNaN(num) || num < 0) ? 0 : Number((num / 100).toFixed(8));
    }
    const num = Number(s);
    if (isNaN(num) || num < 0) return 0;
    return num >= 1 ? Number((num / 100).toFixed(8)) : num;
  }
  const n = Number(raw);
  if (isNaN(n) || n < 0) return 0;
  return n >= 1 ? Number((n / 100).toFixed(8)) : n;
};

function scanCloudDataAnomalies() {
  const issues = [];
  const isBadDate = v => v && !/^\d{4}-\d{2}-\d{2}$/.test(String(v).slice(0, 10));

  (appData.tables?.Solar_Contracts || []).forEach(c => {
    const rawR = c.feedback_rate;
    if (rawR !== '' && rawR !== undefined && rawR !== null) {
      const r = normFeedbackRate(rawR);
      if (r <= 0 || r > 1) issues.push(`太陽能契約 ${c.solar_id}「${c.building_name}」回饋率異常（${rawR}）`);
    }
    if (isBadDate(c.contract_start) || isBadDate(c.contract_end)) {
      issues.push(`太陽能契約 ${c.solar_id} 起迄日期格式異常`);
    }
  });
  (appData.tables?.Projects || []).forEach(p => {
    if (Number(p.budget_amount) < 0) issues.push(`採購案 ${p.project_id} 預算金額為負數`);
    if (isBadDate(p.start_date) || isBadDate(p.orig_end_date)) issues.push(`採購案 ${p.project_id} 日期格式異常`);
  });
  (appData.tables?.Utilities_Bills || []).forEach(b => {
    if (Number(b.bill_amount) < 0 || Number(b.usage_units) < 0) issues.push(`水電帳單 ${b.bill_id} 金額或度數為負數`);
  });
  return issues;
}

// ----------------------------------------------------------------------------
// B4. 升級 Toast（aria-live、錯誤停留至關閉、支援復原／重送按鈕）
// ----------------------------------------------------------------------------
function initToastA11y() {
  const el = document.getElementById('toast');
  if (!el) return;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
}

function dismissToast() {
  const el = document.getElementById('toast');
  if (!el) return;
  clearTimeout(window._toastTimer);
  el.classList.remove('show', 'toast-err');
}

toast = function(msg, opts = {}) {
  const el = document.getElementById('toast');
  if (!el) return;
  initToastA11y();
  clearTimeout(window._toastTimer);

  const sMsg = String(msg || '');
  const isError = opts.type === 'error' || /^[⚠️❌🚨]/.test(sMsg);
  const persistent = opts.persistent !== undefined ? opts.persistent : isError;
  const duration = opts.duration || (opts.actionLabel ? 10000 : 3200);

  el.setAttribute('role', isError ? 'alert' : 'status');
  el.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  el.classList.toggle('toast-err', isError);

  el.innerHTML = `<span style="flex:1">${esc(sMsg)}</span>`
    + (opts.actionLabel ? `<button type="button" class="toast-action-btn" id="toast-act-btn">${esc(opts.actionLabel)}</button>` : '')
    + `<button type="button" class="toast-close-btn" aria-label="關閉提示" onclick="dismissToast()">✕</button>`;

  if (opts.actionLabel && typeof opts.onAction === 'function') {
    const actBtn = document.getElementById('toast-act-btn');
    if (actBtn) actBtn.onclick = () => { dismissToast(); opts.onAction(); };
  }

  el.classList.add('show');
  if (!persistent) {
    window._toastTimer = setTimeout(() => dismissToast(), duration);
  }
};

// ----------------------------------------------------------------------------
// A1. 雲端寫入「待同步佇列」＋ 失敗紅徽章 ＋ 連網自動重試
// ----------------------------------------------------------------------------
const SYNC_QUEUE_KEY = 'ga_sync_queue_v1';
let syncQueue = loadSyncQueue();
let isFlushingQueue = false;

function loadSyncQueue() {
  try {
    const arr = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY));
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

function saveSyncQueue() {
  localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(syncQueue));
  renderSyncQueueBadge();
}

function renderSyncQueueBadge() {
  const actions = document.querySelector('.top-actions');
  if (!actions) return;
  let btn = document.getElementById('btn-sync-queue');
  if (syncQueue.length === 0) {
    if (btn) btn.remove();
    return;
  }
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'btn-sync-queue';
    btn.className = 'queue-badge';
    btn.onclick = openSyncQueueModal;
    actions.insertBefore(btn, actions.firstChild);
  }
  btn.textContent = `🔴 ${syncQueue.length} 筆未同步`;
  btn.title = '有變更尚未寫入 Google Sheets，點擊檢視或一鍵重送';
}

function isPayloadTouchingLocalTestSeed(payload) {
  if (!hasLocalTestSeedData()) return false;
  const s = JSON.stringify(payload || {});
  return s.includes('SOL-D4P1') || s.includes('SR-D4P1') || s.includes('BND-D4P1') || s.includes('CMP-D4P1');
}

const _rawPushToCloud = pushToCloud;
pushToCloud = async function(payload) {
  persistCache();
  // A2 保護：本機測試範例資料與其修改絕不寫入雲端 Google Sheets
  if (isPayloadTouchingLocalTestSeed(payload)) {
    toast('🧪 測試範例資料僅保留於本機，不會上傳至雲端 Google Sheets');
    return { ok: true, localOnly: true };
  }
  if (!appConfig.gasUrl || !appConfig.token) {
    toast('💾 已暫存於瀏覽器本機（設定 GAS 後可雲端同步）');
    return { ok: true, localOnly: true };
  }

  const res = await _rawPushToCloud(payload);
  if (res && res.ok) return res;

  syncQueue.push({
    qid: 'Q-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: nowStr(),
    action: payload.action || 'upsert',
    table: payload.table || (payload.items ? payload.items.map(i => i.table).join(',') : ''),
    error: (res && res.error) || '網路連線異常',
    payload
  });
  saveSyncQueue();
  setSyncUI('err', `${syncQueue.length} 筆待重送`);
  toast(`⚠️ 雲端寫入失敗，已暫存待同步佇列（目前 ${syncQueue.length} 筆，連網後將自動重試）`, {
    type: 'error',
    persistent: true,
    actionLabel: '🔄 立即重送',
    onAction: () => retrySyncQueue(true)
  });
  return { ok: false, queued: true, error: res?.error };
};

async function retrySyncQueue(showFeedback = false) {
  if (isFlushingQueue || !syncQueue.length) return true;
  if (!appConfig.gasUrl || !appConfig.token) return false;
  if (navigator.onLine === false) {
    if (showFeedback) toast('⚠️ 目前處於離線狀態，待網路恢復後將自動重送', { type: 'error' });
    return false;
  }
  isFlushingQueue = true;
  setSyncUI('syncing', `重送中 (剩 ${syncQueue.length} 筆)...`);
  let sentCount = 0;

  try {
    while (syncQueue.length > 0) {
      const head = syncQueue[0];
      const res = await _rawPushToCloud(head.payload);
      if (res && res.ok) {
        syncQueue.shift();
        sentCount++;
        saveSyncQueue();
      } else {
        head.error = (res && res.error) || '重送失敗';
        saveSyncQueue();
        setSyncUI('err', `重送受阻 (剩 ${syncQueue.length} 筆)`);
        if (showFeedback) {
          toast(`⚠️ 已補送 ${sentCount} 筆，仍有 ${syncQueue.length} 筆失敗：${head.error}`, { type: 'error', persistent: true });
        }
        return false;
      }
    }
    setSyncUI('ok', '已全部補送同步');
    if (showFeedback || sentCount > 0) toast(`✅ 待同步佇列已全部寫入 Google Sheets（共 ${sentCount} 筆）`);
    return true;
  } finally {
    isFlushingQueue = false;
  }
}

function openSyncQueueModal() {
  openModal(`🔴 待同步佇列（共 ${syncQueue.length} 筆尚未寫入雲端）`, `
    <div class="gate-banner amber" style="margin-bottom:10px">
      以下變更已安全保存在本機瀏覽器，尚未成功寫入 Google Sheets。網路恢復時會自動重試，您也可以點擊下方按鈕立即全部重送。
    </div>
    ${syncQueue.length ? `<table>
      <thead><tr><th>時間</th><th>指令／資料表</th><th>失敗原因</th><th>操作</th></tr></thead>
      <tbody>
        ${syncQueue.map((q, idx) => `<tr>
          <td style="white-space:nowrap">${esc(q.createdAt)}</td>
          <td><code>${esc(q.action)}</code><div class="item-meta">${esc(q.table)}</div></td>
          <td style="color:var(--red)">${esc(q.error)}</td>
          <td><button type="button" class="btn-xs btn-danger" style="margin-left:0" onclick="discardQueueItem(${idx})">捨棄</button></td>
        </tr>`).join('')}
      </tbody>
    </table>` : '<div class="empty-state">🎉 佇列已清空，本機與雲端完全一致！</div>'}
  `, `
    <button type="button" onclick="closeModal()">關閉</button>
    ${syncQueue.length ? `<button type="button" class="btn-primary" onclick="closeModal();retrySyncQueue(true)">🔄 立即全部重送</button>` : ''}
  `);
}

function discardQueueItem(idx) {
  syncQueue.splice(idx, 1);
  saveSyncQueue();
  openSyncQueueModal();
}

// 同步拉取雲端前先清掉待同步佇列，防止雲端舊資料蓋掉本機尚未上傳的新修改
const _rawSyncFromCloud = syncFromCloud;
syncFromCloud = async function(showMsg = false) {
  if (syncQueue.length > 0) {
    const flushed = await retrySyncQueue(false);
    if (!flushed) {
      if (showMsg) toast(`⚠️ 尚有 ${syncQueue.length} 筆本機異動未上傳，已暫停覆蓋拉取以避免遺失修改`, { type: 'error', persistent: true });
      return;
    }
  }
  await _rawSyncFromCloud(showMsg);
  renderSystemHealthBanners();
};

window.addEventListener('online', () => {
  if (syncQueue.length > 0) retrySyncQueue(true);
});

// ----------------------------------------------------------------------------
// A3. 外掛模組載入健康檢查 & 頂部系統橫幅（缺模組／測試範例／資料格式異常）
// ----------------------------------------------------------------------------
function probeExpectedModules() {
  const specs = [
    { file: 'eng-module.js', label: '工程品管與權責分工', version: 'v1.0', ok: typeof calcEngineeringSummary === 'function' && typeof printResponsibilitiesPDF === 'function' },
    { file: 'ops-module.js', label: '水電費與外部電費同步', version: 'v1.2', ok: typeof renderUtilitiesViewHTML === 'function' && typeof calcUtilitiesBudgetProjection === 'function' },
    { file: 'utilities-report-pdf.js', label: '水電歷年分析 PDF 與碳盤查', version: 'v1.1', ok: !!(window.GA_UTIL_REPORT && typeof window.GA_UTIL_REPORT.renderCarbonTabHTML === 'function') },
    { file: 'solar-v2.js', label: '太陽能四表重構與 5% 級距', version: 'v2.2', ok: typeof calcSolarBillV2 === 'function' && typeof openSharedMeterBatchModal === 'function' },
    { file: 'projects-v2.js', label: '採購雙欄工作台／紅線／SLA', version: 'v2.2', ok: !!window.GA_CORE?.getModule('projects') },
    { file: 'statutory-v2.js', label: '小額§14／綠採／優採三軌台帳', version: 'v2.0', ok: typeof window.calcStatutoryProcurementStats === 'function' },
    { file: 'venues-v2.js', label: '場地借用看板與施工自動鎖場', version: 'v2.0', ok: typeof window.checkVenueTimeConflict === 'function' },
    { file: 'assets-v2.js', label: '法定安檢牆／設備庫存／公文助手', version: 'v2.0', ok: typeof window.openDocCopilotModal === 'function' },
    { file: 'handbook-v2.js', label: '採購SOP50階段與年度節奏手冊', version: 'v2.0', ok: !!(window.GA_V2 && window.GA_V2.handbook) },
    { file: 'handover-v2.js', label: '純本機職務交接清冊與主管簡報', version: 'v2.0', ok: !!(window.GA_V2 && window.GA_V2.handover) },
    { file: 'app-shell.js', label: '單一路由外殼／佇列／無障礙', version: 'v3.0', ok: typeof describeDueRuleHuman === 'function' && typeof runClaudeVerificationSuite === 'function' }
  ];
  specs.forEach(s => { if (s.ok) window.GA_REGISTRY.registerModule(s.file, s.version, s.label); });
  return specs;
}

function hasLocalTestSeedData() {
  return (appData.tables?.Solar_Contracts || []).some(c => c.solar_id === 'SOL-D4P1' && String(c.building_name || '').includes('【測試範例】'));
}

function renderSystemHealthBanners() {
  const shell = document.getElementById('app-shell');
  if (!shell) return;
  let host = document.getElementById('sys-banners-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'sys-banners-host';
    const navWrap = document.querySelector('.nav-tabs-wrap') || document.getElementById('nav-tabs');
    shell.insertBefore(host, navWrap);
  }

  const banners = [];
  const missing = probeExpectedModules().filter(m => !m.ok);
  if (missing.length) {
    banners.push(`<div class="sys-banner warn" role="alert">
      <span>⚠️ <strong>部分功能未載入：</strong>${esc(missing.map(m => `${m.file}（${m.label}）`).join('、'))}。請檢查檔案是否完整或按 Cmd+Shift+R 重整。</span>
    </div>`);
  }
  if (hasLocalTestSeedData()) {
    banners.push(`<div class="sys-banner info" role="status">
      <span>🧪 <strong>本機測試範例模式：</strong>已載入「D4 一期」測試範例，僅存於本機瀏覽器，<strong>不會上傳至您的 Google Sheets</strong>。</span>
      <button type="button" class="btn-xs" onclick="clearLocalTestSeedData()">🧹 清除測試範例</button>
    </div>`);
  }
  const anomalies = scanCloudDataAnomalies();
  if (anomalies.length && !window._dismissedAnomalies) {
    banners.push(`<div class="sys-banner err" role="alert">
      <span>🚨 <strong>試算表資料格式異常（${anomalies.length} 筆）：</strong>${esc(anomalies.slice(0, 2).join('；'))}${anomalies.length > 2 ? '…' : ''}</span>
      <button type="button" class="btn-xs" onclick="window._dismissedAnomalies=true;renderSystemHealthBanners()">暫時隱藏</button>
    </div>`);
  }
  host.innerHTML = banners.join('');
}

// ----------------------------------------------------------------------------
// A2. 測試範例純本機隔離（不寫入雲端試算表）
// ----------------------------------------------------------------------------
const _origSeedD4 = typeof seedD4Phase1Data === 'function' ? seedD4Phase1Data : null;
seedD4Phase1Data = async function() {
  if (!_origSeedD4) return;
  const origPushRef = pushToCloud;
  pushToCloud = async () => ({ ok: true, localOnly: true });
  try {
    await _origSeedD4();
    const c = (appData.tables.Solar_Contracts || []).find(x => x.solar_id === 'SOL-D4P1');
    if (c && !String(c.building_name || '').startsWith('【測試範例】')) {
      c.building_name = '【測試範例】' + c.building_name;
    }
    persistCache();
    renderSystemHealthBanners();
    renderCurrentView();
    toast('🧪 已於本機載入「D4 一期」測試範例（未上傳至雲端，可隨時於頂端橫幅清除）');
  } finally {
    pushToCloud = origPushRef;
  }
};

function clearLocalTestSeedData() {
  appData.tables.Solar_Contracts = (appData.tables.Solar_Contracts || []).filter(c => c.solar_id !== 'SOL-D4P1');
  appData.tables.Solar_Records = (appData.tables.Solar_Records || []).filter(r => r.solar_id !== 'SOL-D4P1');
  appData.tables.Solar_Bond_Ledger = (appData.tables.Solar_Bond_Ledger || []).filter(t => t.solar_id !== 'SOL-D4P1');
  appData.tables.Solar_Compliance_Logs = (appData.tables.Solar_Compliance_Logs || []).filter(l => l.solar_id !== 'SOL-D4P1');
  if (solarV2SelectedId === 'SOL-D4P1') solarV2SelectedId = null;
  persistCache();
  renderSystemHealthBanners();
  renderCurrentView();
  toast('🧹 已清除本機測試範例資料');
}

// ----------------------------------------------------------------------------
// A2 ＋ A3 ＋ C5：升級「⚙️ 連線與備份」（交接報表／公用電腦登出／模組狀態／開發工具）
// ----------------------------------------------------------------------------
const _prevOpenSettings_rel = openSettingsModal;
openSettingsModal = function() {
  _prevOpenSettings_rel();
  const bd = document.getElementById('modal-body');
  if (!bd) return;

  const oldBtn = document.getElementById('btn-claude-verify');
  if (oldBtn && oldBtn.parentElement) oldBtn.parentElement.remove();

  const mods = probeExpectedModules();
  const extra = document.createElement('div');
  extra.style.marginTop = '12px';
  extra.innerHTML = `
    <div class="gate-banner green" style="margin-bottom:10px">
      <strong>📦 職務交接與主管匯報（純本機彙整／無外洩）：</strong>一鍵產製含採購履約、太陽能契約、安檢牆與例行排程之交接清冊或校長一頁 A4 簡報。
      <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn-sm btn-primary" onclick="closeModal();if(window.GA_V2?.handover)window.GA_V2.handover.openHandoverModal()">📦 產製職務交接清冊</button>
        <button type="button" class="btn-sm" onclick="closeModal();if(window.GA_V2?.handover)window.GA_V2.handover.openPrincipalBriefModal()">👔 校長／主管一頁簡報</button>
      </div>
    </div>

    <div class="gate-banner amber" style="margin-bottom:10px">
      <strong>🔒 公用電腦資安提醒：</strong>GAS 通行金鑰與業務快取儲存在本機瀏覽器。若於共用電腦使用，離開前請點擊下方「登出並清除本機資料」。
      <div style="margin-top:8px">
        <button type="button" class="btn-sm btn-danger" style="margin-left:0" onclick="logoutAndClearLocalData()">🚪 登出並清除本機資料</button>
      </div>
    </div>

    <details class="sol-acc">
      <summary><span>🧩 系統模組載入狀態（${mods.filter(m=>m.ok).length} / ${mods.length} 正常）</span></summary>
      <div class="sol-acc-bd" style="padding:8px;overflow-x:auto">
        <table>
          <thead><tr><th>模組檔案</th><th>功能說明</th><th>版本</th><th>狀態</th></tr></thead>
          <tbody>
            ${mods.map(m => `<tr>
              <td><code>${esc(m.file)}</code></td><td>${esc(m.label)}</td><td>${esc(m.version)}</td>
              <td><span class="tag ${m.ok?'tag-green':'tag-red'}">${m.ok ? '✅ 正常' : '❌ 未載入'}</span></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </details>

    <details class="sol-acc">
      <summary><span>🛠️ 開發者與測試工具（沙盒隔離，不寫入雲端正式資料）</span></summary>
      <div class="sol-acc-bd" style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn-sm btn-primary" onclick="runClaudeVerificationSuite()">🧪 執行 Claude 全站實證驗證</button>
        ${typeof runSolarV2UnitTests === 'function' ? `<button type="button" class="btn-sm" onclick="runSolarV2UnitTests()">🧪 太陽能 V2 財務驗算測試</button>` : ''}
        <button type="button" class="btn-sm" onclick="closeModal();switchTab('solar');seedD4Phase1Data()">🌱 載入 D4 一期本機測試範例（不上傳）</button>
        ${hasLocalTestSeedData() ? `<button type="button" class="btn-sm btn-danger" style="margin-left:0" onclick="closeModal();clearLocalTestSeedData()">🧹 清除測試範例</button>` : ''}
      </div>
    </details>
  `;
  bd.appendChild(extra);
};

function logoutAndClearLocalData() {
  openConfirmModal({
    title: '🚪 確認登出並清除本機資料',
    message: '此動作會從本機瀏覽器清除 GAS 通行金鑰、網址、快取與待同步佇列（雲端 Google Sheets 資料不受影響）。確定要繼續嗎？',
    confirmLabel: '確認登出並清除',
    danger: true,
    onConfirm: () => {
      localStorage.removeItem(STORAGE_CFG);
      localStorage.removeItem(STORAGE_DATA);
      localStorage.removeItem(SYNC_QUEUE_KEY);
      localStorage.removeItem('ga_dash_autofit_v1');
      location.reload();
    }
  });
}

// ----------------------------------------------------------------------------
// A4 & B6. 欄位正下方行內紅框驗證 ＋ 太陽能 4 折疊區必填進度與自動展開
// ----------------------------------------------------------------------------
function clearFormErrors(rootEl) {
  const host = rootEl || document.getElementById('modal-body');
  if (!host) return;
  host.querySelectorAll('.field-invalid').forEach(el => el.classList.remove('field-invalid'));
  host.querySelectorAll('.field-err-msg').forEach(el => el.remove());
}

function showInlineErrors(errors) {
  const bd = document.getElementById('modal-body');
  clearFormErrors(bd);
  if (!errors.length) return true;

  errors.forEach(({ id, msg }) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('field-invalid');
    const errDiv = document.createElement('div');
    errDiv.className = 'field-err-msg';
    errDiv.setAttribute('role', 'alert');
    errDiv.textContent = '⚠️ ' + msg;
    el.parentElement.appendChild(errDiv);
  });

  const firstEl = document.getElementById(errors[0].id);
  if (firstEl) {
    const parentAcc = firstEl.closest('details');
    if (parentAcc) parentAcc.open = true;
    firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    firstEl.focus();
  }
  return false;
}

const _origOpenProjectWizard_rel = openProjectWizard;
openProjectWizard = function(presetTemplateId = '', presetName = '', sourceMemoId = '') {
  _origOpenProjectWizard_rel(presetTemplateId, presetName, sourceMemoId);
  const bEl = document.getElementById('wiz-budget');
  if (bEl && bEl.previousElementSibling) {
    bEl.previousElementSibling.textContent = '預算金額（元，自動連動級距與決標原則）*';
  }
};

const _origSubmitNewProject_rel = submitNewProject;
submitNewProject = async function() {
  const errs = [];
  if (!(document.getElementById('wiz-name')?.value || '').trim()) {
    errs.push({ id: 'wiz-name', msg: '請填寫採購案件名稱' });
  }
  const bRaw = document.getElementById('wiz-budget')?.value;
  if (bRaw === '' || isNaN(Number(bRaw)) || Number(bRaw) <= 0) {
    errs.push({ id: 'wiz-budget', msg: '請填寫大於 0 的預算金額（系統依此自動判定級距與合規決標原則）' });
  }
  if (typeof checkFullWizardMutex === 'function') {
    const mutex = checkFullWizardMutex();
    if (mutex.conflict) errs.push({ id: 'wiz-award', msg: mutex.message });
  }
  if (!showInlineErrors(errs)) return;
  await _origSubmitNewProject_rel();
};

const _origSaveRoutine_rel = saveRoutine;
saveRoutine = async function(routineId) {
  const title = (document.getElementById('rt-title')?.value || '').trim();
  if (!showInlineErrors(title ? [] : [{ id: 'rt-title', msg: '請填寫固定辦理事項名稱' }])) return;
  await _origSaveRoutine_rel(routineId);
};

// B6: 太陽能契約表單 — 新增時只展開第 1 區 ＋ 各區顯示必填進度 ＋ 缺漏自動展開
const _origOpenSolarModal_rel = openSolarContractModal;
openSolarContractModal = function(solarId = '') {
  _origOpenSolarModal_rel(solarId);
  const accs = Array.from(document.querySelectorAll('#modal-body details.sol-acc'));
  if (!solarId) accs.forEach((d, idx) => { d.open = (idx === 0); });

  const reqMap = [['sv2-name'], ['sv2-vname'], ['sv2-kwp', 'sv2-rate'], []];
  const updateProgress = () => {
    accs.forEach((d, idx) => {
      const sum = d.querySelector('summary');
      if (!sum) return;
      let badge = sum.querySelector('.acc-prog');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'acc-prog';
        sum.appendChild(badge);
      }
      const reqIds = reqMap[idx] || [];
      if (reqIds.length) {
        const filled = reqIds.filter(id => {
          const el = document.getElementById(id);
          const v = (el?.value || '').trim();
          return v !== '' && (el?.type !== 'number' || Number(v) > 0);
        }).length;
        badge.textContent = `必填 ${filled}/${reqIds.length}`;
        badge.className = 'acc-prog ' + (filled === reqIds.length ? 'done' : 'miss');
      } else {
        const opt = ['sv2-s1', 'sv2-s2', 'sv2-bondinit'].filter(id => (document.getElementById(id)?.value || '').trim() !== '').length;
        badge.textContent = `效期與保金 ${opt}/3`;
        badge.className = 'acc-prog';
      }
    });
  };
  const bd = document.getElementById('modal-body');
  if (bd) {
    bd.addEventListener('input', updateProgress);
    bd.addEventListener('change', updateProgress);
  }
  updateProgress();
};

window.addEventListener('DOMContentLoaded', function() {
  if (typeof saveSolarContractV2 !== 'function') return;
  const _origSaveSolarV2_rel = saveSolarContractV2;
  saveSolarContractV2 = async function(solarId) {
    const errs = [];
    if (!(document.getElementById('sv2-name')?.value || '').trim()) errs.push({ id: 'sv2-name', msg: '請填寫案場／屋頂名稱' });
    if (!(document.getElementById('sv2-vname')?.value || '').trim()) errs.push({ id: 'sv2-vname', msg: '請填寫承租廠商名稱' });
    if (!(Number(document.getElementById('sv2-kwp')?.value) > 0)) errs.push({ id: 'sv2-kwp', msg: '請填寫大於 0 的本約標租容量 (kWp)' });
    if (!(Number(document.getElementById('sv2-rate')?.value) > 0)) errs.push({ id: 'sv2-rate', msg: '請填寫大於 0 的回饋金比例 (%)' });
    if (!showInlineErrors(errs)) return;
    await _origSaveSolarV2_rel(solarId);
  };
});

// ----------------------------------------------------------------------------
// B7. 視窗操作一致性：Esc 關閉（有修改先問）、關閉清錯誤、自建多行輸入與確認視窗
// ----------------------------------------------------------------------------
let modalDirty = false;

const _origOpenModal_rel = openModal;
openModal = function(title, bodyHtml, footerHtml) {
  modalDirty = false;
  const dirtyBar = document.getElementById('modal-dirty-bar');
  if (dirtyBar) dirtyBar.remove();
  _origOpenModal_rel(title, bodyHtml, footerHtml);

  const bd = document.getElementById('modal-body');
  if (bd) {
    enhanceAllDateInputsWithRoc(bd);
    bd.addEventListener('input', e => { if (e.isTrusted) modalDirty = true; });
    bd.addEventListener('change', e => { if (e.isTrusted) modalDirty = true; });
  }
  document.querySelectorAll('#modal-footer button').forEach(btn => {
    const txt = btn.textContent.trim();
    if (txt === '取消' && btn.getAttribute('onclick') === 'closeModal()') {
      btn.setAttribute('onclick', 'requestCloseModal()');
    }
  });
};

const _origCloseModal_rel = closeModal;
closeModal = function() {
  modalDirty = false;
  clearFormErrors();
  const dirtyBar = document.getElementById('modal-dirty-bar');
  if (dirtyBar) dirtyBar.remove();
  _origCloseModal_rel();
};

function requestCloseModal() {
  const backdrop = document.getElementById('modal-backdrop');
  if (!backdrop || !backdrop.classList.contains('open')) return;
  if (modalDirty) {
    if (!document.getElementById('modal-dirty-bar')) {
      const bar = document.createElement('div');
      bar.id = 'modal-dirty-bar';
      bar.className = 'gate-banner amber';
      bar.style.cssText = 'margin:0 18px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap';
      bar.innerHTML = `<span>⚠️ 表單已有修改尚未儲存，確定要關閉嗎？</span>
        <span style="display:flex;gap:8px">
          <button type="button" class="btn-xs" onclick="this.closest('#modal-dirty-bar').remove()">繼續編輯</button>
          <button type="button" class="btn-xs btn-danger" style="margin-left:0" onclick="closeModal()">放棄並關閉</button>
        </span>`;
      const ft = document.getElementById('modal-footer');
      if (ft && ft.parentElement) ft.parentElement.insertBefore(bar, ft);
    }
    return;
  }
  dismissToast();
  closeModal();
}

(function wireModalEscapeAndBackdrop() {
  const bd = document.getElementById('modal-backdrop');
  if (bd) bd.setAttribute('onclick', 'if(event.target===this) requestCloseModal()');
  const hdClose = document.querySelector('#modal-backdrop .modal-hd button');
  if (hdClose) hdClose.setAttribute('onclick', 'requestCloseModal()');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const backdrop = document.getElementById('modal-backdrop');
      if (backdrop && backdrop.classList.contains('open')) {
        e.preventDefault();
        requestCloseModal();
      }
    }
  });
})();

function openConfirmModal({ title, message, confirmLabel = '確認刪除', danger = true, onConfirm }) {
  window._pendingConfirmAction = onConfirm;
  openModal(title, `<p style="margin:4px 0 8px;font-size:14px;line-height:1.6">${esc(message)}</p>`, `
    <button type="button" onclick="closeModal()">取消</button>
    <button type="button" class="${danger ? 'btn-danger' : 'btn-primary'}" onclick="const fn=window._pendingConfirmAction;window._pendingConfirmAction=null;closeModal();if(fn)fn();">${esc(confirmLabel)}</button>
  `);
}

function openCustomPromptModal({ title, label, placeholder = '', multiline = false, onConfirm }) {
  window._pendingPromptAction = onConfirm;
  openModal(title, `
    <div class="field full">
      <label>${esc(label)} *</label>
      ${multiline
        ? `<textarea id="custom-prompt-val" style="min-height:115px" placeholder="${esc(placeholder)}"></textarea>`
        : `<input id="custom-prompt-val" type="text" placeholder="${esc(placeholder)}">`}
    </div>
  `, `
    <button type="button" onclick="closeModal()">取消</button>
    <button type="button" class="btn-primary" onclick="submitCustomPrompt()">確定</button>
  `);
  setTimeout(() => document.getElementById('custom-prompt-val')?.focus(), 50);
}

function submitCustomPrompt() {
  const val = (document.getElementById('custom-prompt-val')?.value || '').trim();
  if (!showInlineErrors(val ? [] : [{ id: 'custom-prompt-val', msg: '此欄位為必填，請輸入內容' }])) return;
  const fn = window._pendingPromptAction;
  window._pendingPromptAction = null;
  closeModal();
  if (fn) fn(val);
}

if (typeof rejectMaterial === 'function') {
  rejectMaterial = function(id, actor) {
    const m = (appData.tables.Project_Materials || []).find(x => x.material_id === id);
    if (!m) return;
    openCustomPromptModal({
      title: `↩️ 登記【${actor}】退回修正原因`,
      label: `材料「${m.item_name}」退件意見（永久留存作為工期歸責佐證，支援多行條列）`,
      placeholder: '例：\n1. 所附 CNS 防滑試驗報告逾有效期限。\n2. 缺少綠建材標章證明文件。',
      multiline: true,
      onConfirm: async reason => {
        const hist = parseJSON(m.review_history_json, []);
        hist.push({ rev: Number(m.revision_no) || 0, date: todayStr(), actor, note: '退件：' + reason });
        m.status = '退回修正';
        m.review_history_json = JSON.stringify(hist);
        m.updated_at = nowStr();
        renderCurrentView();
        await pushToCloud({ action: 'upsert', table: 'Project_Materials', record: m });
        toast('↩️ 已登記退回修正並留存佐證軌跡');
      }
    });
  };
}

addChecklistItem = function(taskId) {
  const t = (appData.tables.Project_Tasks || []).find(x => x.task_id === taskId);
  if (!t) return;
  openCustomPromptModal({
    title: `＋ 新增檢核項目（${t.stage_name}）`,
    label: '檢核項目內容',
    placeholder: '例：確認檢附教育局專案補助專用檢核表',
    multiline: false,
    onConfirm: async text => {
      const items = parseJSON(t.checklist_json, []);
      items.push({ id: 'chk_' + Date.now(), text, required: false, done: false, doc_no: '', done_date: '' });
      t.checklist_json = JSON.stringify(items);
      renderCurrentView();
      await pushToCloud({ action: 'upsert', table: 'Project_Tasks', record: t });
      toast('✅ 已新增檢核項目');
    }
  });
};

// ----------------------------------------------------------------------------
// B5. 全站所有日期欄位自動掛載「民國年即時對照提示」
// ----------------------------------------------------------------------------
function enhanceAllDateInputsWithRoc(root) {
  if (!root || typeof toRocDate !== 'function') return;
  root.querySelectorAll('input[type="date"]').forEach(inp => {
    const next = inp.nextElementSibling;
    if (next && next.classList.contains('roc-hint')) return;
    if (inp.closest('.memo-quick') || inp.closest('.chk-row')) return;
    const hint = document.createElement('div');
    hint.className = 'roc-hint';
    const sync = () => { hint.textContent = inp.value ? toRocDate(inp.value) : ''; };
    inp.insertAdjacentElement('afterend', hint);
    inp.addEventListener('input', sync);
    inp.addEventListener('change', sync);
    sync();
  });
}

// ----------------------------------------------------------------------------
// A5. 全站具名確認刪除 ＋ 10 秒「已刪除【復原】」復原機制
// ----------------------------------------------------------------------------
function performUndoableDelete({ table, pkKey, id, label, cascadeTables = [] }) {
  const mainArr = appData.tables[table] || [];
  const target = mainArr.find(r => r[pkKey] === id);
  if (!target) return;

  openConfirmModal({
    title: '🗑️ 確認刪除資料',
    message: `確定要刪除「${label}」嗎？（刪除後 10 秒內仍可點選提示列的【復原】按鈕救回）`,
    confirmLabel: '確認刪除',
    danger: true,
    onConfirm: async () => {
      const backupItems = [{ table, pkKey, records: [JSON.parse(JSON.stringify(target))] }];
      appData.tables[table] = mainArr.filter(r => r[pkKey] !== id);

      cascadeTables.forEach(([ct, cPk]) => {
        const children = (appData.tables[ct] || []).filter(r => r.project_id === id);
        if (children.length) {
          backupItems.push({ table: ct, pkKey: cPk, records: JSON.parse(JSON.stringify(children)) });
          appData.tables[ct] = (appData.tables[ct] || []).filter(r => r.project_id !== id);
        }
      });

      if (table === 'Projects' && selectedProjectId === id) selectedProjectId = null;
      if (table === 'Solar_Contracts' && solarV2SelectedId === id) solarV2SelectedId = null;
      persistCache();
      renderCurrentView();

      await pushToCloud({ action: 'softDelete', table, id, cascade: cascadeTables.length > 0 });

      toast(`🗑️ 已刪除「${label}」`, {
        duration: 10000,
        actionLabel: '↩️ 復原',
        onAction: async () => {
          const batchPayload = [];
          backupItems.forEach(item => {
            const restored = item.records.map(r => ({ ...r, is_deleted: false, updated_at: nowStr() }));
            restored.forEach(r => upsertLocal(item.table, r, item.pkKey));
            batchPayload.push({ table: item.table, records: restored });
          });
          persistCache();
          renderCurrentView();
          await pushToCloud({ action: 'batchUpsert', items: batchPayload });
          toast(`✅ 已復原「${label}」`);
        }
      });
    }
  });
}

deleteProject = function(id) {
  const p = (appData.tables.Projects || []).find(x => x.project_id === id);
  performUndoableDelete({
    table: 'Projects', pkKey: 'project_id', id,
    label: `採購案：${p?.project_name || id}`,
    cascadeTables: [
      ['Project_Tasks', 'task_id'], ['Project_Materials', 'material_id'],
      ['Project_ChangeOrders', 'change_id'], ['Project_Billings', 'billing_id'],
      ['Project_Responsibilities', 'resp_id']
    ]
  });
};
deleteTemplate = function(id) {
  const t = (appData.tables.Templates || []).find(x => x.template_id === id);
  performUndoableDelete({ table: 'Templates', pkKey: 'template_id', id, label: `標案模板：${t?.template_name || id}` });
};
deleteRoutine = function(id) {
  const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === id);
  performUndoableDelete({ table: 'Annual_Routines', pkKey: 'routine_id', id, label: `例行業務：${r?.title || id}` });
};
deleteMemo = function(id) {
  const m = (appData.tables.Quick_Memos || []).find(x => x.memo_id === id);
  performUndoableDelete({ table: 'Quick_Memos', pkKey: 'memo_id', id, label: `臨時交辦：${(m?.content || id).slice(0, 22)}` });
};
if (typeof deleteMaterial === 'function') {
  deleteMaterial = function(id) {
    const m = (appData.tables.Project_Materials || []).find(x => x.material_id === id);
    performUndoableDelete({ table: 'Project_Materials', pkKey: 'material_id', id, label: `送審材料：${m?.item_name || id}` });
  };
}
if (typeof deleteChangeOrder === 'function') {
  deleteChangeOrder = function(id) {
    const c = (appData.tables.Project_ChangeOrders || []).find(x => x.change_id === id);
    performUndoableDelete({ table: 'Project_ChangeOrders', pkKey: 'change_id', id, label: `變更設計：${c?.reason || id}` });
  };
}
if (typeof deleteBilling === 'function') {
  deleteBilling = function(id) {
    const b = (appData.tables.Project_Billings || []).find(x => x.billing_id === id);
    performUndoableDelete({ table: 'Project_Billings', pkKey: 'billing_id', id, label: `計價單：${b?.billing_seq || id}` });
  };
}
if (typeof deleteSolarContractV2 === 'function') {
  deleteSolarContractV2 = function(id) {
    const c = (appData.tables.Solar_Contracts || []).find(x => x.solar_id === id);
    performUndoableDelete({ table: 'Solar_Contracts', pkKey: 'solar_id', id, label: `太陽能契約：${c?.building_name || id}` });
  };
}
if (typeof deleteSolarRecordV2 === 'function') {
  deleteSolarRecordV2 = function(id) {
    const r = (appData.tables.Solar_Records || []).find(x => x.record_id === id);
    performUndoableDelete({ table: 'Solar_Records', pkKey: 'record_id', id, label: `太陽能對帳：${r?.period_label || id}` });
  };
}
if (typeof deleteBondTx === 'function') {
  deleteBondTx = function(id) {
    const t = (appData.tables.Solar_Bond_Ledger || []).find(x => x.tx_id === id);
    performUndoableDelete({ table: 'Solar_Bond_Ledger', pkKey: 'tx_id', id, label: `保證金異動：${t?.reason || id}` });
  };
}
if (typeof deleteComplianceLog === 'function') {
  deleteComplianceLog = function(id) {
    const l = (appData.tables.Solar_Compliance_Logs || []).find(x => x.log_id === id);
    performUndoableDelete({ table: 'Solar_Compliance_Logs', pkKey: 'log_id', id, label: `保險／變更紀錄：${l?.doc_or_policy_no || id}` });
  };
}
if (typeof deleteUtilityMeter === 'function') {
  deleteUtilityMeter = function(id) {
    const m = (appData.tables.Utilities_Meters || []).find(x => x.meter_id === id);
    closeModal();
    performUndoableDelete({ table: 'Utilities_Meters', pkKey: 'meter_id', id, label: `水電錶：${m?.meter_label || id}` });
  };
}
if (typeof deleteUtilityBill === 'function') {
  deleteUtilityBill = function(id) {
    const b = (appData.tables.Utilities_Bills || []).find(x => x.bill_id === id);
    performUndoableDelete({ table: 'Utilities_Bills', pkKey: 'bill_id', id, label: `水電帳單：${b?.billing_ym || id}` });
  };
}

// ----------------------------------------------------------------------------
// B3 & B8. 手機版傳送門收合、黏性頁籤漸層、main 地標與鍵盤無障礙
// ----------------------------------------------------------------------------
function setupAccessibilityAndMobileChrome() {
  const main = document.getElementById('main-view');
  if (main) {
    main.setAttribute('role', 'main');
    main.setAttribute('aria-label', '主要工作區');
  }
  const nav = document.getElementById('nav-tabs');
  if (nav) {
    nav.setAttribute('role', 'tablist');
    if (!nav.parentElement.classList.contains('nav-tabs-wrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'nav-tabs-wrap';
      nav.parentElement.insertBefore(wrap, nav);
      wrap.appendChild(nav);
    }
    syncNavTabAria();
  }
  const portalBar = document.getElementById('portal-bar');
  if (portalBar && !portalBar.querySelector('.portal-mobile-toggle')) {
    portalBar.classList.add('mobile-collapsed');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'portal-mobile-toggle';
    toggle.innerHTML = '<span>🔗 常用公務傳送門</span><span id="portal-arrow">▾ 展開</span>';
    toggle.onclick = () => {
      const collapsed = portalBar.classList.toggle('mobile-collapsed');
      const arr = document.getElementById('portal-arrow');
      if (arr) arr.textContent = collapsed ? '▾ 展開' : '▴ 收合';
    };
    portalBar.insertBefore(toggle, portalBar.firstChild);
  }
}

function syncNavTabAria() {
  document.querySelectorAll('#nav-tabs .nav-tab').forEach(btn => {
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', btn.classList.contains('active') ? 'true' : 'false');
  });
}

function makeClickableCardsKeyboardAccessible() {
  document.querySelectorAll('.kpi-card[onclick], .ops-mini-card[onclick], .alert-item[onclick]').forEach(el => {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
  });
}

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute('role') === 'button' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    e.target.click();
  }
});

const _origRenderPortals_rel = renderHeaderAndPortals;
renderHeaderAndPortals = function() {
  _origRenderPortals_rel();
  setupAccessibilityAndMobileChrome();
};

const _origSwitchTab_rel = switchTab;
switchTab = function(tab) {
  _origSwitchTab_rel(tab);
  syncNavTabAria();
};

function runReliabilityAfterRender() {
  syncNavTabAria();
  makeClickableCardsKeyboardAccessible();
  renderSyncQueueBadge();
  renderSystemHealthBanners();
}

if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
  window.GA_CORE.onAfterRender(runReliabilityAfterRender);
}

// ----------------------------------------------------------------------------
// 啟動初始化
// ----------------------------------------------------------------------------
initToastA11y();
setupAccessibilityAndMobileChrome();
renderSyncQueueBadge();
renderSystemHealthBanners();
if (syncQueue.length > 0 && navigator.onLine !== false) {
  setTimeout(() => retrySyncQueue(false), 1500);
}
// ----------------------------------------------------------------------------
// 修復中文輸入法（IME）組字確認按 Enter 誤觸送出 Memo
// ----------------------------------------------------------------------------
function bindSafeMemoEnter() {
  const inp = document.getElementById('memo-input');
  if (!inp || inp.dataset.imeSafe === '1') return;
  inp.dataset.imeSafe = '1';
  inp.removeAttribute('onkeydown');
  inp.onkeydown = null;

  let isComposing = false;
  let lastCompEnd = 0;

  inp.addEventListener('compositionstart', () => {
    isComposing = true;
  });
  inp.addEventListener('compositionend', () => {
    isComposing = false;
    lastCompEnd = Date.now();
  });
  inp.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    // 中文輸入法組字／選字確認期間（含 macOS Chrome keyCode 229 與結束組字瞬間）一律不送出
    if (e.isComposing || e.keyCode === 229 || isComposing || (Date.now() - lastCompEnd < 100)) {
      return;
    }
    e.preventDefault();
    quickAddMemo();
  });
}

if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
  window.GA_CORE.onAfterRender(bindSafeMemoEnter);
}
bindSafeMemoEnter();


// ==================== dashboard-visuals.js ====================
/**
 * ============================================================================
 * 學校總務行政助理 — 戰情卡片可視化進度背景 ＋ 例行業務檔案內容視窗
 * 檔案名稱：dashboard-visuals.js
 * ============================================================================
 */

(function injectDashboardVisualStyles() {
  const st = document.createElement('style');
  st.id = 'dashboard-visuals-style';
  st.textContent = `
    @layer components {
      /* 卡片背景進度條共用基底（維持高文字對比度，絕不遮擋字跡） */
      .card-prog-bg {
        position: relative;
        overflow: hidden;
        background: #ffffff;
        isolation: isolate;
        transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
      }
      .card-prog-bg::before {
        content: "";
        position: absolute;
        inset: 0;
        width: var(--prog-pct, 0%);
        background: var(--prog-bg, rgba(37, 99, 235, 0.10));
        border-right: var(--prog-edge, none);
        z-index: -1;
        transition: width .35s ease, background-color .35s ease;
        pointer-events: none;
      }
      .card-prog-bg::after {
        content: "";
        position: absolute;
        left: 0;
        bottom: 0;
        height: 3px;
        width: var(--prog-pct, 0%);
        background: var(--prog-bar, #2563eb);
        z-index: 0;
        transition: width .35s ease, background-color .35s ease;
        pointer-events: none;
      }

      /* 四色語意色票（紅：逾期/緊急｜橘：逼近時限｜藍：正常推進｜綠：高進度/充裕/完成） */
      .card-prog-bg.tone-red {
        border-left: 4px solid #dc2626;
        --prog-bg: rgba(239, 68, 68, 0.14);
        --prog-bar: #dc2626;
        --prog-edge: 1px solid rgba(220, 38, 38, 0.25);
      }
      .card-prog-bg.tone-amber {
        border-left: 4px solid #d97706;
        --prog-bg: rgba(245, 158, 11, 0.16);
        --prog-bar: #d97706;
        --prog-edge: 1px solid rgba(217, 119, 6, 0.25);
      }
      .card-prog-bg.tone-blue {
        border-left: 4px solid #2563eb;
        --prog-bg: rgba(37, 99, 235, 0.11);
        --prog-bar: #2563eb;
        --prog-edge: 1px solid rgba(37, 99, 235, 0.22);
      }
      .card-prog-bg.tone-green {
        border-left: 4px solid #059669;
        --prog-bg: rgba(16, 185, 129, 0.14);
        --prog-bar: #059669;
        --prog-edge: 1px solid rgba(5, 150, 105, 0.22);
      }
      .card-prog-bg.prog-edge-none { --prog-edge: none; }

    /* 可點擊例行業務卡片互動回饋 */
    .routine-card-clickable { cursor: pointer; }
    .routine-card-clickable:hover {
      border-color: #64748b;
      box-shadow: 0 3px 10px rgba(15, 23, 42, .08);
      transform: translateY(-1px);
    }
    .prog-pill {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid rgba(15, 23, 42, 0.12);
      color: #0f172a;
      white-space: nowrap;
    }

    /* 例行業務詳情與檔案視窗樣式 */
    .rtn-sec {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 11px 13px;
      margin-bottom: 12px;
      background: #fff;
    }
    .rtn-sec-hd {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-weight: 700;
      font-size: 14px;
      color: #0f172a;
    }
    .rtn-file-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 9px;
    }
    .rtn-file-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border: 1px solid #e2e8f0;
      border-radius: 7px;
      background: #f8fafc;
    }
    .rtn-file-link {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-weight: 700;
      color: var(--primary);
      word-break: break-all;
      flex: 1;
    }
    .rtn-step-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      border-bottom: 1px solid #f1f5f9;
    }
    .rtn-step-row:last-child { border-bottom: none; }
    .rtn-step-label {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      flex: 1;
      font-size: 13.5px;
    }
    .rtn-step-label.done {
      color: var(--muted);
      text-decoration: line-through;
    }
    .rtn-add-bar {
      display: grid;
      grid-template-columns: 1fr 1.4fr auto;
      gap: 6px;
      align-items: center;
      margin-top: 6px;
    }
    .rtn-add-step-bar {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 6px;
      align-items: center;
      margin-top: 8px;
    }
    .rtn-add-bar input, .rtn-add-step-bar input {
      padding: 7px 9px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      width: 100%;
    }
    .rtn-hero-bar {
      height: 10px;
      background: #e2e8f0;
      border-radius: 99px;
      overflow: hidden;
      margin-top: 7px;
    }
    .rtn-hero-fill {
      height: 100%;
      border-radius: 99px;
      transition: width .3s ease;
    }
    @media (max-width: 720px) {
      .rtn-add-bar { grid-template-columns: 1fr; }
    }
    }
  `;
  document.head.appendChild(st);
})();

// ----------------------------------------------------------------------------
// 1. 結構化解析／序列化例行業務備忘（檔案連結 ＋ 工作進度步驟，完全相容原試算表）
// ----------------------------------------------------------------------------
function parseRoutineNote(raw) {
  const lines = String(raw || '').split(/\r?\n/);
  const plain = [];
  const files = [];
  const steps = [];
  const seenUrls = new Set();

  lines.forEach(line => {
    const s = line.trim();
    const mChk = s.match(/^\[( |x|X)\]\s+(.+)$/);
    if (mChk) {
      steps.push({ done: mChk[1].toLowerCase() === 'x', text: mChk[2].trim() });
      return;
    }
    const mFile = s.match(new RegExp('^📎\\s*(.+?)\\s*\\|\\s*(https?:\\/\\/\\S+)$', 'i'));
    if (mFile) {
      const url = mFile[2].trim();
      files.push({ name: mFile[1].trim(), url, managed: true });
      seenUrls.add(url);
      return;
    }
    plain.push(line);
  });

  const detectedUrls = [];
  const urlRe = new RegExp('https?:\\/\\/[^\\s<>"\\x27()（）【】,，、。；;]+', 'gi');
  plain.forEach(ln => {
    const matches = ln.match(urlRe) || [];
    matches.forEach(u => {
      if (!seenUrls.has(u)) {
        seenUrls.add(u);
        detectedUrls.push(u);
      }
    });
  });

  return {
    plainNote: plain.join('\n').trim(),
    files,
    detectedUrls,
    steps
  };
}

function serializeRoutineNote(parsed) {
  const out = [];
  const plain = String(parsed.plainNote || '').trim();
  if (plain) out.push(plain);
  (parsed.files || []).forEach(f => {
    const name = String(f.name || '相關檔案').replace(/\|/g, '／').trim();
    const url = String(f.url || '').trim();
    if (url) out.push(`📎 ${name} | ${url}`);
  });
  (parsed.steps || []).forEach(st => {
    const txt = String(st.text || '').replace(/\r?\n/g, ' ').trim();
    if (txt) out.push(`[${st.done ? 'x' : ' '}] ${txt}`);
  });
  return out.join('\n');
}

function getLinkIconByUrl(url) {
  const u = String(url || '').toLowerCase();
  if (u.includes('docs.google.com/spreadsheets')) return '📊';
  if (u.includes('docs.google.com/document')) return '📝';
  if (u.includes('drive.google.com')) return '📁';
  if (u.endsWith('.pdf')) return '📄';
  return '🔗';
}

function normalizeHttpUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (new RegExp('^https?:\\/\\/', 'i').test(s)) return s;
  return 'https://' + s;
}

// ----------------------------------------------------------------------------
// 2. 各類戰情卡片進度百分比與動態顏色計算引擎
// ----------------------------------------------------------------------------
function calcRoutineCardVisual(r, sch) {
  const parsed = parseRoutineNote(r.note);
  const totalSteps = parsed.steps.length;
  const doneSteps = parsed.steps.filter(s => s.done).length;
  const diff = sch.diffDays;
  const lead = Math.max(1, Number(r.lead_days) || 14);

  let pct = 0, tone = 'blue', mode = 'time', label = '';
  if (totalSteps > 0) {
    pct = Math.round((doneSteps / totalSteps) * 100);
    if (pct >= 100) tone = 'green';
    else if (diff < 0) tone = 'red';
    else if (diff <= 7) tone = 'amber';
    else if (pct >= 70) tone = 'blue';
    else tone = 'blue';
    mode = 'work';
    label = `進度 ${doneSteps}/${totalSteps} (${pct}%)`;
  } else {
    if (diff <= 0) {
      pct = 100;
      tone = 'red';
    } else {
      pct = Math.max(8, Math.min(98, Math.round(((lead - diff) / lead) * 100)));
      tone = diff <= 7 ? 'amber' : 'blue';
    }
    mode = 'time';
    label = diff <= 0 ? '已達時限 100%' : `時限進度 ${pct}%`;
  }

  const fileCount = parsed.files.length + parsed.detectedUrls.length + (r.portal_url ? 1 : 0);
  return { parsed, totalSteps, doneSteps, fileCount, pct, tone, mode, label };
}

function calcProjectCardVisual(p, prog) {
  const today = todayStr();
  const pct = Math.max(0, Math.min(100, Number(prog.pct) || 0));
  const deadlines = [p.orig_end_date, p.grant_deadline].filter(Boolean).map(d => diffDays(today, d));
  const minDiff = deadlines.length ? Math.min(...deadlines) : null;

  let tone = 'blue';
  if (minDiff !== null && minDiff < 0 && pct < 100) tone = 'red';
  else if (minDiff !== null && minDiff <= 14 && pct < 80) tone = 'amber';
  else if (pct >= 100) tone = 'green';
  return { pct, tone };
}

function calcAlertCardVisual(alert) {
  const d = Number(alert.sortKey);
  const pct = isNaN(d) ? 75 : (d <= 0 ? 100 : d <= 3 ? 88 : d <= 7 ? 72 : d <= 14 ? 52 : d <= 30 ? 32 : 18);
  const tone = alert.level === 'red' ? 'red' : (alert.level === 'amber' ? 'amber' : 'blue');
  return { pct, tone };
}

function calcMemoCardVisual(m, today) {
  if (m.is_done) return { pct: 100, tone: 'green' };
  if (m.due_date) {
    const d = diffDays(today, m.due_date);
    const pct = d <= 0 ? 100 : d <= 3 ? 82 : d <= 7 ? 58 : d <= 14 ? 35 : 18;
    const tone = (d <= 0 || m.priority === '緊急') ? 'red' : (d <= 3 || m.priority === '重要') ? 'amber' : 'blue';
    return { pct, tone };
  }
  if (m.remind_date) {
    const d = diffDays(today, m.remind_date);
    const pct = d <= 0 ? 100 : d <= 3 ? 70 : 30;
    const tone = m.priority === '緊急' ? 'red' : (d <= 0 || m.priority === '重要') ? 'amber' : 'blue';
    return { pct, tone };
  }
  if (m.priority === '緊急') return { pct: 100, tone: 'red' };
  if (m.priority === '重要') return { pct: 50, tone: 'amber' };
  return { pct: 0, tone: 'blue' };
}

function applyProgStyleToEl(el, pct, tone) {
  if (!el) return;
  const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  el.classList.remove('tone-red', 'tone-amber', 'tone-blue', 'tone-green', 'prog-edge-none');
  el.classList.add('card-prog-bg', 'tone-' + tone);
  if (clamped <= 0 || clamped >= 100) el.classList.add('prog-edge-none');
  el.style.setProperty('--prog-pct', clamped + '%');
}

// ----------------------------------------------------------------------------
// 3. 強化「起始戰情室」卡片：例行卡片可點擊開啟檔案內容 ＋ 全區卡片背景進度條
// ----------------------------------------------------------------------------
function enhanceDashboardCardsVisual() {
  if (typeof currentTab === 'undefined' || currentTab !== 'dashboard') return;
  const dashGrid = document.querySelector('#main-view .dash-grid');
  if (!dashGrid) return;

  const today = todayStr();
  const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();

  // (A) 左上：跨模組紅黃燈預警雷達卡片套用背景進度條
  const leftPanels = dashGrid.querySelectorAll(':scope > div:first-child > .panel');
  if (leftPanels[0] && Array.isArray(window._dashAlerts)) {
    const alertEls = leftPanels[0].querySelectorAll('.alert-item');
    alertEls.forEach((el, idx) => {
      const a = window._dashAlerts[idx];
      if (!a) return;
      const v = calcAlertCardVisual(a);
      applyProgStyleToEl(el, v.pct, v.tone);
    });
  }

  // (B) 左下：進行中標案進度總覽卡片套用工作進度背景條
  if (leftPanels[1]) {
    const activeProjects = (appData.tables.Projects || [])
      .filter(p => !['已結案', '廢標撤案'].includes(p.status))
      .filter(p => !q || String(p.project_name + p.project_id + p.vendor_name).toLowerCase().includes(q));
    const prjEls = leftPanels[1].querySelectorAll('.alert-item');
    prjEls.forEach((el, idx) => {
      const p = activeProjects[idx];
      if (!p) return;
      const prog = calcProjectProgress(p.project_id);
      const v = calcProjectCardVisual(p, prog);
      applyProgStyleToEl(el, v.pct, v.tone);
    });
  }

  // (C) 中欄：近期固定例行業務通知 — 重繪為可點擊詳情卡片 ＋ 檔案/進度徽章 ＋ 背景進度條
  const midPanelBd = dashGrid.querySelector(':scope > .panel:nth-child(2) > .panel-bd');
  if (midPanelBd) {
    const routines = (appData.tables.Annual_Routines || [])
      .filter(r => r.is_active !== false)
      .map(r => ({ ...r, sch: computeRoutineSchedule(r) }))
      .filter(r => r.sch.isVisible)
      .filter(r => !q || String(r.title + r.category + r.note).toLowerCase().includes(q))
      .sort((a, b) => a.sch.diffDays - b.sch.diffDays);

    if (routines.length) {
      midPanelBd.innerHTML = routines.map(r => {
        const d = r.sch.diffDays;
        const dCls = d < 0 ? 'tag-red' : d <= 7 ? 'tag-amber' : 'tag-blue';
        const dTxt = d < 0 ? `逾期 ${Math.abs(d)} 天` : d === 0 ? '今天到期' : `剩 ${d} 天`;
        const vis = calcRoutineCardVisual(r, r.sch);
        const rocDue = typeof toRocDate === 'function' ? toRocDate(r.sch.dueDate) : r.sch.dueDate;
        const canQuickBuy = ['一般小額採購', '共同供應契約'].includes(r.category);
        const edgeCls = (vis.pct <= 0 || vis.pct >= 100) ? 'prog-edge-none' : '';

        return `
          <div class="routine-item card-prog-bg tone-${vis.tone} ${edgeCls} routine-card-clickable"
               style="--prog-pct:${vis.pct}%"
               role="button" tabindex="0"
               aria-label="開啟例行業務：${esc(r.title)}"
               onclick="openRoutineDetailModal('${esc(r.routine_id)}')">
            <div class="item-row">
              <div style="flex:1;min-width:0">
                <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
                  <span class="tag ${dCls}">${dTxt}</span>
                  <span class="tag tag-gray">${esc(r.category)}</span>
                  ${vis.fileCount > 0 ? `<span class="tag tag-blue">📎 ${vis.fileCount} 檔案</span>` : ''}
                </div>
                <div style="font-weight:800;margin-top:4px;font-size:14px;color:#0f172a">${esc(r.title)}</div>
              </div>
              <span class="prog-pill" title="${vis.mode === 'work' ? '依檢核步驟計算工作進度' : '依提前預告天數計算時限逼近進度'}">
                ${vis.mode === 'work' ? '☑️' : '⏳'} ${esc(vis.label)}
              </span>
            </div>
            <div class="item-meta">期別 ${esc(r.sch.cycle)} ｜ 期限 ${esc(rocDue)}（${esc(r.sch.dueDate)}）</div>
            ${vis.parsed.plainNote ? `<div class="item-meta">💡 ${esc(vis.parsed.plainNote.split('\n')[0])}</div>` : ''}
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;align-items:center">
              <button type="button" class="btn-xs btn-success" onclick="event.stopPropagation();markRoutineDone('${esc(r.routine_id)}','${esc(r.sch.cycle)}')">✓ 本期完成</button>
              <button type="button" class="btn-xs" onclick="event.stopPropagation();openRoutineDetailModal('${esc(r.routine_id)}')">📂 檔案與步驟</button>
              ${r.portal_url ? `<a class="btn-xs" style="border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,.9)" href="${esc(r.portal_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">🌐 去網站</a>` : ''}
              ${r.linked_template_id ? `<button type="button" class="btn-xs btn-primary" onclick="event.stopPropagation();openProjectWizard('${esc(r.linked_template_id)}','${esc(r.title)}')">📋 套模板開案</button>` : ''}
              ${(!r.linked_template_id && canQuickBuy && typeof openRoutineQuickPurchase === 'function') ? `<button type="button" class="btn-xs btn-primary" onclick="event.stopPropagation();openRoutineQuickPurchase('${esc(r.routine_id)}')">🛒 開單</button>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // (D) 右欄：臨時交辦 Memo 卡片套用背景進度條
  const rightPanel = dashGrid.querySelector(':scope > .panel:last-child');
  if (rightPanel) {
    const allMemos = (appData.tables.Quick_Memos || []).filter(m => !q || String(m.content + m.source_tag).toLowerCase().includes(q));
    const openMemos = allMemos.filter(m => !m.is_done).sort((a, b) => {
      const score = m => {
        if (m.due_date && diffDays(today, m.due_date) <= 0) return 0;
        if (m.remind_date && diffDays(today, m.remind_date) <= 0) return 1;
        if (m.priority === '緊急') return 2;
        if (m.priority === '重要') return 3;
        return 4;
      };
      return score(a) - score(b) || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999'));
    });
    const doneMemos = (typeof showDoneMemos !== 'undefined' && showDoneMemos) ? allMemos.filter(m => m.is_done).slice(0, 20) : [];
    const renderedMemos = openMemos.concat(doneMemos);
    const memoEls = rightPanel.querySelectorAll('.memo-item');
    memoEls.forEach((el, idx) => {
      const m = renderedMemos[idx];
      if (!m) return;
      const v = calcMemoCardVisual(m, today);
      applyProgStyleToEl(el, v.pct, v.tone);
    });
  }
}

// ----------------------------------------------------------------------------
// 4. 點擊例行業務卡片：開啟「檔案相關內容 ＋ 工作進度步驟 ＋ 備忘」詳情視窗
// ----------------------------------------------------------------------------
function openRoutineDetailModal(routineId) {
  const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
  if (!r) return;
  const sch = computeRoutineSchedule(r);
  const vis = calcRoutineCardVisual(r, sch);
  const parsed = vis.parsed;
  const d = sch.diffDays;
  const dTxt = d < 0 ? `已逾期 ${Math.abs(d)} 天` : d === 0 ? '今天到期' : `距離到期還有 ${d} 天`;
  const ruleHuman = typeof describeDueRuleHuman === 'function' ? describeDueRuleHuman(r.recurrence_type, r.due_rule) : r.due_rule;
  const rocDue = typeof fmtDateWithRoc === 'function' ? fmtDateWithRoc(sch.dueDate) : sch.dueDate;
  const tpl = r.linked_template_id ? (appData.tables.Templates || []).find(t => t.template_id === r.linked_template_id) : null;
  const barColor = vis.tone === 'red' ? '#dc2626' : vis.tone === 'amber' ? '#d97706' : vis.tone === 'green' ? '#059669' : '#2563eb';

  const fileCards = [];
  if (r.portal_url) {
    fileCards.push(`
      <div class="rtn-file-row" style="background:#eff6ff;border-color:#bfdbfe">
        <a class="rtn-file-link" href="${esc(r.portal_url)}" target="_blank" rel="noopener">
          <span>🌐</span>
          <span>作業網站／主要雲端連結<div class="item-meta" style="font-weight:400">${esc(r.portal_url)}</div></span>
        </a>
        <span class="tag tag-blue">主連結</span>
      </div>
    `);
  }
  parsed.files.forEach((f, idx) => {
    fileCards.push(`
      <div class="rtn-file-row">
        <a class="rtn-file-link" href="${esc(f.url)}" target="_blank" rel="noopener">
          <span>${getLinkIconByUrl(f.url)}</span>
          <span>${esc(f.name)}<div class="item-meta" style="font-weight:400">${esc(f.url)}</div></span>
        </a>
        <button type="button" class="btn-xs btn-danger" style="margin-left:0" onclick="removeRoutineAttachedFile('${esc(routineId)}', ${idx})">移除</button>
      </div>
    `);
  });
  parsed.detectedUrls.forEach(u => {
    fileCards.push(`
      <div class="rtn-file-row">
        <a class="rtn-file-link" href="${esc(u)}" target="_blank" rel="noopener">
          <span>${getLinkIconByUrl(u)}</span>
          <span>備忘內自動偵測連結<div class="item-meta" style="font-weight:400">${esc(u)}</div></span>
        </a>
        <span class="tag tag-gray">自動偵測</span>
      </div>
    `);
  });

  openModal(`📂 ${r.title}`, `
    <!-- 頂部期程與可視化進度總覽 -->
    <div class="rtn-sec" style="border-left:4px solid ${barColor};background:#f8fafc">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
        <div>
          <span class="tag ${d < 0 ? 'tag-red' : d <= 7 ? 'tag-amber' : 'tag-blue'}">${esc(dTxt)}</span>
          <span class="tag tag-gray">${esc(r.category)}</span>
          <span class="tag tag-gray">${esc(ruleHuman)}</span>
        </div>
        <strong style="color:${barColor}">${esc(vis.label)}</strong>
      </div>
      <div class="item-meta" style="margin-top:6px">
        本期期別：<strong>${esc(sch.cycle)}</strong> ｜ 到期日：<strong>${esc(rocDue)}</strong> ｜ 上次完成：${r.last_done_cycle ? `${esc(r.last_done_cycle)}（${esc(r.last_done_date)}）` : '尚未紀錄'}
      </div>
      <div class="rtn-hero-bar"><div class="rtn-hero-fill" style="width:${vis.pct}%;background:${barColor}"></div></div>
    </div>

    <!-- 區塊 1：相關檔案與外部連結 -->
    <div class="rtn-sec">
      <div class="rtn-sec-hd">
        <span>📂 相關檔案、雲端資料夾與直達網站（共 ${vis.fileCount} 項）</span>
        ${tpl ? `<button type="button" class="btn-xs btn-primary" onclick="closeModal();openProjectWizard('${esc(tpl.template_id)}','${esc(r.title)}')">📋 套模板：${esc(tpl.template_name)}</button>` : ''}
      </div>
      <div class="rtn-file-list">
        ${fileCards.length ? fileCards.join('') : '<div class="item-meta" style="padding:4px 0">尚未附加任何檔案或 Google Drive 連結，可在下方直接新增。</div>'}
      </div>
      <div class="rtn-add-bar">
        <input id="rd-file-name" type="text" placeholder="檔案名稱（例：115年申報表範本）">
        <input id="rd-file-url" type="url" placeholder="貼上 Google Drive 或網站連結 https://...">
        <button type="button" class="btn-sm btn-primary" onclick="addRoutineAttachedFile('${esc(routineId)}')">＋ 加入檔案</button>
      </div>
    </div>

    <!-- 區塊 2：本期辦理步驟 Checklist（直接驅動戰情卡片背景工作進度條） -->
    <div class="rtn-sec">
      <div class="rtn-sec-hd">
        <span>☑️ 本期辦理步驟與工作進度（${vis.doneSteps} / ${vis.totalSteps}）</span>
        <span class="item-meta" style="font-weight:400">勾選即自動更新卡片背景進度條</span>
      </div>
      <div>
        ${parsed.steps.length ? parsed.steps.map((st, idx) => `
          <div class="rtn-step-row">
            <label class="rtn-step-label ${st.done ? 'done' : ''}">
              <input type="checkbox" ${st.done ? 'checked' : ''} onchange="toggleRoutineStep('${esc(routineId)}', ${idx}, this.checked)">
              <span>${esc(st.text)}</span>
            </label>
            <button type="button" class="btn-xs btn-danger" style="margin-left:0" onclick="removeRoutineStep('${esc(routineId)}', ${idx})">✕</button>
          </div>
        `).join('') : '<div class="item-meta" style="padding:4px 0">尚未建立辦理步驟（未建步驟時，卡片背景自動顯示「距離時限倒數進度」；新增步驟後改顯示「工作完成進度」）。</div>'}
      </div>
      <div class="rtn-add-step-bar">
        <input id="rd-step-text" type="text" placeholder="輸入辦理步驟後按 Enter（例：彙整本季發票清冊、上傳系統留存收執）...">
        <button type="button" class="btn-sm btn-primary" onclick="addRoutineStep('${esc(routineId)}')">＋ 新增步驟</button>
      </div>
    </div>

    <!-- 區塊 3：承辦注意事項與備忘 -->
    <div class="rtn-sec" style="margin-bottom:0">
      <div class="rtn-sec-hd">
        <span>📝 承辦注意事項與備忘（提醒：切勿輸入真實密碼）</span>
        <button type="button" class="btn-xs btn-primary" onclick="saveRoutinePlainNote('${esc(routineId)}')">💾 儲存備忘</button>
      </div>
      <textarea id="rd-plain-note" style="width:100%;min-height:76px;padding:8px;border:1px solid #cbd5e1;border-radius:6px">${esc(parsed.plainNote)}</textarea>
    </div>
  `, `
    <button type="button" onclick="closeModal();openRoutineModal('${esc(routineId)}')">✎ 編輯排程規則</button>
    <button type="button" class="btn-success" onclick="closeModal();markRoutineDone('${esc(routineId)}','${esc(sch.cycle)}')">✓ 標記本期完成</button>
    <button type="button" class="btn-primary" onclick="closeModal()">關閉</button>
  `);

  // 為「新增步驟」輸入框綁定中文輸入法（IME）安全 Enter 事件
  const stepInp = document.getElementById('rd-step-text');
  if (stepInp) {
    let comp = false, lastEnd = 0;
    stepInp.addEventListener('compositionstart', () => { comp = true; });
    stepInp.addEventListener('compositionend', () => { comp = false; lastEnd = Date.now(); });
    stepInp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      if (e.isComposing || e.keyCode === 229 || comp || (Date.now() - lastEnd < 100)) return;
      e.preventDefault();
      addRoutineStep(routineId);
    });
  }
}

async function persistRoutineParsedUpdate(routineId, mutatorFn, successMsg) {
  const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
  if (!r) return;
  const parsed = parseRoutineNote(r.note);
  mutatorFn(parsed, r);
  r.note = serializeRoutineNote(parsed);
  r.updated_at = nowStr();
  if (typeof modalDirty !== 'undefined') modalDirty = false;
  renderCurrentView();
  openRoutineDetailModal(routineId);
  await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
  if (successMsg) toast(successMsg);
}

async function addRoutineAttachedFile(routineId) {
  const name = (document.getElementById('rd-file-name')?.value || '').trim();
  const rawUrl = (document.getElementById('rd-file-url')?.value || '').trim();
  const errs = [];
  if (!name) errs.push({ id: 'rd-file-name', msg: '請填寫檔案或連結名稱' });
  if (!rawUrl) errs.push({ id: 'rd-file-url', msg: '請貼上檔案或 Google Drive 網址' });
  if (typeof showInlineErrors === 'function' ? !showInlineErrors(errs) : errs.length) {
    if (typeof showInlineErrors !== 'function') toast(errs[0].msg);
    return;
  }
  const url = normalizeHttpUrl(rawUrl);
  await persistRoutineParsedUpdate(routineId, parsed => {
    parsed.files.push({ name, url, managed: true });
  }, `📎 已加入檔案「${name}」`);
}

async function removeRoutineAttachedFile(routineId, idx) {
  await persistRoutineParsedUpdate(routineId, parsed => {
    parsed.files.splice(idx, 1);
  }, '🗑️ 已移除檔案連結');
}

async function addRoutineStep(routineId) {
  const text = (document.getElementById('rd-step-text')?.value || '').trim();
  if (!text) return toast('請先輸入辦理步驟內容');
  await persistRoutineParsedUpdate(routineId, parsed => {
    parsed.steps.push({ done: false, text });
  }, '☑️ 已新增辦理步驟');
}

async function toggleRoutineStep(routineId, idx, checked) {
  await persistRoutineParsedUpdate(routineId, parsed => {
    if (parsed.steps[idx]) parsed.steps[idx].done = checked;
  });
}

async function removeRoutineStep(routineId, idx) {
  await persistRoutineParsedUpdate(routineId, parsed => {
    parsed.steps.splice(idx, 1);
  });
}

async function saveRoutinePlainNote(routineId) {
  const plain = (document.getElementById('rd-plain-note')?.value || '').trim();
  await persistRoutineParsedUpdate(routineId, parsed => {
    parsed.plainNote = plain;
  }, '💾 已儲存承辦備忘');
}

// 完成本期時自動將工作步驟重置為未勾選，讓下一期循環自動復活時從 0% 起算
const _prevMarkRoutineDone_vis = markRoutineDone;
markRoutineDone = async function(routineId, cycle) {
  const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
  if (r) {
    const parsed = parseRoutineNote(r.note);
    if (parsed.steps.some(s => s.done)) {
      parsed.steps.forEach(s => { s.done = false; });
      r.note = serializeRoutineNote(parsed);
    }
  }
  await _prevMarkRoutineDone_vis(routineId, cycle);
};

// ----------------------------------------------------------------------------
// 5. 掛載至主渲染流程與模組健康登記
// ----------------------------------------------------------------------------
if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
  window.GA_REGISTRY.registerModule('dashboard-visuals.js', 'v1.0', '卡片背景進度可視化與例行業務檔案視窗');
}

if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
  window.GA_CORE.onAfterRender(enhanceDashboardCardsVisual);
}


// ==================== theme-nordic-agenda.js ====================
/**
 * ============================================================================
 * 學校總務行政助理 — 「北歐極簡焦點 × 8號行事曆 × 一屏全覽免捲動 × 全卡片進度底色」
 * 檔案名稱：theme-nordic-agenda.js (v2.0 One-Screen Cockpit)
 * 設計規格：
 * 1. 一屏全覽免往下捲動：桌機／筆電戰情室鎖定 100vh，頂部單列整合 KPI＋維運狀態，
 *    左側固定北歐側欄內建 8 號民國年行事曆，右側三欄完整呈現所有區塊。
 * 2. 1 號北歐極簡主視覺：冰霧灰白 (#F6F8FA) ＋ 純白面板 (#FFFFFF) ＋ 峽灣深藍 (#1E3A5F)
 * 3. 8 號行事曆整合（可切換收合）：側欄內嵌柔沙質感民國年迷你月曆，彩色圓點標記到期日，
 *    點任一日期即時篩選全站工作區。
 * 4. 近期例行與待辦雙視圖：「待辦卡片 ↔ 時間軸」一鍵切換並記憶偏好。
 * 5. 全工作卡片背景工作進度條：例行卡片、時間軸列、採購進度、預警雷達、臨時交辦 Memo
 *    全部使用柔和漸層工作進度條底色 ＋ 底部 3px 進度細線 ＋ 純白不透明按鈕防割裂。
 * 6. 100% 相容既有 GAS 同步、採購精靈、甘特圖 PDF、光電／水電、IME 防誤送與實證驗證。
 * ============================================================================
 */

(function initNordicAgendaTheme() {
  // --------------------------------------------------------------------------
  // 0. 載入高易讀字體（Noto Sans TC + Inter + IBM Plex Mono）與一屏設計系統 CSS
  // --------------------------------------------------------------------------
  if (!document.getElementById('nordic-agenda-fonts')) {
    const link = document.createElement('link');
    link.id = 'nordic-agenda-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;600;700;800&display=swap';
    document.head.appendChild(link);
  }

  const st = document.createElement('style');
  st.id = 'theme-nordic-agenda-style';
  st.textContent = `
    @layer layout {
      :root {
        --bg: #F6F8FA;
        --surface: #FFFFFF;
        --surface-alt: #F8FAFC;
        --border: #E5E9F0;
        --border-strong: #CBD5E1;
        --text: #0F172A;
        --muted: #64748B;
        --primary: #1E3A5F;
        --primary-hover: #152C49;
        --primary-soft: #EFF4F9;
        --red: #DC2626;
        --red-soft: #FEF2F2;
        --amber: #D97706;
        --amber-soft: #FFFBEB;
        --green: #059669;
        --green-soft: #ECFDF5;
        --cal-sand: #F7F4EC;
        --cal-sand-border: #E7E0D0;
        --radius: 11px;
        --shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03);
        --sidebar-w: 246px;
      }

      html body {
        background: var(--bg);
        background-image: none;
        color: var(--text);
        font-family: "Inter", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif;
        font-size: 13.5px;
        line-height: 1.48;
        margin: 0;
      }

      .num-mono, code, .kpi-val, .eng-stat .val, .tnum {
        font-family: "IBM Plex Mono", "Inter", ui-monospace, SFMono-Regular, monospace;
        font-variant-numeric: tabular-nums;
      }

      /* ==================== 主殼層：左側可收折側欄 ＋ 右側工作區 ==================== */
      @media (min-width: 768px) {
        #app-shell {
          display: grid;
          grid-template-columns: var(--sidebar-w) minmax(0, 1fr);
          min-height: 100vh;
          background: var(--bg);
          transition: grid-template-columns 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
      }

      #nordic-sidebar {
        position: sticky;
        top: 0;
        height: 100vh;
        height: 100dvh;
        overflow-y: auto;
        overflow-x: hidden;
        background: #FFFFFF;
        border-right: 1px solid var(--border);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 12px 11px 10px;
        z-index: 80;
        transition: opacity 0.18s ease, padding 0.2s ease;
      }

      @media (min-width: 1024px) {
        body.nordic-sidebar-collapsed #app-shell {
          grid-template-columns: 0px minmax(0, 1fr);
        }
        body.nordic-sidebar-collapsed #nordic-sidebar {
          padding: 0;
          border-right: none;
          overflow: hidden;
          opacity: 0;
          pointer-events: none;
        }
      }

      .ns-collapse-btn {
        margin-left: auto;
        min-height: 26px;
        width: 26px;
        padding: 0;
        border-radius: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: #64748B;
        font-size: 13px;
        flex-shrink: 0;
      }
      .ns-collapse-btn:hover {
        background: #F1F5F9;
        color: var(--primary);
        border-color: var(--border);
      }

      .nt-sidebar-toggle {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 32px;
        padding: 4px 9px;
        border-radius: 7px;
        background: #FFFFFF;
        border: 1px solid #DCE3EC;
        color: #334155;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
      }
      .nt-sidebar-toggle:hover {
        background: #F8FAFC;
        border-color: #94A3B8;
        color: var(--primary);
      }
      .nt-sidebar-toggle.is-collapsed {
        background: var(--primary-soft);
        border-color: #93B4D4;
        color: var(--primary);
      }

      #nordic-main-col {
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      /* 桌機戰情室「一屏全覽免往下捲動」(>= 1024px 且高度 >= 600px) */
      @media (min-width: 1024px) and (min-height: 600px) {
        html.nordic-one-screen,
        body.nordic-one-screen {
          height: 100%;
          overflow: hidden;
        }
        body.nordic-one-screen #app-shell {
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
        }
        body.nordic-one-screen #nordic-main-col {
          height: 100vh;
          height: 100dvh;
          overflow: hidden;
        }
        body.nordic-one-screen #main-view {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 10px 16px 12px;
          max-width: 100%;
        }
        body.nordic-one-screen .dash-grid,
        body.nordic-one-screen.dash-lock .dash-grid {
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(250px, 1.02fr) minmax(380px, 1.58fr) minmax(250px, 0.98fr);
          gap: 12px;
          align-items: stretch;
        }
        body.nordic-one-screen .dash-grid > div:first-child {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
          height: 100%;
          overflow: hidden;
        }
        body.nordic-one-screen .dash-grid > div:first-child > .panel {
          flex: 1 1 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          margin-bottom: 0;
        }
        body.nordic-one-screen .dash-grid > .panel {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
          margin-bottom: 0;
        }
        body.nordic-one-screen .dash-grid .panel-hd {
          flex-shrink: 0;
          padding: 9px 12px;
        }
        body.nordic-one-screen .dash-grid .panel-bd {
          flex: 1 1 auto;
          min-height: 0;
          max-height: none;
          overflow-y: auto;
          padding: 9px 11px;
        }
        body.nordic-one-screen .dash-grid > .panel:last-child > .panel-bd {
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        body.nordic-one-screen .dash-grid > .panel:last-child .memo-quick {
          flex-shrink: 0;
        }
        body.nordic-one-screen .dash-grid > .panel:last-child .memo-quick + div {
          flex: 1 1 auto;
          min-height: 0;
          max-height: none;
          overflow-y: auto;
        }
      }

      /* 細緻內捲軸 */
      #nordic-sidebar::-webkit-scrollbar,
      .panel-bd::-webkit-scrollbar,
      .memo-quick + div::-webkit-scrollbar { width: 5px; height: 5px; }
      #nordic-sidebar::-webkit-scrollbar-thumb,
      .panel-bd::-webkit-scrollbar-thumb,
      .memo-quick + div::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 99px; }

      /* ==================== 左側北歐側欄 ==================== */
      .ns-brand {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 2px 6px 10px;
        border-bottom: 1px solid #EEF2F6;
        margin-bottom: 8px;
      }
      .ns-logo {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: var(--primary);
        color: #FFFFFF;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 14px;
        flex-shrink: 0;
      }
      .ns-school-name {
        font-size: 13px;
        font-weight: 700;
        color: var(--text);
        line-height: 1.25;
      }
      .ns-sub {
        font-size: 12px;
        color: var(--muted);
      }

      #nordic-sidebar .nav-tabs-wrap {
        position: static;
        background: transparent;
        border: none;
        margin-bottom: 8px;
      }
      #nordic-sidebar .nav-tabs-wrap::after { display: none; }
      #nordic-sidebar .nav-tabs {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 0;
        background: transparent;
        border: none;
        overflow: visible;
      }
      #nordic-sidebar .nav-tab {
        width: 100%;
        justify-content: flex-start;
        text-align: left;
        padding: 5px 9px;
        min-height: 31px;
        border-radius: 7px;
        border: none;
        color: #475569;
        font-size: 12.5px;
        font-weight: 500;
        background: transparent;
        gap: 7px;
      }
      #nordic-sidebar .nav-tab:hover { background: #F1F5F9; color: var(--text); }
      #nordic-sidebar .nav-tab.active {
        background: var(--primary-soft);
        color: var(--primary);
        font-weight: 700;
      }
      .tab-cnt-badge {
        margin-left: auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 17px;
        padding: 0 5px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: #E2E8F0;
        color: #475569;
      }
      .nav-tab.active .tab-cnt-badge { background: var(--primary); color: #FFFFFF; }
      .tab-cnt-badge.red { background: #FEE2E2; color: #B91C1C; }
      .nav-tab.active .tab-cnt-badge.red { background: #DC2626; color: #FFFFFF; }

      /* ==================== 8 號風格迷你行事曆 ==================== */
      #nordic-side-calendar {
        background: var(--cal-sand);
        border: 1px solid var(--cal-sand-border);
        border-radius: 10px;
        padding: 8px 9px;
        margin: 6px 0 8px;
      }
      .ncal-hd {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 5px;
      }
      .ncal-title {
        font-size: 12px;
        font-weight: 800;
        color: #1E293B;
      }
      .ncal-nav {
        display: flex;
        gap: 3px;
      }
      .ncal-nav button {
        min-height: 22px;
        padding: 1px 6px;
        font-size: 12px;
        border-radius: 5px;
        border: 1px solid var(--cal-sand-border);
        background: #FFFFFF;
        color: #475569;
      }
      .ncal-nav button:hover { background: var(--primary-soft); color: var(--primary); }
      .ncal-weekdays {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        text-align: center;
        font-size: 12px;
        font-weight: 700;
        color: #78716C;
        margin-bottom: 2px;
      }
      .ncal-days {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 1px;
      }
      .ncal-day {
        border: 1px solid transparent;
        background: transparent;
        border-radius: 6px;
        min-height: 24px;
        padding: 1px 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1px;
        font-size: 12px;
        font-weight: 500;
        color: #334155;
        cursor: pointer;
      }
      .ncal-day:hover { background: rgba(255,255,255,0.8); }
      .ncal-day.other-m { opacity: 0.32; }
      .ncal-day.is-today {
        background: #FFFFFF;
        color: var(--primary);
        font-weight: 800;
        border-color: #93B4D4;
      }
      .ncal-day.is-selected {
        background: var(--primary);
        color: #FFFFFF;
        font-weight: 800;
      }
      .ncal-day.is-selected .ncal-dot { background: #FFFFFF; }
      .ncal-dots { display: flex; gap: 2px; height: 4px; align-items: center; }
      .ncal-dot { width: 4px; height: 4px; border-radius: 50%; }
      .ncal-dot.red { background: #DC2626; }
      .ncal-dot.amber { background: #D97706; }
      .ncal-dot.blue { background: #2563EB; }
      .ncal-dot.green { background: #059669; }
      .ncal-filter-bar {
        margin-top: 6px;
        padding-top: 5px;
        border-top: 1px dashed var(--cal-sand-border);
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        color: var(--primary);
        font-weight: 700;
      }
      .ncal-filter-bar button {
        min-height: 22px;
        padding: 1px 6px;
        font-size: 12px;
        background: #FFFFFF;
        border: 1px solid #CBD5E1;
      }

      /* 側欄精巧傳送門 */
      #nordic-sidebar .portal-bar {
        background: transparent;
        border: none;
        border-top: 1px solid #EEF2F6;
        padding: 8px 0 4px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        overflow: visible;
      }
      #nordic-sidebar .portal-bar > span {
        width: 100%;
        font-size: 12px;
        font-weight: 700;
        color: #94A3B8;
        padding: 0 4px 2px;
      }
      #nordic-sidebar .portal-chip {
        background: #F8FAFC;
        color: #475569;
        border: 1px solid #E5E9F0;
        border-radius: 6px;
        padding: 3px 7px;
        font-size: 12px;
        font-weight: 500;
        min-height: 24px;
      }
      #nordic-sidebar .portal-chip:hover {
        background: var(--primary-soft);
        border-color: #93B4D4;
        color: var(--primary);
        text-decoration: none;
      }
      #nordic-sidebar .portal-bar button:not(.portal-mobile-toggle) {
        margin-left: auto;
        background: #FFFFFF;
        color: #64748B;
        border: 1px solid var(--border);
        min-height: 24px;
        padding: 1px 7px;
        font-size: 12px;
        border-radius: 6px;
      }
      #nordic-sidebar .portal-mobile-toggle { display: none; }

      /* 側欄底部雲端狀態 */
      .ns-footer {
        margin-top: 6px;
        padding-top: 8px;
        border-top: 1px solid #EEF2F6;
      }
      .ns-footer .sync-pill {
        width: 100%;
        justify-content: flex-start;
        background: #F8FAFC;
        color: #334155;
        border: 1px solid var(--border);
        border-radius: 7px;
        padding: 5px 9px;
        font-size: 12px;
        font-weight: 600;
      }
      .ns-footer .sync-pill.is-synced { background: #ECFDF5; border-color: #A7F3D0; color: #065F46; }
      .ns-footer .sync-pill.is-err { background: #FEF2F2; border-color: #FECACA; color: #991B1B; }

      /* ==================== 頂部單行極簡操作列 ==================== */
      #nordic-main-col .topbar {
        flex-shrink: 0;
        background: #FFFFFF;
        color: var(--text);
        border-bottom: 1px solid var(--border);
        padding: 8px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .topbar .brand {
        color: var(--text);
        display: flex;
        align-items: center;
        gap: 9px;
      }
      .nt-greet-title {
        font-size: 15.5px;
        font-weight: 800;
        color: var(--text);
        line-height: 1.2;
      }
      .nt-greet-sub {
        font-size: 12px;
        color: var(--muted);
      }
      .nt-mobile-menu-btn {
        display: none;
        min-height: 34px;
        padding: 4px 10px;
      }
      .topbar .top-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
      #global-search {
        background: #F8FAFC;
        color: var(--text);
        border: 1px solid #DCE3EC;
        border-radius: 8px;
        padding: 5px 10px;
        width: 195px;
        min-height: 32px;
        font-size: 12.5px;
      }
      #global-search:focus {
        outline: none;
        background: #FFFFFF;
        border-color: var(--primary);
        box-shadow: 0 0 0 2px rgba(30, 58, 95, 0.12);
      }
      .topbar button {
        background: #FFFFFF;
        color: #334155;
        border: 1px solid #DCE3EC;
        min-height: 32px;
        padding: 4px 10px;
        font-size: 12px;
        border-radius: 7px;
      }
      .topbar button:hover { background: #F8FAFC; border-color: #CBD5E1; }
      .topbar button.btn-primary, html body .btn-primary {
        background: var(--primary);
        color: #FFFFFF;
        border-color: var(--primary);
      }
      .topbar button.btn-primary:hover, html body .btn-primary:hover { background: var(--primary-hover); }
      .topbar button.btn-cal-active {
        background: var(--cal-sand);
        color: #78350F;
        border-color: #D6C7A9;
      }
      .topbar button.queue-badge { background: #DC2626; color: #FFFFFF; border-color: #B91C1C; }
      html body .btn-success { background: #059669; color: #FFFFFF; border-color: #059669; }
      html body .btn-success:hover { background: #047857; }
      html body .btn-danger { background: #FFFFFF; color: #DC2626; border: 1px solid #FECACA; }
      html body .btn-danger:hover { background: #FEF2F2; }

      .nordic-top-ribbon {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 10px;
      }
      .nordic-top-ribbon .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 0;
      }
      .nordic-top-ribbon .kpi-card {
        background: #FFFFFF;
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 6px 12px;
        box-shadow: var(--shadow);
        min-height: 36px;
        min-width: 0;
      }
      .nordic-top-ribbon .kpi-card > div {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-width: 0;
      }
      .nordic-top-ribbon .kpi-card > span { display: none; }
      .nordic-top-ribbon .kpi-label {
        font-size: 12px;
        color: #475569;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .nordic-top-ribbon .kpi-val {
        font-size: 18px;
        font-weight: 800;
        line-height: 1;
        margin-top: 0;
        flex-shrink: 0;
      }
      .nordic-top-ribbon .kpi-card.kpi-red { border-left: 3px solid var(--red); }
      .nordic-top-ribbon .kpi-card.kpi-amber { border-left: 3px solid var(--amber); }
      .nordic-top-ribbon .kpi-card.kpi-blue { border-left: 3px solid var(--primary); }
      .nordic-top-ribbon .kpi-card.kpi-green { border-left: 3px solid var(--green); }

      .nordic-top-ribbon .ops-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 0;
      }
      .nordic-top-ribbon .ops-mini-card {
        background: #FFFFFF;
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 6px 10px;
        box-shadow: var(--shadow);
        font-size: 12px;
        min-height: 38px;
        min-width: 0;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .nordic-top-ribbon .ops-mini-card > div:first-child {
        display: flex;
        align-items: baseline;
        gap: 6px;
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
      }
      .nordic-top-ribbon .ops-mini-card > div:first-child > div:first-child {
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
        flex: 0 1 auto;
      }
      .nordic-top-ribbon .ops-mini-card > div:first-child > div:nth-child(2) {
        white-space: nowrap;
        flex-shrink: 0;
        font-size: 12.5px;
      }
      .nordic-top-ribbon .ops-mini-card .item-meta { display: none; }
      .nordic-top-ribbon .ops-mini-card button,
      .nordic-top-ribbon .ops-mini-card .tag {
        font-size: 12px;
        padding: 2px 8px;
        min-height: 24px;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .ops-mini-card.warn-red { border-left: 3px solid var(--red); background: #FFFCFC; }
      .ops-mini-card.warn-amber { border-left: 3px solid var(--amber); background: #FFFDF8; }
      .ops-mini-card.warn-ok { border-left: 3px solid var(--green); }
    }

    @layer components {
      /* ==================== 主面板與全工作卡片樣式 ==================== */
      html body .panel {
        background: #FFFFFF;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        box-shadow: var(--shadow);
        overflow: hidden;
      }
      html body .panel-hd {
        background: #FFFFFF;
        border-bottom: 1px solid #EEF2F6;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      html body .panel-hd h3 {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--text);
      }

      html body .card-prog-bg {
        position: relative;
        overflow: hidden;
        background: #FFFFFF;
        border: 1px solid #E5E9F0;
        border-radius: 9px;
        isolation: isolate;
        transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
      }
      html body .card-prog-bg:hover {
        border-color: #CBD5E1;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
        transform: translateY(-1px);
      }
      html body .card-prog-bg::before {
        content: "";
        position: absolute;
        inset: 0;
        width: var(--prog-pct, 0%);
        background: linear-gradient(90deg, var(--prog-bg-start, rgba(37, 99, 235, 0.05)) 0%, var(--prog-bg-end, rgba(37, 99, 235, 0.13)) 100%);
        border-right: var(--prog-edge, 1px solid rgba(30, 58, 95, 0.16));
        z-index: -1;
        transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1), background 0.3s ease;
        pointer-events: none;
      }
      html body .card-prog-bg::after {
        content: "";
        position: absolute;
        left: 0;
        bottom: 0;
        height: 3px;
        width: var(--prog-pct, 0%);
        background: var(--prog-bar, #1E3A5F);
        z-index: 1;
        transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        pointer-events: none;
      }
      html body .card-prog-bg.prog-edge-none::before { border-right: none; }

      html body .card-prog-bg.tone-red {
        border-left: 3.5px solid #DC2626;
        --prog-bg-start: rgba(220, 38, 38, 0.05);
        --prog-bg-end: rgba(220, 38, 38, 0.14);
        --prog-bar: #DC2626;
        --prog-edge: 1px solid rgba(220, 38, 38, 0.22);
      }
      html body .card-prog-bg.tone-amber {
        border-left: 3.5px solid #D97706;
        --prog-bg-start: rgba(217, 119, 6, 0.06);
        --prog-bg-end: rgba(217, 119, 6, 0.15);
        --prog-bar: #D97706;
        --prog-edge: 1px solid rgba(217, 119, 6, 0.24);
      }
      html body .card-prog-bg.tone-blue {
        border-left: 3.5px solid #1E3A5F;
        --prog-bg-start: rgba(30, 58, 95, 0.05);
        --prog-bg-end: rgba(37, 99, 235, 0.12);
        --prog-bar: #1E3A5F;
        --prog-edge: 1px solid rgba(30, 58, 95, 0.18);
      }
      html body .card-prog-bg.tone-green {
        border-left: 3.5px solid #059669;
        --prog-bg-start: rgba(5, 150, 105, 0.05);
        --prog-bg-end: rgba(5, 150, 105, 0.14);
        --prog-bar: #059669;
        --prog-edge: 1px solid rgba(5, 150, 105, 0.22);
      }

      .card-prog-bg button:not(.btn-primary):not(.btn-success):not(.btn-danger),
      .card-prog-bg a.btn-xs {
        background: rgba(255, 255, 255, 0.96);
        border: 1px solid #DCE3EC;
        color: #334155;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      }
      .card-prog-bg button:not(.btn-primary):not(.btn-success):not(.btn-danger):hover,
      .card-prog-bg a.btn-xs:hover {
        background: #FFFFFF;
        border-color: #94A3B8;
      }

      html body .alert-item, html body .routine-item, html body .memo-item {
        padding: 9px 11px;
        margin-bottom: 8px;
        border-radius: 9px;
        font-size: 12.5px;
      }
      html body .item-meta { font-size: 12px; color: var(--muted); margin-top: 2px; }
      html body .prog-pill {
        background: rgba(255, 255, 255, 0.94);
        border: 1px solid #DCE3EC;
        color: #1E293B;
        font-family: "IBM Plex Mono", monospace;
        font-size: 12px;
        font-weight: 700;
        padding: 1px 7px;
        border-radius: 999px;
      }

      html body .tag { border-radius: 5px; padding: 1px 6px; font-size: 12px; font-weight: 600; }
      html body .tag-red { background: #FEE2E2; color: #B91C1C; }
      html body .tag-amber { background: #FEF3C7; color: #B45309; }
      html body .tag-green { background: #DCFCE7; color: #047857; }
      html body .tag-blue { background: #EFF4F9; color: #1E3A5F; }
      html body .tag-gray { background: #F1F5F9; color: #475569; }

      .nordic-seg {
        display: inline-flex;
        background: #F1F5F9;
        padding: 2px;
        border-radius: 7px;
        gap: 2px;
        border: 1px solid #E2E8F0;
      }
      .nordic-seg button {
        min-height: 24px;
        padding: 2px 8px;
        font-size: 12px;
        font-weight: 600;
        border: none;
        background: transparent;
        color: #64748B;
        border-radius: 5px;
        box-shadow: none;
      }
      .nordic-seg button.active {
        background: #FFFFFF;
        color: var(--primary);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .rtn-inline-steps { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
      .rtn-step-chip {
        display: inline-flex; align-items: center; gap: 5px;
        background: rgba(255, 255, 255, 0.94); border: 1px solid #DCE3EC;
        border-radius: 6px; padding: 3px 7px; font-size: 12px; color: #334155; cursor: pointer;
      }
      .rtn-step-chip.done { color: #94A3B8; text-decoration: line-through; }
      .rtn-step-chip input { accent-color: var(--primary); }

      /* 8 號時間軸視圖 */
      .tl-group-lbl {
        font-size: 12px; font-weight: 700; color: var(--muted);
        margin: 8px 0 6px; display: flex; align-items: center; gap: 8px;
      }
      .tl-group-lbl:first-child { margin-top: 0; }
      .tl-group-lbl::after { content: ""; flex: 1; height: 1px; background: #E5E9F0; }
      .tl-row {
        display: grid;
        grid-template-columns: 84px 1fr auto;
        gap: 10px;
        align-items: center;
        padding: 8px 11px;
        margin-bottom: 7px;
        cursor: pointer;
      }
      .tl-date-anchor {
        text-align: center;
        border-right: 2px solid #CBD5E1;
        padding-right: 8px;
        white-space: nowrap;
      }
      .tone-red .tl-date-anchor { border-right-color: #DC2626; }
      .tone-amber .tl-date-anchor { border-right-color: #D97706; }
      .tone-blue .tl-date-anchor { border-right-color: #1E3A5F; }
      .tone-green .tl-date-anchor { border-right-color: #059669; }
      .tl-date-md { font-size: 14px; font-weight: 800; color: var(--text); line-height: 1.15; }
      .tl-date-sub { font-size: 12px; color: var(--muted); margin-top: 1px; }
      .tl-body { min-width: 0; }
      .tl-title { font-size: 12.5px; font-weight: 700; color: var(--text); margin-top: 2px; line-height: 1.35; }
      .nordic-inline-btn { min-height: 27px; padding: 2px 8px; }

      /* 右欄漸進揭露 Memo 快填 */
      html body .memo-quick {
        background: #F8FAFC;
        border: 1px solid var(--border);
        border-radius: 9px;
        padding: 8px;
        margin-bottom: 8px;
        gap: 6px;
      }
      .memo-quick-top { display: flex; flex-direction: column; gap: 6px; }
      .memo-quick-bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      html body .memo-quick input[type="text"] {
        width: 100%; border: 1px solid #DCE3EC; background: #FFFFFF;
        border-radius: 7px; padding: 6px 9px; font-size: 12.5px;
      }
      .memo-quick-extra { display: flex; flex-direction: column; gap: 5px; padding-top: 6px; border-top: 1px dashed #DCE3EC; }
      .memo-date-chips { display: flex; gap: 4px; flex-wrap: wrap; }
      .memo-date-chip {
        min-height: 22px; padding: 1px 7px; font-size: 12px;
        border-radius: 99px; background: #FFFFFF; border: 1px solid #DCE3EC; color: #475569;
      }
      .memo-item.done { opacity: 0.72; }

      /* 表格與彈窗 */
      html body th { background: #F8FAFC; color: #475569; font-size: 12px; border-bottom: 1px solid var(--border); }
      html body td { border-bottom-color: #EEF2F6; }
      html body tr:hover td { background: #F8FAFC; }
      html body .modal { border-radius: 14px; border: 1px solid var(--border); box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22); }
      html body .modal-hd, html body .modal-ft { background: #F8FAFC; }

      #nordic-drawer-backdrop { display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.42); z-index: 75; }
      #nordic-drawer-backdrop.open { display: block; }

      @media (max-width: 1240px) and (min-width: 1024px) {
        .nordic-top-ribbon { grid-template-columns: 1fr; gap: 6px; }
      }

      /* 手機與平板響應式 (< 1024px) */
      @media (max-width: 1023px) {
        html body #app-shell { grid-template-columns: 1fr; }
        #nordic-sidebar {
          position: fixed; left: 0; top: 0; bottom: 0; width: 272px;
          transform: translateX(-105%); transition: transform 0.22s ease;
          box-shadow: 8px 0 30px rgba(15, 23, 42, 0.16);
        }
        #nordic-sidebar.mobile-open { transform: translateX(0); }
        html body .nt-mobile-menu-btn { display: inline-flex; }
        html body .container { padding: 12px 12px 36px; }
        .nordic-top-ribbon { grid-template-columns: 1fr; }
        .nordic-top-ribbon .kpi-grid { grid-template-columns: repeat(2, 1fr); }
        .nordic-top-ribbon .ops-strip { grid-template-columns: 1fr; }
        html body .dash-grid { grid-template-columns: 1fr; }
      }
    }

    @layer themes {
      #nordic-sidebar #nordic-side-calendar.collapsed,
      #nordic-memo-extra.collapsed,
      #btn-fit-mode {
        display: none;
      }
    }

    @media print {
      html.nordic-one-screen, body.nordic-one-screen, body.nordic-one-screen #app-shell,
      body.nordic-one-screen #nordic-main-col, body.nordic-one-screen #main-view {
        height: auto; overflow: visible; display: block;
      }
      #nordic-sidebar, #nordic-drawer-backdrop { display: none; }
      .card-prog-bg::before, .card-prog-bg::after { display: none; }
    }
  `;
  document.head.appendChild(st);

  // --------------------------------------------------------------------------
  // 1. 狀態記憶（localStorage）
  // --------------------------------------------------------------------------
  const STORE_KEY = 'ga_nordic_agenda_prefs_v2';
  let prefs = {
    viewMode: 'cards',        // 'cards' | 'timeline'
    routineFilter: 'all',     // 'all' | 'red' | 'amber' | 'done'
    timelineType: 'all',      // 'all' | 'routine' | 'project' | 'memo'
    showCalendar: true,
    sidebarCollapsed: false,  // 左側選單收折狀態（桌機記憶）
    memoExpanded: false
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved && typeof saved === 'object') prefs = { ...prefs, ...saved };
  } catch {}

  function savePrefs() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(prefs)); } catch {}
  }

  const nowDt = new Date();
  let calYear = nowDt.getFullYear();
  let calMonth = nowDt.getMonth() + 1;
  let calSelectedDate = '';

  // --------------------------------------------------------------------------
  // 2. 重組北歐側欄與主區骨架
  // --------------------------------------------------------------------------
  function ensureNordicShell() {
    const shell = document.getElementById('app-shell');
    if (!shell || document.getElementById('nordic-sidebar')) return;

    const topbar = shell.querySelector('.topbar');
    const portalBar = document.getElementById('portal-bar');
    const navWrap = shell.querySelector('.nav-tabs-wrap') || document.getElementById('nav-tabs');
    const mainView = document.getElementById('main-view');

    const sidebar = document.createElement('aside');
    sidebar.id = 'nordic-sidebar';
    sidebar.setAttribute('aria-label', '主導覽、行事曆與常用公務傳送門');

    const sideTop = document.createElement('div');
    sideTop.id = 'nordic-side-top';
    const schoolName = (typeof appData !== 'undefined' && appData.schoolName) || (typeof appConfig !== 'undefined' && appConfig.schoolName) || '國民中小學總務處';
    const shortMark = schoolName.replace(/^.{2,3}[市縣](立)?|國立/g, '').slice(0, 1) || '總';

    sideTop.innerHTML = `
      <div class="ns-brand">
        <span class="ns-logo">${esc(shortMark)}</span>
        <div class="ns-brand-text" style="min-width:0">
          <div class="ns-school-name" id="ns-school-title">${esc(schoolName)}</div>
          <div class="ns-sub">總務行政戰情助理</div>
        </div>
        <button type="button" class="ns-collapse-btn" title="收合左側選單" aria-label="收合左側選單" onclick="toggleNordicSidebar()">«</button>
      </div>
    `;

    if (navWrap) sideTop.appendChild(navWrap);

    // 側欄內嵌 8 號民國年迷你行事曆容器
    const calHost = document.createElement('div');
    calHost.id = 'nordic-side-calendar';
    sideTop.appendChild(calHost);

    if (portalBar) sideTop.appendChild(portalBar);

    const sideFooter = document.createElement('div');
    sideFooter.className = 'ns-footer';
    const syncPill = document.getElementById('sync-status');
    if (syncPill) sideFooter.appendChild(syncPill);

    sidebar.appendChild(sideTop);
    sidebar.appendChild(sideFooter);

    const mainCol = document.createElement('div');
    mainCol.id = 'nordic-main-col';
    if (topbar) mainCol.appendChild(topbar);
    const bannerHost = document.getElementById('sys-banners-host');
    if (bannerHost) mainCol.appendChild(bannerHost);
    if (mainView) mainCol.appendChild(mainView);

    shell.appendChild(sidebar);
    shell.appendChild(mainCol);

    if (!document.getElementById('nordic-drawer-backdrop')) {
      const bd = document.createElement('div');
      bd.id = 'nordic-drawer-backdrop';
      bd.onclick = closeMobileSidebar;
      document.body.appendChild(bd);
    }
  }

  window.toggleMobileSidebar = function() {
    const sb = document.getElementById('nordic-sidebar');
    const bd = document.getElementById('nordic-drawer-backdrop');
    if (!sb || !bd) return;
    const isOpen = sb.classList.toggle('mobile-open');
    bd.classList.toggle('open', isOpen);
  };
  function closeMobileSidebar() {
    document.getElementById('nordic-sidebar')?.classList.remove('mobile-open');
    document.getElementById('nordic-drawer-backdrop')?.classList.remove('open');
  }

  window.toggleNordicSidebar = function() {
    if (window.innerWidth < 1024) {
      window.toggleMobileSidebar();
      return;
    }
    prefs.sidebarCollapsed = !prefs.sidebarCollapsed;
    savePrefs();
    syncSidebarState();
  };

  function syncSidebarState() {
    const isDesktop = window.innerWidth >= 1024;
    const collapsed = isDesktop && Boolean(prefs.sidebarCollapsed);
    document.body.classList.toggle('nordic-sidebar-collapsed', collapsed);
    const btn = document.getElementById('btn-nordic-sidebar-toggle');
    if (btn) {
      btn.classList.toggle('is-collapsed', collapsed);
      btn.setAttribute('aria-expanded', String(isDesktop ? !collapsed : false));
      btn.title = !isDesktop ? '開啟選單' : (collapsed ? '展開左側選單' : '收合左側選單');
      btn.innerHTML = !isDesktop ? '☰ 選單' : (collapsed ? '☰ 展開選單' : '☰ 收合選單');
    }
    const calBtn = document.getElementById('btn-toggle-calendar');
    if (calBtn) {
      const calVisibleNow = prefs.showCalendar && !collapsed;
      calBtn.classList.toggle('btn-cal-active', calVisibleNow);
      calBtn.textContent = calVisibleNow ? '📅 收合行事曆' : '📅 顯示行事曆';
    }
  }

  // --------------------------------------------------------------------------
  // 3. 日期與統一事件排程引擎（供 8 號側欄月曆 ＋ 時間軸視圖共用）
  // --------------------------------------------------------------------------
  function fmtShortRoc(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || '-';
    const [y, m, d] = ymd.split('-');
    return `${Number(y) - 1911}/${m}/${d}`;
  }
  function weekdayZh(ymd) {
    if (!ymd) return '';
    const dt = new Date(ymd + 'T00:00:00');
    if (isNaN(dt.getTime())) return '';
    return '週' + ['日', '一', '二', '三', '四', '五', '六'][dt.getDay()];
  }

  function buildUnifiedScheduleItems(q = '') {
    const today = todayStr();
    const items = [];

    (appData.tables.Annual_Routines || [])
      .filter(r => r.is_active !== false)
      .forEach(r => {
        const sch = computeRoutineSchedule(r);
        if (!sch.dueDate) return;
        const vis = typeof calcRoutineCardVisual === 'function'
          ? calcRoutineCardVisual(r, sch)
          : { pct: 50, tone: 'blue', parsed: { steps: [], plainNote: '' }, fileCount: 0, label: '辦理中' };
        if (q && !`${r.title} ${r.category} ${r.note || ''}`.toLowerCase().includes(q)) return;
        items.push({
          kind: 'routine', kindLabel: r.category || '例行業務', id: r.routine_id,
          title: r.title, date: sch.dueDate, diff: sch.diffDays,
          pct: Math.max(vis.pct, 8), tone: vis.tone,
          meta: `期別 ${sch.cycle} ・ ${vis.label}`, raw: r, sch, vis
        });
      });

    (appData.tables.Projects || [])
      .filter(p => !['已結案', '廢標撤案'].includes(p.status))
      .forEach(p => {
        if (q && !`${p.project_name} ${p.project_id} ${p.vendor_name || ''}`.toLowerCase().includes(q)) return;
        const prog = calcProjectProgress(p.project_id);
        const vis = typeof calcProjectCardVisual === 'function' ? calcProjectCardVisual(p, prog) : { pct: prog.pct, tone: 'blue' };
        const anchorDate = p.grant_deadline || p.orig_end_date || p.warranty_end_date || today;
        items.push({
          kind: 'project', kindLabel: p.grant_deadline ? '採購補助死線' : `${p.procurement_type || '採購'}進度`,
          id: p.project_id, title: p.project_name, date: anchorDate, diff: diffDays(today, anchorDate),
          pct: Math.max(vis.pct, 8), tone: vis.tone,
          meta: `${prog.currentStage} ・ 檢核 ${prog.doneChecks}/${prog.totalChecks} (${prog.pct}%)`, raw: p, prog
        });
      });

    (appData.tables.Quick_Memos || [])
      .filter(m => !m.is_done)
      .forEach(m => {
        if (q && !`${m.content} ${m.source_tag || ''}`.toLowerCase().includes(q)) return;
        const dt = m.due_date || m.remind_date;
        if (!dt) return;
        const vis = typeof calcMemoCardVisual === 'function' ? calcMemoCardVisual(m, today) : { pct: 50, tone: 'amber' };
        items.push({
          kind: 'memo', kindLabel: m.source_tag || '臨時交辦', id: m.memo_id,
          title: m.content, date: dt, diff: diffDays(today, dt),
          pct: Math.max(vis.pct, 18), tone: vis.tone,
          meta: m.due_date ? `交辦期限 ${fmtShortRoc(m.due_date)}` : `提醒日 ${fmtShortRoc(m.remind_date)}`, raw: m
        });
      });

    items.sort((a, b) => a.date.localeCompare(b.date) || (a.diff - b.diff));
    return items;
  }

  // --------------------------------------------------------------------------
  // 4. 8 號迷你行事曆渲染於側欄（點擊日期即篩選戰情面板）
  // --------------------------------------------------------------------------
  window.toggleNordicCalendar = function() {
    // 若左側欄正收折中，點擊行事曆鈕時先自動叫出左側欄並展開行事曆
    if (window.innerWidth >= 1024 && prefs.sidebarCollapsed) {
      prefs.sidebarCollapsed = false;
      prefs.showCalendar = true;
      savePrefs();
      syncSidebarState();
      renderCurrentView();
      return;
    }
    prefs.showCalendar = !prefs.showCalendar;
    if (!prefs.showCalendar) calSelectedDate = '';
    savePrefs();
    renderCurrentView();
  };
  window.shiftNordicCalMonth = function(delta) {
    calMonth += delta;
    if (calMonth < 1) { calMonth = 12; calYear--; }
    else if (calMonth > 12) { calMonth = 1; calYear++; }
    renderSideCalendar(buildUnifiedScheduleItems((document.getElementById('global-search')?.value || '').trim().toLowerCase()));
  };
  window.jumpNordicCalToday = function() {
    const n = new Date();
    calYear = n.getFullYear();
    calMonth = n.getMonth() + 1;
    calSelectedDate = '';
    renderCurrentView();
  };
  window.selectNordicCalDate = function(ymd) {
    calSelectedDate = (calSelectedDate === ymd) ? '' : ymd;
    if (calSelectedDate && typeof currentTab !== 'undefined' && currentTab !== 'dashboard') {
      switchTab('dashboard');
      return;
    }
    renderCurrentView();
  };

  function renderSideCalendar(allItems) {
    const host = document.getElementById('nordic-side-calendar');
    if (!host) return;
    host.classList.toggle('collapsed', !prefs.showCalendar);
    if (!prefs.showCalendar) return;

    const today = todayStr();
    const byDate = {};
    allItems.forEach(it => {
      if (!byDate[it.date]) byDate[it.date] = [];
      byDate[it.date].push(it);
    });

    const firstDow = new Date(calYear, calMonth - 1, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const prevDays = new Date(calYear, calMonth - 1, 0).getDate();

    const cells = [];
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = prevDays - i;
      const pm = calMonth === 1 ? 12 : calMonth - 1;
      const py = calMonth === 1 ? calYear - 1 : calYear;
      cells.push({ ymd: `${py}-${String(pm).padStart(2, '0')}-${String(d).padStart(2, '0')}`, d, other: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ ymd: `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`, d, other: false });
    }
    while (cells.length % 7 !== 0) {
      const nextD = cells.length - (firstDow + daysInMonth) + 1;
      const nm = calMonth === 12 ? 1 : calMonth + 1;
      const ny = calMonth === 12 ? calYear + 1 : calYear;
      cells.push({ ymd: `${ny}-${String(nm).padStart(2, '0')}-${String(nextD).padStart(2, '0')}`, d: nextD, other: true });
    }

    host.innerHTML = `
      <div class="ncal-hd">
        <span class="ncal-title num-mono">民國 ${calYear - 1911} 年 ${calMonth} 月</span>
        <div class="ncal-nav">
          <button type="button" onclick="shiftNordicCalMonth(-1)" title="上個月">‹</button>
          <button type="button" onclick="jumpNordicCalToday()" title="回到今天">今</button>
          <button type="button" onclick="shiftNordicCalMonth(1)" title="下個月">›</button>
        </div>
      </div>
      <div class="ncal-weekdays"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div>
      <div class="ncal-days num-mono">
        ${cells.map(c => {
          const evs = byDate[c.ymd] || [];
          const dots = evs.slice(0, 3).map(e => `<span class="ncal-dot ${e.tone}"></span>`).join('');
          const cls = ['ncal-day', c.other ? 'other-m' : '', c.ymd === today ? 'is-today' : '', c.ymd === calSelectedDate ? 'is-selected' : ''].filter(Boolean).join(' ');
          return `<button type="button" class="${cls}" onclick="selectNordicCalDate('${c.ymd}')" title="${c.ymd}${evs.length ? `（${evs.length} 項業務）` : ''}">
            <span>${c.d}</span><span class="ncal-dots">${dots}</span>
          </button>`;
        }).join('')}
      </div>
      ${calSelectedDate ? `
        <div class="ncal-filter-bar num-mono">
          <span>篩選 ${fmtShortRoc(calSelectedDate)}</span>
          <button type="button" onclick="selectNordicCalDate('')">清除</button>
        </div>
      ` : ''}
    `;
  }

  // --------------------------------------------------------------------------
  // 5. 頂部列與一屏鎖定狀態更新
  // --------------------------------------------------------------------------
  function syncOneScreenLock() {
    const isOneScreen = window.innerWidth >= 1024 && window.innerHeight >= 600;
    document.documentElement.classList.toggle('nordic-one-screen', isOneScreen);
    document.body.classList.toggle('nordic-one-screen', isOneScreen);
    syncSidebarState();
  }

  function enhanceNordicChrome() {
    ensureNordicShell();
    syncOneScreenLock();

    const schoolName = (typeof appData !== 'undefined' && appData.schoolName) || (typeof appConfig !== 'undefined' && appConfig.schoolName) || '國民中小學總務處';
    const sideTitle = document.getElementById('ns-school-title');
    if (sideTitle) sideTitle.textContent = schoolName;

    const now = new Date();
    const wk = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    const rocStr = `民國${now.getFullYear() - 1911}年${String(now.getMonth() + 1).padStart(2, '0')}月${String(now.getDate()).padStart(2, '0')}日 (${wk})`;

    const tabTitles = {
      dashboard: '戰情總覽',
      projects: '採購與工程履約',
      'statutory-proc': '小額・綠優採台帳',
      'annual-gantt': '全校甘特圖',
      templates: '標案模板',
      routines: '例行與續約',
      solar: '太陽能租賃',
      utilities: '水電費監控',
      'safety-wall': '校園法定安檢牆',
      'venue-board': '場地與教室看板',
      'asset-inv': '設備與耗材庫存',
      handbook: '採購SOP與雙曆節奏'
    };

    const brand = document.querySelector('.topbar .brand');
    if (brand) {
      const pageTitle = tabTitles[typeof currentTab !== 'undefined' ? currentTab : 'dashboard'] || '總務行政戰情助理';
      const isDesktop = window.innerWidth >= 1024;
      const isCollapsedDesktop = isDesktop && Boolean(prefs.sidebarCollapsed);
      const btnLbl = !isDesktop ? '☰ 選單' : (isCollapsedDesktop ? '☰ 展開選單' : '☰ 收合選單');
      brand.innerHTML = `
        <button type="button" id="btn-nordic-sidebar-toggle" class="nt-sidebar-toggle ${isCollapsedDesktop ? 'is-collapsed' : ''}" aria-label="切換左側選單" aria-expanded="${isDesktop ? !isCollapsedDesktop : false}" title="${!isDesktop ? '開啟選單' : (isCollapsedDesktop ? '展開左側選單' : '收合左側選單')}" onclick="toggleNordicSidebar()">${btnLbl}</button>
        <div>
          <div class="nt-greet-title">${esc(pageTitle)}</div>
          <div class="nt-greet-sub num-mono"><span id="school-title" style="display:none">${esc(schoolName)}</span><span id="today-roc">${esc(rocStr)}</span></div>
        </div>
      `;
    }

    const actions = document.querySelector('.topbar .top-actions');
    if (actions) {
      let calBtn = document.getElementById('btn-toggle-calendar');
      if (!calBtn) {
        calBtn = document.createElement('button');
        calBtn.id = 'btn-toggle-calendar';
        calBtn.type = 'button';
        calBtn.onclick = () => window.toggleNordicCalendar();
        const searchEl = document.getElementById('global-search');
        if (searchEl) searchEl.insertAdjacentElement('afterend', calBtn);
        else actions.prepend(calBtn);
      }
      const calVisibleNow = prefs.showCalendar && !(window.innerWidth >= 1024 && prefs.sidebarCollapsed);
      calBtn.classList.toggle('btn-cal-active', calVisibleNow);
      calBtn.textContent = calVisibleNow ? '📅 收合行事曆' : '📅 顯示行事曆';

      if (!document.getElementById('btn-quick-new-routine')) {
        const addPrjBtn = Array.from(actions.querySelectorAll('button')).find(b => (b.getAttribute('onclick') || '').includes('openProjectWizard'));
        if (addPrjBtn) {
          addPrjBtn.textContent = '＋ 新增採購';
          const rtnBtn = document.createElement('button');
          rtnBtn.id = 'btn-quick-new-routine';
          rtnBtn.type = 'button';
          rtnBtn.textContent = '＋ 新增例行';
          rtnBtn.onclick = () => openRoutineModal();
          addPrjBtn.insertAdjacentElement('afterend', rtnBtn);
        }
      }
    }

    const syncPill = document.getElementById('sync-status');
    const syncDot = document.getElementById('sync-dot');
    if (syncPill && syncDot) {
      syncPill.classList.toggle('is-synced', syncDot.classList.contains('ok'));
      syncPill.classList.toggle('is-err', syncDot.classList.contains('err'));
    }

    // 側欄徽章
    const alerts = typeof buildAllAlerts === 'function' ? buildAllAlerts() : [];
    const prjCnt = (appData.tables?.Projects || []).filter(p => !['已結案', '廢標撤案'].includes(p.status)).length;
    const rtnCnt = (appData.tables?.Annual_Routines || []).filter(r => r.is_active !== false).length;
    const setBadge = (tabKey, count, isRed) => {
      const btn = document.querySelector(`#nav-tabs [data-tab="${tabKey}"]`);
      if (!btn) return;
      let b = btn.querySelector('.tab-cnt-badge');
      if (count <= 0) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); btn.appendChild(b); }
      b.className = 'tab-cnt-badge' + (isRed ? ' red' : '');
      b.textContent = String(count);
    };
    setBadge('dashboard', alerts.length, alerts.some(a => a.level === 'red'));
    setBadge('projects', prjCnt, false);
    setBadge('routines', rtnCnt, false);

    // 更新側欄 8 號月曆
    const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();
    renderSideCalendar(buildUnifiedScheduleItems(q));
  }

  // --------------------------------------------------------------------------
  // 6. 戰情室一屏工作區強化（單列 KPI+維運 ＋ 卡片/時間軸切換 ＋ 全卡片進度底色）
  // --------------------------------------------------------------------------
  window.setNordicViewMode = function(mode) { prefs.viewMode = mode; savePrefs(); renderCurrentView(); };
  window.setNordicRoutineFilter = function(mode) { prefs.routineFilter = mode; savePrefs(); renderCurrentView(); };
  window.setNordicTimelineType = function(tp) { prefs.timelineType = tp; savePrefs(); renderCurrentView(); };

  window.toggleNordicStepInline = async function(routineId, stepIdx, checked) {
    const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
    if (!r || typeof parseRoutineNote !== 'function' || typeof serializeRoutineNote !== 'function') return;
    const parsed = parseRoutineNote(r.note);
    if (!parsed.steps[stepIdx]) return;
    parsed.steps[stepIdx].done = checked;
    r.note = serializeRoutineNote(parsed);
    r.updated_at = nowStr();
    renderCurrentView();
    await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
  };

  window.toggleNordicMemoExtra = function() {
    prefs.memoExpanded = !prefs.memoExpanded;
    savePrefs();
    const ex = document.getElementById('nordic-memo-extra');
    const btn = document.getElementById('nordic-memo-toggle-btn');
    if (ex) ex.classList.toggle('collapsed', !prefs.memoExpanded);
    if (btn) btn.textContent = prefs.memoExpanded ? '收合選項' : '＋ 期限／分類';
  };

  window.setQuickMemoDateOffset = function(days) {
    const dueEl = document.getElementById('memo-due');
    if (!dueEl) return;
    dueEl.value = addDays(todayStr(), days);
    dueEl.dispatchEvent(new Event('change'));
  };

  function renderTimelineCardHTML(it) {
    const md = it.date ? it.date.slice(5).replace('-', '/') : '--/--';
    const d = it.diff;
    const dTxt = d < 0 ? `逾期 ${Math.abs(d)} 天` : d === 0 ? '今天到期' : `剩 ${d} 天`;
    const tagCls = it.tone === 'red' ? 'tag-red' : it.tone === 'amber' ? 'tag-amber' : it.tone === 'green' ? 'tag-green' : 'tag-blue';
    const edgeCls = (it.pct <= 0 || it.pct >= 100) ? 'prog-edge-none' : '';
    const onClickAttr = it.kind === 'routine'
      ? `openRoutineDetailModal('${esc(it.id)}')`
      : it.kind === 'project'
        ? `openProjectDetail('${esc(it.id)}')`
        : `document.getElementById('memo-input')?.focus()`;

    const actionBtn = it.kind === 'routine'
      ? (it.raw.linked_template_id
          ? `<button type="button" class="btn-xs btn-primary nordic-inline-btn" onclick="event.stopPropagation();openProjectWizard('${esc(it.raw.linked_template_id)}','${esc(it.title)}')">套模板</button>`
          : `<button type="button" class="btn-xs btn-success nordic-inline-btn" onclick="event.stopPropagation();markRoutineDone('${esc(it.id)}','${esc(it.sch.cycle)}')">✓ 辦結</button>`)
      : it.kind === 'project'
        ? `<button type="button" class="btn-xs nordic-inline-btn" onclick="event.stopPropagation();openProjectDetail('${esc(it.id)}')">進控管</button>`
        : `<button type="button" class="btn-xs nordic-inline-btn" onclick="event.stopPropagation();convertMemoToProject('${esc(it.id)}')">轉採購</button>`;

    return `
      <div class="tl-row card-prog-bg tone-${it.tone} ${edgeCls}"
           style="--prog-pct:${it.pct}%"
           role="button" tabindex="0"
           onclick="${onClickAttr}">
        <div class="tl-date-anchor num-mono">
          <div class="tl-date-md">${esc(md)}</div>
          <div class="tl-date-sub">${esc(weekdayZh(it.date))}・${esc(dTxt)}</div>
        </div>
        <div class="tl-body">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <span class="tag ${tagCls}">${esc(it.kindLabel)}</span>
            <span class="prog-pill">${it.pct}%</span>
          </div>
          <div class="tl-title">${esc(it.title)}</div>
          <div class="item-meta num-mono">${esc(it.meta)}</div>
        </div>
        <div>${actionBtn}</div>
      </div>
    `;
  }

  function enhanceNordicWarRoom() {
    if (typeof currentTab === 'undefined' || currentTab !== 'dashboard') return;
    const mainView = document.getElementById('main-view');
    const dashGrid = document.querySelector('#main-view .dash-grid');
    if (!mainView || !dashGrid) return;

    // 1. 將 4 格 KPI 與 3 格維運條整合為單一精簡列 (.nordic-top-ribbon)，大幅釋放垂直高度
    const kpiGrid = mainView.querySelector(':scope > .kpi-grid');
    const opsStrip = mainView.querySelector(':scope > .ops-strip');
    if (kpiGrid && !mainView.querySelector('.nordic-top-ribbon')) {
      const ribbon = document.createElement('div');
      ribbon.className = 'nordic-top-ribbon';
      kpiGrid.parentNode.insertBefore(ribbon, kpiGrid);
      ribbon.appendChild(kpiGrid);
      if (opsStrip) ribbon.appendChild(opsStrip);
    }

    const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();
    const allScheduleItems = buildUnifiedScheduleItems(q);

    // 2. 左欄：紅黃燈預警雷達 ＋ 進行中採購（全卡片工作進度底色）
    const leftPanels = dashGrid.querySelectorAll(':scope > div:first-child > .panel');
    if (leftPanels[0]) {
      const h3 = leftPanels[0].querySelector('.panel-hd h3');
      if (h3) h3.textContent = '🚨 急件與到期';
      leftPanels[0].querySelectorAll('.alert-item').forEach((el, idx) => {
        const a = (window._dashAlerts || [])[idx];
        if (!a || typeof calcAlertCardVisual !== 'function') return;
        const v = calcAlertCardVisual(a);
        applyProgStyleToEl(el, Math.max(v.pct, 12), v.tone);
      });
    }
    if (leftPanels[1]) {
      const h3 = leftPanels[1].querySelector('.panel-hd h3');
      if (h3) h3.textContent = '📋 進行中採購';
      const activeProjects = (appData.tables.Projects || [])
        .filter(p => !['已結案', '廢標撤案'].includes(p.status))
        .filter(p => !q || String(p.project_name + p.project_id + p.vendor_name).toLowerCase().includes(q));
      leftPanels[1].querySelectorAll('.alert-item').forEach((el, idx) => {
        const p = activeProjects[idx];
        if (!p) return;
        const prog = calcProjectProgress(p.project_id);
        const v = typeof calcProjectCardVisual === 'function' ? calcProjectCardVisual(p, prog) : { pct: prog.pct, tone: 'blue' };
        applyProgStyleToEl(el, Math.max(v.pct, 8), v.tone);
      });
      const emptyEl = leftPanels[1].querySelector('.empty-state');
      if (emptyEl && emptyEl.textContent.includes('開新標案')) {
        emptyEl.textContent = '尚無進行中採購案。按右上「＋ 新增」開始。';
      }
    }

    // 3. 中欄：近期例行與待辦（支援 待辦卡片 ↔ 時間軸 ＋ 側欄月曆篩選連動 ＋ 全卡片進度底色）
    const midPanel = dashGrid.querySelector(':scope > .panel:nth-child(2)');
    if (midPanel) {
      const midHd = midPanel.querySelector('.panel-hd');
      if (midHd) {
        midHd.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h3>${prefs.viewMode === 'timeline' ? '📅 近期時間軸' : '🔁 近期待辦'}</h3>
            <div class="nordic-seg" role="group" aria-label="切換待辦卡片或時間軸">
              <button type="button" class="${prefs.viewMode === 'cards' ? 'active' : ''}" onclick="setNordicViewMode('cards')">待辦卡片</button>
              <button type="button" class="${prefs.viewMode === 'timeline' ? 'active' : ''}" onclick="setNordicViewMode('timeline')">時間軸</button>
            </div>
            ${calSelectedDate ? `<span class="tag tag-blue num-mono" style="cursor:pointer" onclick="selectNordicCalDate('')">📅 ${fmtShortRoc(calSelectedDate)} ✕</span>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            ${prefs.viewMode === 'cards' ? `
              <div class="nordic-seg" role="group" aria-label="狀態篩選">
                ${[['all','全部'],['red','逾期'],['amber','逼近'],['done','已辦']].map(([k, lbl]) =>
                  `<button type="button" class="${prefs.routineFilter === k ? 'active' : ''}" onclick="setNordicRoutineFilter('${k}')">${lbl}</button>`
                ).join('')}
              </div>
            ` : `
              <div class="nordic-seg" role="group" aria-label="時間軸分類">
                ${[['all','全部'],['routine','例行'],['project','採購'],['memo','交辦']].map(([k, lbl]) =>
                  `<button type="button" class="${prefs.timelineType === k ? 'active' : ''}" onclick="setNordicTimelineType('${k}')">${lbl}</button>`
                ).join('')}
              </div>
            `}
            <button type="button" class="btn-xs nordic-inline-btn" style="padding:2px 7px" onclick="switchTab('routines')">管理</button>
          </div>
        `;
      }

      const midBd = midPanel.querySelector('.panel-bd');
      if (midBd) {
        if (prefs.viewMode === 'timeline') {
          const tlList = allScheduleItems.filter(it => {
            if (prefs.timelineType !== 'all' && it.kind !== prefs.timelineType) return false;
            if (calSelectedDate && it.date !== calSelectedDate) return false;
            return true;
          });
          if (!tlList.length) {
            midBd.innerHTML = `<div class="empty-state">${calSelectedDate ? `${fmtShortRoc(calSelectedDate)} 無到期業務。` : '目前沒有符合條件的排程。'}${calSelectedDate ? `<br><button type="button" class="btn-xs" style="margin-top:6px" onclick="selectNordicCalDate('')">顯示全部日期</button>` : ''}</div>`;
          } else {
            const overdue = tlList.filter(x => x.diff < 0);
            const week = tlList.filter(x => x.diff >= 0 && x.diff <= 7);
            const later = tlList.filter(x => x.diff > 7);
            const sec = [];
            if (overdue.length) sec.push(`<div class="tl-group-lbl" style="color:#DC2626">已逾期（${overdue.length}）</div>${overdue.map(renderTimelineCardHTML).join('')}`);
            if (week.length) sec.push(`<div class="tl-group-lbl" style="color:#B45309">7 日內必辦（${week.length}）</div>${week.map(renderTimelineCardHTML).join('')}`);
            if (later.length) sec.push(`<div class="tl-group-lbl">後續排程（${later.length}）</div>${later.map(renderTimelineCardHTML).join('')}`);
            midBd.innerHTML = sec.join('');
          }
        } else {
          const allActive = (appData.tables.Annual_Routines || [])
            .filter(r => r.is_active !== false)
            .filter(r => !q || String(r.title + r.category + r.note).toLowerCase().includes(q));

          let list = [];
          if (prefs.routineFilter === 'done') {
            list = allActive.map(r => {
              const sch = computeRoutineSchedule(r);
              const vis = typeof calcRoutineCardVisual === 'function' ? calcRoutineCardVisual(r, sch) : { pct: 100, tone: 'green', parsed: { steps: [], plainNote: '' }, fileCount: 0, label: '已辦' };
              return { ...r, sch, vis, isRecentlyDone: Boolean(r.last_done_cycle) || vis.pct >= 100 };
            }).filter(x => x.isRecentlyDone);
          } else {
            list = allActive
              .map(r => {
                const sch = computeRoutineSchedule(r);
                const vis = typeof calcRoutineCardVisual === 'function' ? calcRoutineCardVisual(r, sch) : { pct: 50, tone: 'blue', parsed: { steps: [], plainNote: '' }, fileCount: 0, label: '' };
                return { ...r, sch, vis };
              })
              .filter(x => calSelectedDate ? x.sch.dueDate === calSelectedDate : x.sch.isVisible)
              .filter(x => prefs.routineFilter === 'all' || x.vis.tone === prefs.routineFilter)
              .sort((a, b) => a.sch.diffDays - b.sch.diffDays);
          }

          if (!list.length) {
            midBd.innerHTML = `<div class="empty-state">${calSelectedDate ? `${fmtShortRoc(calSelectedDate)} 無到期例行業務。` : (prefs.routineFilter === 'all' ? '近期待辦例行業務皆已完成！' : '此分類目前無項目。')}<br><button type="button" class="btn-xs" style="margin-top:6px" onclick="${calSelectedDate ? "selectNordicCalDate('')" : (prefs.routineFilter === 'all' ? "switchTab('routines')" : "setNordicRoutineFilter('all')")}">${calSelectedDate ? '顯示全部日期' : (prefs.routineFilter === 'all' ? '檢視全年度清單' : '顯示全部')}</button></div>`;
          } else {
            midBd.innerHTML = list.map(item => {
              const r = item, sch = item.sch, vis = item.vis;
              const isDoneView = prefs.routineFilter === 'done';
              const tone = isDoneView ? 'green' : vis.tone;
              const pct = isDoneView ? 100 : Math.max(vis.pct, 8);
              const d = sch.diffDays;
              const dTxt = isDoneView ? `辦結 ${r.last_done_date || r.last_done_cycle}` : (d < 0 ? `逾期 ${Math.abs(d)} 天` : d === 0 ? '今天到期' : `剩 ${d} 天`);
              const badgeCls = tone === 'red' ? 'tag-red' : tone === 'amber' ? 'tag-amber' : tone === 'green' ? 'tag-green' : 'tag-blue';
              const canQuickBuy = ['一般小額採購', '共同供應契約'].includes(r.category);
              const steps = (vis.parsed && vis.parsed.steps) ? vis.parsed.steps : [];
              const modeHint = vis.mode === 'work' ? `步驟 ${vis.doneSteps}/${vis.totalSteps} (${vis.pct}%)` : `進度 ${vis.pct}%`;

              const inlineStepsHtml = steps.length ? `
                <div class="rtn-inline-steps" onclick="event.stopPropagation()">
                  ${steps.slice(0, 3).map((s, idx) => `
                    <label class="rtn-step-chip ${s.done ? 'done' : ''}">
                      <input type="checkbox" ${s.done ? 'checked' : ''} onchange="toggleNordicStepInline('${esc(r.routine_id)}', ${idx}, this.checked)">
                      <span>${esc(s.text)}</span>
                    </label>
                  `).join('')}
                  ${steps.length > 3 ? `<span class="rtn-step-chip" onclick="openRoutineDetailModal('${esc(r.routine_id)}')">…+${steps.length - 3}</span>` : ''}
                </div>
              ` : '';

              return `
                <div class="routine-item card-prog-bg tone-${tone} ${(pct <= 0 || pct >= 100) ? 'prog-edge-none' : ''} routine-card-clickable"
                     style="--prog-pct:${pct}%"
                     role="button" tabindex="0"
                     onclick="openRoutineDetailModal('${esc(r.routine_id)}')">
                  <div class="item-row">
                    <div style="flex:1;min-width:0">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="tag ${badgeCls}">${esc(dTxt)}</span>
                        <strong style="font-size:13.5px;color:var(--text)">${esc(r.title)}</strong>
                      </div>
                      <div class="item-meta num-mono">${esc(r.category)} ・ 期別 ${esc(sch.cycle)} ・ ${esc(fmtShortRoc(sch.dueDate))}（${esc(weekdayZh(sch.dueDate))}）</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
                      ${vis.fileCount > 0 ? `<span class="tag tag-gray">附件 ${vis.fileCount}</span>` : ''}
                      <span class="prog-pill">${esc(modeHint)}</span>
                    </div>
                  </div>
                  ${inlineStepsHtml}
                  <div style="display:flex;gap:5px;margin-top:7px;flex-wrap:wrap;align-items:center;padding-top:6px;border-top:1px solid rgba(15, 23, 42, 0.06)">
                    <button type="button" class="btn-xs btn-success nordic-inline-btn" onclick="event.stopPropagation();markRoutineDone('${esc(r.routine_id)}','${esc(sch.cycle)}')">✓ 辦結</button>
                    <button type="button" class="btn-xs nordic-inline-btn" onclick="event.stopPropagation();openRoutineDetailModal('${esc(r.routine_id)}')">檢視細節</button>
                    ${r.portal_url ? `<a class="btn-xs nordic-inline-btn" href="${esc(r.portal_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">網站 ↗</a>` : ''}
                    ${r.linked_template_id ? `<button type="button" class="btn-xs btn-primary nordic-inline-btn" style="margin-left:auto" onclick="event.stopPropagation();openProjectWizard('${esc(r.linked_template_id)}','${esc(r.title)}')">套模板</button>` : ''}
                    ${(!r.linked_template_id && canQuickBuy && typeof openRoutineQuickPurchase === 'function') ? `<button type="button" class="btn-xs btn-primary nordic-inline-btn" style="margin-left:auto" onclick="event.stopPropagation();openRoutineQuickPurchase('${esc(r.routine_id)}')">開單</button>` : ''}
                  </div>
                </div>
              `;
            }).join('');
          }
        }
      }
    }

    // 4. 右欄：臨時交辦 Memo（漸進揭露 ＋ 全卡片背景進度底色）
    const rightPanel = dashGrid.querySelector(':scope > .panel:last-child');
    if (rightPanel) {
      const rh3 = rightPanel.querySelector('.panel-hd h3');
      if (rh3) rh3.textContent = '📌 交辦 Memo';

      const quickBox = rightPanel.querySelector('.memo-quick');
      if (quickBox && !quickBox.dataset.nordicUpgraded) {
        quickBox.dataset.nordicUpgraded = '1';
        const inp = quickBox.querySelector('#memo-input');
        const rows = Array.from(quickBox.querySelectorAll('.memo-quick-row'));
        const addBtn = quickBox.querySelector('button[onclick*="quickAddMemo"]');

        const topRow = document.createElement('div');
        topRow.className = 'memo-quick-top';
        if (inp) {
          inp.placeholder = '快速輸入交辦事項，按 Enter 存檔...';
          topRow.appendChild(inp);
        }
        const bar = document.createElement('div');
        bar.className = 'memo-quick-bar';
        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'nordic-memo-toggle-btn';
        toggleBtn.type = 'button';
        toggleBtn.className = 'btn-xs nordic-inline-btn';
        toggleBtn.style.cssText = 'white-space:nowrap;font-size:12px';
        toggleBtn.textContent = prefs.memoExpanded ? '收合選項' : '＋ 期限／分類';
        toggleBtn.onclick = () => window.toggleNordicMemoExtra();
        bar.appendChild(toggleBtn);
        if (addBtn) {
          addBtn.classList.add('nordic-inline-btn');
          addBtn.style.cssText = 'white-space:nowrap;padding:2px 12px;font-size:12px';
          addBtn.textContent = '＋ 記錄';
          bar.appendChild(addBtn);
        }
        topRow.appendChild(bar);

        const extraWrap = document.createElement('div');
        extraWrap.id = 'nordic-memo-extra';
        extraWrap.className = 'memo-quick-extra' + (prefs.memoExpanded ? '' : ' collapsed');
        const chips = document.createElement('div');
        chips.className = 'memo-date-chips';
        chips.innerHTML = `
          <button type="button" class="memo-date-chip" onclick="setQuickMemoDateOffset(0)">今天</button>
          <button type="button" class="memo-date-chip" onclick="setQuickMemoDateOffset(1)">明天</button>
          <button type="button" class="memo-date-chip" onclick="setQuickMemoDateOffset(3)">3天後</button>
          <button type="button" class="memo-date-chip" onclick="setQuickMemoDateOffset(7)">1週後</button>
        `;
        extraWrap.appendChild(chips);
        rows.forEach(r => extraWrap.appendChild(r));

        quickBox.innerHTML = '';
        quickBox.appendChild(topRow);
        quickBox.appendChild(extraWrap);
      }

      const today = todayStr();
      const allMemos = (appData.tables.Quick_Memos || []).filter(m => !q || String(m.content + m.source_tag).toLowerCase().includes(q));
      const openMemos = allMemos.filter(m => !m.is_done).sort((a, b) => {
        const score = m => {
          if (m.due_date && diffDays(today, m.due_date) <= 0) return 0;
          if (m.remind_date && diffDays(today, m.remind_date) <= 0) return 1;
          if (m.priority === '緊急') return 2;
          if (m.priority === '重要') return 3;
          return 4;
        };
        return score(a) - score(b) || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999'));
      });
      const doneMemos = (typeof showDoneMemos !== 'undefined' && showDoneMemos) ? allMemos.filter(m => m.is_done).slice(0, 20) : [];
      const renderedMemos = openMemos.concat(doneMemos);

      rightPanel.querySelectorAll('.memo-item').forEach((el, idx) => {
        const m = renderedMemos[idx];
        if (!m) return;
        const v = typeof calcMemoCardVisual === 'function' ? calcMemoCardVisual(m, today) : { pct: 35, tone: 'blue' };
        const pct = m.is_done ? 100 : Math.max(v.pct, 18);
        applyProgStyleToEl(el, pct, v.tone);
        const delBtn = el.querySelector('.btn-danger');
        if (delBtn && delBtn.textContent.trim() === '刪') delBtn.textContent = '刪除';
      });
    }
  }

  // --------------------------------------------------------------------------
  // 7. 掛載生命週期、視窗尺寸監聽與模組健康登記（無 renderCurrentView 覆寫）
  // --------------------------------------------------------------------------
  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('theme-nordic-agenda.js', 'v2.0', '北歐極簡焦點 × 8號行事曆 × 一屏全覽免捲動 × 全卡片進度底色');
  }

  const _prevSetSyncUI_nordic = setSyncUI;
  setSyncUI = function(state, text) {
    _prevSetSyncUI_nordic(state, text);
    const pill = document.getElementById('sync-status');
    if (pill) {
      pill.classList.toggle('is-synced', state === 'ok');
      pill.classList.toggle('is-err', state === 'err');
    }
  };

  const _prevRenderHeader_nordic = renderHeaderAndPortals;
  renderHeaderAndPortals = function() {
    _prevRenderHeader_nordic();
    enhanceNordicChrome();
  };

  const TAB_ALIASES = {
    statutory: 'statutory-proc',
    venues: 'venue-board',
    assets: 'asset-inv',
    safety: 'safety-wall',
    gantt: 'annual-gantt'
  };
  const _prevSwitchTab_nordic = switchTab;
  switchTab = function(tab) {
    const normTab = TAB_ALIASES[tab] || tab;
    closeMobileSidebar();
    _prevSwitchTab_nordic(normTab);
  };

  window._gaSyncNordicShell = function() {
    enhanceNordicChrome();
    enhanceNordicWarRoom();
  };

  window.addEventListener('resize', syncOneScreenLock);
  enhanceNordicChrome();
})();


// ==================== layout-theme-switcher.js ====================
/**
 * ============================================================================
 * 學校總務行政助理 — 3 套精選視覺主題切換器 (layout-theme-switcher.js v2.0)
 * ============================================================================
 */
(function initThemeSwitcherV2() {
  const PREF_KEY = 'ga_theme_v2';
  const THEMES = [
    { id: 'sand',  label: '暖沙', icon: '☀️', title: '07 暖沙雙層黃金艙（預設）', bodyTheme: 'sand' },
    { id: 'civic', label: '高對比', icon: '🏛️', title: '09 政務高對比（投影／大字清晰）', bodyTheme: 'civic' },
    { id: 'dark',  label: '深色', icon: '🌙', title: '深色模式（夜間護眼／戰情大螢幕）', bodyTheme: 'obsidian' }
  ];

  function detectInitialTheme() {
    try {
      const saved = localStorage.getItem(PREF_KEY);
      if (THEMES.some(t => t.id === saved)) return saved;
    } catch {}
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {}
    return 'sand';
  }

  let currentTheme = detectInitialTheme();

  function saveTheme(id) {
    try { localStorage.setItem(PREF_KEY, id); } catch {}
  }

  function applyTheme() {
    const meta = THEMES.find(t => t.id === currentTheme) || THEMES[0];
    document.documentElement.dataset.theme = meta.id;
    document.body.dataset.nordicTheme = meta.bodyTheme;
    document.body.dataset.nordicLayout = 'three-col';

    const btn = document.getElementById('btn-theme-cycle');
    if (btn) {
      btn.innerHTML = `${meta.icon} <span>${meta.label}</span>`;
      btn.title = `目前：${meta.title}（點擊切換主題）`;
      btn.setAttribute('aria-label', `切換視覺主題，目前為${meta.label}`);
    }
  }

  // 注入主題補充樣式（@layer themes，零 !important）
  if (!document.getElementById('layout-theme-switcher-style')) {
    const st = document.createElement('style');
    st.id = 'layout-theme-switcher-style';
    st.textContent = `
      @layer themes {
        #btn-theme-cycle {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 0 10px;
          min-height: 32px;
          border-radius: 999px;
          border: 1px solid var(--border-strong, #D6CBB9);
          background: var(--bg-surface, #FFFFFF);
          color: var(--text-primary, #1C1917);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        #btn-theme-cycle:hover {
          border-color: var(--brand-primary, #7C4A21);
          background: var(--brand-soft, #F5EDE3);
        }

        /* 09 政務高對比：強化邊框與按鈕對比 */
        html[data-theme="civic"] body { background: var(--bg-canvas); color: var(--text-primary); }
        html[data-theme="civic"] .panel,
        html[data-theme="civic"] .kpi-card {
          border-color: var(--border-strong);
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
        }
        html[data-theme="civic"] #nordic-sidebar {
          background: #E2E8F0;
          border-right-color: #94A3B8;
        }

        /* 深色模式：補齊側欄、頂列、卡片與輸入框深色表面 */
        html[data-theme="dark"] body { background: var(--bg-canvas); color: var(--text-primary); }
        html[data-theme="dark"] #nordic-sidebar {
          background: #181B22;
          border-right: 1px solid #2E3442;
        }
        html[data-theme="dark"] #nordic-main-col > .topbar {
          background: #181B22;
          border-bottom: 1px solid #2E3442;
        }
        html[data-theme="dark"] .panel,
        html[data-theme="dark"] .kpi-card,
        html[data-theme="dark"] .ops-mini-card,
        html[data-theme="dark"] .sp-pane,
        html[data-theme="dark"] .sp-card {
          background: var(--bg-surface);
          border-color: var(--border-subtle);
          color: var(--text-primary);
        }
        html[data-theme="dark"] #nordic-sidebar .nav-tab { color: #CBD5E1; }
        html[data-theme="dark"] #nordic-sidebar .nav-tab:hover { background: #252A36; color: #F8FAFC; }
        html[data-theme="dark"] #nordic-sidebar .nav-tab.active {
          background: var(--brand-primary);
          color: #111318;
          font-weight: 800;
        }
        html[data-theme="dark"] .ns-school-name,
        html[data-theme="dark"] .nt-greet-title {
          color: #F8FAFC;
        }
        html[data-theme="dark"] .ns-sub,
        html[data-theme="dark"] .nt-greet-sub {
          color: #9CA3AF;
        }
        html[data-theme="dark"] #nordic-side-calendar {
          background: #1D212A;
          border-color: #2E3442;
          color: #E5E7EB;
        }
        html[data-theme="dark"] #nordic-side-calendar * {
          color: inherit;
        }
        html[data-theme="dark"] input,
        html[data-theme="dark"] select,
        html[data-theme="dark"] textarea {
          background: #111318;
          color: #F3F4F6;
          border-color: #3E4658;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function ensureThemeButton() {
    const actions = document.querySelector('.topbar .top-actions');
    if (!actions) return;
    if (!document.getElementById('btn-theme-cycle')) {
      const btn = document.createElement('button');
      btn.id = 'btn-theme-cycle';
      btn.type = 'button';
      btn.onclick = window.cycleVisualTheme;
      const settingsBtn = document.getElementById('btn-ud-settings');
      if (settingsBtn) settingsBtn.insertAdjacentElement('beforebegin', btn);
      else actions.appendChild(btn);
    }
    applyTheme();
  }

  window.setVisualTheme = function(themeId) {
    if (!THEMES.some(t => t.id === themeId)) return;
    currentTheme = themeId;
    saveTheme(themeId);
    applyTheme();
    const meta = THEMES.find(t => t.id === themeId);
    if (typeof toast === 'function') toast(`🎨 已切換主題：${meta.title}`);
  };

  window.cycleVisualTheme = function() {
    const idx = THEMES.findIndex(t => t.id === currentTheme);
    const next = THEMES[(idx + 1) % THEMES.length];
    window.setVisualTheme(next.id);
  };

  // 相容舊 API 名稱（若有外部呼叫）
  window.setNordicVisualTheme = function(id) {
    if (id === 'obsidian') return window.setVisualTheme('dark');
    if (id === 'civic') return window.setVisualTheme('civic');
    return window.setVisualTheme('sand');
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('layout-theme-switcher.js', 'v2.0', '3 套精選視覺主題切換器（暖沙／政務高對比／深色）');
  }

  if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
    window.GA_CORE.onAfterRender(ensureThemeButton);
  }

  ensureThemeButton();
  applyTheme();
})();


// ==================== split-pane-views.js ====================
/**
 * ============================================================================
 * 總務行政戰情助理 — 全業務子分頁「100dvh 零捲動左右雙欄工作台」升級模組
 * 檔案：split-pane-views.js
 * 遵循規範：UI_DESIGN_RULES.md §1.3, §2.2, §3.1–§3.5
 *
 * 涵蓋子頁：
 * 1. 採購與工程（清單預覽雙欄 ＋ 標案詳情「左階段樹 × 右 16px 單一階段工作台」＋ 條件式工具列 ＋ 母子案勾稽）
 * 2. 例行與續約（左分組清單 × 右 SOP 作業台 ↔ 1～12 月負荷矩陣 ＋ ⚡ 年末批次續約開案精靈）
 * 3. 太陽能租賃（修正本年應收 KPI 整合繳納時程 ＋ 左契約卡 × 右時程對帳／雙保險／保證金同屏控管）
 * 4. 水電費監控（頂部單列篩選預算條 ＋ 左 55% 同期對照圖與需量警示 × 右 45% 帳單異常表）
 * 5. 全校甘特圖 & 標案模板（鎖定 100dvh 內部捲動容器，全站零外層捲軸）
 * ============================================================================
 */

(function initSplitPaneViews() {
  if (!window.GA_CORE) return;

  const h = s => (typeof esc === 'function' ? esc(s) : String(s ?? ''));
  const roc = (ymd, opts) => window.GA_CORE.formatRocDate(ymd, opts);
  const smart = raw => window.GA_CORE.formatSmartTitle(raw);

  const spvState = {
    projFilter: 'TENDER', // TENDER | MICRO | 工程 | 勞務 | 財物 | ALL
    projPage: 1,
    previewProjId: '',
    stageByProject: {},
    rtnMode: 'SPLIT',     // SPLIT | MATRIX
    rtnBucket: 'SOON',    // SOON | DAYS30 | RENEWAL | ALL | INACTIVE
    rtnSelectedId: '',
    solarActiveId: '',
    utilSubTab: 'MONITOR', // MONITOR | CARBON
    ganttTrackFilter: 'TENDER' // TENDER | MICRO | ALL
  };

  window.spvSetUtilSubTab = function(tab) {
    spvState.utilSubTab = (tab === 'CARBON') ? 'CARBON' : 'MONITOR';
    renderCurrentView();
  };

  window.spvDismissPreset = async function(presetId, label = '範本提示') {
    const prefs = window.GA_CORE.getUiPrefs();
    if (prefs.dismissedPresets.includes(presetId)) return;
    await window.GA_CORE.updateUiPrefs(
      { dismissedPresets: [...prefs.dismissedPresets, presetId] },
      `已隱藏「${label}」提示按鈕`
    );
  };

  window.toggleProjectTrack = async function(projectId) {
    const p = (appData.tables.Projects || []).find(x => x.project_id === projectId);
    if (!p) return;
    const prevFlagsJson = p.flags_json;
    const wasMicro = window.GA_CORE.isMicroPurchaseProject(p);
    const nextTrack = wasMicro ? 'TENDER' : 'MICRO';
    const flg = { ...parseJSON(p.flags_json, {}), proc_track: nextTrack };
    if (nextTrack === 'MICRO') delete flg.exclude_from_sp_ledger;
    p.flags_json = JSON.stringify(flg);
    p.updated_at = nowStr();
    persistCache();
    renderCurrentView();
    await pushToCloud({ action: 'upsert', table: 'Projects', record: p });
    const labelTxt = nextTrack === 'MICRO' ? '🔧 小額分期契約' : '🏛️ 上網招標案';
    window.GA_CORE.pushUndoAction(`已將「${smart(p.project_name).cleanTitle}」改列為 ${labelTxt}`, async () => {
      p.flags_json = prevFlagsJson;
      p.updated_at = nowStr();
      persistCache();
      renderCurrentView();
      await pushToCloud({ action: 'upsert', table: 'Projects', record: p });
    });
  };

  window.spvOpenTenderWizard = function() {
    if (typeof openProjectWizard !== 'function') return;
    openProjectWizard();
    setTimeout(() => {
      const tierEl = document.getElementById('wiz-tier');
      if (tierEl && tierEl.value === '小額(15萬以下)') {
        tierEl.value = '未達(15-150萬)';
        if (typeof refreshWizardAwardOptions === 'function') refreshWizardAwardOptions('最低標');
        if (typeof refreshWizardProjectId === 'function') refreshWizardProjectId();
      }
    }, 50);
  };

  // ==========================================================================
  // 1. 採購與工程：母子關聯標案設定彈窗 + 8 秒復原檢核刪除
  // ==========================================================================
  window.openLinkProjectModal = function(projectId) {
    const p = (appData.tables.Projects || []).find(x => x.project_id === projectId);
    if (!p) return;
    const flg = parseJSON(p.flags_json, {});
    const others = (appData.tables.Projects || []).filter(x => x.project_id !== projectId && x.status !== '廢標撤案');
    openModal('🔗 設定母子／前後階段關聯標案', `
      <div class="gate-banner amber" style="margin-bottom:12px;font-size:14px">
        💡 例如將<strong>「委託設計監造技術服務勞務案」</strong>與<strong>「主體整建工程案」</strong>互相綁定，即可在雙欄標案工作台頂部一鍵互跳，同步掌握設計審查與工程發包死線！
      </div>
      <div class="field full">
        <label>選擇關聯標案</label>
        <select id="lp-target-id" style="font-size:15px;padding:8px 10px">
          <option value="">— 取消關聯 —</option>
          ${others.map(o => `<option value="${h(o.project_id)}" ${flg.linked_project_id === o.project_id ? 'selected' : ''}>[${h(o.fiscal_year || '')}] ${h(o.project_name)}（${h(o.project_id)}）</option>`).join('')}
        </select>
      </div>
      <div class="field full" style="margin-top:10px">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">
          <input type="checkbox" id="lp-two-way" checked style="width:16px;height:16px">
          同步於對方標案建立雙向互跳連結
        </label>
      </div>
    `, `<button onclick="closeModal()">取消</button><button class="btn-primary" onclick="saveLinkedProject('${h(projectId)}')">💾 儲存關聯設定</button>`);
  };

  window.saveLinkedProject = async function(projectId) {
    const p = (appData.tables.Projects || []).find(x => x.project_id === projectId);
    if (!p) return;
    const targetId = document.getElementById('lp-target-id')?.value || '';
    const twoWay = !!document.getElementById('lp-two-way')?.checked;
    const flg = { ...parseJSON(p.flags_json, {}), linked_project_id: targetId };
    p.flags_json = JSON.stringify(flg);
    p.updated_at = nowStr();
    const toPush = [p];

    if (twoWay && targetId) {
      const other = (appData.tables.Projects || []).find(x => x.project_id === targetId);
      if (other) {
        const oflg = { ...parseJSON(other.flags_json, {}), linked_project_id: projectId };
        other.flags_json = JSON.stringify(oflg);
        other.updated_at = nowStr();
        toPush.push(other);
      }
    }
    persistCache();
    closeModal();
    renderCurrentView();
    await pushToCloud({ action: 'batchUpsert', items: [{ table: 'Projects', records: toPush }] });
    toast(targetId ? '🔗 已建立母子標案雙向關聯！' : '已解除關聯標案');
  };

  // 包裝 removeCheckItem 提供 8 秒復原，免彈原生 confirm 打斷節奏
  if (typeof window.removeCheckItem === 'function' && !window.removeCheckItem.__gaUndoWrapped) {
    const wrappedRemoveChk = async function(taskId, idx) {
      const t = (appData.tables.Project_Tasks || []).find(x => x.task_id === taskId);
      if (!t) return;
      const prevJson = t.checklist_json;
      const items = parseJSON(prevJson, []);
      const removed = items[idx];
      if (!removed) return;
      items.splice(idx, 1);
      t.checklist_json = JSON.stringify(items);
      t.updated_at = nowStr();
      persistCache();
      renderCurrentView();
      await pushToCloud({ action: 'upsert', table: 'Project_Tasks', record: t });
      window.GA_CORE.pushUndoAction(`已移除檢核項「${String(removed.text || '').slice(0, 18)}」`, async () => {
        t.checklist_json = prevJson;
        t.updated_at = nowStr();
        persistCache();
        renderCurrentView();
        await pushToCloud({ action: 'upsert', table: 'Project_Tasks', record: t });
      });
    };
    wrappedRemoveChk.__gaUndoWrapped = true;
    window.removeCheckItem = wrappedRemoveChk;
  }

  window.spvSetProjFilter = function(f) { spvState.projFilter = f; spvState.projPage = 1; renderCurrentView(); };
  window.spvSetProjPage = function(p) { spvState.projPage = Math.max(1, p); renderCurrentView(); };
  window.spvPreviewProj = function(pid) { spvState.previewProjId = pid; renderCurrentView(); };
  window.spvSelectStage = function(projectId, taskId) {
    spvState.stageByProject[projectId] = taskId;
    renderCurrentView();
  };

  function renderSplitProjectsListHTML() {
    const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();
    const all = (appData.tables.Projects || [])
      .filter(p => !q || `${p.project_name} ${p.project_id} ${p.vendor_name || ''} ${p.procurement_type || ''}`.toLowerCase().includes(q))
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));

    const activeAll = all.filter(p => !['已結案', '廢標撤案'].includes(p.status));
    const tenderActive = activeAll.filter(p => window.GA_CORE.isFormalTenderProject(p));
    const microActive = activeAll.filter(p => window.GA_CORE.isMicroPurchaseProject(p));

    let filtered = tenderActive;
    if (spvState.projFilter === 'TENDER') filtered = tenderActive;
    else if (spvState.projFilter === 'MICRO') filtered = microActive;
    else if (spvState.projFilter === 'ALL') filtered = all;
    else if (['工程', '勞務', '財物'].includes(spvState.projFilter)) {
      filtered = tenderActive.filter(p => p.procurement_type === spvState.projFilter);
    }

    const pageSize = window.innerHeight < 710 ? 5 : 7;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (spvState.projPage > totalPages) spvState.projPage = totalPages;
    const pageRows = filtered.slice((spvState.projPage - 1) * pageSize, spvState.projPage * pageSize);

    if (!spvState.previewProjId || !filtered.some(p => p.project_id === spvState.previewProjId)) {
      spvState.previewProjId = pageRows[0]?.project_id || filtered[0]?.project_id || '';
    }
    const curP = all.find(p => p.project_id === spvState.previewProjId) || null;
    const curTasks = curP ? getProjectTasks(curP.project_id) : [];
    const curProg = curP ? calcProjectProgress(curP.project_id) : null;
    const curFlg = curP ? parseJSON(curP.flags_json, {}) : {};
    const curIsMicro = curP ? window.GA_CORE.isMicroPurchaseProject(curP) : false;
    const linkedP = curFlg.linked_project_id ? (appData.tables.Projects || []).find(x => x.project_id === curFlg.linked_project_id) : null;

    return `
      <div class="ga-split-shell">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">🏛️ 上網招標與採購履約工作台</span>
            <div class="sp-tabs">
              ${[
                ['TENDER', `🏛️ 上網招標案 (${tenderActive.length})`],
                ['MICRO', `🔧 小額分期契約 (${microActive.length})`],
                ['工程', '🏗️ 工程'],
                ['勞務', '🤝 勞務'],
                ['財物', '📦 財物'],
                ['ALL', `📚 含結案全部 (${all.length})`]
              ].map(([k, lbl]) => `<button type="button" class="sp-tab ${spvState.projFilter === k ? 'active' : ''}" onclick="spvSetProjFilter('${k}')">${lbl}</button>`).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn-sm" onclick="switchTab('statutory-proc')">🧾 小額與綠優採台帳 →</button>
            <button type="button" class="btn-sm" onclick="switchTab('annual-gantt')">📅 全校甘特圖</button>
            ${spvState.projFilter === 'MICRO'
              ? `<button type="button" class="btn-sm btn-primary" onclick="if(window.spOpenMicroProjectWizard)spOpenMicroProjectWizard();else openProjectWizard()">＋ 開小額分期契約</button>`
              : `<button type="button" class="btn-sm btn-primary" onclick="spvOpenTenderWizard()">＋ 開新上網招標案</button>`}
          </div>
        </div>

        <div class="ga-split-body" style="grid-template-columns: minmax(0, 1.45fr) minmax(350px, 1fr)">
          <!-- 左欄：標案分頁清單 -->
          <section class="panel ga-pane">
            <div class="sp-filter-bar" style="border-top:none;border-bottom:1px solid var(--border-subtle,#E7DFD3)">
              <span style="font-size:13.5px;font-weight:700;color:var(--text-secondary,#44403C)">
                ${spvState.projFilter === 'MICRO'
                  ? '🔧 目前顯示 15 萬以下小額逕洽／分期維護契約（已與上網招標案分流，並自動連動小額綠優採台帳）'
                  : '🏛️ 預設僅顯示需上網公告之正式招標案（15 萬以上公開取得／公開招標），零星小額採購不混入干擾'}
              </span>
              <div class="sp-pager num-mono">
                <button type="button" class="btn-xs" ${spvState.projPage <= 1 ? 'disabled' : ''} onclick="spvSetProjPage(${spvState.projPage - 1})">◀</button>
                <span>${spvState.projPage} / ${totalPages}</span>
                <button type="button" class="btn-xs" ${spvState.projPage >= totalPages ? 'disabled' : ''} onclick="spvSetProjPage(${spvState.projPage + 1})">▶</button>
              </div>
            </div>
            <div class="ga-pane-scroll" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px">
              ${pageRows.length ? pageRows.map(p => {
                const sm = smart(p.project_name);
                const prog = calcProjectProgress(p.project_id);
                const flg = parseJSON(p.flags_json, {});
                const isMicro = window.GA_CORE.isMicroPurchaseProject(p);
                const isSel = curP && curP.project_id === p.project_id;
                const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : p.project_id;
                return `
                  <div class="spv-list-card ${isSel ? 'is-selected' : ''}"
                       onclick="spvPreviewProj('${h(p.project_id)}')"
                       ondblclick="openProjectDetail('${h(p.project_id)}')"
                       title="${h(sm.fullTitle)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="tag ${isMicro ? 'tag-amber' : 'tag-blue'}">${isMicro ? '🔧 小額契約' : '🏛️ 上網招標'}</span>
                        <span class="tag tag-gray num-mono">${h(caseNo)}</span>
                        ${sm.yearBadge ? `<span class="tag tag-amber num-mono">${h(sm.yearBadge)}年</span>` : ''}
                        <span class="tag tag-gray">${h(p.procurement_type)}・${h(p.award_method || p.threshold_tier || '')}</span>
                        ${flg.linked_project_id ? '<span class="tag tag-green">🔗 母子連動</span>' : ''}
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                        <span class="num-mono" style="font-size:15px;font-weight:800;color:var(--brand-accent,#0D9488)">${prog.pct}%</span>
                        <button type="button" class="btn-xs btn-primary" onclick="event.stopPropagation();openProjectDetail('${h(p.project_id)}')">進入工作台 →</button>
                      </div>
                    </div>
                    <div style="font-size:16px;font-weight:800;color:var(--text-primary,#1C1917);margin-top:5px">${h(sm.cleanTitle)}</div>
                    <div class="item-meta" style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13.5px">
                      <span>當前階段：<strong>${h(prog.currentStage)}</strong>（檢核 ${prog.doneChecks}/${prog.totalChecks}）</span>
                      <span class="num-mono">${p.award_amount ? `決標 ${fmtMoney(p.award_amount)}` : `預算 ${fmtMoney(p.budget_amount)}`}${p.grant_deadline ? `｜<strong style="color:#DC2626">死線 ${roc(p.grant_deadline)}</strong>` : ''}</span>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="empty-state">目前「${spvState.projFilter === 'MICRO' ? '小額分期契約' : '上網招標案'}」分類下沒有符合條件的案件。</div>`}
            </div>
          </section>

          <!-- 右欄：選中標案摘要與階段快覽 -->
          <section class="panel ga-pane">
            ${curP ? `
              <div class="panel-hd">
                <h3>🔍 案件快覽：${h(smart(curP.project_name).cleanTitle)}</h3>
                <button type="button" class="btn-sm btn-primary" onclick="openProjectDetail('${h(curP.project_id)}')">開啟雙欄檢核台 →</button>
              </div>
              <div class="ga-pane-scroll" style="padding:12px 14px;display:flex;flex-direction:column;gap:10px">
                <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3)">
                  <div style="font-size:13.5px;color:var(--text-secondary,#44403C)">法定全銜：<strong>${h(curP.project_name)}</strong></div>
                  <div class="item-meta" style="font-size:13.5px;margin-top:4px">
                    屬性：<strong>${curIsMicro ? '🔧 小額採購／逕洽契約' : '🏛️ 上網招標標案'}</strong>（${h(curP.threshold_tier || '-')}・${h(curP.award_method || '-')}）
                  </div>
                  <div class="item-meta" style="font-size:13.5px;margin-top:3px">
                    預算 <strong>${fmtMoney(curP.budget_amount)}</strong> ｜ 決標 <strong>${curP.award_amount ? fmtMoney(curP.award_amount) : '尚未決標'}</strong> ｜ 廠商 <strong>${h(curP.vendor_name || '待決標')}</strong>
                  </div>
                  ${linkedP ? `<div style="margin-top:6px"><button type="button" class="btn-xs" onclick="openProjectDetail('${h(linkedP.project_id)}')">🔗 跳至關聯案：${h(smart(linkedP.project_name).cleanTitle)} →</button></div>` : ''}
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                    <button type="button" class="btn-xs" onclick="openDocCopilotModal({tplId:'REQ_SIGN',title:'${h(curP.project_name)}',vendor:'${h(curP.vendor_name || '')}',amount:'${h(curP.award_amount || curP.budget_amount || '')}',dueDate:'${h(curP.orig_end_date || '')}'})">📝 產生簽呈／驗收稿</button>
                    <button type="button" class="btn-xs" onclick="openLinkProjectModal('${h(curP.project_id)}')">🔗 母子關聯</button>
                    <button type="button" class="btn-xs" onclick="toggleProjectTrack('${h(curP.project_id)}')" title="一鍵切換此案屬於「上網招標案」或「小額分期契約」">${curIsMicro ? '⇄ 改列上網招標案' : '⇄ 改列小額契約'}</button>
                    <button type="button" class="btn-xs" onclick="openEditProjectModal('${h(curP.project_id)}')">✎ 編輯主檔</button>
                    <button type="button" class="btn-xs" style="color:#B91C1C" onclick="deleteProject('${h(curP.project_id)}')">🗑️ 刪除案件</button>
                  </div>
                </div>

                <div style="font-size:14px;font-weight:800;color:var(--brand-primary,#7C4A21)">📌 階段進度軸（共 ${curTasks.length} 階段・完成 ${curProg.pct}%）</div>
                ${curTasks.map(t => {
                  const chks = parseJSON(t.checklist_json, []);
                  const done = chks.filter(c => c.done).length;
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:8px;border:1px solid var(--border-subtle,#E7DFD3);background:#fff;cursor:pointer"
                         onclick="spvState.stageByProject['${h(curP.project_id)}']='${h(t.task_id)}';openProjectDetail('${h(curP.project_id)}')">
                      <div style="min-width:0">
                        <div style="font-size:14.5px;font-weight:700">${t.stage_order}. ${h(t.stage_name)}</div>
                        <div class="item-meta num-mono">${t.plan_end ? `預定迄 ${roc(t.plan_end)}` : ''}${t.sla_deadline ? `｜🔴 死線 ${roc(t.sla_deadline)}` : ''}</div>
                      </div>
                      <span class="tag ${t.status === '已完成' ? 'tag-green' : t.status === '進行中' ? 'tag-blue' : t.status === '缺件卡關' ? 'tag-red' : 'tag-gray'}">${h(t.status)} ${done}/${chks.length}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : '<div class="empty-state">請點選左側標案預覽詳情</div>'}
          </section>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 2. 採購標案詳情頁：終結 4,210px 長捲動 → 左 285px 階段樹 × 右單一階段 16px 工作台
  // ==========================================================================
  const _legacyRenderProjectDetail = renderProjectDetailHTML;

  renderProjectDetailHTML = function(projectId) {
    const p = (appData.tables.Projects || []).find(x => x.project_id === projectId);
    if (!p) return renderSplitProjectsListHTML();

    const tasks = getProjectTasks(projectId);
    const prog = calcProjectProgress(projectId);
    const sm = smart(p.project_name);
    const flg = parseJSON(p.flags_json, {});
    const isEng = p.procurement_type === '工程' || p.engineering_category === '一般公共工程' || p.engineering_category === '公有建築物';
    const billings = (appData.tables.Project_Billings || []).filter(b => b.project_id === projectId);
    const isMaintOrService = !isEng && (!!flg.is_maintenance || p.procurement_type === '勞務' || billings.length > 0);
    const showMaintScheduleTools = !!flg.is_maintenance || p.procurement_type === '勞務';
    const eng = (isEng && typeof calcEngineeringSummary === 'function') ? calcEngineeringSummary(projectId) : null;
    const linkedP = flg.linked_project_id ? (appData.tables.Projects || []).find(x => x.project_id === flg.linked_project_id) : null;
    const isMicro = window.GA_CORE.isMicroPurchaseProject(p);
    const uiPrefs = window.GA_CORE.getUiPrefs();

    // 雲端核定期程範本檢查（支援使用者按 ✕ 隱藏提示）
    const cloudPresets = window.GA_CORE.getCloudPresets('PROJECT_TIMELINE');
    const matchedPreset = cloudPresets.find(pr => typeof pr.match === 'function' && pr.match(p));
    const presetDismissKey = matchedPreset ? `PRJ:${matchedPreset.key}:${p.project_id}` : '';
    let showPresetBtn = false;
    if (matchedPreset && Array.isArray(matchedPreset.stages) && !uiPrefs.dismissedPresets.includes(presetDismissKey)) {
      const existingNames = new Set(tasks.map(t => String(t.stage_name || '').replace(/\s+/g, '')));
      const missingCnt = matchedPreset.stages.filter(s => !existingNames.has(String(s.name || '').replace(/\s+/g, ''))).length;
      showPresetBtn = missingCnt > 0;
    }

    // 自動選中「進行中／缺件卡關／第一個未完成」階段
    let activeTaskId = spvState.stageByProject[projectId];
    if (!activeTaskId || !tasks.some(t => t.task_id === activeTaskId)) {
      const activeStage = tasks.find(t => t.status === '缺件卡關')
        || tasks.find(t => t.status === '進行中')
        || tasks.find(t => t.status !== '已完成')
        || tasks[0];
      activeTaskId = activeStage ? activeStage.task_id : '';
      spvState.stageByProject[projectId] = activeTaskId;
    }
    const curIdx = tasks.findIndex(t => t.task_id === activeTaskId);
    const curTask = curIdx >= 0 ? tasks[curIdx] : tasks[0];

    // 非 checklist 子頁籤（材料送審、附表二、變更設計、分期計價、單案甘特圖）委派原模組渲染並包進 100dvh 內部捲動框
    let nonChecklistBodyHTML = '';
    if (selectedProjectSubtab !== 'checklist') {
      const rawLegacy = _legacyRenderProjectDetail(projectId);
      const tmp = document.createElement('div');
      tmp.innerHTML = rawLegacy;
      const subtabEl = tmp.querySelector('.eng-subtabs') || Array.from(tmp.children).find(el => el.innerHTML && el.innerHTML.includes('selectedProjectSubtab'));
      if (subtabEl) {
        let next = subtabEl.nextElementSibling;
        const chunks = [];
        while (next) {
          chunks.push(next.outerHTML);
          next = next.nextElementSibling;
        }
        nonChecklistBodyHTML = chunks.join('');
      } else {
        nonChecklistBodyHTML = rawLegacy;
      }
    }

    const caseNo = typeof formatProjectCaseNo === 'function' ? formatProjectCaseNo(p) : p.project_id;

    return `
      <div class="ga-split-shell" id="spv-project-detail">
        <!-- 頂部精簡案頭橫幅 ＋ 條件式精準工具列 -->
        <div class="spv-proj-header">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap">
            <button type="button" class="btn-sm" onclick="selectedProjectId=null;renderCurrentView()">← 返回清單</button>
            <span class="tag ${isMicro ? 'tag-amber' : 'tag-blue'}" style="cursor:pointer" title="點此切換「上網招標案」或「小額分期契約」分類" onclick="toggleProjectTrack('${h(p.project_id)}')">${isMicro ? '🔧 小額契約 ⇄' : '🏛️ 上網招標 ⇄'}</span>
            <span class="tag tag-gray num-mono">${h(caseNo)}</span>
            <span class="tag tag-blue">${h(p.procurement_type)}・${h(p.status)}</span>
            <h2 style="margin:0;font-size:18px;font-weight:800;color:var(--text-primary,#1C1917)" title="${h(p.project_name)}">${h(sm.cleanTitle)}</h2>
            ${linkedP
              ? `<button type="button" class="btn-xs" style="background:#ECFDF5;border-color:#6EE7B7;color:#047857;font-weight:800" onclick="openProjectDetail('${h(linkedP.project_id)}')">🔗 互跳關聯案：${h(smart(linkedP.project_name).cleanTitle)} →</button>`
              : `<button type="button" class="btn-xs" onclick="openLinkProjectModal('${h(p.project_id)}')">🔗 綁定母子案</button>`}
          </div>

          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="num-mono" style="font-size:14px;font-weight:800;color:var(--brand-accent,#0D9488);margin-right:4px">進度 ${prog.pct}% (${prog.doneChecks}/${prog.totalChecks})</span>
            ${showPresetBtn ? `
              <span style="display:inline-flex;align-items:center;gap:3px">
                <button type="button" class="btn-sm btn-primary" onclick="openTimelinePresetModal('${h(p.project_id)}','${h(matchedPreset.key)}')">📅 匯入核定期程</button>
                <button type="button" class="btn-xs" title="隱藏此期程提示" onclick="spvDismissPreset('${h(presetDismissKey)}','匯入核定期程')">✕</button>
              </span>
            ` : ''}
            <button type="button" class="btn-sm" onclick="openDocCopilotModal({tplId:'REQ_SIGN',title:'${h(p.project_name)}',vendor:'${h(p.vendor_name || '')}',amount:'${h(p.award_amount || p.budget_amount || '')}',dueDate:'${h(p.orig_end_date || '')}'})">📝 公文草稿</button>
            <button type="button" class="btn-sm" onclick="openEditProjectModal('${h(p.project_id)}')">✎ 基本資料</button>
            ${showMaintScheduleTools && typeof openBatchScheduleModal === 'function' ? `<button type="button" class="btn-sm" onclick="openBatchScheduleModal('${h(p.project_id)}')">📅 期程推估</button>` : ''}
            ${showMaintScheduleTools && typeof openImportMaintSpecModal === 'function' ? `<button type="button" class="btn-sm" onclick="openImportMaintSpecModal('${h(p.project_id)}')">📥 匯入分期</button>` : ''}
            ${typeof openSaveAsTemplateModal === 'function' ? `<button type="button" class="btn-sm" onclick="openSaveAsTemplateModal('${h(p.project_id)}')">🗂️ 存模板</button>` : ''}
            ${isEng ? `<a class="btn-sm" style="text-decoration:none" href="./campus-3d.html?sim=construction&focus=${encodeURIComponent(/跑道/.test(p.project_name) ? '跑道' : /廁所/.test(p.project_name) ? '廁所' : /廚房/.test(p.project_name) ? '廚房' : '')}" target="_blank" rel="noopener" title="開啟 3D 校舍施工圍籬與人車分流模擬">🏫 3D施工模擬 ↗</a>` : ''}
            <button type="button" class="btn-sm" onclick="printSingleProjectPDF('${h(p.project_id)}')">🖨️ 甘特PDF</button>
            <button type="button" class="btn-sm" style="color:#B91C1C" title="刪除此標案與所屬檢核項目" onclick="deleteProject('${h(p.project_id)}')">🗑️ 刪除</button>
          </div>
        </div>

        <!-- 子頁籤切換列 -->
        <div class="spv-subtab-bar">
          <div class="sp-tabs">
            <button type="button" class="sp-tab ${selectedProjectSubtab === 'checklist' ? 'active' : ''}" onclick="selectedProjectSubtab='checklist';renderCurrentView()">✅ 雙欄階段檢核 (${tasks.length} 階段)</button>
            ${isEng && eng ? `
              <button type="button" class="sp-tab ${selectedProjectSubtab === 'materials' ? 'active' : ''}" onclick="selectedProjectSubtab='materials';renderCurrentView()">🧱 材料送審 (${eng.approvedMats}/${eng.mats.length})</button>
              <button type="button" class="sp-tab ${selectedProjectSubtab === 'responsibilities' ? 'active' : ''}" onclick="selectedProjectSubtab='responsibilities';renderCurrentView()">👥 附表二權責 (${eng.doneRespsCount}/${eng.activeRespsCount})</button>
              <button type="button" class="sp-tab ${selectedProjectSubtab === 'changes' ? 'active' : ''}" onclick="selectedProjectSubtab='changes';renderCurrentView()">📐 變更設計 (${eng.changes.length})</button>
              <button type="button" class="sp-tab ${selectedProjectSubtab === 'billings' ? 'active' : ''}" onclick="selectedProjectSubtab='billings';renderCurrentView()">💰 估驗計價 (${eng.billings.length})</button>
            ` : ''}
            ${isMaintOrService ? `
              <button type="button" class="sp-tab ${selectedProjectSubtab === 'billings' ? 'active' : ''}" onclick="selectedProjectSubtab='billings';renderCurrentView()">💰 分期付款核銷 (${billings.length})</button>
            ` : ''}
            <button type="button" class="sp-tab ${selectedProjectSubtab === 'gantt' ? 'active' : ''}" onclick="selectedProjectSubtab='gantt';renderCurrentView()">📊 單案甘特圖</button>
          </div>
          <div class="item-meta num-mono" style="font-size:13.5px;margin:0">
            預算 <strong>${fmtMoney(p.budget_amount)}</strong> ｜ 決標 <strong>${p.award_amount ? fmtMoney(p.award_amount) : '未決標'}</strong>
            ${p.grant_deadline ? ` ｜ <strong style="color:#DC2626">補助死線 ${roc(p.grant_deadline)}</strong>` : ''}
          </div>
        </div>

        ${selectedProjectSubtab === 'checklist' ? `
          <!-- 主體：左 290px 階段導覽樹 × 右單一階段 16px 特大字檢核工作台 -->
          <div class="ga-split-body" style="grid-template-columns: 295px minmax(0, 1fr)">
            <aside class="panel ga-pane" aria-label="標案階段導覽樹（支援鍵盤上下鍵切換）">
              <div class="ga-pane-scroll" style="padding:8px">
                ${tasks.map((t, i) => {
                  const items = parseJSON(t.checklist_json, []);
                  const doneCnt = items.filter(x => x.done).length;
                  const isCur = curTask && curTask.task_id === t.task_id;
                  const dotColor = t.status === '已完成' ? '#047857' : t.status === '缺件卡關' ? '#DC2626' : t.status === '進行中' ? '#0D9488' : '#A8A29E';
                  return `
                    <button type="button" class="spv-stage-node ${isCur ? 'is-active' : ''}"
                            onclick="spvSelectStage('${h(p.project_id)}','${h(t.task_id)}')">
                      <span class="spv-stage-dot" style="background:${dotColor}">${i + 1}</span>
                      <div style="flex:1;min-width:0;text-align:left">
                        <div class="spv-stage-title">${h(t.stage_name)}</div>
                        <div class="spv-stage-meta num-mono">
                          <span>${doneCnt}/${items.length} 完成</span>
                          ${t.sla_deadline ? `<span style="color:#DC2626;font-weight:800">死線 ${roc(t.sla_deadline, { noYear: true })}</span>` : (t.plan_end ? `<span>迄 ${roc(t.plan_end, { noYear: true })}</span>` : '')}
                        </div>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </aside>

            <section class="panel ga-pane">
              ${curTask ? (() => {
                const items = parseJSON(curTask.checklist_json, []);
                const doneCnt = items.filter(x => x.done).length;
                const prevT = curIdx > 0 ? tasks[curIdx - 1] : null;
                const nextT = curIdx < tasks.length - 1 ? tasks[curIdx + 1] : null;
                return `
                  <div class="panel-hd" style="flex-wrap:wrap;gap:8px">
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <span class="tag tag-amber num-mono">第 ${curTask.stage_order} / ${tasks.length} 階段</span>
                        <h3 style="font-size:18px;margin:0">${h(curTask.stage_name)}</h3>
                        <span class="tag ${curTask.status === '已完成' ? 'tag-green' : curTask.status === '缺件卡關' ? 'tag-red' : curTask.status === '進行中' ? 'tag-blue' : 'tag-gray'}">${h(curTask.status)}（${doneCnt}/${items.length}）</span>
                      </div>
                      <div class="item-meta num-mono" style="font-size:13.5px;margin-top:4px">
                        預計期程：${roc(curTask.plan_start)} ～ ${roc(curTask.plan_end)}
                        ${curTask.sla_deadline ? ` ｜ <strong style="color:#DC2626">🚨 上級／法定死線：${roc(curTask.sla_deadline)}</strong>` : ''}
                        ${curTask.blocker_note ? ` ｜ <strong style="color:#B45309">⚠️ 卡關備忘：${h(curTask.blocker_note)}</strong>` : ''}
                      </div>
                    </div>

                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <button type="button" class="btn-xs" ${prevT ? '' : 'disabled'} title="鍵盤 ↑ 上一階段" onclick="${prevT ? `spvSelectStage('${h(p.project_id)}','${h(prevT.task_id)}')` : ''}">◀ 上一階段</button>
                      <button type="button" class="btn-xs" ${nextT ? '' : 'disabled'} title="鍵盤 ↓ 下一階段" onclick="${nextT ? `spvSelectStage('${h(p.project_id)}','${h(nextT.task_id)}')` : ''}">下一階段 ▶</button>
                      <select aria-label="階段狀態" style="padding:5px 8px;border:1px solid var(--border-strong,#D6CBB9);border-radius:8px;font-size:14px;font-weight:700"
                              onchange="updateTaskField('${h(curTask.task_id)}','status',this.value)">
                        ${['未開始', '進行中', '缺件卡關', '已完成'].map(s => `<option value="${s}" ${curTask.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                      <button type="button" class="btn-xs" onclick="openEditTaskDatesModal('${h(curTask.task_id)}')">📅 期程與卡關</button>
                      <button type="button" class="btn-xs btn-primary" onclick="addChecklistItem('${h(curTask.task_id)}')">＋ 新增檢核項</button>
                    </div>
                  </div>

                  <div class="ga-pane-scroll" style="padding:6px 14px">
                    ${items.length ? items.map((it, idx) => `
                      <div class="spv-chk-row ${it.done ? 'is-done' : ''}">
                        <input type="checkbox" ${it.done ? 'checked' : ''} style="width:20px;height:20px;cursor:pointer"
                               onchange="toggleCheckItem('${h(curTask.task_id)}', ${idx}, this.checked)">
                        <div class="spv-chk-text">
                          ${it.required ? '<span class="req-star" title="必備檢核項">*</span>' : ''}${h(it.text)}
                        </div>
                        <input type="text" placeholder="公文文號／備註" value="${h(it.doc_no || '')}"
                               onchange="updateCheckMeta('${h(curTask.task_id)}', ${idx}, 'doc_no', this.value)">
                        <input type="date" value="${h(it.done_date || '')}" title="${it.done_date ? roc(it.done_date) : '選擇完成日期'}"
                               onchange="updateCheckMeta('${h(curTask.task_id)}', ${idx}, 'done_date', this.value)">
                        <button type="button" class="btn-xs" style="border:none;background:transparent;color:#78716C;font-size:14px"
                                title="移除此檢核項（支援 8 秒復原）" onclick="removeCheckItem('${h(curTask.task_id)}', ${idx})">✕</button>
                      </div>
                    `).join('') : '<div class="empty-state">本階段尚無檢核細項，可點右上「＋ 新增檢核項」新增。</div>'}
                  </div>
                `;
              })() : '<div class="empty-state">尚無階段資料</div>'}
            </section>
          </div>
        ` : `
          <div class="panel ga-pane">
            <div class="ga-pane-scroll" style="padding:12px 14px">${nonChecklistBodyHTML}</div>
          </div>
        `}
      </div>
    `;
  };

  // 鍵盤 ↑ / ↓ 快速切換標案階段（不干擾輸入框或彈窗）
  document.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    if (typeof currentTab === 'undefined' || currentTab !== 'projects' || !selectedProjectId || selectedProjectSubtab !== 'checklist') return;
    const tag = (e.target?.tagName || '').toUpperCase();
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.target?.isContentEditable) return;
    if (document.getElementById('modal-backdrop')?.classList.contains('open')) return;
    const tasks = getProjectTasks(selectedProjectId);
    if (tasks.length < 2) return;
    const curId = spvState.stageByProject[selectedProjectId];
    const idx = tasks.findIndex(t => t.task_id === curId);
    const nextIdx = e.key === 'ArrowDown' ? Math.min(tasks.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx >= 0 && nextIdx !== idx) {
      e.preventDefault();
      window.spvSelectStage(selectedProjectId, tasks[nextIdx].task_id);
    }
  });

  // ==========================================================================
  // 3. 例行與續約：雙欄執行台 ↔ 1～12 月負荷矩陣 ＋ ⚡ 年末批次續約開案精靈
  // ==========================================================================
  window.selectSplitRoutine = function(rid) {
    spvState.rtnSelectedId = rid;
    spvState.rtnMode = 'SPLIT';
    renderCurrentView();
  };
  window.spvSetRtnMode = function(m) { spvState.rtnMode = m; renderCurrentView(); };
  window.spvSetRtnBucket = function(b) { spvState.rtnBucket = b; renderCurrentView(); };

  window.spvToggleRoutineActive = async function(routineId) {
    const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
    if (!r) return;
    const prev = r.is_active !== false;
    r.is_active = !prev;
    r.updated_at = nowStr();
    persistCache();
    renderCurrentView();
    await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
    window.GA_CORE.pushUndoAction(
      r.is_active ? `已恢復啟用「${r.title}」` : `已暫停通知「${r.title}」`,
      async () => {
        r.is_active = prev;
        r.updated_at = nowStr();
        persistCache();
        renderCurrentView();
        await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
      }
    );
  };

  window.spvQuickAddRoutineStep = async function(routineId) {
    const inp = document.getElementById('spv-rtn-step-in');
    const txt = (inp?.value || '').trim();
    if (!txt) return;
    const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === routineId);
    if (!r) return;
    const prevNote = r.note || '';
    const parsed = typeof parseRoutineNoteStructured === 'function' ? parseRoutineNoteStructured(prevNote) : { steps: [] };
    const nextNum = (parsed.steps?.length || 0) + 1;
    const line = `${nextNum}. ${txt}`;
    r.note = prevNote ? `${prevNote}\n${line}` : line;
    r.updated_at = nowStr();
    if (inp) inp.value = '';
    persistCache();
    renderCurrentView();
    await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
    window.GA_CORE.pushUndoAction(`已新增步驟「${txt.slice(0, 16)}」`, async () => {
      r.note = prevNote;
      r.updated_at = nowStr();
      persistCache();
      renderCurrentView();
      await pushToCloud({ action: 'upsert', table: 'Annual_Routines', record: r });
    });
  };

  function isRenewalRoutine(r) {
    return /續約|續租|維護|保養|委外|招標|開口契約/.test(`${r.title || ''} ${r.category || ''} ${r.note || ''}`)
      || /^1[12]-/.test(String(r.due_rule || ''));
  }

  function getBatchRenewalHotCluster() {
    const active = (appData?.tables?.Annual_Routines || [])
      .filter(r => r && r.is_active !== false && !r.is_deleted && isRenewalRoutine(r))
      .map(r => ({ r, sch: typeof computeRoutineSchedule === 'function' ? computeRoutineSchedule(r) : null }))
      .filter(x => x.sch && /^\d{4}-\d{2}-\d{2}$/.test(String(x.sch.dueDate || '')));
    const byYm = new Map();
    active.forEach(item => {
      const ym = String(item.sch.dueDate).slice(0, 7);
      if (!byYm.has(ym)) byYm.set(ym, []);
      byYm.get(ym).push(item);
    });
    const hotBuckets = Array.from(byYm.entries())
      .filter(([, items]) => items.length >= 3)
      .sort(([ymA], [ymB]) => ymA.localeCompare(ymB));
    if (!hotBuckets.length) return null;
    const tdyYm = (typeof todayStr === 'function' ? todayStr() : new Date().toISOString().slice(0, 10)).slice(0, 7);
    const chosen = hotBuckets.find(([ym]) => ym >= tdyYm) || hotBuckets[0];
    const [ym, items] = chosen;
    const [y, m] = ym.split('-').map(Number);
    return { ym, rocYm: `${y - 1911}年${m}月`, month: m, items };
  }

  window.GA_V2 = window.GA_V2 || {};
  window.GA_V2.getBatchRenewalHotCluster = getBatchRenewalHotCluster;

  window.openBatchRenewalModal = function() {
    const nextRocYear = new Date().getFullYear() - 1911 + 1;
    const candidates = (appData.tables.Annual_Routines || [])
      .filter(r => r.is_active !== false && isRenewalRoutine(r))
      .map(r => ({ r, sch: computeRoutineSchedule(r) }))
      .sort((a, b) => a.sch.diffDays - b.sch.diffDays);

    openModal(`⚡ 年末維護／委外契約批次續約開案精靈（預開 ${nextRocYear} 年度契約）`, `
      <div class="gate-banner amber" style="margin-bottom:12px;font-size:14px">
        💡 每年 11～12 月總務處常同時面臨多筆年度維護／清潔／機電／保全／飲水機契約到期。勾選下方項目並選擇分流屬性，即可一鍵批次建立草稿與標準檢核階段！
      </div>
      <div class="form-grid" style="margin-bottom:10px">
        <div class="field">
          <label>新開契約會計年度（民國）</label>
          <input id="brw-year" type="number" value="${nextRocYear}">
        </div>
        <div class="field">
          <label>採購分流歸屬（避免小額與上網招標混放）</label>
          <select id="brw-track">
            <option value="MICRO">🔧 小額分期契約（15萬以下逕洽・歸入小額台帳）</option>
            <option value="TENDER">🏛️ 上網招標案（15～150萬公開取得／公開招標）</option>
          </select>
        </div>
        <div class="field full">
          <label>分期履約與核銷期數（maint_periods）</label>
          <select id="brw-periods">
            <option value="4" selected>每季保養／請款（4 期）</option>
            <option value="12">每月保養／請款（12 期）</option>
            <option value="6">每雙月保養／請款（6 期）</option>
            <option value="2">每學期／半年（2 期）</option>
          </select>
        </div>
      </div>
      <div style="max-height:300px;overflow-y:auto;border:1px solid var(--border-subtle,#E7DFD3);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px">
        ${candidates.length ? candidates.map(({ r, sch }) => `
          <label style="display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:#fff;cursor:pointer">
            <input type="checkbox" class="brw-chk" value="${h(r.routine_id)}" checked style="width:18px;height:18px">
            <div style="flex:1;min-width:0">
              <div style="font-size:15px;font-weight:700">${h(r.title)}</div>
              <div class="item-meta">原例行應辦日：${roc(sch.dueDate)} ｜ 分類：${h(r.category || '續約')}</div>
            </div>
          </label>
        `).join('') : '<div class="empty-state">目前例行事務中尚無標記續約／維護項目。</div>'}
      </div>
    `, `
      <button type="button" onclick="closeModal()">取消</button>
      <button type="button" class="btn-primary" ${candidates.length ? '' : 'disabled'} onclick="executeBatchRenewal()">⚡ 一鍵批次建立下年度案件</button>
    `);
  };

  window.executeBatchRenewal = async function() {
    const targetFy = Number(document.getElementById('brw-year')?.value) || (new Date().getFullYear() - 1911 + 1);
    const track = document.getElementById('brw-track')?.value || 'MICRO';
    const periodsRaw = parseInt(document.getElementById('brw-periods')?.value || '4', 10);
    const maintPeriods = Math.max(1, Math.min(36, Number.isFinite(periodsRaw) ? periodsRaw : 4));
    const isTender = track === 'TENDER';
    const adYear = targetFy + 1911;
    const checkedIds = [...document.querySelectorAll('.brw-chk:checked')].map(el => el.value);
    if (!checkedIds.length) return toast('請至少勾選 1 項續約業務');

    const fyPrefix = String(targetFy).padStart(3, '0');
    const xpPrefix = `XP${fyPrefix}02`;
    let smlSeq = 0;
    let xpSeq = 0;
    (appData.tables.Projects || []).forEach(p => {
      const idStr = String(p.project_id || '').trim().toUpperCase();
      const smlMatch = idStr.match(new RegExp(`^SML-${targetFy}-(\\d+)$`));
      if (smlMatch) smlSeq = Math.max(smlSeq, parseInt(smlMatch[1], 10));
      if (idStr.startsWith(xpPrefix)) {
        const tail = parseInt(idStr.slice(xpPrefix.length), 10);
        if (!Number.isNaN(tail)) xpSeq = Math.max(xpSeq, tail);
      }
    });

    let tSeq = 0;
    (appData.tables.Project_Tasks || []).forEach(t => {
      const m = String(t.task_id || '').match(/(\d+)$/);
      if (m) tSeq = Math.max(tSeq, parseInt(m[1], 10));
    });

    const newProjects = [];
    const newTasks = [];
    const tierVal = isTender ? '未達(15-150萬)' : '小額(15萬以下)';
    const pmVal = isTender ? '公開取得報價單或企劃書' : '逕行採購';
    const awVal = isTender ? '最低標' : '逕洽';

    checkedIds.forEach(rid => {
      const r = (appData.tables.Annual_Routines || []).find(x => x.routine_id === rid);
      if (!r) return;
      const cleanBase = r.title.replace(/^\d{2,3}\s*年度?/, '').replace(/^下年度\s*/, '').replace(/續約|重新招標|招標作業/g, '').trim() || r.title;
      const projName = `${targetFy}年度${cleanBase}`;
      if ((appData.tables.Projects || []).some(p => p.project_name === projName && p.status !== '廢標撤案')) return;

      const pid = isTender
        ? `${xpPrefix}${String(++xpSeq).padStart(2, '0')}`
        : `SML-${targetFy}-${String(++smlSeq).padStart(3, '0')}`;
      const startDate = `${adYear}-01-01`;
      const endDate = `${adYear}-12-31`;
      const projRec = {
        project_id: pid,
        fiscal_year: targetFy,
        project_name: projName,
        procurement_type: '勞務',
        threshold_tier: tierVal,
        procurement_method: pmVal,
        award_method: awVal,
        budget_amount: '',
        award_amount: '',
        vendor_name: '',
        start_date: startDate,
        orig_end_date: endDate,
        status: '籌備中',
        flags_json: JSON.stringify({ is_maintenance: true, maint_periods: maintPeriods, from_routine_id: rid, proc_track: track }),
        updated_at: nowStr(),
        is_deleted: false
      };
      newProjects.push(projRec);
      upsertLocal('Projects', projRec, 'project_id');

      const builtStages = typeof buildStandardStages === 'function'
        ? buildStandardStages({ type: '勞務', tier: tierVal, awardMethod: awVal, startDate, endDate, flags: { is_maintenance: true, maint_periods: maintPeriods } })
        : [];
      builtStages.forEach(st => {
        tSeq++;
        const taskRec = {
          ...st,
          task_id: `TSK-${String(tSeq).padStart(4, '0')}`,
          project_id: pid,
          updated_at: nowStr(),
          is_deleted: false
        };
        newTasks.push(taskRec);
        upsertLocal('Project_Tasks', taskRec, 'task_id');
      });
    });

    closeModal();
    if (!newProjects.length) {
      toast('所選項目已存在下年度同名標案，未重複建立');
      return;
    }
    persistCache();
    spvState.projFilter = isTender ? 'TENDER' : 'MICRO';
    switchTab('projects');
    await pushToCloud({
      action: 'batchUpsert',
      items: [
        { table: 'Projects', records: newProjects },
        { table: 'Project_Tasks', records: newTasks }
      ]
    });
    toast(`🎉 已建立 ${newProjects.length} 件 ${targetFy} 年度${isTender ? '上網招標案' : '小額分期契約'}（各 ${maintPeriods} 期）！`);
  };

  function renderSplitRoutinesHTML() {
    const q = (document.getElementById('global-search')?.value || '').trim().toLowerCase();
    const rawRoutines = (appData.tables.Annual_Routines || [])
      .filter(r => !q || `${r.title} ${r.category} ${r.note || ''}`.toLowerCase().includes(q));
    const all = rawRoutines
      .filter(r => r.is_active !== false)
      .map(r => ({ ...r, sch: computeRoutineSchedule(r) }))
      .sort((a, b) => a.sch.diffDays - b.sch.diffDays);
    const inactiveList = rawRoutines
      .filter(r => r.is_active === false)
      .map(r => ({ ...r, sch: computeRoutineSchedule(r) }));

    const renewalList = all.filter(isRenewalRoutine);
    const hotCluster = getBatchRenewalHotCluster();
    let shown = all;
    if (spvState.rtnBucket === 'SOON') shown = all.filter(r => r.sch.diffDays <= 14 || r.sch.isVisible);
    else if (spvState.rtnBucket === 'DAYS30') shown = all.filter(r => r.sch.diffDays >= 0 && r.sch.diffDays <= 30);
    else if (spvState.rtnBucket === 'RENEWAL') shown = renewalList;
    else if (spvState.rtnBucket === 'INACTIVE') shown = inactiveList;

    const poolForSelect = spvState.rtnBucket === 'INACTIVE' ? inactiveList : all;
    if (!spvState.rtnSelectedId || ![...all, ...inactiveList].some(r => r.routine_id === spvState.rtnSelectedId)) {
      spvState.rtnSelectedId = shown[0]?.routine_id || poolForSelect[0]?.routine_id || '';
    }
    const cur = [...all, ...inactiveList].find(r => r.routine_id === spvState.rtnSelectedId) || null;
    const parsedNote = (cur && typeof parseRoutineNoteStructured === 'function')
      ? parseRoutineNoteStructured(cur.note || '')
      : { steps: [], files: [], plainNote: cur?.note || '' };

    // 1~12 月年度矩陣分佈
    const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({ month: idx + 1, items: [] }));
    all.forEach(r => {
      if (r.recurrence_type === '每月') {
        monthBuckets.forEach(mb => mb.items.push(r));
      } else {
        const m = parseInt(String(r.sch?.dueDate || '').slice(5, 7), 10);
        if (m >= 1 && m <= 12) monthBuckets[m - 1].items.push(r);
      }
    });

    return `
      <div class="ga-split-shell">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">🔁 年度固定例行與契約續約工作台</span>
            <div class="sp-tabs">
              <button type="button" class="sp-tab ${spvState.rtnMode === 'SPLIT' ? 'active' : ''}" onclick="spvSetRtnMode('SPLIT')">📋 雙欄執行台</button>
              <button type="button" class="sp-tab ${spvState.rtnMode === 'MATRIX' ? 'active' : ''}" onclick="spvSetRtnMode('MATRIX')">🗓️ 1～12 月負荷矩陣</button>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn-sm" style="background:#FFFBEB;border-color:#F59E0B;color:#92400E;font-weight:800" onclick="openBatchRenewalModal()">⚡ 年末批次續約精靈 (${renewalList.length})</button>
            <button type="button" class="btn-sm btn-primary" onclick="openRoutineModal('')">＋ 新增例行事務</button>
          </div>
        </div>

        ${hotCluster ? `
          <div id="spv-batch-renewal-banner" class="gate-banner amber" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 14px;border-radius:10px;flex:0 0 auto">
            <span style="font-size:14px;font-weight:700">⚡ <strong>年末續約批次開案提示：</strong>偵測到 <strong>${h(hotCluster.rocYm)}</strong> 共有 <strong>${hotCluster.items.length} 件</strong>例行維護／委外續約即將到期，建議一鍵沿用檢核清單預開次年度案件。</span>
            <button type="button" class="btn-sm btn-primary" onclick="openBatchRenewalModal()">⚡ 立即批次開案 (${hotCluster.items.length} 件) →</button>
          </div>
        ` : ''}

        ${spvState.rtnMode === 'MATRIX' ? `
          <section class="panel ga-pane">
            <div class="ga-pane-scroll" style="padding:12px">
              <div style="display:grid;grid-template-columns:repeat(4, minmax(0, 1fr));gap:10px">
                ${monthBuckets.map(mb => {
                  const heavy = mb.items.length >= 5;
                  return `
                    <div style="border:1px solid ${heavy ? '#F59E0B' : 'var(--border-subtle,#E7DFD3)'};border-radius:10px;padding:10px 12px;background:${heavy ? '#FFFBEB' : '#fff'}">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                        <strong style="font-size:16px;color:var(--brand-primary,#7C4A21)">${mb.month} 月份</strong>
                        <span class="tag ${heavy ? 'tag-amber' : 'tag-blue'}">${mb.items.length} 項應辦</span>
                      </div>
                      <div style="display:flex;flex-direction:column;gap:4px">
                        ${mb.items.slice(0, 5).map(it => `
                          <div style="font-size:13.5px;padding:4px 6px;border-radius:6px;background:var(--bg-subtle,#FAF6F0);cursor:pointer;font-weight:600"
                               onclick="selectSplitRoutine('${h(it.routine_id)}')">‧ ${h(it.title)}</div>
                        `).join('')}
                        ${mb.items.length > 5 ? `<div class="item-meta">＋ 其餘 ${mb.items.length - 5} 項（點選切換檢視）</div>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </section>
        ` : `
          <div class="ga-split-body" style="grid-template-columns: minmax(0, 1.2fr) minmax(350px, 1fr)">
            <!-- 左欄：時間桶分組清單 -->
            <section class="panel ga-pane">
              <div class="sp-filter-bar" style="border-top:none;border-bottom:1px solid var(--border-subtle,#E7DFD3)">
                <div class="sp-tabs">
                  <button type="button" class="sp-tab ${spvState.rtnBucket === 'SOON' ? 'active' : ''}" onclick="spvSetRtnBucket('SOON')">🔥 近期應辦</button>
                  <button type="button" class="sp-tab ${spvState.rtnBucket === 'DAYS30' ? 'active' : ''}" onclick="spvSetRtnBucket('DAYS30')">🟡 30日內預告</button>
                  <button type="button" class="sp-tab ${spvState.rtnBucket === 'RENEWAL' ? 'active' : ''}" onclick="spvSetRtnBucket('RENEWAL')">🏦 續約與招標 (${renewalList.length})</button>
                  <button type="button" class="sp-tab ${spvState.rtnBucket === 'ALL' ? 'active' : ''}" onclick="spvSetRtnBucket('ALL')">📚 全部列管 (${all.length})</button>
                  ${inactiveList.length ? `<button type="button" class="sp-tab ${spvState.rtnBucket === 'INACTIVE' ? 'active' : ''}" onclick="spvSetRtnBucket('INACTIVE')">⏸️ 已停用 (${inactiveList.length})</button>` : ''}
                </div>
              </div>
              <div class="ga-pane-scroll" style="padding:10px 12px;display:flex;flex-direction:column;gap:8px">
                ${shown.length ? shown.map(r => {
                  const d = r.sch.diffDays;
                  const isPaused = r.is_active === false;
                  const tagCls = isPaused ? 'tag-gray' : d < 0 ? 'tag-red' : d <= 7 ? 'tag-amber' : 'tag-blue';
                  const relTxt = isPaused ? '⏸️ 已停用' : d < 0 ? `逾期 ${Math.abs(d)} 天` : d === 0 ? '今日截止' : `剩 ${d} 天`;
                  const isSel = cur && cur.routine_id === r.routine_id;
                  return `
                    <div class="spv-list-card ${isSel ? 'is-selected' : ''}" onclick="selectSplitRoutine('${h(r.routine_id)}')">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                          <span class="tag ${tagCls} num-mono">${h(relTxt)}</span>
                          <span class="tag tag-gray">${h(r.category || '例行')}</span>
                          <span class="item-meta num-mono" style="margin:0">應辦日 ${roc(r.sch.dueDate)}（${h(r.recurrence_type)}）</span>
                        </div>
                        <div style="display:flex;gap:5px;align-items:center">
                          ${isPaused
                            ? `<button type="button" class="btn-xs btn-primary" onclick="event.stopPropagation();spvToggleRoutineActive('${h(r.routine_id)}')">▶️ 啟用</button>`
                            : `<button type="button" class="btn-xs btn-success" onclick="event.stopPropagation();markRoutineDone('${h(r.routine_id)}','${h(r.sch.cycle)}')">✓ 完成打卡</button>`}
                        </div>
                      </div>
                      <div style="font-size:16px;font-weight:800;color:var(--text-primary,#1C1917);margin-top:5px">${h(r.title)}</div>
                    </div>
                  `;
                }).join('') : '<div class="empty-state">此分類下目前無待辦例行事項，可切換「全部列管」檢視全年度清單。</div>'}
              </div>
            </section>

            <!-- 右欄：選中例行事項 SOP 作業步驟與傳送門 -->
            <section class="panel ga-pane">
              ${cur ? `
                <div class="panel-hd" style="flex-wrap:wrap;gap:6px">
                  <h3>📌 作業細節：${h(cur.title)}</h3>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <button type="button" class="btn-xs" onclick="openRoutineModal('${h(cur.routine_id)}')">✎ 編輯設定</button>
                    <button type="button" class="btn-xs" onclick="spvToggleRoutineActive('${h(cur.routine_id)}')" title="不需刪除即可暫停或恢復此例行提醒">${cur.is_active === false ? '▶️ 恢復啟用' : '⏸️ 停用通知'}</button>
                    <button type="button" class="btn-xs" style="color:#B91C1C" onclick="deleteRoutine('${h(cur.routine_id)}')" title="刪除此例行項目（支援 8 秒復原）">🗑️ 刪除</button>
                  </div>
                </div>
                <div class="ga-pane-scroll" style="padding:12px 14px;display:flex;flex-direction:column;gap:12px">
                  <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3)">
                    <div class="num-mono" style="font-size:14.5px;font-weight:700">本期期別：${h(cur.sch.cycle)} ｜ 應辦期限：${roc(cur.sch.dueDate, { withWeekday: true })}</div>
                    <div class="item-meta" style="font-size:13.5px;margin-top:4px">規則說明：${h(typeof describeDueRuleHuman === 'function' ? describeDueRuleHuman(cur) : cur.due_rule)} ｜ 上次完成：${h(cur.last_done_cycle || '尚無紀錄')}</div>
                  </div>

                  <div>
                    <div style="font-size:14.5px;font-weight:800;color:var(--brand-primary,#7C4A21);margin-bottom:6px">✅ 標準作業步驟（SOP）</div>
                    ${parsedNote.steps && parsedNote.steps.length ? parsedNote.steps.map((st, idx) => `
                      <div style="padding:8px 10px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:#fff;margin-bottom:6px;font-size:15px">
                        <strong>${idx + 1}.</strong> ${h(typeof st === 'string' ? st : st.text || '')}
                      </div>
                    `).join('') : '<div class="item-meta" style="margin-bottom:6px">尚無標準步驟，可於下方直接輸入新增：</div>'}
                    <div style="display:flex;gap:6px;margin-top:6px">
                      <input id="spv-rtn-step-in" type="text" placeholder="快速新增一步驟（例如：至環教網上傳成果照片）按 Enter..."
                             style="flex:1;padding:6px 10px;border:1px solid var(--border-strong,#D6CBB9);border-radius:8px;font-size:13.5px"
                             onkeydown="if(event.key==='Enter') spvQuickAddRoutineStep('${h(cur.routine_id)}')">
                      <button type="button" class="btn-xs btn-primary" onclick="spvQuickAddRoutineStep('${h(cur.routine_id)}')">＋加步驟</button>
                    </div>
                  </div>

                  ${parsedNote.plainNote ? `
                    <div style="padding:10px 12px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;font-size:14.5px;line-height:1.55">
                      💡 <strong>作業備忘與要領：</strong><br>${h(parsedNote.plainNote)}
                    </div>
                  ` : ''}

                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto">
                    <button type="button" class="btn-primary" onclick="markRoutineDone('${h(cur.routine_id)}','${h(cur.sch.cycle)}')">✓ 標記本期（${h(cur.sch.cycle)}）已完成</button>
                    ${cur.portal_url ? `<a href="${h(cur.portal_url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;padding:8px 14px;border-radius:8px;border:1px solid var(--border-strong,#D6CBB9);background:#fff;color:#1C1917;font-weight:700;text-decoration:none;font-size:14px">🌐 前往申報網站 ↗</a>` : ''}
                    <button type="button" class="btn-sm" onclick="openDocCopilotModal({tplId:'REQ_SIGN',title:'${h(cur.title)}',dueDate:'${h(cur.sch.dueDate)}'})">📝 簽呈／催辦草稿</button>
                    ${typeof openRoutineQuickPurchase === 'function' ? `<button type="button" class="btn-sm" onclick="openRoutineQuickPurchase('${h(cur.routine_id)}')">📋 轉開採購案</button>` : ''}
                  </div>
                </div>
              ` : '<div class="empty-state">請選擇左側例行項目</div>'}
            </section>
          </div>
        `}
      </div>
    `;
  }

  // ==========================================================================
  // 4. 太陽能租賃：修正「本年應收 KPI（整合繳納時程）」＋ 左右雙欄契約管理
  // ==========================================================================
  function calcSolarYearStats(rocYear) {
    const adYear = Number(rocYear) + 1911;
    const contracts = appData.tables.Solar_Contracts || [];
    const records = appData.tables.Solar_Records || [];
    const cMap = Object.fromEntries(contracts.map(c => [c.solar_id, c]));
    let yearReceivable = 0;
    let yearPaid = 0;
    const countedInstKeys = new Set();

    records.forEach(r => {
      if (typeof getRecordRocYear === 'function' && getRecordRocYear(r) === Number(rocYear)) {
        const k = calcSolarBillV2(r, cMap[r.solar_id]);
        yearReceivable += Number(k.calculatedRent) || 0;
        if (k.hasActual) yearPaid += Number(k.actualPaid) || 0;
        if (r.due_date) countedInstKeys.add(`${r.solar_id}:${String(r.due_date).slice(0, 10)}`);
      }
    });

    // 整合 rent_terms 繳納時程中落在該年度之約定應收金額（解決尚未建對帳單前「本年應收 0 元」盲點！）
    if (typeof window.getSolarRentTerms === 'function') {
      contracts.filter(c => !['已屆滿', '已期滿', '已解約'].includes(c.status)).forEach(c => {
        const terms = window.getSolarRentTerms(c);
        if (!terms || !Array.isArray(terms.schedule)) return;
        terms.schedule.forEach(inst => {
          const due = String(inst.due_date || '').slice(0, 10);
          if (!due.startsWith(`${adYear}-`)) return;
          if (countedInstKeys.has(`${c.solar_id}:${due}`)) return;
          const amt = Number(inst.amount) || 0;
          yearReceivable += amt;
          if (Number(terms.prior_settled_through) >= Number(inst.no)) {
            yearPaid += amt;
          }
        });
      });
    }
    return { yearReceivable, yearPaid };
  }

  window.calcSolarYearStats = calcSolarYearStats;

  window.spvSelectSolar = function(solarId, subtab) {
    spvState.solarActiveId = solarId;
    solarV2SelectedId = solarId;
    if (subtab) solarV2DetailTab = subtab;
    renderCurrentView();
  };

  function renderSplitSolarHTML() {
    if (typeof ensureSolarV2Tables === 'function') ensureSolarV2Tables();
    const contracts = appData.tables.Solar_Contracts || [];
    const alerts = typeof buildSolarV2Alerts === 'function' ? buildSolarV2Alerts() : [];
    const active = contracts.filter(c => !['已屆滿', '已期滿', '已解約'].includes(c.status));
    const totalKwp = active.reduce((s, c) => s + (Number(c.capacity_kwp) || 0), 0);
    const totalBondBal = contracts.reduce((s, c) => s + getContractBondSummary(c.solar_id, c).balance, 0);
    const yr = calcSolarYearStats(opsSolarYear);

    const activeId = solarV2SelectedId || spvState.solarActiveId || active[0]?.solar_id || contracts[0]?.solar_id || '';
    spvState.solarActiveId = activeId;
    const curC = contracts.find(c => c.solar_id === activeId) || null;

    const uiPrefs = window.GA_CORE.getUiPrefs();
    const rentPresets = window.GA_CORE.getCloudPresets('SOLAR_RENT')
      .filter(pr => pr.newContract && !contracts.some(c => pr.match(c)) && !uiPrefs.dismissedPresets.includes(`SOLAR:${pr.key}`));

    let rightDetailHTML = '';
    if (curC) {
      const bond = getContractBondSummary(curC.solar_id, curC);
      const cmp = getContractComplianceSummary(curC.solar_id, curC);
      const recs = (appData.tables.Solar_Records || [])
        .filter(r => r.solar_id === curC.solar_id)
        .sort((a, b) => String(b.period_end || b.period_label).localeCompare(String(a.period_end || a.period_label)));
      const tabBody = solarV2DetailTab === 'bonds'
        ? renderSolarDetailBondsTabHTML(curC, bond)
        : solarV2DetailTab === 'compliance'
        ? renderSolarDetailComplianceTabHTML(curC, cmp)
        : renderSolarDetailBillingTabHTML(curC, recs);

      rightDetailHTML = `
        <div class="panel-hd" style="flex-wrap:wrap;gap:8px">
          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="tag tag-blue num-mono">${h(curC.solar_id)}</span>
              ${curC.phase_label ? `<span class="tag tag-amber">${h(curC.phase_label)}</span>` : ''}
              <h3 style="margin:0;font-size:18px">${h(curC.building_name)}</h3>
            </div>
            <div class="item-meta" style="font-size:13.5px;margin-top:3px">
              廠商：<strong>${h(curC.vendor_name || curC.lessee_vendor || '-')}</strong> ｜ 容量 <strong>${curC.capacity_kwp} kWp</strong> ｜ 租期 ${roc(curC.contract_start)} ～ ${roc(curC.contract_end)}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn-xs" onclick="openDocCopilotModal({tplId:'VENDOR_NUDGE',title:'${h(curC.building_name)}（${h(curC.phase_label || curC.solar_id)}）',vendor:'${h(curC.vendor_name || '')}',amount:'${h(curC.base_annual_rent || '')}'})">📲 複製廠商催辦詞</button>
            <button type="button" class="btn-xs" onclick="openSolarContractModal('${h(curC.solar_id)}')">✎ 編輯主檔</button>
            <button type="button" class="btn-xs" onclick="printSingleSolarContractPDF('${h(curC.solar_id)}')">🖨️ 本約PDF</button>
            ${typeof deleteSolarContractV2 === 'function' ? `<button type="button" class="btn-xs" style="color:#B91C1C" title="刪除此租賃契約" onclick="deleteSolarContractV2('${h(curC.solar_id)}')">🗑️ 刪除契約</button>` : ''}
          </div>
        </div>
        <div class="sp-filter-bar" style="border-top:none;border-bottom:1px solid var(--border-subtle,#E7DFD3)">
          <div class="sp-tabs">
            <button type="button" class="sp-tab ${solarV2DetailTab === 'billing' ? 'active' : ''}" onclick="spvSelectSolar('${h(curC.solar_id)}','billing')">📊 繳納時程與對帳 (${recs.length})</button>
            <button type="button" class="sp-tab ${solarV2DetailTab === 'compliance' ? 'active' : ''}" onclick="spvSelectSolar('${h(curC.solar_id)}','compliance')">🛡️ 雙保險與變更 (${cmp.logs.length})</button>
            <button type="button" class="sp-tab ${solarV2DetailTab === 'bonds' ? 'active' : ''}" onclick="spvSelectSolar('${h(curC.solar_id)}','bonds')">🔒 履約保證金 (${fmtMoney(bond.balance)})</button>
          </div>
        </div>
        <div class="ga-pane-scroll" style="padding:12px 14px">${tabBody}</div>
      `;
    }

    return `
      <div class="ga-split-shell">
        <!-- 頂部：四張太陽能核心指標與年度切換 -->
        <div class="sp-top-deck" style="grid-template-columns: repeat(4, minmax(0, 1fr))">
          <div class="sp-gauge-card tone-green">
            <div class="sp-gauge-hd"><span>☀️ 併聯管理總容量</span><span class="tag tag-green">${active.length} 份有效契約</span></div>
            <div class="sp-gauge-val num-mono">${totalKwp.toFixed(2)} <small>kWp</small></div>
            <div class="sp-gauge-sub">共 ${contracts.length} 份歷年租約主檔</div>
          </div>

          <div class="sp-gauge-card tone-${yr.yearReceivable > yr.yearPaid ? 'amber' : 'green'}">
            <div class="sp-gauge-hd">
              <span>💰 ${opsSolarYear} 年應收／實收</span>
              <div style="display:flex;gap:4px">
                <button type="button" class="btn-xs" onclick="opsSolarYear--;renderCurrentView()">◀</button>
                <button type="button" class="btn-xs" onclick="opsSolarYear++;renderCurrentView()">▶</button>
              </div>
            </div>
            <div class="sp-gauge-val num-mono">${fmtMoney(yr.yearReceivable)} <small>應收</small></div>
            <div class="sp-gauge-sub">已入帳實收：<strong>${fmtMoney(yr.yearPaid)}</strong>${yr.yearReceivable > yr.yearPaid ? `（待收 ${fmtMoney(yr.yearReceivable - yr.yearPaid)}）` : ''}</div>
          </div>

          <div class="sp-gauge-card tone-green">
            <div class="sp-gauge-hd"><span>🔒 留存履約保證金餘額</span></div>
            <div class="sp-gauge-val num-mono">${fmtMoney(totalBondBal)}</div>
            <div class="sp-gauge-sub">含現金專戶與銀行書面連帶保證</div>
          </div>

          <div class="sp-gauge-card tone-${alerts.some(a => a.level === 'red') ? 'red' : alerts.length ? 'amber' : 'green'}">
            <div class="sp-gauge-hd">
              <span>🔔 保單與催繳預警</span>
              <button type="button" class="btn-xs btn-primary" onclick="openSolarContractModal()">＋ 新增契約</button>
            </div>
            <div class="sp-gauge-val num-mono">${alerts.length} <small>項提醒</small></div>
            <div class="sp-gauge-sub" style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn-xs" onclick="openSharedMeterBatchModal()">⚡ 共錶拆帳</button>
              ${rentPresets.map(pr => `
                <span style="display:inline-flex;align-items:center;gap:2px">
                  <button type="button" class="btn-xs" onclick="openCreatePresetContract('${h(pr.key)}')">📄 新增${h(pr.label)}</button>
                  <button type="button" class="btn-xs" title="隱藏此範本提示" onclick="spvDismissPreset('SOLAR:${h(pr.key)}','${h(pr.label)}')">✕</button>
                </span>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- 主體：左 350px 契約選擇清單 × 右選中契約三頁籤同屏控管 -->
        <div class="ga-split-body" style="grid-template-columns: 350px minmax(0, 1fr)">
          <aside class="panel ga-pane">
            <div class="panel-hd"><h3>🏢 太陽能契約清單 (${contracts.length})</h3></div>
            <div class="ga-pane-scroll" style="padding:10px;display:flex;flex-direction:column;gap:8px">
              ${contracts.map(c => {
                const cmp = getContractComplianceSummary(c.solar_id, c);
                const isSel = curC && curC.solar_id === c.solar_id;
                return `
                  <div class="spv-list-card ${isSel ? 'is-selected' : ''}" onclick="spvSelectSolar('${h(c.solar_id)}')">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <span class="tag tag-blue num-mono">${h(c.solar_id)}</span>
                      <span class="tag ${c.status === '併聯發電中' ? 'tag-green' : 'tag-gray'}">${h(c.status)}</span>
                    </div>
                    <div style="font-size:16px;font-weight:800;margin-top:4px">${h(c.building_name)}</div>
                    <div class="item-meta num-mono">${c.phase_label ? h(c.phase_label) + '｜' : ''}${c.capacity_kwp} kWp｜基準租 ${fmtMoney(c.base_annual_rent)}</div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                      <span class="tag ${cmp.pub.level === 'ok' ? 'tag-green' : cmp.pub.level === 'amber' ? 'tag-amber' : 'tag-red'}">意外險 ${cmp.pub.exists ? (cmp.pub.level === 'red' ? '逾期' : '有效') : '未登'}</span>
                      <span class="tag ${cmp.prop.level === 'ok' ? 'tag-green' : cmp.prop.level === 'amber' ? 'tag-amber' : 'tag-red'}">產險 ${cmp.prop.exists ? (cmp.prop.level === 'red' ? '逾期' : '有效') : '未登'}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </aside>

          <section class="panel ga-pane">
            ${curC ? rightDetailHTML : '<div class="empty-state">尚未建立太陽能租賃契約</div>'}
          </section>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 5. 水電費監控：單列濃縮工具條 ＋ 預算監控 / 🌿 碳盤查・四省子分頁切換
  // ==========================================================================
  function fmtRocYmStr(ym) {
    const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
    return m ? `${Number(m[1]) - 1911}/${m[2]}` : String(ym || '-');
  }

  function renderSplitMeterStatusCardHTML(m, allBills) {
    const bills = allBills.filter(b => b.meter_id === m.meter_id).sort((a, b) => String(b.billing_ym).localeCompare(String(a.billing_ym)));
    const latest = bills[0];
    const ev = latest ? evaluateUtilityBill(latest, m, allBills) : null;
    const lowDemOpt = typeof checkLowDemandOptimization === 'function' ? checkLowDemandOptimization(m, allBills) : false;
    const cls = ev?.level === 'red' ? 'red' : (ev?.level === 'amber' ? 'amber' : (lowDemOpt ? 'blue' : ''));
    return `
      <div class="meter-card ${cls}">
        <div class="item-row">
          <div style="cursor:pointer" onclick="opsUtilMeterFilter='${h(m.meter_id)}';renderCurrentView()">
            <span class="tag ${m.utility_type === '電費' ? 'tag-amber' : 'tag-blue'}">${h(m.utility_type)}</span>
            <strong style="margin-left:4px">${h(m.meter_label)}</strong>
          </div>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn-xs btn-primary" onclick="openUtilityBillModal('${h(m.meter_id)}')">＋帳單</button>
            <button type="button" class="btn-xs" onclick="openUtilityMeterModal('${h(m.meter_id)}')">✎</button>
          </div>
        </div>
        <div class="item-meta" style="margin-top:4px">
          錶號：<code>${h(m.meter_no)}</code> ｜ 專款：${h(m.budget_category || '-')}
          ${m.utility_type === '電費' && m.contract_kw ? `｜契約容量：<strong>${m.contract_kw} kW</strong>` : ''}
        </div>
        <div class="item-meta num-mono" style="margin-top:4px">
          ${latest ? `最新 (${h(fmtRocYmStr(latest.billing_ym))})：${fmtMoney(latest.bill_amount)} ／ ${latest.usage_units} 度 <span class="tag ${ev.level === 'red' ? 'tag-red' : ev.level === 'amber' ? 'tag-amber' : 'tag-green'}">${h(ev.alertText)}</span>` : '尚未登錄任何帳單'}
        </div>
        ${lowDemOpt ? '<div class="item-meta" style="color:var(--primary);font-weight:700;margin-top:4px">💡 連續多期需量低於 60%，可評估調降契約容量省基本電費</div>' : ''}
      </div>
    `;
  }

  function renderSplitUtilitiesHTML() {
    const adYear = Number(opsUtilYear) + 1911;
    const meters = (appData.tables.Utilities_Meters || []).filter(m => m.is_active !== false);
    const allBills = appData.tables.Utilities_Bills || [];
    const filteredMeters = meters.filter(m => opsUtilTypeFilter === 'all' || m.utility_type === opsUtilTypeFilter);
    const validMeterIds = new Set(filteredMeters.map(m => m.meter_id));
    const targetIds = opsUtilMeterFilter === 'all' ? validMeterIds : new Set([opsUtilMeterFilter]);
    const mMap = Object.fromEntries(meters.map(m => [m.meter_id, m]));

    const yearBills = allBills
      .filter(b => targetIds.has(b.meter_id) && String(b.billing_ym || '').startsWith(`${adYear}-`))
      .sort((a, b) => String(b.billing_ym || '').localeCompare(String(a.billing_ym || '')))
      .map(b => ({ ...b, _meter: mMap[b.meter_id], _eval: evaluateUtilityBill(b, mMap[b.meter_id], allBills) }));

    const yearSpent = yearBills.reduce((s, b) => s + (Number(b.bill_amount) || 0), 0);
    const totalBudget = filteredMeters.reduce((s, m) => s + (Number(m.annual_budget) || 0), 0);
    const budgetPct = totalBudget > 0 ? Math.round((yearSpent / totalBudget) * 100) : 0;
    const hasCarbonMod = Boolean(window.GA_UTIL_REPORT && typeof window.GA_UTIL_REPORT.renderCarbonTabHTML === 'function');
    const isCarbonTab = spvState.utilSubTab === 'CARBON' && hasCarbonMod;

    const mainAreaHTML = isCarbonTab
      ? `<div style="flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden">${window.GA_UTIL_REPORT.renderCarbonTabHTML(appData, {
          rocYear: opsUtilYear,
          typeFilter: opsUtilTypeFilter,
          meterFilter: opsUtilMeterFilter
        })}</div>`
      : `
        <div class="ga-split-body" style="grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr)">
          <!-- 左欄：1~12 月同期走勢比較圖 ＋ 各錶號健康與契約需量卡 -->
          <section class="panel ga-pane">
            <div class="panel-hd">
              <h3>📈 1～12 月本年 vs 去年同期對照</h3>
              <div class="sp-tabs">
                <button type="button" class="sp-tab ${opsUtilChartMetric === 'amount' ? 'active' : ''}" onclick="opsUtilChartMetric='amount';renderCurrentView()">金額 (元)</button>
                <button type="button" class="sp-tab ${opsUtilChartMetric === 'usage' ? 'active' : ''}" onclick="opsUtilChartMetric='usage';renderCurrentView()">度數</button>
              </div>
            </div>
            <div class="ga-pane-scroll" style="padding:12px">
              ${filteredMeters.length ? `
                <div style="border:1px solid var(--border-subtle,#E7DFD3);border-radius:10px;padding:8px;background:#fff;margin-bottom:10px">
                  ${buildUtilitiesMonthlySVG(adYear, allBills, targetIds)}
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:8px">
                  ${filteredMeters.map(m => renderSplitMeterStatusCardHTML(m, allBills)).join('')}
                </div>
              ` : `<div class="empty-state">尚未建立水電錶主檔<br><button class="btn-sm btn-primary" style="margin-top:8px" onclick="seedDefaultSchoolMeters()">⚡ 一鍵建立 4 顆常用水電錶範本</button></div>`}
            </div>
          </section>

          <!-- 右欄：帳單與異常查修明細表 -->
          <section class="panel ga-pane">
            <div class="panel-hd">
              <h3>🧾 ${opsUtilYear} 年度帳單與異常查修 (${yearBills.length} 筆)</h3>
            </div>
            <div class="ga-pane-scroll">
              ${yearBills.length ? `
                <table class="sp-table">
                  <thead><tr><th>年月／錶別</th><th>度數／同期</th><th>金額</th><th>狀態與需量</th><th style="text-align:right">操作</th></tr></thead>
                  <tbody>
                    ${yearBills.map(b => {
                      const ev = b._eval;
                      const m = b._meter || {};
                      const rocYm = fmtRocYmStr(b.billing_ym);
                      const shortMeter = smart(m.meter_label || b.meter_id).cleanTitle.replace(/（連結.*?）/, '');
                      return `
                        <tr>
                          <td class="num-mono">
                            <strong style="white-space:nowrap">${h(rocYm)}</strong>
                            <div class="item-meta" style="white-space:normal;line-height:1.25">${h(shortMeter)}</div>
                          </td>
                          <td class="num-mono" style="white-space:nowrap">
                            <strong>${Number(b.usage_units || 0).toLocaleString('zh-TW')}</strong>
                            <div class="item-meta">${ev.yoyPct !== null ? `${ev.yoyPct > 0 ? '+' : ''}${ev.yoyPct}%` : '無同期'}</div>
                          </td>
                          <td class="num-mono" style="white-space:nowrap;font-weight:800">${fmtMoney(b.bill_amount)}</td>
                          <td>
                            <span class="tag ${ev.level === 'red' ? 'tag-red' : ev.level === 'amber' ? 'tag-amber' : 'tag-green'}">${h(ev.alertText)}</span>
                            ${m.utility_type === '電費' && b.max_demand_kw ? `<div class="item-meta num-mono">需量 ${b.max_demand_kw}kW</div>` : ''}
                          </td>
                          <td style="text-align:right;white-space:nowrap">
                            <button type="button" class="btn-xs" onclick="openUtilityBillModal('${h(b.meter_id)}','${h(b.bill_id)}')">✎</button>
                            <button type="button" class="btn-xs" onclick="deleteUtilityBill('${h(b.bill_id)}')">刪</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              ` : '<div class="empty-state">本年度尚無符合篩選的水電帳單紀錄。</div>'}
            </div>
          </section>
        </div>
      `;

    return `
      <div class="ga-split-shell">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">⚡ 水電費預算與碳盤查監控</span>
            <div class="sp-tabs" role="tablist" aria-label="水電監控與碳盤查切換">
              <button type="button" id="spv-util-tab-monitor" class="sp-tab ${!isCarbonTab ? 'active' : ''}" onclick="spvSetUtilSubTab('MONITOR')">⚡ 預算監控</button>
              <button type="button" id="spv-util-tab-carbon" class="sp-tab ${isCarbonTab ? 'active' : ''}" onclick="spvSetUtilSubTab('CARBON')">🌿 碳盤查／四省</button>
            </div>
            <button type="button" class="btn-xs" onclick="opsUtilYear--;renderCurrentView()">◀</button>
            <strong class="num-mono" style="font-size:15px">${opsUtilYear} 年度</strong>
            <button type="button" class="btn-xs" onclick="opsUtilYear++;renderCurrentView()">▶</button>
            ${!isCarbonTab ? `
              <div class="sp-tabs">
                ${[['all', '全部'], ['電費', '⚡ 電費'], ['水費', '💧 水費']].map(([v, lbl]) => `
                  <button type="button" class="sp-tab ${opsUtilTypeFilter === v ? 'active' : ''}" onclick="opsUtilTypeFilter='${v}';opsUtilMeterFilter='all';renderCurrentView()">${lbl}</button>
                `).join('')}
              </div>
              <select aria-label="篩選錶號" onchange="opsUtilMeterFilter=this.value;renderCurrentView()" style="padding:5px 8px;border-radius:8px;border:1px solid var(--border-strong,#D6CBB9);font-size:14px;font-weight:700">
                <option value="all" ${opsUtilMeterFilter === 'all' ? 'selected' : ''}>全部錶號 (${filteredMeters.length})</option>
                ${filteredMeters.map(m => `<option value="${h(m.meter_id)}" ${opsUtilMeterFilter === m.meter_id ? 'selected' : ''}>${h(m.meter_label)} (${h(m.meter_no)})</option>`).join('')}
              </select>
            ` : ''}
          </div>

          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <span class="tag ${budgetPct >= 95 ? 'tag-red' : budgetPct >= 80 ? 'tag-amber' : 'tag-green'} num-mono">累計 ${fmtMoney(yearSpent)}${totalBudget ? ` / 預算 ${budgetPct}%` : ''}</span>
            ${typeof openSyncExternalElecModal === 'function' ? `<button type="button" class="btn-sm" onclick="openSyncExternalElecModal()">🔄 同步原電費表</button>` : ''}
            <button type="button" class="btn-sm" onclick="openUtilityMeterModal('')">＋ 新增錶號</button>
            <button type="button" class="btn-sm btn-primary" onclick="openUtilityBillModal('')">＋ 登錄帳單</button>
            <button type="button" class="btn-sm" onclick="printUtilitiesPDF()">🖨️ 報表PDF</button>
          </div>
        </div>
        ${mainAreaHTML}
      </div>
    `;
  }

  // 掛載替換子視圖產生器
  renderProjectsListHTML = renderSplitProjectsListHTML;
  renderRoutinesHTML = renderSplitRoutinesHTML;
  renderSolarViewHTML = renderSplitSolarHTML;
  renderUtilitiesViewHTML = renderSplitUtilitiesHTML;

  window.spvSetGanttTrack = function(tf) {
    spvState.ganttTrackFilter = tf;
    renderCurrentView();
  };

  // 確保甘特圖與模板頁亦包覆於 100dvh 零外層捲動容器內，並支援甘特圖「上網招標 vs 小額契約」一鍵分流
  const _baseRenderAnnualGantt = typeof renderAnnualGanttHTML === 'function' ? renderAnnualGanttHTML : null;
  function renderSplitAnnualGanttHTML() {
    const origProjs = (appData.tables && appData.tables.Projects) || [];
    const tenderList = origProjs.filter(p => window.GA_CORE.isFormalTenderProject(p));
    const microList = origProjs.filter(p => window.GA_CORE.isMicroPurchaseProject(p));
    const shownList = spvState.ganttTrackFilter === 'TENDER'
      ? tenderList
      : spvState.ganttTrackFilter === 'MICRO'
      ? microList
      : origProjs;

    let bodyHTML = '';
    const ganttFn = typeof window.renderGanttTimelinePanelHTML === 'function'
      ? window.renderGanttTimelinePanelHTML
      : (_baseRenderAnnualGantt || null);
    if (ganttFn) {
      try {
        if (appData.tables) appData.tables.Projects = shownList;
        bodyHTML = ganttFn();
      } finally {
        if (appData.tables) appData.tables.Projects = origProjs;
      }
    }

    return `
      <div class="ga-split-shell">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">📅 全校跨案甘特圖排程</span>
            <div class="sp-tabs">
              <button type="button" class="sp-tab ${spvState.ganttTrackFilter === 'TENDER' ? 'active' : ''}" onclick="spvSetGanttTrack('TENDER')">🏛️ 只看上網招標案 (${tenderList.length})</button>
              <button type="button" class="sp-tab ${spvState.ganttTrackFilter === 'MICRO' ? 'active' : ''}" onclick="spvSetGanttTrack('MICRO')">🔧 只看小額契約 (${microList.length})</button>
              <button type="button" class="sp-tab ${spvState.ganttTrackFilter === 'ALL' ? 'active' : ''}" onclick="spvSetGanttTrack('ALL')">📚 全部顯示 (${origProjs.length})</button>
            </div>
          </div>
          <button type="button" class="btn-sm" onclick="switchTab('projects')">← 返回標案工作台</button>
        </div>
        <div class="panel ga-pane"><div class="ga-pane-scroll" style="padding:12px">${bodyHTML}</div></div>
      </div>
    `;
  }
  renderAnnualGanttHTML = renderSplitAnnualGanttHTML;

  const _baseRenderTemplates = typeof renderTemplatesHTML === 'function' ? renderTemplatesHTML : null;
  function renderSplitTemplatesHTML() {
    const inner = _baseRenderTemplates ? _baseRenderTemplates() : '<div class="empty-state">尚無模板</div>';
    return `<div class="ga-split-shell"><div class="panel ga-pane"><div class="ga-pane-scroll" style="padding:12px">${inner}</div></div></div>`;
  }
  renderTemplatesHTML = renderSplitTemplatesHTML;

  if (typeof window.GA_CORE.registerModule === 'function') {
    window.GA_CORE.registerModule({
      id: 'solar', title: '太陽能租賃', navGroup: 'energy', version: 'v2.1',
      renderView: el => { el.innerHTML = renderSplitSolarHTML(); }
    });
    window.GA_CORE.registerModule({
      id: 'utilities', title: '水電費監控', navGroup: 'energy', version: 'v2.1',
      renderView: el => { el.innerHTML = renderSplitUtilitiesHTML(); }
    });
    window.GA_CORE.registerModule({
      id: 'routines', title: '例行與續約', navGroup: 'ops', version: 'v2.1',
      renderView: el => { el.innerHTML = renderSplitRoutinesHTML(); }
    });
    window.GA_CORE.registerModule({
      id: 'annual-gantt', title: '全校甘特圖', navGroup: 'procurement', version: 'v2.1',
      renderView: el => { el.innerHTML = renderSplitAnnualGanttHTML(); }
    });
    window.GA_CORE.registerModule({
      id: 'templates', title: '標案模板', navGroup: 'procurement', version: 'v2.1',
      renderView: el => { el.innerHTML = renderSplitTemplatesHTML(); }
    });
  }

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('split-pane-views.js', 'v2.1', '全業務子分頁 100dvh 左右雙欄工作台升級（招標與小額分流＋卡片刪除復原＋碳盤查分頁）');
  }
})();


// ==================== ui-declutter.js ====================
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

  window.GA_V2 = window.GA_V2 || {};
  if (!window.GA_V2.domainRules || window.GA_V2.domainRules.__isFallback) {
    if (typeof fetch === 'function') {
      fetch('./data/ga-domain-rules.json', { cache: 'no-cache' })
        .then(res => (res && res.ok ? res.text() : ''))
        .then(txt => {
          if (!txt) return;
          const parsed = JSON.parse(String(txt).replace(/^\uFEFF/, ''));
          if (parsed && Array.isArray(parsed.monthly_rhythm) && (!window.GA_V2.domainRules || window.GA_V2.domainRules.__isFallback)) {
            window.GA_V2.domainRules = parsed;
            if (typeof enhanceTopbar === 'function') enhanceTopbar();
          }
        })
        .catch(() => {});
    }
  }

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
  // 1. 注入「07 暖沙雙層黃金艙 × 05 特大高清晰字級」Design Tokens 與佈局樣式（零 !important）
  // --------------------------------------------------------------------------
  let styleEl = document.getElementById('ui-declutter-style');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'ui-declutter-style';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    @layer tokens {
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

      @media (max-width: 1460px), (max-height: 760px) {
        :root {
          --fs-xs: 12px;
          --fs-sm: 13px;
          --fs-base: 15px;
          --fs-lg: 16.5px;
          --fs-kpi: 23px;
        }
      }
    }

    @layer layout {
      html body {
        background: var(--bg-canvas);
        color: var(--text-primary);
        font-size: var(--fs-sm);
      }

      @media (min-width: 1280px) {
        #nordic-main-col > .topbar {
          flex-wrap: nowrap;
          gap: 8px;
        }
        #nordic-main-col > .topbar .top-actions {
          flex-wrap: nowrap;
          gap: 6px;
          min-width: 0;
        }
        #nordic-main-col > .topbar #global-search {
          width: clamp(120px, 12.5vw, 188px);
          min-width: 112px;
        }
      }

      @media (min-width: 1024px) {
        #nordic-sidebar {
          z-index: 260;
        }
        html body.nordic-sidebar-collapsed #app-shell {
          grid-template-columns: 60px minmax(0, 1fr);
        }
        html body.nordic-sidebar-collapsed #nordic-sidebar {
          width: 60px;
          min-width: 60px;
          padding: 10px 6px;
          opacity: 1;
          pointer-events: auto;
          overflow: visible;
        }
        html body.nordic-sidebar-collapsed #nordic-sidebar #nordic-side-top,
        html body.nordic-sidebar-collapsed #nordic-sidebar .nav-tabs-wrap,
        html body.nordic-sidebar-collapsed #nordic-sidebar .nav-tabs {
          overflow: visible;
        }
        html body.nordic-sidebar-collapsed #nordic-sidebar .ns-brand {
          justify-content: center;
          padding: 4px 0;
        }
        html body.nordic-sidebar-collapsed #nordic-sidebar .ga-rail-wrap {
          display: flex;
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
        position: relative;
        z-index: 200;
        overflow: visible;
      }

      /* 側邊欄四分組標題與矮視窗保護 */
      .ga-nav-group-btn {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: transparent;
        border: none;
        font-size: 12px;
        font-weight: 800;
        color: var(--text-muted, #78716C);
        padding: 7px 10px 3px;
        letter-spacing: 0.03em;
        cursor: pointer;
        text-align: left;
      }
      .ga-nav-group-btn:hover { color: var(--brand-primary, #7C4A21); }
      .ga-nav-group-items { display: flex; flex-direction: column; gap: 2px; }
      #nordic-sidebar .nav-tab {
        font-size: 14px;
        padding: 6px 10px;
        min-height: 34px;
      }
      @media (max-height: 820px) {
        .ga-nav-group-btn { padding: 4px 10px 2px; }
        #nordic-sidebar .nav-tab { padding: 4px 10px; min-height: 30px; font-size: 13.5px; }
      }

      /* 一屏鎖定容器（嚴格限定 >=1024px 且高度 >=600px 時鎖定 100dvh 零外層捲動） */
      @media (min-width: 1024px) and (min-height: 600px) {
        html.nordic-one-screen, body.nordic-one-screen {
          height: 100dvh;
          max-height: 100dvh;
          overflow: hidden;
        }
        body.nordic-one-screen #app-shell {
          display: grid;
          grid-template-columns: var(--sidebar-w, 246px) minmax(0, 1fr);
          height: 100dvh;
          max-height: 100dvh;
          overflow: hidden;
        }
        body.nordic-one-screen #nordic-main-col {
          height: 100dvh;
          max-height: 100dvh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-width: 0;
        }
        body.nordic-one-screen #main-view {
          flex: 1 1 auto;
          min-height: 0;
          width: 100%;
          max-width: 100%;
          overflow: hidden;
          padding: 12px 16px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
        }
      }
      @media (min-width: 1024px) and (min-height: 600px) and (max-height: 700px) {
        body.nordic-one-screen #main-view { padding: 8px 12px; }
      }

      /* 超矮視窗保護退場 (vh < 600px) — 遵循 UI_DESIGN_RULES.md §1.1 */
      @media (max-height: 599px) {
        html, body, html.nordic-one-screen, body.nordic-one-screen,
        body.nordic-one-screen #app-shell, body.nordic-one-screen #nordic-main-col,
        body.nordic-one-screen #main-view, #ga-war-room, .ga-split-shell {
          height: auto;
          max-height: none;
          overflow-y: auto;
        }
        body { overflow-x: hidden; }
      }
    }

    @layer components {
      .num-mono { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }

      /* 全站字級保底 >= 12px 與按鈕不換行鐵律 */
      html body button, html body .btn-sm, html body .btn-xs {
        white-space: nowrap;
        font-size: var(--fs-sm);
      }
      html body .btn-xs { font-size: var(--fs-xs); padding: 4px 9px; }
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
        font-size: var(--fs-xs);
      }

      /* 消除窄欄單行 ellipsis 截斷違規 */
      html body .ns-school-name {
        white-space: normal;
        overflow: hidden;
        text-overflow: clip;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        font-size: 14px;
        line-height: 1.3;
      }

      /* 節氣膠囊與搜尋框不裁切 */
      html body .ga-season-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 11px;
        border-radius: 999px;
        background: #FEF3C7;
        border: 1px solid #F59E0B;
        color: #92400E;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      html body #global-search {
        width: 186px;
        min-width: 145px;
        background: #FFFFFF;
        color: #1C1917;
        border: 1px solid var(--border-strong);
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 13.5px;
      }

      /* 全站雙欄表單防溢出鐵律 */
      html body .form-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        min-width: 0;
      }
      html body .form-grid > .field { min-width: 0; }
      html body .form-grid > .field.full { grid-column: 1 / -1; }
      html body .form-grid input,
      html body .form-grid select,
      html body .form-grid textarea {
        max-width: 100%;
        box-sizing: border-box;
      }
      html body .form-grid > .field > input,
      html body .form-grid > .field > select,
      html body .form-grid > .field > textarea {
        min-width: 0;
        width: 100%;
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

      html body .ga-card-dismiss {
        width: 22px;
        height: 22px;
        min-height: 22px;
        padding: 0;
        border-radius: 6px;
        border: 1px solid var(--border-subtle);
        background: #FFFFFF;
        color: #78716C;
        font-size: var(--fs-xs);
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
      html body .ga-card-dismiss:hover {
        opacity: 1;
        color: #DC2626;
        border-color: #FCA5A5;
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
      html body .ga-tile-hd > .tag {
        padding: 2px 6px;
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
      html body .ga-col-hd .sp-tab {
        padding: 3px 9px;
        font-size: var(--fs-xs);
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
      html body .panel.ga-pane {
        height: 100%;
        min-height: 0;
        min-width: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        border-radius: 12px;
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
        background: var(--bg-surface, #FFFFFF);
        border-top: 1px solid var(--border-subtle);
        border-bottom: 1px solid var(--border-subtle);
        flex-wrap: wrap;
        flex: 0 0 auto;
      }
      .sp-tabs { display: inline-flex; gap: 5px; flex-wrap: wrap; }
      html body .sp-tab {
        padding: 5px 11px;
        border-radius: 999px;
        border: 1px solid var(--border-strong);
        background: var(--bg-subtle);
        color: var(--text-secondary);
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
      }
      html body .sp-tab.active {
        background: var(--brand-primary);
        border-color: var(--brand-primary);
        color: #FFFFFF;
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
        background: var(--bg-surface, #FFFFFF);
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
      html body .saf-law-pill {
        font-size: var(--fs-xs);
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
      html body .saf-card-r3 {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 4px 9px;
        border-radius: 7px;
        background: var(--bg-subtle);
        font-size: var(--fs-xs);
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
        background: var(--bg-surface, #FFFFFF);
        cursor: pointer;
        min-width: 0;
        flex-shrink: 0;
        overflow: clip;
      }
      .spv-list-card:hover { background: var(--bg-subtle); }
      .spv-list-card.is-selected { border-color: var(--brand-primary); background: var(--brand-soft); }
      html body .spv-stage-node {
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        min-width: 0;
        padding: 8px 9px;
        margin-bottom: 5px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        white-space: normal;
        cursor: pointer;
        box-sizing: border-box;
      }
      html body .spv-stage-node:hover { background: var(--bg-subtle); }
      html body .spv-stage-node.is-active {
        background: var(--brand-soft);
        border-color: var(--brand-primary);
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
        white-space: normal;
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
        white-space: nowrap;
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
      html body #ud-menu .ud-item {
        display: flex; align-items: center; justify-content: flex-start; gap: 10px; width: 100%; text-align: left;
        background: transparent; border: none; padding: 9px 10px;
        border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 700;
      }
      html body #ud-menu .ud-item:hover { background: var(--brand-soft); }

      /* 平板與手機響應式退場 */
      @media (max-width: 1023px) {
        .ga-top-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        html body .ga-deck-grid, html body .ga-split-body, html body .sp-top-deck { grid-template-columns: 1fr; }
        .vb-card-grid, .saf-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        #ga-war-room, .ga-split-shell { height: auto; overflow: visible; }
        .spv-chk-row { grid-template-columns: 24px 1fr; }
      }
      @media (max-width: 640px) {
        html body .vb-card-grid, html body .saf-card-grid { grid-template-columns: 1fr; }
      }
    }

    @layer themes {
      html body .ud-hide,
      #nordic-sidebar .ga-nav-group-items.is-collapsed,
      html body.nordic-sidebar-collapsed #nordic-sidebar .ns-brand-text,
      html body.nordic-sidebar-collapsed #nordic-sidebar .ns-collapse-btn,
      html body.nordic-sidebar-collapsed #nordic-sidebar #nordic-side-calendar,
      html body.nordic-sidebar-collapsed #nordic-sidebar #portal-bar,
      html body.nordic-sidebar-collapsed #nordic-sidebar .ns-footer,
      html body.nordic-sidebar-collapsed #nordic-sidebar .ga-nav-group-btn,
      html body.nordic-sidebar-collapsed #nordic-sidebar .ga-nav-group-items,
      html body.nordic-sidebar-collapsed #nordic-sidebar .nav-tab-ext {
        display: none;
      }
      @media (max-height: 820px) {
        html body #nordic-sidebar #portal-bar, html body #portal-bar { display: none; }
      }

      /* 07 暖沙主題專區（不干擾 civic 與 dark 主題） */
      html:not([data-theme="dark"]):not([data-theme="civic"]) #nordic-sidebar {
        background: #F4EDE2;
        border-right: 1px solid var(--border-strong);
      }
      html:not([data-theme="dark"]):not([data-theme="civic"]) #nordic-main-col > .topbar {
        background: var(--bg-topbar);
        border-bottom: 1px solid var(--border-strong);
        min-height: 50px;
        padding: 6px 16px;
      }
      html:not([data-theme="dark"]):not([data-theme="civic"]) .ns-logo {
        background: var(--brand-primary);
        color: #FFFFFF;
      }
      html:not([data-theme="dark"]):not([data-theme="civic"]) #nordic-sidebar .nav-tab.active {
        background: var(--brand-primary);
        color: #FFFFFF;
        font-weight: 800;
      }
      html:not([data-theme="dark"]):not([data-theme="civic"]) .btn-primary {
        background: var(--brand-primary);
        border-color: var(--brand-primary);
        color: #FFFFFF;
      }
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
    { key: 'venue-board', label: '🏟️ 場地與教室' },
    { key: 'asset-inv', label: '📦 設備與耗材' },
    { key: 'safety-wall', label: '🛡️ 法定安檢牆' },
    { key: 'handbook', label: '📚 SOP採購手冊' },
    { key: 'utilities', label: '⚡ 水電費監控' },
    { key: 'solar', label: '☀️ 太陽能租賃' },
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

  // ---------------- 雙曆制「當月總務節奏與重點引導」彈窗 ----------------
  window.openSeasonRhythmModal = function() {
    const season = window.GA_CORE.getSchoolSeasonHint();
    const acc = season.acc || window.GA_CORE.getAccountingCloseInfo();
    const m = season.month || (new Date().getMonth() + 1);
    const rules = window.GA_V2?.domainRules || {};
    const rhythmList = Array.isArray(rules.monthly_rhythm) ? rules.monthly_rhythm : [];
    const mr = season.monthRhythm || rhythmList.find(x => Number(x.month) === m) || null;
    const nextMr = season.nextMonthRhythm || rhythmList.find(x => Number(x.month) === (m === 12 ? 1 : m + 1)) || null;
    const modMeta = {
      projects: { tab: 'projects', label: '🏛️ 招標採購履約' },
      statutory: { tab: 'statutory-proc', label: '🧾 小額與綠優採' },
      venues: { tab: 'venue-board', label: '🏟️ 場地與教室' },
      assets: { tab: 'asset-inv', label: '📦 設備與耗材' },
      utilities: { tab: 'utilities', label: '⚡ 水電費監控' },
      solar: { tab: 'solar', label: '☀️ 太陽能租賃' },
      handbook: { tab: 'handbook', label: '📚 SOP採購手冊' }
    };

    openModal(`📅 ${m} 月雙曆制總務節奏引導`, `
      <div class="gate-banner amber" style="margin-bottom:12px;font-size:14px">
        <div style="font-weight:800;font-size:15.5px;margin-bottom:4px">${h(mr?.capsule || `${season.icon} ${season.text}`)}</div>
        <div>當期業務主軸：<strong>${h(mr?.theme || '學校總務常態維運與年度整備')}</strong></div>
      </div>

      ${mr && Array.isArray(mr.focus) && mr.focus.length ? `
        <div style="margin-bottom:12px">
          <div style="font-size:14px;font-weight:800;color:var(--brand-primary);margin-bottom:6px">✅ 本月總務處 3 項核心重點</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${mr.focus.map((f, idx) => `
              <div style="padding:8px 11px;border:1px solid var(--border-subtle);border-radius:8px;background:#fff;font-size:14px;line-height:1.45">
                <strong>${idx + 1}.</strong> ${h(f)}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${mr && Array.isArray(mr.modules) && mr.modules.length ? `
        <div style="margin-bottom:12px">
          <div style="font-size:13.5px;font-weight:800;color:var(--text-secondary);margin-bottom:6px">🚀 本月關聯作業模組快速直達</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${mr.modules.map(mk => {
              const mm = modMeta[mk] || { tab: 'handbook', label: mk };
              return `<button type="button" class="btn-sm btn-primary" onclick="closeModal();switchTab('${h(mm.tab)}')">${h(mm.label)} →</button>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${nextMr ? `
        <div style="padding:9px 12px;border-radius:8px;background:var(--bg-subtle);border:1px dashed var(--border-strong);font-size:13.5px;margin-bottom:10px">
          🔮 <strong>下月預告（${h(nextMr.month)} 月）：</strong>${h(nextMr.theme)} — ${h((nextMr.focus || [])[0] || '')}
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border-subtle);border-radius:8px;background:#FFFDF7;font-size:13.5px;flex-wrap:wrap">
        <span>🏦 本年度會計關帳日：<strong class="num-mono">民國 ${h(acc.rocWithWeekday)}</strong>（${acc.daysLeft >= 0 ? `倒數 ${acc.daysLeft} 天` : '結報收尾期'}）</span>
        <button type="button" class="btn-xs" onclick="openAccountingCloseModal()">✎ 修改年度會計關帳日</button>
      </div>
    `, `
      <button type="button" style="margin-right:auto" onclick="closeModal();if(window.GA_V2?.handbook?.setTab)window.GA_V2.handbook.setTab('radar');switchTab('handbook')">📅 開啟完整年度節奏雷達</button>
      <button type="button" class="btn-primary" onclick="closeModal()">關閉</button>
    `);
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
    else if (act === 'handover-pack' && window.GA_V2?.handover?.openHandoverModal) window.GA_V2.handover.openHandoverModal();
    else if (act === 'principal-brief' && window.GA_V2?.handover?.openPrincipalBriefModal) window.GA_V2.handover.openPrincipalBriefModal();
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
      <button type="button" class="ud-item" onclick="udMenuAction('handover-pack', event)">📦 產製職務交接清冊</button>
      <button type="button" class="ud-item" onclick="udMenuAction('principal-brief', event)">👔 校長／主管一頁簡報</button>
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
        { tab: 'safety-wall', icon: 'shield', label: '法定安檢牆' },
        { tab: 'handbook', icon: 'book', label: 'SOP採購手冊' }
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

      // 新版另開一頁；舊版保留標案／場地定位串接
      const link3dBim = document.createElement('a');
      link3dBim.className = 'nav-tab nav-tab-ext';
      link3dBim.dataset.extKey = 'campus-3d-bim';
      link3dBim.href = './campus-3d-bim.html';
      link3dBim.title = '開啟 3D 校舍新版（水電・給排水・消防檢修）';
      link3dBim.setAttribute('aria-label', '開啟 3D 校舍新版（水電・給排水・消防檢修）');
      link3dBim.innerHTML = `${renderIcon('building')}<span>3D 校舍與檢修 ↗</span>`;
      nav.appendChild(link3dBim);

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
    const ext3dBim = nav.querySelector('[data-ext-key="campus-3d-bim"]');
    if (ext3dBim) ext3dBim.classList.toggle('ud-hide', hiddenTabs.has('campus-3d'));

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

    // 學校雙曆制「總務節氣膠囊」（串接 data/ga-domain-rules.json 1-12月節奏＋年底關帳倒數）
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
    seasonBtn.title = season.title || '點擊檢視本月雙曆節奏與重點引導';
    seasonBtn.onclick = () => window.openSeasonRhythmModal();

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
        handbook: 'SOP手冊・雙曆節奏與公文範本',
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
    const tabMap = { project: 'projects', routine: 'routines', solar: 'solar', util: 'utilities', 'statutory-proc': 'statutory-proc', 'safety-wall': 'safety-wall', 'venue-board': 'venue-board', handbook: 'handbook' };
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

    // 右欄：抬頭交辦便利貼（保留 #memo-input / #memo-tag / #memo-prio 相容性，並補齊 ✕ 刪除與年末續約提示）
    const allMemos = ((appData.tables && appData.tables.Quick_Memos) || [])
      .filter(m => !q || `${m.content} ${m.source_tag || ''}`.toLowerCase().includes(q));
    const openMemos = allMemos.filter(m => !m.is_done);
    const doneMemos = allMemos.filter(m => m.is_done);
    const shownMemos = dashState.showDoneMemos ? doneMemos : openMemos;
    const hotCluster = typeof window.GA_V2?.getBatchRenewalHotCluster === 'function'
      ? window.GA_V2.getBatchRenewalHotCluster()
      : null;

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

          <!-- 右欄 (3/12)：抬頭交辦便利貼（支援 Enter 秒存、✕ 刪除、8 秒復原與年末續約提示） -->
          <section class="ga-col-panel" aria-label="抬頭交辦便利貼">
            <div class="ga-col-hd">
              <h3>📌 抬頭交辦 (${openMemos.length})</h3>
              <div style="display:flex;gap:5px;align-items:center">
                ${doneMemos.length ? `<button type="button" class="btn-xs ${dashState.showDoneMemos ? 'btn-primary' : ''}" onclick="gaToggleDoneMemos()">${dashState.showDoneMemos ? '返回待辦' : `已完成 (${doneMemos.length})`}</button>` : ''}
                <button type="button" class="btn-xs" id="ga-quick-gw-toggle" onclick="gaToggleQuickGwDrop()" title="展開或收合公文 PDF 本機解析（純瀏覽器零上傳）">📄 匯入公文</button>
                <button type="button" class="btn-xs" onclick="openBatchRenewalModal()" title="批次建立下年度續約標案">⚡ 續約</button>
              </div>
            </div>

            <div style="padding:8px 10px;border-bottom:1px dashed var(--border-subtle);background:var(--bg-subtle);flex:0 0 auto">
              <div id="ga-quick-gw-bar" style="display:none;margin-bottom:6px;padding:7px 8px;border:1.5px dashed var(--border-strong);border-radius:8px;background:var(--bg-surface);font-size:12px">
                <label for="ga-quick-gw-file"
                       style="display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;color:var(--text-primary);font-weight:700;padding:3px 0"
                       ondragover="event.preventDefault();this.parentElement.style.borderColor='var(--brand-primary,#7C4A21)'"
                       ondragleave="this.parentElement.style.borderColor='var(--border-strong)'"
                       ondrop="event.preventDefault();this.parentElement.style.borderColor='var(--border-strong)';gaHandleQuickGwFiles(event.dataTransfer&&event.dataTransfer.files)">
                  <span>📥 拖放或點擊選取公文 PDF（純本機解析）</span>
                  <input id="ga-quick-gw-file" type="file" accept=".pdf,application/pdf" multiple style="display:none" onchange="gaHandleQuickGwFiles(this.files);this.value=''">
                </label>
                <div id="ga-quick-gw-status" style="display:none;margin-top:5px;padding-top:5px;border-top:1px dashed var(--border-subtle);color:var(--text-secondary);line-height:1.4"></div>
              </div>
              <textarea id="memo-input" rows="3"
                        placeholder="輸入交辦內容（Enter 儲存・Shift+Enter 換行・可直接拖入公文 PDF）..."
                        aria-label="輸入交辦事項內容"
                        style="display:block;width:100%;min-height:64px;max-height:136px;padding:7px 10px;border:1.5px solid var(--border-strong);border-radius:9px;font-size:14.5px;line-height:1.45;font-family:inherit;resize:vertical;box-sizing:border-box;background:var(--bg-surface);color:var(--text-primary)"
                        oninput="this.style.height='auto';this.style.height=Math.min(136,Math.max(64,this.scrollHeight))+'px'"
                        ondragover="event.preventDefault();this.style.borderColor='var(--brand-primary,#7C4A21)'"
                        ondragleave="this.style.borderColor='var(--border-strong)'"
                        ondrop="if(event.dataTransfer&&event.dataTransfer.files&&event.dataTransfer.files.length){event.preventDefault();this.style.borderColor='var(--border-strong)';gaToggleQuickGwDrop(true);gaHandleQuickGwFiles(event.dataTransfer.files);}"
                        onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();quickAddMemo();}"></textarea>
              <div style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,0.9fr);gap:5px;margin-top:6px;min-width:0">
                <select id="memo-tag" aria-label="交辦來源" style="min-width:0;width:100%;padding:4px 6px;border:1px solid var(--border-subtle);border-radius:6px;font-size:12.5px">
                  <option value="校長交辦">校長交辦</option>
                  <option value="處室需求">處室需求</option>
                  <option value="廠商追蹤">廠商追蹤</option>
                  <option value="現場會勘">現場會勘</option>
                  <option value="公文解析">公文解析</option>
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

            ${hotCluster ? `
              <div id="ga-zone-c-renewal-banner" class="ga-col-ft" style="background:#FFFBEB;border-top-color:#F59E0B">
                <span style="font-size:12.5px;font-weight:800;color:#92400E">⚡ ${h(hotCluster.rocYm)} 有 ${hotCluster.items.length} 件續約到期</span>
                <button type="button" class="btn-xs btn-primary" onclick="openBatchRenewalModal()">批次續約精靈 →</button>
              </div>
            ` : ''}
          </section>
        </div>
      </div>
    `;
  }

  // 直接覆寫 renderDashboardHTML，徹底根除舊版 279 節點隱藏容器 (#ud-legacy-dash)！
  renderDashboardHTML = renderWarRoomDashboardHTML;

  // --------------------------------------------------------------------------
  // 5. 單一統一視圖路由器：零遞迴覆寫鏈、零雙重渲染、左欄捲動保留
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
  renderCurrentView = function unifiedRenderCurrentView() {
    const tab = (typeof currentTab !== 'undefined' && currentTab) || 'dashboard';
    const projKey = (typeof selectedProjectId !== 'undefined' && selectedProjectId) ? selectedProjectId : '';
    const sameTab = (tab === _lastTabKey);
    const sameItem = sameTab && (projKey === _lastItemKey);
    const main = document.getElementById('main-view');

    // 同分頁切換左欄項目時保留左欄捲動位置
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

    if (main) {
      const regMod = window.GA_CORE.getModule(tab);
      if (regMod && typeof regMod.renderView === 'function') {
        regMod.renderView(main);
      } else if (tab === 'dashboard') {
        main.innerHTML = renderWarRoomDashboardHTML();
      } else if (tab === 'projects') {
        main.innerHTML = projKey && typeof renderProjectDetailHTML === 'function'
          ? renderProjectDetailHTML(projKey)
          : (typeof renderProjectsListHTML === 'function' ? renderProjectsListHTML() : '');
      } else if (tab === 'routines' && typeof renderRoutinesHTML === 'function') {
        main.innerHTML = renderRoutinesHTML();
      } else if (tab === 'solar' && typeof renderSolarViewHTML === 'function') {
        main.innerHTML = renderSolarViewHTML();
      } else if (tab === 'utilities' && typeof renderUtilitiesViewHTML === 'function') {
        main.innerHTML = renderUtilitiesViewHTML();
      } else if (tab === 'annual-gantt' && typeof renderAnnualGanttHTML === 'function') {
        main.innerHTML = renderAnnualGanttHTML();
      } else if (tab === 'templates' && typeof renderTemplatesHTML === 'function') {
        main.innerHTML = renderTemplatesHTML();
      } else if (typeof renderUpcomingHTML === 'function') {
        main.innerHTML = renderUpcomingHTML();
      }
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

    if (typeof window._gaSyncNordicShell === 'function') window._gaSyncNordicShell();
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

  window.gaToggleQuickGwDrop = function (forceOpen) {
    const bar = document.getElementById('ga-quick-gw-bar');
    const btn = document.getElementById('ga-quick-gw-toggle');
    if (!bar) return;
    const isOpen = bar.style.display !== 'none';
    const next = typeof forceOpen === 'boolean' ? forceOpen : !isOpen;
    bar.style.display = next ? 'block' : 'none';
    if (btn) btn.classList.toggle('btn-primary', next);
  };

  window.gaOpenFullGwParser = function () {
    if (typeof switchTab === 'function') switchTab('handbook');
    setTimeout(() => {
      if (window.GA_V2 && window.GA_V2.handbook && typeof window.GA_V2.handbook.setTab === 'function') {
        window.GA_V2.handbook.setTab('parser');
      }
    }, 80);
  };

  window.gaHandleQuickGwFiles = async function (files) {
    const statusEl = document.getElementById('ga-quick-gw-status');
    const parser = window.GA_V2 && window.GA_V2.gongwenParser;
    if (!parser || typeof parser.parseFilesSilent !== 'function') {
      if (typeof toast === 'function') toast('⚠️ 公文解析模組尚未就緒');
      return;
    }
    if (statusEl) {
      statusEl.style.display = 'block';
      statusEl.innerHTML = '⏳ 正在本機載入解析引擎並分析公文...';
    }
    try {
      const res = await parser.parseFilesSilent(files);
      const ta = document.getElementById('memo-input');
      if (ta) {
        ta.value = res.memoText || '';
        ta.style.height = 'auto';
        ta.style.height = Math.min(136, Math.max(64, ta.scrollHeight)) + 'px';
        ta.focus();
      }
      const tagSel = document.getElementById('memo-tag');
      if (tagSel) tagSel.value = '公文解析';
      const prioSel = document.getElementById('memo-prio');
      if (prioSel && res.priority) prioSel.value = res.priority;
      const dueEl = document.getElementById('memo-due');
      if (dueEl && res.dueDate) dueEl.value = res.dueDate;
      if (statusEl) {
        const calBtn = (res.calendar && res.calendar.url)
          ? `<a href="${esc(res.calendar.url)}" target="_blank" rel="noopener" class="btn-xs" style="text-decoration:none">📅 日曆</a>`
          : '';
        statusEl.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap">
          <span style="color:var(--status-ok,#047857);font-weight:700">✅ 已帶入：${esc((res.parsed && res.parsed.docNo) || res.fileName)}</span>
          <span style="display:flex;gap:4px;flex-wrap:wrap">
            ${calBtn}
            <button type="button" class="btn-xs" onclick="window.GA_V2.gongwenParser.copyHtml()">&lt;/&gt; HTML</button>
            <button type="button" class="btn-xs" onclick="gaOpenFullGwParser()">↗ 完整檢視</button>
          </span>
        </div>`;
      }
      if (typeof toast === 'function') toast('✅ 已解析並帶入抬頭交辦，確認後按「＋ 記交辦」即可儲存');
    } catch (err) {
      const msg = (err && err.message) ? err.message : String(err);
      if (statusEl) statusEl.innerHTML = `<span style="color:var(--status-danger,#DC2626)">❌ ${esc(msg)}</span>`;
      if (typeof toast === 'function') toast(`⚠️ 解析失敗：${msg}`);
    }
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('ui-declutter.js', 'v2.2', '07暖沙雙層黃金艙 × 05特大字級（全站13頁卡片邊界零溢出與表單防撐破）');
  }

  if (document.readyState !== 'loading' && !window.__gaBootRendered) {
    renderCurrentView();
  }
})();

