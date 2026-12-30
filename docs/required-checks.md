# Required checks for `main`

`main` is currently unprotected. The owner must enable branch protection for `main` and require these checks before merge:

- `enforce`
- `full`
- `matrix`
- `rest`
- `targeted`
- `typescript`
- `ui-quality`
- `browser-baseline`
- `rendered-visuals`
- `review-corpus`
- `agent-guidance`

These names are the check names produced by `.github/workflows/tests.yml`, `.github/workflows/ui-quality.yml`, `.github/workflows/browser-performance.yml`, `.github/workflows/spatial-visual.yml`, and `.github/workflows/statement-review-corpus.yml`.

`npm run verify:agent-rules` runs inside the `typescript` job and covers hand-written JavaScript, committed generated output, folder direction, import depth, and the Node TypeScript ratchet. `verify:generated` and `verify:types` also run there.

Until protection is enabled, `.github/workflows/branch-protection-audit.yml` opens or updates a tracking issue when the GitHub API shows `main` as unprotected.