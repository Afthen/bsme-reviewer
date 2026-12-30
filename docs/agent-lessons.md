# Agent lessons

Canonical lessons log. One file. Update entries in place; do not append receipts or changelogs.

Required fields per entry: Date, Area, Symptom, Cause, Prevention, Status.

## Deploy gate
- Date: 2026-12-30
- Area: deploy
- Symptom: Pages deploy only ran on manual dispatch; six merges did not publish; noticed only on live check.
- Cause: workflow_dispatch-only condition in deploy.yml.
- Prevention: after any merge, compare release.json sourceSha with main (machine check in CI).
- Status: closed

## Alias paths on a subpath
- Date: 2026-12-30
- Area: pages subpath
- Symptom: import map aliases mapped to root-absolute values like /src/core/, which 404 on GitHub Pages under /bsme-reviewer/.
- Cause: root-relative import map values.
- Prevention: test/site_base_paths_test.ts and the subfolder boot check.
- Status: closed

## Windows path handling
- Date: 2026-12-30
- Area: Windows paths
- Symptom: scripts/browser/verify_subfolder_boot.ts needed several tries: path.resolve treated a leading / as absolute, and the generated .cjs server file had backslash escaping problems.
- Cause: URL paths passed to path.resolve; backslash escaping in generated .cjs.
- Prevention: do not pass URL paths to path.resolve; test on both path separators.
- Status: closed

## Local full test hang
- Date: 2026-12-30
- Area: browser tests
- Symptom: npm test hung on engineering_economics_problem_test.js and derivation_matrix_test.js under Playwright on Windows.
- Cause: full matrix run on Windows is slow and unstable.
- Prevention: run only affected tests first with npm run test:changed, then use CI for the full matrix (process rule).
- Status: open

## Silent long turn
- Date: 2026-12-30
- Area: agent runs
- Symptom: a cloud Code turn ran about an hour with no visible output and had to be stopped and nudged; a cloud runner restart interrupted it without a status line.
- Cause: long-running turn with no progress reporting.
- Prevention: report a one-line status when resuming after a runner restart, keep turns short, start long checks in the background (process rule).
- Status: open

## Stale task profile after deleting sync workflow
- Date: 2026-12-30
- Area: agent workspace
- Symptom: PR #1041 CI failed on `rest` because `test/agent_workspace_test.js` found the `governance-checks` profile still referencing the deleted generated-output sync flow.
- Cause: `scripts/agent-workspace/tasks.json` kept a stale command and description after the sync workflow and its profile script were removed.
- Prevention: when deleting a workflow or profile, update `scripts/agent-workspace/tasks.json` and run `test/agent_workspace_test.js` before pushing.
- Status: closed
