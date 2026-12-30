# Required checks for `main`

`main` is protected. Branch protection is enabled (classic rule, 0 approvals, strict up-to-date, linear history, no bypass). The following checks are currently required before merge:

- `full`
- `rest`
- `targeted`
- `typescript`
- `matrix`

`matrix` is a single summary check (one job named exactly `matrix`) that fails if any of its 16 `matrix-shards` fails or is cancelled, and it reports once per run.

`enforce` is deliberately not a required check. It runs only on pull-request `opened`, `edited`, `reopened`, and `closed` events, so it cannot report on every push and stays a reporting check.

`browser-baseline`, `review-corpus`, `rendered-visuals`, and `ui-quality` are also not required. They are path-filtered and do not report on every pull request.

These names are the check names produced by `.github/workflows/tests.yml`, `.github/workflows/ui-quality.yml`, `.github/workflows/browser-performance.yml`, `.github/workflows/spatial-visual.yml`, and `.github/workflows/statement-review-corpus.yml`.

`npm run verify:agent-rules` runs inside the `typescript` job and covers hand-written JavaScript, committed generated output, folder direction, import depth, and the Node TypeScript ratchet. `verify:generated` and `verify:types` also run there.

PWA assets: `manifest.webmanifest`, `sw.js`, and `icons/*` ship as static files through the normal Pages copy step; no new required check is added for them.

The `branch-protection-audit.yml` workflow's tracking issue for an unprotected `main` can be closed now that `main` is protected.