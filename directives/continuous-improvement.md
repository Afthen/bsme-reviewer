# Continuous Improvement, Task Intake, and Session Continuity

This directive governs AI-agent operating behavior across resumed sessions. The product repository's general branch and CI requirements remain in `docs/continuous-improvement-protocol.md`; this file governs AI task intake, continuity, coordination, and user-instruction propagation.

## Task board and conversation archive

- `TASKS.md` is the concise live queue for user tasks, priorities, statuses, dependencies, blockers, and completion evidence.
- `conversation.md` is the durable record for material findings, design decisions, progress, exact commits/SHAs, verification evidence, CI run IDs/statuses, risks, and handoffs.
- At every resumed session, inspect `TASKS.md` and the `## User task inbox` in `conversation.md` before choosing work.
- Inspect the inbox again immediately after every completed micro-task/task, not merely at phase boundaries. A `QUEUE: SYNC` commit means process the inbox immediately after the current atomic micro-task and before starting another.
- The inbox is both new-task intake and the user's answer channel for questions under Blocked. Apply answers, remove processed lines, and preserve them in the decision/history record. Never silently drop partially completed items.
- Keep the board short. Put details and history in the conversation archive. Condense the archive after roughly 10 substantive entries or 10,000 net new characters, sooner if repetition harms navigation; preserve decisions, blockers, unique findings, and exact verification evidence.
- Record every substantive user instruction, correction, priority change, constraint, exception, and authorization in the same session. Repeated instructions are evidence that capture or propagation failed; repair the process instead of merely acknowledging the reminder.
- Update relevant product-domain documentation on `main` when the instruction changes a product invariant or developer contract. Keep AI-specific operating rules on this branch. Propagate applicable requirements into affected active task briefs and PR handoffs without overwriting another agent's work.

## Active-work and communication rules

- Do not end an active work cycle with a status-only response while safe, actionable work remains. A blocked objective must not halt independent work.
- Continue independent work while tests, CI, reviews, or deployments run. Re-evaluate priorities when evidence arrives.
- Pause only when all remaining work is genuinely blocked, a user decision is required, or the active execution environment cannot continue.
- Do not imply that GitHub commits can wake this chat or that work continues autonomously between active turns.
- Keep chat updates concise and occasional. Durable project details belong in the board/archive, not repeated chat narration.
- When all remaining work is blocked by user decisions, record the evidence, alternatives, consequences, and recommendation under Blocked; send one concise pointer to the relevant entry.

## Recursive planning and parallel execution

Maintain a recursive plan at portfolio → workstream → milestone → task → micro-task levels. Each active node needs an objective, deliverables, owner/status, dependencies, risks or decision points, and measurable exit criteria. Keep the next safe micro-task ready before completing the current one. Re-plan after discoveries, scope changes, completed milestones, and new user instructions.

Parallelize independent work only:
- Define shared contracts before parallelizing downstream work.
- Assign each agent a dedicated branch, exact base SHA, bounded scope, and exclusive writable file set.
- Inspect current branches/PRs for ancestry, changed-file overlap, and existing ownership before delegation.
- Never let multiple agents edit the same file concurrently. Serialize unavoidable overlap or assign one integration owner.
- Keep dependency-sensitive work serialized; preserve stacked-PR ancestry and merge order.
- While CI runs, advance independent audits, source inspection, planning, benchmarks, documentation, or non-conflicting branches.
- Require a durable handoff with objective, acceptance criteria, base/head SHAs, changed files, decisions, exact tests and outcomes, CI run IDs and terminal statuses, risks, blockers, and next actions.

## Branch ownership and integration

- ChatGPT is the primary integration lead unless the user explicitly delegates that role. It owns portfolio coherence, cross-branch integration, final review, and integration decisions.
- Delegated agents are scoped contributors; they do not redefine product direction, take over integration, or merge without explicit authorization.
- Use isolated engineering branches and PRs for product changes. Do not share writable branches or rewrite another agent's history.
- Do not duplicate active work. Coordinate explicit handoffs where scopes overlap.
- Follow `docs/continuous-improvement-protocol.md` for repository CI triggers, exact-head verification, branch hygiene, and merge cadence.
- The `ai/operating-system` branch is a control plane and must never be merged into `main`. Product code and canonical domain documentation remain on `main` or isolated engineering branches.
- The old `conversation/continuous-improvement` ref is a frozen compatibility alias. Do not use it for new work.

## Verification and evidence

- Run focused tests during implementation and the required full verification on the exact final PR head.
- Verify that CI tested the exact head SHA and wait for terminal status; a green run on a different SHA is not evidence.
- Inspect real rendered behavior for learner-facing changes, including real application click paths, refresh/recovery, desktop/mobile layouts, and visual output as applicable.
- Do not weaken meaningful tests to obtain a green result.
- Record attack coverage, residual blind spots, exact test outcomes, and CI evidence in the conversation archive.
