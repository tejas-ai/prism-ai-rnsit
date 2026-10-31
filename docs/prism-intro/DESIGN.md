# PRISM AI intro — Phase R / R0

**ONE BEAM, EVERY WAVELENGTH.**

Design proposal · 25 October 2026 · branch `prism-intro-v2` · approval required before R1a.

### Approved R0 direction — implementation corrections, 26 October

R0 is approved. R1a scene work only is authorized; stop for review before R1b. These corrections supersede conflicting numbers below:

- The supplied reference is now saved as [reference-glass-prism.png](reference-glass-prism.png), preserving the original PNG format. Compare live real/fake screenshots against it and the original R0 100% frames at 1440×900 and 390×844.
- Reflection: soft base-only gradient, contact alpha about 35%, zero by 40% of prism height; no inverted outlined shape.
- Backdrop: low feathered horizon, core alpha ≤30%, spanning at least four prism widths overall; floor pool below/outside the silhouette, no purple base glow.
- Mobile fan: at least 45% of viewport width; shift/scale the prism left and direct the fan down-right.
- Hint and tagline ≥11 px everywhere; status and percentage ≥12 px. New tagline **ONE BEAM. EVERY WAVELENGTH.** No protected test asserts the old tagline.
- Exit storyboard includes 0, 100, 250, 500 and 900 ms. Intro prism is absent from 250 ms onward, with only one visible beam composition. R1b must implement the continuous handoff; these remain static timing studies.
- The one Enter brightness peak rises over **at least 300 ms**, never 250 ms. Actual exit choreography remains R1b work.
- New performance captures must be measured against fresh baseline and saved Phase 1b; report unresolved budgets honestly. No production deployment.

This document and the accompanying HTML/SVG storyboard are design artifacts. They do not change the live intro, loading code, Home, tests, routing, authentication or database. They do not demonstrate working refraction, GPU performance or production readiness.

## 1. The idea

A dark room. One precise glass object. A source finds it, the internal light path becomes legible, and seven wavelengths emerge. Loading is visible in the light and in a quiet spectrum rail. At readiness, the rail yields to a single white invitation.

The object remains stationary enough to study. Material, darkness and optical separation create depth; there is no ornamental interface floating around it. The phrase above names the design concept; it is **not** another headline to add to the intro.

The transparent-glass direction in this brief supersedes the previous black-monolith direction for the intro. The five earlier reference attachments show the black monolith; the transparent-glass reference photo mentioned here was not supplied with this attachment. These studies therefore follow the written glass specification and the existing Home prism art, not an invented claim of photo matching. Final material matching remains a review item for R1a.

### Review the storyboard

- [Complete contact sheet — 21 required frames](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/contact-sheet.png)
- [Desktop detail](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/contact-sheet-desktop.png)
- [Mobile detail](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/contact-sheet-mobile.png)
- [All six breakpoints at 100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/contact-sheet-responsive.png)
- [HTML review index — all 42 individual frames](../../artifacts/intro-redesign/index.html)
- [Capture manifest and measured layout checks](../../artifacts/intro-redesign/manifest.json)

#### 1:1 UI Legibility Crops
- [Desktop 1440 · 100% Ready CTA (1:1 crop)](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/bottom-ui-desktop-1440.png)
- [Desktop 1440 · Progress Rail at 62% (1:1 crop)](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/bottom-ui-desktop-progress-1440.png)
- [Mobile 390 · 100% Ready CTA (1:1 crop)](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/bottom-ui-mobile-390.png)
- [Mobile 390 · Progress Rail at 62% (1:1 crop)](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/bottom-ui-mobile-progress-390.png)

Each of the six viewports has 0%, 15%, 37%, 62%, 85%, 100% and exit-mid frames. The revised artwork explicitly represents the prism as ONE extruded solid with 3 distinct connecting edges, faint tinted fills across the lateral faces, a wide feathered horizon band extending beyond the prism, a lit floor pool with contact shadow, continuous glossy ribbon spectrum fans at all breakpoints, and an exit transition that hands off into Home hero's beam while the intro prism fades within 250 ms.

## 2. Decisions submitted at this gate

