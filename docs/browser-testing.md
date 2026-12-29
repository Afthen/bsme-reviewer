# Browser Testing

Browser-facing behavior is verified against the real application served from the repository root in Playwright/Chromium. The canonical GitHub Actions entry point is [`.github/workflows/browser-performance.yml`](../.github/workflows/browser-performance.yml). It pins the Playwright package and runner/browser cache key together; update those values as one toolchain decision.

## Local setup

Use the repository Node version from `.nvmrc` (currently Node 22.16.0), then:

```sh
npm ci
npm run gen:registry
node node_modules/playwright-core/cli.js install chromium
node scripts/browser/verify_browser_harness.js
```

`playwright-core` is a pinned development dependency in `package.json` and `package-lock.json`; the browser CLI and Node API therefore use the same version after `npm ci`. The package is development-only and is not part of the product bundle. Browser cache keys include the lockfile hash so an API/browser version change invalidates the cache together.

## Shared harness

`scripts/browser/browser_test_harness.js` exports `withBrowserCase(options, callback)`. Each case receives:
- A real static HTTP server bound to loopback on an ephemeral port.
- A fresh Playwright Chromium browser and isolated browser context.
- A page that has navigated to the actual application and waited for the existing `bsme:app-ready` performance mark.
- Optional deterministic random seed and localStorage preconditions, applied only in that test context.
- Runtime diagnostics for uncaught page errors, console errors, failed requests, and HTTP 5xx responses.

On failure, the harness writes a full-page screenshot, Playwright trace, and JSON diagnostics under `browser-artifacts/`. It closes the browser context, browser, and server in `finally` cleanup. Successful runs do not retain traces.

## Interaction rules

Use Playwright locator, keyboard, mouse, navigation, and reload APIs for the actions being tested. Fixture setup may establish isolated localStorage/IndexedDB preconditions, but must not impersonate a learner action by calling DOM `.click()`, dispatching synthetic events, or mutating application DOM/classes. Pair internal diagnostics with assertions about visible UI outcomes. Do not treat a successful browser launch or screenshot as a user-journey pass.

Desktop/mobile viewport emulation is not real-device validation. Record the exact viewport and browser environment in test output. Keep performance measurements separate from functional pass/fail claims.


## Study/Test session acceptance

The session acceptance journeys use the real Study launcher, session planner, activity adapters, browser rendering, and persisted state:

- `scripts/browser/verify_study_persistence_browser.js` verifies the shared question quota, Test-only whole-session deadline, MCQ-only availability cap, mixed-session redistribution, one-question MCQ queue entries, refresh recovery, and timeout behavior in both MCQ Review and Problem Generation.
- `scripts/browser/verify_learner_journeys_browser.js` verifies learner-facing Study journeys, including early skip/end behavior and finite one-question fixtures where a terminal state is expected. Its MESL reference-provenance journey also exercises the lazy engineering knowledge graph: explicit user-triggered loading (including an assertion that the graph loader is absent from startup requests), all four resolution controls, relation selection, and a filtered quantity result. This remains browser acceptance work until the hosted Chromium journey passes on the exact PR head.

Study must have no timer control, countdown DOM, per-question timeout state, or forced advance. Test's deadline is one absolute persisted timestamp across eligible activity transitions and refresh. On expiry, the active checkpoint is retained; an exposed unanswered question is recorded as presented but not as an incorrect attempt, and a task that failed before learner exposure does not consume a question slot. Mixed sessions must continue filling the quota from other selected activity lanes after an MCQ bank is exhausted. MCQ-only sessions must disclose the exact unique available count when the requested quota is larger than the selected bank pool.

The planner and command-dispatch unit tests complement these journeys but do not replace them. Browser checks must assert the rendered question, visible progress, timer ownership, and persisted state; a passing pure planner test is not evidence that the production launcher or engine adapters work.


## PR verification tiers

On the current `main` base, `tests.yml` has a pull-request trigger, but PR events run only the changed-area targeted regression and strict TypeScript; the 16-shard matrix, REST audit, and aggregate gate require a push or full `workflow_dispatch`. The current `main` versions of `browser-performance.yml`, `ui-quality.yml`, `spatial-visual.yml`, and `statement-review-corpus.yml` have push and `workflow_dispatch` triggers but no pull-request triggers. This staging branch adds ready-PR triggers and draft gates to those four workflows, but GitHub evaluates pull-request workflows from the base branch, so those proposed triggers do not become active for PR #879 until merged. `performance-baselines.yml` is `perf/**` push/manual only and does not compare candidates with an accepted baseline or enforce budgets. All five workflow families support `workflow_dispatch` on a selected branch; the connected GitHub integration cannot initiate that dispatch. On branches where the proposed browser-performance PR trigger is active, benchmarks use 3 startup and 10 interaction repetitions for a directional signal; main/manual runs retain 10/20 sampling. Functional learner journeys and persistence checks are not replaced by the reduced benchmark sample.

## Hosted verification (no Codespaces required)

The canonical GitHub Actions workflow installs the pinned Playwright/Chromium toolchain and runs the browser harness on the exact PR head. The harness dispatcher also runs the dedicated KaTeX privacy/offline-fallback and sidebar keyboard/focus probes, so both regressions are part of the existing hosted browser gate without editing protected workflow files.

No Codespaces creation, terminal handoff, or owner-run Codespaces command is required for repository verification. Use the hosted workflow artifacts for screenshots, traces, and diagnostics. CI viewport emulation remains distinct from validation on a physical mobile device.

### Verification commands

Run focused checks while investigating a specific finding:

```sh
node --test test/<focused_test>.js
node scripts/browser/verify_browser_harness.js
node scripts/browser/verify_learner_journeys_browser.js
node scripts/browser/verify_equation_selection_browser.js
node scripts/browser/verify_katex_privacy_browser.js
node scripts/browser/verify_study_persistence_browser.js
node scripts/browser/verify_pressure_unit_browser.js
node scripts/browser/verify_github_interface.js
node scripts/browser/verify_spatial_visual.js
```

At an audit or PR boundary, run the complete repository gate:

```sh
npm test
npm run audit
```

The browser harness writes failure screenshots, traces, and diagnostics under `browser-artifacts/`; the spatial visual verifier writes rendered evidence under `artifacts/`. Keep these outputs attached to the corresponding audit finding or PR when they are material evidence. CI viewport emulation remains distinct from validation on a physical mobile device.
