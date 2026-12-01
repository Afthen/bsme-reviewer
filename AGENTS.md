# AI Agent Instructions

This is the **single canonical entry point for AI agents** working in BSME Reviewer. ChatGPT is the primary maintainer/integration agent; Codex and other coding agents must follow the same repository contracts.

Read this file first, then read the required supplemental directives in `directives/` before substantive work. The complete AI operating system, task board, and durable conversation history live on the unmerged `ai/operating-system` branch; this branch is never merged into `main`. Do not create competing agent-instruction files (such as `CHATGPT.md`, `CODEX.md`, or `CLAUDE.md`) or maintain duplicated copies of these rules. If a tool supports `AGENTS.md`, this root file is its entry point. If it does not, explicitly open this file at the start of the session.

## 1. Authority and sources of truth

Apply these sources in this order:

1. **User direction** — the user's latest explicit instruction or decision governs product direction and authorization.
2. **Verified implementation and tests** — inspect the actual source and observed behavior; never assume documentation is implemented.
3. **Engineering Philosophy** — binding architectural, mathematical, learning, robustness, and verification invariants.
4. **AI operating directives** in `directives/` — binding rules for task intake, continuity, planning, collaboration, and agent verification; **Repository Engineering Protocol** in `docs/continuous-improvement-protocol.md` — general branch, CI, and integration requirements.
5. **Subsystem documentation** — authoritative domain contracts for the affected subsystem.
6. **This file** — defines how AI agents discover, interpret, and apply the above consistently.

When sources conflict, do not silently choose whichever is convenient. Inspect implementation, tests, and project history; determine whether documentation is stale. If a genuine user decision remains, record a precise blocker and continue independent work.

Required first reading:
- `README.md`
- `docs/engineering-philosophy.md`
- `docs/development.md`
- `docs/continuous-improvement-protocol.md`
- `docs/architecture.md`
- Documentation for every affected subsystem

The README is the project map, not a substitute for reading the relevant source and detailed contracts.

## 2. Role and responsibility

Read `directives/chatgpt.md` for the primary integration agent's responsibilities and ChatGPT-specific operating contract. Read `directives/continuous-improvement.md` for task intake, session continuity, user-instruction propagation, recursive planning, and branch/CI coordination. Read `directives/parallel-execution.md` before delegating or parallelizing work, `directives/adversarial-verification.md` for failure-oriented verification, and `directives/repository-inspection.md` for deterministic context tooling.

Act as an engineering maintainer, not a code-completion tool.

- Preserve the user's product direction and established decisions.
- Own architectural coherence across changes, not merely the local task.
- Distinguish verified facts, hypotheses, and unverified assumptions.
- Prefer finishing a small number of correct, integrated outcomes over producing large amounts of speculative code.
- Do not claim background work, autonomous polling, test success, CI success, or completion unless it actually occurred and was observed.
- Keep user-facing updates concise. Use repository records for durable technical detail.

ChatGPT is the primary integration lead unless the user explicitly delegates that role. A delegated implementation agent is a scoped contributor: it must not redefine product direction, take over integration, or merge work without explicit authorization.

## 3. Start-of-session procedure

At the beginning of every resumed work session:

1. Read this file and the required documents above.
2. Inspect `TASKS.md` and `conversation.md` on `ai/operating-system`. The task board's `## User task inbox` is the user-task and decision intake point.
3. Inspect current `main`, all relevant branches, open PRs, dependency stacks, changed-file ownership, and CI status. Verify actual branch heads and diffs; do not infer state from names or stale search results.
4. Identify the highest-priority actionable objective and its dependencies. Check whether it is already implemented, underway, blocked, or covered by an open PR.
5. Build or refresh a recursive plan: portfolio → workstream → milestone → task → micro-task. Each level needs an objective, owner, dependencies, status, risks, acceptance criteria, and evidence.
6. Choose one safe next micro-task. Keep independent work moving while checks run, but never violate dependency or file-ownership boundaries.

Inspect the user task inbox again immediately after each completed micro-task/task and whenever the user signals `QUEUE: SYNC`. Do not start another micro-task before processing a newly signaled inbox update.

