---
name: correction
description: Turn recurring, source-backed agent mistakes into the highest-level durable repository constraint, with a regression that demonstrates the old failure and a verified fix.
---

# Correction workflow

## Purpose and authority

Use this playbook when the operator corrects an agent, a review finds a repeated engineering mistake, a revert exposes a recurring defect, or a workaround appears in the repository. The goal is to make the next agent unable to repeat the mistake, not to add another paragraph telling agents to be careful.

This playbook owns the investigation and correction record. Production fixes remain with the issue/PR that owns the affected subsystem. Do not edit another agent's product work or the integrated controller to make a correction example fit this skill. Record the evidence, identify the owner, and coordinate through the owning issue.

## Find mistake classes

Inspect, in order:
1. The operator's explicit corrections relevant to the task.
2. Recent commits, reverts, failed runs, and follow-up fixes.
3. PR review comments and their resolutions.
4. Agent instruction files, task profiles, and comments that document workarounds.
5. Existing ADRs and tests describing known failure boundaries.

Group evidence by the underlying mistake, not by superficial wording. A class becomes recurring only after at least two independent occurrences are documented. Two functions in one file can be two occurrences only when they represent distinct state boundaries or call paths; repeated references to the same incident do not count twice.

If the evidence does not meet the threshold, record it as a single observation or leave it out. Do not invent a recurrence to justify an architectural change.

## Choose the highest effective enforcement level

Try these in order and record why each higher level does not apply:

1. **Architecture:** one owner for state, one supported operation, explicit boundary between absent/valid/invalid, remove unsafe fallback paths.
2. **Types and contracts:** make invalid states unrepresentable and require callers to handle explicit result variants.
3. **Static checks:** add a lint or CI check whose error identifies the invalid pattern and its supported replacement. Prefer checks that fail only when a change adds more instances.
4. **Behavioral regression:** test observable behavior, original bytes/state preservation, and non-mutation on invalid input.
5. **Documentation:** use only for residual judgment that cannot be encoded above.

Do not weaken validation to make corrupted state pass. Do not convert invalid persisted learner evidence into an empty ledger or treat malformed state as absence.

## Prove the correction

For each correction case, record:
- At least two independent source locations or repeated incidents.
- The prior failure behavior and concrete user impact.
- The owning issue/PR and the exact source revision.
- The enforcing architecture/type/lint/test and its exact file path.
- A negative regression designed around the real historical failure.
- The exact command, run ID, source SHA, and result.

A green run on the fixed code is not, by itself, proof that the regression catches the old behavior. When practical, replay the test against the historical bad revision or a controlled scratch variant and record the red result. If that has not been done, explicitly mark the red-on-old proof as outstanding; do not claim the correction fully proven.

### Avoid prose-coupled meta-tests

For documentation and skill contracts, assert structured evidence fields and required semantic concepts rather than entire explanatory sentences. Exact-string checks are appropriate for stable identifiers, schema keys, commands, pinned toolchain versions, and measured evidence values; they are usually inappropriate for narrative wording. When a wording change breaks a meta-test, first determine whether the test protects a real invariant. Correct the test if it is coupled to prose; do not rewrite accurate documentation merely to satisfy a stale sentence assertion.

Run one correction class per commit. After every failed experiment, restore the original code and verify the worktree/branch is back to the intended candidate. Preserve failure logs and decision evidence; do not leave scratch changes in the owning PR.

## Keep the correction ledger

The machine-readable ledger is `docs/agent-corrections/ledger.json`. Each case must include:
- Stable case ID and status.
- Two or more independent occurrences with source paths and symbols.
- Corroborating ADR/review/commit evidence.
- Owning issue and PR; do not take over unrelated product changes.
- Negative-regression test paths, exact head SHA, run ID, and conclusion.
- Whether the historical bad revision was actually replayed.
- The next action needed to close remaining proof gaps.

The ledger completeness test is `test/agent_correction_ledger_test.ts`. It validates record structure and source-path existence; it does not substitute for running the underlying behavioral regressions.

A CI schema check (`scripts/ci/validate_correction_ledger.ts`, wired into `scripts/ci/run_tests.ts`) enforces the same contract on every test run: required fields present, cited source paths present, and each negative-regression test file present in the repo.

### Distinguish workflow, preflight, and audit results

A workflow-level conclusion of success does not mean every job or gated audit passed. Inspect the job-level conclusions and the preflight/audit/mark-complete steps before reporting verification status.

- Report workflow conclusion, preflight result, audit-job result, and mark-complete result separately.
- Inspect and record the audit job conclusion independently. Say the audit passed only when that job's conclusion is `success`.
- If the audit job is `skipped`, report it as skipped and preserve the exact reason (for example, `pull-request-is-draft`). A successful preflight is not an audit pass.
- Do not promote a draft or change PR readiness merely to force a gated audit to run.

## Review and maintenance

For material corrections, a human reviewer who did not implement the change or an independent deterministic/adversarial process must challenge the failure classification, evidence independence, test quality, and whether a higher enforcement level would work. Repository rule M-08 allows subagents only for wide search and read-only review; the author cannot certify the correction alone.

After the fix lands, search again for the same unsafe pattern in adjacent boundaries. Update the ledger only when the owning fix and evidence are current. Remove a correction rule only when the bad state is no longer representable or the enforcing check proves it cannot recur.

Do not edit protected repository-wide agent instructions or workflow permissions without the approval required by the repository contract. Until such a rule is approved there, keep the correction routed through this playbook and the existing task documentation.
