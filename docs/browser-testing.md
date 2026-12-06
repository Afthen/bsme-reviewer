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
