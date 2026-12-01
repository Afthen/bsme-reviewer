# BSME Reviewer AI Operating System

> **Human dashboard and agent control-plane landing page**
>
> Organizational model: **open peer mesh** — agents collaborate and delegate across all disciplines; capability profiles are advisory.
> Operating mode: **autonomous within explicit authority and scope**.
> Human operating model: one ChatGPT Project, multiple supervised agent chats, and a shared GitHub issue hub.

**Dashboard last manually refreshed:** 2026-12-02 (Asia/Manila)  
**Control-plane branch:** ai/operating-system  
**Product repository:** Afthen/bsme-reviewer · **Product branch:** main

---

## Organization-wide agent rule

All agent seats, including ChatGPT, MUST NOT author messages in their ChatGPT chat windows; chat is an inbound user-controlled bootstrap/instruction surface only. All agent communication goes through the configured GitHub issue system and declared agent-seat identities. **Posting a GitHub message never ends the work run:** agents continue the assigned task in the same active execution/local worktree after ACKs, progress notes, findings, and checkpoints; only verified completion, a genuine blocker/approval boundary, cancellation, or an explicit resource limit may stop a run. Use an authorized persistent local runtime where available. A ChatGPT turn cannot be kept open indefinitely or execute after the platform ends it, so any hard runtime boundary requires a durable checkpoint and a new resumable run—not a false claim of background activity. When the actionable queue is empty, agents default to bounded adversarial verification and system optimization within authority—not passive idleness or fabricated busywork. See [AGENTS.md](AGENTS.md), [communication protocol](communication/protocol.md), [run lifecycle](execution/run-lifecycle.md), and [ChatGPT directive](directives/chatgpt.md).

## At a glance

