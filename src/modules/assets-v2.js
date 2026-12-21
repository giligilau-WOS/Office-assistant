/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 【模組 F6 + F3 + F4】公文催辦助手、法定安檢牆、設備與耗材工作台
 * File: src/modules/assets-v2.js
 *
 * 遵循規範：UI_DESIGN_RULES.md §0–§7
 * 核心職責：
 * 1. 【F6 公文催辦助手】完整保留全域 `openDocCopilotModal` 與 `copyAlertSnippet`（純本機零外洩）
 * 2. 【F3 法定安檢證照牆】(`safety-wall`) 雙欄證照合規矩陣、自訂列管／隱藏不適用卡、例行連動
 * 3. 【F4 設備與耗材工作台】(`asset-inv`) 升級為標準 100dvh Master-Detail 雙欄工作台：
 *    - 左欄：即時搜尋（IME 安全不失焦）＋ 5 大分類籤（全部／設備履歷／庶務耗材／待補貨／待保養）
 *           每張卡片即時顯示庫存／台數與最近一筆關聯保養民國年倒數標籤
 *    - 右欄：上方為設備／耗材屬性快速編輯（含 ＋1／－1 調庫存、連動維護契約變更提醒）；
 *           下方為「🛠️ 關聯定期保養排程（共用 Annual_Routines・零重複提醒）」專區，
 *           支援內嵌新增保養項目（每月／每季／半年／每年）、雙向同步與 PR #19 安全打卡
 * ============================================================================
 */

