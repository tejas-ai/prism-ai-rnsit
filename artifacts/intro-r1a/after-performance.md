# R1a fresh performance report

Generated 2026-10-28T03:19:48.147Z. Headless Chromium, local production build, browser DPR 1 (canvas adapts), unthrottled CPU; browser-reported adapter is saved in each summary.json. Mobile is viewport emulation, not physical-phone evidence. CPU wraps scene work; GPU uses disjoint timer queries. Poster paint uses Element Timing when available; old runs did not measure it separately.

| Viewport / run | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| desktop / saved Phase 1b | 4 | 800.0 | unavailable | 1567.6 | 2.1 | 2.2 |
| desktop / saved before | 2 | 636.0 | unavailable | 1232.8 | 1.7 | 1.6 |
| desktop / fresh after | 4 | 520.0 | 520.0 | 1324.2 | 1.9 | 1.3 |
| tablet / saved Phase 1b | 3 | 344.0 | unavailable | 777.2 | 1.9 | 2.6 |
| tablet / saved before | 1 | 328.0 | unavailable | 763.9 | 1.7 | 2.2 |
| tablet / fresh after | 2 | 300.0 | 300.0 | 705.1 | 1.6 | 2.8 |
| mobile / saved Phase 1b | 2 | 588.0 | unavailable | 801.1 | 1.8 | 1.4 |
| mobile / saved before | 1 | 228.0 | unavailable | 758.7 | 1.9 | 2.6 |
| mobile / fresh after | 1 | 240.0 | 240.0 | 731.6 | 1.7 | 3.3 |

No passing claim is inferred from this table. Compare long-task counts and distributions, actual adapter, startup time and rendering cost. Historical runs and fresh runs have different session conditions. DOM insertion is not paint. A physical Radeon 660M and phone still require device-specific runs.

## Real-glass captures

| Viewport | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| desktop | 2 | 816.0 | 816.0 | 3572.4 | 2.5 | 1.9 |
| tablet | 2 | 288.0 | 288.0 | 779.0 | 2.0 | 2.1 |
| mobile | 2 | 248.0 | 248.0 | 781.5 | 2.0 | 2.9 |

## Console and graphics diagnostics

- fake, desktop: 0 console warnings/errors; 0 WebGL errors. No console diagnostics.
- fake, tablet: 0 console warnings/errors; 0 WebGL errors. No console diagnostics.
- fake, mobile: 0 console warnings/errors; 0 WebGL errors. No console diagnostics.
- real, desktop: 1 console warnings/errors; 0 WebGL errors. THREE.WebGLProgram: Program Info Log: (210,86-138): warning X4122: sum of 0.996094 and -2.98545e-017 cannot be represented accurately in double precision (209,39-65): warning X4122: sum of 1 and -1.49272e-017 cannot be represented accurately in double precision (210,87-113): warning X4122: sum of 1 and -1.49272e-017 cannot be represented accurately in double precision (209,39-65): warning X4122: sum of 1 and -1.66644e-018 cannot be represented accurately in double precision (210,87-113): warning X4122: sum of 1 and -1.66644e-018 cannot be represented accurately in double precision
- real, tablet: 0 console warnings/errors; 0 WebGL errors. No console diagnostics.
- real, mobile: 0 console warnings/errors; 0 WebGL errors. No console diagnostics.
