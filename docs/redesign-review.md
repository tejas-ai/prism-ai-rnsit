# PRISM AI — cinematic redesign review

Reviewed locally on 19 October 2026. The working compiled preview is [http://127.0.0.1:3001/](http://127.0.0.1:3001/). Port 5173 is currently occupied by a separate application. This release has not been published to the older public Vercel site.

## Creative direction

The visual direction combines cinematic scale and staged discovery with friendly community language and clear actions. The website keeps its own PRISM identity: an original refracting glass prism, obsidian surfaces, sunset pink and cyan accents, lilac learning sections, and the supplied club and RNSIT logos.

Reference research used the official [GTA VI website](https://www.rockstargames.com/VI) and [Discord website](https://discord.com/). Both were inspected in desktop browser captures. An extended GTA VI capture completed the opening load and followed its artwork-to-trailer sequence. No reference-site artwork, characters, or proprietary assets were copied. The latest [Good Company design notes](good-company-design.md) explain the reference observations and their application to PRISM.

## Implementation

- Original AI-generated hero artwork with separate mobile framing, sized at about 139 KB desktop and 94 KB mobile. Both RNSIT logos are retained and their web assets total under 8 KB.
- Self-hosted Montserrat and Inter variable fonts, early font/image discovery, compressed static responses, and long-lived caching for hashed build assets.
- A full-height hero, readable editorial hierarchy, a short desktop pinned story, cursor-responsive perspective canvas, restrained reveals, and clear routes to events, projects, learning, and membership.
- GSAP imports are asynchronous and occur only on screens at least 1000 × 900 pixels with motion enabled. Native media-query listeners and scoped GSAP contexts clean up pins on route changes and viewport/preference changes. Mobile uses IntersectionObserver/CSS reveals without downloading GSAP; offscreen canvas drawing is deferred. Reduced-motion preferences disable decorative movement.
- Explore / Innovate / Impact discovery tabs, layered community destination cards, an asymmetric desktop event collection, native mobile card rails, and grouped navigation introduce more playful visual storytelling without adding forms to the homepage.
- Shared typography and controls across public, member, and admin surfaces. Decorative card borders were reduced; field boundaries and keyboard focus indicators remain visible.
- Fixed registration-state restoration, cancelled-registration display, community author/date fields, URL-based learning filters, modal stacking, accessible action names, and text contrast.
- Server fixes preserve password whitespace consistently, reject registration without a future confirmed start, validate event chronology, prevent incorrect subscription receipts, and avoid seeding examples into a new production database by default.

## Measured results

The production build and TypeScript checks pass. The backend integration suite passes all **9 tests** covering authentication, cookie/origin protections, role boundaries, registration capacity, mission XP review, community/application ownership, notification preferences, certificate prerequisites, validation, and SQLite persistence.

An automated axe scan of **22 surfaces** found **zero violations**: all 19 public/gated route states, the signup dialog, the club guide, and mobile navigation. This is automated coverage, not a certification or a substitute for testing with assistive technology users.

All **6 Playwright tests passed**. The responsive pass covered 19 routes at widths 320, 375, 390, 430, 768, 1024, 1440, and 1920 pixels: **152 route/viewport combinations**, with no horizontal overflow or captured page errors. The member journey verified signup, event registration and restoration, mission submission, discussion and reply authorship, profile persistence, and logout. Other checks covered modal exclusivity, search, navigation, query-string filters, keyboard discovery tabs, reduced motion, and cleanup/recreation of pinned animation on navigation. Following the final animation-loading optimization, the three affected interaction/lifecycle tests passed again, including short-screen pin removal. Tests ran against a separate in-memory database, not the club's saved records.

Lighthouse 13.5 was run against the compiled local application on port 3001 using separate mobile and desktop configurations:

| Metric | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | 92 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| Largest contentful paint | 3.0 s | 0.7 s |
| Cumulative layout shift | 0 | 0 |
| Total blocking time | 170 ms | 0 ms |

These are local lab measurements, not hosted field data. Mobile LCP still has room for improvement under the simulated network/CPU profile. The first measurement of this update scored 85 on mobile; gating the desktop motion engine and deferring offscreen canvas work improved the next run to 92. The previous pass corrected loading geometry, font discovery, and logo delivery to remove the initial layout jump. Production dependency audit reported zero known vulnerabilities in that pass; this update adds no dependencies.

Raw results and review images are saved in `artifacts/`; Playwright retains its report in `playwright-report/`. These generated folders are local review evidence.

## Operating limits

The local database persists real actions, but sample events, projects, and missions remain explicitly marked as demonstration content. Official club content, an administrator account, outgoing email/push delivery, and model-powered AI services still require configuration. The club guide currently uses curated responses; the playground is an explicitly labeled browser-only preview.

The application needs a persistent Node/SQLite host for publication. A non-root Dockerfile is provided, but Docker was unavailable in this environment and a container deployment was not tested. The existing public Vercel site was not modified during this local release. See [launch readiness](launch-readiness.md).
