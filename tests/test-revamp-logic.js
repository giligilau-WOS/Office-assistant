/**
 * Office-assistant P0-P2 Revamp Static & Data Integrity Verification Suite
 * Run: node tests/test-revamp-logic.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function readJsonNoBom(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  assert.ok(
    !(buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF),
    `UTF-8 BOM detected in ${relPath}`
  );
  return JSON.parse(buf.toString('utf8'));
}

function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

function walkDeliverables(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    if (ent.isDirectory()) {
      if (['.git', 'campus-3d-assets', 'node_modules'].includes(ent.name)) continue;
      if (rel === '.agents/teamwork' || rel.startsWith('.agents/teamwork/')) continue;
      walkDeliverables(full, out);
    } else {
      if (rel === 'PROJECT.md') continue;
      if (/\.(js|json|html|css|md|gs)$/i.test(ent.name)) out.push(rel);
    }
  }
  return out;
}

// 1. JSON data files integrity (no BOM, expected schema counts)
const rules = readJsonNoBom('data/ga-domain-rules.json');
assert.strictEqual(rules.monthly_rhythm.length, 12, 'ga-domain-rules.json monthly_rhythm must have 12 entries');
assert.strictEqual(rules.statutory_deadlines.length, 12, 'ga-domain-rules.json statutory_deadlines must have 12 entries');
assert.strictEqual(rules.quick_templates.length, 6, 'ga-domain-rules.json quick_templates must have 6 entries');
assert.strictEqual(rules.cross_module_rules.length, 6, 'ga-domain-rules.json cross_module_rules must have 6 entries');
assert.strictEqual(rules.annual_recurring_tasks.length, 11, 'ga-domain-rules.json annual_recurring_tasks must have 11 entries');
rules.annual_recurring_tasks.forEach(t => {
  assert.ok(t.id && t.title && t.recurrence_type && t.due_rule && t.schedule, `annual task missing field: ${JSON.stringify(t)}`);
});

const handbook = readJsonNoBom('data/sop-handbook.json');
assert.strictEqual(handbook.jp_modules.length, 21, 'sop-handbook.json jp_modules must have 21 entries');
assert.strictEqual(handbook.docs.length, 10, 'sop-handbook.json docs must have 10 entries');
const totalStages = handbook.docs.reduce((sum, d) => sum + ((d.stages && d.stages.length) || 0), 0);
assert.strictEqual(totalStages, 50, 'sop-handbook.json must contain 50 total stages');

// 2. Project-local GA Skill files exist
const skillFiles = [
  '.agents/skills/school-general-affairs/SKILL.md',
  '.agents/skills/school-general-affairs/references/01_procurement_and_redlines.md',
  '.agents/skills/school-general-affairs/references/02_official_docs_and_rhythm.md',
  '.agents/skills/school-general-affairs/references/03_routine_utilities_solar_safety.md',
  '.agents/skills/school-general-affairs/references/04_venues_repairs_disaster_env.md',
  '.agents/skills/school-general-affairs/references/05_antigravity_swarm_revamp_guide.md'
];
for (const sf of skillFiles) {
  assert.ok(fs.existsSync(path.join(ROOT, sf)), `Missing skill file: ${sf}`);
}

// 3. Zero-PII & clean architecture scan across deliverables
const files = walkDeliverables(ROOT);
const piiHits = [];
const htmlReplaceHits = [];
const rcvFiles = [];

const SCHOOL_PII_RE = new RegExp(['\\u6eaa\\u57d4', 'XI' + 'PU', 'xi' + 'pu_jhs'].join('|'), 'i');
for (const rel of files) {
  const txt = readText(rel);
  if (SCHOOL_PII_RE.test(txt)) piiHits.push(`${rel}: school_name`);
  if (/\b09\d{2}-\d{3}-\d{3}\b|\b09\d{8}\b/.test(txt)) piiHits.push(`${rel}: mobile_phone`);
  if (/spreadsheets\/d\/[a-zA-Z0-9_-]{30,}/.test(txt)) piiHits.push(`${rel}: gsheet_url`);

  if (rel.endsWith('.js')) {
    const clean = stripComments(txt);
    if (/(?:html|baseHtml)\.replace\s*\(/.test(clean)) {
      htmlReplaceHits.push(rel);
    }
    if (/\brenderCurrentView\s*=[^=]/.test(clean)) {
      rcvFiles.push(rel);
    }
  }
}

assert.deepStrictEqual(piiHits, [], `PII hits detected: ${piiHits.join('; ')}`);
assert.deepStrictEqual(htmlReplaceHits, [], `Legacy html.replace monkey-patches found: ${htmlReplaceHits.join(', ')}`);
assert.deepStrictEqual(rcvFiles, ['src/shell/app-shell.js'], `Expected single renderCurrentView assignment in src/shell/app-shell.js, got: ${rcvFiles.join(', ')}`);

// 4. Zero CSS !important in refactored JS modules, engines, app-shell, ops-module, campus-3d.html
const noImportantTargets = [
  'src/shell/app-shell.js',
  'ops-module.js',
  'campus-3d.html',
  ...fs.readdirSync(path.join(ROOT, 'src/modules')).filter(f => f.endsWith('.js')).map(f => `src/modules/${f}`),
  ...fs.readdirSync(path.join(ROOT, 'src/engines')).filter(f => f.endsWith('.js')).map(f => `src/engines/${f}`)
];
const impHits = [];
for (const rel of noImportantTargets) {
  const clean = stripComments(readText(rel));
  const matches = clean.match(/!important/g);
  if (matches) impHits.push(`${rel}: ${matches.length}`);
}
assert.deepStrictEqual(impHits, [], `CSS !important found in clean targets: ${impHits.join(', ')}`);

// 5. PR #19 isCycleDone anti-loop protection preserved
assert.ok(readText('src/shell/app-shell.js').includes('function isCycleDone('), 'isCycleDone missing in app-shell.js');
assert.ok(readText('src/core/domain-kit.js').includes('isCycleDone'), 'isCycleDone missing in domain-kit.js');
assert.ok(readText('index.html').includes('isCycleDone('), 'isCycleDone missing in index.html');

// 6. Local asset references in index.html & campus-3d.html exist
for (const htmlFile of ['index.html', 'campus-3d.html']) {
  const html = readText(htmlFile);
  const refs = [...html.matchAll(/<(?:script|link)\s+[^>]*?(?:src|href)="\.\/([^"?#]+)/g)].map(m => m[1]);
  const missing = refs.filter(r => !fs.existsSync(path.join(ROOT, r)));
  assert.deepStrictEqual(missing, [], `Missing local asset refs in ${htmlFile}: ${missing.join(', ')}`);
}

// 7. Required script load order: ui-icons.js before app-shell.js
const indexHtml = readText('index.html');
assert.ok(
  indexHtml.indexOf('./ui-icons.js') < indexHtml.indexOf('./src/shell/app-shell.js'),
  'ui-icons.js must load before src/shell/app-shell.js in index.html'
);

console.log('ALL REVAMP LOGIC & STATIC COMPLIANCE TESTS PASSED');
console.log(`- Scanned ${files.length} deliverable files`);
console.log(`- Rules: ${rules.monthly_rhythm.length} months, ${rules.statutory_deadlines.length} deadlines, ${rules.quick_templates.length} templates, ${rules.cross_module_rules.length} rules`);
console.log(`- Handbook: ${handbook.jp_modules.length} JP modules, ${handbook.docs.length} docs, ${totalStages} stages`);
