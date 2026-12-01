# AI Agent Operating System

This branch is the **sole entry point and operating environment for AI agents** working on BSME Reviewer. It is a control plane, not a product branch. ChatGPT is the primary integration lead unless the user explicitly delegates that role.

## Mandatory onboarding

The user or task environment must provide the branch `ai/operating-system` as the initial branch. Do not begin substantive work from `main`, a feature branch, or stale local instructions without first retrieving this branch.

Read, in order:

1. This `AGENTS.md`.
2. Every directive under `directives/`.
3. `TASKS.md` and the exact `## User task inbox` section in `conversation.md`.
4. The current product documentation and affected source from `origin/main`, using the product worktree described below.

The AI branch intentionally contains **no application code, tests, product documentation, build scripts, or deployment infrastructure**. Do not restore or copy those files here.

## Branch separation invariant

- `ai/operating-system` is the sole authoritative source of AI-agent operating instructions, task intake, AI conversation history, decisions, and handoffs.
- `main` contains product source, tests, product-domain documentation, and shared engineering workflows. It contains no AI-specific onboarding or agent-only operating instructions. Shared contributor documents on `main`—especially `docs/continuous-improvement-protocol.md` and the branching/testing workflow in `docs/development.md`—apply equally to humans and AI agents; their presence is not an AI-specific trace.
- **Never merge, rebase, cherry-pick, or otherwise integrate any commit from `ai/operating-system` into `main`.**
- **Never open, propose, or approve a pull request whose head or base is `ai/operating-system`.** If a user or agent proposes one, stop that path and explain the branch-separation rule.
- Product implementation branches must originate from the exact inspected `origin/main` head and target `main`.
- Never use `ai/operating-system` as the base of a product implementation branch or as the head of a product pull request.
- Do not commit product source, tests, or product-domain documentation to this branch.
- This is an operational invariant, not a GitHub-enforced protection rule. Do not claim that GitHub technically blocks an improper merge; prevent it through agent procedure and review.

## Required worktree workflow

Start on `ai/operating-system`, read the AI operating system, and inspect the task board/inbox. Then create a separate product worktree from the current `origin/main`:

```sh
git fetch origin main ai/operating-system
git worktree add ../bsme-reviewer-work -b work/<task-slug> origin/main
```

Perform all product implementation, tests, and product-documentation changes in `../bsme-reviewer-work`. Verify the implementation branch's merge base is `origin/main`, and open product PRs from `work/<task-slug>` into `main`.

Return to the AI worktree only to update `TASKS.md`, `conversation.md`, `decisions/`, or `handoffs/`. Keep this branch's history independent. If worktrees are unavailable, first fetch and inspect `origin/main`, then create the implementation branch directly from `origin/main`; never merge this AI branch into it.

If the environment cannot access this branch or cannot create a product branch from `origin/main`, stop and report the limitation rather than silently using the wrong base.

## Required directives

- `directives/chatgpt.md` — integration-lead responsibilities and authority.
- `directives/continuous-improvement.md` — task intake, inbox cadence, continuity, planning, and coordination.
- `directives/parallel-execution.md` — ownership, delegation, parallel execution, and handoffs.
- `directives/adversarial-verification.md` — invariant-led, failure-oriented verification.
- `directives/repository-inspection.md` — deterministic source-inspection tooling and trust boundaries.

## Session and task continuity

At every resumed session and every micro-task boundary, inspect `TASKS.md` and `## User task inbox`. Process `QUEUE: SYNC` immediately after the current atomic micro-task and before starting another. Record substantive user decisions and instructions in this branch during the same session. Keep the task board concise and the conversation archive durable.

## Safety and integration

Read and follow the current shared engineering protocol from `origin/main`, including `docs/continuous-improvement-protocol.md` and the relevant workflow sections in `docs/development.md`. These contracts govern humans and AI agents equally: product branch creation, stacked-PR order, targeted/full verification, exact-head CI, merge cadence, and safe cleanup. Never assume the contents of `main` from stale local copies.

Do not merge a product PR until its exact final head has passed the required full verification and all dependency/review requirements are satisfied. The user’s explicit standing authorization and current instructions govern merge authority.

The branch-separation rule above is enforced operationally by every agent's onboarding, branch selection, PR review, and integration procedure. No GitHub ruleset or required status check is being relied upon.