# PRISM AI stabilization review

Review date: **25 October 2026**. Scope: route recovery, mobile artwork, content editing, project submission, performance and regression verification, plus the requested refinement of the mobile menu/footer/project cards. Existing mobile navigation/carousel functionality was preserved. No new club modules or external services were added.

Preview: [Open PRISM AI](https://strings-efficiency-vegetables-large.trycloudflare.com/). This temporary Cloudflare address requires the computer, D: drive and preview processes to remain available. It replaces the expired `overview-allen-capable-tcp` address.

## Findings and fixes

### Deep-link error fallback

An interrupted download of the shared `PlatformPages` module was reproduced in a clean Edge context by aborting the first request with `ERR_CONNECTION_CLOSED`. The previous build stayed on **“A small detour.”**, with `Failed to fetch dynamically imported module` in its console. All three reported URLs use that same lazy module, so they share this failure mechanism.

The loader now permits one automatic document reload per minute in the current tab for recognized module/network failures, retaining the requested URL. A persistent failure stops at the existing manual recovery screen. Programming errors are not retried; restricted browser storage also falls back safely. Existing atomic publication, retained hashed assets and plain-text 404 responses for missing assets remain intact. The current build keeps page CSS in the main stylesheet so a separate CSS preload failure cannot reject the lazy page import.

**Causality limit:** ordinary clean visits did not reproduce the originally reported failure consistently. The controlled interrupted-download failure is confirmed; the exact original external incident is not proven. Earlier tunnel logs contain QUIC connection timeouts and DNS resolver failures, which are consistent with intermittent transport problems but do not establish which request caused the reported fallback. The former tunnel later became unavailable when the workstation/drive was offline. Current application/server and browser evidence is linked below. An independent remote browser service could not run because its account had insufficient credits; the external HTTPS preview was tested from clean local browser contexts instead.

The initial persistent-outage test incorrectly assumed two network attempts meant two document loads. Its corrected assertion counts actual HTML navigation requests: initial visit plus one automatic reload, followed by a stable manual error screen.

### Mobile prism

Resizing a canvas clears its bitmap. The previous visibility/animation scheduling could leave that cleared canvas without an immediate replacement frame, particularly around reduced motion, restored pages and viewport changes. There was no visible artwork fallback if a canvas context was unavailable.

An inline SVG prism and spectrum now exist from the first render. The canvas becomes visible only after a successful paint. Visible resizes repaint immediately, offscreen canvas allocation waits until the artwork approaches the viewport, and context loss returns to the SVG. Page restoration, visibility changes, reduced motion and observer cleanup are covered by regression tests. Native scrolling, active-section illumination and direction reversal remain enabled.

### Admin content creation

All supported content collections now use labeled schema fields instead of a JSON drawer: text, URLs, numbers, selections, switches, native dates/date-times, newline lists and repeatable speaker/schedule rows. Scheduling clearly identifies the device timezone. Edited date-times are converted to UTC; unchanged original values and unexposed existing fields are preserved.

Validation covers event chronology, registration deadlines, publication/expiry order, timezone names and evidence for verified metrics. Chronology compares actual timestamps, including mixed explicit-offset/UTC records. Errors identify the problem and focus the relevant field. List input remains editable as typed and is normalized on save; it no longer strips separators while the administrator is typing.

### Project submission and mobile controls

The project introduction and form spacing are compacted. Publication/privacy guidance remains immediately before submission. Stacked field margins have been replaced with consistent spacing, retaining readable labels and full-size inputs. A real submission defect was also fixed: empty optional technology/team fields and trailing comma separators previously failed validation. These now become empty/clean arrays; invalid object entries remain rejected.

The existing mobile project carousel retains its small visual dots, but each now has a 44 × 44 pixel button area. This fixes the touch-target violation found in the latest mobile Lighthouse audit.

Following the supplied phone screenshots, the menu now has a concise heading, search, compact expandable destination groups and a club-guide action. The repeated promotional panel was removed. The footer keeps branding/institution details and grouped destinations, with the oversized wordmark and empty social-link placeholder removed. The public **Admin link is removed**; `/admin` remains protected and accessible directly. Project cards now occupy the full track width, avoiding a clipped neighboring card; artwork is more compact and decorative code captions no longer overflow. Swipe, next/previous controls, indicators and project links remain functional.

## Measured performance

The baseline was captured from the restored pre-stabilization production build on 24 October. Final measurements use the current compiled build, Lighthouse 13.5, headless Microsoft Edge, a disposable in-memory API, default simulated mobile throttling and the desktop preset. Final runs are sequential with no concurrent test/capture browsers. These are **local lab measurements**, not mobile field data or public-tunnel latency. The user-reported 3.14 seconds is separate from the remeasured baseline.

| Metric | Before mobile | After mobile (median of 3) | After desktop (median of 3) |
|---|---:|---:|---:|
| LCP | 2.968 s | **2.629 s** | 0.591 s |
| First Contentful Paint | 1.588 s | 1.088 s | 0.289 s |
| Total Blocking Time | 400 ms | 84 ms | 0 ms |
| Cumulative Layout Shift | 0.0013 | 0 | 0 |
| Performance score | 84 | 96 | 100 |
| Accessibility / best practices | 100 / 100 | 100 / 100 | 100 / 100 |

**The 2.5-second mobile LCP target is not met.** Final mobile LCP runs: 2.606 s, 2.728 s, 2.629 s. The median improves on the remeasured baseline by 11.4%, but remains 129 ms above the requested threshold. Further work should profile initial rendering on representative phones; this report does not claim a field performance guarantee.

[Raw comparison and build hash](../artifacts/stabilization/performance-comparison.json). Complete Lighthouse reports: [run 1](../artifacts/stabilization/final/performance-1/master-lighthouse-mobile.json), [run 2](../artifacts/stabilization/final/performance-2/master-lighthouse-mobile.json), [run 3](../artifacts/stabilization/final/performance-3/master-lighthouse-mobile.json).

Changes include build-time anonymous homepage rendering, matching inline homepage CSS, image/font resource hints, hydration after a paint opportunity, batched reveal geometry reads and deferred offscreen canvas initialization. The supplied artwork, image quality, fonts and animations remain. Desktop GSAP remains conditional on desktop/motion eligibility. The current unsplit stylesheet is retained for page-load resilience.

The temporary preview deliberately sends `noindex`; its SEO score of 66 reflects that setting. Accessibility and best-practices scores describe automated audits, not a complete manual accessibility certification. Total Blocking Time is a lab metric and is not field INP.

## Verification evidence

- Production build and TypeScript compilation: **passed**.
- Backend suite: **18/18 passed**, including authentication/cookies/origin enforcement, role and ownership boundaries, persistence, publication gates, project review, XP integrity and blank optional-list regression.
- Browser suite: **23/23 passed**. Coverage includes 20 routes at nine widths (320–1920 px), member/admin workflows, project review and XP reversal, native scrolling/keyboard/focus behavior, mobile menu/footer/carousel, six-surface automated accessibility, native editor dates and mixed-offset chronology, module recovery, permanent failure bounds, blocked CSS, canvas loss/resize/restoration/reduced motion and missing-canvas fallback.
- External HTTPS preview: **59 navigation checks passed across 20 routes**, using a fresh context per route. Direct visits and refreshes passed for all 20; actual internal links passed for the 19 public/gated destinations that expose them. `/admin` deliberately has no public navigation link after the requested removal. No unexpected browser errors, failed requests or HTTP errors were recorded. Analytics writes are suppressed in this read-only route sweep.
- **22 final page/editor screenshots**, plus the separate mobile menu/footer/card comparisons, captured without page exceptions. The controlled module-failure capture contains the intentionally injected network error and then successfully recovers.
- [Current server/tunnel log review](../artifacts/stabilization/final/server-log-review.json): no application stderr; tunnel connected successfully. This is a point-in-time check, not an uptime guarantee.

Public routes checked: `/`, `/about`, `/events`, `/events/agentic-ai-lab`, `/projects`, `/projects/campus-copilot`, `/projects/submit`, `/learn`, `/promptverse`, `/roadmaps`, `/community`, `/tools`, `/announcements`, `/recruitment`, `/news`, `/gallery`, `/playground`, `/leaderboard`, `/profile` and `/admin`. Gated routes are expected to show their signed-out screens; authenticated workflows are exercised separately against disposable records.

- [Public route console/network results](../artifacts/stabilization/final/clean-routes.json)
- [Backend regression log](../artifacts/stabilization/backend-tests-final.log)
- [Browser regression log](../artifacts/stabilization/browser-tests-final.log)
- [Before injected-failure evidence](../artifacts/stabilization/before/interrupted-module.json) and [after recovery evidence](../artifacts/stabilization/final/interrupted-module.json)
- [Screenshot manifest](../artifacts/stabilization/final/screenshots.json)
- [Read-only data integrity comparison](../artifacts/stabilization/data-integrity.json)

Private workflow tests and screenshots use isolated in-memory accounts, not the live club database. The live database passes SQLite `quick_check`; registrations, submissions, certificates and XP remain unchanged at zero in the aggregate comparison. It contains two member accounts versus one in the earlier backup; this pass did not delete or promote either account. No administrator is currently provisioned. Credentials and personal records were not exported into the report.

## Actual before-and-after screenshots

The before images are captured from the restored baseline, not mockups. After images are captured from the current application. Public pages use the preview; images labeled `qa` use disposable test records. Desktop captures are 1440 × 1000 and mobile captures are 390 × 844, with reduced motion for reproducible comparisons. Differences in editorial dates reflect the capture dates.

| View | Before | After |
|---|---|---|
| Mobile project submission | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/mobile-qa-project-submit.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/mobile-qa-project-submit.png) |
| Desktop content publication | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/desktop-qa-admin-publishing.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/desktop-qa-admin-publishing.png) |
| Mobile content publication | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/mobile-qa-admin-publishing.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/mobile-qa-admin-publishing.png) |
| Mobile prism | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/mobile-spectrum.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/mobile-spectrum.png) |
| Desktop homepage | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/desktop-home.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/desktop-home.png) |
| Interrupted module download | [Error fallback](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/before/interrupted-module.png) | [Recovered event page](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/interrupted-module.png) |

