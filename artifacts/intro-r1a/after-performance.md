# R1a fresh performance report

Generated 2026-10-26T14:01:26.164Z. Headless Chromium, local production build, browser DPR 1 (canvas adapts), unthrottled CPU; browser-reported adapter is saved in each summary.json. Mobile is viewport emulation, not physical-phone evidence. CPU wraps scene work; GPU uses disjoint timer queries. Poster paint uses Element Timing when available; old runs did not measure it separately.

| Viewport / run | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| desktop / saved Phase 1b | 4 | 800.0 | unavailable | 1567.6 | 2.1 | 2.2 |
| desktop / fresh before | 2 | 636.0 | unavailable | 1232.8 | 1.7 | 1.6 |
| desktop / fresh after | 2 | 568.0 | 568.0 | 1293.3 | 1.7 | 1.6 |
| tablet / saved Phase 1b | 3 | 344.0 | unavailable | 777.2 | 1.9 | 2.6 |
| tablet / fresh before | 1 | 328.0 | unavailable | 763.9 | 1.7 | 2.2 |
| tablet / fresh after | 1 | 368.0 | 368.0 | 753.1 | 1.9 | 1.4 |
| mobile / saved Phase 1b | 2 | 588.0 | unavailable | 801.1 | 1.8 | 1.4 |
| mobile / fresh before | 1 | 228.0 | unavailable | 758.7 | 1.9 | 2.6 |
| mobile / fresh after | 1 | 272.0 | 272.0 | 801.2 | 1.6 | 2.8 |

No passing claim is inferred from this table. Compare long-task counts and distributions, actual adapter, startup time and rendering cost. Historical runs and fresh runs have different session conditions. DOM insertion is not paint. A physical Radeon 660M and phone still require device-specific runs.

## Real-glass captures

| Viewport | Post-paint long tasks | First paint (ms) | Poster paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| desktop | 1 | 556.0 | 556.0 | 2159.5 | 2.1 | 1.3 |
| tablet | 1 | 360.0 | 360.0 | 808.4 | 2.4 | 1.7 |
| mobile | 2 | 260.0 | 260.0 | 953.3 | 2.4 | 2.1 |
