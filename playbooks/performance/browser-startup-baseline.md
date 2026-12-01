# Browser startup baseline

Measured on 2026-12-01 using GitHub Actions Linux + Chromium with 4× CPU throttling, five repetitions per viewport. These are CI baselines, not direct measurements of the user's laptop or phone.

## Generated-registry build

The benchmark runs `npm run gen:registry` before serving the application, matching the Pages build. The generated equation manifest is available immediately; opening the mastery sidebar no longer has to fetch and normalize all 59 topic modules.

| Metric | Desktop 1365×900 median | Desktop p95 | Mobile 390×844 median | Mobile p95 |
|---|---:|---:|---:|---:|
| DOMContentLoaded | 438 ms | 557 ms | 492 ms | 1,418 ms |
| Load event | 444 ms | 563 ms | 497 ms | 1,424 ms |
| App ready | 536 ms | 679 ms | 593 ms | 1,533 ms |
| Custom MCQ manifests ready | 480 ms | 612 ms | 534 ms | 1,469 ms |
| Topic tree initialized | 513 ms | 649 ms | 570 ms | 1,504 ms |
| First contentful paint | 160 ms | 228 ms | 156 ms | 192 ms |
| Largest contentful paint | 160 ms | 228 ms | 156 ms | 192 ms |
| Sidebar tree ready after opening | 103 ms | 111 ms | 88 ms | 94 ms |
| Long-task total | 284 ms | 398 ms | 327 ms | 411 ms |
| Long-task maximum | 188 ms | 228 ms | 190 ms | 224 ms |
| Long-task count | 2 | 4 | 3 | 4 |
| JS heap used | 9.69 MB | 10.35 MB | 8.35 MB | 9.80 MB |

Source: exact-head PR #104 browser run #46531225252 on `953bc7b2`.

## Before/after comparison

The pre-change main baseline was run #46527986972, also with five repetitions and 4× CPU throttling.

| Metric | Previous desktop | Final desktop | Previous mobile | Final mobile |
|---|---:|---:|---:|---:|
| App ready median | 1,433 ms | 536 ms | 1,522 ms | 593 ms |
| Sidebar ready median | 1,403 ms | 103 ms | 1,491 ms | 88 ms |

The latest sample is approximately 63% faster for desktop app-ready and 61% faster for mobile app-ready; sidebar-ready is approximately 93% / 94% faster. A prior generated-registry sample #46529011033 measured app-ready at 934 / 969 ms and sidebar-ready at 163 / 121 ms, so CI run-to-run variance is material. Use these as directional comparisons, not guaranteed real-device gains.

## Interpretation and limits

- The final mobile app-ready p95 is 1.53 s despite a 593 ms median. This outlier warrants continued profiling; do not infer every mobile session will meet the median.
- Long-task maximum is now about 190 ms median in both viewports, but mobile p95 total long-task time remains 411 ms. The benchmark does not yet attribute each long task to a specific script or interaction.
- The workflow captures page errors, console errors, failed requests, HTTP failures, and page state if the app-ready mark times out.
- Keep the five-run distributions and artifact JSON as the source of truth. Do not add fixed pass/fail thresholds until repeated baselines establish stable variance.
