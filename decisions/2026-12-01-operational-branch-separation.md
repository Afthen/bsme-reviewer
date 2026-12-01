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

The corresponding contributor-facing files are being removed from `main` by a separate product-branch PR. Do not remove executable package scripts, source, tests, build tooling, GitHub Actions workflows, or product-domain technical reference docs from `main`: those are the artifacts the playbooks govern. Product-domain references (for example, architecture, units/formulas, spatial models, derivation/display, mastery, and MCQ subsystem contracts) remain on `main` as canonical descriptions of product behavior.

## Enforcement model and honesty

- This is an explicit operating rule stored in `AGENTS.md`, `TASKS.md`, `directives/continuous-improvement.md`, and `playbooks/` on `ai/operating-system`.
- No GitHub ruleset or required status check is configured or relied upon.
- The policy is enforced operationally through onboarding, branch creation, PR source/base review, and integration discipline. It is not a technical GitHub merge lock; agents must never claim otherwise.
- To restore the user's chosen separation boundary, remove the temporary `.github/workflows/reject-ai-control-plane-pr.yml` exception from `main` through a normal product-branch PR based on the exact current `origin/main` head.

## Superseded history

The earlier attempt added the source-branch workflow in PR #141 (`0111fbb189bf56db087091c125250070f0e1eb62`) and proposed making its `source-branch-policy` check mandatory in a GitHub ruleset. The user subsequently abandoned that settings-based route. The workflow is not a substitute for the operating rule and must be removed from `main`; this decision supersedes the earlier exception and ruleset instructions.
