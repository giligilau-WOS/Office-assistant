# Claude / Architecture AI Instructions

Before modifying any UI, CSS, layout, or JavaScript module in this repository, you **MUST** read and strictly comply with:

- **[UI_DESIGN_RULES.md](./UI_DESIGN_RULES.md)** — Mandatory Zero-Scroll Viewport Budget (`1280×620` to `1920×1080`), 2D Bento Dashboard & Master-Detail Sub-Page Layout Rules, Readability & ROC Date Standards (`>= 12px`, `formatSmartTitle`, `tabular-nums`), Clean Slot Registry Architecture (banning new `renderCurrentView` monkey-patch layers and hidden legacy DOM), Public Repo Privacy Rules, and Future Module Specifications (`F1`–`F8`).
- **[UX_AUDIT_REPORT.md](./UX_AUDIT_REPORT.md)** — Full audit baseline and refactoring roadmap.
- **[.agents/skills/school-general-affairs/SKILL.md](./.agents/skills/school-general-affairs/SKILL.md)** — Taiwan K-9 School General Affairs domain rules, 9 practice domains ↔ module mapping, and on-demand reference guides (`references/01..05`) backed by `data/ga-domain-rules.json` and `data/sop-handbook.json`.

Always run `node --check *.js` and `node --check src/**/*.js`, verify local `<script>` / `<link>` targets in `index.html`, pass `node tests/test-period-dedup.js` (PR #19 protection), run `runClaudeVerificationSuite()` and `verifyDesignRulesCompliance()` (`UI_DESIGN_RULES.md` §6) at `1366×650`, `1440×820`, and `1920×1080`, keep `<768px` mobile shell working, keep `tokens.css` / `ui-icons.js` at root and `campus-3d-simulations.js` / `campus-3d-assets/**` untouched, and confirm zero hardcoded PII or secrets before committing.