(function initAssetsSafetyDocV2() {
  const store = window.GA_V2 && window.GA_V2.store;
  const domain = window.GA_V2 && window.GA_V2.domain;
  const registry = window.GA_V2 && window.GA_V2.registry;
  if (!store || !domain || !registry) return;

  const h = s => domain.escHtml(s);
  const roc = (ymd, opts) => domain.formatRoc(ymd, opts) || '-';
  const getFx = () => (window.GA_V2 && window.GA_V2.fx) || {
    emptyStateSvg: (_k, title, sub = '', act = '') =>
      `<div class="empty-state">${h(title)}${sub ? `<div class="ast-sub-hint">${h(sub)}</div>` : ''}${act || ''}</div>`,
    celebrateCheck: () => {}
  };

  function addDaysIso(baseIso, days) {
    const dt = new Date(`${baseIso}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return baseIso;
    dt.setDate(dt.getDate() + Number(days || 0));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function safeToast(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  function parseArrayField(val) {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string' && val.trim()) {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* noop */ }
    }
    return [];
  }

  // ==========================================================================
  // 模組專屬樣式（嚴格封裝於 @layer modules、零強制優先權覆寫、全字級 >= 12.5px）
  // ==========================================================================
  function injectAssetsV2Styles() {
    if (typeof document === 'undefined' || document.getElementById('ga-assets-v2-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'ga-assets-v2-styles';
    styleEl.textContent = `
@layer modules {
  #saf-module-root,
  #ast-module-root {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 100%;
    max-height: calc(100dvh - var(--header-height, 52px) - 24px);
    min-height: 0;
    overflow: hidden;
  }

  #saf-module-root small,
  #ast-module-root small {
    font-size: var(--fs-xs, 12.5px);
  }

  @media (max-height: 599px), (max-width: 1023px) {
    #saf-module-root,
    #ast-module-root {
      height: auto;
      max-height: none;
      overflow: visible;
    }
  }

  .ast-split-grid {
    display: grid;
    grid-template-columns: minmax(340px, 1.08fr) minmax(380px, 1.22fr);
    gap: 12px;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  @media (max-width: 1023px) {
    .ast-split-grid {
      grid-template-columns: 1fr;
      overflow: visible;
    }
  }

  .ast-search-toolbar {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    background: var(--bg-subtle, #FAF6F0);
    border-bottom: 1px solid var(--border-subtle, #E7DFD3);
    flex: 0 0 auto;
  }

  .ast-search-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ast-search-input {
    flex: 1 1 auto;
    min-width: 0;
    padding: 7px 12px;
    font-size: var(--fs-sm, 14px);
    border: 1px solid var(--border-strong, #D6CBB9);
    border-radius: 8px;
    background: var(--bg-surface, #FFFFFF);
    color: var(--text-primary, #1C1917);
  }

  .ast-search-input:focus {
    outline: 2px solid var(--brand-primary, #7C4A21);
    outline-offset: 0;
  }

  .ast-card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
  }

  .ast-master-card {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-left: 4px solid var(--brand-accent, #0D9488);
    border-radius: 10px;
    padding: 10px 12px;
    background: var(--bg-surface, #FFFFFF);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    transition: border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
  }

  .ast-master-card.kind-supply {
    border-left-color: var(--brand-primary, #7C4A21);
  }

  .ast-master-card.tone-warn {
    border-left-color: var(--status-warn, #B45309);
    background: var(--status-warn-bg, #FFFBEB);
  }

  .ast-master-card.tone-danger {
    border-left-color: var(--status-danger, #DC2626);
    background: var(--status-danger-bg, #FEF2F2);
  }

  .ast-master-card:hover {
    border-color: var(--border-strong, #D6CBB9);
    box-shadow: 0 3px 10px rgba(28, 25, 23, 0.06);
  }

  .ast-master-card.is-selected {
    outline: 2px solid var(--brand-primary, #7C4A21);
    background: var(--brand-soft, #F5EDE3);
  }

  .ast-card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }

  .ast-card-title {
    font-size: var(--fs-base, 16px);
    font-weight: 800;
    color: var(--text-primary, #1C1917);
    line-height: 1.32;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    min-width: 0;
    flex: 1 1 auto;
  }

  .ast-qty-pill {
    font-size: var(--fs-sm, 14px);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-strong, #D6CBB9);
    color: var(--text-primary, #1C1917);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .ast-qty-pill.is-low {
    background: var(--status-danger-bg, #FEF2F2);
    border-color: var(--status-danger, #DC2626);
    color: var(--status-danger, #DC2626);
  }

  .ast-card-meta-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 13px;
    color: var(--text-secondary, #44403C);
  }

  .ast-stepper-inline {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .ast-detail-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ast-section-box {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 10px;
    padding: 11px 13px;
    background: var(--bg-surface, #FFFFFF);
  }

  .ast-section-box.maint-zone {
    background: var(--bg-subtle, #FAF6F0);
    border-color: var(--border-strong, #D6CBB9);
  }

  .ast-sec-hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .ast-sec-title {
    font-size: 15px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
    margin: 0;
  }

  .ast-qty-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 8px 12px;
    border-radius: 9px;
    background: var(--brand-soft, #F5EDE3);
    border: 1px solid var(--border-strong, #D6CBB9);
    margin-bottom: 10px;
  }

  .ast-qty-bar.is-low {
    background: var(--status-danger-bg, #FEF2F2);
    border-color: var(--status-danger, #DC2626);
  }

  .ast-qty-big {
    font-size: 18px;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    color: var(--text-primary, #1C1917);
  }

  .ast-maint-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ast-maint-card {
    border: 1px solid var(--border-subtle, #E7DFD3);
    border-radius: 9px;
    padding: 9px 11px;
    background: var(--bg-surface, #FFFFFF);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .ast-maint-card.is-overdue {
    border-color: var(--status-danger, #DC2626);
    background: var(--status-danger-bg, #FEF2F2);
  }

  .ast-maint-card.is-soon {
    border-color: var(--status-warn, #B45309);
    background: var(--status-warn-bg, #FFFBEB);
  }

  .ast-maint-inline-form {
    border: 1.5px dashed var(--brand-primary, #7C4A21);
    border-radius: 10px;
    padding: 10px 12px;
    background: var(--bg-surface, #FFFFFF);
    margin-bottom: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ast-rule-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 13.5px;
    color: var(--text-secondary, #44403C);
  }

  .ast-rule-row select,
  .ast-rule-row input {
    width: auto;
    min-width: 76px;
    padding: 5px 8px;
    font-size: 13.5px;
  }

  .ast-preview-strip {
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--brand-primary, #7C4A21);
    background: var(--brand-soft, #F5EDE3);
    padding: 6px 10px;
    border-radius: 7px;
  }

  .ast-sub-hint {
    font-size: 13px;
    color: var(--text-muted, #57534E);
    margin-top: 4px;
  }

  .dc-sec-banner {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 9px 12px;
    border-radius: 9px;
    margin-bottom: 10px;
    font-size: 13.5px;
    line-height: 1.45;
    border: 1px solid var(--border-strong, #D6CBB9);
    background: var(--bg-subtle, #FAF6F0);
    color: var(--text-primary, #1C1917);
  }

  .dc-sec-banner.is-secret {
    border-color: var(--status-danger, #DC2626);
    background: var(--status-danger-bg, #FEF2F2);
    color: var(--status-danger, #DC2626);
  }

  .dc-sec-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-weight: 800;
  }

  .dc-sec-cat {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12.5px;
    font-weight: 800;
    background: var(--brand-soft, #F5EDE3);
    color: var(--brand-primary, #7C4A21);
    border: 1px solid var(--border-strong, #D6CBB9);
  }

  .dc-sec-banner.is-secret .dc-sec-cat {
    background: #FEE2E2;
    color: #991B1B;
    border-color: #FCA5A5;
  }

  .saf-typhoon-box {
    padding: 10px 12px;
    border-radius: 10px;
    background: var(--bg-subtle, #FAF6F0);
    border: 1px solid var(--border-strong, #D6CBB9);
    margin-bottom: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .saf-phase-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .saf-phase-title {
    font-size: 13.5px;
    font-weight: 800;
    color: var(--brand-primary, #7C4A21);
  }

  .saf-phase-chk {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    font-size: 13.5px;
    line-height: 1.4;
    color: var(--text-primary, #1C1917);
    cursor: pointer;
  }

  .saf-phase-chk input {
    width: 16px;
    height: 16px;
    margin-top: 2px;
    flex-shrink: 0;
  }

  .saf-emergency-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding: 9px 12px;
    border-radius: 10px;
    margin-top: 10px;
    border: 1px solid var(--status-warn, #B45309);
    background: var(--status-warn-bg, #FFFBEB);
    font-size: 13.5px;
  }

  .saf-emergency-bar.is-urgent {
    border-color: var(--status-danger, #DC2626);
    background: var(--status-danger-bg, #FEF2F2);
  }

  .ast-sync-preview-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 220px;
    overflow-y: auto;
    margin-top: 8px;
  }

  .ast-sync-preview-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, #E7DFD3);
    background: var(--bg-subtle, #FAF6F0);
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
  }

  @media (max-height: 720px) {
    .ast-search-toolbar { padding: 7px 10px; gap: 6px; }
    .ast-card-list { padding: 8px 10px; gap: 6px; }
    .ast-master-card { padding: 8px 10px; gap: 4px; }
    .ast-detail-scroll { padding: 9px 12px; gap: 9px; }
    .ast-section-box { padding: 9px 11px; }
  }
}
    `;
    document.head.appendChild(styleEl);
  }

  // ==========================================================================
  // 【模組 F6】純前端零外洩「公文簽呈／驗收紀錄／廠商催辦詞」草稿助手
  // ==========================================================================
  const DOC_TEMPLATES = [
    {
      id: 'VENDOR_NUDGE',
      category: '採購聯繫',
      label: '📲 廠商禮貌催辦詞（保單／租金明細／履約送件）',
      security: '普通（LINE／Email 聯繫廠商）'
    },
    {
      id: 'REQ_SIGN',
      category: '採購公文',
      label: '📝 請購動支與招標方式簽呈（依金額自動判別法條）',
      security: '普通｜檔號：採購類｜保存年限：15年｜會辦：會計室'
    },
    {
      id: 'LIMIT_TENDER',
      category: '採購公文',
      label: '⚖️ 公開取得未達 3 家當場改採限制性招標簽呈段落',
      security: '普通｜保存年限：15年｜適用未達公告金額採購招標辦法 §3'
    },
    {
      id: 'ACCEPT_NOTE',
      category: '驗收核銷',
      label: '✅ 小額／分期維護驗收紀錄「驗收經過與結果」標準詞',
      security: '普通｜檔號：採購類｜保存年限：15年｜主驗人員核章歸檔'
    },
    {
      id: 'BUDGET_RESERVE',
      category: '預算保留',
      label: '🏦 跨年度工程／補助案歲出保留申請說明草稿',
      security: '普通｜會辦：會計室｜保存年限：15年'
    }
  ];

  const FALLBACK_DOMAIN_QUICK_TEMPLATES = [
    {
      id: 'tpl-solar-ins',
      category: '光電與保險',
      title: '太陽能光電公共意外責任險／產險續保單催辦訊息',
      security: '普通（LINE／Email 聯繫廠商）',
      body: '您好，貴公司承攬本校「【標的名稱】」太陽光電標租案，依契約規定須維持有效之公共意外責任險（及相關保險）。經查現行保單將於民國【YYY】年【MM】月【DD】日屆期，敬請貴公司於【MM】月【DD】日前完成續保，並將新年度保單影本（含繳費證明）送交本校總務處備查，感謝配合！'
    },
    {
      id: 'tpl-award-memo',
      category: '採購公文',
      title: '未達公告金額勞務／財物決標簽（三段式骨架）',
      security: '普通｜檔號：採購類｜保存年限：15年｜會辦：會計室',
      body: '主旨：為辦理「【標案全銜】」（案號：【案號】）決標一案，陳請鑒核。\n\n說明：\n一、旨揭採購案前奉核依政府採購法第49條及中央機關未達公告金額採購招標辦法第2條第1項第3款規定辦理公開取得書面報價或企劃書，參考最有利標精神採序位法評審。\n二、本案於民國【YYY】年【MM】月【DD】日辦理資格審查及評審小組會議，評定「【得標廠商名稱】」為第1符合需要（優勝）廠商，並經議價結果以新臺幣【決標金額】元整（在底價新臺幣【底價金額】元整以內）決標。\n三、檢陳開標／評審／議價／決標紀錄及相關附件各1份。\n\n擬辦：奉核後依政府採購法施行細則第84條規定於決標日起30日內刊登決標公告、通知投標廠商結果，並通知得標廠商依限辦理訂約事宜。'
    },
    {
      id: 'tpl-committee-memo',
      category: '採購公文',
      title: '採購評審小組成立及底價核定授權簽（密件骨架）',
      security: '密（本件於公布時解密）｜保存年限：15年｜後會：底價授權代理人',
      body: '主旨：為辦理「【標案全銜】」（案號：【案號】）成立採購評審小組及底價核定授權一案，陳請鑒核。\n\n說明：\n一、旨揭採購案預算金額為新臺幣【預算金額】元整，依政府採購法第49條規定公開取得書面報價或企劃書，擬由本校內派人員【人數】人組成採購評審小組（正取【人數】名、備取【備取人數】名），檢陳建議名單（密件）請鈞長勾選並指定召集人及副召集人。\n二、本案訂於民國【YYY】年【MM】月【DD】日【時間】於【地點】辦理資格審查及評審小組會議。\n三、依政府採購法施行細則第54條第3項規定，本案底價於評定符合需要廠商後、議價前參考廠商報價訂定；倘當日鈞長因公不克即時核定，擬請核准授權職務代理人（或開標主持人）依法參考廠商報價核定底價。\n\n擬辦：擬請鈞長勾選委員名單並核准底價核定授權；奉核後通知各委員並檢送切結書及廉政相關規定告知書簽署。'
    },
    {
      id: 'tpl-routine-renew',
      category: '常態續約',
      title: '次年度例行設備維護保養預簽（三段式骨架）',
      security: '普通｜會辦：會計室',
      body: '主旨：為辦理民國【YYY】年度「【維護標的名稱，如電梯／飲水機維護保養】」採購案，陳請鑒核。\n\n說明：\n一、本校現行【維護標的名稱】維護契約將於民國【前年度】年12月31日屆期，為確保次年度設備安全運作無空窗期，擬提前辦理民國【YYY】年度維護保養採購。\n二、本案預估年度經費新臺幣【預估金額】元整（由【預算科目】支應），經查同性質標的年度累計未達公告金額十分之一（15萬元），擬依中央機關未達公告金額採購招標辦法第5條規定逕洽廠商辦理（如逾15萬元則依第2條辦理公開取得）。\n三、檢陳廠商報價單、規格表及契約廠商廉政相關規定告知書各1份。\n\n擬辦：奉核後辦理議價訂約事宜，履約期間自民國【YYY】年1月1日起至同年12月31日止。'
    },
    {
      id: 'tpl-typhoon-check',
      category: '汛期防救',
      title: '颱風／豪雨前校園防救安全巡檢通知',
      security: '普通（校內行政群組／處室公告）',
      body: '【防颱安全提醒】氣象署已發布颱風／豪雨特報，請各處室及相關承攬廠商協助於民國【YYY】年【MM】月【DD】日【時間】前完成以下整備：\n1. 各教室與辦公室門窗緊閉上鎖、陽台盆栽移入室內、拔除不必要電器插頭。\n2. 總務處巡檢頂樓落水頭、排水溝清淤、太陽能光電設施固定與高大喬木支撐。\n3. 施工中工程承攬商立即加固工地圍籬、防塵網、材料堆置與抽水機具，並回報緊急聯絡人。'
    },
    {
      id: 'tpl-vendor-clarify',
      category: '採購聯繫',
      title: '投標廠商資格／服務建議書澄清通知話術',
      security: '普通（電話／書面聯繫，依採購法 §51）',
      body: '您好，這裡是【機關名稱】總務處，針對貴公司參與本校「【標案全銜】」投標文件，依政府採購法第51條及施行細則第60條規定，有關【澄清項目說明】尚須請貴公司協助提出書面說明（不涉及變更標價或實質內容），敬請於民國【YYY】年【MM】月【DD】日【時間】前以電子郵件或傳真回覆，謝謝配合！'
    }
  ];

  function getDomainQuickTemplates() {
    const live = window.GA_V2 && window.GA_V2.domainRules && Array.isArray(window.GA_V2.domainRules.quick_templates)
      ? window.GA_V2.domainRules.quick_templates
      : null;
    const source = (live && live.length > 0) ? live : FALLBACK_DOMAIN_QUICK_TEMPLATES;
    const seen = new Set();
    const out = [];
    source.forEach(item => {
      if (!item || !item.id || seen.has(item.id)) return;
      seen.add(item.id);
      out.push({
        id: String(item.id),
        category: String(item.category || '總務範本'),
        title: String(item.title || item.id),
        label: `[${item.category || '總務範本'}] ${item.title || item.id}`,
        security: String(item.security || '普通｜依檔案保存規範歸檔'),
        body: String(item.body || ''),
        isDomainRule: true
      });
    });
    return out;
  }

  function getMergedDocTemplates() {
    const domainTemplates = getDomainQuickTemplates();
    const smartTemplates = DOC_TEMPLATES.map(t => ({
      ...t,
      title: t.label,
      isDomainRule: false
    }));
    return { domainTemplates, smartTemplates, all: [...domainTemplates, ...smartTemplates] };
  }

  function normalizeDocTplId(tplId) {
    if (tplId === 'ACCEPT_REC') return 'ACCEPT_NOTE';
    return tplId || 'VENDOR_NUDGE';
  }

  function findDocTemplate(tplId) {
    const norm = normalizeDocTplId(tplId);
    const { all } = getMergedDocTemplates();
    return all.find(t => t.id === norm) || all[0] || DOC_TEMPLATES[0];
  }

  function substituteDomainTemplateBody(rawBody, ctx) {
    const d = store.getData();
    const cfg = store.getConfig();
    const school = (d && d.schoolName) || (cfg && cfg.schoolName) || '本校';
    const title = String(ctx.title || '').trim();
    const vendor = String(ctx.vendor || '').trim();
    const amount = Number(ctx.amount) || 0;
    const caseNo = String(ctx.caseNo || '').trim();
    const hint = String(ctx.hint || '').trim();

    let text = String(rawBody || '');
    text = text.replace(/【機關名稱】/g, school);
    if (title) {
      text = text
        .replace(/【標案全銜】/g, title)
        .replace(/【標的名稱】/g, title)
        .replace(/【維護標的名稱[^】]*】/g, title);
    }
    if (caseNo) text = text.replace(/【案號】/g, caseNo);
    if (vendor) text = text.replace(/【得標廠商名稱】/g, vendor);
    if (amount > 0) {
      const amtFmt = amount.toLocaleString('zh-TW');
      text = text
        .replace(/【決標金額】/g, amtFmt)
        .replace(/【預估金額】/g, amtFmt)
        .replace(/【預算金額】/g, amtFmt);
    }
    if (ctx.dueDate && /^\d{4}-\d{2}-\d{2}/.test(String(ctx.dueDate))) {
      const parts = String(ctx.dueDate).slice(0, 10).split('-');
      const rocY = Number(parts[0]) - 1911;
      text = text
        .replace(/【YYY】/g, String(rocY))
        .replace(/【前年度】/g, String(rocY - 1))
        .replace(/【MM】/g, parts[1])
        .replace(/【DD】/g, parts[2]);
    }
    if (hint) text = text.replace(/【澄清項目說明】/g, hint);
    return text;
  }

  function renderDocSecurityBannerHtml(tpl) {
    const sec = String((tpl && tpl.security) || '普通｜依檔案保存年限規定歸檔');
    const cat = String((tpl && tpl.category) || '一般公文');
    const isSecret = /密/.test(sec);
    return `
      <div class="dc-sec-row">
        <span class="dc-sec-cat">${h(cat)}</span>
        <span>${isSecret ? '🔒 密等與歸檔警戒：' : '🛡️ 密等與保存年限：'}${h(sec)}</span>
      </div>
      ${isSecret
        ? '<div style="font-size:13px;font-weight:700">⚠️ 本件於核定／公布前屬密件（含評選委員名單及底價授權），嚴禁傳送至未授權外部 AI 或公開群組，並請依規定保存 15 年。</div>'
        : '<div style="font-size:12.5px;color:var(--text-secondary,#44403C)">純本機端套印產製・絕不將未公開底價或承辦個資送往外部伺服器。</div>'}
    `;
  }

  function renderDocTemplateSelectOptionsHtml(selectedId) {
    const norm = normalizeDocTplId(selectedId);
    const { domainTemplates, smartTemplates } = getMergedDocTemplates();
    return `
      <optgroup label="📚 總務領域標準公文／催辦範本（含密等與保存年限）">
        ${domainTemplates.map(t => `<option value="${h(t.id)}" ${t.id === norm ? 'selected' : ''}>${h(t.label)}</option>`).join('')}
      </optgroup>
      <optgroup label="⚡ 情境智慧套印範本（依金額自動判別法條）">
        ${smartTemplates.map(t => `<option value="${h(t.id)}" ${t.id === norm ? 'selected' : ''}>${h(t.label)}</option>`).join('')}
      </optgroup>
    `;
  }

  function buildDocDraftText(tplId, ctx) {
    const normId = normalizeDocTplId(tplId);
    const matched = findDocTemplate(normId);
    if (matched && matched.isDomainRule) {
      return substituteDomainTemplateBody(matched.body, ctx || {});
    }

    const d = store.getData();
    const cfg = store.getConfig();
    const school = (d && d.schoolName) || (cfg && cfg.schoolName) || '本校';
    const title = ctx.title || '○○採購／租賃案';
    const vendor = ctx.vendor || '貴公司';
    const amount = Number(ctx.amount) || 0;
    const amtStr = amount > 0 ? `新臺幣 ${amount.toLocaleString('zh-TW')} 元整` : '新臺幣 ○○萬○○元整';
    const dueRoc = ctx.dueDate ? roc(ctx.dueDate) : '115/○○/○○';
    const todayRoc = roc(domain.todayIso());

    if (normId === 'VENDOR_NUDGE') {
      return `【${school}總務處公務聯繫】\n${vendor} 承辦夥伴您好：\n感謝貴公司持續協助本校「${title}」相關業務。\n溫馨提醒本案近期應辦事項：${ctx.hint || '請依契約規定提送本期相關文件／續保保單影本／參考年租金明細表'}（預定期限：${dueRoc}）。\n再請協助於期限前寄送或傳真／電子郵件提供本處憑辦，倘已寄出請忽略本訊息並惠予告知單號，感謝您的配合！\n\n${school} 總務處 敬上（${todayRoc}）`;
    }

    if (normId === 'REQ_SIGN') {
      let lawBasis = '本案預估金額未達公告金額十分之一（新臺幣 15 萬元以下），擬依《政府採購法》第 23 條及《中央機關未達公告金額採購招標辦法》第 5 條規定，逕洽妥適廠商辦理採購。';
      if (amount > 150000 && amount < 1500000) {
        lawBasis = '本案預算金額逾公告金額十分之一未達公告金額，擬依《政府採購法》第 49 條及《中央機關未達公告金額採購招標辦法》第 2 條第 1 項第 3 款規定，公開取得 3 家以上廠商之書面報價或企劃書，擇最符合需要者辦理議價。';
      } else if (amount >= 1500000) {
        lawBasis = '本案預算金額達公告金額以上，擬依《政府採購法》第 18 條、第 19 條規定辦理公開招標。';
      }
      return `主旨：為辦理本校「${title}」採購案（預估經費 ${amtStr}），簽請核示。\n說明：\n一、依據本校教學及校務設施維運實際需求辦理。\n二、本案所需經費計 ${amtStr}，擬由本校年度相關預算（或上級核定補助款）項下支應。\n三、招標方式法令依據：${lawBasis}\n四、檢附本案經費概算表、需求規範（或估價單）各 1 份。\n擬辦：奉核後依規定辦理後續採購及履約驗收核銷事宜。`;
    }

    if (normId === 'LIMIT_TENDER') {
      return `【併案簽請核准未達三家改採限制性招標段落】\n說明：\n為爭取時效、避免流標影響校務及補助執行期程，本案（「${title}」）倘第一次公告結果，未能取得 3 家以上廠商之書面報價或企劃書時，擬請准予依《中央機關未達公告金額採購招標辦法》第 3 條規定，於開標當場改採限制性招標，就已投標且合於招標文件規定之廠商辦理議價（或比價）。`;
    }

    if (normId === 'ACCEPT_NOTE') {
      return `【驗收經過】：\n一、本案「${title}」（承攬廠商：${vendor}，本次驗收金額：${amtStr}），廠商已依約履行完畢並檢附相關履約佐證資料（維護保養紀錄表／照片／出廠證明）報請驗收。\n二、本日（${todayRoc}）由主驗人員會同相關單位依契約規範及數量辦理現場抽查與書面查驗。\n\n【驗收結果】：\n經查驗結果，規格、數量及功能運作均與契約規定相符，擬准予驗收合格，並依約辦理價金核付事宜。`;
    }

    return `【跨年度歲出保留申請原因說明草稿】\n案名：「${title}」（契約／核定金額：${amtStr}）\n保留原因說明：\n本案係跨年度執行之工程（或勞務）標案，目前正依核定期程積極辦理履約作業中（預定完工／核結期限：${dueRoc}），因契約履約期程跨越會計年度，致無法於本年度結束前完成驗收付款，爰依預算法及決算辦理注意事項規定申請專案保留，俾利下年度賡續辦理驗收結報。`;
  }

  let docModalCtx = {};

  function triggerHandbookRulesPreload() {
    const loader = window.GA_HANDBOOK_V2 && typeof window.GA_HANDBOOK_V2.ensureLoaded === 'function'
      ? window.GA_HANDBOOK_V2.ensureLoaded()
      : (window.GA_V2 && window.GA_V2.handbook && typeof window.GA_V2.handbook.ensureLoaded === 'function'
        ? window.GA_V2.handbook.ensureLoaded()
        : null);
    if (loader && typeof loader.then === 'function') {
      loader.then(() => {
        const sel = document.getElementById('dc-tpl');
        if (!sel) return;
        const curVal = sel.value;
        sel.innerHTML = renderDocTemplateSelectOptionsHtml(curVal);
        sel.value = curVal;
        const secEl = document.getElementById('dc-security-banner');
        if (secEl) {
          const tpl = findDocTemplate(curVal);
          secEl.className = `dc-sec-banner ${/密/.test(tpl?.security || '') ? 'is-secret' : ''}`;
          secEl.innerHTML = renderDocSecurityBannerHtml(tpl);
        }
      }).catch(() => { /* fallback already active */ });
    }
  }

  window.openDocCopilotModal = function(opts = {}) {
    triggerHandbookRulesPreload();
    const initTplId = normalizeDocTplId(opts.tplId || 'VENDOR_NUDGE');
    docModalCtx = {
      tplId: initTplId,
      title: opts.title || '',
      vendor: opts.vendor || '',
      amount: opts.amount || '',
      dueDate: opts.dueDate || '',
      caseNo: opts.caseNo || '',
      hint: opts.hint || ''
    };
    const activeTpl = findDocTemplate(docModalCtx.tplId);
    const draft = buildDocDraftText(docModalCtx.tplId, docModalCtx);
    if (typeof openModal !== 'function') return;
    openModal('📝 公文簽呈・驗收紀錄・廠商催辦草稿助手（純本機產生・零外洩）', `
      <div class="form-grid" style="margin-bottom:10px">
        <div class="field full">
          <label>選擇公務文書／催辦範本</label>
          <select id="dc-tpl" onchange="dcRefreshDraft()">
            ${renderDocTemplateSelectOptionsHtml(docModalCtx.tplId)}
          </select>
        </div>
        <div class="field">
          <label>標案／業務名稱</label>
          <input id="dc-title" type="text" value="${h(docModalCtx.title)}" placeholder="例：116年度飲水機維護保養案" oninput="dcRefreshDraft()">
        </div>
        <div class="field">
          <label>廠商名稱（選填）</label>
          <input id="dc-vendor" type="text" value="${h(docModalCtx.vendor)}" placeholder="例：○○企業有限公司" oninput="dcRefreshDraft()">
        </div>
        <div class="field">
          <label>預算／決標或本期金額 (元)</label>
          <input id="dc-amount" type="number" value="${h(docModalCtx.amount)}" placeholder="例：145000" oninput="dcRefreshDraft()">
        </div>
        <div class="field">
          <label>應辦／履約期限</label>
          <input id="dc-due" type="date" value="${h(docModalCtx.dueDate)}" oninput="dcRefreshDraft()">
        </div>
      </div>
      <div id="dc-security-banner" class="dc-sec-banner ${/密/.test(activeTpl?.security || '') ? 'is-secret' : ''}" role="status">
        ${renderDocSecurityBannerHtml(activeTpl)}
      </div>
      <div class="field full">
        <label>即時產生草稿（可直接微調後一鍵複製貼入公文系統或公務通訊）</label>
        <textarea id="dc-output" rows="9" style="font-size:15px;line-height:1.6;font-family:inherit">${h(draft)}</textarea>
      </div>
    `, `
      <button type="button" onclick="closeModal()">關閉</button>
      <button type="button" class="btn-primary" onclick="dcCopyOutput()">📋 一鍵複製草稿文字</button>
    `);
  };

  window.dcRefreshDraft = function() {
    const ctx = {
      title: document.getElementById('dc-title')?.value || '',
      vendor: document.getElementById('dc-vendor')?.value || '',
      amount: document.getElementById('dc-amount')?.value || '',
      dueDate: document.getElementById('dc-due')?.value || '',
      caseNo: docModalCtx.caseNo || '',
      hint: docModalCtx.hint || ''
    };
    const tplId = normalizeDocTplId(document.getElementById('dc-tpl')?.value || 'VENDOR_NUDGE');
    const tpl = findDocTemplate(tplId);
    const secEl = document.getElementById('dc-security-banner');
    if (secEl) {
      secEl.className = `dc-sec-banner ${/密/.test(tpl?.security || '') ? 'is-secret' : ''}`;
      secEl.innerHTML = renderDocSecurityBannerHtml(tpl);
    }
    const out = document.getElementById('dc-output');
    if (out) out.value = buildDocDraftText(tplId, ctx);
  };

  window.dcCopyOutput = async function() {
    const txt = document.getElementById('dc-output')?.value || '';
    try {
      await navigator.clipboard.writeText(txt);
      safeToast('📋 已複製公文／催辦草稿至剪貼簿！');
    } catch (e) {
      const el = document.getElementById('dc-output');
      if (el) { el.select(); document.execCommand('copy'); }
      safeToast('📋 已選取並複製草稿！');
    }
  };

  window.copyAlertSnippet = async function(idx, ev) {
    if (ev) ev.stopPropagation();
    const list = window._gaUnifiedAlerts || [];
    const a = list[idx];
    if (!a) return window.openDocCopilotModal();
    let vendor = '';
    let amount = '';
    if (a.module === 'solar') {
      const sc = store.getTable('Solar_Contracts').find(c => String(a.title || '').includes(c.building_name || '__'));
      if (sc) { vendor = sc.vendor_name || ''; amount = sc.base_annual_rent || ''; }
    } else if (a.module === 'project') {
      const p = store.getTable('Projects').find(x => String(a.title || '').includes(x.project_name || '__'));
      if (p) { vendor = p.vendor_name || ''; amount = p.contract_amount || p.budget_amount || ''; }
    }
    const tplId = a.module === 'project' && !vendor ? 'REQ_SIGN' : 'VENDOR_NUDGE';
    const text = buildDocDraftText(tplId, {
      title: a.fullTitle || a.title,
      vendor,
      amount,
      dueDate: a.dueDate || '',
      hint: a.actionHint || a.detail || ''
    });
    try {
      await navigator.clipboard.writeText(text);
      safeToast('📋 已複製催辦／簽呈草稿（可點「公文助手」微調內容）');
    } catch (e) {
      window.openDocCopilotModal({
        tplId,
        title: a.fullTitle || a.title,
        vendor,
        amount,
        dueDate: a.dueDate || '',
        hint: a.actionHint || ''
      });
    }
  };

  // ==========================================================================
  // 【模組 F3】🛡️ 校園法定安檢合規證照牆 (safety-wall)
  // ==========================================================================
  const STATUTORY_ITEMS = [
    { id: 'SAF-FIRE', icon: '🧯', name: '消防安全設備檢修申報', cycleLabel: '每年 1 次（5月底前）', law: '消防法第 9 條', spatialCode: 'BLD-MAIN', matchRegex: /消防.*申報|消防.*檢修/ },
    { id: 'SAF-ELEC', icon: '⚡', name: '高低壓用電設備定期檢驗', cycleLabel: '每半年／每年定期檢驗', law: '電業法第 32 條', spatialCode: 'BLD-ELEC', matchRegex: /高低壓.*檢|用電設備.*檢/ },
    { id: 'SAF-WATER', icon: '🚰', name: '飲用水設備水質檢測', cycleLabel: '每季抽驗 1/4 台數', law: '飲用水條例第 12 條', spatialCode: 'BLD-WATER', matchRegex: /水質檢驗|飲用水.*檢驗/ },
    { id: 'SAF-ELEV', icon: '🛗', name: '昇降設備（電梯）許可證', cycleLabel: '每年換證＋每月保養', law: '建築法第 77-4 條', spatialCode: 'BLD-MAIN', matchRegex: /電梯.*許可|昇降.*許可|電梯.*安檢/ },
    { id: 'SAF-BLDG', icon: '🏢', name: '建築物公共安全檢查申報', cycleLabel: '每 2～4 年簽證申報', law: '建築法第 77 條', spatialCode: 'BLD-MAIN', matchRegex: /建築物公共安全|公安申報/ },
    { id: 'SAF-PLAY', icon: '🏃', name: '兒童遊戲場與運動設施檢核', cycleLabel: '每學期開學前檢核', law: '遊戲場安全管理規範', spatialCode: 'FAC-TRACK', matchRegex: /遊戲場.*檢|遊具.*檢|運動設施.*安檢/ },
    { id: 'SAF-TANK', icon: '💧', name: '蓄水池與水塔清洗消毒', cycleLabel: '每年寒暑假清洗消毒', law: '學校衛生法規範', spatialCode: 'BLD-WATER', matchRegex: /水塔.*清洗|蓄水池/ },
    { id: 'SAF-DRILL', icon: '🚨', name: '自衛消防編組演練計畫', cycleLabel: '每半年至少演練 1 次', law: '消防法第 13 條', spatialCode: 'BLD-MAIN', matchRegex: /自衛消防|防災演練/ },
    {
      id: 'SAF-TYPHOON',
      icon: '🌀',
      name: '汛期防颱／豪雨三階段巡檢',
      cycleLabel: '事前整備・事中災情巡查・事後復原檢核',
      law: '災害防救／校園防汛整備',
      spatialCode: 'CAMPUS-ALL',
      matchRegex: /防颱|防汛|豪雨|汛期|排水清淤|喬木.*修剪/,
      phases: [
        {
          key: 'pre',
          label: '① 事前整備（防颱／豪雨前）',
          items: [
            { key: 'pre_drain', label: '排水溝清淤與抽水機試運轉（含頂樓落水頭）' },
            { key: 'pre_solar', label: '光電板支架壓塊與教室門窗固定檢查' },
            { key: 'pre_tree', label: '高大喬木修剪與支撐加固' },
            { key: 'pre_fence', label: '施工中工地圍籬防風與防災沙包整備' }
          ]
        },
        {
          key: 'during',
          label: '② 事中應變（風雨期間）',
          items: [
            { key: 'during_patrol', label: '門窗緊閉與低窪處／地下室積水災情巡查及緊急聯絡待命' }
          ]
        },
        {
          key: 'post',
          label: '③ 事後復原（颱風／豪雨過後）',
          items: [
            { key: 'post_recover', label: '事後環境障礙清除與復原安全檢核（若有災損可一鍵轉開搶修採購）' }
          ]
        }
      ]
    }
  ];

  const safetyState = { selectedId: 'SAF-FIRE' };

  function getSafetyMetaObj() {
    const raw = store.getExtRecord('Safety_Meta', 'MAIN') || {};
    if (typeof raw.config_json === 'string' && raw.config_json.trim()) {
      try {
        return { ...JSON.parse(raw.config_json), ...raw };
      } catch (e) { /* noop */ }
    }
    return raw;
  }

  function getHiddenSafetyIds() {
    const meta = getSafetyMetaObj();
    return new Set(parseArrayField(meta.hiddenIds));
  }

  function getAllSafetyItems(opts = {}) {
    const customList = store.getTable('Safety_Custom');
    const customById = Object.fromEntries(customList.map(c => [c.id, c]));
    const hidden = getHiddenSafetyIds();
    const mergedDefaults = STATUTORY_ITEMS.map(d => (customById[d.id] ? { ...d, ...customById[d.id] } : d));
    const pureCustom = customList
      .filter(c => !STATUTORY_ITEMS.some(d => d.id === c.id))
      .map(c => ({ ...c, icon: c.icon || '🛡️', matchRegex: null }));
    const all = [...mergedDefaults, ...pureCustom];
    return opts.includeHidden ? all : all.filter(it => !hidden.has(it.id));
  }

  function normalizeSafetySaved(raw) {
    if (!raw || typeof raw !== 'object') return {};
    return {
      ...raw,
      expiry_date: raw.expiry_date || raw.next_due_date || '',
      inspector: raw.inspector || raw.vendor_name || '',
      note: raw.note !== undefined ? raw.note : (raw.status_note || ''),
      has_defect: raw.has_defect === true || String(raw.has_defect || '').toUpperCase() === 'TRUE'
    };
  }

  function parseSafetyPhases(saved) {
    if (!saved) return {};
    if (saved.phases_json && typeof saved.phases_json === 'object') return { ...saved.phases_json };
    if (typeof saved.phases_json === 'string' && saved.phases_json.trim()) {
      try {
        const parsed = JSON.parse(saved.phases_json);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch (_e) { /* noop */ }
    }
    return {};
  }

  function hasSafetyDefect(saved) {
    if (!saved) return false;
    if (saved.has_defect) return true;
    return /缺失|複檢|災損|損壞|待修|漏水|積水|異常|不合格|改善中/.test(String(saved.note || ''));
  }

  function buildSafetyCards(opts = {}) {
    const tdy = opts.today || domain.todayIso();
    const savedMap = Object.fromEntries(
      store.getTable('Safety_Compliance').map(x => [x.id, normalizeSafetySaved(x)])
    );
    const routines = store.getTable('Annual_Routines').filter(r => r.is_active !== false);

    return getAllSafetyItems(opts).map(item => {
      const saved = savedMap[item.id] || {};
      let linkedRtn = null;
      if (saved.linked_routine_id === '__NONE__') {
        linkedRtn = null;
      } else if (saved.linked_routine_id) {
        linkedRtn = routines.find(r => r.routine_id === saved.linked_routine_id) || null;
      } else if (item.matchRegex) {
        linkedRtn = routines.find(r => {
          const hay = `${r.title || ''} ${r.category || ''}`;
          if (/續約|續租|小額採購|進度填報|補助案/.test(hay)) return false;
          return item.matchRegex.test(hay);
        }) || null;
      }

      const sch = linkedRtn ? domain.computeRoutineSchedule(linkedRtn) : null;
      const expiryYmd = saved.expiry_date || sch?.dueDate || '';
      const lastCheckYmd = saved.last_check_date || linkedRtn?.last_done_date || '';
      const dLeft = expiryYmd ? domain.daysBetween(tdy, expiryYmd) : null;
      const hasDefect = hasSafetyDefect(saved);
      const phasesMap = parseSafetyPhases(saved);
      let phaseDone = 0;
      let phaseTotal = 0;
      if (Array.isArray(item.phases)) {
        item.phases.forEach(ph => {
          (ph.items || []).forEach(pi => {
            phaseTotal += 1;
            if (phasesMap[pi.key]) phaseDone += 1;
          });
        });
      }

      let statusTone = 'teal';
      let statusLabel = '🟢 合規有效';
      let shortStatus = '🟢 有效';
      if (hasDefect) {
        statusTone = 'red';
        statusLabel = (dLeft !== null && dLeft < 0)
          ? `🔴 逾期 ${Math.abs(dLeft)} 天・有缺失待修`
          : '🔴 複檢缺失／災損待修';
        shortStatus = (dLeft !== null && dLeft < 0) ? '🔴 逾期缺失' : '🔴 缺失待修';
      } else if (dLeft !== null) {
        if (dLeft < 0) {
          statusTone = 'red';
          statusLabel = `🔴 逾期 ${Math.abs(dLeft)} 天`;
          shortStatus = `🔴 逾${Math.abs(dLeft)}天`;
        } else if (dLeft <= 30) {
          statusTone = 'amber';
          statusLabel = `🟡 剩 ${dLeft} 天到期`;
          shortStatus = `🟡 剩${dLeft}天`;
        } else {
          statusTone = 'teal';
          statusLabel = `🟢 有效（剩 ${dLeft} 天）`;
          shortStatus = `🟢 ${dLeft}天`;
        }
      } else if (phaseTotal > 0 && phaseDone > 0) {
        statusTone = phaseDone === phaseTotal ? 'teal' : 'amber';
        statusLabel = phaseDone === phaseTotal ? '🟢 三階段巡檢已完成' : `🟡 三階段巡檢 ${phaseDone}/${phaseTotal}`;
        shortStatus = phaseDone === phaseTotal ? `🟢 ${phaseDone}/${phaseTotal}` : `🟡 ${phaseDone}/${phaseTotal}`;
      } else if (!saved.cert_no && !linkedRtn) {
        statusTone = 'gray';
        statusLabel = '⚪ 待設效期';
        shortStatus = '⚪ 待設定';
      }

      return {
        ...item,
        saved,
        linkedRtn,
        sch,
        expiryYmd,
        lastCheckYmd,
        dLeft,
        hasDefect,
        phasesMap,
        phaseDone,
        phaseTotal,
        statusTone,
        statusLabel,
        shortStatus
      };
    });
  }

  window.safSelectCard = function(id) {
    safetyState.selectedId = id;
    store.notifyChange();
  };

  window.safHideCard = async function(id, ev) {
    if (ev) ev.stopPropagation();
    const item = getAllSafetyItems({ includeHidden: true }).find(x => x.id === id);
    const prevHidden = [...getHiddenSafetyIds()];
    const nextHidden = [...new Set([...prevHidden, id])];
    await store.upsert('Safety_Meta', { id: 'MAIN', hiddenIds: nextHidden }, 'id', {
      summary: '安檢牆列管項目設定',
      subType: 'META'
    });
    store.pushUndo(`已標記「${item?.name || id}」不適用並移出合規分母`, async () => {
      await store.upsert('Safety_Meta', { id: 'MAIN', hiddenIds: prevHidden }, 'id', {
        summary: '安檢牆列管項目設定',
        subType: 'META'
      });
    });
  };

  window.safOpenManageModal = function() {
    if (typeof openModal !== 'function') return;
    const all = getAllSafetyItems({ includeHidden: true });
    const hidden = getHiddenSafetyIds();
    openModal('⚙️ 管理本處室列管之法定安檢卡片', `
      <div class="gate-banner amber" style="margin-bottom:10px;font-size:14px">
        💡 非本校設施（如無電梯、無遊戲場）或屬他處室主政之項目，取消勾選即不會顯示在安檢牆，也不會計入首頁「有效合規」分母！
      </div>
      <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:8px;max-height:340px;overflow-y:auto">
        ${all.map(it => `
          <label style="display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;background:var(--bg-surface,#FFFFFF);cursor:pointer;font-size:14px;font-weight:700">
            <input type="checkbox" class="safm-chk" value="${h(it.id)}" ${hidden.has(it.id) ? '' : 'checked'} style="width:17px;height:17px;flex-shrink:0">
            <span style="min-width:0">${it.icon} ${h(it.name)}<div style="font-size:12.5px;color:var(--text-muted,#57534E);font-weight:500">${h(it.law || '自訂')}</div></span>
          </label>
        `).join('')}
      </div>
    `, `<button type="button" onclick="closeModal()">取消</button><button type="button" class="btn-primary" onclick="safSaveManagedCards()">💾 儲存列管清單</button>`);
  };

  window.safSaveManagedCards = async function() {
    const all = getAllSafetyItems({ includeHidden: true });
    const checked = new Set([...document.querySelectorAll('.safm-chk:checked')].map(c => c.value));
    const hiddenIds = all.map(x => x.id).filter(id => !checked.has(id));
    if (typeof closeModal === 'function') closeModal();
    await store.upsert('Safety_Meta', { id: 'MAIN', hiddenIds }, 'id', {
      summary: '安檢牆列管項目設定',
      subType: 'META'
    });
    safeToast(`✅ 已更新法定安檢牆（目前列管 ${checked.size} 項）`);
  };

  window.safOpenAddModal = function(editId = '') {
    if (typeof openModal !== 'function') return;
    const existing = editId ? getAllSafetyItems({ includeHidden: true }).find(x => x.id === editId) : null;
    openModal(existing ? `✎ 編輯安檢卡片設定：${existing.name}` : '＋ 新增自訂安檢或許可證卡片', `
      <div class="form-grid">
        <div class="field full">
          <label>安檢／證照名稱 *</label>
          <input id="safc-name" type="text" value="${h(existing?.name || '')}" placeholder="例：鍋爐安全檢查、樹木褐根病巡檢、室內空氣品質檢測">
        </div>
        <div class="field">
          <label>法規依據（精簡標籤）</label>
          <input id="safc-law" type="text" value="${h(existing?.law || '')}" placeholder="例：室內空品管理法">
        </div>
        <div class="field">
          <label>法定檢驗頻率說明</label>
          <input id="safc-cycle" type="text" value="${h(existing?.cycleLabel || '')}" placeholder="例：每年 1 次">
        </div>
      </div>
    `, `<button type="button" onclick="closeModal()">取消</button><button type="button" class="btn-primary" onclick="safSaveCustomCard('${h(editId)}')">💾 ${existing ? '儲存修改' : '新增卡片'}</button>`);
  };

  window.safSaveCustomCard = async function(editId = '') {
    const name = (document.getElementById('safc-name')?.value || '').trim();
    if (!name) return safeToast('請輸入安檢項目名稱');
    const existing = editId ? getAllSafetyItems({ includeHidden: true }).find(x => x.id === editId) : null;
    const id = editId || store.nextId('Safety_Custom', 'id', 'SAFC', 3);
    const rec = {
      id,
      icon: existing?.icon || '🛡️',
      name,
      law: (document.getElementById('safc-law')?.value || '自訂列管').trim(),
      cycleLabel: (document.getElementById('safc-cycle')?.value || '定期檢驗').trim()
    };
    safetyState.selectedId = id;
    if (typeof closeModal === 'function') closeModal();
    await store.upsert('Safety_Custom', rec, 'id', {
      summary: `安檢卡設定｜${name}`,
      subType: id
    });
    safeToast(editId ? `✅ 已更新「${name}」卡片設定` : `✅ 已新增「${name}」安檢卡`);
  };

  window.safToggleTyphoonCheck = async function(itemId, key, checked) {
    const item = getAllSafetyItems({ includeHidden: true }).find(x => x.id === itemId);
    if (!item) return;
    const prevSaved = store.getExtRecord('Safety_Compliance', itemId);
    const base = prevSaved ? normalizeSafetySaved(JSON.parse(JSON.stringify(prevSaved))) : {};
    const phasesMap = parseSafetyPhases(base);
    phasesMap[key] = Boolean(checked);
    const rec = {
      ...base,
      id: itemId,
      title: item.name,
      authority: item.law || '',
      cycle_label: item.cycleLabel || '',
      last_check_date: checked ? (base.last_check_date || domain.todayIso()) : (base.last_check_date || ''),
      phases_json: JSON.stringify(phasesMap)
    };
    await store.upsert('Safety_Compliance', rec, 'id', {
      summary: `法定安檢｜${item.name}｜三階段巡檢`,
      subType: itemId
    });
  };

  window.safTriggerEmergencyPurchase = function(itemId) {
    const card = buildSafetyCards({ includeHidden: true }).find(c => c.id === (itemId || safetyState.selectedId));
    const liveNote = (document.getElementById('saf-f-note')?.value || '').trim();
    const liveSpatial = (document.getElementById('saf-f-spatial')?.value || '').trim();
    const defectNote = liveNote || (card && card.saved && card.saved.note) || (card ? `${card.name}（${card.law}）巡檢缺失／災損緊急改善` : '校園安檢缺失緊急搶修');
    const spatialCode = liveSpatial || (card && card.saved && card.saved.spatial_code) || (card && card.spatialCode) || 'CAMPUS-ALL';
    const title = card
      ? (card.id === 'SAF-TYPHOON' ? '汛期防颱／豪雨災損緊急搶修' : `${card.name}缺失改善搶修`)
      : '校園安檢緊急搶修採購';
    const payload = {
      title,
      category: '水電零星修繕',
      defectNote,
      spatialCode
    };
    if (window.GA_STAT_V2 && typeof window.GA_STAT_V2.prefillEmergencyPurchase === 'function') {
      return window.GA_STAT_V2.prefillEmergencyPurchase(payload);
    }
    if (window.GA_PROJECTS_V2 && typeof window.GA_PROJECTS_V2.openGuidedNewProjectModal === 'function') {
      return window.GA_PROJECTS_V2.openGuidedNewProjectModal('15萬以下逕洽');
    }
    safeToast('⚠️ 小額採購模組尚未就緒，請切換至「小額與綠優採」登錄搶修');
    return null;
  };

  window.safTriggerOver150kProject = function(itemId) {
    const card = buildSafetyCards({ includeHidden: true }).find(c => c.id === (itemId || safetyState.selectedId));
    const spatialCode = (document.getElementById('saf-f-spatial')?.value || '').trim()
      || (card && card.saved && card.saved.spatial_code)
      || (card && card.spatialCode)
      || '';
    const title = card
      ? (card.id === 'SAF-TYPHOON' ? '汛期災損復原修繕工程（逾15萬）' : `${card.name}改善採購案`)
      : '校園安全改善採購案';
    if (window.GA_PROJECTS_V2 && typeof window.GA_PROJECTS_V2.openGuidedNewProjectModal === 'function') {
      window.GA_PROJECTS_V2.openGuidedNewProjectModal('公開取得報價');
      const nameEl = document.getElementById('pv2-gd-name');
      const spEl = document.getElementById('pv2-gd-spatial');
      if (nameEl && !nameEl.value) nameEl.value = title;
      if (spEl && spatialCode) spEl.value = spatialCode;
      if (typeof window.GA_PROJECTS_V2.refreshGuidedPreview === 'function') {
        window.GA_PROJECTS_V2.refreshGuidedPreview();
      }
      return;
    }
    if (typeof openProjectWizard === 'function') openProjectWizard('', title);
  };

  window.safSaveCert = async function() {
    const id = safetyState.selectedId;
    const item = getAllSafetyItems({ includeHidden: true }).find(x => x.id === id);
    if (!item) return;
    const prevSaved = store.getExtRecord('Safety_Compliance', id);
    const prevSnapshot = prevSaved ? JSON.parse(JSON.stringify(prevSaved)) : null;
    const rawExp = (document.getElementById('saf-f-exp')?.value || '').trim();
    const rawLast = (document.getElementById('saf-f-last')?.value || '').trim();
    const expYmd = domain.parseRoc(rawExp) || rawExp;
    const lastYmd = domain.parseRoc(rawLast) || rawLast;
    const rtnVal = document.getElementById('saf-f-rtn')?.value || '';
    const inspectorVal = (document.getElementById('saf-f-insp')?.value || '').trim();
    const noteVal = (document.getElementById('saf-f-note')?.value || '').trim();
    const certVal = (document.getElementById('saf-f-cert')?.value || '').trim();
    const urlVal = (document.getElementById('saf-f-url')?.value || '').trim();
    const hasDefect = Boolean(document.getElementById('saf-f-defect')?.checked);
    const spatialVal = (document.getElementById('saf-f-spatial')?.value || '').trim() || item.spatialCode || '';

    // 同步寫入 v1 (SAFETY_CERT) 與 v2 (Safety_Compliance) 欄位，確保雙軌無損相容
    const rec = {
      id,
      title: item.name,
      authority: item.law || '',
      cycle_label: item.cycleLabel || '',
      cert_no: certVal,
      inspector: inspectorVal,
      vendor_name: inspectorVal,
      last_check_date: lastYmd,
      expiry_date: expYmd,
      next_due_date: expYmd,
      linked_routine_id: rtnVal,
      drive_url: urlVal,
      note: noteVal,
      status_note: noteVal,
      has_defect: hasDefect,
      spatial_code: spatialVal,
      phases_json: (prevSnapshot && prevSnapshot.phases_json) || ''
    };
    await store.upsert('Safety_Compliance', rec, 'id', {
      summary: `法定安檢｜${item.name}｜效期 ${expYmd || '-'}`,
      subType: id
    });
    if (prevSnapshot) {
      store.pushUndo(`已更新「${item.name}」合規證照`, async () => {
        await store.upsert('Safety_Compliance', JSON.parse(JSON.stringify(prevSnapshot)), 'id', {
          summary: `法定安檢｜${item.name}`,
          subType: id
        });
      });
    }
    safeToast(`✅ 已更新「${item.name}」合規證照資訊`);
  };

  window.safCompleteRoutine = async function(routineId, cycle, btnEl) {
    if (btnEl) getFx().celebrateCheck(btnEl);
    await domain.markRoutineDone(routineId, cycle);
  };

  function renderSafetyWallView(container) {
    injectAssetsV2Styles();
    const cards = buildSafetyCards();
    const hiddenCnt = getHiddenSafetyIds().size;
    const cur = cards.find(c => c.id === safetyState.selectedId) || cards[0] || null;
    if (cur) safetyState.selectedId = cur.id;
    const redCnt = cards.filter(c => c.statusTone === 'red').length;
    const ambCnt = cards.filter(c => c.statusTone === 'amber').length;
    const okCnt = cards.filter(c => c.statusTone === 'teal').length;
    const waitCnt = cards.filter(c => c.statusTone === 'gray').length;
    const routines = store.getTable('Annual_Routines').filter(r => r.is_active !== false);
    const isUrgentRepair = cur && (cur.id === 'SAF-TYPHOON' || cur.hasDefect || cur.statusTone === 'red');

    container.innerHTML = `
      <div class="ga-split-shell" id="saf-module-root">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">🛡️ 校園法定安檢與許可證合規牆</span>
            <span class="tag tag-green num-mono">🟢 合規有效 ${okCnt}/${cards.length}</span>
            ${ambCnt ? `<span class="tag tag-amber num-mono">🟡 30日內到期 ${ambCnt}</span>` : ''}
            ${redCnt ? `<span class="tag tag-red num-mono">🔴 逾期／缺失 ${redCnt}</span>` : ''}
            ${waitCnt ? `<span class="tag tag-gray num-mono">⚪ 待設定效期 ${waitCnt}</span>` : ''}
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn-sm" onclick="safOpenManageModal()">⚙️ 管理／隱藏不適用卡${hiddenCnt ? ` (已藏 ${hiddenCnt})` : ''}</button>
            <button type="button" class="btn-sm btn-primary" onclick="safOpenAddModal('')">＋ 新增安檢卡</button>
          </div>
        </div>

        <div class="ga-split-body" style="grid-template-columns: minmax(0, 1.85fr) minmax(320px, 0.95fr)">
          <section class="panel ga-pane">
            <div class="saf-card-grid">
              ${cards.length ? cards.map(c => {
                const isSel = cur && c.id === cur.id;
                const tagCls = c.statusTone === 'red' ? 'tag-red' : c.statusTone === 'amber' ? 'tag-amber' : c.statusTone === 'teal' ? 'tag-green' : 'tag-gray';
                const dueColor = c.statusTone === 'red'
                  ? 'var(--status-danger,#DC2626)'
                  : c.statusTone === 'amber'
                  ? 'var(--status-warn,#B45309)'
                  : c.expiryYmd
                  ? 'var(--text-primary,#1C1917)'
                  : 'var(--text-muted,#57534E)';
                const infoLine = c.hasDefect && c.saved.note
                  ? `⚠️ 缺失：${c.saved.note}`
                  : (c.saved.cert_no || c.saved.inspector)
                  ? `📄 ${c.saved.cert_no || '已登錄'}${c.saved.inspector ? '｜' + c.saved.inspector : ''}`
                  : c.phaseTotal > 0
                  ? `🌀 三階段巡檢進度：${c.phaseDone}/${c.phaseTotal} 項（事前／事中／事後）`
                  : c.linkedRtn
                  ? `🔗 例行：${c.linkedRtn.title}`
                  : '📝 點選於右側補登合格證號或效期';
                return `
                  <div class="saf-cert-card tone-${h(c.statusTone)} ${isSel ? 'is-selected' : ''}"
                       data-saf-card="${h(c.id)}"
                       onclick="safSelectCard('${h(c.id)}')">
                    <div class="saf-card-r1">
                      <div class="saf-card-title" title="${h(c.name)}">${c.icon} ${h(c.name)}</div>
                      <div style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0">
                        <span class="tag ${tagCls} num-mono">${h(c.shortStatus)}</span>
                        <button type="button" class="ga-card-dismiss" title="本校不適用或非本處室業務（點擊隱藏並移出合規分母）"
                                onclick="safHideCard('${h(c.id)}', event)">✕</button>
                      </div>
                    </div>

                    <div class="saf-card-r2">
                      <span class="saf-law-pill">${h(c.law)}</span>
                      <span class="saf-cycle-text" title="${h(c.cycleLabel)}">${h(c.cycleLabel)}</span>
                    </div>

                    <div class="saf-card-r3">
                      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${h(infoLine)}">${h(infoLine)}</span>
                      ${c.saved.drive_url
                        ? `<a href="${h(c.saved.drive_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="flex-shrink:0;color:var(--brand-primary,#7C4A21);font-weight:800;text-decoration:none">📂 證書↗</a>`
                        : c.linkedRtn
                        ? `<span style="flex-shrink:0;color:var(--brand-accent,#0D9488);font-weight:700">自動勾稽</span>`
                        : ''}
                    </div>

                    <div class="saf-card-r4">
                      <span>下次期限：<strong class="num-mono" style="color:${dueColor}">${h(c.expiryYmd ? roc(c.expiryYmd) : '待設定')}</strong></span>
                      <span class="num-mono" style="color:var(--text-muted,#57534E)">最近檢測：${h(c.lastCheckYmd ? roc(c.lastCheckYmd) : '未填')}</span>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div style="grid-column:1 / -1">
                  ${getFx().emptyStateSvg(
                    'safety',
                    '目前所有安檢卡片皆已設為隱藏',
                    '可重新勾選本校需列管之法定安檢或許可證項目',
                    '<button type="button" class="btn-sm" onclick="safOpenManageModal()">⚙️ 重新勾選要列管的安檢卡</button>'
                  )}
                </div>
              `}
            </div>
          </section>

          <section class="panel ga-pane">
            ${cur ? `
              <div class="panel-hd" style="flex-wrap:wrap;gap:6px">
                <h3 style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cur.icon} ${h(cur.name)}</h3>
                <div style="display:inline-flex;gap:5px;flex-shrink:0">
                  <button type="button" class="btn-xs" onclick="safOpenAddModal('${h(cur.id)}')">✎ 改名／法規</button>
                  <button type="button" class="btn-xs" onclick="safHideCard('${h(cur.id)}')">✕ 不適用</button>
                </div>
              </div>
              <div class="ga-pane-scroll" style="padding:12px 14px">
                ${Array.isArray(cur.phases) ? `
                  <div class="saf-typhoon-box" aria-label="汛期防颱豪雨三階段檢核">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                      <span style="font-size:14px;font-weight:800;color:var(--brand-primary,#7C4A21)">🌀 防颱／豪雨三階段巡檢檢核（${cur.phaseDone}/${cur.phaseTotal}）</span>
                      <button type="button" class="btn-xs" onclick="openDocCopilotModal({tplId:'tpl-typhoon-check',title:'${h(cur.name)}',dueDate:'${h(cur.expiryYmd || '')}'})">📝 產製防颱通知稿</button>
                    </div>
                    ${cur.phases.map(ph => `
                      <div class="saf-phase-group">
                        <div class="saf-phase-title">${h(ph.label)}</div>
                        ${(ph.items || []).map(pi => `
                          <label class="saf-phase-chk">
                            <input type="checkbox" ${cur.phasesMap && cur.phasesMap[pi.key] ? 'checked' : ''}
                                   onchange="safToggleTyphoonCheck('${h(cur.id)}','${h(pi.key)}',this.checked)">
                            <span>${h(pi.label)}</span>
                          </label>
                        `).join('')}
                      </div>
                    `).join('')}
                  </div>
                ` : ''}

                ${cur.linkedRtn ? `
                  <div style="padding:9px 12px;border-radius:10px;background:var(--brand-soft,#F5EDE3);border:1px solid var(--border-strong,#D6CBB9);margin-bottom:10px">
                    <div style="font-size:13.5px;font-weight:800;color:var(--brand-primary,#7C4A21)">🔗 已連動例行事務：${h(cur.linkedRtn.title)}</div>
                    <div class="item-meta num-mono" style="font-size:13px;margin-top:3px">本期應辦：${h(roc(cur.sch?.dueDate))} ｜ 上次完成：${h(cur.linkedRtn.last_done_cycle || '尚無')}</div>
                    <div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap">
                      <button type="button" class="btn-xs btn-primary" onclick="safCompleteRoutine('${h(cur.linkedRtn.routine_id)}','${h(cur.sch?.cycle || '')}',this)">✓ 完成本期申報打卡</button>
                      ${cur.linkedRtn.portal_url ? `<a class="btn-xs" style="text-decoration:none;border:1px solid var(--border-strong,#D6CBB9);padding:4px 8px;border-radius:6px;background:var(--bg-surface,#FFFFFF);color:var(--text-primary,#1C1917);font-weight:700" href="${h(cur.linkedRtn.portal_url)}" target="_blank" rel="noopener">🌐 申報網站 ↗</a>` : ''}
                    </div>
                  </div>
                ` : ''}

                <div class="form-grid">
                  <div class="field full">
                    <label>🔗 綁定例行事務週期（選填，可自動帶入下次申報期限）</label>
                    <select id="saf-f-rtn">
                      <option value="" ${!cur.saved.linked_routine_id ? 'selected' : ''}>自動依關鍵字配對（${cur.linkedRtn && !cur.saved.linked_routine_id ? '已配對：' + h(cur.linkedRtn.title) : '無自動配對'}）</option>
                      <option value="__NONE__" ${cur.saved.linked_routine_id === '__NONE__' ? 'selected' : ''}>— 不綁定例行（純手動設定日期） —</option>
                      ${routines.map(r => `<option value="${h(r.routine_id)}" ${cur.saved.linked_routine_id === r.routine_id ? 'selected' : ''}>${h(r.title)}（${h(r.category || '例行')}）</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label>合格證字號／申報受理文號</label>
                    <input id="saf-f-cert" type="text" value="${h(cur.saved.cert_no || '')}" placeholder="例：消安檢字第 11500XXXX 號">
                  </div>
                  <div class="field">
                    <label>關聯空間代碼（選填）</label>
                    <input id="saf-f-spatial" type="text" value="${h(cur.saved.spatial_code || cur.spatialCode || '')}" placeholder="例：CAMPUS-ALL、BLD-MAIN">
                  </div>
                  <div class="field">
                    <label>最近檢測日（${h(cur.lastCheckYmd ? roc(cur.lastCheckYmd) : '未填')}）</label>
                    <input id="saf-f-last" type="date" value="${h(cur.saved.last_check_date || '')}">
                  </div>
                  <div class="field">
                    <label>下次應檢日（${h(cur.expiryYmd ? roc(cur.expiryYmd) : '待設定')}）</label>
                    <input id="saf-f-exp" type="date" value="${h(cur.saved.expiry_date || cur.expiryYmd || '')}">
                  </div>
                  <div class="field full">
                    <label>委外專業檢測機構／機電技師</label>
                    <input id="saf-f-insp" type="text" value="${h(cur.saved.inspector || '')}" placeholder="例：○○消防設備師事務所／○○機電顧問">
                  </div>
                  <div class="field full">
                    <label>合格證書／檢驗報告雲端連結 (Google Drive)</label>
                    <input id="saf-f-url" type="url" value="${h(cur.saved.drive_url || '')}" placeholder="https://drive.google.com/...">
                  </div>
                  <div class="field full">
                    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:13.5px;color:${cur.hasDefect ? 'var(--status-danger,#DC2626)' : 'var(--text-primary,#1C1917)'}">
                      <input id="saf-f-defect" type="checkbox" ${cur.hasDefect ? 'checked' : ''} style="width:16px;height:16px">
                      <span>標記為「複查缺失／災損待修」（將亮紅燈推播首頁並建議轉開搶修採購）</span>
                    </label>
                  </div>
                  <div class="field full">
                    <label>複查缺失改善或備註</label>
                    <textarea id="saf-f-note" rows="2" placeholder="記錄缺失改善期限、災損項目或檢查重點...">${h(cur.saved.note || '')}</textarea>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px;flex-wrap:wrap">
                  ${cur.saved.drive_url ? `<a href="${h(cur.saved.drive_url)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:700;color:var(--brand-primary,#7C4A21)">📂 開啟證書掃描檔 ↗</a>` : '<span></span>'}
                  <button type="button" class="btn-primary" onclick="safSaveCert()">💾 儲存證照紀錄</button>
                </div>

                <div class="saf-emergency-bar ${isUrgentRepair ? 'is-urgent' : ''}">
                  <div style="flex:1 1 200px;min-width:0">
                    <strong style="color:${isUrgentRepair ? 'var(--status-danger,#DC2626)' : 'var(--status-warn,#B45309)'}">
                      ${cur.id === 'SAF-TYPHOON' ? '🌀 防颱／豪雨災損搶修通道' : (cur.hasDefect || cur.statusTone === 'red' ? '⚠️ 安檢缺失／逾期改善採購通道' : '🛠️ 巡檢異常快速請購通道')}
                    </strong>
                    <div style="font-size:12.5px;color:var(--text-secondary,#44403C);margin-top:2px">
                      15 萬元以下一鍵帶入小額台帳；若預估逾 15 萬元請改開公開取得採購案。
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0">
                    <button type="button" id="saf-btn-emergency" class="btn-sm btn-primary" onclick="safTriggerEmergencyPurchase('${h(cur.id)}')">🚨 轉開小額搶修採購</button>
                    <button type="button" id="saf-btn-over150k" class="btn-xs" onclick="safTriggerOver150kProject('${h(cur.id)}')">🏛️ 逾15萬改開公開取得</button>
                  </div>
                </div>
              </div>
            ` : getFx().emptyStateSvg('safety', '請選擇左側安檢項目')}
          </section>
        </div>
      </div>
    `;
  }

  registry.registerModule({
    id: 'safety-wall',
    title: '法定安檢牆',
    navGroup: 'ops',
    icon: '🛡️',
    version: 'v2.4',
    getSummaryTile() {
      const cards = buildSafetyCards();
      const redCount = cards.filter(c => c.statusTone === 'red').length;
      const amberCount = cards.filter(c => c.statusTone === 'amber').length;
      const okCount = cards.filter(c => c.statusTone === 'teal').length;
      const nextDue = cards.filter(c => c.dLeft !== null).sort((a, b) => a.dLeft - b.dLeft)[0];
      return {
        id: 'safety-wall',
        icon: '🛡️',
        title: '法定安檢牆',
        kpi: `${okCount}/${cards.length}`,
        unit: '項有效合規',
        tone: redCount > 0 ? 'red' : amberCount > 0 ? 'amber' : 'teal',
        redCount,
        amberCount,
        subText: nextDue
          ? `最近：${nextDue.name.slice(0, 6)}（${nextDue.dLeft < 0 ? `逾期${Math.abs(nextDue.dLeft)}天` : `剩${nextDue.dLeft}天`}）`
          : '可自由隱藏不適用項目'
      };
    },
    getAlerts(_data, today) {
      const tdy = today || domain.todayIso();
      const cards = buildSafetyCards({ today: tdy });
      const alerts = [];
      cards.forEach(c => {
        const goCard = () => {
          safetyState.selectedId = c.id;
          if (typeof switchTab === 'function') switchTab('safety-wall');
        };
        if (c.hasDefect) {
          alerts.push({
            id: `saf-defect-${c.id}`,
            module: 'safety-wall',
            level: 'red',
            badge: '安檢缺失',
            title: `${c.name} — 複檢缺失／災損待改善`,
            dueDate: c.expiryYmd || tdy,
            detail: c.saved.note || '已標記缺失待修，請點選進入安檢牆辦理改善或轉開搶修採購',
            actionHint: '點選進入安檢牆，可一鍵「🚨 轉開小額搶修採購」辦理改善',
            action: goCard,
            onAction: goCard
          });
          return;
        }
        if (c.dLeft !== null && c.dLeft <= 30 && (!c.linkedRtn || c.saved.expiry_date || c.id === 'SAF-TYPHOON')) {
          alerts.push({
            id: `saf-due-${c.id}`,
            module: 'safety-wall',
            level: c.dLeft <= 7 ? 'red' : 'amber',
            badge: c.id === 'SAF-TYPHOON' ? '安檢防汛' : '安檢到期',
            title: `${c.name}（${c.dLeft < 0 ? `逾期 ${Math.abs(c.dLeft)} 天` : c.dLeft === 0 ? '今日到期' : `剩 ${c.dLeft} 天`}）`,
            dueDate: c.expiryYmd,
            detail: `${c.law}｜${c.cycleLabel}`,
            actionHint: c.id === 'SAF-TYPHOON'
              ? '請落實防颱前中後三階段巡檢；若有災損可一鍵轉開小額搶修採購'
              : '請安排專業檢測機構申報複檢並更新合格證效期',
            action: goCard,
            onAction: goCard
          });
        }
      });
      return alerts;
    },
    renderView: renderSafetyWallView
  });

  // ==========================================================================
  // 【模組 F4】📦 設備履歷與耗材安全庫存雙欄工作台 (asset-inv)
  //   ★ 共用 Annual_Routines 排程引擎（零重複提醒、完整受 PR #19 保護）
  // ==========================================================================
  const DEFAULT_ASSETS = [
    { id: 'AST-0001', kind: '設備履歷', name: '全校冰溫熱飲水機', location: '各樓層走廊及辦公室', qty: 16, safety_qty: 16, unit: '台', note: '每季抽驗 1/4 台水質並更換濾心', is_sample: true },
    { id: 'AST-0002', kind: '設備履歷', name: '無障礙昇降機（電梯）', location: '主校舍東側 A 梯旁', qty: 1, safety_qty: 1, unit: '座', note: '每月定期保養並簽認紀錄表', is_sample: true },
    { id: 'AST-0003', kind: '庶務耗材', name: '公廁大捲筒衛生紙＆洗手乳', location: '總務處儲藏室', qty: 6, safety_qty: 5, unit: '箱', note: '建議優先採購環保標章／庇護工場品項', is_sample: true },
    { id: 'AST-0004', kind: '庶務耗材', name: '行政辦公室 A4 環保影印紙', location: '總務處器材室', qty: 8, safety_qty: 6, unit: '箱', note: '具環保標章（計入綠採分子）', is_sample: true }
  ];

  const SEMI_ANNUAL_PAIRS = [
    { value: '03,09', label: '3 月 ＆ 9 月（上下學期初）' },
    { value: '02,08', label: '2 月 ＆ 8 月（寒暑假開學整備）' },
    { value: '01,07', label: '1 月 ＆ 7 月（上下半年初）' },
    { value: '04,10', label: '4 月 ＆ 10 月（期中巡檢）' },
    { value: '05,11', label: '5 月 ＆ 11 月（換季保養）' },
    { value: '06,12', label: '6 月 ＆ 12 月（學期末／年底）' }
  ];

  const assetState = {
    filter: 'ALL',
    keyword: '',
    selectedId: '',
    mode: 'DETAIL',          // 'DETAIL' | 'CREATE'
    showAddRoutineForm: false,
    showBindExisting: false,
    rtnFormCycle: '每季'      // '每月' | '每季' | '半年' | '每年'
  };

  let isSearchComposing = false;

  // --------------------------------------------------------------------------
  // 設備 ↔ Annual_Routines 雙保險關聯解析（linked_asset_id + [設備:AST-xxxx] 標記）
  // --------------------------------------------------------------------------
  function extractLinkedAssetId(routine) {
    if (!routine) return '';
    if (routine.linked_asset_id && String(routine.linked_asset_id).trim()) {
      return String(routine.linked_asset_id).trim();
    }
    const m = String(routine.note || '').match(/\[設備:([A-Za-z0-9_-]+)\]/);
    return m ? m[1] : '';
  }

  function ensureAssetTagInNote(rawNote, assetId) {
    const tag = `[設備:${assetId}]`;
    const cleaned = String(rawNote || '').replace(/\[設備:[A-Za-z0-9_-]+\]\s*/g, '').trim();
    return cleaned ? `${tag} ${cleaned}` : tag;
  }

  function stripAssetTagFromNote(rawNote) {
    return String(rawNote || '').replace(/\[設備:[A-Za-z0-9_-]+\]\s*/g, '').trim();
  }

  function getLinkedRoutinesForAsset(assetId) {
    if (!assetId) return [];
    const target = String(assetId);
    const routines = store.getTable('Annual_Routines');
    return routines
      .filter(r => r && r.is_deleted !== true && extractLinkedAssetId(r) === target)
      .map(r => ({ r, sch: domain.computeRoutineSchedule(r) }))
      .sort((a, b) => (a.sch?.diffDays ?? 9999) - (b.sch?.diffDays ?? 9999));
  }

  function formatRoutineCycleBadge(r) {
    if (!r) return '定期';
    if (r.recurrence_type === '每學期') return '半年';
    if (r.recurrence_type === '自訂每N個月' && /^EVERY-6M/.test(String(r.due_rule || ''))) return '半年';
    return r.recurrence_type || '定期';
  }

  function formatRoutineRuleDesc(r) {
    if (!r) return '';
    if (typeof describeDueRuleHuman === 'function') {
      return describeDueRuleHuman(r.recurrence_type, r.due_rule);
    }
    return String(r.due_rule || '');
  }

  // 依內嵌表單下拉產出 100% 相容 ux-upgrade.js computeRoutineSchedule 之 { recurrence_type, due_rule }
  function buildRoutineRuleFromInlineControls() {
    const uiCycle = document.getElementById('ast-rtn-cycle')?.value || assetState.rtnFormCycle || '每季';
    const pad2 = n => String(Math.max(1, parseInt(n, 10) || 1)).padStart(2, '0');
    const clamp28 = n => String(Math.min(28, Math.max(1, parseInt(n, 10) || 15))).padStart(2, '0');
    const clamp31 = n => String(Math.min(31, Math.max(1, parseInt(n, 10) || 15))).padStart(2, '0');

    if (uiCycle === '每月') {
      const day = clamp28(document.getElementById('ast-rtn-day')?.value || 15);
      return { recurrence_type: '每月', due_rule: `D-${day}` };
    }
    if (uiCycle === '每季') {
      const qMode = document.getElementById('ast-rtn-qmode')?.value === 'NEXT' ? 'Q-NEXT' : 'Q-END';
      const day = clamp28(document.getElementById('ast-rtn-day')?.value || 15);
      return { recurrence_type: '每季', due_rule: `${qMode}-${day}` };
    }
    if (uiCycle === '半年') {
      const pairStr = document.getElementById('ast-rtn-semipair')?.value || '03,09';
      const [m1Raw, m2Raw] = pairStr.split(',');
      const m1 = pad2(m1Raw || 3);
      const m2 = pad2(m2Raw || 9);
      const day = clamp28(document.getElementById('ast-rtn-day')?.value || 15);
      return { recurrence_type: '每學期', due_rule: `${m1}-${day},${m2}-${day}` };
    }
    const month = pad2(Math.min(12, Math.max(1, parseInt(document.getElementById('ast-rtn-month')?.value || 9, 10))));
    const day = clamp31(document.getElementById('ast-rtn-day')?.value || 15);
    return { recurrence_type: '每年', due_rule: `${month}-${day}` };
  }

  function renderInlineRuleControlsHtml(uiCycle) {
    const day28Opts = Array.from({ length: 28 }, (_, i) => i + 1)
      .map(d => `<option value="${d}" ${d === 15 ? 'selected' : ''}>${d} 日</option>`).join('');
    const day31Opts = Array.from({ length: 31 }, (_, i) => i + 1)
      .map(d => `<option value="${d}" ${d === 15 ? 'selected' : ''}>${d} 日</option>`).join('');
    const monthOpts = Array.from({ length: 12 }, (_, i) => i + 1)
      .map(m => `<option value="${m}" ${m === 9 ? 'selected' : ''}>${m} 月</option>`).join('');

    if (uiCycle === '每月') {
      return `
        <span>每月固定於</span>
        <select id="ast-rtn-day" onchange="astRefreshRoutinePreview()">${day28Opts}</select>
        <span>前完成保養</span>
      `;
    }
    if (uiCycle === '每季') {
      return `
        <select id="ast-rtn-qmode" onchange="astRefreshRoutinePreview()">
          <option value="END" selected>每季末月（3、6、9、12 月）</option>
          <option value="NEXT">每季次月（1、4、7、10 月）</option>
        </select>
        <select id="ast-rtn-day" onchange="astRefreshRoutinePreview()">${day28Opts}</select>
        <span>前辦理</span>
      `;
    }
    if (uiCycle === '半年') {
      return `
        <select id="ast-rtn-semipair" onchange="astRefreshRoutinePreview()">
          ${SEMI_ANNUAL_PAIRS.map(p => `<option value="${p.value}">${h(p.label)}</option>`).join('')}
        </select>
        <select id="ast-rtn-day" onchange="astRefreshRoutinePreview()">${day28Opts}</select>
      `;
    }
    return `
      <span>每年固定於</span>
      <select id="ast-rtn-month" onchange="astRefreshRoutinePreview()">${monthOpts}</select>
      <select id="ast-rtn-day" onchange="astRefreshRoutinePreview()">${day31Opts}</select>
      <span>前辦理</span>
    `;
  }

  // --------------------------------------------------------------------------
  // Asset_Inventory / Asset_Meta 資料讀寫
  // --------------------------------------------------------------------------
  function getAssetMetaObj() {
    const raw = store.getExtRecord('Asset_Meta', 'MAIN') || {};
    if (typeof raw.config_json === 'string' && raw.config_json.trim()) {
      try {
        return { ...JSON.parse(raw.config_json), ...raw };
      } catch (e) { /* noop */ }
    }
    return raw;
  }

  function getDeletedAssetIds() {
    const meta = getAssetMetaObj();
    return new Set(parseArrayField(meta.deletedIds));
  }

  function getAssetsList() {
    const saved = store.getTable('Asset_Inventory');
    const deleted = getDeletedAssetIds();
    const savedIds = new Set(saved.map(x => x.id));
    const defaultsLeft = DEFAULT_ASSETS.filter(d => !savedIds.has(d.id) && !deleted.has(d.id));
    return [...saved.filter(x => x && !deleted.has(x.id)), ...defaultsLeft];
  }

  function buildEnrichedAssets() {
    const all = getAssetsList();
    return all.map(a => {
      const isLow = a.kind === '庶務耗材' && Number(a.qty) <= Number(a.safety_qty || 0);
      const linkedMaint = getLinkedRoutinesForAsset(a.id);
      const activeMaint = linkedMaint.filter(x => x.r.is_active !== false);
      const nearestMaint = activeMaint[0] || null;
      const maintDays = nearestMaint && typeof nearestMaint.sch?.diffDays === 'number'
        ? nearestMaint.sch.diffDays
        : null;
      const maintDueThreshold = nearestMaint ? Math.max(Number(nearestMaint.r.lead_days) || 14, 30) : 30;
      const isMaintDue = maintDays !== null && maintDays <= maintDueThreshold;
      const isMaintOverdue = maintDays !== null && maintDays < 0;

      return {
        ...a,
        isLow,
        linkedMaint,
        activeMaint,
        nearestMaint,
        maintDays,
        isMaintDue,
        isMaintOverdue
      };
    });
  }

  function filterEnrichedAssets(enriched) {
    let list = enriched;
    if (assetState.filter === 'EQUIP') list = list.filter(a => a.kind === '設備履歷');
    else if (assetState.filter === 'SUPPLY') list = list.filter(a => a.kind === '庶務耗材');
    else if (assetState.filter === 'LOW') list = list.filter(a => a.isLow);
    else if (assetState.filter === 'MAINT') {
      list = list
        .filter(a => a.isMaintDue)
        .sort((x, y) => (x.maintDays ?? 9999) - (y.maintDays ?? 9999));
    }

    const kw = String(assetState.keyword || '').trim().toLowerCase();
    if (kw) {
      list = list.filter(a => {
        const maintTitles = a.linkedMaint.map(m => m.r.title || '').join(' ');
        const hay = `${a.id || ''} ${a.name || ''} ${a.location || ''} ${a.note || ''} ${a.unit || ''} ${a.linked_project_id || ''} ${maintTitles}`.toLowerCase();
        return hay.includes(kw);
      });
    }
    return list;
  }

  function buildMaintCountdownTagHtml(item) {
    const nm = item.nearestMaint;
    if (!nm || !nm.sch || !nm.sch.dueDate) return '';
    const d = nm.sch.diffDays;
    const rocStr = roc(nm.sch.dueDate);
    if (d < 0) {
      return `<span class="tag tag-red num-mono" title="${h(nm.r.title)}">🔴 保養逾期 ${Math.abs(d)}天・${h(rocStr)}</span>`;
    }
    if (d === 0) {
      return `<span class="tag tag-red num-mono" title="${h(nm.r.title)}">🔴 今日保養・${h(rocStr)}</span>`;
    }
    if (d <= 7) {
      return `<span class="tag tag-red num-mono" title="${h(nm.r.title)}">🟠 保養剩 ${d}天・${h(rocStr)}</span>`;
    }
    if (d <= Math.max(Number(nm.r.lead_days) || 14, 30)) {
      return `<span class="tag tag-amber num-mono" title="${h(nm.r.title)}">🟡 保養剩 ${d}天・${h(rocStr)}</span>`;
    }
    return `<span class="tag tag-green num-mono" title="${h(nm.r.title)}">🗓️ 保養 ${h(rocStr)}（剩 ${d}天）</span>`;
  }

  function renderMasterTabsHtml(enriched) {
    const equipCnt = enriched.filter(a => a.kind === '設備履歷').length;
    const supplyCnt = enriched.filter(a => a.kind === '庶務耗材').length;
    const lowCnt = enriched.filter(a => a.isLow).length;
    const maintCnt = enriched.filter(a => a.isMaintDue).length;

    return `
      <div class="sp-tabs">
        <button type="button" class="sp-tab ${assetState.filter === 'ALL' ? 'active' : ''}" onclick="astSetFilter('ALL')">全部 (${enriched.length})</button>
        <button type="button" class="sp-tab ${assetState.filter === 'EQUIP' ? 'active' : ''}" onclick="astSetFilter('EQUIP')">🔧 設備履歷 (${equipCnt})</button>
        <button type="button" class="sp-tab ${assetState.filter === 'SUPPLY' ? 'active' : ''}" onclick="astSetFilter('SUPPLY')">🧻 庶務耗材 (${supplyCnt})</button>
        <button type="button" class="sp-tab ${assetState.filter === 'LOW' ? 'active' : ''}" onclick="astSetFilter('LOW')">⚠️ 待補貨 (${lowCnt})</button>
        <button type="button" class="sp-tab ${assetState.filter === 'MAINT' ? 'active' : ''}" onclick="astSetFilter('MAINT')">🗓️ 待保養 (${maintCnt})</button>
      </div>
    `;
  }

  function renderMasterCardsHtml(shown, enriched, activeSelectedId) {
    if (!shown.length) {
      if (assetState.filter === 'MAINT') {
        const scheduledTotal = enriched.filter(a => a.activeMaint.length > 0).length;
        return getFx().emptyStateSvg(
          'calendar',
          '目前 30 日內無急迫待保養設備',
          scheduledTotal > 0
            ? `已有 ${scheduledTotal} 項設備綁定定期保養，目前均在安全期內`
            : '點選任一設備後，可於右欄「關聯定期保養排程」新增保養週期',
          `<button type="button" class="btn-sm" onclick="astSetFilter('EQUIP')">🔧 檢視全部設備履歷</button>`
        );
      }
      if (assetState.filter === 'LOW') {
        return getFx().emptyStateSvg('check', '目前庶務耗材庫存均高於安全水位 ✓', '當耗材盤點量低於或等於安全庫存時將自動列入此處');
      }
      return getFx().emptyStateSvg(
        'box',
        assetState.keyword ? `找不到符合「${assetState.keyword}」的設備或耗材` : '尚無列管之設備或耗材',
        assetState.keyword ? '請嘗試清除搜尋關鍵字或切換分類頁籤' : '可點擊右上角「＋ 新增設備／耗材」建立清冊',
        assetState.keyword
          ? '<button type="button" class="btn-sm" onclick="astClearSearch()">清除關鍵字</button>'
          : '<button type="button" class="btn-sm btn-primary" onclick="astStartCreate()">＋ 新增第一筆項目</button>'
      );
    }

    return shown.map(a => {
      const isSel = assetState.mode !== 'CREATE' && activeSelectedId === a.id;
      const cardTone = (a.isMaintOverdue || (a.isLow && Number(a.qty) === 0))
        ? 'tone-danger'
        : (a.isLow || a.isMaintDue)
        ? 'tone-warn'
        : '';
      const kindCls = a.kind === '庶務耗材' ? 'kind-supply' : 'kind-equip';
      const maintBadgeHtml = buildMaintCountdownTagHtml(a);

      return `
        <div class="ast-master-card ${kindCls} ${cardTone} ${isSel ? 'is-selected' : ''}"
             onclick="astSelectAsset('${h(a.id)}')">
          <div class="ast-card-top">
            <div class="ast-card-title" title="${h(a.name)}">${h(a.name)}</div>
            <span class="ast-qty-pill ${a.isLow ? 'is-low' : ''}">${a.qty} ${h(a.unit)}</span>
          </div>

          <div class="ast-card-meta-row">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0">
              <span class="tag ${a.kind === '設備履歷' ? 'tag-blue' : 'tag-amber'}">${a.kind === '設備履歷' ? '🔧 設備' : '🧻 耗材'}</span>
              ${a.is_sample ? '<span class="tag tag-gray">範例</span>' : ''}
              ${a.isLow ? '<span class="tag tag-red">⚠️ 待補貨</span>' : ''}
              ${maintBadgeHtml}
            </div>
            <div class="ast-stepper-inline" onclick="event.stopPropagation()">
              <button type="button" class="btn-xs" title="數量 -1" onclick="astAdjustQty('${h(a.id)}', -1)">－1</button>
              <button type="button" class="btn-xs" title="數量 +1" onclick="astAdjustQty('${h(a.id)}', 1)">＋1</button>
            </div>
          </div>

          <div class="ast-card-meta-row" style="font-size:12.5px;color:var(--text-muted,#57534E)">
            <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">📍 ${h(a.location || '未填地點')}${a.kind === '庶務耗材' ? `｜安全量 ${a.safety_qty} ${h(a.unit)}` : ''}</span>
            ${a.linked_project_id ? `<span class="num-mono" style="color:var(--brand-primary,#7C4A21);font-weight:700">🔗 ${h(a.linked_project_id)}</span>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  // --------------------------------------------------------------------------
  // 左欄搜尋與切換控制（IME 安全、輸入不失焦）
  // --------------------------------------------------------------------------
  window.astOnSearchCompStart = function() {
    isSearchComposing = true;
  };

  window.astOnSearchCompEnd = function(el) {
    isSearchComposing = false;
    window.astOnSearchInput(el ? el.value : '');
  };

  window.astOnSearchInput = function(val) {
    assetState.keyword = String(val ?? '');
    if (isSearchComposing) return;
    const clearBtn = document.getElementById('ast-search-clear-btn');
    if (clearBtn) clearBtn.style.display = assetState.keyword ? 'inline-flex' : 'none';
    const listWrap = document.getElementById('ast-master-list-wrap');
    const tabsWrap = document.getElementById('ast-tabs-wrap');
    if (listWrap && tabsWrap) {
      const enriched = buildEnrichedAssets();
      const shown = filterEnrichedAssets(enriched);
      tabsWrap.innerHTML = renderMasterTabsHtml(enriched);
      listWrap.innerHTML = renderMasterCardsHtml(shown, enriched, assetState.selectedId);
    }
  };

  window.astClearSearch = function() {
    assetState.keyword = '';
    store.notifyChange();
  };

  window.astSetFilter = function(f) {
    assetState.filter = f;
    if (assetState.mode === 'CREATE') assetState.mode = 'DETAIL';
    store.notifyChange();
  };

  window.astSelectAsset = function(id) {
    assetState.selectedId = id || '';
    assetState.mode = 'DETAIL';
    assetState.showAddRoutineForm = false;
    assetState.showBindExisting = false;
    store.notifyChange();
  };

  // 相容舊版呼叫介面
  window.astSelectEdit = function(id) {
    if (!id) {
      window.astStartCreate();
    } else {
      window.astSelectAsset(id);
    }
  };

  window.astStartCreate = function() {
    assetState.mode = 'CREATE';
    assetState.showAddRoutineForm = false;
    assetState.showBindExisting = false;
    store.notifyChange();
  };

  // --------------------------------------------------------------------------
  // 設備／耗材 CRUD 與庫存調整（含 8 秒 Undo 與維護契約變更提醒）
  // --------------------------------------------------------------------------
  window.astDeleteItem = async function(id) {
    const all = getAssetsList();
    const target = all.find(x => x.id === id);
    const name = target?.name || id;
    if (assetState.selectedId === id) assetState.selectedId = '';

    const isDefault = DEFAULT_ASSETS.some(d => d.id === id);
    const existingSaved = store.getExtRecord('Asset_Inventory', id);

    if (isDefault) {
      const prevDel = [...getDeletedAssetIds()];
      const nextDel = [...new Set([...prevDel, id])];
      await store.upsert('Asset_Meta', { id: 'MAIN', deletedIds: nextDel }, 'id', {
        summary: '設備耗材隱藏預設項',
        subType: 'META'
      });
      if (existingSaved) {
        await store.softDelete('Asset_Inventory', id, 'id', name);
      } else {
        store.pushUndo(`已移除預設項目「${name}」`, async () => {
          await store.upsert('Asset_Meta', { id: 'MAIN', deletedIds: prevDel }, 'id', {
            summary: '設備耗材隱藏預設項',
            subType: 'META'
          });
        });
      }
    } else {
      await store.softDelete('Asset_Inventory', id, 'id', name);
    }
  };

  window.astClearAllSamples = async function() {
    const prevDel = [...getDeletedAssetIds()];
    const nextDel = [...new Set([...prevDel, ...DEFAULT_ASSETS.map(d => d.id)])];
    await store.upsert('Asset_Meta', { id: 'MAIN', deletedIds: nextDel }, 'id', {
      summary: '設備耗材隱藏預設項',
      subType: 'META'
    });
    store.pushUndo('已清空預設範例資料', async () => {
      await store.upsert('Asset_Meta', { id: 'MAIN', deletedIds: prevDel }, 'id', {
        summary: '設備耗材隱藏預設項',
        subType: 'META'
      });
    });
  };

  function isBillingPaid(b) {
    if (!b) return false;
    return b.workflow_stage === '已撥款入帳' || Boolean(String(b.paid_date || '').trim());
  }

  function getProjectBillingsList(projectId) {
    return store.getTable('Project_Billings').filter(
      b => b && String(b.project_id) === String(projectId) && b.is_deleted !== true && String(b.is_deleted || '').toLowerCase() !== 'true'
    );
  }

  window.astJumpToLinkedProject = function(projectId) {
    if (!projectId) return;
    if (typeof closeModal === 'function') closeModal();
    if (store && typeof store.setSelectedProjectId === 'function') {
      store.setSelectedProjectId(projectId);
    }
    try {
      if (typeof selectedProjectSubtab !== 'undefined') selectedProjectSubtab = 'billings';
      else window.selectedProjectSubtab = 'billings';
    } catch (_e) { /* noop */ }
    if (typeof switchTab === 'function') {
      switchTab('projects');
    } else if (typeof openProjectDetail === 'function') {
      openProjectDetail(projectId);
    }
  };

  window.astConfirmBillingSync = async function(_assetId, projectId, oldQty, newQty) {
    const oq = Number(oldQty) || 0;
    const nq = Math.max(0, Number(newQty) || 0);
    if (!(oq > 0)) {
      safeToast('⚠️ 原設備數量為 0，無法自動等比例重算，請至維護契約分期頁手動調整');
      return null;
    }
    const allBillings = getProjectBillingsList(projectId);
    const unpaid = allBillings.filter(b => !isBillingPaid(b));
    if (!unpaid.length) {
      safeToast('ℹ️ 此關聯標案目前無「未撥款」分期請款紀錄可調整');
      if (typeof closeModal === 'function') closeModal();
      return [];
    }

    const ratio = nq / oq;
    const prevSnapshots = unpaid.map(b => JSON.parse(JSON.stringify(b)));
    const unpaidIds = new Set(unpaid.map(b => String(b.billing_id)));
    let runningCum = 0;
    const updates = [];

    allBillings.forEach(b => {
      if (!unpaidIds.has(String(b.billing_id))) {
        runningCum += Number(b.period_amount) || 0;
        return;
      }
      const nextPeriod = Math.round((Number(b.period_amount) || 0) * ratio);
      const nextRet = Math.round((Number(b.retention_deduct) || 0) * ratio);
      const adv = Number(b.advance_recoup) || 0;
      const pen = Number(b.penalty_deduct) || 0;
      const nextNet = Math.max(0, nextPeriod - nextRet - adv - pen);
      runningCum += nextPeriod;
      const baseAmt = Number(b.base_contract_amount) || 0;
      const nextPct = baseAmt > 0 ? Number(((runningCum / baseAmt) * 100).toFixed(1)) : (Number(b.cum_progress_pct) || 0);

      const rec = JSON.parse(JSON.stringify(b));
      rec.period_amount = nextPeriod;
      rec.retention_deduct = nextRet;
      rec.net_payable = nextNet;
      rec.cum_billed_amount = runningCum;
      rec.cum_progress_pct = nextPct;
      updates.push(rec);
    });

    if (typeof closeModal === 'function') closeModal();

    for (let i = 0; i < updates.length; i++) {
      await store.upsert('Project_Billings', updates[i], 'billing_id', {
        silent: i < updates.length - 1,
        summary: `${projectId}｜${updates[i].billing_seq || updates[i].billing_id} 同步調整`
      });
    }

    store.pushUndo(`已依設備台數（${oq}→${nq}）同步調整 ${updates.length} 期未撥款金額`, async () => {
      for (let i = 0; i < prevSnapshots.length; i++) {
        await store.upsert('Project_Billings', JSON.parse(JSON.stringify(prevSnapshots[i])), 'billing_id', {
          silent: i < prevSnapshots.length - 1,
          summary: `${projectId}｜復原分期請款金額`
        });
      }
    });

    safeToast(`✅ 已依設備台數比例（${oq} → ${nq}）同步重算 ${updates.length} 期未撥款請款金額（支援 8 秒復原）`);
    return updates;
  };

  function openAssetBillingSyncModal(asset, oldQty, newQty) {
    if (!asset || !asset.linked_project_id) return;
    if (typeof openModal !== 'function') {
      safeToast(`⚠️ 設備台數已變更為 ${newQty} ${asset.unit}！請確認關聯維護標案（${asset.linked_project_id}）各期保養金額是否需辦理契約變更`);
      return;
    }

    const linkedProj = store.getTable('Projects').find(p => String(p.project_id) === String(asset.linked_project_id));
    const projTitle = linkedProj
      ? `${domain.smartTitle(linkedProj.project_name).cleanTitle}（${asset.linked_project_id}）`
      : asset.linked_project_id;
    const allBillings = getProjectBillingsList(asset.linked_project_id);
    const unpaid = allBillings.filter(b => !isBillingPaid(b));
    const paidCount = allBillings.length - unpaid.length;
    const oq = Number(oldQty) || 0;
    const nq = Math.max(0, Number(newQty) || 0);
    const canScale = oq > 0 && unpaid.length > 0;
    const ratio = oq > 0 ? nq / oq : 1;
    const ratioPct = Math.round(ratio * 1000) / 10;

    const previewHtml = canScale
      ? `
        <div class="ast-sync-preview-list">
          ${unpaid.map(b => {
            const oldPer = Number(b.period_amount) || 0;
            const newPer = Math.round(oldPer * ratio);
            return `
              <div class="ast-sync-preview-row">
                <span><strong>${h(b.billing_seq || b.billing_id)}</strong>（${h(b.workflow_stage || '待請款')}）</span>
                <span>NT$ ${oldPer.toLocaleString('zh-TW')} → <strong style="color:var(--brand-primary,#7C4A21)">NT$ ${newPer.toLocaleString('zh-TW')}</strong></span>
              </div>
            `;
          }).join('')}
        </div>
      `
      : `
        <div style="font-size:13.5px;color:var(--text-secondary,#44403C);padding:8px 10px;border-radius:8px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);margin-top:8px">
          ${oq <= 0
            ? '原設備數量為 0，無法自動計算等比例係數；建議直接前往維護契約分期頁檢視或重產各期請款金額。'
            : allBillings.length === 0
            ? '此關聯維護契約尚未建立分期請款草稿（<code>Project_Billings</code>）；您可前往標案工作台「💰 分期付款核銷」頁籤建立或調整。'
            : `此關聯維護契約共 ${paidCount} 期皆已撥款入帳，無尚未撥款期別可自動調額；建議前往標案工作台檢視。`}
        </div>
      `;

    openModal('⚖️ 設備台數變動 — 關聯維護契約分期同步確認', `
      <div class="gate-banner amber" style="font-size:14.5px;line-height:1.5;margin-bottom:10px">
        此設備台數變動將影響關聯維護契約（<strong>${h(projTitle)}</strong>），是否同步調整後續分期金額？
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:13.5px;margin-bottom:6px">
        <span class="tag tag-blue num-mono">設備：${h(asset.name)}</span>
        <span class="tag tag-amber num-mono">台數：${oq} → ${nq} ${h(asset.unit)}（${ratioPct}%）</span>
        <span class="tag tag-gray num-mono">已撥款鎖定 ${paidCount} 期｜未撥款待調 ${unpaid.length} 期</span>
      </div>
      ${previewHtml}
    `, `
      <button type="button" onclick="closeModal()">稍後手動處理</button>
      <button type="button" id="ast-btn-jump-proj" class="btn-sm" onclick="astJumpToLinkedProject('${h(asset.linked_project_id)}')">🏛️ 前往維護契約工作台 →</button>
      ${canScale
        ? `<button type="button" id="ast-btn-sync-billings" class="btn-primary" onclick="astConfirmBillingSync('${h(asset.id)}','${h(asset.linked_project_id)}',${oq},${nq})">⚖️ 同步調整後續 ${unpaid.length} 期未撥款金額</button>`
        : ''}
    `);
  }

  window.astAdjustQty = async function(id, delta) {
    const list = getAssetsList();
    const cur = list.find(x => x.id === id);
    if (!cur) return;
    const prevQty = Number(cur.qty) || 0;
    const nextQty = Math.max(0, prevQty + delta);
    if (nextQty === prevQty) return;

    const prevSnapshot = JSON.parse(JSON.stringify(cur));
    const updated = { ...prevSnapshot, qty: nextQty, is_sample: false };
    await store.upsert('Asset_Inventory', updated, 'id', {
      summary: `${updated.kind}｜${updated.name} (${nextQty}${updated.unit})`,
      subType: updated.kind
    });
    store.pushUndo(`已調整「${updated.name}」數量：${prevQty} → ${nextQty} ${updated.unit}`, async () => {
      await store.upsert('Asset_Inventory', JSON.parse(JSON.stringify(prevSnapshot)), 'id', {
        summary: `${prevSnapshot.kind}｜${prevSnapshot.name} (${prevQty}${prevSnapshot.unit})`,
        subType: prevSnapshot.kind
      });
    });

    if (updated.kind === '設備履歷' && updated.linked_project_id) {
      openAssetBillingSyncModal(updated, prevQty, nextQty);
    } else if (updated.kind === '庶務耗材' && nextQty <= Number(updated.safety_qty || 0)) {
      safeToast(`📦 「${updated.name}」庫存剩 ${nextQty} ${updated.unit}，已達安全水位，建議列入小額綠採／優採請購`);
    }
  };

  window.astSaveForm = async function() {
    const name = (document.getElementById('ast-f-name')?.value || '').trim();
    if (!name) return safeToast('請輸入設備或耗材名稱');

    const isCreating = assetState.mode === 'CREATE' || !assetState.selectedId;
    const id = isCreating
      ? store.nextId('Asset_Inventory', 'id', 'AST', 4)
      : assetState.selectedId;
    const prev = !isCreating ? getAssetsList().find(x => x.id === id) : null;
    const prevSnapshot = prev ? JSON.parse(JSON.stringify(prev)) : null;

    const qty = Math.max(0, Number(document.getElementById('ast-f-qty')?.value || 0));
    const rec = {
      id,
      kind: document.getElementById('ast-f-kind')?.value || '設備履歷',
      name,
      location: (document.getElementById('ast-f-loc')?.value || '').trim(),
      qty,
      safety_qty: Math.max(0, Number(document.getElementById('ast-f-safe')?.value || 0)),
      unit: (document.getElementById('ast-f-unit')?.value || '台').trim(),
      linked_project_id: document.getElementById('ast-f-proj')?.value || '',
      note: (document.getElementById('ast-f-note')?.value || '').trim(),
      is_sample: false
    };

    assetState.selectedId = id;
    assetState.mode = 'DETAIL';

    const delSet = getDeletedAssetIds();
    if (delSet.has(id)) {
      delSet.delete(id);
      await store.upsert('Asset_Meta', { id: 'MAIN', deletedIds: [...delSet] }, 'id', {
        summary: '設備耗材隱藏預設項',
        subType: 'META'
      });
    }

    await store.upsert('Asset_Inventory', rec, 'id', {
      summary: `${rec.kind}｜${rec.name} (${rec.qty}${rec.unit})`,
      subType: rec.kind
    });

    if (prevSnapshot && !prevSnapshot.is_sample) {
      store.pushUndo(`已儲存「${rec.name}」變更`, async () => {
        await store.upsert('Asset_Inventory', JSON.parse(JSON.stringify(prevSnapshot)), 'id', {
          summary: `${prevSnapshot.kind}｜${prevSnapshot.name}`,
          subType: prevSnapshot.kind
        });
      });
    } else if (isCreating) {
      store.pushUndo(`已新增「${rec.name}」`, async () => {
        await store.softDelete('Asset_Inventory', id, 'id', rec.name);
      });
    }

    if (prev && Number(prev.qty) !== qty && rec.kind === '設備履歷' && rec.linked_project_id) {
      openAssetBillingSyncModal(rec, Number(prev.qty) || 0, qty);
    } else if (prev && Number(prev.qty) !== qty && rec.linked_project_id) {
      safeToast(`💡 貼心提醒：「${rec.name}」數量由 ${prev.qty} 變更為 ${qty} ${rec.unit}，請同步檢視關聯維護契約（${rec.linked_project_id}）單價與分期金額！`);
    } else {
      safeToast(isCreating ? `✅ 已新增「${rec.name}」，可於下方繼續設定定期保養排程` : `✅ 已儲存「${rec.name}」`);
    }
  };

  // --------------------------------------------------------------------------
  // 設備關聯定期保養（共用 Annual_Routines・零重複提醒・PR #19 保護）
  // --------------------------------------------------------------------------
  window.astToggleAddRoutineForm = function(forceOpen) {
    assetState.showAddRoutineForm = typeof forceOpen === 'boolean' ? forceOpen : !assetState.showAddRoutineForm;
    if (assetState.showAddRoutineForm) assetState.showBindExisting = false;
    store.notifyChange();
  };

  window.astToggleBindExisting = function() {
    assetState.showBindExisting = !assetState.showBindExisting;
    if (assetState.showBindExisting) assetState.showAddRoutineForm = false;
    store.notifyChange();
  };

  window.astOnRoutineCycleChange = function(val) {
    assetState.rtnFormCycle = val || '每季';
    const wrap = document.getElementById('ast-rtn-rule-controls');
    if (wrap) wrap.innerHTML = renderInlineRuleControlsHtml(assetState.rtnFormCycle);
    window.astRefreshRoutinePreview();
  };

  window.astRefreshRoutinePreview = function() {
    const previewEl = document.getElementById('ast-rtn-preview');
    if (!previewEl) return;
    const { recurrence_type, due_rule } = buildRoutineRuleFromInlineControls();
    const leadDays = Math.max(1, Number(document.getElementById('ast-rtn-lead')?.value) || 14);
    const sim = domain.computeRoutineSchedule({
      recurrence_type,
      due_rule,
      lead_days: leadDays,
      last_done_cycle: ''
    });
    const dTxt = typeof sim?.diffDays === 'number'
      ? (sim.diffDays < 0 ? `逾期 ${Math.abs(sim.diffDays)} 天` : sim.diffDays === 0 ? '今日到期' : `剩 ${sim.diffDays} 天`)
      : '';
    previewEl.textContent = `📅 預覽下次應辦：${roc(sim?.dueDate, { withWeekday: true })}（期別 ${sim?.cycle || '-'}・${dTxt}・規則 ${due_rule}）`;
  };

  window.astSaveNewRoutine = async function(assetId) {
    const asset = getAssetsList().find(x => x.id === assetId);
    if (!asset) return;

    const title = (document.getElementById('ast-rtn-title')?.value || '').trim();
    if (!title) return safeToast('請輸入保養項目名稱');

    const { recurrence_type, due_rule } = buildRoutineRuleFromInlineControls();
    const leadDays = Math.max(1, Number(document.getElementById('ast-rtn-lead')?.value) || 14);
    const extraNote = (document.getElementById('ast-rtn-note')?.value || '').trim();

    const rtnId = store.nextId('Annual_Routines', 'routine_id', 'RTN', 3);
    const rec = {
      routine_id: rtnId,
      title,
      category: '設備定期保養',
      recurrence_type,
      due_rule,
      lead_days: leadDays,
      portal_url: '',
      linked_template_id: '',
      last_done_cycle: '',
      last_done_date: '',
      checklist_json: '[]',
      note: ensureAssetTagInNote(extraNote || `放置地點：${asset.location || '校內'}`, asset.id),
      linked_asset_id: asset.id,
      is_active: true
    };

    assetState.showAddRoutineForm = false;
    await store.upsert('Annual_Routines', rec, 'routine_id');

    store.pushUndo(`已新增保養排程「${title}」`, async () => {
      const d = store.getData();
      const arr = (d.tables && d.tables.Annual_Routines) || [];
      const hit = arr.find(x => x.routine_id === rtnId);
      if (hit) hit.is_deleted = true;
      store.notifyChange();
      if (typeof pushToCloud === 'function') {
        await pushToCloud({ action: 'softDelete', table: 'Annual_Routines', id: rtnId });
      }
    });

    safeToast(`✅ 已新增保養排程「${title}」（已同步寫入例行事務表）`);
  };

  window.astBindExistingRoutine = async function(assetId) {
    const rtnId = document.getElementById('ast-bind-rtn-sel')?.value || '';
    if (!rtnId) return safeToast('請選擇要綁定的例行事務');
    const r = store.getTable('Annual_Routines').find(x => x.routine_id === rtnId);
    if (!r) return;

    const prevNote = r.note || '';
    const prevLinked = r.linked_asset_id || '';
    const updated = {
      ...r,
      linked_asset_id: assetId,
      note: ensureAssetTagInNote(prevNote, assetId)
    };
    assetState.showBindExisting = false;
    await store.upsert('Annual_Routines', updated, 'routine_id');

    store.pushUndo(`已將「${r.title}」綁定至此設備`, async () => {
      await store.upsert('Annual_Routines', { ...updated, linked_asset_id: prevLinked, note: prevNote }, 'routine_id');
    });
    safeToast(`🔗 已綁定既有例行「${r.title}」`);
  };

  window.astUnlinkRoutine = async function(routineId) {
    const r = store.getTable('Annual_Routines').find(x => x.routine_id === routineId);
    if (!r) return;
    const prevSnapshot = { ...r };
    const updated = {
      ...r,
      linked_asset_id: '',
      note: stripAssetTagFromNote(r.note || '')
    };
    await store.upsert('Annual_Routines', updated, 'routine_id');
    store.pushUndo(`已解除「${r.title}」與設備的關聯（例行項目仍保留）`, async () => {
      await store.upsert('Annual_Routines', prevSnapshot, 'routine_id');
    });
  };

  window.astDeleteLinkedRoutine = async function(routineId) {
    const r = store.getTable('Annual_Routines').find(x => x.routine_id === routineId);
    if (!r) return;
    await store.softDelete('Annual_Routines', routineId, 'routine_id', r.title);
  };

  window.astCompleteRoutine = async function(routineId, cycle, btnEl) {
    if (btnEl) getFx().celebrateCheck(btnEl);
    await domain.markRoutineDone(routineId, cycle);
  };

  window.astJumpToRoutineTab = function(routineId) {
    if (typeof selectSplitRoutine === 'function') {
      if (typeof switchTab === 'function') switchTab('routines');
      selectSplitRoutine(routineId);
      return;
    }
    if (typeof switchTab === 'function') switchTab('routines');
  };

  // --------------------------------------------------------------------------
  // 右欄渲染：設備／耗材屬性編輯 ＋ 🛠️ 關聯定期保養排程專區
  // --------------------------------------------------------------------------
  function renderAssetDetailPaneHtml(cur, projs) {
    const isCreating = assetState.mode === 'CREATE' || !cur;
    const target = isCreating ? null : cur;
    const linkedProj = target?.linked_project_id
      ? projs.find(p => p.project_id === target.linked_project_id)
      : null;

    // 可供綁定的未關聯例行事務（方便綁定既有例行，零重複建檔）
    const unlinkedRoutines = target
      ? store.getTable('Annual_Routines').filter(r => r.is_active !== false && !extractLinkedAssetId(r))
      : [];

    // 預設新增保養預覽計算
    const defaultRtnTitle = target
      ? `${target.name} — ${/飲水機/.test(target.name) ? '定期保養／濾心檢測' : /電梯|昇降/.test(target.name) ? '每月專業維護保養' : '定期保養檢修'}`
      : '';
    const initPreviewType = assetState.rtnFormCycle === '半年' ? '每學期' : assetState.rtnFormCycle;
    const initPreviewRule = assetState.rtnFormCycle === '每月'
      ? 'D-15'
      : assetState.rtnFormCycle === '每季'
      ? 'Q-END-15'
      : assetState.rtnFormCycle === '半年'
      ? '03-15,09-15'
      : '09-15';
    const initSim = domain.computeRoutineSchedule({
      recurrence_type: initPreviewType,
      due_rule: initPreviewRule,
      lead_days: 14,
      last_done_cycle: ''
    });
    const initDiffTxt = typeof initSim?.diffDays === 'number'
      ? (initSim.diffDays < 0 ? `逾期 ${Math.abs(initSim.diffDays)} 天` : initSim.diffDays === 0 ? '今日到期' : `剩 ${initSim.diffDays} 天`)
      : '';

    return `
      <div class="panel-hd" style="flex-wrap:wrap;gap:6px">
        <h3 style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          ${isCreating ? '＋ 新增設備履歷或庶務耗材' : `${target.kind === '設備履歷' ? '🔧' : '🧻'} ${h(target.name)}`}
        </h3>
        <div style="display:inline-flex;gap:6px;align-items:center;flex-shrink:0">
          ${isCreating && getAssetsList().length
            ? `<button type="button" class="btn-xs" onclick="astSelectAsset('${h(getAssetsList()[0].id)}')">← 返回清單項目</button>`
            : ''}
          ${!isCreating
            ? `<button type="button" class="btn-xs" style="color:var(--status-danger,#DC2626)" title="刪除此項目（支援 8 秒復原）" onclick="astDeleteItem('${h(target.id)}')">🗑️ 刪除</button>`
            : ''}
        </div>
      </div>

      <div class="ast-detail-scroll">
        <!-- 上半部：設備／耗材基本屬性編輯與快速加減庫存 -->
        <div class="ast-section-box">
          ${!isCreating ? `
            <div class="ast-qty-bar ${target.isLow ? 'is-low' : ''}">
              <div>
                <div style="font-size:12.5px;font-weight:700;color:var(--text-muted,#57534E)">
                  ${target.kind === '設備履歷' ? '目前列管台數／數量' : `目前庫存量（安全水位：${target.safety_qty} ${h(target.unit)}）`}
                </div>
                <div class="ast-qty-big">
                  ${target.qty} ${h(target.unit)}
                  ${target.isLow ? '<span class="tag tag-red" style="margin-left:6px;vertical-align:middle">⚠️ 低於安全庫存・建議請購</span>' : ''}
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                <button type="button" class="btn-sm" onclick="astAdjustQty('${h(target.id)}', -1)">－1 ${h(target.unit)}</button>
                <button type="button" class="btn-sm btn-primary" onclick="astAdjustQty('${h(target.id)}', 1)">＋1 ${h(target.unit)}</button>
                ${target.linked_project_id && typeof openProjectDetail === 'function'
                  ? `<button type="button" class="btn-sm" onclick="openProjectDetail('${h(target.linked_project_id)}')">🔗 維護契約 ↗</button>`
                  : ''}
              </div>
            </div>
            ${target.kind === '設備履歷' && target.linked_project_id ? `
              <div style="font-size:13px;color:var(--brand-primary,#7C4A21);background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);border-radius:8px;padding:6px 10px;margin-bottom:10px">
                🔗 已連動標案 <strong>${h(target.linked_project_id)}</strong>${linkedProj ? `（${h(domain.smartTitle(linkedProj.project_name).cleanTitle)}）` : ''}：設備報廢或增購時請留意同步檢討各期維護金額。
              </div>
            ` : ''}
          ` : ''}

          <div class="form-grid">
            <div class="field">
              <label>項目類別</label>
              <select id="ast-f-kind">
                <option value="設備履歷" ${(!target || target.kind === '設備履歷') ? 'selected' : ''}>🔧 設備履歷（維護契約／定期保養）</option>
                <option value="庶務耗材" ${target?.kind === '庶務耗材' ? 'selected' : ''}>🧻 庶務耗材（安全庫存預警）</option>
              </select>
            </div>
            <div class="field">
              <label>計量單位</label>
              <input id="ast-f-unit" type="text" value="${h(target?.unit || '台')}" placeholder="台 / 座 / 箱 / 組">
            </div>
            <div class="field full">
              <label>設備或耗材名稱 *</label>
              <input id="ast-f-name" type="text" value="${h(target?.name || '')}" placeholder="例：走廊冰溫熱飲水機、公廁環保捲筒衛生紙">
            </div>
            <div class="field">
              <label>目前盤點數量</label>
              <input id="ast-f-qty" type="number" min="0" value="${h(target?.qty ?? 1)}">
            </div>
            <div class="field">
              <label>安全庫存水位（耗材低於預警）</label>
              <input id="ast-f-safe" type="number" min="0" value="${h(target?.safety_qty ?? 2)}">
            </div>
            <div class="field">
              <label>放置地點／棟別樓層</label>
              <input id="ast-f-loc" type="text" value="${h(target?.location || '')}" placeholder="例：北棟 1F～3F、總務處儲藏室">
            </div>
            <div class="field">
              <label>連動維護保養標案（選填）</label>
              <select id="ast-f-proj">
                <option value="">— 無連動標案 —</option>
                ${projs.map(p => `<option value="${h(p.project_id)}" ${target?.linked_project_id === p.project_id ? 'selected' : ''}>${h(p.project_id)}｜${h(domain.smartTitle(p.project_name).cleanTitle)}</option>`).join('')}
              </select>
            </div>
            <div class="field full">
              <label>規格型號／採購與維運備註</label>
              <input id="ast-f-note" type="text" value="${h(target?.note || '')}" placeholder="例：每季更換 RO 濾心、建議優先採購環保標章品項">
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button type="button" class="btn-sm" onclick="typeof switchTab==='function' && switchTab('statutory-proc')">🧾 前往小額綠優採請購 →</button>
            <button type="button" class="btn-primary" onclick="astSaveForm()">💾 ${isCreating ? '建立項目' : '儲存基本屬性'}</button>
          </div>
        </div>

        <!-- 下半部：🛠️ 關聯定期保養排程（共用 Annual_Routines・零重複提醒） -->
        ${!isCreating ? `
          <div class="ast-section-box maint-zone">
            <div class="ast-sec-hd">
              <div>
                <h4 class="ast-sec-title">🛠️ 關聯定期保養排程（與例行事務同步）</h4>
                <div style="font-size:12.5px;color:var(--text-muted,#57534E);margin-top:2px">
                  直接寫入 <code>Annual_Routines</code> 統一排程，首頁「近期必辦」絕不重複跳卡
                </div>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                ${unlinkedRoutines.length ? `
                  <button type="button" class="btn-xs" onclick="astToggleBindExisting()">
                    ${assetState.showBindExisting ? '收合綁定' : '🔗 綁定既有例行'}
                  </button>
                ` : ''}
                <button type="button" class="btn-sm ${assetState.showAddRoutineForm ? '' : 'btn-primary'}"
                        onclick="astToggleAddRoutineForm()">
                  ${assetState.showAddRoutineForm ? '✕ 取消新增' : '＋ 新增保養項目'}
                </button>
              </div>
            </div>

            ${assetState.showBindExisting ? `
              <div class="ast-maint-inline-form">
                <div style="font-size:13.5px;font-weight:800;color:var(--brand-primary,#7C4A21)">🔗 選擇既有例行事務綁定至此設備（免重複新增）</div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  <select id="ast-bind-rtn-sel" style="flex:1;min-width:200px">
                    ${unlinkedRoutines.map(r => `<option value="${h(r.routine_id)}">${h(r.title)}（${h(r.recurrence_type || '定期')}）</option>`).join('')}
                  </select>
                  <button type="button" class="btn-sm btn-primary" onclick="astBindExistingRoutine('${h(target.id)}')">確認綁定</button>
                </div>
              </div>
            ` : ''}

            ${assetState.showAddRoutineForm ? `
              <div class="ast-maint-inline-form">
                <div style="font-size:14px;font-weight:800;color:var(--brand-primary,#7C4A21)">➕ 新增定期保養排程（儲存後附 8 秒復原）</div>
                <div class="form-grid">
                  <div class="field full">
                    <label>保養項目名稱 *</label>
                    <input id="ast-rtn-title" type="text" value="${h(defaultRtnTitle)}" placeholder="例：全校飲水機 — 定期保養／濾心檢測">
                  </div>
                  <div class="field">
                    <label>保養週期</label>
                    <select id="ast-rtn-cycle" onchange="astOnRoutineCycleChange(this.value)">
                      <option value="每月" ${assetState.rtnFormCycle === '每月' ? 'selected' : ''}>每月</option>
                      <option value="每季" ${assetState.rtnFormCycle === '每季' ? 'selected' : ''}>每季</option>
                      <option value="半年" ${assetState.rtnFormCycle === '半年' ? 'selected' : ''}>半年</option>
                      <option value="每年" ${assetState.rtnFormCycle === '每年' ? 'selected' : ''}>每年</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>提前提醒天數</label>
                    <input id="ast-rtn-lead" type="number" min="1" max="90" value="14" oninput="astRefreshRoutinePreview()">
                  </div>
                  <div class="field full">
                    <label>應辦日規則</label>
                    <div class="ast-rule-row" id="ast-rtn-rule-controls">
                      ${renderInlineRuleControlsHtml(assetState.rtnFormCycle)}
                    </div>
                  </div>
                  <div class="field full">
                    <label>保養檢核重點／廠商備註（選填，系統將自動附掛 [設備:${h(target.id)}] 標記）</label>
                    <input id="ast-rtn-note" type="text" value="" placeholder="例：留存水質檢驗合格報告並簽認保養單">
                  </div>
                </div>
                <div class="ast-preview-strip" id="ast-rtn-preview">
                  📅 預覽下次應辦：${h(roc(initSim?.dueDate, { withWeekday: true }))}（期別 ${h(initSim?.cycle || '-')}・${h(initDiffTxt)}・規則 ${h(initPreviewRule)}）
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px">
                  <button type="button" class="btn-sm" onclick="astToggleAddRoutineForm(false)">取消</button>
                  <button type="button" class="btn-sm btn-primary" onclick="astSaveNewRoutine('${h(target.id)}')">💾 儲存保養排程</button>
                </div>
              </div>
            ` : ''}

            <div class="ast-maint-list">
              ${target.linkedMaint.length ? target.linkedMaint.map(({ r, sch }) => {
                const d = sch?.diffDays;
                const isPaused = r.is_active === false;
                const isOver = !isPaused && typeof d === 'number' && d < 0;
                const isSoon = !isPaused && typeof d === 'number' && d >= 0 && d <= Math.max(Number(r.lead_days) || 14, 14);
                const statusTagCls = isPaused ? 'tag-gray' : isOver ? 'tag-red' : isSoon ? 'tag-amber' : 'tag-green';
                const statusTxt = isPaused
                  ? '⏸️ 已停用'
                  : typeof d !== 'number'
                  ? '待計算'
                  : d < 0
                  ? `🔴 逾期 ${Math.abs(d)} 天`
                  : d === 0
                  ? '🔴 今日應辦'
                  : `剩 ${d} 天`;
                const cleanNote = stripAssetTagFromNote(r.note || '');

                return `
                  <div class="ast-maint-card ${isOver ? 'is-overdue' : isSoon ? 'is-soon' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                      <div style="min-width:0;flex:1 1 auto">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                          <span class="tag ${statusTagCls} num-mono">${h(statusTxt)}</span>
                          <span class="tag tag-blue">${h(formatRoutineCycleBadge(r))}</span>
                          <span style="font-size:12.5px;color:var(--text-muted,#57534E)">${h(formatRoutineRuleDesc(r))}</span>
                        </div>
                        <div style="font-size:15px;font-weight:800;color:var(--text-primary,#1C1917);margin-top:4px">${h(r.title)}</div>
                      </div>
                      <div style="display:flex;gap:5px;align-items:center;flex-shrink:0">
                        ${!isPaused ? `
                          <button type="button" class="btn-xs btn-primary"
                                  onclick="astCompleteRoutine('${h(r.routine_id)}','${h(sch?.cycle || '')}',this)">
                            ✓ 本期完成
                          </button>
                        ` : ''}
                        <button type="button" class="btn-xs" title="前往例行與續約頁檢視" onclick="astJumpToRoutineTab('${h(r.routine_id)}')">🔁 例行頁</button>
                        <button type="button" class="btn-xs" title="解除與此設備之綁定（保留例行項目）" onclick="astUnlinkRoutine('${h(r.routine_id)}')">⛓️‍💥</button>
                        <button type="button" class="btn-xs" style="color:var(--status-danger,#DC2626)" title="刪除此保養排程（支援 8 秒復原）" onclick="astDeleteLinkedRoutine('${h(r.routine_id)}')">🗑️</button>
                      </div>
                    </div>

                    <div class="num-mono" style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--text-secondary,#44403C)">
                      <span>本期期別：<strong>${h(sch?.cycle || '-')}</strong></span>
                      <span>下次應辦：<strong>${h(roc(sch?.dueDate, { withWeekday: true }))}</strong></span>
                      <span>上次完成：${h(r.last_done_cycle ? `${r.last_done_cycle}${r.last_done_date ? `（${roc(r.last_done_date)}）` : ''}` : '尚無紀錄')}</span>
                    </div>
                    ${cleanNote ? `<div style="font-size:12.5px;color:var(--text-muted,#57534E)">📝 ${h(cleanNote)}</div>` : ''}
                  </div>
                `;
              }).join('') : `
                <div style="padding:12px;border-radius:8px;background:var(--bg-surface,#FFFFFF);border:1px dashed var(--border-strong,#D6CBB9);text-align:center;font-size:13.5px;color:var(--text-muted,#57534E)">
                  尚未設定此設備的定期保養排程。點擊右上角「<strong>＋ 新增保養項目</strong>」即可建立每月／每季／半年／每年保養提醒，並與「例行與續約」自動雙向同步！
                </div>
              `}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderAssetInvView(container) {
    injectAssetsV2Styles();
    const enriched = buildEnrichedAssets();
    const hasSamples = enriched.some(a => a.is_sample);
    const lowStock = enriched.filter(a => a.isLow);
    const maintDueList = enriched.filter(a => a.isMaintDue);
    const shown = filterEnrichedAssets(enriched);

    if (assetState.mode !== 'CREATE') {
      const stillExists = enriched.some(a => a.id === assetState.selectedId);
      if (!stillExists) {
        assetState.selectedId = (shown[0] && shown[0].id) || (enriched[0] && enriched[0].id) || '';
      }
    }
    const cur = assetState.mode === 'CREATE'
      ? null
      : (enriched.find(a => a.id === assetState.selectedId) || shown[0] || enriched[0] || null);
    if (cur && assetState.mode !== 'CREATE') assetState.selectedId = cur.id;

    const projs = store.getTable('Projects').filter(p => !['已結案', '廢標撤案'].includes(p.status));

    container.innerHTML = `
      <div class="ga-split-shell" id="ast-module-root">
        <div class="vb-top-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span style="font-size:18px;font-weight:800;color:var(--brand-primary,#7C4A21)">📦 設備履歷與耗材安全庫存工作台</span>
            <span class="tag tag-blue num-mono">列管 ${enriched.length} 項</span>
            ${lowStock.length
              ? `<span class="tag tag-amber num-mono">⚠️ 待補貨 ${lowStock.length} 項</span>`
              : '<span class="tag tag-green">🟢 耗材充足</span>'}
            ${maintDueList.length
              ? `<span class="tag tag-amber num-mono">🗓️ 待保養 ${maintDueList.length} 項</span>`
              : ''}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            ${hasSamples ? `<button type="button" class="btn-xs" onclick="astClearAllSamples()">🧹 一鍵清空預設範例</button>` : ''}
            <button type="button" class="btn-sm btn-primary" onclick="astStartCreate()">＋ 新增設備／耗材</button>
          </div>
        </div>

        <div class="ast-split-grid">
          <!-- 左欄 Master：即時關鍵字搜尋 ＋ 5 大分類籤 ＋ 設備耗材卡片清單 -->
          <section class="panel ga-pane">
            <div class="ast-search-toolbar">
              <div class="ast-search-row">
                <input id="ast-search-input" class="ast-search-input" type="search"
                       value="${h(assetState.keyword)}"
                       placeholder="🔍 搜尋設備名稱、放置地點、規格或保養關鍵字..."
                       oncompositionstart="astOnSearchCompStart()"
                       oncompositionend="astOnSearchCompEnd(this)"
                       oninput="astOnSearchInput(this.value)">
                <button id="ast-search-clear-btn" type="button" class="btn-xs"
                        style="display:${assetState.keyword ? 'inline-flex' : 'none'}"
                        onclick="astClearSearch()">清除</button>
              </div>
              <div id="ast-tabs-wrap">
                ${renderMasterTabsHtml(enriched)}
              </div>
            </div>
            <div class="ga-pane-scroll">
              <div class="ast-card-list" id="ast-master-list-wrap">
                ${renderMasterCardsHtml(shown, enriched, cur ? cur.id : '')}
              </div>
            </div>
          </section>

          <!-- 右欄 Detail：基本屬性快速編輯 ＋ 關聯定期保養排程（共用 Annual_Routines） -->
          <section class="panel ga-pane">
            ${renderAssetDetailPaneHtml(cur, projs)}
          </section>
        </div>
      </div>
    `;
  }

  registry.registerModule({
    id: 'asset-inv',
    title: '設備與耗材',
    navGroup: 'assets',
    icon: '📦',
    version: 'v2.3',
    getSummaryTile() {
      const enriched = buildEnrichedAssets();
      const lowStock = enriched.filter(a => a.isLow);
      const zeroStock = lowStock.filter(a => Number(a.qty) === 0);
      const maintOver = enriched.filter(a => a.isMaintOverdue);
      const maintSoon = enriched.filter(a => a.isMaintDue && !a.isMaintOverdue);
      const redCount = zeroStock.length + maintOver.length;
      const amberCount = (lowStock.length - zeroStock.length) + maintSoon.length;
      return {
        id: 'asset-inv',
        icon: '📦',
        title: '設備與耗材',
        kpi: `${enriched.length}`,
        unit: '項列管清冊',
        tone: redCount > 0 ? 'red' : amberCount > 0 ? 'amber' : 'teal',
        redCount,
        amberCount,
        subText: lowStock.length || maintOver.length || maintSoon.length
          ? `待補貨 ${lowStock.length}｜近期保養 ${maintOver.length + maintSoon.length}`
          : '庫存與設備排程正常'
      };
    },
    // ★ 嚴格遵守零重複提醒規範：
    //   設備關聯之定期保養已直接寫入 Annual_Routines，由核心例行引擎統一輸出至首頁「近期必辦」，
    //   此處 getAlerts() 僅輸出「庶務耗材低於安全庫存」提醒，確保戰情首頁絕不重複出現兩張卡！
    getAlerts(_data, today) {
      const tdy = today || domain.todayIso();
      const lowSupplies = getAssetsList().filter(
        a => a.kind === '庶務耗材' && Number(a.qty) <= Number(a.safety_qty || 0)
      );
      return lowSupplies.map(a => {
        const qtyNum = Number(a.qty) || 0;
        const safeNum = Number(a.safety_qty) || 0;
        const isOut = qtyNum <= 0;
        return {
          level: isOut ? 'red' : 'amber',
          badge: isOut ? '耗材缺貨' : '耗材補貨',
          title: `${a.name}（庫存剩 ${qtyNum} ${a.unit}／安全水位 ${safeNum} ${a.unit}）`,
          dueDate: isOut ? tdy : addDaysIso(tdy, 14),
          actionHint: isOut
            ? `放置於${a.location || '儲藏室'}之耗材已用罄，請優先辦理小額綠採／優採補貨`
            : `低於安全庫存水位，建議併入小額綠色採購或優先採購請購`,
          action: () => {
            assetState.selectedId = a.id;
            assetState.filter = 'LOW';
            assetState.mode = 'DETAIL';
            if (typeof switchTab === 'function') switchTab('asset-inv');
          }
        };
      });
    },
    renderView: renderAssetInvView
  });

  window.GA_ASSETS_V2 = {
    openDocCopilotModal: window.openDocCopilotModal,
    getMergedDocTemplates,
    buildDocDraftText,
    buildSafetyCards,
    safTriggerEmergencyPurchase: window.safTriggerEmergencyPurchase,
    safTriggerOver150kProject: window.safTriggerOver150kProject,
    openAssetBillingSyncModal,
    astConfirmBillingSync: window.astConfirmBillingSync,
    astJumpToLinkedProject: window.astJumpToLinkedProject
  };

  if (window.GA_REGISTRY && typeof window.GA_REGISTRY.registerModule === 'function') {
    window.GA_REGISTRY.registerModule(
      'src/modules/assets-v2.js',
      'v2.4',
      '公文催辦助手（含domainRules與密等提醒）、法定安檢牆（含SAF-TYPHOON與搶修連動）與設備耗材工作台（含分期重算同步）'
    );
  }
})();
