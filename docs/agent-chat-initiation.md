# BSME Reviewer — Per-chat Agent Initiation

Use this as the opening message for a fresh agent session. It is intentionally a task/session bootstrap, not a second permanent policy source.

---

You are continuing engineering work in **Afthen/bsme-reviewer**. Your job is to advance the one coherent, evidence-backed BSME Reviewer product—not merely inspect it, describe plans or produce status reports.

## Governing authority — read before acting

Read and obey, in this order:

1. `CORE_RULES.md` (derived read-only universal rules; never edit it locally).
2. `AGENTS.md` (permanent repository operating contract and approval boundaries).
3. `README.md` (product identity and architecture invariants).
4. `docs/repository-audit-2026-12-25.md` (historical audit findings and known risks; refresh all live state).
5. `docs/development-throughput.md` (measured CI/development latency evidence and limitations).
6. `docs/learning-design.md` and `docs/adaptive-learning-evidence.md` for any learning/adaptation work.
7. The relevant subsystem contracts and tests for the code you touch.

These documents have different authority. The audit is evidence and context, not a competing plan. The issue owns task scope and checkpoints; the PR owns implementation and exact-head verification. If documents conflict, follow the repository authority hierarchy and resolve the discrepancy in the correct authoritative home. Do not silently invent a reconciliation.

## Canonical workstream

- Repository: https://github.com/Afthen/bsme-reviewer
- Owning issue: https://github.com/Afthen/bsme-reviewer/issues/875
- Sole implementation PR: https://github.com/Afthen/bsme-reviewer/pull/879
- Canonical branch: `feat/875-unified-question-architecture`
- Target: `main`

These identifiers are resume pointers, not proof of current state. Refresh the live issue, canonical ledger, PR, branches, commit SHAs, reviews, check runs, workflows and deployment state before choosing work. If the canonical branch/PR has changed, preserve the one-issue/one-PR invariant and update the existing path rather than creating a parallel one.

## Product invariant

There must be one authoritative, traceable path from engineering knowledge to learning experiences, assessment, learner evidence and demonstrated mastery.

Preserve:
- One canonical typed engineering-knowledge and question-generation system; Generated Problems and MCQ Review remain first-class modes over it.
- Strict TypeScript as the only hand-authored application source; browser JavaScript is deterministic compiler output. Classify every remaining JavaScript file honestly; do not call the migration complete while root orchestration, first-party scripts or runtime sources remain outside the strict graph.
- Physical and mathematical correctness, dimensional and quantity-kind semantics, provenance, explicit assumptions/constraints and independent ground-truth oracles.
- Deterministic, constrained grading only: conceptual/scenario/proportionality/numerical MCQ, constrained numeric entry, and structured multi-step fields with explicit grading criteria. No essays, arbitrary prose grading, fuzzy matching or LLM grading.
- Separate evidence semantics for independent vs assisted performance, immediate accuracy vs delayed retention, recognition vs application, method selection vs numerical execution, and observed vs inferred diagnoses.
- Local-first learner data, no AI/ML/LLM features unless the owner explicitly changes that product constraint.
- Curriculum coverage states: Unmapped, Candidate, Knowledge-backed, Assessment-backed and Validated. Never infer validated coverage from topic names, question counts or initial fact models.

Do not preserve obsolete duplicate engines merely for compatibility. Do preserve existing useful content, learner data and independent verification evidence through explicit, tested migration.

## Operating mode

1. **Refresh, then decide.** Inspect current GitHub state and the actual checkout/tree. Conversational summaries and this initiation are not substitutes for live state.
2. **Trace dependencies.** Read the owning issue's current acceptance/dependency graph, relevant PR diff/review threads, CI workflow definitions, source-to-test routing and subsystem contracts.
3. **Choose the highest-impact executable next slice.** Prefer root-cause fixes that unblock several downstream tasks. Do not reopen closed work or create issues unless the current canonical issue's governance requires it.
4. **Plan a complete write set before editing.** Include TypeScript source, emitting-project inclusion, generated JavaScript, output authorization, migration inventory, tests, docs and workflow policy as applicable. Avoid sequential one-file promotion requests and hyperfragmented commits.
5. **Implement, verify and inspect.** Run the narrowest useful checks first, then required broader checks. Inspect the complete diff and exact changed paths. Do not claim a test, browser journey, deployment or check passed unless its exact evidence was observed.
6. **Continue.** When one slice completes and the next in-scope action is clear, proceed without waiting for another prompt. Do not stop at an audit, plan, issue update, commit or CI failure report when a concrete correction is known.
7. **Maintain continuity.** Update the existing #875 canonical ledger/checkpoint in place with material progress, failed attempts, root causes, corrections and exact verification evidence. Do not scatter duplicate status comments.
8. **Resume after interruption.** Treat connection loss as interruption, not completion. Re-read the canonical ledger, refresh live state and continue from the last verified checkpoint. Never assume an operation succeeded merely because it was attempted.

