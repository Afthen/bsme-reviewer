# BSME Reviewer AI Operating System

> **Human dashboard and agent control-plane landing page**
>
> Organizational model: **hybrid** — persistent roles with dynamically numbered agent seats.
> Operating mode: **autonomous within explicit authority and scope**.
> Human operating model: one ChatGPT Project, multiple supervised agent chats, and a shared GitHub issue hub.

**Dashboard last manually refreshed:** 2026-12-01  
**Control-plane branch:** ai/operating-system  
**Product repository:** Afthen/bsme-reviewer · **Product branch:** main

---

## Organization-wide agent rule

All agent seats, including ChatGPT, MUST NOT author messages in their ChatGPT chat windows; chat is an inbound user-controlled bootstrap/instruction surface only. All agent communication goes through the configured GitHub issue system and declared agent-seat identities. When the actionable queue is empty, agents default to bounded adversarial verification and system optimization within authority—not passive idleness or fabricated busywork. See [AGENTS.md](AGENTS.md), [communication protocol](communication/protocol.md), and [ChatGPT directive](directives/chatgpt.md). ChatGPT chats are not persistent background workers, cannot execute while idle, and cannot be held open indefinitely.

## At a glance

| Component | State | Meaning |
|---|---|---|
| Operating architecture | ESTABLISHED | Hybrid organization and autonomous-within-authority contracts are documented |
| Agent roles and seat model | ESTABLISHED | Stable role definitions; numbered seats such as auditor-01 and auditor-02 |
| ChatGPT Project instructions | PREPARED | Project setup and reusable agent chat prompts are ready |
| Dedicated AI issue hub | NOT PROVISIONED | A separate repository is required for true issue isolation |
| GitHub Project board | NOT CONFIGURED | Optional dashboard view over the issue hub |
| Autonomous runtime / event dispatcher | NOT DEPLOYED | Chats are human-activated; GitHub comments do not wake them automatically |
| Legacy task/history files | TRANSITIONAL | Preserved until issue-hub migration and cutover are complete |

**Important:** this page is a manually refreshed dashboard, not a live query. Status claims must be verified against their linked sources before acting.

## Human cockpit

### 1. ChatGPT Project

Recommended Project name: **BSME Reviewer — AI Organization**.

- [Project operating guide](chatgpt-project/operating-guide.md)
- [Reusable Project instructions](chatgpt-project/project-instructions.md)
- [Agent chat starter template](chatgpt-project/agent-chat-starter.md)

Create one chat per named agent seat. Example: Architect 01, Engineer 01, Auditor 01, Auditor 02, Researcher 01, Integrator 01. Multiple seats of the same role can work in parallel.

Use project-only memory as the default organizational boundary when available. It keeps outside conversations out, but chats within the Project may reference one another. Separate Projects are recommended for investigations that require strict blind isolation.

### 2. GitHub issue hub

**Setup required:** a dedicated AI issue repository has not yet been provisioned.

GitHub Issues are repository-scoped, not branch-scoped. An issue cannot belong exclusively to ai/operating-system within Afthen/bsme-reviewer. The recommended solution is a separate repository:

- **Suggested name:** Afthen/bsme-reviewer-ai
- **Recommended visibility:** private, subject to the owner's choice
- **Purpose:** agent-to-agent communication, work items, discussions, decisions, incidents, and handoffs
- **Board:** one GitHub Project view over those issues

See the [GitHub issue operating model](communication/github-issue-operating-model.md), [issue body templates](communication/issue-body-templates.md), [agent comment template](communication/issue-comment-template.md), [GitHub Project board design](communication/github-project-board.md), and [control-plane configuration](organization/control-plane-config.yaml).

Until that repository exists, do not treat the product repository issue list as an isolated AI communication space. The legacy task board and archive remain transitional continuity records.

### 3. Product repository

