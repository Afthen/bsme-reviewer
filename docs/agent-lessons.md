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

## Removed Level 1 agent workspace and Level 0 fallback
- Date: 2026-12-30
- Area: repository governance
- Symptom: The Level 1 agent workspace and Level 0 fallback became dead weight after work moved to one Code chat per task.
- Cause: The workspace layer, its task profiles, and fallback rule no longer matched the operating model.
- Prevention: Remove the whole layer in one batch and update all tests, baselines, and docs that referenced it.
- Status: closed

## Workflow required compiled governance output that is no longer committed
- Date: 2026-12-30
- Area: CI governance
- Symptom: The branch-lifecycle audit failed because it required `scripts/governance/structured-text.cjs`, which is generated and no longer committed.
- Cause: The reusable core workflow called `require()` on generated CommonJS files before building them.
- Prevention: Build governance scripts with `npm run build:tooling` before any workflow step that requires them, or avoid requiring generated output.
- Status: closed

## Agent guidance verifier generalisation
- Date: 2026-12-30
- Area: agent guidance
- Symptom: Reusable guidance checks were mixed into the candidate-specific pstack verifier; moving them required care to avoid duplicate function declarations.
- Cause: The verifier combined candidate diff checks with reusable file checks; splitting them exposed hoisting and duplicate-declaration errors.
- Prevention: Keep reusable checks in validateAgentGuidance and call it from validateSnapshot; run typecheck:node after refactoring.
- Status: closed
