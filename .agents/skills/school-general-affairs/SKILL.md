---
name: school-general-affairs
description: 台灣國民中小學總務處全業務實務規則、採購紅線、雙曆制年度節奏與戰情室網站架構遵循指南（100% 去識別化通用版）
---

# 台灣國中小總務處全業務領域大腦 (`school-general-affairs`)

本技能為 **Office-assistant（總務行政戰情助理）** 公開程式碼庫內建之領域知識規範，**100% 去識別化**（不含任何真實校名、人名、廠商名、統編、案號、電話、銀行帳號、保單號或試算表 ID）。凡在本專案開發、重構、修復或審核 UI／商業邏輯的 AI 代理，皆須將本技能與 [UI_DESIGN_RULES.md](../../UI_DESIGN_RULES.md) 併列為最高遵循準則。

---

## 一、台灣國中小總務處 9 大實務領域 ↔ 網站模組／檔案對照矩陣

| # | 總務實務領域 | 對應網站模組與檔案路徑 | 核心業務防呆與架構契約 |
| :-: | :--- | :--- | :--- |
| 1 | **採購招標（工程／勞務／財物）** | `src/modules/projects-v2.js`、`src/engines/eng-module.js`、`src/engines/gantt-timeline.js` | 門檻級距（15萬／150萬）、等標期（5日／14日）、`JP09` vs `JP06` 決標方式互斥防呆、114–115 工程會 8 大紅線、母子案連動（交付核定預算書圖→喚醒上網公告）、法定驗收結算 SLA（7/30/20/30/15/30日）。 |
| 2 | **小額防拆單、綠採與身障優採** | `src/modules/statutory-v2.js` (`F1`: `statutory-proc`) | 單筆登錄＋自動匯總 `Projects` 小額案、三軌獨立分母精算：§14 同性質 12萬預警／15萬攔截、綠色採購 $\ge 95\%$、身障優採義務項 $\ge 5\%$ 並換算尚差金額；支援 `GA_STAT_V2.prefillEmergencyPurchase(...)`。 |
| 3 | **公文簽辦規律、SOP 手冊與雙曆節奏** | `src/modules/handbook-v2.js` (`handbook`)、`src/modules/assets-v2.js` (`Doc_Copilot` `F6`)、`data/ga-domain-rules.json`、`data/sop-handbook.json` | 10篇／50階段 SOP 檢核＋無覆蓋補入 `Project_Tasks`；1～12 月雙曆制節奏雷達；三段式純文字簽稿（主旨／說明／擬辦）；評審委員與底價強制標示「密（本件於公布時解密）」及保存年限（15年）；Topbar 節氣膠囊讀 `GA_V2.domainRules`。 |
| 4 | **年度例行維護與年末批次續約** | `src/engines/maint-schedule-helper.js`、`src/shell/app-shell.js`、`src/core/domain-kit.js` | 電梯、飲水機、水質、電氣、影印、保全、火險等分期維護；嚴守 PR #19 `isCycleDone` 不倒退保護；同月到期續約 $\ge 3$ 件自動浮現「⚡ 年末續約批次開案精靈」；分期期數最高 36 期去重。 |
| 5 | **太陽能光電租賃與水電費監控** | `src/engines/solar-v2.js`、`src/engines/solar-rent-terms.js`、`src/engines/utilities-report-pdf.js`、`src/shell/app-shell.js` | 光電「本年應收」須整合 `rent_terms_json` 排程與 `Solar_Records` 實收對帳、雙保險到期催辦、屆期前 6 個月換約預警；水電左 58% 同期圖＋右 42% 異常帳單表（YoY $>20\%$、契約需量 $>90\%$ 警示）。 |
| 6 | **法定公安、消防與校園安檢牆** | `src/modules/assets-v2.js` (`F3`: `safety-wall`) | 8～12 張一屏證照燈號矩陣（消防、高低壓電氣、飲水質檢、昇降設備、建築公安、兒童遊戲場、水塔清洗、自衛消防演練及防颱三階段巡檢）；缺失可一鍵轉開小額搶修採購。 |
| 7 | **場地短期借用與施工衝突鎖場** | `src/modules/venues-v2.js` (`F5`: `venue-board`)、`campus-3d.html` (`F2`) | 通用空間代碼（`FAC-TRACK`、`FAC-COURT`、`BLD-HALL`、`BLD-KITCHEN`、`SP-*`）連動工程標案；施工中標案自動標為 `🚧 工程施工鎖場禁借` 並阻擋存檔；3D 雙生模型支援 `?focus=`、`?project=` 與返回戰情室鈕。 |
| 8 | **校園修繕、校樹與汛期災害防救** | 併入 `assets-v2.js` (`safety-wall` `SAF-TYPHOON`) 與 `statutory-v2.js` | 不另增首頁健康卡；含颱風／豪雨前中後三階段巡檢（排水清淤、光電板固定、高大喬木修剪、工地圍籬與抽水機加固），災損搶修一鍵帶入小額緊急採購。 |
| 9 | **財產工友、環境能源碳盤查與交接包** | `src/modules/assets-v2.js` (`F4`: `asset-inv`)、`src/engines/utilities-report-pdf.js`、`src/modules/handover-v2.js` (`F7`) | 飲水機／冷氣台數增減時提示同步調整維護契約分期金額；水電「年度溫室氣體碳盤查與四省節能」頁籤（電 `0.494`、水 `0.156 kgCO2e`）；`F7` 純前端產出職務交接清冊與校長一頁簡報（不傳外部伺服器）。 |

