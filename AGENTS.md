# Architecture & UI/UX Agent Instructions

All AI coding and architecture agents working in this repository **MUST** read and strictly follow:

1. **[UI_DESIGN_RULES.md](./UI_DESIGN_RULES.md)** — Authoritative UI/UX, Zero-Scroll Viewport Budget (`1280×620`+), Master-Detail Sub-Page Architecture, ROC Date & Readability Standards, Clean Slot Registry Architecture (no new monkey-patching or ghost DOM), Public Repository Privacy Rules, and Pre-Defined Contracts for Future Modules (`F1`–`F8`).
2. **[UX_AUDIT_REPORT.md](./UX_AUDIT_REPORT.md)** — Empirical viewport overflow diagnostics, frontend wrapper-chain debt analysis, readability findings, and phased refactoring roadmap.
3. **[.agents/skills/school-general-affairs/SKILL.md](./.agents/skills/school-general-affairs/SKILL.md)** — De-identified Taiwan K-9 School General Affairs domain rules, 9-domain ↔ module matrix, core redlines, and progressive-disclosure references (`references/01_procurement_and_redlines.md` .. `05_antigravity_swarm_revamp_guide.md`, paired with `data/ga-domain-rules.json` and `data/sop-handbook.json`).

## Mandatory Pre-Merge Checks
- Run `node --check *.js` and `node --check src/**/*.js` (plus `tests/*.js`) and verify all local `<script src="./...">` and `<link href="./...">` references in `index.html` exist.
- Run `verifyDesignRulesCompliance()` (defined in `UI_DESIGN_RULES.md` §6) in headless Chromium at `1366×650`, `1440×820`, and `1920×1080` to ensure zero outer scroll, zero ghost legacy DOM, minimum `12px` font size, and zero narrow-column single-line truncation; verify `<768px` mobile shell (`#ga-mobile-shell`) remains intact and PR #19 `isCycleDone` anti-loop tests pass (`node tests/test-period-dedup.js`).
- Keep `tokens.css` and `ui-icons.js` at repository root and leave `campus-3d-simulations.js` and `campus-3d-assets/**` untouched.
- Never hardcode school-specific personal data, vendor tax IDs, phone numbers, bank account numbers, policy numbers, real case IDs, `gasUrl`/`token`, or Google Sheet IDs into source files in this public repository.
