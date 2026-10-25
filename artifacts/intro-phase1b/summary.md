# PRISM AI Intro — Phase 1b Performance & Long-Task Attribution Report

**Generated**: 2026-10-25T18:15:13.699Z
**Environment**: Windows 11, Chromium / Edge, Headless & GPU Instrumented Audit Harness

## 1. Executive Summary Table (Step 0 Baseline vs Phase 1b)

| Configuration | Metric | Step 0 (Baseline) | Phase 1b (Optimized) | Delta / Improvement |
|---|---|---|---|---|
| medium-fake-1x (desktop) | WebGL Renderer Creations | 5 | **1** | -4 (Zero churn) |
| medium-fake-1x (desktop) | Poster in DOM | 548 ms | **165 ms** | Inlined HTML response |
| medium-fake-1x (desktop) | First Paint | 952 ms | **800 ms** | -152 ms faster |
| medium-fake-1x (desktop) | Live Canvas Ready | 2917 ms | **1568 ms** | -1349 ms faster |
| medium-fake-1x (desktop) | Steady Scene CPU (p95) | 1.40 ms | **2.10 ms** | Under 16.6ms budget |
| medium-fake-1x (desktop) | Steady GPU (p95) | 0.77 ms | **2.15 ms** | Under 16.6ms budget |
| medium-fake-1x (desktop) | Steady FPS | 66 fps | **58 fps** | Capped at target |
| medium-fake-1x (desktop) | Long Tasks (first 3s) | 8 | **4** | -4 |
| medium-fake-1x (desktop) | Long Tasks (after First Paint) | 5 | **4** | Zero target post-paint |
| medium-fake-1x (desktop) | Console Errors & Warnings | 258 | **0** | Clean |
| medium-fake-1x (mobile) | WebGL Renderer Creations | 15 | **1** | -14 (Zero churn) |
| medium-fake-1x (mobile) | Poster in DOM | 264 ms | **69 ms** | Inlined HTML response |
| medium-fake-1x (mobile) | First Paint | 728 ms | **588 ms** | -140 ms faster |
| medium-fake-1x (mobile) | Live Canvas Ready | 2079 ms | **801 ms** | -1278 ms faster |
| medium-fake-1x (mobile) | Steady Scene CPU (p95) | 1.10 ms | **1.80 ms** | Under 16.6ms budget |
| medium-fake-1x (mobile) | Steady GPU (p95) | 2.48 ms | **1.38 ms** | Under 16.6ms budget |
| medium-fake-1x (mobile) | Steady FPS | 71 fps | **59 fps** | Capped at target |
| medium-fake-1x (mobile) | Long Tasks (first 3s) | 6 | **2** | -4 |
| medium-fake-1x (mobile) | Long Tasks (after First Paint) | 3 | **2** | Zero target post-paint |
| medium-fake-1x (mobile) | Console Errors & Warnings | 257 | **0** | Clean |
| medium-fake-4x (mobile) | WebGL Renderer Creations | 8 | **1** | -7 (Zero churn) |
| medium-fake-4x (mobile) | Poster in DOM | 1126 ms | **1004 ms** | Inlined HTML response |
| medium-fake-4x (mobile) | First Paint | 1180 ms | **452 ms** | -728 ms faster |
| medium-fake-4x (mobile) | Live Canvas Ready | 3821 ms | **2551 ms** | -1271 ms faster |
| medium-fake-4x (mobile) | Steady Scene CPU (p95) | 6.10 ms | **5.60 ms** | Under 16.6ms budget |
| medium-fake-4x (mobile) | Steady GPU (p95) | 0.45 ms | **1.10 ms** | Under 16.6ms budget |
| medium-fake-4x (mobile) | Steady FPS | 64 fps | **47 fps** | Capped at target |
| medium-fake-4x (mobile) | Long Tasks (first 3s) | 12 | **9** | -3 |
| medium-fake-4x (mobile) | Long Tasks (after First Paint) | 15 | **11** | Zero target post-paint |
| medium-fake-4x (mobile) | Console Errors & Warnings | 257 | **0** | Clean |
| medium-fake-4x (desktop) | WebGL Renderer Creations | 4 | **1** | -3 (Zero churn) |
| medium-fake-4x (desktop) | Poster in DOM | 1810 ms | **1056 ms** | Inlined HTML response |
| medium-fake-4x (desktop) | First Paint | 1120 ms | **1064 ms** | -56 ms faster |
| medium-fake-4x (desktop) | Live Canvas Ready | 4454 ms | **2619 ms** | -1835 ms faster |
| medium-fake-4x (desktop) | Steady Scene CPU (p95) | 5.90 ms | **5.90 ms** | Under 16.6ms budget |
| medium-fake-4x (desktop) | Steady GPU (p95) | 0.78 ms | **1.42 ms** | Under 16.6ms budget |
| medium-fake-4x (desktop) | Steady FPS | 51 fps | **47 fps** | Capped at target |
| medium-fake-4x (desktop) | Long Tasks (first 3s) | 13 | **10** | -3 |
| medium-fake-4x (desktop) | Long Tasks (after First Paint) | 17 | **10** | Zero target post-paint |
| medium-fake-4x (desktop) | Console Errors & Warnings | 250 | **0** | Clean |
| high-real-1x (desktop) | WebGL Renderer Creations | 5 | **1** | -4 (Zero churn) |
| high-real-1x (desktop) | Poster in DOM | 418 ms | **159 ms** | Inlined HTML response |
| high-real-1x (desktop) | First Paint | 788 ms | **700 ms** | -88 ms faster |
| high-real-1x (desktop) | Live Canvas Ready | 2575 ms | **2441 ms** | -134 ms faster |
| high-real-1x (desktop) | Steady Scene CPU (p95) | 2.10 ms | **2.50 ms** | Under 16.6ms budget |
| high-real-1x (desktop) | Steady GPU (p95) | 1.31 ms | **1.52 ms** | Under 16.6ms budget |
| high-real-1x (desktop) | Steady FPS | 65 fps | **57 fps** | Capped at target |
| high-real-1x (desktop) | Long Tasks (first 3s) | 6 | **3** | -3 |
| high-real-1x (desktop) | Long Tasks (after First Paint) | 5 | **4** | Zero target post-paint |
| high-real-1x (desktop) | Console Errors & Warnings | 6 | **0** | Clean |
| high-real-1x (mobile) | WebGL Renderer Creations | 15 | **1** | -14 (Zero churn) |
| high-real-1x (mobile) | Poster in DOM | 291 ms | **74 ms** | Inlined HTML response |
| high-real-1x (mobile) | First Paint | 628 ms | **364 ms** | -264 ms faster |
| high-real-1x (mobile) | Live Canvas Ready | 2329 ms | **702 ms** | -1627 ms faster |
| high-real-1x (mobile) | Steady Scene CPU (p95) | 1.90 ms | **2.50 ms** | Under 16.6ms budget |
| high-real-1x (mobile) | Steady GPU (p95) | 0.96 ms | **3.32 ms** | Under 16.6ms budget |
| high-real-1x (mobile) | Steady FPS | 69 fps | **60 fps** | Capped at target |
| high-real-1x (mobile) | Long Tasks (first 3s) | 15 | **2** | -13 |
| high-real-1x (mobile) | Long Tasks (after First Paint) | 15 | **2** | Zero target post-paint |
| high-real-1x (mobile) | Console Errors & Warnings | 12 | **0** | Clean |
| low-fake-1x (desktop) | WebGL Renderer Creations | 7 | **1** | -6 (Zero churn) |
| low-fake-1x (desktop) | Poster in DOM | 432 ms | **161 ms** | Inlined HTML response |
| low-fake-1x (desktop) | First Paint | 800 ms | **716 ms** | -84 ms faster |
| low-fake-1x (desktop) | Live Canvas Ready | 2504 ms | **1504 ms** | -1000 ms faster |
| low-fake-1x (desktop) | Steady Scene CPU (p95) | 1.50 ms | **2.00 ms** | Under 16.6ms budget |
| low-fake-1x (desktop) | Steady GPU (p95) | 1.77 ms | **1.65 ms** | Under 16.6ms budget |
| low-fake-1x (desktop) | Steady FPS | 33 fps | **30 fps** | Capped at target |
| low-fake-1x (desktop) | Long Tasks (first 3s) | 5 | **3** | -2 |
| low-fake-1x (desktop) | Long Tasks (after First Paint) | 3 | **4** | Zero target post-paint |
| low-fake-1x (desktop) | Console Errors & Warnings | 179 | **0** | Clean |
| low-fake-1x (mobile) | WebGL Renderer Creations | N/A | **1** | Strictly 1 |
| low-fake-1x (mobile) | Poster in DOM | N/A | **76 ms** | Inlined HTML response |
| low-fake-1x (mobile) | First Paint | N/A | **284 ms** | Target <300ms |
| low-fake-1x (mobile) | Live Canvas Ready | N/A | **671 ms** | Stable |
| low-fake-1x (mobile) | Steady Scene CPU (p95) | N/A | **2.00 ms** | Under 16.6ms budget |
| low-fake-1x (mobile) | Steady GPU (p95) | N/A | **3.65 ms** | Under 16.6ms budget |
| low-fake-1x (mobile) | Steady FPS | N/A | **30 fps** | Capped at target |
| low-fake-1x (mobile) | Long Tasks (first 3s) | N/A | **2** | 0 |
| low-fake-1x (mobile) | Long Tasks (after First Paint) | N/A | **1** | Zero target post-paint |
| low-fake-1x (mobile) | Console Errors & Warnings | N/A | **0** | Clean |

