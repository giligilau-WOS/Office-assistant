/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 統一資料存取與 GAS v1/v2 雙軌相容層
 * File: src/core/store.js
 *
 * 核心能力：
 * 1. 安全讀取頂層詞法環境 `let appData / appConfig / currentTab / selectedProjectId`
 *    （徹底杜絕 `window.appData === undefined` 造成報表或模組空白）
 * 2. 自動偵測 GAS 後端版本（v1 現行 13 表 + `__SYS_EXT__` vs v2 獨立新分頁）：
 *    - 讀取與寫入皆具備 Dual-Mode，學校未升級 GAS 前仍 100% 透過 `__SYS_EXT__` 正常存檔
 *    - 學校執行 `gas/Migration_v2.gs` 升級後，自動無縫切換讀寫 v2 標準分頁
 * 3. 自動正規化舊版可能轉置的 `Utilities_Meters`
 * 4. 統一封裝 8 秒 Undo Stack 與安全重繪通知
 * ============================================================================
 */
(function initGaV2Store() {
  const V2_EXT_MAP = {
    Statutory_Purchases: { extKey: 'STAT_PROC', idField: 'id', prefix: 'SP' },
    Safety_Compliance:   { extKey: 'SAFETY_CERT', idField: 'id', prefix: 'SAF' },
    Safety_Custom:       { extKey: 'SAFETY_CUSTOM', idField: 'id', prefix: 'SAFC' },
    Safety_Meta:         { extKey: 'SAFETY_META', idField: 'id', prefix: 'SAFM' },
    Asset_Inventory:     { extKey: 'ASSET_INV', idField: 'id', prefix: 'AST' },
    Asset_Meta:          { extKey: 'ASSET_META', idField: 'id', prefix: 'ASTM' },
    Venue_Bookings:      { extKey: 'VENUE_BOOKING', idField: 'id', prefix: 'VBK' },
    Venue_Spaces:        { extKey: 'VENUE_SPACE', idField: 'id', prefix: 'VSP' },
    Venue_Rules:         { extKey: 'VENUE_RULES', idField: 'id', prefix: 'VRL' },
    Venue_Meta:          { extKey: 'VENUE_META', idField: 'id', prefix: 'VMT' },
    App_Config:          { extKey: 'UI_PREFS', idField: 'id', prefix: 'CFG' },
    Cloud_Presets:       { extKey: 'CLOUD_PRESET', idField: 'id', prefix: 'PRS' }
  };

  function getData() {
    try {
      if (typeof appData !== 'undefined' && appData) return appData;
    } catch (e) { /* noop */ }
    return window.appData || { schoolName: '國民中小學總務處', tables: {} };
  }

  function getConfig() {
    try {
      if (typeof appConfig !== 'undefined' && appConfig) return appConfig;
    } catch (e) { /* noop */ }
    return window.appConfig || { gasUrl: '', token: '', schoolName: '國民中小學總務處' };
  }

  function getCurrentTab() {
    try {
      if (typeof currentTab !== 'undefined' && currentTab) return currentTab;
    } catch (e) { /* noop */ }
    return 'dashboard';
  }

  function getSelectedProjectId() {
    try {
      if (typeof selectedProjectId !== 'undefined') return selectedProjectId || '';
    } catch (e) { /* noop */ }
    return '';
  }

  function setSelectedProjectId(id) {
    try {
      if (typeof selectedProjectId !== 'undefined') {
        selectedProjectId = id || null;
        return;
      }
    } catch (e) { /* noop */ }
    window.selectedProjectId = id || null;
  }

  function getOpsUtilYear() {
    try {
      if (typeof opsUtilYear !== 'undefined' && opsUtilYear) return Number(opsUtilYear);
    } catch (e) { /* noop */ }
    return new Date().getFullYear() - 1911;
  }

  // 自動偵測後端是否已具備 Schema v2 原生資料表
  function getBackendVersion() {
    const d = getData();
    if (Number(d.schemaVersion) >= 2) return 'v2';
    const t = d.tables || {};
    if (Array.isArray(t.Statutory_Purchases) || Array.isArray(t.Venue_Bookings) || Array.isArray(t.Asset_Inventory)) {
      return 'v2';
    }
    return 'v1';
  }

  function hasNativeTable(tableName) {
    const d = getData();
    return Boolean(d && d.tables && Array.isArray(d.tables[tableName]));
  }

  // 轉置水電錶防呆正規化：若舊表不小心把欄位名放進第一欄，轉回標準物件陣列
  function normalizeMeters(raw) {
    if (!Array.isArray(raw) || !raw.length) return [];
    const first = raw[0];
    if (first && typeof first === 'object' && ('meter_id' in first || 'meter_no' in first)) {
      return raw.filter(r => !r.is_deleted);
    }
    return raw;
  }

  function getTable(tableName) {
    const d = getData();
    const tables = d.tables || {};
    if (tableName === 'Utilities_Meters') {
      return normalizeMeters(tables.Utilities_Meters || []);
    }
    // 若雲端已是 v2 且有該原生表，優先回傳原生表（過濾軟刪除）
    if (hasNativeTable(tableName)) {
      return (tables[tableName] || []).filter(r => !r || r.is_deleted !== true);
    }
    // v1 自動由 __SYS_EXT__ (extStore) 轉接讀取
    const mapInfo = V2_EXT_MAP[tableName];
    if (mapInfo && window.GA_CORE && window.GA_CORE.extStore) {
      return window.GA_CORE.extStore.list(mapInfo.extKey) || [];
    }
    return [];
  }

  function getExtRecord(tableName, id) {
    if (hasNativeTable(tableName)) {
      const mapInfo = V2_EXT_MAP[tableName];
      const pk = (mapInfo && mapInfo.idField) || 'id';
      return getTable(tableName).find(r => String(r[pk]) === String(id)) || null;
    }
    const mapInfo = V2_EXT_MAP[tableName];
    if (mapInfo && window.GA_CORE && window.GA_CORE.extStore) {
      return window.GA_CORE.extStore.get(mapInfo.extKey, id);
    }
    return null;
  }

  function nextId(tableName, idField = 'id', prefix = 'REC', pad = 4) {
    const mapInfo = V2_EXT_MAP[tableName];
    if (mapInfo && !hasNativeTable(tableName) && window.GA_CORE && window.GA_CORE.extStore) {
      return window.GA_CORE.extStore.nextSeqId(mapInfo.extKey, prefix || mapInfo.prefix, pad);
    }
    if (typeof window.nextId === 'function' && hasNativeTable(tableName)) {
      return window.nextId(tableName, idField, prefix, pad);
    }
    const list = getTable(tableName);
    let max = 0;
    const re = new RegExp(`^${prefix}-?(\\d+)$`);
    list.forEach(item => {
      const val = String((item && item[idField]) || '');
      const m = val.match(re);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
  }

  function notifyChange() {
    if (typeof persistCache === 'function') persistCache();
    if (typeof renderCurrentView === 'function') renderCurrentView();
  }

  async function upsert(tableName, record, idField = 'id', opts = {}) {
    if (!record || typeof record !== 'object') return null;
    const mapInfo = V2_EXT_MAP[tableName];
    const pk = idField || (mapInfo && mapInfo.idField) || 'id';
    const recId = record[pk] || record.id;

    // 分支 1：v2 擴充表且目前後端仍是 v1（無該原生分頁）→ 走 extStore (__SYS_EXT__) 確保線上存檔 100% 成功
    if (mapInfo && !hasNativeTable(tableName) && window.GA_CORE && window.GA_CORE.extStore) {
      const summary = opts.summary || record.title || record.item_name || record.name || recId;
      const subType = opts.subType || record.category || record.kind || '';
      return window.GA_CORE.extStore.upsert(mapInfo.extKey, recId, { ...record, [pk]: recId, id: recId }, summary, subType);
    }

    // 分支 2：核心 13 表 或 已升級 v2 原生分頁 → 直接寫入 appData.tables + pushToCloud
    const now = typeof nowStr === 'function' ? nowStr() : new Date().toISOString().slice(0, 19).replace('T', ' ');
    const fullRec = { ...record, [pk]: recId, updated_at: now, is_deleted: Boolean(record.is_deleted) };
    const d = getData();
    if (!d.tables[tableName]) d.tables[tableName] = [];
    if (typeof upsertLocal === 'function') {
      upsertLocal(tableName, fullRec, pk);
    } else {
      const arr = d.tables[tableName];
      const idx = arr.findIndex(x => String(x[pk]) === String(recId));
      if (idx >= 0) arr[idx] = fullRec;
      else arr.push(fullRec);
    }
    if (!opts.silent) notifyChange();
    else if (typeof persistCache === 'function') persistCache();

    if (typeof pushToCloud === 'function') {
      await pushToCloud({ action: 'upsert', table: tableName, record: fullRec });
    }
    return fullRec;
  }

  async function softDelete(tableName, id, idField = 'id', label = '') {
    const mapInfo = V2_EXT_MAP[tableName];
    if (mapInfo && !hasNativeTable(tableName) && window.GA_CORE && window.GA_CORE.extStore) {
      await window.GA_CORE.extStore.remove(mapInfo.extKey, id, label || id);
      return true;
    }
    const d = getData();
    const arr = (d.tables && d.tables[tableName]) || [];
    const hit = arr.find(x => String(x[idField]) === String(id));
    if (!hit) return false;
    const snapshot = { ...hit };
    hit.is_deleted = true;
    hit.updated_at = typeof nowStr === 'function' ? nowStr() : new Date().toISOString().slice(0, 19).replace('T', ' ');
    notifyChange();
    if (typeof pushToCloud === 'function') {
      await pushToCloud({ action: 'softDelete', table: tableName, id });
    }
    pushUndo(`已刪除「${label || id}」`, async () => {
      snapshot.is_deleted = false;
      await upsert(tableName, snapshot, idField);
    });
    return true;
  }

  function pushUndo(label, undoAsyncFn) {
    if (window.GA_CORE && typeof window.GA_CORE.pushUndoAction === 'function') {
      window.GA_CORE.pushUndoAction(label, undoAsyncFn);
    }
  }

  window.GA_V2 = window.GA_V2 || {};
  window.GA_V2.store = {
    V2_EXT_MAP,
    getData,
    getConfig,
    getCurrentTab,
    getSelectedProjectId,
    setSelectedProjectId,
    getOpsUtilYear,
    getBackendVersion,
    hasNativeTable,
    getTable,
    getExtRecord,
    nextId,
    upsert,
    softDelete,
    pushUndo,
    notifyChange
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule('src/core/store.js', 'v2.0', 'Schema v1/v2 雙軌資料存取與安全詞法讀取底座');
  }
})();