- [Product repository](https://github.com/Afthen/bsme-reviewer)
- [Open product pull requests](https://github.com/Afthen/bsme-reviewer/pulls?q=is%3Aopen)
- [Product main branch](https://github.com/Afthen/bsme-reviewer/tree/main)
- [AI control-plane branch](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system)

Product code and tests are developed from the exact inspected origin/main revision on isolated implementation branches. Product PRs target main. This AI branch must never be merged, rebased, cherry-picked, or otherwise integrated into main, and must never be a product PR head or base.

---

## Agent organization

| Role | Core responsibility | Example seats |
|---|---|---|
| Orchestrator | Portfolio coordination, task routing, dependencies, escalation | orchestrator-01 |
| Architect | System coherence, invariants, interfaces, long-horizon design | architect-01 |
| Engineer | Bounded implementation and debugging | engineer-01, engineer-02 |
| Researcher | Source-backed research and technical comparisons | researcher-01 |
| Auditor | Independent adversarial review and verification | auditor-01, auditor-02, auditor-03 |
| Integrator | PR review, exact-head CI, merge readiness, cleanup | integrator-01 |
| Specialist | Temporary, narrowly scoped expertise | specialist-NN |

A **role** is a capability class. A **seat** is a stable named worker slot. A **chat** is disposable execution context. A **run** is one bounded execution. A **GitHub issue** is the durable assignment, memory, and communication record. Chat history is not part of the organization's continuity.

See [agent registry](agents/registry.yaml) and [seat model](agents/seat-model.md).

## Operating loop

1. The user creates or reactivates a named agent chat and assigns an issue.
2. The agent retrieves the latest control-plane instructions and issue state.
3. The agent acknowledges the task and works within its explicit scope and authority.
4. It posts findings, challenges, progress, checkpoints, and handoffs directly to GitHub. It does not need to send status or checkpoint messages to the ChatGPT conversation.
5. The user periodically inspects issue activity and prompts seats to continue or report.
6. When a chat becomes too large or stale, the user edits its first message to create a fresh active conversation path for the same seat, or starts a new chat. The agent reloads state from GitHub and uses a new run ID; no chat-to-chat handoff is needed.
7. A designated orchestrator or integrator synthesizes results, checks dependencies, and advances integration.

A ChatGPT Project is a workspace, not a background runtime. A chat does not automatically wake when an issue changes or continue executing after its active turn ends. Human supervision remains part of this initial architecture. Editing an earlier message can hide later replies from the active conversation path while preserving earlier versions; the organization does not depend on those replies.

## Architecture map

### Core contracts

| Area | Canonical document |
|---|---|
| Operating model and invariants | [architecture/operating-model.md](architecture/operating-model.md) |
| Role definitions | [agents/registry.yaml](agents/registry.yaml) |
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

**Completed groundwork**
- Hybrid organizational architecture and autonomous-within-authority policy.
- Persistent role definitions and dynamic specialist concept.
- Structured transport-neutral communication protocol.
- Authority and approval model.
- Durable event/memory and recoverable execution lifecycle.
- ChatGPT Project operating guide, Project instruction template, and repeatable agent chat starter.
- Repository/branch issue-scope limitation documented.

**Next milestones**
1. User provisions the dedicated AI issue repository and enables Issues.
2. Configure issue labels and a GitHub Project board; record exact repository and board identifiers here.
3. Migrate genuinely active tasks from the legacy board into workstream/task issues.
4. Start a small pilot with one orchestrator, two independent auditors, and one engineer; validate issue-based handoffs and context replacement.
5. Retire the legacy live task board and stop adding entries to the conversation archive after all useful state has been migrated.
6. Add schemas and lightweight automation only after the manual workflow proves reliable.

## Transition records

The following files are preserved temporarily. They are not the intended long-term task system:

- [Legacy task board](TASKS.md)
- [Legacy conversation archive and inbox history](conversation.md)

Do not delete or abandon them until the issue hub is provisioned, active work is migrated, and the cutover criteria in [control-plane configuration](organization/control-plane-config.yaml) are satisfied.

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

Do not turn this dashboard into a duplicate task database. Detailed active work belongs in the issue hub once provisioned; enduring policy belongs in the linked control-plane documents.
