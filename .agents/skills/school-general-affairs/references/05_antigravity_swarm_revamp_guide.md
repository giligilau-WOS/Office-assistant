# 05｜Antigravity + GitHub `/swarm` 網站改版策略與驗收門檻

> 適用角色：架構協調者（Orchestrator）、實作 Worker、審查員（Reviewer / Challenger / Auditor）

---

## 一、改版優先序（P0 → P1 → P2）

1. **【P0】架構清債與單一規則源貫通**：
   - `P0-1`：清除 `src/shell/app-shell.js`（與 `ops-module.js`、`maint-schedule-helper.js`、`solar-v2.js`、`solar-rent-terms.js`）殘留之 `renderCurrentView` 多重覆寫、`html.replace(...)` 字串插補與 CSS `!important`；將標案工具按鈕全面遷移至 `window.GA_V2.registry` 的 `projectToolbarActions`（依 `when(record)` 條件掛載）。
   - `P0-2`：安裝 `data/ga-domain-rules.json` 並掛載 `window.GA_V2.domainRules`；讓 Topbar 總務節氣膠囊、`Doc_Copilot` 公文範本（含密等／保存年限提醒）與 SOP 工作台共用同一規則源。
2. **【P1】高價值總務痛點升級**：
   - `P1-1`：`projects-v2.js` 補齊 `JP09` vs `JP06` 決標互斥攔截、114–115 工程會 8 大紅線檢核、竣工／決標法定 SLA 自動推算，並修復更名不即時刷新與 12 期分期去重缺口。
   - `P1-2`：`assets-v2.js` (`safety-wall`) 加入 `SAF-TYPHOON` 汛期防颱三階段巡檢與一鍵轉開小額搶修採購；水電模組補齊「年度溫室氣體碳盤查與四省節能」互動頁籤。
   - `P1-3`：`projects-v2.js` ↔ `venues-v2.js` 落實 `spatial_code` 施工鎖場與母子標案「交付核定預算書圖 → 喚醒子案上網公告」連動。
   - `P1-4`：`src/modules/handbook-v2.js` 升級為 10 篇／50 階段 SOP 檢核（含無覆蓋匯入標案階段）、1–12 月雙曆制節奏雷達、催辦公文範本一鍵複製。
3. **【P2】交接賦能**：
   - `P2-1`：`src/modules/handover-v2.js`（`F7`）純前端彙整「📦 職務交接清冊」與「👔 校長／主管一頁簡報」支援預覽及一鍵列印／PDF。

---

## 二、無衝突多代理人檔案所有權矩陣（`Workspace: "inherit"`）

在僅支援共用工作目錄（`Workspace: "inherit"`）的平行環境中，**嚴禁兩位同時執行的 Worker 編輯同一檔案**，且必須對照實際模組位置分工：

| 模組責任域 | 實際程式碼檔案 | 關鍵邊界與介面契約 |
| :--- | :--- | :--- |
| **資料、Skill、文件與手冊／交接** | `data/*`、`.agents/skills/school-general-affairs/*`、`AGENTS.md`、`CLAUDE.md`、`src/modules/handbook-v2.js`、`src/modules/handover-v2.js` | `sop-handbook.json` 須剝除 BOM；`handbook-v2.js` 須防呆 `doc.related_jp \|\| []`；`handover-v2.js` 絕不匯出 `gasUrl`/`token`。 |
| **採購與工程履約＋排程引擎** | `src/modules/projects-v2.js`、`src/engines/{eng-module,maint-schedule-helper,gantt-timeline}.js`、`project-case-number.js`、`project-timeline-presets.js` | 工具按鈕改走 `projectToolbarActions`；移除 `!important` 與死包裝器；保留 PR #19 與 36 期去重。 |
| **小額三軌、安檢牆、公文與設備** | `src/modules/statutory-v2.js`、`src/modules/assets-v2.js` | 注意 `safety-wall` 實際位於 `assets-v2.js`；暴露 `window.GA_STAT_V2.prefillEmergencyPurchase(...)`。 |
| **場地鎖場、光電、水電碳報表與 3D** | `src/modules/venues-v2.js`、`src/engines/{solar-v2,solar-rent-terms,utilities-report-pdf}.js`、`campus-3d.html` | 暴露 `window.GA_UTIL_REPORT.renderCarbonTabHTML(...)` 供外殼整合；絕不碰 `campus-3d-simulations.js` 與 `campus-3d-assets/**`。 |
| **外殼路由、首頁、側欄與掛載** | `src/shell/{app-shell,mobile-shell}.js`、`src/styles/mobile.css`、`ga-core-registry.js`、`ops-module.js`、`index.html` | 清除 `renderCurrentView` 多重覆寫與 `html.replace`；保留 PR #19 `isCycleDone` 與 `<768px` 手機巡檢殼；維持 `tokens.css` 與 `ui-icons.js` 位於根目錄。 |

---

## 三、交付前強制驗收門檻（Definition of Done）

1. **語法與資源檢查**：
   - `node --check *.js` 與 `src/**/*.js`、`tests/*.js` 全數退出碼 `0`。
   - `index.html` 內所有 `<script src="./...">` 與 `<link href="./...">` 指向之本機檔案皆存在且載入順序正確。
2. **自動化單元與合規驗證**：
   - `node tests/test-period-dedup.js` 與相關邏輯測試全數通過（PR #19 不倒退、12 期無重複）。
   - 於無頭 Chromium 啟動（`["--no-sandbox", "--disable-dev-shm-usage", "--disable-features=site-per-process", "--renderer-process-limit=1"]`，搭配 `try ... finally: await browser.close()`），針對 **`1366×650`**、**`1440×820`**、**`1920×1080`** 執行 `verifyDesignRulesCompliance()` 回傳 `pass: true`（`docNoScroll: true`、`noGhostDom: true`、`smallTextCount: 0`、`badTruncationCount: 0`），並於 **`390×844`** 確認手機巡檢模式正常無橫向捲軸。
3. **架構純淨與公開庫資安掃描**：
   - 零新增 `renderCurrentView` 覆寫、零 `html.replace(...)`、零 `!important`。
   - 全文正則掃描無真實校名、無真實案號、無廠商統編／電話／銀行帳號／保單號碼／Google Sheet ID。
