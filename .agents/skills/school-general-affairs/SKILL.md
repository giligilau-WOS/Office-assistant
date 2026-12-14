---
name: school-general-affairs
description: >-
  台灣國民中小學總務處全業務領域知識與「總務行政戰情助理」網站架構開發技能（100% 去識別通用版）。
  涵蓋學校總務處 9 大實務領域（工程／勞務／財物採購與 114-115 法規紅線、公文簽辦與 1-12 月雙曆制節奏、
  例行維護續約、太陽能光電與水電監控、法定公安消防安檢、財產與工友行政、場地借用與施工鎖場、
  校園修繕報修與颱風汛期災害防救、環境與能源碳盤查），並內建專為 Antigravity + GitHub + /swarm
  多代理人網站改版設計的 P0-P2 改版方向建議與無衝突檔案分工矩陣。
---

# 台灣國中小總務處全業務領域技能 (`school-general-affairs`)

> **適用對象**：所有開發、重構或以 **Antigravity `/swarm`** 改版 [Office-assistant](https://github.com/giligilau-WOS/Office-assistant) 的架構 AI 與工程代理。  
> **搭配憲章**：前端視覺、零捲動與插槽規範請同時嚴格遵守根目錄 `UI_DESIGN_RULES.md`（v2.0）。

---

## 一、總務處 9 大業務 × 網站模組對應矩陣

任何新增功能或改版前，請先依下表確認業務歸屬與既有模組位置，**嚴禁打破首頁 6 格上限或重複造輪子**：

| # | 總務業務領域 | 對應現有網站模組／檔案 | 側欄分組 (`navGroup`) | 按需載入參考檔 |
| :-: | :--- | :--- | :---: | :--- |
| 1 | **採購招標（工程／勞務／財物）** | `src/modules/projects-v2.js`、`src/engines/eng-module.js`、`gantt-timeline.js` | `procurement` | `references/01_procurement_and_redlines.md` |
| 2 | **小額防拆單、綠採與身障優採** | `src/modules/statutory-v2.js` (`F1`) | `procurement` | `references/01_procurement_and_redlines.md` |
| 3 | **公文簽辦與年度雙曆制節奏** | `src/modules/assets-v2.js` (`Doc_Copilot`)、`src/modules/handbook-v2.js` | `procurement` | `references/02_official_docs_and_rhythm.md` |
| 4 | **例行維護契約與年末批次續約** | `src/engines/maint-schedule-helper.js` | `ops` | `references/03_routine_utilities_solar_safety.md` |
| 5 | **太陽能光電租賃與水電費監控** | `src/engines/solar-v2.js`、`solar-rent-terms.js`、`utilities-report-pdf.js` | `ops` | `references/03_routine_utilities_solar_safety.md` |
| 6 | **法定公安、消防與校園安檢牆** | `src/modules/statutory-v2.js` (`F3`) | `ops` | `references/03_routine_utilities_solar_safety.md` |
| 7 | **場地短期借用與施工衝突鎖場** | `src/modules/venues-v2.js` (`F5`)、`campus-3d.html` (`F2`) | `assets` | `references/04_venues_repairs_disaster_env.md` |
| 8 | **校園修繕、校樹與汛期災害防救** | `src/modules/statutory-v2.js`、`src/modules/assets-v2.js` | `ops` / `assets` | `references/04_venues_repairs_disaster_env.md` |
| 9 | **財產工友與環境能源（碳盤查）** | `src/modules/assets-v2.js` (`F4`)、能源分頁、`handbook-v2.js` | `ops` / `assets` | `references/04_venues_repairs_disaster_env.md` |

> **啟動 Antigravity `/swarm` 改版前必讀**：請先讀取 `references/05_antigravity_swarm_revamp_guide.md`，取得 P0～P2 改版路線圖與 4 Worker + 1 Verifier 無衝突檔案所有權切分表。

---

## 二、網站共用結構化資料源（Single Data Source）

網站 `data/` 下提供兩份 100% 去識別化之標準 JSON，各模組應直接讀取而非在 `.js` 內硬編碼法規數字或公文範本：
1. **`./data/sop-handbook.json`**：10 篇流程手冊、50 個標準階段檢核清單、JP01～JP20／ZZ05 內控對照。
2. **`./data/ga-domain-rules.json`**：載入後掛載於 `window.GA_V2.domainRules`，包含：
   - `monthly_rhythm`：1～12 月學校總務行事曆節奏與提前預警。
   - `statutory_deadlines`：法定金額門檻、等標期、驗收結算與決標公告天數。
   - `quick_templates`：廠商催辦、防颱巡檢與三段式公文簽稿骨架（純去識別佔位符）。
   - `cross_module_rules`：跨模組自動防呆與連動規則。

---

## 三、開發總務功能必守 6 大實務紅線

1. **公開庫零個資鐵律**：嚴禁硬編碼任何真實學校名稱、機關案號、廠商統編、聯絡人姓名電話、銀行帳號、保單字號或 Google Sheet ID。
2. **民國年優先顯示**：所有介面日期統一以民國年顯示（如 `115/12/15 (二)`），底層存檔維持 ISO `YYYY-MM-DD`。
3. **採購法制互斥防呆**：不得混寫「評分及格最低標（必訂底價、審查不含價格）」與「適用最有利標（可固定金額不訂底價）」。
4. **114～115 工程會新制**：介面檢核項與範本嚴禁要求「投標廠商大章」或以「企劃書份數／裝訂瑕疵」判無效標。
5. **跨模組真實急迫度**：所有提醒一律按實際剩餘天數（`daysLeft`）與法定死線權重排序，禁止 60 天遠期黃燈壓過 7 天內必辦紅燈。
6. **插槽化不覆寫**：新功能一律透過 `window.GA_V2.registry.registerModule(...)` 掛載並使用 `@layer modules`，嚴禁覆寫 `renderCurrentView` 或使用 `!important`。
