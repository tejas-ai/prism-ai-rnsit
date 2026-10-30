# Master requirements audit

## Current stabilization status — 30 October 2026

The final pass rechecked local registration, project review/publication, contribution awards, content editing, mobile navigation and route recovery. The classifications below remain unchanged: local software coverage does not establish production availability. Persistent Node hosting and a tested backup utility are prepared, but no host or production migration has been provisioned. The current Vercel deployment still needs a durable backend and an approved deployment. See [current verification and remaining limitations](FINAL-STABILIZATION-2026-10-30.md).

This is the current acceptance matrix and supersedes the historical tables below. **Completed** means the requested software workflow is implemented and regression-tested, not that official club content or permanent hosting has been supplied. **Partial** means useful working functionality exists but the full requested scope is unfinished. **Future** preserves the three modules explicitly deferred in the original brief. **Blocked** identifies an external dependency preventing the requested outcome.

| # | Club requirement | Status | Implemented / remaining boundary |
|---|---|---|---|
| 1 | Home / landing | Partial | Branding, introduction, published events/announcements/projects, social links and spectrum work. Authorized editorial content and social destinations still need club approval. |
| 2 | About | Partial | Vision, mission, all eight interests and editable team records exist. Confirmed coordinator/core-team biographies and photographs remain pending. |
| 3 | Events hub | Partial | Phases, details, registration, deadlines, schedule, speakers, results fields and attendance/certificates work. Official photos/results and complete event media presentation remain pending. |
| 4 | Projects | Partial | Search/details, student submissions, review/publication, repository/demo/paper links and future scope work. Secure screenshot uploads and structured patent evidence remain incomplete. |
| 5 | Knowledge hub | Partial | Resource search, topic/type/level filters and attributed links work. Comprehensive coverage of every requested subject/resource type needs editorial expansion. |
| 6 | AI tool of the week | Partial | Featured tool, instructions, examples, use cases, tutorial links and archive work. A maintained weekly editorial programme and complete tutorial content are not established. |
| 7 | PromptVerse | Partial | Missions, countdown, instructions/tools, enrollment/submission, reviewed XP, ranks and leaderboard work. Public participant profiles, winner publication and competition-specific certificates remain incomplete. |
| 8 | Leaderboard | Completed | Eight contribution categories, reviewed awards, immutable ledger/reversals, ranks, filters and consent-based visibility are implemented. Club policy and operational moderation remain organizational responsibilities. |
| 9 | Student profiles | Future | Private editable account, achievements/XP and submission history exist. The requested public portfolios and full profile publication controls remain future work. |
| 10 | Recruitment portal | Future | Interest/application and private status/admin review exist. Resume uploads, interview slots and full selection communications remain future work. |
| 11 | AI news | Partial | Curated source collection, topic filters and admin publication controls work. Original attributed news coverage and a maintained update pipeline are not complete. |
| 12 | Digital gallery | Partial | Categories, captions, alt text and accessible full-screen viewer work. Authorized club photographs and secure media-upload workflow remain pending. |
| 13 | Announcements | Completed | Categorized creation/editing, pins, draft/published/archived states, scheduling, expiry and homepage display work. External notification delivery is tracked separately in row 18. |
| 14 | Career roadmaps | Partial | All eight paths and browser-local progress exist. Detailed curricula and account-synchronized progress remain incomplete. |
| 15 | AI playground | Future | Local prompt/text utilities are available. Model-backed sentiment, translation, vision, chat and speech experiments require future provider/quota integration. |
| 16 | Club chatbot | Completed | Deterministic club guide answers from published catalog/club information and points to events, joining, PromptVerse and learning resources. It does not claim generative model inference. |
| 17 | Event countdown | Completed | Server-clock-aware, nonnegative event/mission deadlines and timezone labels are implemented. |
| 18 | Notifications | Blocked | Preferences and unsubscribe persist. Sending requires verified consent/sender, a delivery provider and queue/retry operations; no outgoing notifications are claimed. |
| 19 | Admin dashboard | Partial | Protected schema-specific content forms, native date/time controls, reviews, members, attendance/certificates, ledger, audit log and aggregate analytics work. Full engagement analytics and production recovery operations remain incomplete. |
| 20 | Community | Partial | Discussions, replies, owner/admin edits/removal, reports and moderation work. Dedicated team-finding and collaboration workspaces remain incomplete. |
| 21 | Impact dashboard | Partial | Editable goals and evidence-linked verified metrics work. Official achievements/evidence are pending; proposed figures remain labeled goals. |

