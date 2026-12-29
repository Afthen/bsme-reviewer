# Study session lifecycle and recovery

## Sub-features

- Selecting generic Study activity lanes.
- Starting a Study session through the visible launcher.
- Persisting an active session and current activity checkpoint.
- Restoring the active session after page reload.
- Pausing, resuming, and completing a session where the selected deterministic/browser checks cover those transitions.

## How to get to it (user POV)

1. Open the application and navigate to the Study view.
2. Open the Study activity selector.
3. Select one or more activity lanes using the visible controls.
4. Start the session using the Study launcher.
5. Complete or checkpoint an activity, then reload to exercise recovery.

The initial automated route is implemented in `scripts/browser/verify_study_persistence_browser.js`; its selectors and fixture setup are the executable source for the current journey.

## Driving it with Playwright

From the repository root, with lockfile dependencies and Chromium installed:

```sh
node --test test/study_session_test.js
node scripts/browser/verify_study_persistence_browser.js
```

The browser script uses real Playwright interactions against the static application. It starts a Python HTTP server on loopback port 4175 and launches Chromium. The shared browser suite remains available through `npm run browser:e2e`.

The observable proof includes the rendered Study launcher/activity selector, the visible active-session state, and the persisted `bsme.studySession.v1` snapshot after the tested actions and refresh. The deterministic unit suite separately checks lifecycle and persistence contracts.

## Verification evidence

- Exact candidate SHA: `164d41ad877910d069ed25774fd3537a00223a9e`.
- Command: `npm run browser:e2e` through the existing read-only `browser-e2e` profile.
- Result: exit code 0 in 214,580 ms; [Actions run #52458122519](https://github.com/Afthen/bsme-reviewer/actions/runs/52458122519).
- Coverage included harness readiness, 29 learner journeys, Study persistence/reload, equation selection, pressure-unit behavior, and desktop/mobile/narrow-mobile interface checks.
- All seven manifest entries were independently recomputed; request/result/checkpoint identities match, checked-out SHA equals the requested candidate, and the patch is empty. The run continued from the prior execution/checkpoint.
- The workspace artifact retains command logs and structured evidence. No separate successful screenshot or trace is claimed because the profile declares no evidence paths.
- The deterministic command `node --test test/study_session_test.js` passed in the full `audit:rest` suite [#52457703676](https://github.com/Afthen/bsme-reviewer/actions/runs/52457703676); it is not included in `browser:e2e`.

## Gotchas

- The standalone browser script uses fixed port 4175. A second run can collide; confirm the port is free rather than killing an unrelated process.
- It owns its server and browser and closes them in a `finally` block. If interrupted, inspect process/port ownership before cleanup.
- It writes selected screenshots under `browser-artifacts/` and emits per-check JSON to stdout, but it does not provide the shared harness's automatic failure trace/diagnostics bundle.
- The shared harness captures failure screenshots, traces, and JSON diagnostics; passing shared-harness runs do not retain traces by default.
- Use synthetic local fixtures only. Never use personal learner data or exported learner records.
- A passing software journey does not demonstrate learner competence, delayed retention, transfer, or learning efficacy.
- This entry covers generic Study infrastructure only; it does not specify or verify subject curriculum, MESL content, Integrative Subject outcomes, or licensure-exam coverage.
