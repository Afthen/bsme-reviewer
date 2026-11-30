# Browser startup baseline

Measured on 2026-12-01 using GitHub Actions Linux + Chromium with 4× CPU throttling, five repetitions per viewport. These are CI baselines, not direct measurements of the user's laptop or phone.

## Generated-registry build

The benchmark now runs `npm run gen:registry` before serving the application, matching the Pages build. The generated equation manifest is available immediately; opening the mastery sidebar no longer has to fetch and normalize all 59 topic modules.

| Metric | Desktop 1365×900 median | Desktop p95 | Mobile 390×844 median | Mobile p95 |
|---|---:|---:|---:|---:|
| DOMContentLoaded | 754 ms | 917 ms | 808 ms | 910 ms |
| Load event | 761 ms | 925 ms | 816 ms | 918 ms |
| App ready | 934 ms | 1,029 ms | 969 ms | 1,030 ms |
| Topic tree initialized | 886 ms | 992 ms | 928 ms | 991 ms |
| First contentful paint | 236 ms | 328 ms | 272 ms | 304 ms |
| Largest contentful paint | 236 ms | 328 ms | 304 ms | 1,116 ms |
| Sidebar tree ready after opening | 163 ms | 184 ms | 121 ms | 136 ms |
| Long-task total | 629 ms | 691 ms | 691 ms | 706 ms |
| Long-task maximum | 293 ms | 301 ms | 348 ms | 355 ms |
| Long-task count | 5 | 5 | 5 | 6 |
| JS heap used | 8.69 MB | 9.70 MB | 8.30 MB | 9.86 MB |

Source: PR #104 browser run #46529011033, exact branch head `bcb651d4`. The subsequent change to a test assertion did not alter runtime code; the final exact-head browser run is also required before merge.

## Before/after comparison

The pre-change main baseline was run #46527986972, also with five repetitions and 4× CPU throttling.

| Metric | Previous desktop | New desktop | Previous mobile | New mobile |
|---|---:|---:|---:|---:|
| App ready median | 1,433 ms | 934 ms | 1,522 ms | 969 ms |
| Sidebar ready median | 1,403 ms | 163 ms | 1,491 ms | 121 ms |

The combined changes—deferred KaTeX scripts, generated equation metadata during the production build, and corrected readiness marks—reduced measured app-ready medians by about 35% desktop / 36% mobile and sidebar-ready medians by about 88% desktop / 92% mobile. Treat these as directional CI comparisons, not guaranteed real-device gains; runner variance is visible in the five-run distributions.

## Interpretation and limits

- The largest remaining measured concern is long-task time, particularly on the mobile viewport. The current browser benchmark does not yet attribute each long task to a specific script or interaction.
- Mobile LCP has a p95 outlier of 1.12 s despite a 304 ms median; retain per-run distributions rather than setting brittle thresholds.
- The current workflow captures page errors, console errors, failed requests, HTTP failures, and page state if the app-ready mark times out.
- Keep the five-run distributions and artifact JSON as the source of truth. Do not add fixed pass/fail thresholds until repeated baselines establish stable variance.
