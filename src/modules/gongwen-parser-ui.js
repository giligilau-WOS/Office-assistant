/**
 * ============================================================================
 * 總務行政戰情助理 v2 — 公文 PDF 本機解析工作台（Option A）
 * File: src/modules/gongwen-parser-ui.js
 *
 * 第三方核心引擎：
 * - parser.js：MIT License © cagoooo (tw-school-gongwen-autofill)
 * - pdf.min.js / pdf.worker.min.js：Apache-2.0 License (pdf.js)
 * 授權檔案：./vendor/gongwen-parser/LICENSE-MIT.txt、pdfjs-LICENSE.txt
 *
 * 隱私與效能承諾：
 * 1. 按需懶載入（僅於使用者切換至此分頁並丟入 PDF／貼文字解析時載入，不拖慢首頁）。
 * 2. 100% 瀏覽器本機解析，不傳任何雲端伺服器、不接外部 AI API。
 * ============================================================================
 */
(function initGongwenParserUI() {
  window.GA_V2 = window.GA_V2 || {};

  const PARSER_DIR = './vendor/gongwen-parser';
  let _depsPromise = null;

  const gwState = {
    loading: false,
    error: '',
    rawText: '',
    parsed: null,
    a11y: null,
    a11yHtml: '',
    calendar: null,
    emailDraft: null,
    attachments: [],
    mainFileName: '',
    viewMode: 'preview', // 'preview' | 'html'
    lastContainer: null
  };

  function h(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStoreData() {
    const store = window.GA_V2 && window.GA_V2.store;
    if (store && typeof store.getData === 'function') return store.getData();
    return (typeof appData !== 'undefined') ? appData : null;
  }

  function notify(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-gw-src="${src}"]`);
      if (existing) {
        if (existing.dataset.gwLoaded === '1') return resolve();
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error(`載入失敗：${src}`)), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.dataset.gwSrc = src;
      s.addEventListener('load', () => {
        s.dataset.gwLoaded = '1';
        resolve();
      }, { once: true });
      s.addEventListener('error', () => reject(new Error(`載入失敗：${src}`)), { once: true });
      document.head.appendChild(s);
    });
  }

  async function ensureParserDeps(needPdfJs) {
    if (needPdfJs && !window.pdfjsLib) {
      await loadScriptOnce(`${PARSER_DIR}/pdf.min.js`);
      if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PARSER_DIR}/pdf.worker.min.js`;
      }
    }
    if (!window.GongwenParser) {
      await loadScriptOnce(`${PARSER_DIR}/parser.js`);
    }
    if (!window.GongwenParser) throw new Error('GongwenParser 未能正確初始化');
  }

  function ensureLoaded(needPdfJs) {
    if (!_depsPromise || (needPdfJs && !window.pdfjsLib)) {
      _depsPromise = ensureParserDeps(needPdfJs).catch(err => {
        _depsPromise = null;
        throw err;
      });
    }
    return _depsPromise;
  }

  function buildFakePdfFromText(text) {
    const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    const items = lines.map((line, idx) => ({
      str: line,
      x: 80,
      y: 800 - idx * 16,
      w: Math.max(20, line.length * 10),
      h: 12
    }));
    return {
      pages: [{ page: 1, width: 600, height: Math.max(860, lines.length * 16 + 120), items, links: [] }]
    };
  }

  function finalizeParsedResult(parsed, fileName, attachments) {
    const P = window.GongwenParser;
    const links = [];
    const a11yHtml = P.buildHtml(parsed, { includeSubject: true, links }) || '';
    const a11y = P.checkA11y(a11yHtml);
    const meta = {
      docNo: parsed.docNo || '',
      subject: parsed.subject || '',
      date: parsed.date || '',
      speed: parsed.speed || '',
      agency: parsed.agency || ''
    };
    const calendar = P.buildCalendarUrl(parsed, meta);
    const keptNames = (attachments || []).map(a => a.suggested || a.orig);
    const emailDraft = P.buildEmailDraft(parsed, meta, keptNames, []);

    gwState.parsed = parsed;
    gwState.a11yHtml = a11yHtml;
    gwState.a11y = a11y;
    gwState.calendar = calendar;
    gwState.emailDraft = emailDraft;
    gwState.mainFileName = fileName || '';
    gwState.attachments = attachments || [];
    gwState.error = '';
  }

  async function handlePdfFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf'));
    if (!files.length) {
      gwState.error = '請選擇或拖放 .pdf 公文檔案';
      render(gwState.lastContainer);
      return;
    }
    gwState.loading = true;
    gwState.error = '';
    render(gwState.lastContainer);

    try {
      await ensureLoaded(true);
      const P = window.GongwenParser;

      let mainFile = files.find(f => P.isMainDocName(f.name));
      const parsedDocs = [];
      for (const f of files) {
        const buf = new Uint8Array(await f.arrayBuffer());
        const pdf = await P.readPdf(window.pdfjsLib, buf);
        parsedDocs.push({ file: f, pdf, looksMain: P.looksLikeGongwen(pdf) });
      }
      if (!mainFile) {
        const firstMain = parsedDocs.find(x => x.looksMain) || parsedDocs[0];
        mainFile = firstMain.file;
      }

      const mainEntry = parsedDocs.find(x => x.file === mainFile) || parsedDocs[0];
      const parsed = P.parseGongwen(mainEntry.pdf);
      const attachments = parsedDocs
        .filter(x => x !== mainEntry)
        .map((x, idx) => {
          const title = P.extractAttachmentTitle(x.pdf) || '';
          const suggested = title ? P.renameAttachment(x.file.name, title, idx + 1) : x.file.name;
          return { orig: x.file.name, title, suggested };
        });

      finalizeParsedResult(parsed, mainEntry.file.name, attachments);
      notify(`✅ 已本機解析公文：${parsed.subject ? parsed.subject.slice(0, 24) : mainEntry.file.name}`);
    } catch (err) {
      gwState.error = `解析失敗：${(err && err.message) ? err.message : err}`;
    } finally {
      gwState.loading = false;
      render(gwState.lastContainer);
    }
  }

  async function handlePlainTextParse() {
    const text = String(gwState.rawText || '').trim();
    if (!text) {
      gwState.error = '請先貼上公文文字內容（或拖放 PDF 檔案）';
      render(gwState.lastContainer);
      return;
    }
    gwState.loading = true;
    gwState.error = '';
    render(gwState.lastContainer);

    try {
      await ensureLoaded(false);
      const P = window.GongwenParser;
      const fakePdf = buildFakePdfFromText(text);
      const parsed = P.parseGongwen(fakePdf);
      finalizeParsedResult(parsed, '貼上文字解析', []);
      notify('✅ 已完成本機文字解析');
    } catch (err) {
      gwState.error = `解析失敗：${(err && err.message) ? err.message : err}`;
    } finally {
      gwState.loading = false;
      render(gwState.lastContainer);
    }
  }

  function convertToQuickMemo() {
    const g = gwState.parsed;
    if (!g) return notify('⚠️ 尚無已解析的公文');
    const d = getStoreData();
    if (!d || !d.tables) return notify('⚠️ 尚未初始化資料表，請稍後再試');
    if (!Array.isArray(d.tables.Quick_Memos)) d.tables.Quick_Memos = [];

    const speed = String(g.speed || '');
    const priority = /最速/.test(speed) ? '緊急' : (/速/.test(speed) ? '重要' : '一般');
    const lines = [
      g.subject ? g.subject : '（未擷取到主旨）',
      g.docNo ? `文號：${g.docNo}` : '',
      g.agency ? `來文機關：${g.agency}` : '',
      gwState.calendar && gwState.calendar.dateLabel ? `相關日期：${gwState.calendar.dateLabel}` : ''
    ].filter(Boolean);

    let dueDate = '';
    const calDate = gwState.calendar && gwState.calendar.url
      ? (gwState.calendar.url.match(/dates=(\d{4})(\d{2})(\d{2})/) || null)
      : null;
    if (calDate) dueDate = `${calDate[1]}-${calDate[2]}-${calDate[3]}`;

    const memoId = (typeof nextId === 'function')
      ? nextId('Quick_Memos', 'memo_id', 'MEM', 4)
      : `MEM-${String(Date.now()).slice(-4)}`;
    const rec = {
      memo_id: memoId,
      content: lines.join('\n'),
      source_tag: '公文解析',
      priority,
      remind_date: dueDate || (typeof todayStr === 'function' ? todayStr() : new Date().toISOString().slice(0, 10)),
      due_date: dueDate,
      is_done: false,
      done_date: '',
      converted_ref: g.docNo || '',
      updated_at: typeof nowStr === 'function' ? nowStr() : new Date().toISOString().slice(0, 19).replace('T', ' '),
      is_deleted: false
    };

    if (typeof upsertLocal === 'function') {
      upsertLocal('Quick_Memos', rec, 'memo_id');
    } else {
      d.tables.Quick_Memos.push(rec);
    }
    if (typeof pushToCloud === 'function') {
      try { pushToCloud({ action: 'upsert', table: 'Quick_Memos', record: rec }); } catch (_) {}
    }
    notify('✅ 已轉為交辦待辦（可至戰情總覽檢視）');
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      notify(okMsg || '📋 已複製到剪貼簿');
    } catch (_) {
      notify('⚠️ 無法自動複製，請手動選取複製');
    }
  }

  function renderHtml() {
    const g = gwState.parsed;
    const a11yOk = gwState.a11y && Array.isArray(gwState.a11y.issues) && gwState.a11y.issues.length === 0;
    const a11yIssues = (gwState.a11y && Array.isArray(gwState.a11y.issues)) ? gwState.a11y.issues : [];

    return `
      <div class="hb2-split-grid">
        <aside class="hb2-pane" aria-label="公文 PDF 匯入與貼上文字">
          <div class="hb2-pane-hd">
            <div class="hb2-pane-hd-row">
              <strong style="font-size:15.5px">📄 公文 PDF 本機解析</strong>
              <span class="hb2-badge is-ok">🔒 純本機零上傳</span>
            </div>
            <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.45">
              支援一般函、開會通知單與附件 PDF；解析完成可一鍵轉交辦待辦、加入 Google 日曆或複製無障礙公告 HTML。
            </div>
          </div>
          <div class="hb2-scroll" style="display:flex;flex-direction:column;gap:10px">
            <label id="gw-drop-zone" for="gw-file-input"
                   style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:18px 12px;border:2px dashed var(--border-strong,#D6CBB9);border-radius:10px;background:var(--bg-subtle,#FAF6F0);cursor:pointer;text-align:center">
              <span style="font-size:24px">📥</span>
              <strong style="font-size:14px;color:var(--text-primary)">拖放公文 PDF 至此（或點擊選檔）</strong>
              <span style="font-size:12px;color:var(--text-muted)">可同時選取本文 PDF ＋ 附件 PDF</span>
              <input id="gw-file-input" type="file" accept=".pdf,application/pdf" multiple style="display:none">
            </label>

            ${gwState.loading ? '<div class="hb2-badge is-warn" style="align-self:flex-start">⏳ 正在本機載入解析引擎與分析公文...</div>' : ''}
            ${gwState.error ? `<div style="padding:8px 10px;border-radius:8px;background:var(--status-danger-bg,#FEF2F2);border:1px solid var(--status-danger,#DC2626);color:var(--status-danger,#DC2626);font-size:13px">${h(gwState.error)}</div>` : ''}

            <div class="hb2-section-box" style="gap:6px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
                <strong style="font-size:13.5px">貼上公文純文字快速解析</strong>
                <button type="button" class="hb2-btn" style="padding:3px 9px;font-size:12px" data-gw-act="parse-text">解析文字</button>
              </div>
              <textarea id="gw-raw-text" class="hb2-textarea" rows="7" placeholder="可直接貼上公文系統複製之「主旨／文號／說明／開會時間／地點」文字...">${h(gwState.rawText)}</textarea>
            </div>

            <div style="font-size:12px;color:var(--text-muted);line-height:1.45;padding:2px 4px">
              引擎來源：MIT <a href="./vendor/gongwen-parser/LICENSE-MIT.txt" target="_blank" rel="noopener">tw-school-gongwen-autofill</a>（<code>parser.js</code>）與 Apache-2.0 <a href="./vendor/gongwen-parser/pdfjs-LICENSE.txt" target="_blank" rel="noopener">pdf.js</a>。
            </div>
          </div>
        </aside>

        <section class="hb2-pane" aria-label="解析結果與一鍵動作">
          <div class="hb2-scroll" style="display:flex;flex-direction:column;gap:10px">
            ${!g ? `
              <div class="hb2-section-box is-subtle" style="padding:28px 20px;text-align:center;gap:8px">
                <div style="font-size:32px">🗂️</div>
                <strong style="font-size:15.5px">尚未載入公文</strong>
                <div style="font-size:13.5px;color:var(--text-secondary)">請在左側拖放公文 PDF，或貼上公文文字後點選「解析文字」。</div>
              </div>
            ` : `
              <div class="hb2-section-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <span class="hb2-badge is-primary">${h(g.docType || '公文')}</span>
                    ${g.speed ? `<span class="hb2-badge ${/速/.test(g.speed) ? 'is-danger' : ''}">${h(g.speed)}</span>` : ''}
                    ${gwState.a11y ? `<span class="hb2-badge ${a11yOk ? 'is-ok' : 'is-warn'}">${a11yOk ? '♿ 無障礙通過' : `♿ ${a11yIssues.length} 項提醒`}</span>` : ''}
                    ${gwState.mainFileName ? `<span class="hb2-badge">${h(gwState.mainFileName)}</span>` : ''}
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="hb2-btn hb2-btn-primary" data-gw-act="to-memo">＋ 轉為交辦待辦</button>
                    ${gwState.calendar ? `<a class="hb2-btn" href="${h(gwState.calendar.url)}" target="_blank" rel="noopener">📅 加入 Google 日曆</a>` : ''}
                    ${gwState.emailDraft ? `<a class="hb2-btn" href="${h(gwState.emailDraft.gmailUrl)}" target="_blank" rel="noopener">✉ 轉寄 Gmail</a>` : ''}
                    <button type="button" class="hb2-btn" data-gw-act="copy-html">&lt;/&gt; 複製無障礙 HTML</button>
                    <button type="button" class="hb2-btn" data-gw-act="copy-plain">📋 複製純文字</button>
                  </div>
                </div>

                <table class="hb2-table">
                  <tbody>
                    <tr><th style="width:110px">來文機關</th><td>${h(g.agency || '—')}</td></tr>
                    <tr><th>發文字號</th><td class="tabular-nums">${h(g.docNo || '—')}</td></tr>
                    <tr><th>發文日期</th><td class="tabular-nums">${h(g.date || '—')}</td></tr>
                    <tr><th>主旨</th><td style="font-weight:700;line-height:1.45">${h(g.subject || '—')}</td></tr>
                    ${gwState.calendar ? `<tr><th>偵測行程</th><td>${h(gwState.calendar.dateLabel)}${gwState.calendar.location ? `・${h(gwState.calendar.location)}` : ''}</td></tr>` : ''}
                  </tbody>
                </table>
              </div>

              ${gwState.attachments.length ? `
                <div class="hb2-section-box">
                  <h4 class="hb2-section-hd" style="margin:0">📎 附件語意命名建議（${gwState.attachments.length} 份）</h4>
                  <table class="hb2-table">
                    <thead><tr><th>原檔名</th><th>建議無障礙語意檔名</th></tr></thead>
                    <tbody>
                      ${gwState.attachments.map(a => `
                        <tr>
                          <td>${h(a.orig)}</td>
                          <td style="font-weight:700;color:var(--brand-primary)">${h(a.suggested)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              ` : ''}

              ${a11yIssues.length ? `
                <div class="hb2-section-box is-warn">
                  <h4 class="hb2-section-hd" style="margin:0">♿ 無障礙檢查提醒</h4>
                  <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5">
                    ${a11yIssues.map(it => `<li>${h(typeof it === 'string' ? it : (it.msg || it.message || JSON.stringify(it)))}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}

              <div class="hb2-section-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <h4 class="hb2-section-hd" style="margin:0">🌐 無障礙校網公告 HTML 輸出</h4>
                  <div style="display:flex;gap:4px">
                    <button type="button" class="hb2-filter-pill ${gwState.viewMode === 'preview' ? 'is-active' : ''}" data-gw-act="set-view" data-view="preview">預覽</button>
                    <button type="button" class="hb2-filter-pill ${gwState.viewMode === 'html' ? 'is-active' : ''}" data-gw-act="set-view" data-view="html">原始碼</button>
                  </div>
                </div>
                ${gwState.viewMode === 'html'
                  ? `<pre style="margin:0;padding:10px;border-radius:8px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);font-size:12.5px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere">${h(gwState.a11yHtml)}</pre>`
                  : `<div style="padding:10px 12px;border-radius:8px;background:var(--bg-subtle,#FAF6F0);border:1px solid var(--border-subtle,#E7DFD3);font-size:13.5px;line-height:1.55">${gwState.a11yHtml}</div>`}
              </div>
            `}
          </div>
        </section>
      </div>
    `;
  }

  function bindEvents(container) {
    if (!container) return;
    gwState.lastContainer = container;

    const fileInput = container.querySelector('#gw-file-input');
    if (fileInput && !fileInput.dataset.gwBound) {
      fileInput.dataset.gwBound = '1';
      fileInput.addEventListener('change', e => handlePdfFiles(e.target.files));
    }

    const dropZone = container.querySelector('#gw-drop-zone');
    if (dropZone && !dropZone.dataset.gwBound) {
      dropZone.dataset.gwBound = '1';
      dropZone.addEventListener('dragover', e => {
        e.preventDefault();
        dropZone.style.borderColor = 'var(--brand-primary, #7C4A21)';
      });
      dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = 'var(--border-strong, #D6CBB9)';
      });
      dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.style.borderColor = 'var(--border-strong, #D6CBB9)';
        if (e.dataTransfer && e.dataTransfer.files) handlePdfFiles(e.dataTransfer.files);
      });
    }

    const ta = container.querySelector('#gw-raw-text');
    if (ta && !ta.dataset.gwBound) {
      ta.dataset.gwBound = '1';
      ta.addEventListener('input', e => { gwState.rawText = e.target.value; });
    }
  }

  function handleAction(btn, container) {
    if (!btn) return false;
    const act = btn.dataset.gwAct;
    if (!act) return false;
    gwState.lastContainer = container;
    if (act === 'parse-text') {
      handlePlainTextParse();
    } else if (act === 'to-memo') {
      convertToQuickMemo();
    } else if (act === 'copy-html') {
      copyText(gwState.a11yHtml, '📋 已複製無障礙公告 HTML');
    } else if (act === 'copy-plain') {
      copyText((gwState.emailDraft && gwState.emailDraft.plainBody) || (gwState.parsed && gwState.parsed.subject) || '', '📋 已複製純文字摘要');
    } else if (act === 'set-view') {
      gwState.viewMode = btn.dataset.view === 'html' ? 'html' : 'preview';
      render(container);
    }
    return true;
  }

  function render(container) {
    if (!container) return;
    if (window.GA_V2 && window.GA_V2.handbook && typeof window.GA_V2.handbook.refresh === 'function') {
      window.GA_V2.handbook.refresh();
    }
  }

  async function parseFilesSilent(fileList) {
    const files = Array.from(fileList || []).filter(f => f && (/\.pdf$/i.test(f.name) || f.type === 'application/pdf'));
    if (!files.length) throw new Error('請選擇或拖放 .pdf 公文檔案');
    await ensureLoaded(true);
    const P = window.GongwenParser;
    let mainFile = files.find(f => P.isMainDocName(f.name));
    const parsedDocs = [];
    for (const f of files) {
      const buf = new Uint8Array(await f.arrayBuffer());
      const pdf = await P.readPdf(window.pdfjsLib, buf);
      parsedDocs.push({ file: f, pdf, looksMain: P.looksLikeGongwen(pdf) });
    }
    if (!mainFile) {
      const firstMain = parsedDocs.find(x => x.looksMain) || parsedDocs[0];
      mainFile = firstMain.file;
    }
    const mainEntry = parsedDocs.find(x => x.file === mainFile) || parsedDocs[0];
    const parsed = P.parseGongwen(mainEntry.pdf);
    const attachments = parsedDocs
      .filter(x => x !== mainEntry)
      .map((x, idx) => {
        const title = P.extractAttachmentTitle(x.pdf) || '';
        const suggested = title ? P.renameAttachment(x.file.name, title, idx + 1) : x.file.name;
        return { orig: x.file.name, title, suggested };
      });
    finalizeParsedResult(parsed, mainEntry.file.name, attachments);
    const speed = String(parsed.speed || '');
    const priority = /最速/.test(speed) ? '緊急' : (/速/.test(speed) ? '重要' : '一般');
    let dueDate = '';
    const calDate = gwState.calendar && gwState.calendar.url
      ? (gwState.calendar.url.match(/dates=(\d{4})(\d{2})(\d{2})/) || null)
      : null;
    if (calDate) dueDate = `${calDate[1]}-${calDate[2]}-${calDate[3]}`;
    const memoText = [
      parsed.subject ? parsed.subject : '（未擷取到主旨）',
      parsed.docNo ? `文號：${parsed.docNo}` : '',
      parsed.agency ? `來文機關：${parsed.agency}` : '',
      gwState.calendar && gwState.calendar.dateLabel ? `相關日期：${gwState.calendar.dateLabel}` : ''
    ].filter(Boolean).join('\n');
    return {
      parsed,
      memoText,
      dueDate,
      priority,
      calendar: gwState.calendar,
      a11yHtml: gwState.a11yHtml,
      emailDraft: gwState.emailDraft,
      fileName: mainEntry.file.name
    };
  }

  window.GA_V2.gongwenParser = {
    renderHtml,
    bindEvents,
    handleAction,
    handlePdfFiles,
    handlePlainTextParse,
    parseFilesSilent,
    convertToQuickMemo,
    copyHtml: () => copyText(gwState.a11yHtml, '📋 已複製無障礙公告 HTML'),
    getState: () => gwState
  };
})();