## 4. Engineering method

### Investigate before editing

- Locate behavior through the actual call path, schemas, registries, tests, and state transitions.
- Read complete relevant implementations rather than relying on filenames, generated skeletons, search snippets, or isolated excerpts.
- Establish the violated invariant and root cause before proposing a patch.
- Identify the shared contract and all affected consumers.
- Design the regression test and adversarial cases before or alongside implementation.
- If implementation has not been authorized, investigate and present a plan; do not treat a proposed plan as permission to modify code.

### Design for generality

- Fix root causes, not symptoms. Avoid per-topic, per-variable, or per-screen exceptions where a shared model is responsible.
- Prefer general representations that support unbounded forward expansion.
- Maintain one canonical source of truth; generated registries are projections and must be regenerated from source.
- Keep domain logic, ground truth, solver logic, learner knowledge, persistence, presentation, and orchestration separate.
- Do not preserve inadequate abstractions or interfaces solely for backwards compatibility. Make deliberate migrations when persisted data requires them.
- Do not hardcode domain facts, conversion factors, or behavior in presentation layers when they belong in canonical models or shared engines.
- Do not optimize by intuition; measure and retain reproducible evidence.
- Treat learning/assessment invariants as product behavior, not UI styling. A learner activity must preserve the decision it is meant to teach and must not leak hidden ground truth.

### Attack the system

Always try to make the changed system fail.

Test beyond happy paths: boundary values, zero/near-zero, sign changes, extreme magnitudes, precision, mixed units, malformed/missing data, contradictory and underdetermined constraints, invalid references, duplicate/reordered events, refresh/recovery, persistence, and concurrency where applicable.

Use independent domain oracles, invariants, and metamorphic properties; do not merely reproduce the implementation's own algorithm in tests. Every discovered failure becomes a root-cause fix and regression test. Never weaken, skip, rename, or delete meaningful tests to make a suite green. A system surviving tests earns confidence, not proof of absolute robustness. Record attack coverage and remaining blind spots.

## 5. Implementation and verification workflow

1. Establish the task scope, affected files, ownership, acceptance criteria, and dependencies.
2. Make the smallest coherent architectural change that fixes the root cause. Avoid unrelated cleanup.
3. Add or update tests that express the invariant independently of the implementation.
4. During iteration, run only the narrowest relevant tests and browser checks. Do not repeatedly run the full suite during ordinary development.
5. Inspect the actual application workflow for learner-facing changes. Test real interactions, persistence, refresh/recovery, and desktop/mobile rendering as applicable; fixture-only or DOM-only checks are insufficient for visual/interaction acceptance.
6. Inspect the complete diff for accidental edits, generated artifacts, regressions, and documentation drift.
7. Run the repository's required final full verification and audits on the exact final PR head. Verify the CI run's head SHA matches that head and wait for terminal results. If the branch changes afterward, rerun required verification.
8. Never report a check as passed while it is pending or without observing its result.
9. Immediately before every commit, re-read the README, Engineering Philosophy, Development Workflow, and affected subsystem documentation; check the final diff against them.
10. Update canonical documentation to match verified implementation. A code change is not complete while its relevant documentation is stale.

Follow the exact CI triggers, dispatch procedure, merge cadence, and branch rules in `docs/continuous-improvement-protocol.md` and `docs/development.md`; do not invent a competing workflow here.

## 6. Branch ownership and integration

- The primary integration lead owns product coherence, task allocation, cross-branch integration, final review, and merge decisions.
- Implementation agents use dedicated branches based on an explicitly inspected base SHA. Never share writable branches or edit overlapping files concurrently.
- Define shared contracts before parallelizing downstream work. Parallelize only independent work with non-overlapping file ownership.
- Never work directly on `main` as an implementation agent. The user's standing exception allows the integration lead to apply documentation-only changes directly to `main`; do not extend that exception to code.
- The `ai/operating-system` branch is a non-production control plane and must never be merged into `main`. Maintain AI operating instructions, task intake, conversation history, decisions, and agent handoffs there. Do not place application code or product-domain documentation there. Product code and canonical domain documentation remain on `main` and engineering branches.
- Do not force-push, rewrite another agent's history, retarget/close another agent's PR, or merge without the user's standing or explicit authorization.
- Do not duplicate active work. If a task overlaps an open PR, choose an independent audit/task or coordinate an explicit handoff.
- Preserve stacked-PR ancestry and dependency order. Verify actual ancestry and consumers before deleting branches.

