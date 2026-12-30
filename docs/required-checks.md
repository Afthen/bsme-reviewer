# Required checks for `main`

`main` is protected. Branch protection is enabled (classic rule, 0 approvals, strict up-to-date, linear history, no bypass). The following checks are currently required before merge:

- `browser-baseline`
- `full`
- `review-corpus`
- `rendered-visuals`
- `rest`
- `targeted`
- `ui-quality`
- `typescript`

`matrix` and `enforce` will be added back after this PR merges. `matrix` is now a single summary check (one job named exactly `matrix`) that fails if any of its 16 shards fails or is cancelled; the shards themselves run as `matrix-shards`.

These names are the check names produced by `.github/workflows/tests.yml`, `.github/workflows/ui-quality.yml`, `.github/workflows/browser-performance.yml`, `.github/workflows/spatial-visual.yml`, and `.github/workflows/statement-review-corpus.yml`.

`npm run verify:agent-rules` runs inside the `typescript` job and covers hand-written JavaScript, committed generated output, folder direction, import depth, and the Node TypeScript ratchet. `verify:generated` and `verify:types` also run there.

The `branch-protection-audit.yml` workflow's tracking issue for an unprotected `main` can be closed now that `main` is protected.