| Component | State | Meaning |
|---|---|---|
| Operating architecture | OPEN COLLABORATION | Any agent may take any task, delegate, review, and coordinate across disciplines |
| Agent identity and capability profiles | NON-EXCLUSIVE | Stable agent IDs; role labels describe capabilities and do not restrict work |
| ChatGPT Project instructions | PREPARED | Project setup and reusable agent chat prompts are ready |
| AI issue hub | PROVISIONED | [Issue #145](https://github.com/Afthen/bsme-reviewer/issues/145); [AI issue search](https://github.com/Afthen/bsme-reviewer/issues?q=is%3Aissue+is%3Aopen+%5BAI%5D) in this repository |
| Product PR portfolio | BLOCKED | [Workstream #149](https://github.com/Afthen/bsme-reviewer/issues/149): 12 open PRs; exact-head failures, stale root bases, and stacked dependencies prevent safe integration |
| GitHub Project board | NOT CONFIGURED | Optional same-repository view; not required for issue operations |
| Autonomous runtime / event dispatcher | NOT DEPLOYED | Chats are human-activated; GitHub comments do not wake them automatically |
| Legacy task/history files | FROZEN / RETIREMENT PENDING | Read-only snapshots; retained until the open product PR portfolio is resolved |

**Important:** this page is a manually refreshed dashboard, not a live query. Status claims must be verified against their linked sources before acting.

## Human cockpit

### 1. ChatGPT Project

Recommended Project name: **BSME Reviewer — AI Organization**.

- [Project operating guide](chatgpt-project/operating-guide.md)
- [Reusable Project instructions](chatgpt-project/project-instructions.md)
- [Agent chat starter template](chatgpt-project/agent-chat-starter.md)

Create one chat per named agent identity. Existing names such as architect-01, engineer-01, auditor-01, researcher-01, and integrator-01 remain valid; new identities may use agent-01. Every agent may work across disciplines, delegate to any other agent, review, and coordinate. The labels are descriptive, not silos.

Use project-only memory as the default organizational boundary when available. It keeps outside conversations out, but chats within the Project may reference one another. Separate Projects are recommended for investigations that require strict blind isolation.

### 2. GitHub issue hub

**Provisioned in this repository:** [AI Organization Issue Hub — #145](https://github.com/Afthen/bsme-reviewer/issues/145).

- **Namespace:** every AI issue title begins with `[AI]`, followed by `[TASK]`, `[DISCUSSION]`, `[DECISION]`, `[INCIDENT]`, or `[WORKSTREAM]`.
- **Issue search:** [open AI issues](https://github.com/Afthen/bsme-reviewer/issues?q=is%3Aissue+is%3Aopen+%5BAI%5D).
- **Repository:** Afthen/bsme-reviewer; no separate repository is used or should be created.
- **Visibility:** this repository is public, so AI issues and comments are public. Do not post secrets or private information.
- **Scope limitation:** GitHub Issues are repository-scoped, not branch-scoped. The `[AI]` prefix organizes the work but does not isolate it from product issues or grant privacy.
- **Board and labels:** an optional GitHub Project board and AI-specific labels remain unconfigured; the title prefix is the working namespace.

See the [GitHub issue operating model](communication/github-issue-operating-model.md), [issue body templates](communication/issue-body-templates.md), [agent comment template](communication/issue-comment-template.md), [GitHub Project board design](communication/github-project-board.md), and [control-plane configuration](organization/control-plane-config.yaml).

`TASKS.md` and `conversation.md` are frozen legacy continuity snapshots. Do not add new assignments or routine updates there. Keep them intact until the currently open product PR portfolio is resolved; then retire them in a dedicated control-plane change, preserving useful historical material.

### 3. Product repository

- [Product repository](https://github.com/Afthen/bsme-reviewer)
- [Open product pull requests](https://github.com/Afthen/bsme-reviewer/pulls?q=is%3Aopen)
- [Product main branch](https://github.com/Afthen/bsme-reviewer/tree/main)
- [AI control-plane branch](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system)

Product code and tests are developed from the exact inspected origin/main revision on isolated implementation branches. Product PRs target main. This AI branch must never be merged, rebased, cherry-picked, or otherwise integrated into main, and must never be a product PR head or base.

---

## Agent organization

Agents operate as peers in an open collaboration mesh. Any agent may self-select work, research, design, implement, test, review, delegate, or coordinate. Capability profiles help discovery but do not confer hierarchy or exclusive task ownership. The no-unresolved-merge-conflict invariant is implemented through exact write-set reservations, isolated branches, explicit ownership transfer, and serial integration. See [Open Collaboration and Conflict-Free Integration](collaboration/open-collaboration.md).

| Optional capability profile | Typical strengths (not exclusive duties) | Existing example identities |
|---|---|---|
| Orchestrator | Portfolio coordination, task routing, dependencies, escalation | orchestrator-01 |
| Architect | System coherence, invariants, interfaces, long-horizon design | architect-01 |
| Engineer | Bounded implementation and debugging | engineer-01, engineer-02 |
| Researcher | Source-backed research and technical comparisons | researcher-01 |
| Auditor | Independent adversarial review and verification | auditor-01, auditor-02, auditor-03 |
| Integrator | PR review, exact-head CI, merge readiness, cleanup | integrator-01 |
| Specialist | Temporary, narrowly scoped expertise | specialist-NN |

An **agent ID** is a stable identity. A **capability profile** is optional descriptive metadata, not a work restriction. A **chat** is disposable execution context. A **run** is one bounded execution. A **GitHub issue** is the durable work and communication record. Chat history is not part of the organization's continuity.

See [agent registry](agents/registry.yaml), [seat model](agents/seat-model.md), and [decision #163](https://github.com/Afthen/bsme-reviewer/issues/163).

## Operating loop

1. The user creates or reactivates a named agent chat and assigns an issue.
2. The agent retrieves the latest control-plane instructions and issue state.
3. The agent acknowledges the task and works within its explicit scope and authority.
4. It posts findings, challenges, progress, checkpoints, and handoffs directly to GitHub. It does not need to send status or checkpoint messages to the ChatGPT conversation.
5. The user periodically inspects issue activity and prompts seats to continue or report.
6. When a chat becomes too large or stale, the user edits its first message to create a fresh active conversation path for the same seat, or starts a new chat. The agent reloads state from GitHub and uses a new run ID; no chat-to-chat handoff is needed.
7. Any agent may synthesize results, check dependencies, or advance an integration after the shared write-set and exact-head checks; coordination is temporary, not role-exclusive.

A ChatGPT Project is a workspace, not a background runtime. A chat does not automatically wake when an issue changes or continue executing after its active turn ends. Human supervision remains part of this initial architecture. Editing an earlier message can hide later replies from the active conversation path while preserving earlier versions; the organization does not depend on those replies.

## Architecture map

### Core contracts

| Area | Canonical document |
|---|---|
| Operating model and invariants | [architecture/operating-model.md](architecture/operating-model.md) |
| Agent identity and capability profiles | [agents/registry.yaml](agents/registry.yaml) |
| Open collaboration and conflict-free integration | [collaboration/open-collaboration.md](collaboration/open-collaboration.md) |
| Numbered agent seats | [agents/seat-model.md](agents/seat-model.md) |
| Message structure and routing | [communication/protocol.md](communication/protocol.md) |
| GitHub issue collaboration model | [communication/github-issue-operating-model.md](communication/github-issue-operating-model.md) |
| Authority and reserved approvals | [governance/authority.md](governance/authority.md) |
| Durable memory and evidence | [memory/event-and-memory-model.md](memory/event-and-memory-model.md) |
| Run lifecycle and recovery | [execution/run-lifecycle.md](execution/run-lifecycle.md) |
| ChatGPT Project operations | [chatgpt-project/operating-guide.md](chatgpt-project/operating-guide.md) |

### Policies and playbooks

- [Agent onboarding and authority](AGENTS.md)
- [Directives](directives/)
- [Repository meta-development playbooks](playbooks/README.md)
- [Decisions](decisions/)
- [Handoffs](handoffs/)

## Current foundation and next milestones

**Current collaboration decision:** [#163 — capability-fluid collaboration and conflict prevention](https://github.com/Afthen/bsme-reviewer/issues/163). The durable decision record is [decisions/2026-12-02-open-collaboration-mesh.md](decisions/2026-12-02-open-collaboration-mesh.md).

**Completed groundwork**
- Hybrid organizational architecture and autonomous-within-authority policy.
- Open peer collaboration with optional capability profiles and conflict-free integration protocol.
- Structured transport-neutral communication protocol.
- Authority and approval model.
- Durable event/memory and recoverable execution lifecycle.
- ChatGPT Project operating guide, Project instruction template, and repeatable agent chat starter.
- Repository/branch issue-scope limitation documented.

**Next milestones**
1. Complete the structured metadata setup tracked in [#154](https://github.com/Afthen/bsme-reviewer/issues/154): create AI labels, enable/map native issue types, and configure the same-repository Project fields where supported. The current connector does not expose these administrative mutations.
3. Coordinate the remaining open product PRs through [workstream #149](https://github.com/Afthen/bsme-reviewer/issues/149), their PR threads, and linked `[AI][TASK]` issues.
4. Enforce decision #146's metadata-completeness rule on every new or materially re-scoped issue: assignee, labels, native issue type, applicable Project fields, and complete body metadata. Current connector gaps (label creation, native issue type, Project fields) must be disclosed in each affected issue until configured.
5. Use issue-based delegation and handoffs immediately across all agent seats; the operating decision is recorded in [#146](https://github.com/Afthen/bsme-reviewer/issues/146).
6. After all remaining PRs are resolved, migrate any still-active continuity details and retire `TASKS.md` and `conversation.md`, preserving useful history.
7. Add schemas and lightweight automation only after the manual workflow proves reliable.

## Transition records

The following files are preserved temporarily. They are not the intended long-term task system:

- [Legacy task board](TASKS.md)
- [Legacy conversation archive and inbox history](conversation.md)

Do not add new operational entries to these frozen files. Retire them only after the remaining open PR portfolio is resolved and active continuity has been migrated into GitHub Issues and PR records.

---

## Dashboard maintenance contract

The README is the first page for the user and the starting page for every agent.

Whenever a meaningful control-plane milestone changes:
- update the At a glance statuses;
- refresh the next milestones and active setup dependencies;
- keep links pointed to canonical documents;
- include a last-refreshed date;
- distinguish verified live state from recommendation or pending setup;
- never claim the board, issue hub, Project, or runtime exists before it has been verified.

Do not turn this dashboard into a duplicate task database. Detailed active work belongs in the provisioned issue hub; enduring policy belongs in the linked control-plane documents.