---

## 二、6 大核心實務與網站架構紅線（Core Guardrails）

1. **採購門檻與程序紅線**：嚴守 15 萬（小額／§14 同性質防拆單）、150 萬（公告金額）、等標期（5 日／14 日）、`JP09`（評分及格最低標，必訂底價）與 `JP06`（適用最有利標不訂底價／固定價格）互斥攔截，以及 114–115 工程會 8 大強制紅線。
2. **三軌法定比率獨立分母**：§14 防拆單、🌿 綠色採購（目標 $\ge 95\%$）、🤝 身障優採（法定 $\ge 5\%$）三者**嚴禁混算分母**；未專簽核准不統計之無標章指定品項會直接拉低綠採率。
3. **雙曆制節奏與 PR #19 防迴圈**：學校同時受「會計年度（1–12 月，11–12 月預簽續約與關帳）」與「學年度（2 月／8 月開學整備、7–8 月暑期施工）」雙重制約；例行事項打卡必須保留 PR #19 `isCycleDone` 不倒退邏輯。
4. **乾淨插槽架構（禁止覆寫債）**：新模組一律透過 `window.GA_V2.registry.registerModule(manifest)`（對應 `window.GA_CORE`）與 `projectToolbarActions` 掛載；嚴禁新增 `renderCurrentView` 猴補丁、`html.replace(...)` 字串劫持、`#ud-legacy-dash` 隱形 DOM 或跨檔 CSS `!important`。
5. **一屏零捲動與高易讀版面**：桌機 `1280×620`～`1920×1080` 維持 `100dvh` 零外層捲動；首頁嚴守 **6 格業務健康卡上限＋5:4:3 黃金三欄**；側欄固定 **4 大分組**；所有可見文字字級 **$\ge 12\text{px}$**，禁止 `<160px` 窄欄單行 `ellipsis` 截斷，日期採民國年、數字採 `tabular-nums`。
6. **公開儲存庫零個資與密等資安**：程式碼、JSON、文件與列印範本中**絕對禁止**寫入真實校名、真實採購案號、廠商統編、電話、銀行帳號、保單號碼、Google Sheet ID、`gasUrl` 或 `token`；評選委員名單與底價簽呈範本須提醒「密（本件於公布時解密）」。

---

## 三、按需載入知識文件與單一規則檔（Progressive Disclosure）

依任務主題閱讀對應的參考文件（避免一次全載浪費上下文）：

- **採購門檻、114–115 紅線、決標互斥與三軌比率**：[references/01_procurement_and_redlines.md](./references/01_procurement_and_redlines.md)
- **公文三段式骨架、密等歸檔與 1–12 月雙曆節奏**：[references/02_official_docs_and_rhythm.md](./references/02_official_docs_and_rhythm.md)
- **例行批次續約、太陽能雙保租金、水電與安檢牆**：[references/03_routine_utilities_solar_safety.md](./references/03_routine_utilities_solar_safety.md)
- **場地施工鎖場、防颱搶修、財產連動與碳盤查**：[references/04_venues_repairs_disaster_env.md](./references/04_venues_repairs_disaster_env.md)
- **Antigravity + GitHub `/swarm` 改版分工與 DoD 驗收**：[references/05_antigravity_swarm_revamp_guide.md](./references/05_antigravity_swarm_revamp_guide.md)

程式執行期單一來源資料檔：
- `data/ga-domain-rules.json`（`12` 個月節奏、`12` 法定門檻死線、`6` 公文催辦範本、`6` 跨模組防呆規則）
- `data/sop-handbook.json`（`21` JP 內控模組、`10` 篇 SOP、`50` 階段、`234` 檢核項、`69` 易錯點）
