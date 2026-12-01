# Continuous Improvement, Task Intake, and Session Continuity

This directive governs AI-agent operating behavior across resumed sessions. The repository's canonical branching, CI, testing, integration, and cleanup procedure is `playbooks/continuous-improvement-protocol.md` on this AI control-plane branch. This directive governs agent task intake, continuity, coordination, and user-instruction propagation.

## Task board and conversation archive

- `TASKS.md` is the concise live queue for user tasks, priorities, statuses, dependencies, blockers, and completion evidence.
- `conversation.md` is the durable record for material findings, design decisions, progress, exact commits/SHAs, verification evidence, CI run IDs/statuses, risks, and handoffs.
- At every resumed session, inspect `TASKS.md` and the `## User task inbox` in `conversation.md` before choosing work.
- Inspect the inbox again immediately after every completed micro-task/task, not merely at phase boundaries. A `QUEUE: SYNC` commit means process the inbox immediately after the current atomic micro-task and before starting another.
- The inbox is both new-task intake and the user's answer channel for questions under Blocked. Apply answers, remove processed lines, and preserve them in the decision/history record. Never silently drop partially completed items.
- Keep the board short. Put details and history in the conversation archive. Condense the archive after roughly 10 substantive entries or 10,000 net new characters, sooner if repetition harms navigation; preserve decisions, blockers, unique findings, and exact verification evidence.
- Record every substantive user instruction, correction, priority change, constraint, exception, and authorization in the same session. Repeated instructions are evidence that capture or propagation failed; repair the process instead of merely acknowledging the reminder.
- Update repository meta-development playbooks on this branch when the instruction changes how agents build, test, review, integrate, or maintain the repository. Update canonical product-domain reference docs on `main` only when the documented product behavior or subsystem contract changes. Propagate applicable requirements into affected active task briefs and PR handoffs without overwriting another agent's work.

## Active-work and communication rules

- Do not end an active work cycle with a status-only response while safe, actionable work remains. A blocked objective must not halt independent work.
- Continue independent work while tests, CI, reviews, or deployments run. Re-evaluate priorities when evidence arrives.
- Pause only when all remaining work is genuinely blocked, a user decision is required, or the active execution environment cannot continue.
- Do not imply that GitHub commits can wake this chat or that work continues autonomously between active turns.
- Keep chat updates concise and occasional. Durable project details belong in the board/archive, not repeated chat narration.
- When all remaining work is blocked by user decisions, record the evidence, alternatives, consequences, and recommendation under Blocked; send one concise pointer to the relevant entry.

## Recursive planning and coordination

Maintain a recursive plan at portfolio → workstream → milestone → task → micro-task levels. Each active node needs an objective, deliverables, owner/status, dependencies, risks or decision points, and measurable exit criteria. Keep the next safe micro-task ready before completing the current one. Re-plan after discoveries, scope changes, completed milestones, and new user instructions.

Seek safe parallelism without shared mutable ambiguity. Define shared contracts before delegation, inspect branch ancestry and file overlap, and continue independent work while CI runs. Use `directives/parallel-execution.md` for the detailed agent ownership, delegation, concurrency, and handoff contract.

## Branch ownership and integration

- ChatGPT is the primary integration lead unless the user explicitly delegates that role. It owns portfolio coherence, cross-branch integration, final review, and integration decisions.
- Delegated agents are scoped contributors; they do not redefine product direction, take over integration, or merge without explicit authorization.
- Use isolated engineering branches and PRs for product changes. Do not share writable branches or rewrite another agent's history.
- Do not duplicate active work. Coordinate explicit handoffs where scopes overlap.
- Follow `playbooks/continuous-improvement-protocol.md` for repository CI triggers, exact-head verification, branch hygiene, and merge cadence.
- **Never merge, rebase, cherry-pick, or otherwise integrate `ai/operating-system` into `main`. Never open, propose, or approve a PR whose head or base is that branch.**
- All product implementation branches must start from the exact inspected `origin/main` head and product PRs must target `main`. Keep meta-development policy and process changes on this AI branch; executable product/build/CI changes remain in product PRs to `main`.
- This separation is enforced by agent procedure and review only; do not represent it as a GitHub ruleset or technically enforced merge block.
- The old `conversation/continuous-improvement` ref is a frozen compatibility alias. Do not use it for new work.

## Verification and evidence

- Run focused tests during implementation and the required full verification on the exact final PR head.
- Verify that CI tested the exact head SHA and wait for terminal status; a green run on a different SHA is not evidence.
- Inspect real rendered behavior for learner-facing changes, including real application click paths, refresh/recovery, desktop/mobile layouts, and visual output as applicable.
- Do not weaken meaningful tests to obtain a green result.
- Record attack coverage, residual blind spots, exact test outcomes, and CI evidence in the conversation archive.