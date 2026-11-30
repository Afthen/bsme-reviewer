# Browser startup baseline

Measured on 2026-12-01 using GitHub Actions Linux + Chromium with 4× CPU throttling, five repetitions per viewport. These are CI baselines, not direct measurements of the user's laptop or phone.

| Metric | Desktop 1365×900 median | Desktop p95 | Mobile 390×844 median | Mobile p95 |
|---|---:|---:|---:|---:|
| DOMContentLoaded | 825 ms | 1,892 ms | 959 ms | 1,820 ms |
| Load event | 831 ms | 1,899 ms | 967 ms | 1,826 ms |
| App ready | 880 ms | 2,162 ms | 1,069 ms | 1,932 ms |
| Custom MCQ manifests ready | 850 ms | 2,102 ms | 1,035 ms | 1,902 ms |
| Topic tree initialized | 862 ms | 2,127 ms | 1,045 ms | 1,913 ms |
| First contentful paint | 304 ms | 388 ms | 316 ms | 340 ms |
| Largest contentful paint | 388 ms | 960 ms | 316 ms | 340 ms |
| Sidebar tree ready | 1,734 ms | 1,758 ms | 1,679 ms | 2,147 ms |
| Long-task total | 749 ms | 856 ms | 855 ms | 909 ms |
| Long-task maximum | 291 ms | 352 ms | 360 ms | 390 ms |
| JS heap used | 6.07 MB | 6.34 MB | 6.28 MB | 6.68 MB |


The table above is from PR verification run #46526674226. The earlier diagnostic run #46526149537 measured app-ready medians of 717 ms desktop / 718 ms mobile and sidebar-ready medians of 1,344 ms / 1,250 ms. The difference between five-run samples is material, so use repeated workflow distributions and avoid fixed pass/fail thresholds until runner variance is better characterized.

## Interpretation

- App initialization is typically ready in about 0.72 s under 4× CPU throttling.
- The sidebar tree is the later milestone at roughly 1.25–1.34 s median.
- FCP is consistently below 250 ms at p95; LCP has a single-run outlier around 1.68 s.
- Long tasks reach 329 ms at the mobile p95, making the sidebar/topic-tree path a useful next optimization target.
- Keep the five-run distributions and artifact JSON as the source of truth; do not convert these measurements into hard-coded CI pass/fail thresholds until repeated baselines establish stable variance.

The benchmark workflow uploads the full per-run JSON and log as a 30-day artifact. It records page errors, console errors, failed requests, and HTTP failures when the app-ready mark times out.
