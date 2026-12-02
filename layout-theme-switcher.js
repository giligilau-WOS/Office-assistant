/**
 * ============================================================================
 * 學校總務行政助理 — 3 套精選視覺主題切換器 (layout-theme-switcher.js v2.0)
 * 依 /grill-me 定案：
 * 1. 移除 4 種版面結構切換，固定「上層 6 指標＋下層 5:4:3 三欄」
 * 2. 只保留 3 套主題：
 *    - sand  ：07 暖沙雙層黃金艙（預設）
 *    - civic ：09 政務高對比（投影／高清晰）
 *    - dark  ：深色模式（夜間護眼／戰情大螢幕）
 * 3. 第一次開啟依系統深/淺色自動決定；手動切換記於 localStorage
 * 4. 頂列放一顆輕巧切換按鈕，點一下循環切換（不另開大彈窗）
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

  // 注入主題補充樣式（@layer themes）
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
          background: #E2E8F0 !important;
          border-right-color: #94A3B8 !important;
        }

        /* 深色模式：補齊側欄、頂列、卡片與輸入框深色表面 */
        html[data-theme="dark"] body { background: var(--bg-canvas); color: var(--text-primary); }
        html[data-theme="dark"] #nordic-sidebar {
          background: #181B22 !important;
          border-right: 1px solid #2E3442 !important;
        }
        html[data-theme="dark"] #nordic-main-col > .topbar {
          background: #181B22 !important;
          border-bottom: 1px solid #2E3442 !important;
        }
        html[data-theme="dark"] .panel,
        html[data-theme="dark"] .kpi-card,
        html[data-theme="dark"] .ops-mini-card,
        html[data-theme="dark"] .sp-pane,
        html[data-theme="dark"] .sp-card {
          background: var(--bg-surface) !important;
          border-color: var(--border-subtle) !important;
          color: var(--text-primary) !important;
        }
        html[data-theme="dark"] #nordic-sidebar .nav-tab { color: #CBD5E1 !important; }
        html[data-theme="dark"] #nordic-sidebar .nav-tab:hover { background: #252A36 !important; color: #F8FAFC !important; }
        html[data-theme="dark"] #nordic-sidebar .nav-tab.active {
          background: var(--brand-primary) !important;
          color: #111318 !important;
          font-weight: 800 !important;
        }
        html[data-theme="dark"] .ns-school-name,
        html[data-theme="dark"] .nt-greet-title {
          color: #F8FAFC !important;
        }
        html[data-theme="dark"] .ns-sub,
        html[data-theme="dark"] .nt-greet-sub {
          color: #9CA3AF !important;
        }
        html[data-theme="dark"] #nordic-side-calendar {
          background: #1D212A !important;
          border-color: #2E3442 !important;
          color: #E5E7EB !important;
        }
        html[data-theme="dark"] #nordic-side-calendar * {
          color: inherit;
        }
        html[data-theme="dark"] input,
        html[data-theme="dark"] select,
        html[data-theme="dark"] textarea {
          background: #111318 !important;
          color: #F3F4F6 !important;
          border-color: #3E4658 !important;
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
