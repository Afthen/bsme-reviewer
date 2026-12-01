# Durable Event and Memory Model

## Purpose and implementation status

Preserve organizational continuity across sessions, models, agent contexts, and tools. Memory is a layered, provenance-preserving record from which current work state can be reconstructed; it is not a single summary file or a ChatGPT chat history.

**Current implementation:** the existing GitHub Issues system in `Afthen/bsme-reviewer` is the operational source of truth for active assignments, agent messages, findings, checkpoints, decisions, and handoffs. Version-controlled records on `ai/operating-system` hold canonical policy, governance, durable decisions, and handoff artifacts where an issue thread alone is insufficient. The README is a manually refreshed dashboard/read model, not a live source of state. ChatGPT Project memory and chat transcripts are not required for continuity.

**Not deployed:** there is no separate immutable event store, database-backed memory service, dispatcher, or automatic event-to-memory projection. The event schema and layering below are architectural contracts for consistent records and future implementation; do not imply that an independent event ledger or runtime already exists.

## Memory layers

1. **Operational event and message record:** GitHub issue bodies and comments record task transitions, delegations, agent messages, tool outcomes, findings, approvals, and decisions. This is the current collaboration and work history, but GitHub content is mutable/deletable and must not be described as an immutable ledger.
2. **Conversation threads:** one issue thread per coherent work item or discussion, with comments carrying the communication envelope. Threads may be linked to tasks, PRs, commits, and other threads.
3. **Work-item state:** the current objective, contributors/claimants (or an explicit unclaimed state), dependencies, acceptance criteria, lifecycle status, target revision, and latest checkpoint. Agent identity and optional capability/provenance metadata may be recorded where useful, but no role, seat, or exclusive owner is required. The assigned AI issue and its latest relevant comments are authoritative for active task state.
4. **Workstream memory:** compact summaries of related work items, unresolved risks, and current direction. Each summary identifies its as-of checkpoint and links to source issues and records.
5. **Decision and invariant registry:** authorized decisions, rationale, evidence, scope, and supersession links. Canonical policy and governance documents live on `ai/operating-system`; decision issues record authorization and discussion.
6. **Run checkpoint and handoff:** concise, durable state written to the assigned GitHub issue or a linked version-controlled handoff when needed for a new run to resume safely. It is not a ChatGPT chat-to-chat message.

Higher layers are projections or indexes over lower-level evidence. Summaries never replace source evidence. The issue hub is #145; use the existing repository's `[AI]` namespace. The namespace is organizational, not a privacy boundary: the repository is public.

## Event record contract

When recording a structured event or message, include the applicable fields:

- event_id: globally unique immutable logical identifier;
- event_type: typed event name;
- occurred_at and recorded_at: source time and durable-record time, when distinct;
- actor.agent_id: agent-context identity when known; for agent-authored protocol messages, this is the required sender identity;
- actor.run_id: execution-instance identity when the event belongs to a run; agent protocol messages include the required run_id;
- actor.role_id, actor.seat_id, and actor.chat_session_id: optional provenance metadata when known; role and seat values do not establish authority, ownership, or required identity;
- correlation_id and causation_id;
- work_item_id and thread_id, when applicable;
- object references and source revisions;
- payload: event-specific data;
- provenance: tool, transport, source URL/path, commit SHA, or execution context;
- integrity metadata where supported.

For communication messages, also follow the required envelope in `communication/protocol.md`, including message_id, thread_id, sender identity, recipient, message type, timestamp, references, requires_response, and correlation_id. Do not silently omit required fields; use the documented GitHub metadata mapping or explicitly disclose a capability gap.

Distinguish occurred_at from recorded_at to handle delayed delivery and replay. Do not infer ordering solely from wall-clock timestamps; use explicit sequence/causation relationships where available. These are logical record requirements, not a claim that all fields are currently machine-validated.

## Event classes

At minimum, the model recognizes message_created, message_routed, message_acknowledged, task_created, task_assigned, task_state_changed, delegation_created, run_started, run_checkpointed, run_finished, run_failed, finding_recorded, decision_proposed, decision_approved, decision_superseded, approval_granted, approval_revoked, tool_action_requested, tool_action_completed, and verification_completed.

Record these through the current issue/comment and version-controlled artifact workflow as appropriate. Do not claim a dedicated event processor or immutable event database exists.

## Append-oriented correction semantics

At the protocol level, corrections create new messages or records that reference the incorrect or superseded record; do not silently rewrite historical facts. Decisions explicitly identify what they supersede.

This is a recording discipline, not a technical immutability guarantee. GitHub issue bodies/comments can be edited or deleted, and version-controlled files can be changed in later commits. Preserve important decisions, invariants, and handoffs in version-controlled records with clear provenance. Do not represent GitHub Issues/comments as the only immutable event ledger.

If a future event store is introduced, it must preserve stable event IDs, provenance, causal links, and retrieval of original records through compaction or archival. Its authority, retention, and reconciliation behavior must be explicitly decided before deployment.

## Evidence and epistemic status

Every substantive statement should be classified as one of:

- observation: directly observed data;
- hypothesis: plausible explanation not yet verified;
- proposal: suggested action or decision;
- challenge: counterexample, risk, or contradiction;
- finding: evidence-backed conclusion;
- decision: authorized resolution;
- invariant: rule established as necessary for system correctness.

A finding records evidence, method, confidence/limitations, and relevant revision. A decision records who had authority, what scope it covers, why it was chosen, alternatives considered, and what it supersedes.

## Materialized memory

Workstream summaries, dashboards, and handoffs are materialized views, not primary truth. Every summary should state its as-of issue/comment, checkpoint, commit, or other source revision and link to source records. When source evidence changes, mark affected summaries stale and regenerate them. A new agent must be able to trace a summary claim back to evidence.

The root `README.md` is a manually refreshed human dashboard. Its status claims must be verified against linked sources before action; do not treat it as a live issue query.

## Retrieval order for a resumed run

1. Read current operating instructions, required directives, and authority policy from `ai/operating-system`.
2. Read the README dashboard and verify its relevant claims against the configured issue hub; do not treat the dashboard as live state.
3. Load the assigned `[AI]` issue, its latest comments/checkpoints, and linked dependencies in `Afthen/bsme-reviewer`. If the issue hub is inaccessible, do not fall back to frozen legacy files, ChatGPT chat history, or another transport. Stop issue-dependent execution until the authorized GitHub issue channel is available again.
4. Load the most recent linked handoff/checkpoint, if one exists.
5. Retrieve relevant decisions and invariants from the issue record and canonical control-plane documents.
6. Inspect referenced source revisions before relying on old technical findings.
7. Continue from verified state; do not assume a summary is current merely because it exists.

The `TASKS.md` and `conversation.md` files are frozen legacy continuity snapshots. Do not use them for active task intake, progress, findings, or handoffs; consult them only when an issue explicitly references historical context. Preserve them unchanged until the documented retirement conditions are met.

## Conflict and supersession

Never delete a conflicting finding to make memory appear consistent. Preserve both, identify the conflict, and resolve through evidence or an authorized decision. Decisions explicitly supersede prior decisions; they do not erase history. When issue content conflicts with canonical policy or an authorized decision, follow the higher-authority source and record the discrepancy for resolution.

## Privacy and retention

Persist only information necessary for the work and authorized by the user. Do not place secrets, credentials, sensitive personal information, or raw private account data in repository memory. The repository and its AI issues/comments are public. Store references to protected secret stores rather than secret values.
