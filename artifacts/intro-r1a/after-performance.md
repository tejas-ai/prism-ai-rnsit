# R1a fresh performance report

Generated 2026-10-26T10:25:59.215Z. Headless Chromium, local production build, DPR 1, unthrottled CPU; browser-reported adapter is saved in each summary.json. Mobile is viewport emulation, not physical-phone evidence. CPU wraps scene work; GPU uses disjoint timer queries. First paint is a page paint observation, not isolated poster element timing.

| Viewport / run | Post-paint long tasks | First paint (ms) | Live ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) |
|---|---:|---:|---:|---:|---:|
| desktop / saved Phase 1b | 4 | 800.0 | 1567.6 | 2.1 | 2.2 |
| desktop / fresh before | 2 | 636.0 | 1232.8 | 1.7 | 1.6 |
| desktop / fresh after | 2 | 552.0 | 1285.1 | 1.6 | 0.6 |
| tablet / saved Phase 1b | 3 | 344.0 | 777.2 | 1.9 | 2.6 |
| tablet / fresh before | 1 | 328.0 | 763.9 | 1.7 | 2.2 |
| tablet / fresh after | 1 | 352.0 | 751.3 | 1.6 | 1.6 |
| mobile / saved Phase 1b | 2 | 588.0 | 801.1 | 1.8 | 1.4 |
| mobile / fresh before | 1 | 228.0 | 758.7 | 1.9 | 2.6 |
| mobile / fresh after | 1 | 268.0 | 700.8 | 1.6 | 1.3 |

No passing claim is inferred from this table. Compare long-task counts and distributions, actual adapter, startup time and rendering cost. Historical runs and fresh runs have different session conditions. DOM insertion is not paint. A physical Radeon 660M and phone still require device-specific runs.
