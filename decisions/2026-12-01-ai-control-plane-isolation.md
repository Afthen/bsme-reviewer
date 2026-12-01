# AI Control Plane Isolation

**Date:** 2026-12-01

## Context

The previous arrangement left AI-agent onboarding and operating instructions mixed into product documentation on `main`. The AI branch also retained a complete copy of product source, tests, documentation, and build infrastructure from its historical starting point.

## Decision

- `ai/operating-system` is the sole AI-agent onboarding and coordination branch.
- It contains only AI operating instructions, directives, task coordination, AI conversation history, decisions, and handoffs.
- Agents are explicitly supplied `ai/operating-system` as their initial branch. After onboarding, they create a separate product worktree/branch from the exact current `origin/main` head.
- Product PRs originate from those implementation branches and target `main`. The AI branch is never a product PR head/base and must never be merged into `main`.
- `main` remains free of AI-agent onboarding and operating instructions. One narrow exception is authorized: a dedicated GitHub Actions policy workflow rejects PRs whose source branch is `ai/operating-system`.

## Source-branch protection

GitHub's native branch protection/ruleset controls do not expose a direct rule that rejects a PR based only on its source branch. The repository therefore uses a workflow check:

- Workflow: `.github/workflows/reject-ai-control-plane-pr.yml`
- Stable job/check name: `source-branch-policy`
- Behavior: fails when `github.event.pull_request.head.ref` is exactly `ai/operating-system`; succeeds for other source branches.
- Added in PR #141 and squash-merged to `main` as commit `0111fbb189bf56db087091c125250070f0e1eb62`.
- Exact PR head `499eb89903b786542d3e62ae43612486395ef1a2` passed all 16 matrix shards, the full audit, and the source-branch-policy check.

**Required remaining GitHub setting:** configure `source-branch-policy` as a required status check for the `main` branch ruleset, with no bypass actors (including administrators where supported). The connected GitHub integration exposes ruleset reads only and cannot create or update rulesets. The latest ruleset read returned an empty list; classic branch protection remains unreadable through this integration (HTTP 403). Until the required check is configured in GitHub Settings, the workflow reports a failure but GitHub is not yet configured to block merging on that failure. Do not claim enforcement is complete until the required-check rule is verified.

## Consequences

- The AI branch is not a runnable application snapshot.
- Product work must use a separate worktree or checkout based on `origin/main`.
- AI branch history and product branch history remain separate.
- Historical product files removed from the AI branch's current tree remain recoverable from prior commits and from `main`.
- The user's latest instruction to add source-branch protection supersedes the earlier preference for zero AI-specific traces on `main`; the single narrow policy workflow is the deliberate exception.
