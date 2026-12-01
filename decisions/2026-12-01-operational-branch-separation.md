# Operational Enforcement of AI Branch Separation

**Date:** 2026-12-01  
**Status:** Current; supersedes the source-branch workflow and required-ruleset approach recorded in the earlier isolation decision.

## User decision

The user abandoned configuring a GitHub ruleset/required status check and instructed that the protection rule live in the AI operating system instead.

## Rule

`ai/operating-system` is an isolated AI control plane, never a product integration branch.

Every agent and integration lead must:

1. Start from `ai/operating-system` and read its operating instructions.
2. Fetch and inspect the current `origin/main` head before product work.
3. Create each product implementation branch from that exact `origin/main` head.
4. Open product PRs only from product implementation branches into `main`.
5. Never use `ai/operating-system` as a PR head or base.
6. Never merge, rebase, cherry-pick, or otherwise transfer commits from `ai/operating-system` into `main`.
7. Reject any proposed workflow that violates these constraints, explain the invariant, and create a clean product branch from `origin/main` for legitimate product work.

This applies to ChatGPT, Codex, Claude, and every other human- or AI-operated integration path. User authorization to implement product work does not implicitly authorize merging the AI control plane; only an explicit user decision to replace this isolation policy can change the rule.

## Repository meta-development ownership

The user's latest clarification establishes that all instructions for building and maintaining the repository itself belong on `ai/operating-system`, because repository development is performed solely by agents. This includes the development workflow; engineering philosophy as it applies to implementation; topic-authoring procedures; performance-benchmarking procedures; branch isolation; CI/test triggers and exact-head verification; parallel execution; PR review; merge cadence; and merged-branch cleanup.

The canonical playbooks have been copied to this branch under `playbooks/`:

- `playbooks/development.md`
- `playbooks/continuous-improvement-protocol.md`
- `playbooks/engineering-philosophy.md`
- `playbooks/topic-authoring.md`
- `playbooks/performance-benchmarking.md`
- `playbooks/performance/browser-startup-baseline.md`

The corresponding contributor-facing files were removed from `main` by PR #143, squash-merged as `00951ec108960469b9d9df7340cc7d7e2f37cf18`. Do not remove executable package scripts, source, tests, build tooling, GitHub Actions workflows, or product-domain technical reference docs from `main`: those are the artifacts the playbooks govern. Product-domain references (for example, architecture, units/formulas, spatial models, derivation/display, mastery, and MCQ subsystem contracts) remain on `main` as canonical descriptions of product behavior.

## Enforcement model and honesty

- This is an explicit operating rule stored in `AGENTS.md`, `TASKS.md`, `directives/continuous-improvement.md`, and `playbooks/` on `ai/operating-system`.
- No GitHub ruleset or required status check is configured or relied upon.
- The policy is enforced operationally through onboarding, branch creation, PR source/base review, and integration discipline. It is not a technical GitHub merge lock; agents must never claim otherwise.
- The temporary `.github/workflows/reject-ai-control-plane-pr.yml` workflow was removed from `main` by PR #142, squash-merged as `32a6a766b341bfe5f976399bc5fdf32a2221e5dc`. No ruleset or required status check was configured.

## Superseded history

The earlier attempt added the source-branch workflow in PR #141 (`0111fbb189bf56db087091c125250070f0e1eb62`) and proposed making its `source-branch-policy` check mandatory in a GitHub ruleset. The user subsequently abandoned that settings-based route. The workflow was not a substitute for the operating rule and has now been removed from `main` by PR #142; this decision supersedes the earlier exception and ruleset instructions.


## Migration verification

- PR #143 source branch: `docs/move-meta-development-to-ai-control-plane`; exact tested head `ae062048d70611014a6df6e831f32aaff28b46ee`.
- Exact-head BSME Reviewer Tests run #46654010812 completed successfully: all 16 matrix shards, the remaining audit, and the full aggregate job passed.
- PR #143 squash-merged to `main` as `00951ec108960469b9d9df7340cc7d7e2f37cf18`.
- Confirmed that the six meta-development documents no longer exist on `main`, while `docs/architecture.md` and `docs/units-and-formulas.md` remain.
- Post-merge `main` verification run #46654360849 had all 16 matrix shards and the remaining audit job passing; the aggregate full job was still queued when last inspected. Pages deployment #46654361070 was still in progress. Do not claim these post-merge workflows are green until terminal success is observed.
