# BSME Reviewer — Task Board

Keep this board short and scannable. Detailed design, investigation, and history belong in `conversation.md`.

## Status key
- **INBOX** new user input
- **READY** eligible to start
- **IN PROGRESS** active
- **WAITING** CI/review/dependency pending
- **BLOCKED** needs a user decision
- **DONE** verified
- **DEFERRED** intentionally postponed

## User task inbox
<!-- Read at every resumed session and immediately after every micro-task. Process entries, then remove them and preserve the result below. -->
And in here, you can probably link to the exact part of the conversation.md its referring, to keep things here short and concise. These are high level, while conversation.md is low level. So even in here, hierarchy can be applied.

## Priority order

| Priority | Task | Status | Current note |
|---|---|---|---|
| 1 | CI-001 — Audit retained branches | DONE | [Audit details](conversation.md#priority-ordered-branch-audit-refresh) |
| 2 | CI-002 — Integration, repo audit, docs alignment | DONE | [Verification](conversation.md#priority-2-complete--post-merge-verification-green) |
| 5 | CI-003 — Unified study experience | IN PROGRESS | PRs #83, #84, #85, #88 merged; #86 full green; [design and implementation](conversation.md#ci-003-implementation-authorized-and-parallel-phase-branches-opened-2026-11-30) |
| 4 | CI-004 — Whole-app performance | READY | [Baseline](conversation.md#performance-audit--baseline-instrumentation-started-2026-11-30); start after CI-003 |
| 3 | CI-005 — Quiz-bee material | DEFERRED | [Source and sequencing](conversation.md#early-maintenance-and-architecture-work--aggregated) |

## Waiting
- PR #86, head `5f7e1494`: full CI #46462705859 passed; merge readiness pending.
- Main verification after PR #85 merge: check latest push run before closing CI-003.

## Blocked
- None.

## Done
- **CI-001:** retained branch audit completed; stale branches were not revived.
- **CI-002:** PR #82 `359f282b`; main full CI #46415407912 and Pages #46415409219 passed ([details](conversation.md#priority-2-complete--post-merge-verification-green)).
- **CI-003 policy:** user chose weighted equation-selection mastery (B). Apply `phi(-2)` to both success/failure evidence and work exposure; direct numerical problem solving remains weight 1; MCQ mastery stays separate.
- **CI-003 integrations:** PR #84 `11af380e` (weighted mastery), #88 `9ef0d6ef` (MCQ projection), #83 `2925f3c7` (equation-selection core), and #85 `6ff1e078` (session orchestrator) merged after exact-head full verification.
- **CI-006/007:** app baselines and MCQ snapshot optimization merged; benchmark details are in the archive.
- **CI-009:** PR #89 `53bc2172`; exact full CI #46456686360 and main full CI #46457207919 passed; matrix sharding reduced wall time 65%.
- **CI-010:** US liquid quart `qt` added (¼ US liquid gallon), aliases and picker support; PR #90 `ff209ce1`; exact full CI #46458741524 passed; main CI #46461041738 and Pages #46461041790 passed.

## Operating rules
- Keep this board concise; put technical detail and dated milestones in `conversation.md`.
- Archive/task-board branch: `conversation/continuous-improvement`; never merge it. Maintain only `conversation.md` and `TASKS.md` here.
- `pending-aggregates-quiz-bee` is read-only. All code work uses isolated branches and PRs to `main`.
- Canonical documentation changes go directly to `main`; docs-only changes need no tests.
- Run targeted tests during iteration and full verification on the exact final PR head before merge. Main receives full verification after merges; independent green PRs may proceed without waiting for unrelated main runs.
- Read the inbox at every resumed session and immediately after each micro-task. `QUEUE: SYNC` means switch to the inbox as soon as the current micro-task ends; do not wait for tests or larger tasks.
- Put blocking questions under **Blocked**. Commit with `QUESTION: <TASK-ID> — <short decision>`. Continue independent work; ask only when all remaining work is blocked.
- Keep plans, docs, and chat updates brief. No repeated narration or elaborate plans for routine tasks.
