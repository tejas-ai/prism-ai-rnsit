# PRISM AI architecture

Status: accepted for the initial self-hosted release. Date: 17 October 2026.

The supplied folder contained brand assets, not an application. This project establishes a complete public React application with an Express API and persistent SQLite database. The same origin serves the production frontend and API, simplifying secure session cookies and avoiding cross-origin credentials. Node 24 supplies SQLite without a separate database service.

The frontend uses route-based lazy loading. The hero uses compressed responsive artwork; the following story section uses a small canvas renderer with perspective projection. Canvas animation stops outside the viewport, respects reduced-motion preferences, and limits device pixel ratio. GSAP and ScrollTrigger load asynchronously and use a scoped context and media queries that revert on route changes. A short pinned story is limited to desktops at least 1000 × 900 pixels; shorter screens, mobile, and reduced-motion layouts keep the ordinary vertical flow. Forms expose loading, success, and failure states. Public catalog data and authenticated activity are separate. Discovery choices use keyboard-accessible tabs; grouped site navigation uses a native modal dialog with focus restoration.

SQLite suits a single club and one server with a persistent disk. A horizontally scaled or serverless deployment requires moving persistence to a managed database. An in-memory database is only used in automated tests. Never deploy the database on ephemeral storage.

Alternatives considered: a static-only site is simple to host but cannot securely persist registrations or administer content; a hosted auth/database platform adds credentials and vendor setup absent from this request. The self-hosted service makes every supplied workflow runnable locally and keeps external integration requirements explicit.

Cookies are HttpOnly and SameSite protected. Admin privileges come only from server configuration. Catalog examples are clearly marked illustrative; real impact, people, awards, and certificates must be supplied or verified by the club. External email/push delivery and a generative AI provider are separate optional integrations, not simulated delivery.

Technical references: [Node SQLite](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html), [Vite guide](https://vite.dev/guide/).
