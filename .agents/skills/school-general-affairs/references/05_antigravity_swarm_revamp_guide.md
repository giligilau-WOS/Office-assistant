# 05 Antigravity + GitHub + `/swarm` 網站改版方向建議與多代理人分工指南

本指南專為使用 **Antigravity + GitHub + `/swarm`** 對 `Office-assistant` 進行重構與功能升級之協調者（Coordinator）與 Worker 設計，目標是讓每次改版**100% 對齊現有架構、零檔案互踩、直擊總務處真實痛點**。

---

## 一、優先改版方向建議（P0 → P1 → P2 路線圖）

### P0｜架構清債與單一資料源貫通（最先做，避免愈改愈難維護）
1. **清除 `src/shell/app-shell.js` 殘留字串覆寫債**
   - **現況痛點**：`src/shell/app-shell.js` 仍殘留 `renderProjectsListHTML` 舊式覆寫與 `html.replace('📊 單案甘特圖預覽</button>', ...)` 字串插補，按鈕文字一改即靜默失效。
   - **改版做法**：全面改用 `window.GA_V2.registry` 與 `projectToolbarActions`（搭配 `when(record)` 條件顯示），徹底消滅字串劫持。
2. **以 `data/ga-domain-rules.json`（`window.GA_V2.domainRules`）統一驅動全站規則**
   - **改版做法**：
     - Topbar「總務節氣膠囊」改讀 `domainRules.monthly_rhythm[當月]`，不再寫死月份判斷。
     - `assets-v2.js` 之 `openDocCopilotModal`（公文助手）直接讀取 `domainRules.quick_templates`，補上密等提示（委員與底價標示 `密／公布時解密`）。
     - `statutory-v2.js` 與 `projects-v2.js` 共享 `domainRules.statutory_deadlines` 與 `cross_module_rules`。

### P1｜貼近總務日常的高價值業務升級（不爆版、不破 6 格首頁）
3. **採購「決標方式互斥防呆」＋ 114～115 工程會 8 大紅線內建檢核**
   - 在 `projects-v2.js` 建案精靈與招標準備階段加入即時檢查：若同時勾選「評分及格最低標」與「不訂底價／固定價格」立即紅字攔截；上網公告前檢核表自動帶入 R1（無廠商大章）、R2（企劃書份數不判無效標）、R3（115.07 切結書 1）、R4（115.10 資安附記聲明）。
4. **將「汛期防颱／修繕」與「環境碳盤查」自然融入現有模組**
   - **嚴守首頁 6 格上限**：不新增第 7 張首頁卡。
   - 於 `statutory-v2.js`（法定安檢牆）新增「汛期防颱前中後巡檢」卡片，支援災損／缺失一鍵轉開小額搶修採購。
   - 於水電／能源模組新增「年度溫室氣體碳盤查與四省節能」頁籤，直接帶入本系統全年用電度數合計，減少承辦人重複計算。
5. **工程施工鎖場 × 母子標案聯動閉環**
   - `projects-v2.js` 標案欄位支援 `linked_project_id`（設計監造母案 ↔ 工程施工子案）與 `spatial_code`（空間代碼）。
   - 當工程案進入施工期，自動在 `venues-v2.js` 平面圖標記 `🚧 施工鎖場禁借`；當設計監造案交付預算書圖，自動在戰情室喚醒子案發包死線。

### P2｜主管簡報與職務交接賦能
6. **`F7` 一鍵職務交接清冊與主管一頁簡報模式**
   - 彙整未結標案、年度例行排程、法定安檢到期狀態、光電水電異常與開口契約餘額，提供純前端列印／匯出交接摘要（不外傳任何資料至第三方伺服器）。

---

## 二、Antigravity `/swarm` 無衝突多代理人分工矩陣

啟動 `/swarm` 進行多檔改版時，請依下列 **File Ownership** 指派 Worker（建議使用 `workspace: "share"` 隔離編輯，Verifier 維持 `inherit`），**嚴禁兩位 Worker 同時改寫同一檔案**：

| Swarm 角色 | 專責業務線 | 獨佔檔案所有權（File Ownership） | 核心交付目標 |
| :--- | :--- | :--- | :--- |
| **`worker-procurement`** | 採購工程與公文助手 | `src/modules/projects-v2.js`、`src/modules/assets-v2.js` | 決標互斥防呆、114-115 紅線檢核、母子案連動、`Doc_Copilot` 接 `domainRules` |
| **`worker-safety`** | 法定採購、安檢與續約 | `src/modules/statutory-v2.js`、`src/engines/maint-schedule-helper.js` | §14/綠採/優採精算、汛期防颱巡檢卡、年末續約批次開案 |
| **`worker-campus`** | 場地、光電與能源 | `src/modules/venues-v2.js`、`src/engines/solar-v2.js`、`src/engines/utilities-report-pdf.js` | 工程施工自動鎖場、光電排程 KPI 整合、碳盤查用電度數彙總 |
| **`worker-shell`** | 殼層清債與手冊雷達 | `src/shell/app-shell.js`、`src/modules/handbook-v2.js`、`index.html` | 清除 `app-shell.js` 字串覆寫、Topbar 節氣膠囊接 `domainRules`、手冊雷達與範本頁 |
| **`verifier`** | 品質與合規守門員 | （只讀不改碼） | 跑 `node --check *.js`、`verifyDesignRulesCompliance()`（`1366×650` / `1440×820` / `1920×1080`）、去識別掃描 |

---

## 三、每次改版合併前強制驗收清單（Definition of Done）

1. **語法檢查**：全站 `node --check *.js` 與 `src/**/*.js` 零錯誤。
2. **一屏零捲動**：於 `1366×650`、`1440×820`、`1920×1080` 執行 `verifyDesignRulesCompliance()` 回傳 `pass: true`。
3. **架構純淨**：零新增 `renderCurrentView` 覆寫、零 `!important`、零 `#ud-legacy-dash` 殭屍 DOM。
4. **公開庫資安**：零硬編碼校名、真實案號、統編、電話、銀行帳號、保單號或 Google Sheet ID。
