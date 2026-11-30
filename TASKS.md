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
Add a UI contrast checker. Because the buttons for the study mode is white and the text is also white. Also the dark mode setting/button is not present. Is it automatic for when the device dark mode setting changes? I think there should be a button somewhere. Also let's make the black 5%. 

## Priority order

| Priority | Task | Status | Current note |
|---|---|---|---|
| 1 | CI-001 — Audit retained branches | DONE | [Audit](conversation.md#priority-ordered-branch-audit-refresh) |
| 2 | CI-002 — Integration, repo audit, docs alignment | DONE | [Verification](conversation.md#priority-2-complete--post-merge-verification-green) |
| 5 | CI-003 — Unified Study experience | DONE | PR #91 merged; exact full CI and post-merge main CI/Pages passed |
| 5a | CI-011 — Duolingo-style Study flow | DONE | Problem, MCQ, and equation choice as interleaved activity types in one session; quick presets plus user control |
| 5b | CI-012 — Equation-selection learner activity | DONE | Learner-facing view and Study adapter integrated; weighted mastery callbacks tested |
| 5c | CI-013 — Unit-conversion activity | IN PROGRESS | PR #92; separate mastery ledger approved; implement ledger and complete Study integration |
| 4 | CI-004 — Whole-app performance | WAITING | Begin after all priority-5 Study activities, including unit conversion, are complete |
| 3 | CI-005 — Quiz-bee material | DEFERRED | Work only during eligible verification waits |
| 6 | CI-014 — Geometric problem variation and SVG models | READY | Design general geometry/diagram domain first; then integrate with graph generation, not topic-specific patches |

## Waiting
- PR #92 exact-head full CI is pending after ready-for-review; targeted CI #46475770168 passed.

## Blocked
- None.

## Done
- **CI-001:** retained branch audit completed; stale branches were not revived.
- **CI-002:** PR #82 `359f282b`; main full CI #46415407912 and Pages #46415409219 passed.
- **CI-003:** PR #91 `bb9bb248` unified Study mode, presets, mixed activity queue, progress/skip/end, summaries, and resume. Exact full PR CI #46473277973 passed; post-merge main full CI #46474371388 and Pages #46474371454 passed.
- **CI-011/012:** learner-facing Study flow and equation-identification activity are DONE. Equation identification uses `phi(-2)` evidence/work exposure; numerical problem-solving weight 1; MCQ mastery separate.
- **CI-013 mastery decision:** user accepted the recommendation for a distinct unit-conversion mastery ledger. Do not contribute unit-conversion evidence to formula mastery or MCQ mastery.
- **CI-006/007:** app baselines and MCQ snapshot optimization merged.
- **CI-009:** PR #89 `53bc2172`; exact full CI #46456686360 and main full CI #46457207919 passed; matrix sharding reduced wall time 65%.
- **CI-010:** US liquid quart `qt` added (¼ US liquid gallon); PR #90 `ff209ce1`; exact full CI #46458741524 passed; main CI #46461041738 and Pages #46461041790 passed.

## Operating rules
- Keep this board concise; link each high-level task to its exact `conversation.md` detail section.
- Archive/task-board branch: `conversation/continuous-improvement`; never merge it. Maintain only `conversation.md` and `TASKS.md` here.
- `pending-aggregates-quiz-bee` is read-only. All code work uses isolated branches and PRs to `main`.
- Canonical documentation changes go directly to `main`; docs-only changes need no tests.
- Run targeted tests during iteration and full verification on the exact final PR head before merge. Main receives full verification after merges; independent green PRs may proceed without waiting for unrelated main runs.
- Read the inbox at every resumed session and immediately after each micro-task. `QUEUE: SYNC` means switch to the inbox as soon as the current micro-task ends; do not wait for tests or larger tasks.
- Put blocking questions under **Blocked**. Commit with `QUESTION: <TASK-ID> — <short decision>`. Continue independent work; ask only when all remaining work is blocked.
- Keep plans, docs, and chat updates brief. No repeated narration or elaborate plans for routine tasks.
