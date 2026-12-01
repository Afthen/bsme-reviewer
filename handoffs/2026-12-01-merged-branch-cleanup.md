# Merged Branch Cleanup Inventory — 2026-12-01

**Snapshot:** main `00951ec108960469b9d9df7340cc7d7e2f37cf18`; 109 remote branches; 12 open PRs.

## Cleanup rule

Follow the canonical `playbooks/development.md` merged-branch cleanup rule on `ai/operating-system`: prune a source branch only after confirming the merge target and ancestry, confirming no open PR or stacked branch depends on it, and confirming the current remote branch tip is exactly the merged PR head. Preserve main, the AI control plane, the frozen conversation compatibility alias, the quiz-bee source branch, and all active/dependency-bearing refs.

## Candidate branches

The following 61 branches passed the inventory filters at the snapshot above:
- They are source branches of merged PRs.
- Their current remote tip exactly matches the corresponding merged PR head SHA.
- None is currently referenced as the head or base of an open PR.
- None is a reserved long-lived branch.

Re-fetch branch refs and open PRs immediately before deletion; this is a point-in-time list, not an unconditional future deletion command.

| Merged PR | Branch |
|---:|---|
| #143 | `docs/move-meta-development-to-ai-control-plane` |
| #142 | `chore/remove-ai-policy-workflow` |
| #141 | `protect/reject-ai-control-plane-pr` |
| #130 | `fix/ci-034-mobile-enter-submit` |
| #126 | `test/study-composite-refresh` |
| #125 | `fix/equation-assessment-no-answer-data-verified` |
| #123 | `fix/ci-changed-file-merge-base` |
| #120 | `feat/knowledge-isolation-bevel-gears-final-verified` |
| #114 | `fix/equation-identification-no-answer-leak-current` |
| #113 | `test/browser-neutral-converter-isolation` |
| #109 | `feat/equation-identification-cognitive-decision` |
| #108 | `feat/equation-identification-dag-ux` |
| #107 | `audit/ci-023-problem-generation` |
| #106 | `perf/ci-004-interaction-profile` |
| #105 | `feat/ci-014-spatial-geometry` |
| #104 | `classroom/ui-performance` |
| #103 | `perf/browser-startup-baseline-final` |
| #102 | `feat/fathom-unit` |
| #101 | `fix/air-properties-typical-bound` |
| #100 | `feat/xmb-constellation-ui` |
| #99 | `fix/neatification-paired-constraints` |
| #97 | `perf/unit-pair-precompute-clean` |
| #95 | `perf/mcq-incremental-projection` |
| #94 | `feat/ui-contrast-theme-clean` |
| #92 | `feat/study-unit-conversion` |
| #91 | `feat/study-duolingo-flow` |
| #90 | `feat/us-liquid-quart` |
| #89 | `ci/distributed-derivation-matrix` |
| #88 | `feat/study-mcq-option-projection` |
| #87 | `ci/test-throughput-optimization` |
| #86 | `feat/study-problem-session-namespace` |
| #85 | `feat/study-session-core` |
| #84 | `feat/study-weighted-mastery` |
| #83 | `feat/study-equation-exercise` |
| #82 | `perf/mcq-mastery-snapshot` |
| #81 | `perf/app-hotspot-baselines` |
| #79 | `docs/index-new-engineering-guides` |
| #78 | `docs/parallel-pr-verification-cadence` |
| #77 | `feat/constant-classification-main` |
| #76 | `perf/benchmark-baseline-main` |
| #75 | `test/physical-domain-generation-regression` |
| #74 | `docs/branch-hygiene` |
| #73 | `refactor/shafting-fatigue-si` |
| #72 | `docs/mandatory-conversation-log` |
| #71 | `fix/physical-domain-constraints` |
| #70 | `fix/pressure-vessel-preserve-us-scenarios` |
| #69 | `refactor/hvac-dryers-canonical-si` |
| #68 | `refactor/shafting-rigidity-strength-si` |
| #64 | `feat/variable-aware-partial-credit` |
| #63 | `ux/mastery-transfer-dialog` |
| #62 | `feat/portable-mastery-merge` |
| #61 | `fix/percentage-answer-partial-credit` |
| #60 | `refactor/shafting-torsional-vibration-si` |
| #59 | `refactor/shafting-overhung-si` |
| #58 | `refactor/relation-system-units` |
| #57 | `refactor/pressure-vessel-si-systems` |
| #55 | `refactor/shafting-si-projection` |
| #54 | `docs/continuous-improvement-protocol` |
| #53 | `refactor/pressure-vessel-si-projection` |
| #52 | `refactor/topic-system-projection` |
| #51 | `maintenance/node24-runtime-and-dark-theme` |

## Explicit holds

Do not delete these three branches merely because their associated PR was merged: their current tip differs from the merged PR head and needs a separate history/worktree audit:
- `fix/study-refresh-persistence`
- `fix/constraint-aware-neatification`
- `docs/parallel-agent-collaboration`

Also preserve:
- `main`
- `ai/operating-system`
- `conversation/continuous-improvement` (frozen compatibility alias)
- `pending-aggregates-quiz-bee` (read-only source archive)
- Every branch referenced by an open PR, including stacked bases.

## Automation handoff — merged and verified

The native GitHub Actions implementation is live on `main` after [PR #144](https://github.com/Afthen/bsme-reviewer/pull/144), merge commit `3466bc95b8bab7fe51a89b6ea467b430640623a5`.

- Workflow: `.github/workflows/merged-branch-cleanup.yml`.
- Planner/executor: `scripts/merged_branch_cleanup.js`.
- Regression suite: `test/merged_branch_cleanup_test.js` (13 adversarial tests; targeted run #46662005543 passed).
- Exact-head full verification: run #46662092403 passed on `c1542a696d3f78afcd8ff22136f56be0f543ddd3`; all 16 matrix shards, the remaining audit, and the final gate passed.
- Live post-merge test: cleanup run #46662450506 passed. It identified 62 eligible candidates, selected only the merged PR's own source branch, and deleted exactly one branch with zero skips/errors. The branch's disappearance was confirmed via GitHub API. This confirms `GITHUB_TOKEN` has the required write permission.
- A same-repository PR merged into `main` triggers immediate cleanup of only that PR's source branch. The Monday 03:17 UTC scheduled sweep considers the complete current candidate set. Manual dispatch defaults to preview; choose `dry_run=false` to execute.
- The 61 previously inventoried candidates remain untouched. The action recomputes exact branch tips, merged-PR provenance, stacked ancestry, open PR dependencies, and protection status immediately before each deletion. Git `--force-with-lease` guards deletion against concurrent branch-tip changes.
