# 04｜場地施工鎖場、防颱搶修、財產連動與環境碳盤查

> 適用模組：`src/modules/venues-v2.js` (`F5`)、`campus-3d.html` (`F2`)、`src/modules/assets-v2.js` (`F3`/`F4`)、`src/engines/utilities-report-pdf.js`、`src/modules/handover-v2.js` (`F7`)

---

## 一、場地短期借用與工程施工衝突鎖場 (`venues-v2.js` × `projects-v2.js`)

1. **通用空間代碼 (`spatial_code`) 錨點契約**：
   - 為保持公開程式碼庫通用性，採用標準空間代碼對映校區設施（例如：`FAC-TRACK` ↔ `SP-TRACK` 運動場跑道、`FAC-COURT` ↔ `SP-GYM` / `SP-BASKET` 風雨或戶外球場、`BLD-HALL` ↔ `SP-HALL` / `SP-MTG` 穿堂會議室、`BLD-KITCHEN` ↔ `SP-FOOD` 廚房與食育教室、`BLD-MAIN-RF` 屋頂光電）。
   - `Projects` 可於主檔或 `flags_json.spatial_code` 綁定空間代碼，同時保留場地關鍵字（`keywords`）比對作為相容備援。
2. **兩級衝突防呆 (`rule-venue-lock`)**：
   - **第一級（強制硬鎖場 `LOCK`）**：凡標案狀態為 `施工中` 或具進行中之施工階段且符合空間代碼／關鍵字者，場地看板自動標記 `🚧 工程施工鎖場禁借`，並停用借用表單儲存鈕（`disabled`），徹底防止施工期間誤借場地。
   - **第二級（一般重疊衝突）**：既有外借時段重疊時，逐筆顯示衝突單位與節次，須手動勾選確認共用方塊始可存檔。
   - 已結案或廢標撤案之工程標案**不得**鎖定場地。
3. **3D 數位雙生雙向橋接 (`campus-3d.html`)**：
   - 左上角常駐「← 返回戰情室」膠囊鈕；支援 URL 參數 `?focus=<spatial_code>&project=<project_id>` 直接飛至對應建築／場地並同步讀取 `Venue_Bookings` 與施工狀態。
   - **嚴禁修改** `campus-3d-simulations.js` 與 `campus-3d-assets/**`。

---

## 二、校園修繕、校樹與汛期防颱災害防救

- **不新增首頁卡，整合於既有安檢牆與報修流**：
  1. **防颱／豪雨前（整備）**：頂樓落水頭與校園排水溝清淤、屋頂太陽能板支架與壓塊緊固檢視、高大喬木修剪與支撐加固、施工中工地圍籬／防塵網／抽水機具加固、防災沙包與備用照明庫存盤點。
  2. **防颱／豪雨中（應變）**：門窗上鎖巡視、地下室／低窪處積水監看與緊急聯絡人待命。
  3. **防颱／豪雨後（復原）**：環境障礙清除、漏水與設備損壞勘查，確認災損後於安全牆點選「🚨 轉開小額搶修採購」一鍵帶入緊急搶修請購單（`GA_STAT_V2.prefillEmergencyPurchase`）。

---

## 三、財產設備生命週期與維護契約連動 (`F4`: `asset-inv`)

1. **設備台數變動同步提示 (`rule-asset-maint`)**：
   - 飲水機、冷氣、電梯等受維護契約（`linked_project_id`）納管之設備，於新增、報廢或調整 `qty` 時，系統應主動彈出確認提示：「此設備數量變動可能影響年度維護保養契約單價或分期總額，是否同步檢視／調整後續分期請款（`Project_Billings`）？」。
2. **耗材安全庫存預警**：
   - 當 `kind === '庶務耗材'` 且 `qty <= safety_qty` 時，自動進入戰情室提醒佇列提示補貨請購，優先導引採購具環保標章或庇護工場品項。

---

## 四、年度溫室氣體碳盤查、四省節能與職務交接包

1. **水電碳盤查試算基準**：
   - 依經濟部能源署／環境部公告排碳係數估算校園碳排量（以系統現行參數為主，供校內盤查填報與趨勢分析）：
     - 電力排碳係數：**`0.494` kgCO₂e / 度 (kWh)**
     - 自來水排碳係數：**`0.156` kgCO₂e / 度 (m³)**
   - 互動式「年度溫室氣體碳盤查與四省節能」頁籤自動計算全年總用電度數、總用水度數、總碳排量（公噸 CO₂e）、夏月（5–10 月）與非夏月占比、同期增減百分比（YoY %），並標註 $> 20\%$ 異常月別供承辦人填寫異常說明備查。
2. **`F7` 純前端職務交接包與校長一頁簡報 (`handover-v2.js`)**：
   - **100% 純瀏覽器端聚合**：讀取 `Projects`、`Project_Tasks`、`Project_Billings`、`Annual_Routines`、`Safety_Compliance`、`Solar_Contracts`、`Solar_Records`、`Utilities_Meters`、`Utilities_Bills`、`Statutory_Purchases`、`Venue_Bookings`、`Asset_Inventory`。
   - **安全原則**：只呈現業務現況、餘額與雲端資料夾連結，**絕對不可輸出** `gasUrl`、`token` 或其他機敏連線憑證。
   - 支援瀏覽器預覽與一鍵列印／另存 PDF（含彈窗受阻時之隱藏 `<iframe>` 備援列印）。
