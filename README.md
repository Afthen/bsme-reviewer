# AI Operating System — BSME Reviewer

This branch is the only AI-agent onboarding, repository meta-development, and coordination surface for the repository. Repository development is performed by agents, so the playbooks that govern how the repository is built and maintained live here.

## Start here

1. Read [AGENTS.md](AGENTS.md).
2. Read every required file in [directives/](directives/).
3. Read the canonical [meta-development playbook index](playbooks/README.md) and the relevant playbooks.
4. Inspect [TASKS.md](TASKS.md) and the [user task inbox](conversation.md#user-task-inbox).
5. Create a separate product worktree from the exact current `origin/main` before changing product source, tests, or product-domain reference documentation.

## Ownership boundary

- This branch owns AI onboarding, task coordination, agent roles, conversation history, decisions, handoffs, and all repository meta-development procedures: development workflow, engineering philosophy for implementation, topic-authoring process, performance benchmarking, branching, CI/testing, verification, PR review, integration, merge cadence, and branch cleanup.
- `main` owns product source, tests, product-domain technical reference documentation, package/build/test scripts, executable CI workflows, and deployment machinery.
- The procedures for operating and maintaining those executable artifacts live in this branch; the executable artifacts themselves remain on `main`.
- Product-specific reference documents remain on `main` so agents inspect them from the exact product revision being changed.

## Separation contract

- Never merge, rebase, cherry-pick, or otherwise integrate this branch into `main`.
- Never use this branch as the head or base of a product PR.
- Product implementation branches must originate from the exact inspected `origin/main` head and product PRs must target `main`.

The branch is intentionally not a runnable copy of BSME Reviewer. It is the operating system and meta-development playbook used by agents who build and maintain the product repository.

## AI Operating System architecture

The current approved operating model is **hybrid organization + autonomous execution**. Read these foundational contracts before designing agent orchestration or communication automation:

- [Operating model](architecture/operating-model.md) — persistent roles, dynamic runs, core services, invariants, lifecycle, and autonomy boundaries.
- [Agent registry](agents/registry.yaml) — initial logical role definitions and identity limitations.
- [Communication protocol](communication/protocol.md) — transport-neutral message envelope, message types, routing, delivery, and trust boundaries.
- [Authority model](governance/authority.md) — autonomous permissions, reserved approvals, delegation, and audit requirements.

These documents establish the architecture's foundation; they do not claim that an automated dispatcher, persistent runtime, or agent-to-agent execution engine is already deployed.

Additional continuity and execution contracts:

- [Durable event and memory model](memory/event-and-memory-model.md) — provenance-preserving event history, layered memory, compaction, and retrieval.
- [Agent execution lifecycle](execution/run-lifecycle.md) — run identity, state transitions, checkpoints, delegation, concurrency, budgets, and recovery.

