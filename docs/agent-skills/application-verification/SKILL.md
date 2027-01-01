---
name: application-verification
description: Verify BSME Reviewer user-visible behavior against the real static application using the repository's existing Playwright harness and registered browser-e2e task profile.
---

# BSME Reviewer application verification

## Purpose and authority

Use this playbook when changing or investigating user-visible application behavior, browser interactions, persistence, or learner journeys. It teaches the verification procedure; it does not create a new runner, task graph, validation policy, or acceptance authority.

Before acting, read:
- `AGENTS.md` and `CORE_RULES.md` for repository governance and invariants.
- `docs/browser-testing.md` for browser setup, interaction rules, and evidence behavior.
- `docs/app-feature-map.json` and `docs/agent-skills/application-verification/features/README.md` to select a mapped journey.
- The relevant subsystem contract and owning issue.

The integrated controller and risk-based validation policy remain owned by issue #977. The feature/domain audit remains owned by #954. This playbook is routed through the existing `browser-e2e` task profile; do not add a competing controller or invent a new task profile.

## Launch

The product is a static browser application; there is no persistent application server that must remain running between cases. The browser scripts own their temporary server and browser lifetimes.

From the repository root:

```sh
npm ci
node node_modules/playwright-core/cli.js install chromium
node scripts/browser/verify_study_persistence_browser.js
```

The Study persistence script starts a Python 3 static server bound to `127.0.0.1:4175`, launches the lockfile-pinned Playwright Chromium, loads the real application, and drives its Study UI. Ensure port 4175 is free before running it. Do not start a second copy against the same port or shared browser state.

For the shared harness readiness suite, run:

```sh
node scripts/browser/verify_browser_harness.js
```

That command starts its own ephemeral loopback server through `withBrowserCase`, checks desktop/mobile app readiness and browser-context isolation, and imports additional dedicated browser checks.

## Doctor

There is no separate read-only doctor for a persistent app instance because the static application and browser harness are started and torn down by each verification command. Do not mistake an arbitrary HTTP response or an already-open browser tab for a valid test instance.

Use `node scripts/browser/verify_browser_harness.js` as the disposable environment/readiness gate. It verifies the real app title, the `bsme:app-ready` signal, desktop/mobile viewport setup, and storage isolation. It is an executable browser check, not a read-only ping; it launches and closes its own test resources.

If startup or readiness fails, inspect the command output and any `browser-artifacts/` produced by the shared harness before attempting a feature journey.

## Drive

Select the narrowest mapped journey in the feature map. For the initial generic Study-session journey:

```sh
node --test test/study_session_test.js
node scripts/browser/verify_study_persistence_browser.js
```

For the complete registered browser suite, use the existing task profile:

```sh
npm run browser:e2e
```

Drive the real application through Playwright locator, keyboard, mouse, navigation, and reload APIs. Use stable IDs, ARIA attributes, and `data-*` selectors already present in the application. Fixture setup may seed isolated localStorage before application startup; it must not impersonate user actions through synthetic DOM clicks, dispatched events, or DOM/class mutation.

Assert visible outcomes and persisted effects together. A browser launch, app-ready mark, screenshot, or successful internal helper call alone is not a feature pass.

## Evidence

For each run, record:
- Repository and exact 40-character commit SHA.
- Node and Playwright/Chromium versions.
- Exact command, exit status, duration, and relevant test output.
- The browser viewport and synthetic fixture/preconditions.
- Relevant screenshot, trace, JSON diagnostics, Actions run, and artifact links, if actually produced.

The shared `withBrowserCase` harness writes a full-page screenshot, Playwright trace, and JSON diagnostics under `browser-artifacts/` on failure; it closes browser context, browser, and server in `finally`. Successful shared-harness runs do not retain traces by default.

The standalone Study persistence script writes selected checkpoint screenshots under `browser-artifacts/` and prints per-check JSON to stdout. It does not use the shared harness and does not automatically produce the same failure trace/diagnostic bundle. Do not claim otherwise. Preserve the Actions log or locally captured output with the exact revision when it is material.

