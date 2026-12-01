# AI Operating System — BSME Reviewer

This branch is the only AI-agent onboarding and coordination surface for the repository.

## Start here

1. Read [AGENTS.md](AGENTS.md).
2. Read every required file in [directives/](directives/).
3. Inspect [TASKS.md](TASKS.md) and the [user task inbox](conversation.md#user-task-inbox).
4. Create a separate product worktree from `origin/main` before changing product code or product documentation.

## Separation contract

- This branch contains AI instructions, task coordination, conversation history, decisions, and handoffs only.
- Product source, tests, product documentation, and CI workflows live on `main` and isolated engineering branches.
- Never merge this branch into `main`; never base product implementation branches on this branch.
- Product pull requests must originate from branches created from `origin/main` and target `main`.

The branch is intentionally not a runnable copy of BSME Reviewer. It is the operating system used by agents who work on the product repository.
