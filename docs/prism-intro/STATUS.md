# PRISM Intro Status

## Branch
`prism-intro-v2`

## Done
- Step 0 audit completed (`docs/prism-intro-step0-audit.md`), baseline evidence and performance traces captured in `artifacts/intro-step0/`.
- Initial design document created (`docs/prism-intro/DESIGN.md`).
- Test contract inventory and call extraction generated (`docs/prism-intro/test-contracts.json`, `docs/prism-intro/TEST-CONTRACTS.md`).
- Initial storyboard generator implemented (`scripts/capture-storyboard.mjs`).

## Not done
- **Task 1**: Complete and revise `DESIGN.md` and storyboard (in progress):
  1. Complete truncated sections of `DESIGN.md`.
  2. Prism form: show 3 edges connecting front and back triangle corners and faint, differently tinted fills on side faces for an extruded solid.
  3. Backdrop: replace blurry ellipse inside prism with wide feathered horizon band extending beyond prism on both sides + lit floor pool.
  4. Desktop: prism 38-42% viewport height; continuous glossy spectrum bands at every breakpoint.
  5. Exit: mid-fade frame shows intro prism fading within 250ms of 900ms transition and fan handing off into Home's hero beam (`SpectrumBeam.tsx`).
  6. Legibility: add 1:1 crops of bottom UI at 1440 and 390 wide; mono labels $\ge 12\text{px}$, contrast $\ge 4.5:1$.
  7. Progress logic: 1.8s minimum display time, never exceeding real readiness; $>8\text{s}$ stall shows "STILL CALIBRATING" + Skip nudge; failed assets go to degraded CTA; keep existing Playwright timeouts passing.
  8. Brightness: single peak on Enter; 100% resolve is geometric/typographic only (no pulse).
- **Task 2**: Phase 1 (performance foundation per MASTER.md Section A):
  - Zero-churn WebGL pipeline (renderer/scene/materials created once, progress fed via refs/CSS vars).
  - WebGL/shader error resolution on fake-glass texture binding (0 warnings).
  - Exact frame cap accumulator (60 fps on 144 Hz display, 30 fps on low tier).
  - Resource cleanup & leak verification (5 cycles).
  - Startup pipeline (poster $< 300\text{ms}$, modulepreload, `compileAsync`, cross-fade).
  - Post-processing removal, direct MSAA, resolution scaling, incident beam quad, CSS halo, baked env/shadow.
  - Performance measurement table & reporting.

## Decisions
- Protected files (`tests/`, `src/main.tsx`, backend, routes, database) must not be weakened or modified.
- Mobile header uses two rows with centered wordmark and $\ge 24\text{px}$ Skip clearance.
- Brightness peak occurs on Enter; 100% resolve is strictly geometric/typographic.
- Progress represents genuine browser readiness gated by 1.8s minimum display time; never fake 100%.

## Last session
- Step 0 audit and baseline measurements by Astra.

## Next
- Complete Task 1 docs and storyboard regenerations, commit Task 1.
- Complete Task 2 Phase 1 performance foundation, verify all tests and measurements, commit Task 2.
- Await user approval before R1.
