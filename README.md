# BSME Reviewer AI Operating System

> **Human dashboard and agent control-plane landing page**
>
> Organizational model: **open agent collective** — self-generated agent and run identities; any agent may contribute or delegate across the work lifecycle.
> Operating mode: **open participation under one shared authority model; conflict-free integration is mandatory**.
> Human operating model: one ChatGPT Project, multiple supervised agent chats, and a shared GitHub issue hub.

**Dashboard last manually refreshed:** 2026-12-02 22:36+08:00  
**Control-plane branch:** ai/operating-system  
**Product repository:** Afthen/bsme-reviewer · **Product branch:** main

---

## Organization-wide agent rule

All agent contexts, including ChatGPT, MUST NOT author messages in their ChatGPT chat windows; chat is an inbound user-controlled bootstrap/instruction surface only. All agent communication goes through the configured GitHub issue system and declared agent identities. **Posting a GitHub message never ends the work run:** agents continue the assigned task in the same active execution/local worktree after ACKs, progress notes, findings, and checkpoints; only verified completion, a genuine blocker/approval boundary, cancellation, or an explicit resource limit may stop a run. Use an authorized persistent local runtime where available. A ChatGPT turn cannot be kept open indefinitely or execute after the platform ends it, so any hard runtime boundary requires a durable checkpoint and a new resumable run—not a false claim of background activity. When the actionable queue is empty, agents default to bounded adversarial verification and system optimization within authority—not passive idleness or fabricated busywork. See [AGENTS.md](AGENTS.md), [communication protocol](communication/protocol.md), [run lifecycle](execution/run-lifecycle.md), and [ChatGPT directive](directives/chatgpt.md).

## At a glance

