/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 乾淨插槽註冊橋接與沉浸式美術安全預設樁 (Stub)
 * File: src/core/registry.js
 *
 * 職責：
 * 1. 將 `window.GA_V2.registry` 對接至 `window.GA_CORE`，確保新舊模組共用同一插槽表
 * 2. 預先提供 `window.GA_V2.fx` 安全預設實作（No-op / 乾淨降級卡片）：
 *    讓業務模組（Worker A~D）與主視覺美術代理（`@visual-art-director`）可 100% 獨立平行開發，
 *    即使在離線單元測試或減少動態模式下呼叫 `GA_V2.fx.*` 也絕不報錯。
 * ============================================================================
 */
(function initGaV2Registry() {
  window.GA_V2 = window.GA_V2 || {};

  const esc = s => (window.GA_V2.domain ? window.GA_V2.domain.escHtml(s) : String(s ?? ''));

  // 預設美術與微互動安全樁（當 src/shell/immersive-fx.js 載入時會自動升級覆蓋）
  const defaultFx = {
    emptyStateSvg(kind, title, subtitle = '', actionHtml = '') {
      return `
        <div class="empty-state ga-empty-v2" data-empty-kind="${esc(kind || 'info')}" style="padding:22px 14px;text-align:center">
          <div style="font-size:15px;font-weight:800;color:var(--text-primary,#1C1917)">${esc(title || '目前尚無資料')}</div>
          ${subtitle ? `<div style="font-size:13px;color:var(--text-muted,#57534E);margin-top:4px">${esc(subtitle)}</div>` : ''}
          ${actionHtml ? `<div style="margin-top:10px">${actionHtml}</div>` : ''}
        </div>
      `;
    },
    celebrateCheck(_targetEl) { /* upgraded by immersive-fx.js */ },
    animateKpiNumbers(_rootEl) { /* upgraded by immersive-fx.js */ },
    openPortalTo3D(url, _label) {
      if (url) window.open(url, '_blank', 'noopener');
    }
  };

  window.GA_V2.fx = Object.assign({}, defaultFx, window.GA_V2.fx || {});

  window.GA_V2.registry = {
    registerModule(manifest) {
      if (window.GA_CORE && typeof window.GA_CORE.registerModule === 'function') {
        window.GA_CORE.registerModule(manifest);
      }
    },
    getModule(id) {
      return window.GA_CORE && typeof window.GA_CORE.getModule === 'function'
        ? window.GA_CORE.getModule(id)
        : undefined;
    },
    getModules() {
      return window.GA_CORE && typeof window.GA_CORE.getModules === 'function'
        ? window.GA_CORE.getModules()
        : [];
    },
    onBeforeRender(fn) {
      if (window.GA_CORE && typeof window.GA_CORE.onBeforeRender === 'function') {
        window.GA_CORE.onBeforeRender(fn);
      }
    },
    onAfterRender(fn) {
      if (window.GA_CORE && typeof window.GA_CORE.onAfterRender === 'function') {
        window.GA_CORE.onAfterRender(fn);
      }
    }
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/core/registry.js', 'v2.0', 'GA_V2 插槽橋接與沉浸式美術安全預設介面');
  }
})();
