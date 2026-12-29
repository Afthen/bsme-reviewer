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
- `docs/app-feature-map.json` to select a mapped journey and discover its executable checks.
- The relevant subsystem contract and owning issue.

The integrated controller and risk-based validation policy remain owned by issue #977. The feature/domain audit remains owned by #954. This playbook is routed through the existing `browser-e2e` task profile; do not add a competing controller or invent a new task profile.

## Verification procedure

1. **Bind the work to an exact revision.** Record the candidate commit SHA and ensure the worktree is clean. Do not report a run against a branch name alone.
2. **Select the narrowest relevant journey.** Use the feature map and changed-path/risk context. If no mapped journey covers the change, state that gap and derive checks from the owning contract; do not imply that the map is complete.
3. **Inspect the existing verification route.** Prefer the existing browser harness, Playwright scripts, unit tests, and registered task profiles. Do not create another browser server or framework merely to make a check easier.
4. **Prepare a safe environment.** Use the lockfile-pinned Node/Playwright/Chromium versions. Install dependencies with `npm ci`; use the documented browser installation procedure. Use synthetic fixtures and isolated browser contexts. Never use or export real learner data.
5. **Run deterministic checks first.** Execute the mapped unit/regression checks and strict type/generated-output checks appropriate to the changed paths.
6. **Drive the real application.** For browser acceptance, run the mapped script or the existing `browser-e2e` profile (`npm run browser:e2e`). Wait for the real `bsme:app-ready` mark. Perform user actions with Playwright locator, keyboard, mouse, navigation, and reload APIs. Fixture setup may seed isolated storage before the application starts; do not impersonate user actions with synthetic DOM clicks, dispatched events, or DOM/class mutation.
7. **Inspect observable effects.** Assert visible UI outcomes, relevant persisted state, expected navigation, and absence of unexpected page/console/network/server errors. A browser launch, screenshot, or app-ready mark alone is not a journey pass.
8. **Preserve exact evidence.** Record repository, commit SHA, Node/browser versions, command, exit status, duration, and relevant Actions run/artifact links. The shared harness writes screenshot, Playwright trace, and JSON diagnostics on failure; successful traces are not retained by default. Never claim an artifact exists unless it was actually produced and inspected.
9. **Clean up and report.** Let the harness close browser contexts, browsers, and servers; clean only artifacts created by the run when appropriate. Report passed, failed, skipped, unavailable, and out-of-scope checks separately.

## Independent verification

For material or high-risk changes, ask a verifier who did not implement the change to inspect the requirements, diff, contracts, and evidence independently. Give the verifier the exact candidate SHA and a focused challenge brief, not the implementer's conclusion. The verifier should look for omitted acceptance criteria, boundary cases, invalid assumptions, weak/vacuous assertions, incorrect persistence behavior, and mismatches between observed and claimed behavior.

Any patch after verification invalidates the prior exact-head result for the affected scope. Re-run relevant deterministic and browser checks on the final candidate SHA. Independent review supplements but never waives required deterministic checks, formal obligations, security controls, or repository governance.

## Evidence language

Distinguish:
- Implemented behavior from independently verified behavior.
- Unit/regression execution from real-browser observation.
- A formal model/reference theorem from production implementation correspondence.
- Passed checks from skipped, unavailable, or unverified checks.
- Software behavior from learner competence, retention, transfer, or learning efficacy.

Do not claim full feature coverage from one mapped journey. Do not equate Study completion, assessment availability, CI success, or a mastery score with demonstrated competence.

## Generic Study-session lifecycle example

The initial feature-map slice is `study-session-lifecycle-and-recovery`. It is deliberately limited to generic Study-session infrastructure and excludes subject-specific curriculum or Integrative Subject work.

Useful existing commands include:

```sh
node --test test/study_session_test.js
node scripts/verify_study_persistence_browser.js
npm run browser:e2e
node scripts/verify_browser_harness.js
```

The standalone Study persistence script currently owns a separate loopback server on port 4175 rather than using `withBrowserCase`. Treat that as a documented integration boundary; do not silently assume shared-harness artifact or cleanup behavior. Any convergence change must be separately justified and verified.