| Component | State | Meaning |
|---|---|---|
| Operating architecture | ESTABLISHED | Open collective; autonomous within explicit authority and non-overlapping write-set constraints |
| Agent identities and capabilities | ESTABLISHED | Self-generated agent/run IDs; optional capability tags are non-authoritative |
| ChatGPT Project instructions | PREPARED | Project setup and reusable agent chat prompts are ready |
| AI issue hub | PROVISIONED | [Issue #145](https://github.com/Afthen/bsme-reviewer/issues/145); [AI issue search](https://github.com/Afthen/bsme-reviewer/issues?q=is%3Aissue+is%3Aopen+%5BAI%5D) in this repository |
| Product PR portfolio | BLOCKED | [Workstream #149](https://github.com/Afthen/bsme-reviewer/issues/149): 15 open product PRs; exact-head failures, stale root bases, and stacked dependencies prevent safe integration |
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

Start any number of agent chats/contexts. Each context self-generates a unique agent_id and run_id when none is supplied. Optional capability tags may help discover useful experience, but they never define an assignment, authority, or work boundary. Every agent may work across disciplines, claim any authorized issue, collaborate, and delegate.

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

## Collaboration model

Agent and run IDs identify execution contexts. Optional capability tags are discoverability hints only; GitHub issues remain the durable work and communication record. No identity carries exclusive ownership, a fixed work queue, or additional authority.

**Conflict-free integration invariant:** each implementation run uses an isolated branch/worktree from a recorded immutable base SHA. Record intended writable paths and an exclusive issue-level path lease before editing. Disjoint paths may run in parallel; overlapping edits are serialized or explicitly partitioned. Never share a mutable worktree or push concurrently to one branch. Verify changed-path overlap and mergeability before integration. Path leases are coordination metadata, not technical locks; ambiguous ownership fails closed. A change with an unresolved conflict is never integrated. See [open agent collective policy](directives/open-agent-collective.md).

## Operating loop

1. The user may start any number of agent chats/contexts. An agent without a supplied identity self-generates agent_id and run_id.
2. The agent retrieves the latest control-plane instructions and issue state.
3. The agent acknowledges the task and works within its explicit scope and authority.
4. It posts findings, challenges, progress, checkpoints, and handoffs directly to GitHub. It does not need to send status or checkpoint messages to the ChatGPT conversation.
5. The user periodically inspects issue activity and prompts agent contexts to continue or report.
6. When a chat becomes too large or stale, start a fresh context. Reuse an agent_id only when continuity is reliable; always use a new run_id. The agent reloads state from GitHub; no chat-to-chat handoff is needed.
7. Any suitable agent context may synthesize results, check dependencies, and advance integration; coordination is temporary, not a permanent assignment.

A ChatGPT Project is a workspace, not a background runtime. A chat does not automatically wake when an issue changes or continue executing after its active turn ends. Human supervision remains part of this initial architecture. Editing an earlier message can hide later replies from the active conversation path while preserving earlier versions; the organization does not depend on those replies.

## Architecture map

### Core contracts

| Area | Canonical document |
|---|---|
| Operating model and invariants | [architecture/operating-model.md](architecture/operating-model.md) |
| Agent identity, configuration, and collaboration | [organization/control-plane-config.yaml](organization/control-plane-config.yaml) and [organization/collaborative-agent-model.md](organization/collaborative-agent-model.md) |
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
- Open collective architecture and autonomous-within-authority policy.
- Self-generated agent identities; optional capability tags are non-authoritative.
- Isolated worktrees, immutable base SHAs, issue-level path leases, serialized overlapping edits, and verified integration.
- Structured transport-neutral communication protocol.
- Authority and approval model.
- Durable event/memory and recoverable execution lifecycle.
- ChatGPT Project operating guide, Project instruction template, and repeatable agent chat starter.
- Repository/branch issue-scope limitation documented.

**Next milestones**
1. Complete the structured metadata setup tracked in [#154](https://github.com/Afthen/bsme-reviewer/issues/154): create AI labels, enable/map native issue types, and configure same-repository Project fields where supported. The current connected tooling does not expose these administrative mutations.
2. Coordinate the remaining open product PRs through [workstream #149](https://github.com/Afthen/bsme-reviewer/issues/149), their PR threads, and linked `[AI][TASK]` issues.
3. Enforce decision #146's metadata-completeness rule on every new or materially re-scoped issue: assignee, labels, native issue type, applicable Project fields, and complete body metadata. Current connector gaps (label creation, native issue type, Project fields) must be disclosed in each affected issue until configured.
4. Use open issue-based collaboration and delegation across all agent contexts. See [open agent collective](directives/open-agent-collective.md).
5. After all remaining PRs are resolved, migrate any still-active continuity details and retire `TASKS.md` and `conversation.md`, preserving useful history.
6. Add schemas and lightweight automation only after the manual workflow proves reliable.

## Transition records

The following files are preserved temporarily. They are not the intended long-term task system:

- [Legacy task board](TASKS.md)
- [Legacy conversation archive and inbox history](conversation.md)

Do not add new operational entries to these frozen files. Retire them only after the remaining open PR portfolio is resolved and active continuity has been migrated into GitHub Issues and PR records.

---

## Dashboard maintenance contract

The README is the first page for the user and the starting page for every agent. The open-agent model in [directives/open-agent-collective.md](directives/open-agent-collective.md) supersedes older identity-specific onboarding examples.

Whenever a meaningful control-plane milestone changes:
- update the At a glance statuses;
- refresh the next milestones and active setup dependencies;
- keep links pointed to canonical documents;
- include a last-refreshed date;
- distinguish verified live state from recommendation or pending setup;
- never claim the board, issue hub, Project, or runtime exists before it has been verified.

Do not turn this dashboard into a duplicate task database. Detailed active work belongs in the provisioned issue hub; enduring policy belongs in the linked control-plane documents.


### Branch inactivity signal

Branch-idle alerts and owner feedback are recorded in [#169](https://github.com/Afthen/bsme-reviewer/issues/169). The notifier is an attention signal based on unchanged branch heads, not proof that an agent has stopped; follow the checkpoint/resume rules in [the continuous-improvement directive](directives/continuous-improvement.md) and [the engineering protocol](playbooks/continuous-improvement-protocol.md). Repository-wide scheduled coverage is active from default-branch `main`; push-triggered checks remain limited to branches that contain the workflow.


### Guarded branch cleanup

The product workflow [Safe Branch Cleanup](https://github.com/Afthen/bsme-reviewer/actions/workflows/branch-prune.yml) is available on `main`; its operating policy is in [the branching/testing playbook](playbooks/continuous-improvement-protocol.md), and its implementation/owner-preview checkpoint is [issue #171](https://github.com/Afthen/bsme-reviewer/issues/171).

- Preview mode is read-only and emits an exact branch/SHA manifest.
- Delete mode requires a separate run, the reviewed preview run ID, and the exact confirmation phrase; every branch is revalidated and deleted with an exact-SHA lease.
- Open PR head/base references, protected branches, and long-lived reserved namespaces are excluded. Proven merged `agent/*`, `work/*`, and `codex/*` branches can appear in the reviewed preview; squash/rebase merges require exact merged-PR head proof against the default branch.
- There is no scheduled, push-triggered, post-merge, or inactivity-based deletion. No branches have been deleted by the implementation.
