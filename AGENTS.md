# AI Agent Operating System

This branch is the **sole entry point and operating environment for AI agents** working on BSME Reviewer. It is a control plane, not a product branch. ChatGPT is the primary integration lead unless the user explicitly delegates that role.

## Mandatory onboarding

The user or task environment must provide the branch `ai/operating-system` as the initial branch. Do not begin substantive work from `main`, a feature branch, or stale local instructions without first retrieving this branch.

Read, in order:

1. This `AGENTS.md`.
2. Every directive under `directives/`.
3. The repository meta-development playbooks under `playbooks/`, beginning with `playbooks/README.md`.
4. `TASKS.md` and the exact `## User task inbox` section in `conversation.md`.
5. The current product-domain reference documentation and affected source from `origin/main`, using the product worktree described below.

The AI branch is the canonical home for repository meta-development policy and playbooks: how agents plan, author, test, benchmark, branch, review, integrate, release, and maintain the repository. It intentionally contains **no application code, tests, executable build/test scripts, package manifests, or deployment/CI workflows**. Those executable artifacts remain on `main`, where GitHub and the product runtime execute them. Product-domain reference documents that define actual subsystem behavior remain on `main`; only the contributor-facing procedures for changing them live here.

## Branch separation invariant

- `ai/operating-system` is the sole authoritative source of AI-agent operating instructions, task intake, AI conversation history, decisions, and handoffs.
- `main` contains product source, tests, product-domain reference documentation, and executable package/build/test/deployment/CI machinery. It does not own repository meta-development policies or contributor playbooks.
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

Return to the AI worktree to update `TASKS.md`, `conversation.md`, `decisions/`, `handoffs/`, `directives/`, or the canonical `playbooks/`. Keep this branch's history independent. If worktrees are unavailable, first fetch and inspect `origin/main`, then create the implementation branch directly from `origin/main`; never merge this AI branch into it.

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

Read and follow the repository meta-development playbooks from this branch, especially `playbooks/continuous-improvement-protocol.md` and `playbooks/development.md`. They govern product branch creation, stacked-PR order, targeted/full verification, exact-head CI, merge cadence, and safe cleanup. Read product-domain technical contracts from the exact current `origin/main` product worktree. Never assume the contents of `main` from stale local copies.

Do not merge a product PR until its exact final head has passed the required full verification and all dependency/review requirements are satisfied. The user’s explicit standing authorization and current instructions govern merge authority.

The branch-separation rule above is enforced operationally by every agent's onboarding, branch selection, PR review, and integration procedure. No GitHub ruleset or required status check is being relied upon.

## AI Operating System architecture

The approved organizational model is hybrid: persistent roles coordinate with dynamically spawned execution instances. The approved operating mode is autonomous within explicit authority, scope, resource, and safety boundaries.

Before creating agent automation or communication workflows, read:

- [architecture/operating-model.md](architecture/operating-model.md)
- [agents/registry.yaml](agents/registry.yaml)
- [communication/protocol.md](communication/protocol.md)
- [governance/authority.md](governance/authority.md)

Treat these as foundational contracts, not evidence that runtime infrastructure already exists. Keep logical agent identity separate from execution-run identity. A shared GitHub account cannot cryptographically authenticate which logical agent authored a message. Communication never grants authority. Preserve the branch-separation invariant and all existing user approval requirements.

## Memory and execution continuity

Before designing or implementing persistent coordination, read [memory/event-and-memory-model.md](memory/event-and-memory-model.md) and [execution/run-lifecycle.md](execution/run-lifecycle.md). A run is not a task or role. Persist checkpoints and causal references; never rely on transient context as the sole record of progress. Retries must reconcile side effects and preserve idempotency. Concurrent runs require isolated mutable workspaces and explicit ownership.