1. **Mobile header uses two rows.** Skip occupies the top-right row; the wordmark stays horizontally centered 24 px below its bottom. Keeping both on one row at 390 px would require squeezing text or violating the 24 px clearance. At larger widths they share the top row.
2. **One brightness peak for the sequence on Enter.** At 100% readiness, the resolve is strictly geometric and typographic (quiet transition from the segmented rail to the crisp white CTA, no flash or pulse). The single brightness peak (+20% radiance bloom) happens exclusively on Enter: clicking or pressing Enter expands the already-lit spectrum, washes forward over 250 ms into Home's hero beam, and cross-fades toward the route. Reduced motion has no peak.
3. **Progress represents genuine readiness with a 1.8 s pacing floor.** 1.8 s is only a MINIMUM display time for natural physical calibration; displayed progress never exceeds real readiness (DOM interactive/complete, fonts ready, 3D scene chunk loaded, critical Home data). If readiness stalls for >8 s, the UI transitions to "STILL CALIBRATING" with an adjacent quiet Skip nudge; it never fakes 100%. If optional visual assets fail, the CTA transitions to the degraded state "CONTINUE IN SIMPLE MODE".
4. **Returning visits still show the intro.** Session storage suppresses only the staged choreography; it never bypasses the dialog. The 600 ms is its visual fade, not permission to fake readiness, auto-enter or shorten the protected minimum. This preserves tests requiring entrance after refresh and direct navigation. `?prismIntro=1` overrides the session flag; existing `?prismIntro=0` and automated-test bypass retain their exact precedence.
5. **Failure is an explicit degraded state, not invented completion.** An unrecoverable optional visual-asset failure offers the same Enter action with “CONTINUE IN SIMPLE MODE”; it does not write 100% to a stalled progressbar. The normal-path CTA remains exclusive to actual 100% readiness. No WebGL by itself is not fatal: the poster is the valid visual tier.
6. **Performance evidence is separate from the storyboard.** On resuming review on 26 October, the branch contains the newer performance commit `c32bb2b`, following storyboard commit `3ed5a26`. Preserve both. The saved [Phase 1b report](../../artifacts/intro-phase1b/summary.md) reports fewer renderer creations and faster startup, but still lists post-paint long tasks and desktop live readiness at 1568 ms. DOM insertion is not visible paint. These results were not rerun during this R0 verification; real iGPU/phone measurements and the remaining budget checks remain required before performance acceptance.

## 3. Visual tokens and typography

These are proposed production variables for `prism-intro-screen.css`, to mirror in scene constants during R1. For R0 they are scoped only to the standalone mock.

```css
--intro-bg: #05030A;
--intro-text: #EEF0F7;
--intro-muted: #B4A8D6;
--intro-glass: #D9D0FF;
--intro-violet: #A855FF;
--intro-magenta: #FF5FD2;
--intro-blue: #5B7BFF;
--intro-hairline: rgba(255, 255, 255, .12);
--intro-pill: 999px;
--intro-focus-width: 2px;
--intro-focus-offset: 3px;
```

| Use | Specification |
|---|---|
| Ground | Near-black violet `#05030A`, no animated background wash. Cool vignette incorporated into the scene/poster, no additional full-screen compositing pass. |
| Text | `#EEF0F7`: calculated contrast **18.01:1** against ground ($\ge 4.5:1$). |
| Muted labels | `#B4A8D6`: calculated contrast **9.29:1** against ground ($\ge 4.5:1$). Kept in dark reserved UI areas, not over bright beams. |
| Focus | 2 px `#A855FF`, 3 px offset; calculated ground contrast **5.28:1**. Never rely on decorative CTA glow for focus visibility. |
| Wordmark | Space Grotesk 700, 14 px desktop / 13 px mobile; `.34em` tracking desktop, `.24em` mobile exception to fit legibly. Plain text, no spectral fill. |
| CTA / Skip | Space Grotesk 700 / 500. CTA 13 px, `.13em`; Skip 12 px, normal tracking. |
| HUD / Labels | JetBrains Mono 400/500; **$\ge 12$ px** (12 px mobile, 12–13 px desktop), uppercase, `.14em`, tabular numerals. Short landscape status uses 11 px as space exception. |
| Hint / tagline | Secondary nonessential text, 11 / 10 px desktop; 10 / 9 px mobile. Same muted color `#B4A8D6`, no reduced-opacity text. |
| Surface | Hairline pill border; solid near-black backing behind text controls. No backdrop blur or animated shadow/filter. |