Totals: **4 completed, 13 partial, 3 future, 1 blocked**. Permanent hosting/domain, backups, official content and delivery configuration remain release dependencies. See [the stabilization report](stabilization-report.md) for measured evidence and limitations.

## Historical master-pass audit

The supplied master brief is the source of requirements for this implementation pass. This audit distinguishes operational local features, illustrative editorial content, and unconfigured external services. Existing source, branding, and saved records are retained.

## Baseline architecture

React 19 + TypeScript + React Router, built by Vite 7; Express 5 on Node 24 with persistent SQLite. Public catalog content lives in a validated JSON-record table, while accounts, registrations, mission submissions, discussions, applications, certificates, subscriptions, aggregate page requests, and audit records use relational tables. Authentication uses scrypt password hashes and hashed HttpOnly cookie sessions; state-changing API requests enforce the configured same origin. Administrative authorization is checked by the server. Current roles are student and administrator. No organizational requirement for additional staff roles has been confirmed.

The production frontend lazily imports one shared module for all internal pages. Existing build output is replaced by Vite during every build; the Express fallback currently returns the application HTML for missing assets as well as page URLs. These deployment behaviors require investigation before attributing the reported crawl failures to application routing.

## Requirements matrix before this pass

| Module | Baseline status | Missing work / dependencies | Priority | Existing verification | Completion in this pass |
|---|---|---|---|---|---|
| 1 Home | Working API-backed showcases, original branding and interactive spectrum; labeled goals | Publication-aware selections, latest announcements, editable impact/social data | P1 | Browser responsive and motion tests | Pending |
| 2 About | Vision, mission, interests, admin-editable team records | Authorized names, biographies and photos; profile-photo rendering | P1 | Route and responsive coverage | Pending |
| 3 Events | Catalog, detail, registration, capacity/duplicates, schedules, calendar, verified certificates | Automatic temporal phases, publication lifecycle, deadlines, stronger organizer controls | P1 | Backend registration/certificates, member browser journey | Pending |
| 4 Projects | Search, categories and detailed conceptual showcases | Student submission, admin approval, explicit publication gates | P1 | Routes and filters | Pending |
| 5 Knowledge | Search/topic filters, levels and attributed documentation | Difficulty/type filters, richer prerequisites/effort coverage | P1 | Routes, URL category filtering | Pending |
| 6 Weekly tools | Tool instructions, examples, tutorials and archive | Scheduled publishing and verified pricing/logo data | P2 | Routes and content management | Pending |
| 7 PromptVerse | Deadline-bound unique submissions, reviewed awards, profiles and rank display | Explicit mission enrollment, configurable thresholds, public results/disputes | P2 | Backend submission/award integrity and full member journey | Pending |
| 8 Leaderboard | Reviewed points and ranks; no click-based awards | Auditable transaction ledger, corrections, contribution categories and opt-in visibility | P2 | Award-once backend test | Pending |
| 9 Profiles | Private editable account dashboard and certificates | Explicit leaderboard consent, public-profile publication controls, account recovery | Future | Profile persistence/browser auth isolation | Pending |
| 10 Recruitment | Interest form, portfolio/resume link, tracking and admin status | Confirmed openings, secure binary uploads and interview scheduling | Future | Backend application ownership | Not represented as fully operational recruitment |
| 11 News | Curated attributed official source collection | Verified editorial items and scheduled review workflow | P2 | Route and admin catalog tests | Pending |
| 12 Gallery | Admin media URLs, categories and inline expansion | Native full-screen lightbox, verified photos/permissions | P1 | Route and responsive checks | Pending |
| 13 Announcements | Categorized admin CRUD and pin data | Publication scheduling/expiration and homepage visibility | P1 | Admin announcement CRUD browser test | Pending |
| 14 Roadmaps | Eight interactive learning sequences; anonymous browser progress | Richer linked stages, prerequisites and account sync | P2 | Keyboard/resources routes | Preserve; enrichment pending |
| 15 Playground | Honest local prompt builder and text counters | Model-powered experiments need configured inference; none will be simulated | Future | Route/form checks | Preserve truthful local tools |
| 16 Club guide | Deterministic answers grounded in current catalog | Publication filtering and richer verified data; generative provider optional | P2 | Empty/current catalog backend regressions | Pending |
| 17 Countdowns | Server-provided ISO timestamps and nonnegative timers | Consistent timezone labels and event phase transitions | P1 | Mission deadline and event tests | Pending |
| 18 Notifications | Saved preferences, ownership checks and unsubscribe | Consent verification and an outgoing delivery provider | P2 | Subscription backend tests | Provider remains external |
| 19 Admin | Server-protected content, attendance/certificates, mission/application review, aggregate analytics | Publishing UI, project moderation, ledger, audit-log visibility, editorial pagination | P1 | Role isolation and admin CRUD browser tests | Pending |
| 20 Community | Public discussions/replies; owner/admin removal | Editing, reporting and moderation resolution | Future | Owner boundaries/backend and member browser journey | Pending |
| 21 Impact | Explicitly labeled community goals | Verified, editable measures with sources and approval | P1 | Homepage visual checks | Pending |

