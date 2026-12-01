# AI Control Plane Isolation

**Date:** 2026-12-01

## Context

The previous arrangement left a bootstrap pointer and references to the AI operating-system branch in product documentation on `main`. The AI branch also retained a complete copy of product source, tests, documentation, and build infrastructure from its historical starting point.

## Decision

- `ai/operating-system` is the sole AI-agent onboarding and coordination branch.
- It contains only AI operating instructions, directives, task coordination, AI conversation history, decisions, and handoffs.
- `main` contains no AI-agent bootstrap, AI-specific operating instructions, AI-specific merge guard, or pointers to the AI branch.
- Agents are explicitly supplied `ai/operating-system` as their initial branch. After onboarding, they create a separate product worktree/branch from the exact current `origin/main` head.
- Product PRs originate from those implementation branches and target `main`. The AI branch is never a product PR head/base and must never be merged into `main`.
- The user explicitly chose **absolute separation** over an automated source-branch merge guard. Do not add an AI-specific workflow, status check, or other AI trace to `main`.

## GitHub merge protection

GitHub's native branch protection/ruleset controls do not expose a rule that rejects a pull request based only on its source branch. A required status check on `main` could enforce this by failing when the PR head ref is `ai/operating-system`, but that requires an AI-specific workflow/check definition on `main`. This option was rejected to preserve absolute separation.

The repository's ruleset read returned an empty list. The connected GitHub integration could not read the legacy branch-protection endpoint (HTTP 403), so existing branch-protection settings could not be independently verified. Do not claim that GitHub technically prevents a merge. The invariant is enforced through branch architecture, explicit onboarding, and operating procedure: never create a PR from `ai/operating-system`, never use it as a product branch base, and never merge it into `main`.

## Consequences

- The AI branch is not a runnable application snapshot.
- Product work must use a separate worktree or checkout based on `origin/main`.
- AI branch history and product branch history remain separate.
- Historical product files are removed from the AI branch's current tree but remain recoverable from its prior commits and from `main`.
- There is intentionally no automated GitHub source-branch rejection check because such a check would violate the user's absolute-separation decision.