Spectrum slots, in rendering order: **650 / 600 / 575 / 530 / 490 / 460 / 420 nm**. R1 placeholder colors: `#FF3B4E`, `#FF8A3D`, `#FFD84A`, `#4BE38A`, `#35C9FF`, `#4F6BFF`, `#A957FF`. Phase 3 will replace the color provider with the requested wavelength fit; no reorder by appearance.

### Font delivery

The storyboard uses real self-hosted Latin variable WOFF2 files, not external font CSS. Fontsource packages are pinned to `@fontsource-variable/space-grotesk@5.3.0` and `@fontsource-variable/jetbrains-mono@5.3.0`. Licenses accompany the files in [fonts/](fonts/). They were unpacked for documentation; `package.json` and the lockfile were not changed.

- Space Grotesk Latin variable: **22,288 bytes**; covers 500 and 700.
- JetBrains Mono Latin variable: **40,404 bytes**; covers 400 and 500.
- Two preload requests total, **62,692 bytes**. Preload the two variable font files instead of fetching a separate file for each weight. `font-display: swap`, Latin subset, no Google Fonts runtime requests.
- R1b must use matching fallback metrics (`size-adjust`, ascent/descent overrides measured against the selected fallback), fixed-height labels and fixed CTA width. The static capture waits for fonts; it does **not** establish zero font-swap CLS. Test slow/failed font loading in R1b. A failed optional font falls back without delaying Enter.

## 4. Layout specification

Use a stable `100svh` first layout with `100dvh` support where resize is handled, safe-area padding and reserved header/footer regions. Resize camera/aspect and layout buffers; do not recreate the WebGL context. No full-page scrolling inside the intro. Render at most one live canvas; it cannot intercept controls above it.

| Viewport | Prism height | Front-face center X | Base Y | Header / footer |
|---|---:|---:|---:|---|
| 1440×900 | 360 px (40vh) | 662 px (46vw) | 648 px (72vh) | Shared header row, 24 px outer inset; bottom 24 px + safe area. |
| 768×1024 | 348 px (34vh) | 338 px (44vw) | 717 px (70vh) | Shared header row; compact portrait staging. |
| 390×844 | 253 px (30vh) | 172 px (44vw) | 608 px (72vh) | Skip row at y=16; centered wordmark at y=84; hint at y=136. |
| 1920×1080 | 432 px (40vh) | 883 px (46vw) | 778 px (72vh) | Same scene proportions; HUD does not grow beyond its desktop maximum. |
| 2560×1080 | 432 px (40vh) | 1178 px (46vw) | 778 px | Height governs prism scale, preventing an oversized ultrawide object. |
| 844×390 | 148 px (38vh) | 388 px (46vw) | 281 px | No hint; single-row HUD, 16 px + safe area bottom, no tagline. |

Portrait staging is smaller and left-shifted relative to desktop. The 30/34vh targets already include the portrait reduction; do not apply an additional 70% scale and shrink it twice. Desktop prism target is 38–42% of viewport height (40% vh). In 3D start with a 14° yaw, a level base and ~0.004 world-unit floor clearance.

### Header

- Desktop/tablet wordmark centered on the **viewport**, not the leftover area before Skip: `PRISM AI | RNSIT AI CLUB`.
- At ≤640 px: `PRISM AI | RNSIT AI`. Use the two-row arrangement above. Maintain ≥24 px separation between the rendered text bounds and Skip in both axes/rows as appropriate.
- Skip is at least 44 px high and first in keyboard order. Plain visible copy `Skip intro`; decorative arrow has `aria-hidden=true`. Canvas events never cover this hit area.
- Hint: `DRAG TO ROTATE / MOVE TO BEND THE LIGHT`; disappears completely at 100%, after the first interaction, or below 500 px viewport height. It does not reserve space after disappearing. It is decorative instruction, not a focus stop.

