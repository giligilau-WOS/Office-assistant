# Google Apps Script 後端資料契約（v1 / v2 雙軌相容規範）

## 1. 雙軌自動偵測機制（零停機保證）
前端 `src/core/store.js` 會依據 `bootstrap` 回傳之 `tables` 自動判別後端版本：
- **v1 模式（預設相容現行試算表）**：當試算表尚未建立 `Statutory_Purchases`、`Venue_Bookings`、`Asset_Inventory` 等新分頁時，`store.getTable()` 與 `store.upsert()` 會自動透過 `GA_CORE.extStore` 讀寫 `Project_Responsibilities`（`project_id = "__SYS_EXT__"`），**使用者無須修改任何 Apps Script 即可正常存檔**。
- **v2 模式（執行 `Migration_v2.gs` 後自動啟用）**：當 `bootstrap` 回傳包含對應 v2 分頁陣列時，前端立即改為直接讀寫該獨立分頁（`action: "upsert" | "batchUpsert" | "softDelete"`）。

## 2. 核心新增欄位與分頁對照

| 資料表 | 模式 | 主鍵 | 用途說明 |
|---|---|---|---|
| `Projects`（新增欄位 `paid_amount`） | v1 + v2 | `project_id` | 記錄標案手動累加之「已付金額」，供計算執行率與驗收後 15 日未付提醒 |
| `Annual_Routines` | v1 + v2 | `routine_id` | 例行業務與設備定期保養共用排程表（受 PR #19 `isCycleDone` 防倒退保護） |
| `Statutory_Purchases` | v2（v1 轉接 `STAT_PROC`） | `id` | 小額採購 §14 累計、綠色採購、身障優先採購三軌台帳 |
| `Safety_Compliance` | v2（v1 轉接 `SAFETY_CERT`） | `id` | 校園法定安檢合規證照牆 |
| `Asset_Inventory` | v2（v1 轉接 `ASSET_INV`） | `id` | 設備履歷與庶務耗材安全庫存 |
| `Venue_Bookings` | v2（v1 轉接 `VENUE_BOOKING`） | `id` | 場地與教室 10 節次借用紀錄 |
| `App_Config` / `Cloud_Presets` | v2（v1 轉接 `UI_PREFS` / `CLOUD_PRESET`） | `id` | 會計關帳日、節次時間表、卡片顯示偏好與雲端範本 |

## 3. 選配升級步驟（各校總務處可自由決定何時執行）
1. 開啟學校綁定的 Google 試算表 → 點選上方選單「擴充功能 → Apps Script」。
2. 新增檔案貼入 `gas/Migration_v2.gs`，選擇 `migrateToSchemaV2` 執行一次（既有 `__SYS_EXT__` 資料將自動無損複製至新分頁，原資料保留不刪除）。
3. 若學校的 `Code.gs` 有寫死允許回傳的分頁白名單，將上述新分頁名稱加入 `bootstrap` 回傳清單並重新部署 Web App 即可。
