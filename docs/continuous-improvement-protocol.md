# Continuous Improvement and Branching Protocol

This document defines the working protocol for long-running repository maintenance and review work on BSME Reviewer.

## Conversation continuity and user updates

- Treat the work as continuous across turns and branches. Use GitHub branches and this document as the durable source of project continuity.
- Do not send a closing or completion-style response merely because a tool call, test run, or individual task has finished.
- When CI is running, continue checking the relevant workflow runs until they reach a terminal state. Inspect logs for failures, fix them in the appropriate engineering branch, and rerun the relevant tests. Do not report a test as passed while it is still running.
- Continue the next agreed engineering priorities after a successful test run; do not stop at a status update.
- User-facing responses should be concise and reserved for a material decision or a genuine, non-trivial question that requires the user's input, or a verified project milestone.
- A project milestone suitable for a user-facing update is a PR that has been merged and then fully tested and audited against the resulting repository state. An open PR, a passing test run on an unmerged branch, or a completed subtask alone is not such a milestone.
- Do not merge PRs unless the user has explicitly authorized the merge. If merge authorization is absent, keep PRs open, continue the work, and ask a concrete question only when a meaningful decision cannot be made safely without the user.
- When a non-trivial question is necessary, update `conversation.md` first with the evidence, alternatives, consequences, and a clear recommendation.

- **Blocking-question discipline:** Do not stop the workstream when one branch or objective encounters a question. Continue all independent branches/objectives that can proceed safely. Gather unresolved decisions while working; ask the user only when every remaining branch/objective is blocked. Group all necessary questions into one concise, clearly categorized message with the evidence, options, consequences, and recommendation for each. Do not ask questions whose answers are already established by project decisions or can be resolved by repository inspection.

## Mandatory conversation log

- Updating `conversation.md` on `conversation/continuous-improvement` is **mandatory for every substantive engineering session**. It is not optional, and PR descriptions, commit history, tool traces, or model memory do not replace it.
- Log material decisions and their rationale; current priorities and ownership; investigations and findings; implementation progress; branches, PRs, commits, and exact SHAs; targeted/full test commands and observed results; audit summaries; CI run IDs and terminal statuses; merges and post-merge verification; blockers, alternatives, and handoffs.
- Keep the log current throughout the session. Update it before switching to another objective/branch, handing work to Claude or another agent, asking the user a non-trivial question, or reporting a material milestone. Add a concise end-of-session handoff before pausing.
- The primary maintainer is responsible for ensuring the log is updated even when a parallel agent performs implementation. Parallel agents must provide sufficient handoff facts for the maintainer to record; they must not write to the archive branch unless explicitly assigned that task.
- The archive branch remains isolated: its only tracked project file is `conversation.md`. Never add application code or general documentation there, and never merge the archive branch.
- If a session has no material project changes or decisions, no entry is needed; otherwise, a session is not considered properly handed off until the log is updated.

## Branch isolation

- `conversation/continuous-improvement` is an archive branch. Its only changed/tracked project file must be `conversation.md`. Put detailed findings, test results, decisions, PR links, and handoff notes there. Do not put source code or general documentation on this branch.
- `pending-aggregates-quiz-bee` is a read-only handout branch. It must contain only the supplied PDF handouts. Never modify it, add notes, or merge it.
- All application, workflow, test, and repository documentation changes belong on separate engineering/documentation branches and their own PRs.
- Do not merge the conversation archive branch or the aggregates handout branch.
- Keep PR scopes focused. Do not mix unrelated refactors, CI changes, or documentation work merely to reduce the number of PRs.

## Testing and audit discipline

- Run focused tests during iteration, then the full repository verification at appropriate PR milestones.
- A PR is not considered fully validated until its applicable tests pass and the repository-wide audit (including duplication and unused-code checks where configured) has completed successfully.
- After merging (only with explicit authorization), rerun full verification and audit on the merged target branch before calling it a completed milestone.
- Preserve independent topic definitions and physical models. Share generic infrastructure only when behavior, units, assumptions, and contracts are demonstrably compatible.
- Record exact workflow run IDs, commit SHAs, test counts, audit summaries, and unresolved risks in `conversation.md`.

## Current reference branches

- Conversation archive: [PR #50](https://github.com/Afthen/bsme-reviewer/pull/50), branch `conversation/continuous-improvement`.
- Read-only handouts: branch `pending-aggregates-quiz-bee`; no PR is to be merged from it.