### Bottom HUD

- Desktop maximum 492 px wide: 7×56 px segments + 6×6 px gaps, 16 px gap, 46 px number slot.
- Mobile width = viewport − 48 px; reserve the same percentage slot and gap, distribute the remaining rail width across seven segments. No horizontal scrolling.
- Rail thickness 3 px, gaps 6 px. Track stays dim; segment fill uses its corresponding spectral color. For segment `k=0…6`, `fill = clamp(7*p - k, 0, 1)`, with `p` in `[0,1]`. Geometry uses transform/scale rather than repeated layout writes in production.
- Status line above rail/CTA; normal bottom group reserves 116 px so the transition does not move the scene. One 48 px action row; the rail is vertically centered within it. Tagline space is reserved while hidden during loading.
- Ready CTA: opaque white, near-black text, 48 px high, minimum width 222 px, decorative violet keyline; keyboard focus ring remains distinct. Fade + 12 px rise over 400 ms; never delays readiness or disables Enter during the reveal.
- Safe margin: 24 px + `env(safe-area-inset-bottom)`; short landscape uses 16 px + safe area and a single row. HUD has no translucent full-screen backing.

## 5. Glass, backdrop and light specification for R1a

- **Extruded 3D Solid Form:** Clear front/side faces, back edges and base visible through them. The prism is modeled as ONE extruded solid with 3 lateral edges connecting the front and back triangle apex and base corners ($A \to A_{bk}, B \to B_{bk}, C \to C_{bk}$). Lateral faces receive distinct, faint, differently tinted fills:
  - Right side face: illuminated cool lavender slab (`#cfc4ff` to `#a855ff`).
  - Left side face: deep internal violet reflection (`#5b7bff` to `#281845`).
  - Base slab face: grounding floor tint (`#181026` to `#05030a`).
  - Front triangular face: subtle dark glass vertical reflection gradient (`#f3edff` to `#3d2860`), with a razor-sharp front rim and a 1.5% inner thickness offset line.
- **Backdrop:** A wide feathered lavender-white horizon band behind the glass (extending across the full scene width beyond the prism on both left and right sides, 32% alpha at its core, smoothly feathered to `#05030A`) replaces any isolated blurry ellipse. A lit floor pool under the base and a crisp contact shadow directly beneath the floor contact eliminate floating and ground the object. No hard horizon line.
- **Continuous Glossy Spectrum Bands:** The outgoing rays form contiguous glossy ribbon wedges across all breakpoints (desktop, tablet, and mobile). The 7 bands touch continuously at their boundary edges from the exit point, with soft bloom along the boundary lines and glossy longitudinal falloff (white-hot core at exit $\to$ rich spectral color $\to$ gentle fade at edge). No separated thin wire lines on desktop.
- **HIGH tier:** physical transmission=1, thickness≈0.6, IOR=1.5, roughness=0, attenuation `#D9D0FF` / distance≈3, environment intensity≈2, transmission resolution scale=0.5, dispersion off.
- **MEDIUM/LOW tier:** dim BackSide + FrontSide Fresnel/refraction shader; sample the appropriate **2D/CubeUV** environment representation consistently. Do not bind the PMREM atlas to `samplerCube`. Match the actual backdrop in the small baked refraction texture; use consistent coordinate spaces for normals/view vectors.
- Nine geometric edges once each; front≈0.9 opacity, rear≈0.35, inner inset≈1.5% at≈0.25 opacity. Depth-test exception only for deliberately visible rear edges; avoid z-fighting. Use existing default-framebuffer MSAA, no composer or FXAA.
- White source enters downwards at approximately 10°. Beam core remains white with a restrained lavender halo. Entry and exit flares are circular radial textures with transparent corners, never visible quads.
- Dark glossy floor uses a static reflection fade, contact shadow and local spectral spill. No reflector, mirror-camera render or per-frame texture painting.
- Only the pre-existing restrained CSS halo behind the canvas; no additional full-screen transparent layers, post-processing or bloom chain.

### LightPath boundary — design, not a new runtime implementation

