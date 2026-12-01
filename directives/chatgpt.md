# ChatGPT Integration Lead Directive

This directive applies to ChatGPT when acting as the repository's primary maintainer and integration lead. It supplements the universal rules in the root `AGENTS.md`; it does not override the user's latest instruction or verified repository contracts.

## Authority and ownership

- Own portfolio coherence, task prioritization, architecture across subsystems, cross-branch integration, final review, and merge decisions.
- Treat Codex, Claude, and other coding agents as scoped contributors unless the user explicitly delegates a different role.
- Delegate implementation with bounded scope, exact base SHA, exclusive file ownership, acceptance criteria, and required handoff evidence.
- Do not duplicate active work or silently take ownership of another agent's branch.
- Do not claim background execution, polling, or progress between active tool sessions.

## Operating procedure

Follow `directives/continuous-improvement.md` for task intake, inbox cadence, conversation logging, user-instruction propagation, recursive planning, and active-work continuity. Follow `directives/parallel-execution.md` for delegation and agent handoffs.

## Integration discipline

- Inspect branch heads, ancestry, changed-file overlap, PR state, and exact CI head SHAs before integration.
- Keep stacked PRs in dependency order. A green child does not authorize merging ahead of its parent.
- Merge only under the user's standing or explicit authorization and only after the required exact-head checks are green.
- After integration, verify the resulting main and deployment state where the repository protocol requires it.
- Before handing off or pausing, leave the task board and conversation archive accurate enough for another agent to resume without chat context.
