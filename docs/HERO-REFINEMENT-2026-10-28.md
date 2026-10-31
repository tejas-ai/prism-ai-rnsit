# Cinematic hero refinement — 28 October 2026

Refined the approved design on top of `50ec500`. Kept the sculpture asset, headline, colours, navigation, homepage sections, physics, backend and authentication.

## Findings and corrections

- **Sculpture overlap:** `object-position: 88%` cannot move a cover image horizontally when it already fills the available width. Applied a 16% horizontal translation on desktop and separate 25% tablet framing. Phones retain centred framing with the existing lower composition and text protection. Scale is unchanged; the torso and shoulders remain visible.
- **Glass navbar:** backdrop filtering was working, but a 60–72% dark gradient and heavy shadow obscured it. Reduced the tint to 32–44%, blur from 30px to 20px, and saturation from 220% to 150%. Kept one full-width surface with fine inset highlights and an opaque fallback for browsers without backdrop filtering. Actual scrolled captures show the pink headline and sculpture diffused behind the header. No opaque ancestor/compositing defect was found.
- **Lighting:** concentrated the broad violet wash around the repositioned sculpture. Corrected the mismatched `--hero-light-specular-y` / `--hero-specular-y` variable. Pointer interpolation still settles, rendering stops when out of view, resize updates the lighting, and changing reduced-motion preferences clears reactive overrides immediately.
- **Viewport fit:** removed the fixed 760px phone inner height and compacted padding/type only on short desktops. Used dynamic viewport height and safe-area-aware bottom placement. Tablet bottom items stack to avoid the assistant. Restored the existing compact floating assistant on mobile, where a legacy rule hid it; reserved space keeps it away from the badge.
- **Video lifecycle:** the reduced-motion test exposed an eager homepage MP4 request before preferences were read. Both prerender and initial React output now use the existing still. Video loads only after preferences allow it, switches source on phone/desktop breakpoint changes, pauses offscreen or in a hidden tab, and releases its source on cleanup. No new dependency or media asset.
- **Earlier intro request:** removed info, Skip and wallpaper controls plus the purple Enter ring. Enter and Escape still dismiss correctly. A neutral inset focus indicator remains.

## Verification

| Check | Result |
|---|---|
| Production build, including TypeScript | Pass |
| Backend tests | 18/18 pass |
| Full existing Playwright suite | 46 pass, 13 fail; failures investigated below |
| Final-build homepage HTML/hydration recheck | Pass |
| New desktop/phone interaction verification | Pass; zero page errors |
| External intro desktop/phone click/tap verification | Pass; zero page errors |
| Responsive captures | 12/12: no horizontal overflow, CTA clipping or badge/assistant collision |

Captured all required sizes: 320×640, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080 and 1440×720; intermediate widths 600, 900 and 1200. Each has before/after initial and scrolled PNGs in `artifacts/hero-refinement/`. Deterministic captures seek the actual sculpture video to two seconds. JSON records the geometry and browser errors.

At **320×640**, hero bottom changed from **828px to 640px**. At **1440×720**, it changed from **771.66px to 720px**. These fixes remove the unnecessary initial overflow rather than increase the hero height.

The independent interaction check exercises reduced motion with **zero MP4 requests**, live preference changes, offscreen pause/resume, pointer settling, mobile height changes (640/932/844), Search, menu, Ask PRISM, registration and My space. It also checks the authenticated header fits 320px. All account creation uses a disposable in-memory database.

### Existing test failures — not hidden or disabled

The full suite ran unchanged. Eleven failures require removed Skip, HUD or Pause buttons. The phone layout test assumes the first two buttons are the header controls and compares their horizontal positions with the brand; with only Enter remaining, that assumption is invalid. The thirteenth initially caught the eager homepage video request under reduced motion. That defect is fixed: its final-build recheck passes the zero-download assertion, then fails at its later click on the intentionally removed Skip button. No assertions were weakened and no tests were skipped.

Logs: `artifacts/hero-refinement/e2e-full.log` and `e2e-recheck.log`. Updating those obsolete control contracts is the remaining test-suite maintenance blocker. The earlier instruction to keep existing tests unmodified was retained.

## Visual evidence

| View | Before | After |
|---|---|---|
| Desktop | [1440×900](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/before/1440x900.png) | [1440×900](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/after/1440x900.png) |
| Phone | [390×844](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/before/390x844.png) | [390×844](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/after/390x844.png) |
| Short desktop | [1440×720](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/before/1440x720.png) | [1440×720](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/after/1440x720.png) |
| Scrolled glass | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/before/1440x900-scroll.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/hero-refinement/after/1440x900-scroll.png) |

## Files and limits

Homepage changes: `src/cinematic.css`, `src/workflows.css`, `src/useHeroLighting.ts`, `src/HeroVideoBackground.tsx`. Intro cleanup: `index.html`, `src/PrismIntroScreen.tsx`, `src/PrismVideoWallpaper.tsx`, `src/prism-intro-screen.css`. Reproducible checks: `scripts/verify-hero-refinement.mjs`, `scripts/verify-hero-interactions.mjs`.

Verification used Windows Chromium/Edge with mobile emulation, not physical iPhones or Safari. Safe-area rules are implemented but real device cutouts were not measured. No new FPS/LCP benchmark is claimed. The existing Three.js chunk warning remains (726KB uncompressed). No production deployment or persistent database modification was performed.