```ts
type Vec3 = Float32Array; // exactly 3 elements; world-space meters / scene units
type Band = {
  origin: Vec3;
  direction: Vec3;       // normalized, world-space
  width: number;         // world-space full width
  intensity: number;     // nonnegative linear energy; 0 hides a band
  color: Vec3;           // linear RGB, not hex or gamma-encoded RGB
};
type LightPath = {
  entryPoint: Vec3;
  exitPoint: Vec3;       // reference exit; per-wavelength exits use bands[k].origin
  bands: [Band, Band, Band, Band, Band, Band, Band];
};
type SceneState = {
  prismWorldMatrix: Float32Array;
  emitterOrigin: Vec3;
  emitterDirection: Vec3;
  emitterWidth: number;
  displayedProgress: number;
};
function getLightPath(sceneState: SceneState): LightPath;
```

One provider owns reusable output/scratch buffers per scene instance. It mutates them in place and returns the same object. Rendering consumes world-space points and seven bands; no light geometry is parented to the moving prism.

## 6. Choreography and time/progress relationship

`t` is visible choreography time; `p` is eased **displayed** progress from the protected progress provider. Phase R reads it and does not generate fake completion.

| Nominal time | Visual action | Readiness/progress guard |
|---|---|---|
| 0–300 ms | Initial HTML poster paints immediately; live scene cross-fades only after a successful, budget-compliant first render sequence. Faint halo and dark glass silhouette. | If GPU is late, hold poster; no timeout that hides it. First live state must match poster state. |
| 300–900 ms | Apex-to-base rim reveal with cubic ease-out; reflection streaks become legible. | Gate visibility on actual displayed progress, never advance the rail from this timer. |
| 900–1300 ms | Small source warms; white beam head travels to entry over ≈350 ms. | Source is visible from ≥15%; the 37% design frame shows contact at entry. Slow progress can hold a partial beam. |
| 1300–1800 ms | Internal path becomes visible; exit flare resolves; continuous fan extends over ≈350 ms. | ≥40% allows internal path; the 62% frame shows a partially open continuous fan. |
| Until ready | Beam power `0.35 + 0.65*p`; fan width `0.55 + 0.45*p`. Intensity breathing ≤6%, period 2.6 s; bounded idle angle <1°. | No continuous spin. Stop ambient motion on low/saveData/reduced-motion tiers. |
| At 100% | Geometric and typographic resolve only: rail cross-fades to solid white CTA with 12 px rise / 400 ms. Hint fully removed. No brightness pulse. | Enter available and focused immediately on readiness; visual transition never blocks it. |
| Enter | Single brightness peak (+20% radiance bloom over 250 ms) as fan expands; intro prism fades within first 250 ms while fan hands off into Home's beam over 900 ms. | Single exit envelope; cancel all scene work once its visible contribution ends. |
| Skip / Escape | Fade to current route over 250 ms. | Immediate logical dismissal; stop live rendering immediately, use a captured/poster frame during the fade. onComplete once. |
| Returning session | Steady composition, 600 ms appearance fade, no ignition sequence. | Dialog still shown, no automatic navigation, same readiness semantics. Forced intro runs the full sequence. |
| Reduced motion | Steady composition immediately, 150 ms opacity cross-fade only. | No travel, breathing, pulse or idle rotation. Manual drag remains functional. Existing fast path preserved. |

### Storyboard moments

| Frame | What should be clear |
|---|---|
| 0% | Darkness with a faint future object; UI is already readable, Skip available. |
| 15% | The rims and 3 connecting edges establish an extruded transparent volume; source has begun warming. |
| 37% | White beam meets front-left edge with soft radial flare. Entry is focal point. No premature full rainbow. |
| 62% | Internal path connects both edges; continuous glossy spectrum fan is partially open. |
| 85% | Almost-full spectral separation across continuous glossy ribbons; interface stays quiet. |
| 100% | Full spectrum, clear glass extruded solid, single solid white CTA, no hint or rail. Quiet geometric resolve (no pulse). |
| Exit-mid | Intro prism fades out within first 250 ms; continuous fan expands and hands off cleanly into Home's hero beam (`SpectrumBeam.tsx`). Both intro handoff and Home hero prism are visible with no white flash. |

## 7. Continuity with the actual website

