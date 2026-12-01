# Performance baseline and profiling protocol

This benchmark establishes a repeatable CPU-side baseline before optimization. It does not claim to measure browser rendering or mobile frame pacing.

## Node generation and derivation

Run from the repository root:

    npm ci
    npm run bench:baseline

The script loads a fixed prefix of the topic manifest, uses deterministic seeds, warms each topic, and reports JSON with median and p95 timings for problem generation and derivation, plus topic-load time. Keep Node version, platform, CPU count, warmup count, iteration count, and topic IDs with every result.

To profile CPU hot paths:

    node --cpu-prof scripts/benchmark_generation.js

For a constrained single-core Linux baseline, run the same command inside a container limited to one CPU:

    docker run --rm --cpus=1 -v "$PWD":/app -w /app node:24-bookworm sh -lc "npm ci && npm run bench:baseline"

Do not compare a normal run to a throttled run as if they were the same hardware class. Record both separately. The benchmark intentionally does not alter correctness tests or reduce test coverage.

## Browser rendering and mobile animation

Use a production build or the same served application revision for every comparison.

1. Open Chrome DevTools Performance and enable CPU throttling at 4x, then repeat at 6x.
2. Record a cold load, first problem generation, solution expansion/collapse, answer submission, mastery sidebar opening, and a long scroll through the topic list.
3. Capture at least 10 repetitions after one warm-up. Record median and p95 frame duration, long tasks, scripting time, layout, paint, and dropped frames.
4. Repeat with the device emulation viewport matching a 360x800 mobile screen. Keep network throttling separate from CPU throttling and record both settings.
5. Repeat with the reduced-motion preference enabled and verify that essential state transitions remain understandable without animation.

For real-device confirmation, repeat the same scenario on a low-end Android device. Emulation is a reproducible approximation, not a substitute for a physical-device measurement.

## Automated interaction baseline

The browser workflow also runs end-to-end interaction profiling through `scripts/benchmark_browser_startup.js`. Its `interaction_devices` report is separate from cold-start/sidebar measurements.

- Desktop: 1365×900; mobile: 390×844.
- Chromium on a GitHub Actions Linux runner with 4× CPU throttling.
- Ten fresh browser contexts per viewport, each with a clean session and the fixed topic `shafting_rigidity_deflection`.
- Measures problem-mode generation, wrong-answer feedback, solution reveal/collapse, problem regeneration, Study-session start, and skip-to-summary transition.
- Captures long-task count, total duration, and maximum duration during the interaction sequence.
- Timing starts immediately before the user action and ends only after the expected DOM state is observed. It is not merely event-handler execution time.

Reference run `46542783680` at commit `23e84fa8d09fe97c2580515863ad53140cea1002` (full suite `46542798338`):

| Interaction | Desktop median / p95 | Mobile median / p95 |
|---|---:|---:|
| Problem-mode generation | 380.5 / 428.5 ms | 344.9 / 455.1 ms |
| Answer feedback | 113.3 / 191.6 ms | 113.0 / 150.9 ms |
| Solution reveal | 153.8 / 174.6 ms | 133.9 / 237.3 ms |
| Solution collapse | 265.7 / 341.4 ms | 272.2 / 280.6 ms |
| Problem regeneration | 169.8 / 202.0 ms | 143.6 / 177.9 ms |
| Study-session start | 155.2 / 205.5 ms | 145.1 / 176.3 ms |
| Skip to summary | 74.7 / 85.2 ms | 62.7 / 83.1 ms |

These values are a runner-specific reference, not device-independent SLAs. Compare only against runs with the same viewport, CPU throttle, topic, repetition count, browser version, and runner class. A changed measurement scenario requires a new baseline rather than a direct comparison.

## Optimization acceptance

- Profile first; optimize the measured hot path rather than guessing.
- Prefer transform and opacity for animation. Avoid repeatedly animating layout properties such as height, max-height, or all when a composited transition is viable.
- Batch DOM reads/writes and avoid layout thrashing.
- Respect reduced-motion preferences.
- Keep functional tests and mathematical/unit invariants unchanged. Performance improvements must not weaken correctness or test coverage.
- Report before/after median and p95 under identical conditions, including the exact commit SHA and benchmark configuration.


## Application CPU baseline

Run `npm run bench:app` to measure the application hot paths that are not covered by `npm run bench:baseline`:

- loading all repository MCQ banks;
- selecting a 25-question batch across the full bank inventory;
- legacy per-set statistics/mastery wrappers versus one-snapshot summaries;
- flattening MCQ mastery replica histories and appending one attempt;
- loading the topic inventory; and
- building, summarizing, and sorting the mastery tree.

The benchmark uses synthetic mastery data in Node's in-memory storage fallback. It does not access browser localStorage or a user's saved progress. The dedicated `App Performance Baselines` workflow runs on `perf/**` branches and uploads the generation and application JSON reports as artifacts.

These CPU timings do not measure browser startup, CDN/network delay, layout, paint, animation, or mobile frame pacing. Those require browser profiling at desktop and mobile viewports. Report before/after median and p95 on the same runner, Node version, data volume, and benchmark configuration.
