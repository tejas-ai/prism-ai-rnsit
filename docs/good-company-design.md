# PRISM AI / Good Company

Local design update, 19 October 2026. Working compiled preview: [http://127.0.0.1:3001/](http://127.0.0.1:3001/). Port 5173 is currently occupied by a separate application.

## Reference study and design decisions

The official [GTA VI website](https://www.rockstargames.com/VI) was inspected in a desktop browser from its initial loader through its opening artwork and trailer sequence. The opening composition establishes a world before presenting information; large artwork, restrained controls, generous scale, and transitions between visual chapters carry the experience. The automated capture needed extra loading time before its imagery appeared. That observed delay is not a benchmark for ordinary visitors. PRISM borrows the visual pacing and layered depth, while keeping its own prism artwork and immediately usable content. No Rockstar imagery, logos, or characters are used.

The official [Discord website](https://discord.com/) was inspected at its hero and feature sections. Oversized expressive typography, contrasting surfaces, layered visual objects, alternating compositions, clear primary actions, and approachable language make the product feel like a social space. PRISM applies these principles through a lilac learning section, a mint/lilac/pink community collage, compact discovery choices, and an organized navigation dialog. No Discord artwork or interface screenshots are used in the implementation.

The resulting identity retains the restored obsidian, sunset-pink, cyan, and lilac palette. The rejected monochrome editorial direction is not part of this update. Glass is reserved for small layered details and the navigation backdrop; content remains readable on opaque surfaces.

## Implemented experience

- **Discovery:** Explore / Innovate / Impact tabs connect visitors to learning, projects, and community. Each choice changes the scene's palette, illustrative detail, headline, and real destination links. Arrow keys, Home, and End navigate the tabs.
- **Motion:** The prism, halo, and floating note move at different rates in a short desktop scroll scene. The community cards settle into place as the section enters view. Standard scrolling remains intact. Pinning requires at least 1000 × 900 pixels; shorter screens, phones, and reduced-motion users get ordinary content flow. Scoped GSAP contexts revert on route changes and media-query changes. Phone reveals use IntersectionObserver and CSS, so the desktop animation engine is not downloaded; offscreen canvas drawing is deferred.
- **Events and projects:** A lead event and two supporting cards replace the uniform desktop event row. Phone layouts use native horizontally scrollable, keyboard-focusable collections, with adjacent-card previews and scroll snapping. This shortens the homepage without hiding the routes to the full catalogs.
- **Community:** Three original, functional visual tiles lead to discussions, the project lab, and PromptVerse. The phone composition separates the cards so their copy and actions remain unobscured. No fictional member messages, statistics, or social proof were added.
- **Navigation:** All 15 destinations are grouped by intent in one dialog, available at every viewport size. Native dialog behavior supplies focus containment; Escape closes it and restores focus. Search is available inside the menu on phones.
- **Shared details:** Consistent type, arrow hover motion, softened surfaces, route-header ambient color, visible focus indicators, and readable event venues carry through to the application pages.

## Verification

The production build passes. Six browser tests passed, including 152 route/viewport combinations across 19 routes (320–1920 px), the persisted member workflow, dialogs/search, discovery-tab keyboard controls, and motion cleanup. After the final motion-loading optimization, the three affected interaction tests passed again, including pin removal at a desktop height of 800 px. Final local Lighthouse scores: mobile 92 performance, desktop 100 performance, with 100 accessibility/best-practices/SEO and zero measured CLS on both.

An axe scan found zero violations on 22 checked surfaces: all 19 public/gated route states, signup, the club guide, and mobile navigation. Desktop and phone screenshots were reviewed and the mobile card-order and small-screen overflow defects found during verification were corrected. Automated checks do not replace assistive-technology user testing.

Capture evidence: `artifacts/experience-*.png`; reference captures: `artifacts/discord-*.png` and `artifacts/gta-*.png`. Performance results are recorded in `docs/redesign-review.md` and `artifacts/lighthouse-*.json`.

## Restore point and scope

Before editing, the source, configuration, assets, server, tests, and documentation were copied to **`D:\prism-restore-20261019-135617`** with a SHA-256 manifest. The backup excludes dependencies, build output, secrets, and the live database. It can restore the preceding cinematic version without rolling back student records.

No database migrations or server-code changes were made. Browser tests use a separate in-memory database. No public deployment was performed. Official content, administrator provisioning, outgoing notifications, and external AI services still have the setup requirements documented in `launch-readiness.md`.