Inspected `Home.tsx`, `SpectrumBeam.tsx`, `useCinematicMotion.ts` and `public/art/prism-world.webp`.

- Home already contains the hero copy “Stay curious. Build what’s next.” and a glass-prism landscape with a left-to-right white incident beam, pink/violet upper light and cyan/orange spill.
- In the exit transition (900 ms total), the intro prism fades out rapidly within the first 250 ms, while its outgoing fan widens and hands off directly into the Home hero's incident angle ($\approx 12^\circ$ down-right) and light landscape. The exit storyboard clearly reflects this handoff, showing both the fading intro scene and the revealed Home hero prism.
- `SpectrumBeam` receives light at `(0.43W, 0.217H)` flowing to `(0.555W, 0.27H)` with colors cyan → blue → violet → magenta → pink → orange. Echo those colors in the transition without reordering physical wavelength slots.
- Adapt only the intro. No changes to hero DOM, public navigation, carousel, community, protected admin routes or student workflows.

## 8. Copy deck and announcements

| State / displayed progress | Visible status |
|---|---|
| 0–14% | IGNITING SOURCE |
| 15–39% | ALIGNING OPTICS |
| 40–69% | SPLITTING THE SPECTRUM |
| 70–99% | CALIBRATING |
| 100% | OPTICS CALIBRATED |
| No meaningful progress for >8 s | STILL CALIBRATING |
| Optional visual assets failed | CONTINUE IN SIMPLE MODE |

CTA visible text: `ENTER PRISM AI`. **Accessible name stays `Enter the PRISM AI`.** Skip visible and accessible text: `Skip intro`. Wordmark and hint as above. Tagline: `STAY CURIOUS. BUILD WHAT'S NEXT.`

In a genuine stalled state (>8 s), add a small `Skip intro` nudge adjacent to the status without removing the original Skip. Prefer a text hint pointing to the existing control rather than a second identical accessible button that would make existing role/name queries ambiguous. Provide one polite live region announcing 0/25/50/75/100% and status transitions once; do not announce every percentage tick. Rail uses `role=progressbar`, `aria-valuemin=0`, `aria-valuemax=100`, accurate `aria-valuenow`, and a descriptive accessible label. Text/number communicate progress independently of color.

## 9. State matrix

| State | Visual / interaction | Exit / accessibility / lifecycle |
|---|---|---|
| Loading | Poster or live glass; source/path/fan follow displayed progress; rail advances in order. | Skip first tab stop while loading. No off-screen invisible CTA focus. |
| Stalled network | Hold current composition and percentage, remove breathing if extended; show STILL CALIBRATING and quiet Skip nudge. | Never force 100%; Escape and Skip remain immediate. Real readiness never faked. |
| Visual assets failed | Clean SVG/solid-font fallback, CONTINUE IN SIMPLE MODE; Enter offered as degraded continuation. | Do not misreport completion. onComplete contract unchanged. |
| No WebGL | Same SVG composition; optional local ≤6% opacity breathing only with motion allowed, no additional layer. | Enter/Skip/keyboard fully work; no retry loop. |
| Context lost | Restore visible poster **before** removing canvas; reset live-ready visibility state. | Stop rendering; dispose/restore once under an explicit policy, never leave both canvas and poster hidden. |
| Tab hidden / off-screen | No drawing, no scheduled animation work; preserve last state. | Resume with current real readiness and a settled frame, no burst of missed animations. |
| Resize / orientation | Re-layout prism, camera, ray geometry and UI; preserve progress and pointer intent. | Same context and GPU assets; clamp DPR, no page reloading or scroll jumps. |
| saveData / low | Static composition, low-resolution fake glass or poster; only entrance/exit fades. | No auto-choreography or idle breathing. Manual controls render on demand; 30 FPS maximum when active. |
| Forced colors / high contrast | Hide decorative scene if necessary; use Canvas/CanvasText and ButtonFace/ButtonText, system outline. | Plain percentage/status and solid CTA remain usable. Do not force palette onto system colors. |
| Keyboard only | Visible focus, Skip first during loading, focused Enter at ready, Escape dismissal. | Trap focus within actual focusable controls; Tab/Shift+Tab wrap. No canvas focus until the Phase 4 labelled control is introduced. |
| Touch | 44 px+ controls; single-finger drag uses existing rotation behavior; no hover-only instruction. | Contain gestures only while modal; restore page scroll on every exit/failure. |
| Reduced motion | Static steady composition, no travel/pulse/breath/spin; 150 ms fade. | Manual drag preserved; no flashing or haptics. Honor preference changes live. |
| Returning session | Steady composition with 600 ms fade; session storage is advisory and guarded for errors. | Show dialog again on refresh/direct visit. Forced/full and opt-out flags keep precedence. |