## Stabilization acceptance

1. Audit all 17 reported URLs in a real browser, both direct navigation and client-side navigation; retain runtime/network evidence.
2. Reproduce any identified failure condition and fix its cause without removing pages.
3. Add route/deployment regressions, then deliver publication and review workflows with server-side enforcement.
4. Test real persistence, authorization, mobile layouts and the deployed preview. Mark remaining work precisely rather than declaring all modules finished.

## Implementation status after the master pass — 24 October 2026

This table supersedes the baseline's pending implementation column. “Operational” describes tested software, not confirmation that the club has supplied genuine content or configured production services.

| Module | Delivered and verified | Remaining requirement / dependency | Status |
|---|---|---|---|
| 1 Home | API-backed publication-aware events/projects, latest pinned announcements, editable goals/verified impact and social links; original prism experience | Replace labeled sample content with authorized club content; learning highlights remain editorial navigation links | Essential website operational; content pending |
| 2 About | Mission, vision, all eight interests, admin-editable team records | Confirm faculty/team names, biographies, authorized photographs and verified profile links; richer photo cards | Partial |
| 3 Events | Search/status filters, details, calendar, schedules, speakers/results fields, stored registrations, duplicate/capacity/deadline checks, date-derived phases and timezone display, attendance/certificate controls, dedicated visual form controls with native date/time pickers | Confirmed club events/photos/results; cancellation self-service/waitlists not included | Core workflow operational |
| 4 Projects | Student submission route and private status queue; admin approval/rejection; approved submission publication and withdrawal; existing searchable/detail showcase | Secure screenshot uploads/gallery and structured patent verification; research evidence still requires human review | Core review workflow operational |
| 5 Knowledge | Attributed existing resources, topic/search/save controls, new difficulty and type filters | Broader topic coverage, prerequisites and study-effort metadata for every resource | Partial library |
| 6 Weekly tools | Catalog/archive, instructions and examples; shared publication scheduling/expiry controls | Verified pricing/logos and richer editorial tutorial records; no automated weekly content feed | Core catalog operational |
| 7 PromptVerse | Explicit enrollment, deadline-bound unique submission, private progress/review status, award-once evaluation integrated with ledger; configurable rank thresholds | Public result/winner publication workflow, structured scoring rubrics, appeal/dispute case workflow, competition certificate templates | Core enrollment/submission/review operational |
| 8 Leaderboard | Eight contribution categories, evidence-backed manual awards, mission awards, idempotency, immutable original awards plus single reversals, opt-in visibility, category/search filters | Formal club points policy and broader abuse/operations monitoring | Core verified ledger operational |
| 9 Profiles | Editable private dashboard; consent for minimal public leaderboard fields; private project and XP history | Public profile pages with field-level consent, account recovery/email verification, credential changes | Future expansion partial |
| 10 Recruitment | Existing interest form and private status/admin review retained | Confirm real openings; private file storage/scanning for resumes; interview-slot scheduling and selection communication | Future portal partial; no upload service claimed |
| 11 News | Admin-reviewed source collection with topic filters and publication gates | Club-written attributed news items and dates; no live news ingestion or invented headlines | Curated source collection |
| 12 Gallery | Categories, captions/alt text, lazy images and native dialog full-screen viewing with focus restoration/Escape | Authorized media, rights/consent records, upload validation/storage and generated image variants | Viewer operational; official collection empty |
| 13 Announcements | CRUD, explicit draft/published/archived state, scheduled publication, expiration, pins and homepage cards | Delivery of announcements through external channels is not configured | Core editorial workflow operational |
| 14 Roadmaps | Eight interactive anonymous learning paths retained | Richer career-specific prerequisites/resources/projects and authenticated progress sync | Partial curriculum |
| 15 Playground | Honest local prompt studio/text tools retained | Real model-backed experiments need selected inference providers, quotas and credentials | Future; no simulated model results |
| 16 Club guide | Existing deterministic catalog-grounded assistant now sees only published content; mobile menu access avoids floating obstruction | More verified club data; richer answer coverage; optional generative provider not required/configured | Curated club guide operational |
| 17 Countdowns | Server-clock offset and ISO deadlines, nonnegative timers, explicit event timezones; publication content refresh every 60 seconds while visible | Field clock/network monitoring; complete calendar/timezone policy from club | Operational |
| 18 Notifications | Authenticated saved preferences and unsubscribe retained | Verified sender/domain, delivery provider, queue/retry/consent verification; no email or push delivery claimed | Preferences only |
| 19 Admin | Protected content/publication UI with collection-specific visual forms and two-way JSON drawer synchronization, project review queue, manual XP/levels/reversals, paginated audit-logs, report review; existing registrations/certificates/member/application/aggregate view panels | Narrower editor/organizer roles only if organization needs them; broad list pagination, admin analytics definitions and recovery operations | Core administration operational |
| 20 Community | Existing posts/replies plus owner/admin editing and confirmed removal; private reporting and moderator resolution | Reply editing/reporting, attachments, richer team-finding and collaboration workspaces | Core discussion moderation operational |
| 21 Impact | Backend-editable goals and verified measures; verified entries require an HTTPS source; each number labeled goal or verified measure | Genuine evidence and confirmed historical club measures; no proposed figure is claimed as an achievement | Data model/display operational; verified history pending |

## Verification and deployment scope

- `npm run build` compiles TypeScript and publishes complete assets before switching the HTML entrypoint. Previous hashed modules remain available for already-open tabs.
- Seventeen backend/integrity tests cover existing authentication/persistence plus publication rules, explicit timestamp offsets, event timing, project review, points/corrections, opt-in privacy, legacy balance preservation, moderation and asset deployment.
- Ten Playwright tests passed, including 20 routes at nine widths (320, 360, 375, 390, 428, 768, 1024, 1440 and 1920), all 17 reported URLs with refresh, client navigation/history, keyboard/reduced-motion behavior, spectrum reversal, six-surface automated accessibility and real member/admin workflows.
- A real-browser audit of the temporary public preview passed all 19 audited routes. Missing modules now return 404 plain text instead of successful HTML. The external auditor's original runtime trace was unavailable: the exact historical cause cannot be proven. The former missing-chunk behavior reproduced its reported fallback.
- Production hosting is not configured by this pass. The verified URL is a temporary Cloudflare tunnel on the user's running computer. Official production content, hosting/domain, backups/restore operations and delivery services remain release dependencies.

See [master-transformation-report.md](master-transformation-report.md) for root-cause evidence, migration details, screenshots, measured performance and the deployment result.
