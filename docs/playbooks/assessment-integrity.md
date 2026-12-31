# Assessment integrity playbook

## When it applies

Use this playbook when you change anything that affects grading, scoring, answer correctness, distractors, or learner-facing assessment results.

## Checks to run

- `npm run verify:types`
- `node test/typescript_migration_inventory_test.js`
- The assessment and MCQ tests that cover the changed path (see `scripts/ci/ci_verification_plan.mjs`).
- For generated questions, verify the single defensible answer and distinct misconception-backed distractors.

## Words to use

- Say "observed" for evidence you saw. Say "not run" for anything you did not run. Never call a skipped check passed.
- Separate assisted from independent measurement. Do not present assessment availability as demonstrated learner competence.

## What must never happen

- Never change a correct answer or scoring rule to make a test pass.
- Never commit real learner data, imported question banks, or browser profiles.
- Never weaken an assertion without a stated reason and evidence.
- Never add AI/ML/LLM features (owner-approved product boundary).