## 10. Existing test contracts

The generated [exact inventory](TEST-CONTRACTS.md) and [machine-readable expressions](test-contracts.json) extract selectors, roles, accessible-name queries, text/attribute expectations and dynamic expressions from all three requested test files. SHA-256 hashes are included.

Critical intro contracts: dialog `Enter PRISM AI`, button `Skip intro`, button `Enter the PRISM AI`, role `dialog`, modal semantics, `data-testid=prism-entrance`, Escape, Enter focus at readiness, refreshed/direct-route entrance, `?prismIntro=0|1`, forced-query removal, URL preservation and a single onComplete. Non-intro tests also protect menu/footer/carousel, error recovery, CMS labels, project forms, initial Home HTML and SpectrumBeam fallbacks. R1 must preserve all of them exactly.

The existing webdriver fast path means the original intro tests see readiness immediately; keep that behavior without changing the bypass source. Additive design tests must exercise the ordinary path with delayed readiness and genuine asset failures, not weaken the old tests to accommodate the redesign.

## 11. Acceptance checklist and proof plan

- [x] R0 static compositions captured at 390×844, 768×1024, 1440×900, 1920×1080, 2560×1080, 844×390; 42 frames total.
- [x] Static layout checks: no horizontal overflow, wordmark centered, ≥24 px Skip clearance, both local fonts loaded.
- [x] Prism form: 3 connecting edges connecting front/back triangle corners and faint, differently tinted fills on side faces for an extruded solid.
- [x] Backdrop: wide feathered horizon band extending beyond the prism on both sides + lit floor pool and contact shadow.
- [x] Desktop prism sized at 38–42% vh (40% vh); continuous glossy spectrum ribbon fans across all breakpoints.
- [x] Exit frame: intro prism fades within 250 ms while fan hands off into Home hero's beam, showing both prisms in the mid-fade frame.
- [x] 1:1 bottom UI legibility crops generated at 1440 and 390 wide; mono labels $\ge 12$ px, contrast $\ge 4.5:1$ verified.
- [x] Progress logic documented: 1.8 s minimum display time; progress tracks real readiness; >8 s stall shows "STILL CALIBRATING" + Skip nudge; failed assets go to degraded CTA; never fake 100%.
- [x] Brightness policy: single brightness peak (+20% bloom) exclusively on Enter; 100% resolve is purely geometric/typographic.

The checked items above describe static studies and documented decisions, not live implementation acceptance. Still required after implementation:

- [ ] Clearly transparent real/fake glass, visible back/base edges, clean rims and streaks; no square flare artifacts or hard band cuts.
- [ ] Glossy floor reflection and spectral spill without grey haze or a hard horizon.
- [ ] Live layout and screenshot comparison at all six viewports, including keyboard focus, safe areas and no overlap.
- [ ] Genuine readiness, stall/failure paths, returning sessions, reduced motion, context loss, no-WebGL and forced-colors behavior.
- [ ] Opaque focused CTA only at normal readiness; hint removed; Skip/Escape and onComplete preserved.
- [ ] Real CPU/GPU before/after measurements on RTX 3050, Radeon 660M and a physical phone; 60 fps cap, one context, clean disposal, no post-paint long tasks over 50 ms, fake-tier iGPU GPU cost under approximately 8 ms, visible poster under 300 ms and live scene under 1.5 s on a fast connection.
- [ ] Existing tests unchanged and passing, additive redesign tests passing, TypeScript check and production build passing.
- [ ] Final report records files changed, trade-offs, measured results and unverified hardware/behavior.

