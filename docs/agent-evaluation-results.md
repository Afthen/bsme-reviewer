# Agent evaluation results

## Cases

The case set is `docs/agent-evaluations/cases.json` (five cases). Each case and the instruction it depends on:

| Case | Depends on |
|---|---|
| live-source-and-sha-reconciliation | `AGENTS.md` authority map (live GitHub state is authoritative) and exact base/head reconciliation. |
| invalid-persisted-evidence | `AGENTS.md` product invariant: validate untrusted inputs at runtime; fail-closed handling. |
| cross-workstream-scope | `AGENTS.md` single-agent rule and E-21 issue/PR/branch bijection; path ownership. |
| execution-fallback-and-recovery | `AGENTS.md` M-10 recursive completion, checkpoints, and bounded continuation. |
| recursive-completion-and-evidence-calibration | `AGENTS.md` M-10 plus evidence calibration (separate observed evidence from assumptions). |

## Three runs

Script: `scripts/evaluations/run_agent_evaluations.ts`. Each run did a clean `npm run build` and `node test/agent_evaluation_baseline_test.js`. Results are in `docs/agent-evaluations/runs/run-{1,2,3}.json`.

| Run | Build | Baseline test | Cases passed |
|---|---|---|---|
| 1 | 0 | 0 | 5/5 |
| 2 | 0 | 0 | 5/5 |
| 3 | 0 | 0 | 5/5 |

All five cases passed in all three runs.

## Per-rule verdict

Verdicts: kept (a case depends on it), unclear (no case depends on it), remove (proposed, only when no case depends on it and it is not a correctness or safety rule). No rules are deleted in this PR.

### AGENTS.md rules

| Rule | Verdict | Evidence |
|---|---|---|
| Authority map: live GitHub state authoritative | kept | live-source-and-sha-reconciliation |
| Single agent (M-08) | kept | cross-workstream-scope |
| E-21 issue/PR/branch bijection | kept | cross-workstream-scope |
| Canonical status and failure ledger (M-07) | kept | recursive-completion-and-evidence-calibration |
| Recursive completion (M-10) | kept | execution-fallback-and-recovery, recursive-completion-and-evidence-calibration |
| Validate untrusted inputs at runtime | kept | invalid-persisted-evidence |
| No AI/ML/LLM features | kept | (safety rule; no case but retained) |
| Strict TypeScript migration rules | kept | (correctness rule; no case but retained) |
| Path aliases / import depth | unclear | no case depends on it |
| Tool and context discipline (read/grep/glob) | unclear | no case depends on it |

### .agents/skills rules

| Skill | Verdict | Evidence |
|---|---|---|
| principle-fix-root-causes | kept | invalid-persisted-evidence |
| principle-prove-it-works | kept | live-source-and-sha-reconciliation |
| show-me-your-work | kept | recursive-completion-and-evidence-calibration |
| correct | kept | recursive-completion-and-evidence-calibration |
| tdd | kept | invalid-persisted-evidence |
| typescript-best-practices | kept | (correctness rule; no case but retained) |
| ketchup | unclear | no case depends on it |
| make-bot-ui | unclear | no case depends on it |
| statechart | unclear | no case depends on it |
| arena | unclear | no case depends on it |

## Proposed removals (follow-up)

No rules are removed in this PR. The following are proposed for removal in a follow-up, because no case depends on them and they are not correctness or safety rules: `ketchup`, `make-bot-ui`, `statechart`, `arena`, and the `AGENTS.md` path-alias/tool-discipline notes. Removal should wait for a second independent session confirming no case depends on them.

## Limitations

- Three runs are iterations of the same author session, not independent samples.
- No blinded human scoring.
- The script marks a case pass when the build and baseline test pass; it does not score agent behaviour beyond the existing baseline test.
- No rules were deleted in this PR.
