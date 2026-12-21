/**
 * ============================================================================
 * 總務行政戰情助理 — 統一 SVG 介面圖示庫 ＆ 無障礙輔助層 (ui-ux-pro-max P1/P4)
 * File: ui-icons.js
 * ============================================================================
 */
(function () {
  const PATHS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    building:  '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    repeat:    '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    sun:       '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    zap:       '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    receipt:   '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
    shield:    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    map:       '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>',
    box3d:     '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    calendar:  '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    fileText:  '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    wrench:    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    users:     '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    settings:  '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    book:      '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'
  };

  function svg(name, sizePx = 16, extraClass = '') {
    const body = PATHS[name] || PATHS.dashboard;
    return `<span class="ga-svg-icon ${extraClass}" aria-hidden="true" style="font-size:${sizePx}px"><svg viewBox="0 0 24 24" width="${sizePx}" height="${sizePx}" focusable="false">${body}</svg></span>`;
  }

  function badge(name, bgHex = '#F5EDE3', fgHex = '#7C4A21') {
    return `<span class="ga-kpi-icon-badge" aria-hidden="true" style="background:${bgHex};color:${fgHex}">${svg(name, 16)}</span>`;
  }

  // 自動為缺少 aria-label 的按鈕補齊可存取名稱（取自 title 或文字內容）
  function enhanceA11y(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('button, a[role="button"]').forEach((el) => {
      if (el.getAttribute('aria-label')) return;
      const t = (el.getAttribute('title') || '').trim();
      if (t) {
        el.setAttribute('aria-label', t);
      } else {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 2) {
          // 單字元圖示按鈕補上基本語意
          const map = { '✕': '關閉', '×': '關閉', '☰': '切換選單', '↺': '重置', '+': '新增', '＋': '新增', '-': '縮小', '−': '縮小', '◀': '上一頁', '▶': '下一頁' };
          if (map[txt]) el.setAttribute('aria-label', map[txt]);
        }
      }
    });

    // 為側邊欄導覽加上語意地標與統一 SVG 圖示
    const sidebar = document.getElementById('app-sidebar');
    if (sidebar && !sidebar.getAttribute('aria-label')) {
      sidebar.setAttribute('aria-label', '總務主導覽選單');
    }

    const navIconMap = {
      'view-dashboard': 'dashboard',
      'view-projects': 'building',
      'view-statutory': 'receipt',
      'view-maint': 'repeat',
      'view-solar': 'sun',
      'view-utilities': 'zap',
      'view-safety': 'shield',
      'view-venue': 'map',
      'view-handbook': 'book',
      'view-gantt': 'calendar',
      'view-contacts': 'users',
      'view-docs': 'fileText',
      'view-settings': 'settings'
    };

    root.querySelectorAll('.nav-item[data-view], [data-nav-view]').forEach((item) => {
      if (item.dataset.gaIconDone) return;
      const vKey = item.dataset.view || item.dataset.navView || '';
      const iconName = navIconMap[vKey];
      if (!iconName) return;
      const iconSpan = item.querySelector('.nav-icon, .icon, span:first-child');
      if (iconSpan && !iconSpan.querySelector('svg')) {
        iconSpan.innerHTML = svg(iconName, 16);
        item.dataset.gaIconDone = '1';
      }
    });
  }

  window.GA_ICONS = { svg, badge, enhanceA11y, PATHS };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => enhanceA11y(document));
    } else {
      enhanceA11y(document);
    }
  }
})();
