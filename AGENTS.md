# AI Agent Bootstrap

The canonical AI operating system is maintained on the separate, unmerged [ai/operating-system branch](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system). This file is only a discovery pointer; it intentionally contains no duplicated AI operating rules.

Before substantive work, retrieve and read, in order:

1. [AGENTS.md](https://github.com/Afthen/bsme-reviewer/blob/ai/operating-system/AGENTS.md) from `ai/operating-system`.
2. Every required supplemental directive linked by that file under `directives/`.
3. `TASKS.md` and the `## User task inbox` in `conversation.md` from the same branch.
4. The product README, Engineering Philosophy, Development Workflow, Continuous Improvement Protocol, Architecture, and affected subsystem documentation from the checked-out product branch.

With a local Git checkout, fetch the branch and read the files from that ref (do not merge it into the working branch):

```sh
git fetch origin ai/operating-system
git show origin/ai/operating-system:AGENTS.md
```

The AI operating-system branch is a control plane for agent instructions, task intake, conversation history, decisions, and handoffs. It must never be merged into `main`. Product source and canonical product-domain documentation remain on `main` and isolated engineering branches.

If the canonical branch cannot be retrieved, do not silently fall back to stale instructions or begin substantive work; report the access limitation.
