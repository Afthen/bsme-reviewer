# Release playbook

## When it applies

Use this playbook when you prepare, verify, or deploy a release, including Pages deployment.

## Checks to run

- `npm run build`
- `npm run verify:types`
- The full validation set that applies to the changed paths (see `scripts/ci/ci_verification_plan.mjs`).
- Verified Pages deployment for the merged `main` SHA before reporting live.

## Words to use

- Say "deployed" only after the Pages deployment for the exact `main` SHA is verified. Say "not deployed" otherwise.

## What must never happen

- Never report a change as live before Pages deployment for the merged `main` SHA is verified.
- Never force-push or blind-reset `main`.
- Never skip a required check to speed up a release.
- Never merge without exact-head verification.