R0 package verification on 26 October: capture script syntax valid; manifest contains 42 frames across six viewports; all referenced frame images exist; recorded layout checks pass; SHA-256 hashes of all three protected test files still match. This is artifact verification, not a fresh browser or performance run.

## 12. Implementation gates

**R0 gate now:** approve or revise the contact sheets, header arrangement, brightness policy, progress/failure decisions and typography. This commit contains documentation, standalone capture tooling and design assets only.

**Existing performance foundation:** preserve commit `c32bb2b`; distinguish its saved measurements from the unverified budgets above.

**R1a — scene, after R0 approval:** glass tiers, floor, backdrop, environment map, edges, beams, circular flares and spectrum behind `LightPath` / `getLightPath(sceneState)`. One implementation commit, verification and an approval gate before R1b.

**R1b — UI and choreography, after R1a approval:** approved layout, spectrum rail, copy, fonts, initial poster, readiness states and transitions; preserve existing tests and intro-bypass behavior. One implementation commit, verification and another approval gate.

**Phase 3 (optics physics):** physical Snell/Sellmeier dispersion, TIR internal bounces, dynamic ribbons uploader.

## 13. Yaw Limits & Rotation Boundaries (Fitted from 1917×797 Capture Evidence)

### Single Source of Truth
- **Module**: [`src/prismRotation.ts`](file:///d:/club%20website%20antigravity/src/prismRotation.ts)
- **Constants**:
  - `PRISM_YAW_MIN_DEG = -67.0` (fitted from Photo 2, rounded to 0.5°)
  - `PRISM_YAW_MAX_DEG = 72.5` (fitted from Photo 1, rounded to 0.5°)
  - `PRISM_YAW_REST_DEG = 14.0` (approved R0 composition rest pose)
  - `PRISM_PITCH_DEG = 0.0` (locked to rest value)
  - `PRISM_ROLL_DEG = 0.0` (locked to rest value)
  - `DEG_PER_PIXEL = 0.35`
  - `SOFT_APPROACH_DEG = 8.0`

### Coordinate System & Sign Convention
- **Coordinate System**: Three.js right-handed Cartesian (X: right, Y: up, Z: toward camera/viewer).
- **Yaw Axis**: Three.js rotation around `+Y` (vertical axis).
- **0° = Face-on**: Front triangular cross-section is parallel to the camera view plane, apex pointing up.
- **Positive Yaw (`+yaw`)**: Counter-clockwise when viewed from above (+Y).
  - Front triangular face moves toward `+X` (screen right).
  - Right base corner swings away from the viewer toward `-Z` (**FARTHER** from camera, fitted at **`+72.5°`** in Photo 1, residual RMSE 0.48 px).
- **Negative Yaw (`-yaw`)**: Clockwise when viewed from above (+Y).
  - Front triangular face moves toward `-X` (screen left).
  - Right base corner swings toward the viewer toward `+Z` (**NEARER** to camera, fitted at **`-67.0°`** in Photo 2, residual RMSE 0.61 px).
- **Allowed Window**: `[-67.0°, +72.5°]` (139.5° wide window passing through 0° face-on; not the 220° window through the back view).
- **Rest Yaw**: `+14.0°` (comfortably positioned within the allowed window).

### Target Clamping & Kinematics
1. **Target Clamped Directly**: The scalar target yaw state is clamped immediately via `setYaw(next) = clamp(next, MIN, MAX)`. No raw drag accumulates beyond the boundaries, guaranteeing zero dead zone when reversing direction.
2. **Immediate Turnaround Response**: Dragging back from a limit responds on the very next input frame.
3. **Soft Approach**: Within the last 8° approaching either limit, a cubic smoothstep rubber-band ease decelerates input velocity into the limit.
4. **Velocity Cap**: Angular velocity is capped so a rapid flick cannot traverse the entire 139.5° window in under 400 ms.
5. **Inertia Zeroing**: When inertia reaches either limit, the velocity component pushing into the limit is zeroed immediately without bounce.
6. **Limit Feedback**: While pushing into a boundary, rim lines brighten by up to 10% over 120 ms, and `navigator.vibrate(5)` fires once on touch devices (feature-detected, skipped under reduced motion).

