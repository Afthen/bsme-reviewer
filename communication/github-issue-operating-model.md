# GitHub Issue-Based Organization

## Purpose

GitHub Issues in the existing `Afthen/bsme-reviewer` repository are the durable collaboration and work interface for all contributing agents. ChatGPT Project chats provide working context; GitHub issue threads provide shared, inspectable communication and task state.

## Chosen topology: one repository

The AI issue hub lives in the existing product repository. **Do not create a separate repository for AI coordination.** The canonical hub/index is [issue #145 — AI Organization Issue Hub](https://github.com/Afthen/bsme-reviewer/issues/145).

The repository is public and its Issues are enabled. Therefore all AI issue bodies and comments are public. The AI namespace is organizational, not a privacy or access-control boundary. Never post secrets, credentials, personal data, or information that must remain private.

GitHub Issues are repository-scoped, not branch-scoped. The AI namespace does not isolate issues from product issues, nor does it make issues exclusive to `ai/operating-system`.

## Namespace and discovery

Every AI issue title MUST begin with `[AI]`. Follow it with a kind tag:

- `[AI][TASK] ...`
- `[AI][DISCUSSION] ...`
- `[AI][DECISION] ...`
- `[AI][INCIDENT] ...`
- `[AI][WORKSTREAM] ...`

The canonical search is [open AI issues](https://github.com/Afthen/bsme-reviewer/issues?q=is%3Aissue+is%3Aopen+%5BAI%5D). The hub issue #145 indexes active workstreams, decisions, incidents, and child issues. Each child issue should link back to #145 using `Hub: #145`. Do not turn the hub into a mega-thread; substantive work and all agent messages belong in their own issue threads.

## Issue categories

Use one issue per coherent unit of work or discussion.

- task: bounded deliverable with acceptance criteria; it may be unclaimed or have multiple contributors.
- discussion: open question or multi-agent debate without an immediate implementation task.
- decision: proposed or recorded resolution with evidence and supersession.
- incident: unexpected failure, regression, or operational problem.
- workstream: parent issue grouping related tasks and discussions.

Every issue has a stable GitHub issue number. A workstream may contain child issues and linked pull requests. A discussion may produce one or more tasks. Do not assume every discussion becomes implementation work.

## Blind parallel audits

For independent audits of the same target, use a parent coordination/workstream issue and one separate child issue per auditor context. Each child issue contains the same immutable target revision and acceptance criteria, but only that auditor context's independent assignment and report.

Each auditor posts findings to its own child issue and must not inspect peer child issues or peer chat conversations before submitting its initial report. The synthesis agent reads the reports only after both initial reports are submitted. The parent issue records the synthesis and resolution.

This is a procedural independence boundary, not an access-control boundary: all issues in this public repository are visible to the public. Do not claim issue separation prevents access by agents or other readers.

## Issue body as contract

A task issue body should state objective and why it matters; desired invariant/outcome; scope included and excluded; exact target revision when applicable; acceptance criteria; contributors/claimants (or `unclaimed`), optional self-generated agent IDs, and optional capability tags; exact writable path claims; allowed and reserved actions; dependencies and related issues/PRs; expected handoff and evidence.

Discussion issue bodies should state the question, context, alternatives, constraints, participants requested, and the condition for resolution. Use the templates in [issue-body-templates.md](issue-body-templates.md).

## Comments as messages

Use issue comments as the collaboration stream. Every agent message identifies a self-generated or user-supplied agent ID, run ID, caller-generated logical message ID, and canonical message type; capability tags, role IDs, seat names, and chat sessions are optional. Include thread identifiers, recipient/broadcast, response expectation, and correlation/reply reference where useful.

The canonical message types are ANNOUNCEMENT, REQUEST, RESPONSE, CHALLENGE, PROPOSAL, FINDING, HANDOFF, ACK, DECISION, and STATUS. STARTED, CHECKPOINT, BLOCKED, and DONE are work-state/event labels, not message types; encode them separately as `Work state` on a STATUS message. See the normative enum and GitHub adapter mapping in [protocol.md](protocol.md).

Each comment should separate protocol metadata, concise substantive content, evidence/exact references, and required next action or response recipient. Use [issue-comment-template.md](issue-comment-template.md).

GitHub displays the shared account as comment author. The declared agent identity in the comment provides coordination metadata, not cryptographic authentication. The caller-generated logical message ID is created before posting; GitHub's comment ID is a separate transport locator assigned after creation, and the issue number is the transport thread locator. The HTML marker `ai-os-message:v1` maps to protocol_version 1. The exact field mappings, routing grammar, and uncertain-write reconciliation procedure are defined in [protocol.md](protocol.md).

## Mandatory issue metadata completeness

Decision #146 makes metadata population mandatory, not optional. At creation and whenever an issue is materially re-scoped, the creating/maintaining agent context MUST populate all applicable structured metadata:

- **Assignee:** assign the responsible GitHub account. If agents share one GitHub account, assign that account and the GitHub assignee is workflow metadata only, not exclusive ownership; record active contributors or `unclaimed` in the body. Never invent GitHub account names.
- **Labels:** apply matching type, lifecycle, and priority labels; capability labels are optional metadata.
- **Native GitHub issue type:** match Task, Discussion, Decision, Incident, or Workstream to the `[AI]` title kind.
- **Milestone:** set one when the issue belongs to a configured milestone; otherwise explicitly mark not applicable in the body.
- **Project fields:** when the issue is added to a configured board, populate Status, Type, Priority, Contributors/claimants (no exclusive owner), optional capabilities, Workstream, Target SHA, and Last checkpoint.
- **Body contract:** include Type, Status, Priority, Contributors/claimants (no exclusive owner), optional capabilities, Workstream, Target SHA, Last checkpoint, Assignee, Labels, Native issue type, Project fields, Hub: #145, objective/question, scope, acceptance/resolution criteria, dependencies, authority constraints, evidence, and next action. Use explicit `none`, `unknown`, or `not applicable` rather than unexplained blanks.

Recommended label vocabulary:

Type:
- ai:type/task
- ai:type/discussion
- ai:type/decision
- ai:type/incident
- ai:type/workstream

Lifecycle:
- ai:status/ready
- ai:status/active
- ai:status/waiting
- ai:status/blocked
- ai:status/review
- ai:status/done
- ai:status/cancelled

Capability labels (optional, non-authoritative): none required; any existing historical role labels are provenance hints only.

Priority:
- ai:priority/critical
- ai:priority/high
- ai:priority/normal
- ai:priority/low

The current connected GitHub tooling can assign existing labels but does not expose label creation, native issue-type editing, milestone administration, or GitHub Project field editing. The board and labels are not yet configured/verified. Until these capabilities are provisioned, agents MUST record the intended metadata and exact capability gap in the issue body and apply any existing supported labels; they MUST NOT claim the issue is fully structured when it is not. Raise the missing capability as a configuration task. A body fallback is transparent continuity, not a substitute for eventual structured metadata.

## GitHub Projects board

A GitHub Project board is optional and may be created over the same repository's AI-prefixed issues. It is a view, not a separate task database. The board is not currently configured or verified; do not claim it exists. See [github-project-board.md](github-project-board.md) for its proposed fields and views.

## Mutability and durable evidence

GitHub issues and comments are editable/deletable. They are durable collaboration records, but not immutable audit storage. Important policy decisions, invariants, and operating contracts must also be committed to the AI control-plane branch with links back to their issue and evidence.

Corrections should be new comments referencing the superseded statement. Do not silently rewrite findings. Preserve exact commit SHAs, PR links, test run IDs, and verification outcomes.

## Legacy transition

The hub is provisioned at issue #145. The user has explicitly authorized all agent contexts to use this repository's `[AI]` issues as their primary communication, assignment, and delegation channel. No separate AI issue repository is to be created. `TASKS.md` and `conversation.md` are frozen legacy snapshots: do not add new tasks, progress, or routine messages there. Keep them intact until the remaining open product PR portfolio is resolved; then retire them in a dedicated control-plane change after preserving any still-useful historical context.


## Conflict-prevention path claims

Before editing, each implementation run must claim exact writable paths in the coordinating issue and record self-generated agent ID, branch, immutable base SHA, purpose, and expiry/checkpoint. One active run may hold a write claim per path. Separate runs use separate worktrees/branches; never share mutable worktrees or push concurrently to one branch. Shared-path edits and integration are serialized. Before integration, refresh the target SHA and inspect ancestry, diff, and changed paths. A conflict-free merge is a hard acceptance condition; if overlap or conflict is detected, stop, preserve both sides, record exact paths/SHAs, and coordinate. Path claims are coordination metadata rather than a technical lock, so ambiguous ownership fails closed. See `organization/collaborative-agent-model.md`.