Use synthetic learner fixtures only. Never copy real learner records, imported question-bank content, browser profiles, or personal data into artifacts, issues, or logs.

## Cleanup

The standalone Study persistence script closes its Playwright browser and sends SIGTERM to the Python server process it started in its `finally` block. The shared harness closes its own browser context, browser, and ephemeral server in `finally`.

Do not kill processes by name, terminate unrelated Python/Node processes, or remove evidence as part of cleanup. Keep generated screenshots and logs until the run has been reviewed and the evidence is no longer needed. If a run is interrupted before its `finally` block executes, inspect the exact process and port ownership before cleaning up; never guess.

## Helpers

No new helper is required for this first slice. Reuse:
- `scripts/browser/browser_test_harness.js` and `withBrowserCase`.
- `scripts/browser/verify_browser_harness.js`.
- `scripts/browser/verify_study_persistence_browser.js`.

Do not add a second browser harness or task profile to make this playbook appear more complete.

## Independent verification

For material or high-risk changes, use a human reviewer who did not implement the change or an independent deterministic/adversarial challenge process. Repository rule M-08 allows subagents only for wide search and read-only review; it does not let the author certify their own change, so independent verification must still be human or deterministic/adversarial. Give the verifier the exact candidate SHA, requirements, diff, contracts, and a focused challenge brief—not the implementer's conclusion. The verifier should look for omitted acceptance criteria, boundary cases, invalid assumptions, weak/vacuous assertions, incorrect persistence behavior, and mismatches between observed and claimed behavior.

Any patch after verification invalidates the prior exact-head result for the affected scope. Re-run relevant deterministic and browser checks on the final candidate SHA. Independent review supplements but never waives required deterministic checks, formal obligations, security controls, or repository governance.

## Evidence language

Distinguish:
- Implemented behavior from independently verified behavior.
- Unit/regression execution from real-browser observation.
- A formal model/reference theorem from production implementation correspondence.
- Passed checks from skipped, unavailable, or unverified checks.
- Software behavior from learner competence, retention, transfer, or learning efficacy.

Do not claim full feature coverage from one mapped journey. Do not equate Study completion, assessment availability, CI success, or a mastery score with demonstrated competence.

## Feature-map maintenance

The maintained feature index is `docs/agent-skills/application-verification/features/README.md`; the machine-readable map is `docs/app-feature-map.json`. Add a feature entry only after identifying its user entry point, actual drive path, observable end state, side effects, and gotchas from the repository. Keep the map synchronized with executable checks and mark unexecuted journeys as unverified. Do not add subject-specific curriculum journeys to this generic platform slice; those remain with their owning product workstream.

## Validation status

The initial mapped Study-session journey was driven through the real application on exact candidate SHA `fe0b54de4aaacaefc5ee0d634a9ecfe614414d4f` using the existing read-only `browser-e2e` profile. [Workspace run #52450867071](https://github.com/Afthen/bsme-reviewer/actions/runs/52450867071) ran `npm run browser:e2e` to exit code 0 in 235,782 ms; requested and checked-out SHAs match. The suite covered harness readiness, 29 learner journeys, Study persistence/reload, equation selection, pressure-unit behavior, and desktop/mobile/narrow-mobile interface checks.

The run continued from execution `exec-7e33b860-f76f-4b9e-b0c6-ac4a54526388` using checkpoint digest `f410c327ec5b557f228f872e2bedf54eba61025c192fd32a1ad49b35b66889a7`. All seven entries in the second artifact manifest were independently recomputed without mismatch; its patch was empty. The artifact preserves command output and structured request/result/checkpoint evidence. The profile has no separate success screenshot/trace path, and `node --test test/study_session_test.js` was not run. The scripts' finally-based cleanup path was inspected, but a separate post-run process inventory was not captured.

This verifies the selected generic Study software journey on the recorded revision only; it does not verify all product features or learner competence, retention, transfer, or pedagogical efficacy.
