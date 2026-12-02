/**
 * ============================================================================
 * 國民中小學總務行政戰情助理 — Google Sheets Schema v2 無損升級腳本（選配）
 * File: gas/Migration_v2.gs
 *
 * 說明：
 * - 前端 `src/core/store.js` 已內建 v1/v2 雙軌自動相容，未執行本腳本前系統仍可 100% 正常運作。
 * - 當學校總務處希望將原本寄居於 `Project_Responsibilities (__SYS_EXT__)` 的延伸模組資料
 *   拆分為獨立、易讀的 Google Sheets 分頁時，可將本檔貼入試算表的「擴充功能 > Apps Script」，
 *   手動執行一次 `migrateToSchemaV2()` 即可無損轉移（舊 `__SYS_EXT__` 列仍保留備份不刪除）。
 * ============================================================================
 */

function migrateToSchemaV2() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var specs = [
    { sheet: 'Statutory_Purchases', extKey: 'STAT_PROC', headers: ['id', 'purchase_date', 'item_name', 'category', 'vendor_name', 'amount', 'count_in_sec14', 'is_green', 'green_mark_no', 'is_priority', 'priority_org_type', 'voucher_no', 'note', 'updated_at', 'is_deleted'] },
    { sheet: 'Safety_Compliance',   extKey: 'SAFETY_CERT', headers: ['id', 'title', 'authority', 'cycle_label', 'last_check_date', 'next_due_date', 'vendor_name', 'cert_no', 'status_note', 'updated_at', 'is_deleted'] },
    { sheet: 'Asset_Inventory',     extKey: 'ASSET_INV', headers: ['id', 'kind', 'name', 'location', 'qty', 'safety_qty', 'unit', 'linked_project_id', 'note', 'updated_at', 'is_deleted'] },
    { sheet: 'Venue_Bookings',      extKey: 'VENUE_BOOKING', headers: ['id', 'space_id', 'booking_date', 'start_time', 'end_time', 'periods_json', 'org_name', 'purpose', 'contact_name', 'fee_status', 'note', 'updated_at', 'is_deleted'] },
    { sheet: 'App_Config',          extKey: 'UI_PREFS', headers: ['id', 'config_json', 'updated_at', 'is_deleted'] },
    { sheet: 'Cloud_Presets',       extKey: 'CLOUD_PRESET', headers: ['id', 'preset_type', 'title', 'payload_json', 'updated_at', 'is_deleted'] }
  ];

  // 1. 確保 Projects 表具備 paid_amount 欄位（批次 ② 標案手動累加已付金額）
  ensureColumnExists_(ss, 'Projects', 'paid_amount');

  // 2. 建立 v2 分頁並由 Project_Responsibilities (__SYS_EXT__) 匯入既有紀錄
  var respSheet = ss.getSheetByName('Project_Responsibilities');
  var extRows = respSheet ? readSheetObjects_(respSheet) : [];

  specs.forEach(function(sp) {
    var sh = ss.getSheetByName(sp.sheet);
    if (!sh) {
      sh = ss.insertSheet(sp.sheet);
      sh.appendRow(sp.headers);
      sh.setFrozenRows(1);
    }
    var existingIds = {};
    readSheetObjects_(sh).forEach(function(r) {
      if (r.id) existingIds[String(r.id)] = true;
    });

    var matched = extRows.filter(function(r) {
      return String(r.project_id) === '__SYS_EXT__' && String(r.phase_name) === sp.extKey && String(r.is_deleted) !== 'true';
    });

    matched.forEach(function(r) {
      try {
        var obj = JSON.parse(r.roles_matrix_json || '{}');
        var recId = String(obj.id || r.item_no || '');
        if (!recId || existingIds[recId]) return;
        var rowVals = sp.headers.map(function(h) {
          if (h === 'id') return recId;
          if (h === 'config_json' || h === 'payload_json') return JSON.stringify(obj);
          if (h === 'periods_json') return JSON.stringify(obj.periods || []);
          if (h === 'updated_at') return obj.updated_at || r.updated_at || '';
          if (h === 'is_deleted') return false;
          return obj[h] !== undefined ? obj[h] : '';
        });
        sh.appendRow(rowVals);
        existingIds[recId] = true;
      } catch (err) {
        Logger.log('Skip malformed row: ' + err);
      }
    });
  });

  Logger.log('Schema v2 無損遷移完成！');
}

function ensureColumnExists_(ss, sheetName, colName) {
  var sh = ss.getSheetByName(sheetName);
  if (!sh || sh.getLastColumn() < 1) return;
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  if (headers.indexOf(colName) === -1) {
    sh.getRange(1, headers.length + 1).setValue(colName);
  }
}

function readSheetObjects_(sh) {
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var vals = sh.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = vals[0].map(String);
  var out = [];
  for (var i = 1; i < vals.length; i++) {
    var o = {};
    for (var j = 0; j < headers.length; j++) o[headers[j]] = vals[i][j];
    out.push(o);
  }
  return out;
}