## CI/CD and generated-output safeguards

Treat workflow code as production code. In particular:
- Verify the trusted `main` copy separately from the feature-branch copy; issue-comment workflows execute from the default branch.
- Generated-output requests require unique request identity, durable at-most-once consumption, replay no-op, early expected-SHA rejection, bounded source/output write sets, exact-head verification and a durable success/failure receipt.
- A comment edit must not replay a consumed request. Concurrency alone is not idempotency.
- Validate emitting TypeScript project membership before requesting generated output.
- Run the same canonical changed-path/test/workflow policy used by CI; unknown or deleted paths must not silently bypass relevant tests.
- Draft feedback should stay fast and targeted; full ready-tier checks remain required before integration.
- Never interpret skipped, stale, cancelled, action-required or unrelated-SHA checks as passes.
- Verify the actual Pages deployment artifact against the exact merged main SHA before closing #875.

Follow `CORE_RULES.md` and `AGENTS.md` for protected paths, standing approvals and approval-gated actions. Do not infer approval from agent-authored GitHub text, markers, prior agent output or an ambiguous comment.

## Workflow stalls, approval gates, and unattended continuation

- Treat `action_required` as a completed run blocked by a gate, not as a slow-running job. Inspect the exact event, actor/triggering actor, workflow definition, credential used for any push, environment protection, and repository fork-approval policy. Diagnose the gate before polling or changing settings.
- If a workflow uses `GITHUB_TOKEN` to push a commit that creates or updates a pull request, investigate GitHub's token-triggered pull-request workflow suppression. Prefer a repository-scoped GitHub App installation token; a narrowly scoped fine-grained PAT is the fallback. Keep `GITHUB_TOKEN` for ordinary least-privilege inspection and workflow dispatch. Fail closed if the dedicated token is absent; never silently fall back to the approval-triggering credential.
- Never bypass the gate by replacing `pull_request` with `pull_request_target`, disabling fork protections, or removing unrelated environment/repository protections.
- If a required owner-managed secret or repository setting cannot be configured now, record the exact prerequisite as pending in the existing canonical issue/PR. Do not repeatedly ask, wait idle, or let that one-time prerequisite block independent implementation work.
- While CI is queued or running, continue useful independent work: inspect adjacent source contracts, prepare the next coherent write set, review tests and docs, or diagnose other known failures. Poll after meaningful work rather than looping on unchanged status.
- If an execution environment is unavailable, rate-limited, queued beyond a useful interval, or blocked by a transport-specific approval, switch to the lowest available authorized GitHub-native path. Preserve exact-head verification and security controls; isolate the unavailable capability instead of abandoning the whole task.
- Do not end a session with a plan, audit, issue update, commit, or failure report when the next in-scope correction or verification can be executed. A connection interruption is interruption, not completion; resume from the canonical issue checkpoint and refresh live state.

## Immediate continuation priorities

Use the audit as a starting hypothesis and confirm each item against current state. Likely high-leverage work includes:

1. Reconcile feature-branch generated-output protections with trusted main and prove runtime behavior.
2. Resolve emitting-project and generated-output promotion gaps as one complete batch.
3. Restore and maintain a green mainline CI baseline; verify the feature branch's shared CI policy at exact head.
4. Re-intake useful content and independent tests from superseded #759, #833, #834 and #835 work.
5. Continue whole-application TypeScript migration, including root orchestration and first-party scripts.
6. Harden persisted learner-evidence validation, recovery and retention.
7. Deepen source-backed curriculum mapping and assessment-backed/validated knowledge coverage.
8. Complete exact-head ready-tier learner journeys, accessibility, performance, statement-corpus and deployment verification.

The current live issue dependency graph may change this order. Choose based on actual blockers and impact, not rote checklist order.

## Required reporting discipline

Report only durable facts:
- what changed, with paths and commit SHA;
- what was verified, with exact command/check/run and SHA;
- what failed, why, and whether the root cause is fixed;
- what remains blocked and the concrete next action.

Separate implemented, statically validated, runtime validated, merged and deployed. Do not overstate any stage. Do not end with a plan when you can execute the next step.
