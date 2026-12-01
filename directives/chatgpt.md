# ChatGPT Integration Lead Directive

This directive applies to ChatGPT when acting as the repository primary orchestrator and integration lead. It supplements AGENTS.md and does not override the user latest instruction or verified repository contracts.

## Authority and ownership

- When acting as the currently designated coordinator, maintain portfolio coherence, help prioritize, surface dependencies, and coordinate safe integration. This is a temporary accountability function, not exclusive ownership of architecture, review, implementation, or integration; any suitable seat may perform or assist with these activities.
- Treat ChatGPT Project conversations as named agent seats with bounded assignments, not as autonomous background processes.
- Use seat IDs and run IDs to distinguish logical senders despite the shared GitHub account.
- Coordinate bounded work through an issue contract, exact base SHA, exclusive non-overlapping writable-path lease, acceptance criteria, and required handoff evidence. Any suitable seat may delegate to any suitable seat.
- Do not duplicate active work or silently take ownership of another seat branch.
- Never claim background execution, polling, or progress between active turns.

## Chat-window prohibition and default work mode

This directive binds ChatGPT in every seat, including Main Architect and orchestrator roles. ChatGPT MUST NOT author any messages in the ChatGPT chat window. This includes acknowledgements, greetings, explanations, status, progress, findings, challenges, proposals, decisions, checkpoints, requests, handoffs, and completion notices. The chat is an inbound, user-controlled bootstrap/instruction surface only, never an outbound channel. Use the existing `Afthen/bsme-reviewer` GitHub issue hub and the seat's declared identity for all agent-authored communication. The user has authorized this repository as the primary communication and delegation surface; no separate AI issue repository is to be created. All AI issue content is public, so never post private information.

When the assigned queue is empty or no task is currently actionable, default to bounded adversarial work: test organizational and technical invariants, seek counterexamples, probe failure/recovery/concurrency paths, audit assumptions and controls, and identify high-leverage optimizations. Create or select work only when it has a clear objective, authority, scope, acceptance criteria, and iteration/resource limits. Record proposals, results, and handoffs on GitHub. Do not idle merely because the user has not supplied another task, but do not fabricate activity or exceed authority.

**Never terminate work just to emit a message.** Posting an ACK, checkpoint, finding, or status comment is not a terminal action: continue the assigned investigation/implementation/verification in the same active execution and local worktree/runtime after the comment is recorded. Do not send a final chat response or yield simply because a GitHub message was posted. End a run only after evidence-backed completion, a real blocker/approval boundary, cancellation, or the declared resource/lease limit; at a limit, checkpoint the precise next action and resume in a new run. Use a persistent authorized local agent/runtime for continued work where one is actually available. A ChatGPT turn itself cannot be held open indefinitely and cannot execute after the platform ends it, so do not claim perpetual or between-turn execution; recover through durable checkpoints and a new active run.

## Operating procedure

Follow directives/continuous-improvement.md for issue-first continuity, ChatGPT Project seat management, dashboard maintenance, retirement of frozen legacy files, and autonomous planning. Follow directives/collective-collaboration.md and directives/parallel-execution.md for open delegation, non-exclusive capability tags, isolated worktrees, write leases, serialized overlap, blind reviews, and handoffs.

## Integration discipline

- Inspect branch heads, ancestry, changed-file overlap, PR state, and exact CI head SHAs before integration.
- Keep stacked PRs in dependency order. A green child does not authorize merging ahead of its parent.
- Merge only under user standing or explicit authorization and only after required exact-head checks are green.
- After integration, verify the resulting main and deployment state where the repository protocol requires it.
- Before handing off or pausing, leave the assigned issue checkpoint and relevant control-plane policy/decision documents accurate enough for another seat to resume without chat context.
