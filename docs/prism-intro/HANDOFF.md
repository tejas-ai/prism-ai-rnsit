# PRISM Intro Architecture & Handoff

## Overview
This document serves as the handoff and architectural reference for the PRISM AI 3D Intro screen revamp (`src/PrismIntroScreen.tsx`, `src/PrismThreeScene.tsx`, `src/prismOptics.ts`).

## Active Working Context
- **Branch**: `prism-intro-v2`
- **Specification**: `docs/prism-intro/MASTER.md`
- **Audit Baseline**: `docs/prism-intro-step0-audit.md`
- **Design & Storyboard**: `docs/prism-intro/DESIGN.md`
- **Status & Progress**: `docs/prism-intro/STATUS.md`
- **Test Contracts**: `docs/prism-intro/TEST-CONTRACTS.md`

## Inviolable Rules
1. **Protected Files**: Never edit, delete, or weaken existing tests (`tests/platform.spec.ts`, `tests/mobile-polish.spec.ts`, `tests/stabilization.spec.ts`, `tests/workflows.spec.ts`, `tests/prism-intro-screen.spec.ts`, `tests/backend.test.mjs`) or the automated intro test bypass in `src/main.tsx`.
2. **Architecture**: No routing, Express backend, or SQLite schema changes.
3. **User Flow**: Maintain the `onComplete` contract, `Skip intro` and `Enter PRISM AI` flows, reduced-motion bypass, and fallback poster.
4. **Git Hygiene**: Keep repository lightweight. Do NOT commit massive JSON traces (`*.trace.json`, `*-raw.json`) or redundant frame dumps.
5. **Quality Gates**: Every phase must pass `tsc -b`, `npm run build`, `npm test` (18/18), `node --test tests/prism-optics.test.mjs` (6/6), and all Playwright suites (30/30).

## Current Phase Roadmap
1. **Step 0**: Performance audit & baseline characterization (Done by Astra, `artifacts/intro-step0/`).
2. **Task 1**: Complete and revise `DESIGN.md` and storyboard (Committed in `3ed5a26`).
3. **Task 2 (Phase 1)**: Performance foundation & zero-churn WebGL pipeline (Committed in `a30d9fa`).
4. **Phase 1b**:
   - Long task attribution and elimination (target 0 long tasks after first paint).
   - Defer Home mounting/rendering until intro unmounts.
   - Poster first paint under 300 ms with inline CSS and modulepreload.
   - Checklist verification of MASTER.md A2-A9.
   - Elimination of THREE compilation warning in High tier.
   - Single reporting script `npm run intro:report` generating `artifacts/intro-phase1b/summary.md`.
5. **Phase 2**: Glass fidelity (Section B: studio render appearance, physical transmission, crisp bevels, realistic reflections).
6. **Phase 3**: Physics & interaction (Section C: Cauchy dispersion, Snell/Fresnel solver; Section D: pointer tilt & shift drag; Section E: optics HUD).