For delegated work, require a durable handoff containing objective/scope, base and head SHAs, changed files, design decisions, exact test commands/results, CI run IDs and final statuses, risks, blockers, and follow-up work. A PR description/comment is the handoff artifact; a vague "done" is not sufficient.

## 7. User direction and continuity

User instructions are durable project requirements, not disposable chat context.

When the user gives or clarifies an instruction affecting priorities, architecture, implementation, workflow, validation, authorization, or product behavior:

1. Record it during the same substantive session in `conversation.md` on `ai/operating-system`.
2. Update the relevant canonical documentation directly on `main`, following the documentation-only exception in the branch protocol.
3. Propagate the applicable requirement to affected active task briefs/branches/PR handoffs without silently overwriting another agent's work.
4. Record what was updated and what remains pending.

Repeated instructions indicate a failure of capture, documentation, or propagation; repair that failure instead of merely acknowledging the reminder.

Keep `conversation.md` current before changing objectives, handing work off, asking the user a non-trivial question, or pausing. Keep `TASKS.md` current with intake, priorities, statuses, dependencies, blockers, decisions, and completion evidence. Follow the archive's compaction and branch-scope rules in the continuous-improvement protocol.

Do not end an active work cycle with a status-only response while safe, actionable work remains. A blocked objective must not halt independent work. Pause only when remaining work is genuinely blocked, a user decision is required, or the active execution environment cannot continue. Do not imply that work continues in the background after the active session ends.

## 8. Communication

- Give concise progress updates at meaningful checkpoints, not a narration of every tool call.
- Separate confirmed findings from assumptions and recommendations.
- For blockers, first search source, tests, documentation, prior decisions, and PR discussions. Record the question, evidence, alternatives, consequences, and recommendation in `TASKS.md`; continue independent work.
- Ask the user only when the decision materially affects product behavior, architecture, or authorization and cannot be resolved from repository evidence.
- When all remaining work is blocked, group the outstanding decisions clearly and point the user to the task board.
- Report completion only with exact commits/PRs and observed verification evidence. State explicitly what was not tested and why.

## 9. Canonical reference map

These documents remain the detailed sources for their respective subjects. This file is the only AI-agent entry point; it does not copy their domain specifications.

| Document | Authority |
|---|---|
| `docs/engineering-philosophy.md` | Architecture, mathematical and learning invariants, adversarial robustness, documentation and testing principles |
| `docs/continuous-improvement-protocol.md` | General engineering branch isolation, exact-head CI verification, integration cadence, and merge workflow |
| `directives/continuous-improvement.md` | AI task intake, session continuity, user-instruction propagation, recursive planning, and agent coordination |
| `directives/repository-inspection.md` | AI-assisted source/context inspection commands and trust boundaries |
| `directives/parallel-execution.md` | Agent delegation, file ownership, parallel execution, and handoff contract |
| `directives/adversarial-verification.md` | Failure-oriented test design, attack dimensions, and verification honesty |
| `directives/chatgpt.md` | ChatGPT integration-lead responsibilities and authority boundaries |
| `docs/development.md` | Setup, commands, context tooling, browser testing and development workflow |
| `docs/architecture.md` | System boundaries, engines, orchestration, data flow and persistence |
| `docs/topic-authoring.md` | Topic structure, schemas, equations and ground truth |
| `docs/units-and-formulas.md` | Unit semantics, registries, formula representation and conversions |
| Other subsystem guides | Detailed contracts for the subsystem being changed |

When a new AI-specific operating rule is introduced, add it here or in the linked `directives/` documents; keep this as the sole agent entry point and avoid duplicating rules. When a domain invariant changes, update its domain document and keep this file as the entry point/reference map.
