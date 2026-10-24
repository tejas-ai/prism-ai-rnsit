# PRISM AI — Mobile UI fixes

This patch was prepared from the PRISM-AI-source.zip uploaded on 24 October 2026.

## Apply to the Windows project

1. Back up the current project or commit outstanding changes to Git first.
2. Extract `PRISM-AI-mobile-fix-patch.zip` into `D:\club website antigravity`, preserving relative directories and allowing overwrites for the listed source files only. If Codex/Antigravity has edited these files **after** the uploaded ZIP was created, compare changes and merge instead of overwriting.
3. Open a terminal in that project and run:
   `npm run check`
   `npm run build`
   `npm test`
   `npm run test:e2e`
4. Inspect mobile views at 320, 360, 390, 428, and 700px, plus desktop at 1440px.
5. Use your existing preview server/tunnel to review the resulting site. This patch does not change deployment credentials or the database.

## Implemented

- Refactored footer links into a shared source of truth, retaining desktop footer while adding compact accessible mobile native accordions. Removed giant redundant footer wordmark on mobile.
- Added mobile navigation accordions with a height-bounded, internally scrollable overlay, sticky close bar, and reduced search chrome. Search closes the navigation modal first.
- Tightened header actions and added a consistent anchor scroll offset for the sticky header.
- Added project carousel pagination, scroll snapping, next/previous controls, accessible labels and count on smartphones. Desktop card design is retained.
- Added `tests/mobile-polish.spec.ts` automated checks.
- Mobile-only CSS isolated in `src/mobile-polish.css`, imported last in `src/main.tsx`.

## Verification carried out here

- TypeScript `tsc -b` — PASS, 0 reported errors.
- PostCSS parsed the new stylesheet and existing major stylesheets successfully — PASS.
- Full Vite build and automated browser tests — NOT RUN TO COMPLETION. This Linux sandbox has Node 22 and the uploaded Windows node_modules; the native Linux Rollup optional dependency is absent. Run those tests on your Windows setup (Node >=24.14.0).
- No database migrations, backend changes, secrets, or user data included in this output.

## Privacy note

The original ZIP unexpectedly contained `node_modules`, `dist`, and `data/prism.sqlite-wal` despite the tar exclusions. These have NOT been copied into either output archive. Ensure the original uploaded ZIP is treated as private, and review ZIP creation exclusions before sharing it publicly.