Additional editor evidence: [mobile date fields](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/mobile-qa-admin-event-fields.png), [full desktop event editor](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/final/desktop-qa-admin-event-full.png).

The additional screenshot-led refinement has its own same-viewport comparison:

| View | Before refinement | After refinement |
|---|---|---|
| Mobile menu | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-before/menu.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-after/menu.png) |
| Mobile footer | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-before/footer.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-after/footer.png) |
| Project cards | [Before](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-before/projects-second.png) | [After](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/stabilization/mobile-refinement-after/projects-second.png) |

## Remaining blockers and acceptance limits

1. **Mobile LCP acceptance:** see the measured result above; the target is 2.5 seconds or better. Do not interpret an improved overall performance score as proof that this individual threshold passed.
2. **Historical external failure attribution:** the original failing request/trace is unavailable. Controlled recovery is verified, but permanent transport availability cannot be supplied by a workstation tunnel.
3. **Production operations:** permanent Node hosting/persistent SQLite storage, domain, backup/restore operations and a real administrator account still need configuration. Admin UI verification used disposable credentials; no live administrator was silently created.
4. **Content and service dependencies:** official club content/media/achievement evidence and outgoing notification delivery are pending. Model-powered playground functions, public portfolios and the full recruitment portal remain future work.

The [current 21-requirement matrix](master-requirements-audit.md) records **4 completed, 13 partial, 3 future and 1 blocked**. Completed rows describe implemented software, not confirmation of official content or a production launch.
