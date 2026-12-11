# Browser Testing

Browser-facing behavior is verified against the real application served from the repository root in Playwright/Chromium. The canonical GitHub Actions entry point is [`.github/workflows/browser-performance.yml`](../.github/workflows/browser-performance.yml). It pins the Playwright package and runner/browser cache key together; update those values as one toolchain decision.

## Local setup

Use the repository Node version from `.nvmrc` (currently Node 22.16.0), then:

```sh
npm ci
npm run gen:registry
npm install --no-save --no-package-lock playwright@<workflow-pinned-version>
npx playwright install chromium
node scripts/verify_browser_harness.js
```

The workflow's `PLAYWRIGHT_VERSION` environment value is the single version authority; substitute that value for `<workflow-pinned-version>` in the local install command. The Chromium build is the one installed by that Playwright CLI version. The package is intentionally not added to the product dependency graph in this phase; the existing browser workflow is the single version authority while the harness and journey coverage are consolidated. Do not independently upgrade the package or browser cache key.

## Shared harness

`scripts/browser_test_harness.js` exports `withBrowserCase(options, callback)`. Each case receives:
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

- `scripts/verify_study_persistence_browser.js` verifies the shared question quota, Test-only whole-session deadline, MCQ-only availability cap, mixed-session redistribution, one-question MCQ queue entries, refresh recovery, and timeout behavior in both MCQ Review and Problem Generation.
- `scripts/verify_learner_journeys_browser.js` verifies learner-facing Study journeys, including early skip/end behavior and finite one-question fixtures where a terminal state is expected.

Study must have no timer control, countdown DOM, per-question timeout state, or forced advance. Test's deadline is one absolute persisted timestamp across eligible activity transitions and refresh. On expiry, the active checkpoint is retained; an exposed unanswered question is recorded as presented but not as an incorrect attempt, and a task that failed before learner exposure does not consume a question slot. Mixed sessions must continue filling the quota from other selected activity lanes after an MCQ bank is exhausted. MCQ-only sessions must disclose the exact unique available count when the requested quota is larger than the selected bank pool.

The planner and command-dispatch unit tests complement these journeys but do not replace them. Browser checks must assert the rendered question, visible progress, timer ownership, and persisted state; a passing pure planner test is not evidence that the production launcher or engine adapters work.


## GitHub Codespaces

The repository-owned `.devcontainer/devcontainer.json` prepares a Codespace for the same browser harness used by CI. Create a Codespace from the branch or PR to use this environment. Its post-create script:

1. Reads the exact Node version from `.nvmrc`, installs it through the image's `nvm`, and verifies the active runtime.
2. Runs `npm ci`.
3. Reads `PLAYWRIGHT_VERSION` from the canonical browser workflow rather than maintaining a second Playwright version pin.
4. Installs that Playwright package without changing `package.json` or `package-lock.json`, installs Chromium system dependencies and the matching browser, generates registries, and verifies the shared browser harness.

The first creation downloads Node/browser packages and Chromium system dependencies; allow the post-create command to finish before running tests. If setup fails, preserve the complete terminal output and the exact Codespace image/runtime details. Do not bypass a failed version or dependency check.

### Verification commands

Run focused checks while investigating a specific finding:

```sh
node --test test/<focused_test>.js
node scripts/verify_browser_harness.js
node scripts/verify_learner_journeys_browser.js
node scripts/verify_equation_selection_browser.js
node scripts/verify_katex_privacy_browser.js
node scripts/verify_study_persistence_browser.js
node scripts/verify_pressure_unit_browser.js
node scripts/verify_github_interface.js
node scripts/verify_spatial_visual.js
```

At an audit or PR boundary, run the complete repository gate:

```sh
npm test
npm run audit
```

The browser harness writes failure screenshots, traces, and diagnostics under `browser-artifacts/`; the spatial visual verifier writes rendered evidence under `artifacts/`. Keep these outputs attached to the corresponding audit finding or PR when they are material evidence. Codespaces viewport emulation remains distinct from validation on a physical mobile device.