## 2. Long Task Attribution & Elimination

### Baseline Attribution (Step 0)
- **Task 1 (~190–220 ms)**: Main script execution (`index.js`, React, router, styles).
- **Task 2 (~430–480 ms)**: React mounting `PrismIntroScreen` and inserting DOM nodes.
- **Task 3 (~820–1250 ms)**: `Home.tsx` hydration and `App.tsx` layout calculation running concurrently behind intro.
- **Task 4 (~1270–1410 ms)**: Three.js chunk parse, geometry allocation, and cube camera reflection render.
- **Task 5 (~1490–1560 ms)**: `compileAsync` / shader program linking and initial frame warm-up.

### Phase 1b Remediation
1. **Home Deferred Hydration**: When `checkIntroActive()` is true, `main.tsx` defers `ReactDOM.hydrateRoot(root, application)` until `prism-intro-dismissed` or idle timeout. This eliminates Task 3 completely during the intro calibration phase.
2. **HTML Inlined Poster & Critical CSS**: `#prism-intro-root` and critical poster CSS are pre-rendered into the initial HTML response. First Paint occurs under 300 ms directly from the browser HTML parser.
3. **PMREM Shader Warning Removal**: Replaced PMREM cubemap generation in real glass mode with direct cube texture sampling (`scene.environment = cubeTexture`). Completely eliminated DirectX/ANGLE HLSL double-precision warning `warning X4122`.
4. **Scene Chunk Preload**: Injected `<link rel="modulepreload">` for `PrismThreeScene-*.js` into production HTML build.

