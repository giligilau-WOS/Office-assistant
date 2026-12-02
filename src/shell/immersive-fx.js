/**
 * ============================================================================
 * 總務行政戰情助理 — 沉浸式情境主視覺與微互動體驗引擎 (Immersive FX Engine)
 * File: src/shell/immersive-fx.js
 * Author: @visual-art-director (Phase 1 — Worker V)
 * 遵循規範：UI_DESIGN_RULES.md §0–§7（零猴子補丁、零外層捲動、民國年、WCAG AA、支援減少動態）
 *
 * 四大體驗職責：
 *  1. 精準台灣 24 節氣 × 時段（早／午／暮／夜）× 學期階段計算器與頂欄原創 SVG 徽章 (#ga-ambient-emblem)
 *  2. 升級 window.GA_V2.fx：4 款原創暖棕×松石青雙色 SVG 空狀態插畫 + 戰情室自動補繪
 *  3. 微互動回饋：celebrateCheck (450ms 漣漪)、animateKpiNumbers (380ms 等寬防閃滾動)、180ms 視圖過場
 *  4. 2D 戰情室 ↔ 3D 校舍雙生穿梭簾幕：openPortalTo3D (340ms 等角校舍線框展開 + 座標鎖定)
 * ============================================================================
 */
(function initImmersiveArtDirectorFx() {
  'use strict';

  window.GA_V2 = window.GA_V2 || {};

  const reducedMotionQuery = (typeof window.matchMedia === 'function')
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function escHtml(str) {
    if (window.GA_V2.domain && typeof window.GA_V2.domain.escHtml === 'function') {
      return window.GA_V2.domain.escHtml(str);
    }
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRocYmd(dateObj) {
    const y = dateObj.getFullYear() - 1911;
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}/${m}/${d}`;
  }

  // ==========================================================================
  // 1. 台灣 24 節氣 × 四時段 × 學期階段計算引擎
  // ==========================================================================

  // 21 世紀（2000–2099）天文節氣定氣法常數表（精準推算台灣公曆月日）
  const SOLAR_TERMS_21C = [
    { month: 1,  c: 5.4055,  name: '小寒', season: 'winter', tip: '歲末寒流頻仍，留意學期末水電巡檢、熱水設備安全與寒假修繕進場整備。' },
    { month: 1,  c: 20.12,   name: '大寒', season: 'winter', tip: '學期尾聲寒意深，請確認寒假工區圍籬動線、門禁設定與留守水電安全。' },
    { month: 2,  c: 3.87,    name: '立春', season: 'spring', tip: '春回大地迎開學，宜完成水塔清洗驗收、飲水機水質抽驗與走廊照明巡檢。' },
    { month: 2,  c: 18.73,   name: '雨水', season: 'spring', tip: '春雨綿綿易濕滑，留意穿堂防滑墊、地下室抽水機測試與校園排水溝清淤。' },
    { month: 3,  c: 5.63,    name: '驚蟄', season: 'spring', tip: '春雷乍動萬物甦醒，適合安排校園環境消毒、病媒蚊巡檢與枯枝修剪評估。' },
    { month: 3,  c: 20.646,  name: '春分', season: 'spring', tip: '日夜均分氣候溫和，宜檢視上半年採購標案招標進度與消防安檢排程。' },
    { month: 4,  c: 4.81,    name: '清明', season: 'spring', tip: '連假前後雨勢漸增，留意連假期間校園門禁保全設定與屋頂落水頭暢通。' },
    { month: 4,  c: 20.1,    name: '穀雨', season: 'spring', tip: '梅雨季前哨將至，建議提前巡查校舍頂樓防水層、斜屋頂天溝與截水溝。' },
    { month: 5,  c: 5.52,    name: '立夏', season: 'summer', tip: '初夏氣溫漸升，宜完成班級冷氣濾網清潔、EMS 電力需量與契約容量檢視。' },
    { month: 5,  c: 21.04,   name: '小滿', season: 'summer', tip: '梅雨鋒面活躍期，留意邊坡擋土排水、樹木防風固枝與暑假工程發包時程。' },
    { month: 6,  c: 5.678,   name: '芒種', season: 'summer', tip: '盛夏午後雷陣雨多，請關注畢業典禮場地空調電力與避雷接地設備狀況。' },
    { month: 6,  c: 21.37,   name: '夏至', season: 'summer', tip: '全年日照最長，屋頂光電發電進入高峰，宜同步確認暑假修繕開工前協調。' },
    { month: 7,  c: 7.108,   name: '小暑', season: 'summer', tip: '暑期修繕黃金檔期展開，請叮嚀在建工區落實高溫熱危害防護與用電安全。' },
    { month: 7,  c: 22.83,   name: '大暑', season: 'summer', tip: '盛夏酷熱防颱期，留意颱風前防汛沙包、門窗固定及太陽能支架巡檢回報。' },
    { month: 8,  c: 7.5,     name: '立秋', season: 'autumn', tip: '暑期工程進入收尾驗收關鍵週，宜同步啟動新學年開學前遊戲場與水電安檢。' },
    { month: 8,  c: 23.13,   name: '處暑', season: 'autumn', tip: '開學整備衝刺期，請確認教室課桌椅、照明風扇、飲水機與校園除草就緒。' },
    { month: 9,  c: 7.646,   name: '白露', season: 'autumn', tip: '新學期穩定運轉，適合盤點下半年公共意外責任險、電梯與高低壓定期檢驗。' },
    { month: 9,  c: 23.042,  name: '秋分', season: 'autumn', tip: '秋高氣爽宜人，留意校慶運動會場地借用協調、司令台擴音與操場跑道巡查。' },
    { month: 10, c: 8.318,   name: '寒露', season: 'autumn', tip: '秋涼轉燥微風起，宜檢視綠色採購與優先採購年度達成率，及早補足差額。' },
    { month: 10, c: 23.438,  name: '霜降', season: 'autumn', tip: '深秋日照漸短，建議檢視校園外圍夜間感應照明定時器與年末預算執行進度。' },
    { month: 11, c: 7.438,   name: '立冬', season: 'winter', tip: '邁入歲末盤點季，宜提前啟動下年度清潔、保全、飲水機與機電契約續約簽辦。' },
    { month: 11, c: 22.36,   name: '小雪', season: 'winter', tip: '初冬東北季風增強，留意迎風面門窗緩衝器檢點、受電室保養與關帳前請購。' },
    { month: 12, c: 7.18,    name: '大雪', season: 'winter', tip: '歲末冬陽映校園，請留意門窗防風巡檢、跨年契約銜接與年度經費核銷關帳。' },
    { month: 12, c: 21.94,   name: '冬至', season: 'winter', tip: '歲末晝短夜長，感謝一年辛勞守護校園，請確認關帳結報與元旦連假門禁設定。' }
  ];

  function calcTermDay(year, cVal, month) {
    const y = year % 100;
    const leapFix = (month <= 2) ? Math.floor((y - 1) / 4) : Math.floor(y / 4);
    return Math.floor(y * 0.2422 + cVal) - leapFix;
  }

  function resolveSolarTerm(dateObj) {
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    const day = dateObj.getDate();

    const dated = SOLAR_TERMS_21C.map(t => ({
      ...t,
      day: calcTermDay(year, t.c, t.month),
      ord: t.month * 100 + calcTermDay(year, t.c, t.month)
    }));

    const curOrd = month * 100 + day;
    let active = dated[dated.length - 1]; // 1 月小寒前屬前一歲末「冬至」節氣區間
    for (let i = 0; i < dated.length; i++) {
      if (curOrd >= dated[i].ord) {
        active = dated[i];
      } else {
        break;
      }
    }
    return active;
  }

  function resolveDaypart(hour, season) {
    if (hour >= 5 && hour <= 10) {
      const tagMap = { winter: '冬陽', spring: '春曉', summer: '晨風', autumn: '朝露' };
      return { key: 'morning', label: '早安晨光', poetic: tagMap[season] || '晨光', greet: '早安' };
    }
    if (hour >= 11 && hour <= 15) {
      const tagMap = { winter: '暖晝', spring: '晴風', summer: '午蔭', autumn: '秋晴' };
      return { key: 'noon', label: '正午晴朗', poetic: tagMap[season] || '晴晝', greet: '午安' };
    }
    if (hour >= 16 && hour <= 18) {
      const tagMap = { winter: '暮色', spring: '晚霞', summer: '夕照', autumn: '暮秋' };
      return { key: 'dusk', label: '向晚暖霞', poetic: tagMap[season] || '暮霞', greet: '向晚安好' };
    }
    const tagMap = { winter: '星燈', spring: '春夜', summer: '星河', autumn: '月華' };
    return { key: 'night', label: '靜夜星燈', poetic: tagMap[season] || '星燈', greet: '晚安' };
  }

  function resolveSemesterPhase(month, day) {
    const md = month * 100 + day;
    if (md >= 1115 && md <= 1231) return '歲末會計關帳與續約期';
    if ((md >= 120 && md <= 218) || (md >= 805 && md <= 905)) return '開學前校園安檢整備期';
    if (md >= 625 && md <= 804) return '暑假校舍修繕黃金期';
    if (md >= 101 && md <= 119) return '學期末盤點與寒假整備期';
    return '學期中採購履約推進期';
  }

  // 4 款精雕 24×24 多層原創向量 SVG 情境徽章（絕不使用系統 Emoji）
  function renderDaypartEmblemSvg(daypartKey) {
    switch (daypartKey) {
      case 'morning': // 晨間暖陽山巒
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <circle cx="15.8" cy="7.8" r="4.3" fill="#F59E0B" fill-opacity="0.22"/>
          <circle cx="15.8" cy="7.8" r="2.5" fill="#D97706"/>
          <path d="M15.8 3.2V4.1M19.8 5.2L19.1 5.8M20.4 8.2H19.5" stroke="#D97706" stroke-width="1.3" stroke-linecap="round"/>
          <path d="M2.5 18.5L8.6 10.6L13.8 16L17.6 12.2L21.5 18.5H2.5Z" fill="#0D9488" fill-opacity="0.22" stroke="#0D9488" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M2 18.8L7.2 12.4L12.3 18.8H2Z" fill="#7C4A21" fill-opacity="0.2" stroke="#7C4A21" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M3.5 20.6H20.5" stroke="#B45309" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.55"/>
        </svg>`;
      case 'noon': // 午後清風樹影
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <circle cx="17.8" cy="6.2" r="2.4" fill="#F59E0B" fill-opacity="0.26" stroke="#D97706" stroke-width="1.35"/>
          <circle cx="9.2" cy="10.4" r="4.6" fill="#0D9488" fill-opacity="0.22" stroke="#0D9488" stroke-width="1.4"/>
          <circle cx="12.8" cy="12" r="3.3" fill="#14B8A6" fill-opacity="0.2" stroke="#0F766E" stroke-width="1.3"/>
          <path d="M9.8 14.8V19.8M8.3 12.3L9.8 13.8L11.4 12.5" stroke="#7C4A21" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M15 16.1C16.8 15.3 18.7 15.3 20.6 16.1M13.8 18.9C16 18.1 18.4 18.1 20.8 18.9" stroke="#0D9488" stroke-width="1.3" stroke-linecap="round"/>
        </svg>`;
      case 'dusk': // 向晚暮色校舍
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <path d="M4.5 14.8A7.5 7.5 0 0 1 19.5 14.8" fill="#EA580C" fill-opacity="0.2"/>
          <path d="M15.2 6.4H20.2" stroke="#EA580C" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.75"/>
          <path d="M3.4 13.4L12 7.4L20.6 13.4" stroke="#7C4A21" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M5.4 13.1V19.4H18.6V13.1" fill="#F59E0B" fill-opacity="0.16" stroke="#7C4A21" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M8.4 19.4V16.1A1.45 1.45 0 0 1 11.3 16.1V19.4M12.7 19.4V16.1A1.45 1.45 0 0 1 15.6 16.1V19.4" stroke="#B45309" stroke-width="1.3" stroke-linecap="round"/>
        </svg>`;
      default: // 夜間星月窗燈
        return `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
          <path d="M16.6 4.6A4.3 4.3 0 1 0 20.4 10.4A3.3 3.3 0 0 1 16.6 4.6Z" fill="#E5A93C" fill-opacity="0.34" stroke="#D97706" stroke-width="1.35" stroke-linejoin="round"/>
          <path d="M7.2 5V7.8M5.8 6.4H8.6" stroke="#0D9488" stroke-width="1.3" stroke-linecap="round"/>
          <path d="M3.2 19.4V12.5L8.8 9.4L14.4 12.5V19.4H3.2Z" fill="#7C4A21" fill-opacity="0.14" stroke="#7C4A21" stroke-width="1.4" stroke-linejoin="round"/>
          <rect x="5.7" y="13.5" width="2.3" height="2.7" rx="0.5" fill="#F59E0B"/>
          <rect x="9.5" y="13.5" width="2.3" height="2.7" rx="0.5" fill="#F59E0B" fill-opacity="0.78"/>
        </svg>`;
    }
  }

  function getAmbientContext(customDate) {
    const now = (customDate instanceof Date && !isNaN(customDate.getTime())) ? customDate : new Date();
    const term = resolveSolarTerm(now);
    const daypart = resolveDaypart(now.getHours(), term.season);
    const phase = resolveSemesterPhase(now.getMonth() + 1, now.getDate());
    const rocDate = formatRocYmd(now);
    const shortBadge = `${term.name}・${daypart.poetic}`;
    const fullTooltipTitle = `${term.name}｜${daypart.label}（${rocDate}）`;
    return {
      rocDate,
      termName: term.name,
      season: term.season,
      daypart: daypart.key,
      daypartLabel: daypart.label,
      poetic: daypart.poetic,
      shortBadge,
      phase,
      careTip: term.tip,
      fullTooltipTitle,
      svg: renderDaypartEmblemSvg(daypart.key)
    };
  }

  let _isMountingEmblem = false;
  let _observedBrandEl = null;
  let _brandObserver = null;

  function syncTopbarAmbientIdentity() {
    if (_isMountingEmblem) return;
    _isMountingEmblem = true;
    try {
      const ctx = getAmbientContext();
      const docEl = document.documentElement;
      if (docEl.dataset.gaDaypart !== ctx.daypart) {
        docEl.dataset.gaDaypart = ctx.daypart;
      }
      if (docEl.dataset.gaSolarTerm !== ctx.termName) {
        docEl.dataset.gaSolarTerm = ctx.termName;
      }

      const brand = document.querySelector('.topbar .brand');
      if (!brand) return;

      let emblem = document.getElementById('ga-ambient-emblem');
      if (!emblem || !brand.contains(emblem)) {
        if (emblem) emblem.remove();
        emblem = document.createElement('div');
        emblem.id = 'ga-ambient-emblem';
        emblem.className = 'ga-ambient-emblem';
        emblem.tabIndex = 0;
        emblem.setAttribute('role', 'note');
        brand.appendChild(emblem);
      }

      const sig = `${ctx.shortBadge}|${ctx.rocDate}|${ctx.phase}`;
      if (emblem.dataset.sig !== sig) {
        emblem.dataset.sig = sig;
        emblem.setAttribute('aria-label', `${ctx.shortBadge}，${ctx.phase}。${ctx.careTip}`);
        emblem.title = `【${ctx.shortBadge}・${ctx.phase}】${ctx.careTip}`;
        emblem.innerHTML = `
          <span class="ga-emblem-art" aria-hidden="true">${ctx.svg}</span>
          <span class="ga-emblem-tag">${escHtml(ctx.termName)}</span>
          <span class="ga-emblem-sep" aria-hidden="true"></span>
          <span class="ga-emblem-tag">${escHtml(ctx.poetic)}</span>
          <div class="ga-emblem-tooltip" role="tooltip" aria-hidden="true">
            <div class="ga-emblem-tt-hd">
              <span>${escHtml(ctx.shortBadge)}・${escHtml(ctx.daypartLabel)}</span>
              <span class="ga-emblem-tt-phase">${escHtml(ctx.phase)}</span>
            </div>
            <div class="ga-emblem-tt-body">${escHtml(ctx.careTip)}</div>
          </div>
        `;
      }

      // 若外部殼層在資料同步後重寫 .brand.innerHTML，自動補掛徽章（零猴子補丁）
      if (_observedBrandEl !== brand && typeof MutationObserver === 'function') {
        if (_brandObserver) _brandObserver.disconnect();
        _observedBrandEl = brand;
        _brandObserver = new MutationObserver(() => {
          if (!_isMountingEmblem && !document.getElementById('ga-ambient-emblem')) {
            syncTopbarAmbientIdentity();
          }
        });
        _brandObserver.observe(brand, { childList: true });
      }
    } finally {
      _isMountingEmblem = false;
    }
  }

  // ==========================================================================
  // 2. 四款原創暖棕×松石青雙色向量 SVG 空狀態插畫（72×56，不撐高容器）
  // ==========================================================================

  function getEmptyIllustrationSvg(rawKind) {
    const k = String(rawKind || 'todos').toLowerCase();

    // (A) 'projects'：建築藍圖與圓規尺規插畫
    if (k === 'projects' || k === 'project' || k === 'tender' || k === 'engineering') {
      return `<svg viewBox="0 0 72 56" fill="none" aria-hidden="true" focusable="false">
        <rect x="10" y="9" width="44" height="34" rx="5" fill="#FAF6F0" stroke="#7C4A21" stroke-width="1.6"/>
        <rect x="14" y="13" width="36" height="26" rx="2.5" fill="#0D9488" fill-opacity="0.09" stroke="#0D9488" stroke-width="1.1" stroke-dasharray="2.5 2"/>
        <path d="M14 23H50M27 13V39" stroke="#0D9488" stroke-width="1" stroke-opacity="0.45"/>
        <path d="M35 45L60 22V45H35Z" fill="#F5EDE3" stroke="#7C4A21" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M44 41L55 31V41H44Z" fill="#FFFFFF" stroke="#7C4A21" stroke-width="1.1" stroke-linejoin="round"/>
        <circle cx="33" cy="14" r="2.6" fill="#D97706" stroke="#7C4A21" stroke-width="1.3"/>
        <path d="M31.8 16.3L24 38M34.2 16.3L41.5 37" stroke="#7C4A21" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M25.5 33.5A12 12 0 0 0 40 33.2" stroke="#D97706" stroke-width="1.3" stroke-dasharray="2 2" stroke-linecap="round"/>
      </svg>`;
    }

    // (B) 'search'：放大鏡與公文卷宗插畫
    if (k === 'search' || k === 'filter' || k === 'doc' || k === 'info') {
      return `<svg viewBox="0 0 72 56" fill="none" aria-hidden="true" focusable="false">
        <path d="M11 14C11 11.8 12.8 10 15 10H27L31 14H51C53.2 14 55 15.8 55 18V41C55 43.2 53.2 45 51 45H15C12.8 45 11 43.2 11 41V14Z" fill="#FAF6F0" stroke="#7C4A21" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M18 22H38M18 28H34M18 34H29" stroke="#7C4A21" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.65"/>
        <rect x="18" y="37" width="8" height="3.5" rx="1" fill="#D97706" fill-opacity="0.35"/>
        <circle cx="45" cy="30" r="10.5" fill="#ECFDF5" fill-opacity="0.92" stroke="#0D9488" stroke-width="2"/>
        <path d="M40.5 25.5A6.2 6.2 0 0 1 48.5 24.5" stroke="#0D9488" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M52.6 37.6L60.5 45.5" stroke="#7C4A21" stroke-width="2.8" stroke-linecap="round"/>
      </svg>`;
    }

    // (C) 'venue'：校園拱門與陽光長廊插畫
    if (k === 'venue' || k === 'campus' || k === 'space' || k === 'safety') {
      return `<svg viewBox="0 0 72 56" fill="none" aria-hidden="true" focusable="false">
        <circle cx="56" cy="13" r="5" fill="#F59E0B" fill-opacity="0.26"/>
        <path d="M10 16L36 8L62 16" stroke="#7C4A21" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="13" y="16" width="46" height="28" rx="2" fill="#FAF6F0" stroke="#7C4A21" stroke-width="1.55"/>
        <path d="M18 44V28A5.5 5.5 0 0 1 29 28V44" fill="#0D9488" fill-opacity="0.14" stroke="#7C4A21" stroke-width="1.45"/>
        <path d="M30.5 44V26.5A5.5 5.5 0 0 1 41.5 26.5V44" fill="#FDE68A" fill-opacity="0.42" stroke="#7C4A21" stroke-width="1.45"/>
        <path d="M43 44V28A5.5 5.5 0 0 1 54 28V44" fill="#0D9488" fill-opacity="0.14" stroke="#7C4A21" stroke-width="1.45"/>
        <path d="M8 44.5H64" stroke="#0D9488" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M31 44L25 50M41 44L47 50" stroke="#D97706" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.5"/>
      </svg>`;
    }

    // (D) 'todos' / 'ok'（預設）：溫潤茶杯與完成印記（萬事就緒）插畫
    return `<svg viewBox="0 0 72 56" fill="none" aria-hidden="true" focusable="false">
      <path d="M25 16C25 13 27.5 11.5 27.5 8.5M33 15C33 12 35.5 10.5 35.5 7.5" stroke="#B45309" stroke-width="1.4" stroke-linecap="round" stroke-opacity="0.6"/>
      <path d="M17 21H43V31C43 37.6 37.6 43 31 43H29C22.4 43 17 37.6 17 31V21Z" fill="#FAF6F0" stroke="#7C4A21" stroke-width="1.65" stroke-linejoin="round"/>
      <path d="M43 24H47.2C49.8 24 51.8 26 51.8 28.6C51.8 31.2 49.8 33.2 47.2 33.2H42.5" stroke="#7C4A21" stroke-width="1.65" stroke-linecap="round"/>
      <path d="M12 45.5H48" stroke="#7C4A21" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M20 26.5H40" stroke="#D97706" stroke-width="1.2" stroke-opacity="0.45" stroke-linecap="round"/>
      <circle cx="50" cy="17" r="8.5" fill="#ECFDF5" stroke="#0D9488" stroke-width="1.75"/>
      <path d="M46.3 17.2L49 19.9L54.2 14.5" stroke="#0D9488" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function emptyStateSvg(kind, title, subtitle = '', actionHtml = '') {
    const cleanKind = String(kind || 'todos');
    return `
      <div class="empty-state ga-empty-v2" data-empty-kind="${escHtml(cleanKind)}" data-ga-fx-upgraded="1">
        <div class="ga-empty-illust" aria-hidden="true">${getEmptyIllustrationSvg(cleanKind)}</div>
        <div class="ga-empty-title">${escHtml(title || '目前尚無資料')}</div>
        ${subtitle ? `<div class="ga-empty-sub">${escHtml(subtitle)}</div>` : ''}
        ${actionHtml ? `<div class="ga-empty-act">${actionHtml}</div>` : ''}
      </div>
    `;
  }

  function inferEmptyKindFromContext(el) {
    if (el.dataset.emptyKind) return el.dataset.emptyKind;
    const panelLabel = el.closest('[aria-label]')?.getAttribute('aria-label') || '';
    const txt = `${panelLabel} ${el.textContent || ''}`;
    if (/招標|標案|契約|採購|工程/.test(txt)) return 'projects';
    if (/場地|教室|空間|安檢/.test(txt)) return 'venue';
    if (/搜尋|找不到|篩選|關鍵字/.test(txt)) return 'search';
    return 'ok';
  }

  function enhancePlainEmptyStates(root) {
    const scope = root || document.getElementById('main-view');
    if (!scope) return;

    scope.querySelectorAll('.empty-state:not([data-ga-fx-upgraded])').forEach(el => {
      el.dataset.gaFxUpgraded = '1';
      if (el.querySelector('svg')) return;

      // 空間安全預算檢查：若父捲動區極矮（< 135px），保留緊湊文字以免擠出捲軸
      const host = el.parentElement;
      if (host && host.clientHeight > 0 && host.clientHeight < 135) return;

      const kind = inferEmptyKindFromContext(el);
      // 溫和移除純文字開頭的罐頭符號（保留原有按鈕與事件處理器不動）
      const firstNode = el.firstChild;
      if (firstNode && firstNode.nodeType === Node.TEXT_NODE) {
        firstNode.nodeValue = firstNode.nodeValue.replace(/^\s*(?:🎉|✓|✔|✨)\s*/u, '');
      }

      el.classList.add('ga-empty-v2');
      const illust = document.createElement('div');
      illust.className = 'ga-empty-illust';
      illust.setAttribute('aria-hidden', 'true');
      illust.innerHTML = getEmptyIllustrationSvg(kind);
      el.prepend(illust);
    });
  }

  // ==========================================================================
  // 3. 微互動回饋：celebrateCheck (450ms) + animateKpiNumbers (380ms) + 180ms 過場
  // ==========================================================================

  let _lastBurstAt = 0;
  let _lastBurstX = -999;
  let _lastBurstY = -999;

  function celebrateCheck(targetEl) {
    if (isReducedMotion()) return;
    const el = (targetEl && targetEl.nodeType === 1) ? targetEl : null;
    if (!el || typeof el.getBoundingClientRect !== 'function') return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 && rect.height <= 0) return;

    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const now = performance.now();

    // 防止單次點擊同時由委派與模組呼叫重複觸發
    if (now - _lastBurstAt < 95 && Math.hypot(cx - _lastBurstX, cy - _lastBurstY) < 28) {
      return;
    }
    _lastBurstAt = now;
    _lastBurstX = cx;
    _lastBurstY = cy;

    const burst = document.createElement('div');
    burst.className = 'ga-fx-burst';
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${cx}px`;
    burst.style.top = `${cy}px`;
    burst.innerHTML = `
      <svg class="ga-fx-burst-svg" viewBox="0 0 56 56" fill="none">
        <circle class="ga-fx-ring-outer" cx="28" cy="28" r="18" stroke="#0D9488" stroke-width="2" stroke-dasharray="6 4"/>
        <circle class="ga-fx-ring-inner" cx="28" cy="28" r="13" fill="#0D9488" fill-opacity="0.14" stroke="#E5A93C" stroke-width="1.8"/>
        <path class="ga-fx-check-mark" d="M21.5 28.5L26.2 33L35 23.5" stroke="#047857" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    document.body.appendChild(burst);
    window.setTimeout(() => {
      burst.remove();
    }, 460);
  }

  // 記憶各業務指標上次數值：同數值重繪絕不重複閃動！
  const _seenKpiValues = new Map();
  const _activeKpiRafs = new WeakMap();

  function resolveKpiSlotKey(el, idx) {
    if (el.dataset.kpiKey) return `k:${el.dataset.kpiKey}`;
    const tile = el.closest('.ga-tile');
    if (tile) {
      const hdText = tile.querySelector('.ga-tile-hd')?.textContent?.trim() || '';
      if (hdText) return `tile:${hdText}`;
    }
    const gauge = el.closest('.sp-gauge-card, .kpi-card');
    if (gauge) {
      const lbl = gauge.querySelector('.sp-gauge-hd, .kpi-label')?.textContent?.trim() || '';
      if (lbl) return `gauge:${lbl}`;
    }
    const tab = document.body?.dataset?.udTab || 'dashboard';
    return `${tab}:idx:${idx}`;
  }

  function extractLeadingIntegerNode(el) {
    // 優先支援顯式 data-kpi-val，同時保護 .ga-tile-kpi 內的 <small>案</small> 子節點不被覆蓋
    const textNode = Array.from(el.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim().length > 0);
    if (!textNode) return null;
    const raw = textNode.nodeValue.trim();
    if (!/^\d+$/.test(raw)) return null;
    const targetVal = parseInt(raw, 10);
    if (!Number.isFinite(targetVal)) return null;
    return { textNode, targetVal };
  }

  function animateKpiNumbers(rootEl) {
    const scope = (rootEl && rootEl.querySelectorAll)
      ? rootEl
      : (document.getElementById('ga-war-room') || document.getElementById('main-view') || document);
    if (!scope || !scope.querySelectorAll) return;

    const nodes = scope.querySelectorAll('.ga-tile-kpi, [data-kpi-val]');
    nodes.forEach((el, idx) => {
      el.classList.add('ga-tabular');
      const parsed = extractLeadingIntegerNode(el);
      if (!parsed) return;

      const { textNode, targetVal } = parsed;
      const slotKey = resolveKpiSlotKey(el, idx);
      const prevVal = _seenKpiValues.get(slotKey);
      _seenKpiValues.set(slotKey, targetVal);

      // 同數值重繪或 0 值，直接維持原值不閃動
      if (prevVal === targetVal || (prevVal === undefined && targetVal === 0)) {
        return;
      }

      if (isReducedMotion()) {
        textNode.nodeValue = String(targetVal);
        return;
      }

      const prevRaf = _activeKpiRafs.get(el);
      if (prevRaf) cancelAnimationFrame(prevRaf);

      const startVal = (typeof prevVal === 'number' && Number.isFinite(prevVal)) ? prevVal : 0;
      const duration = 380;
      const startTime = performance.now();

      textNode.nodeValue = String(startVal);

      function step(now) {
        if (!el.isConnected) return;
        const t = Math.min(1, (now - startTime) / duration);
        // easeOutCubic 輕快收斂不拖泥帶水
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = Math.round(startVal + (targetVal - startVal) * eased);
        textNode.nodeValue = String(cur);
        if (t < 1) {
          _activeKpiRafs.set(el, requestAnimationFrame(step));
        } else {
          textNode.nodeValue = String(targetVal);
          _activeKpiRafs.delete(el);
        }
      }

      _activeKpiRafs.set(el, requestAnimationFrame(step));
    });
  }

  // 雙欄（Master-Detail）與頁籤切換 180ms 絲滑過場（同頁勾選/搜尋重繪不閃爍）
  let _lastRouteSignature = '';
  let _lastMdSelectionSig = '';

  function applyTransientEnterClass(el, clsName) {
    if (!el || isReducedMotion()) return;
    el.classList.remove(clsName);
    // 觸發最小重繪僅針對過場類別切換，結束後立即卸除以維持 transform: none
    void el.offsetWidth;
    el.classList.add(clsName);
    const cleanup = () => {
      el.classList.remove(clsName);
      el.removeEventListener('animationend', cleanup);
    };
    el.addEventListener('animationend', cleanup);
    window.setTimeout(cleanup, 220);
  }

  function syncViewAndMasterDetailTransitions(tab) {
    if (isReducedMotion()) return;
    const main = document.getElementById('main-view');
    if (!main || !main.firstElementChild) return;

    const projId = (typeof window.selectedProjectId !== 'undefined' && window.selectedProjectId) ? String(window.selectedProjectId) : '';
    const routeSig = `${tab || 'dashboard'}::${projId}`;

    if (_lastRouteSignature && _lastRouteSignature !== routeSig) {
      applyTransientEnterClass(main.firstElementChild, 'ga-fx-view-enter');
      _lastMdSelectionSig = '';
    }
    _lastRouteSignature = routeSig;

    // 偵測雙欄 Master-Detail 左欄選中項變更時，為右欄 Detail Pane 注入 180ms 柔順過場
    const panes = main.querySelectorAll('.ga-md-pane');
    if (panes.length >= 2) {
      const leftPane = panes[0];
      const rightPane = panes[panes.length - 1];
      const activeNode = leftPane.querySelector('.is-selected, .is-active, [aria-selected="true"], [aria-current="true"]');
      const selSig = activeNode ? `${routeSig}::${(activeNode.dataset.id || activeNode.textContent || '').trim().slice(0, 32)}` : '';
      if (selSig && _lastMdSelectionSig && _lastMdSelectionSig !== selSig) {
        applyTransientEnterClass(rightPane, 'ga-fx-pane-enter');
      }
      if (selSig) _lastMdSelectionSig = selSig;
    }
  }

  // ==========================================================================
  // 4. 2D 戰情室 ↔ 3D 校舍雙生沉浸穿梭過場（Portal Continuity，歷時 ~340ms）
  // ==========================================================================

  let _portalTimer = null;
  let _portalCleanupTimer = null;

  function renderIsometricCampusWireframeSvg() {
    return `<svg class="ga-portal-wireframe" viewBox="0 0 160 112" fill="none" aria-hidden="true" focusable="false">
      <!-- 等角空間基準座標網格 -->
      <path d="M80 14L146 50L80 86L14 50L80 14Z" fill="#0EA5E9" fill-opacity="0.08" stroke="#38BDF8" stroke-width="1" stroke-opacity="0.45"/>
      <path d="M47 32L113 68M113 32L47 68" stroke="#38BDF8" stroke-width="0.8" stroke-opacity="0.28" stroke-dasharray="3 3"/>
      <!-- 北棟教學大樓與太陽能斜屋頂等角線框 -->
      <path class="ga-portal-wire-draw" d="M80 20L124 44V64L80 40L36 64V44L80 20Z" fill="#14B8A6" fill-opacity="0.14" stroke="#38BDF8" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- 東西側走廊翼樓與中庭操場高程 -->
      <path class="ga-portal-wire-draw" d="M36 44L80 68L124 44M80 68V90M36 64L80 90L124 64" stroke="#2DD4BF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- 座標鎖定十字準星 -->
      <circle cx="80" cy="54" r="5" stroke="#FBBF24" stroke-width="1.4"/>
      <path d="M80 44V64M70 54H90" stroke="#FBBF24" stroke-width="1.1" stroke-linecap="round"/>
    </svg>`;
  }

  function ensurePortalCurtain() {
    let el = document.getElementById('ga-portal-curtain');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ga-portal-curtain';
      el.className = 'ga-portal-curtain';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function dismissPortalCurtainImmediate() {
    if (_portalTimer) { clearTimeout(_portalTimer); _portalTimer = null; }
    if (_portalCleanupTimer) { clearTimeout(_portalCleanupTimer); _portalCleanupTimer = null; }
    const el = document.getElementById('ga-portal-curtain');
    if (el) {
      el.classList.remove('is-open', 'is-closing');
    }
  }

  function parsePortalCoordinateHint(url, label) {
    try {
      const u = new URL(url, window.location.href);
      const zone = u.searchParams.get('space') || u.searchParams.get('zone') || u.searchParams.get('building') || u.searchParams.get('project') || '';
      if (zone) return `BIM-GRID // TARGET: ${zone.slice(0, 18)} ・ Z-AXIS LOCKED`;
    } catch { /* ignore invalid relative URL */ }
    const cleanLbl = String(label || '').replace(/[↗🏫\s]+/g, ' ').trim();
    return cleanLbl
      ? `2D ADMIN DECK → ${cleanLbl.slice(0, 16)} // 1:1 TWIN SYNC`
      : '2D ADMIN DECK → 3D CAMPUS TWIN // COORD LOCKED';
  }

  function openPortalTo3D(url, label = '', options = {}) {
    if (!url) return;
    const targetMode = options.target || '_blank';

    if (isReducedMotion()) {
      if (targetMode === '_blank') {
        const win = window.open(url, '_blank', 'noopener');
        if (!win) window.location.href = url;
      } else {
        window.location.href = url;
      }
      return;
    }

    dismissPortalCurtainImmediate();
    const curtain = ensurePortalCurtain();
    const titleTxt = String(label || '正在展開 3D 校舍數位雙生空間').replace(/\s*↗\s*$/, '').trim() || '正在展開 3D 校舍數位雙生空間';
    const coordTxt = parsePortalCoordinateHint(url, titleTxt);

    curtain.innerHTML = `
      <div class="ga-portal-stage">
        ${renderIsometricCampusWireframeSvg()}
        <div class="ga-portal-title">${escHtml(titleTxt)}</div>
        <div class="ga-portal-coords">${escHtml(coordTxt)}</div>
      </div>
    `;
    curtain.classList.remove('is-closing');
    curtain.classList.add('is-open');

    _portalTimer = window.setTimeout(() => {
      _portalTimer = null;
      if (targetMode === '_blank') {
        const opened = window.open(url, '_blank', 'noopener');
        if (!opened) {
          window.location.href = url;
          return;
        }
        curtain.classList.add('is-closing');
        _portalCleanupTimer = window.setTimeout(() => {
          curtain.classList.remove('is-open', 'is-closing');
        }, 170);
      } else {
        window.location.href = url;
      }
    }, 340);
  }

  // 當使用者從 3D 校舍雙生按瀏覽器「上一頁」（bfcache 還原）返回 2D 戰情室時，優雅收起簾幕
  window.addEventListener('pageshow', () => {
    dismissPortalCurtainImmediate();
  });

  // ==========================================================================
  // 5. 全域非侵入事件委派（3D 傳送門攔截 + 打卡微慶祝回饋）
  // ==========================================================================

  document.addEventListener('click', ev => {
    const target = ev.target && ev.target.nodeType === 1 ? ev.target : null;
    if (!target) return;

    // (A) 攔截指向 campus-3d.html 之連結（如 [data-ext-key="campus-3d"]、場地 3D 預覽、3D 施工模擬）
    const link3d = target.closest('a[href*="campus-3d.html"]');
    if (link3d && ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && !ev.altKey) {
      const href = link3d.getAttribute('href');
      if (href) {
        ev.preventDefault();
        const linkTarget = link3d.getAttribute('target') === '_blank' ? '_blank' : '_self';
        const linkLabel = link3d.dataset.portalLabel || link3d.getAttribute('aria-label') || link3d.textContent || '開啟 3D 校舍數位雙生模型';
        openPortalTo3D(href, linkLabel, { target: linkTarget });
        return;
      }
    }

    // (B) 例行事項「✓ 辦結」按鈕完成微慶祝漣漪（capture 座標不阻斷原有事件）
    const doneBtn = target.closest('button[onclick*="markRoutineDone"]');
    if (doneBtn) {
      celebrateCheck(doneBtn);
    }
  });

  document.addEventListener('change', ev => {
    const input = ev.target;
    if (!input || input.tagName !== 'INPUT' || input.type !== 'checkbox' || !input.checked) return;
    // 排除設定彈窗的自訂顯示勾選框，僅針對待辦、階段檢核、例行步驟與交辦打卡釋放微慶祝漣漪
    if (input.classList.contains('ga-cust-tile') || input.classList.contains('ga-cust-tab') || input.id === 'ga-acc-show-pill') {
      return;
    }
    if (input.closest('#ga-war-room, .spv-chk-row, .chk-row, .rtn-step-chip, .ga-md-pane')) {
      celebrateCheck(input);
    }
  }, true);

  // ==========================================================================
  // 6. 覆寫升級 window.GA_V2.fx 並註冊 GA_V2.registry.onAfterRender
  // ==========================================================================

  window.GA_V2.fx = Object.assign({}, window.GA_V2.fx || {}, {
    emptyStateSvg,
    celebrateCheck,
    animateKpiNumbers,
    openPortalTo3D,
    getAmbientContext
  });

  function handleAfterRender(tab) {
    const activeTab = tab || (document.body && document.body.dataset.udTab) || 'dashboard';
    syncTopbarAmbientIdentity();
    enhancePlainEmptyStates(document.getElementById('main-view'));
    if (activeTab === 'dashboard') {
      animateKpiNumbers(document.getElementById('ga-war-room'));
    } else {
      const mainView = document.getElementById('main-view');
      if (mainView && mainView.querySelector('[data-kpi-val]')) {
        animateKpiNumbers(mainView);
      }
    }
    syncViewAndMasterDetailTransitions(activeTab);
  }

  if (window.GA_V2.registry && typeof window.GA_V2.registry.onAfterRender === 'function') {
    window.GA_V2.registry.onAfterRender(handleAfterRender);
  } else if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
    window.GA_CORE.onAfterRender(handleAfterRender);
  }

  // 每 15 分鐘自動校準時段光暈與節氣徽章（長時間待機戰情螢幕無縫換景）
  window.setInterval(syncTopbarAmbientIdentity, 15 * 60 * 1000);

  // 初次載入即時同步（相容腳本載入於 ui-declutter.js 之前或之後）
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => handleAfterRender(), { once: true });
  } else {
    handleAfterRender();
  }

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule(
      'src/shell/immersive-fx.js',
      'v2.0',
      '沉浸式情境主視覺（24節氣×時序光暈徽章、雙色向量空狀態、微互動漣漪與 2D↔3D 穿梭簾幕）'
    );
  }
})();
