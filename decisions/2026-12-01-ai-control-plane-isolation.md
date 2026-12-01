# AI Control Plane Isolation

**Date:** 2026-12-01

## Context

The previous arrangement left a bootstrap pointer and references to the AI operating-system branch in product documentation on `main`. The AI branch also retained a complete copy of product source, tests, documentation, and build infrastructure from its historical starting point.

## Decision

- `ai/operating-system` is the sole AI-agent onboarding and coordination branch.
- It contains only AI operating instructions, directives, task coordination, AI conversation history, decisions, and handoffs.
- `main` contains no AI-agent bootstrap, AI-specific operating instructions, or pointers to the AI branch.
- Agents are explicitly supplied `ai/operating-system` as their initial branch. After onboarding, they create a separate product worktree/branch from the exact current `origin/main` head.
- Product PRs originate from those implementation branches and target `main`. The AI branch is never a product PR head/base and must never be merged into `main`.

## GitHub merge protection

GitHub's native branch protection/ruleset controls do not expose a rule that rejects a pull request based only on its source branch. A required status check on `main` can enforce this by failing when `github.event.pull_request.head.ref == 'ai/operating-system'`. The check must be required and configured with no bypass actors (including administrators where supported).

That enforcement requires a workflow/check definition on `main`, which is itself an AI-specific trace and conflicts with the clean-product-branch requirement. The repository's ruleset read currently returns an empty list. The connected GitHub integration cannot read the legacy branch-protection endpoint (HTTP 403), so existing branch-protection settings could not be independently verified. Do not add the workflow or claim hard enforcement until the user explicitly chooses between absolute separation and an automated source-branch merge guard.

## Consequences

- The AI branch is not a runnable application snapshot.
- Product work must use a separate worktree or checkout based on `origin/main`.
- AI branch history and product branch history remain separate.
- Historical product files are removed from the AI branch's current tree but remain recoverable from its prior commits and from `main`.
