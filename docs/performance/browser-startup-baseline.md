# Browser startup baseline

Measured on 2026-12-01 using GitHub Actions Linux + Chromium with 4× CPU throttling, five repetitions per viewport. These are CI baselines, not direct measurements of the user's laptop or phone.

| Metric | Desktop 1365×900 median | Desktop p95 | Mobile 390×844 median | Mobile p95 |
|---|---:|---:|---:|---:|
| DOMContentLoaded | 559 ms | 1,703 ms | 652 ms | 1,588 ms |
| Load event | 564 ms | 1,708 ms | 653 ms | 1,593 ms |
| App ready | 717 ms | 1,800 ms | 718 ms | 1,632 ms |
| Custom MCQ manifests ready | 684 ms | 1,769 ms | 694 ms | 1,608 ms |
| Topic tree initialized | 701 ms | 1,786 ms | 702 ms | 1,619 ms |
| First contentful paint | 216 ms | 244 ms | 192 ms | 232 ms |
| Largest contentful paint | 228 ms | 1,680 ms | 192 ms | 1,676 ms |
| Sidebar tree ready | 1,344 ms | 1,912 ms | 1,250 ms | 1,562 ms |
| Long-task total | 450 ms | 593 ms | 371 ms | 625 ms |
| Long-task maximum | 204 ms | 231 ms | 241 ms | 329 ms |
| JS heap used | 6.15 MB | 6.39 MB | 5.23 MB | 6.04 MB |

## Interpretation

- App initialization is typically ready in about 0.72 s under 4× CPU throttling.
- The sidebar tree is the later milestone at roughly 1.25–1.34 s median.
- FCP is consistently below 250 ms at p95; LCP has a single-run outlier around 1.68 s.
- Long tasks reach 329 ms at the mobile p95, making the sidebar/topic-tree path a useful next optimization target.
- Keep the five-run distributions and artifact JSON as the source of truth; do not convert these measurements into hard-coded CI pass/fail thresholds until repeated baselines establish stable variance.

The benchmark workflow uploads the full per-run JSON and log as a 30-day artifact. It records page errors, console errors, failed requests, and HTTP failures when the app-ready mark times out.
