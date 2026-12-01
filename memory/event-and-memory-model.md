# Durable Event and Memory Model

## Purpose

Preserve organizational continuity across sessions, models, agents, and tools. Memory is not a single summary file: it is a layered, provenance-preserving record from which current state can be reconstructed.

## Memory layers

1. **Raw event history:** append-oriented records of messages, task transitions, delegations, tool outcomes, approvals, failures, and decisions.
2. **Conversation threads:** human-readable discussions linked to raw event IDs.
3. **Work-item state:** current objective, owner, dependencies, acceptance criteria, status, and latest checkpoint.
4. **Workstream memory:** compact summaries of related work items, unresolved risks, and current direction.
5. **Decision and invariant registry:** authorized decisions, rationale, evidence, scope, and supersession links.
6. **Run checkpoint/handoff:** concise state written to GitHub and needed by a new run to resume safely; it is not a ChatGPT chat-to-chat message.

Each higher layer is a projection or index over lower-level evidence. Summaries never replace the underlying evidence.

## Event record

Every durable event should include:

- event_id: globally unique immutable identifier;
- event_type: typed event name;
- occurred_at and recorded_at: source time and durable-record time;
- actor.agent_id (seat), actor.role_id, actor.chat_session_id, and actor.run_id, when known;
- correlation_id and causation_id;
- work_item_id and thread_id, when applicable;
- object references and source revisions;
- payload: event-specific data;
- provenance: tool, transport, source URL/path, commit SHA, or execution context;
- integrity metadata where supported.

Distinguish occurred_at from recorded_at to handle delayed delivery and replay. Do not infer ordering solely from wall-clock timestamps; use explicit sequence/causation relationships where needed.

## Event classes

At minimum, record message_created, message_routed, message_acknowledged, task_created, task_assigned, task_state_changed, delegation_created, run_started, run_checkpointed, run_finished, run_failed, finding_recorded, decision_proposed, decision_approved, decision_superseded, approval_granted, approval_revoked, tool_action_requested, tool_action_completed, and verification_completed.

## Append-only semantics

Corrections create new events that reference the incorrect or superseded event. Never silently rewrite historical facts. Storage may support compaction or archival, but compaction must preserve stable event IDs, provenance, causal links, and a way to retrieve the original record.

GitHub Issues/comments are useful collaboration surfaces but are mutable and deletable. They are not sufficient as the only event ledger. The AI branch's version-controlled records provide a durable human-auditable layer; a future database/event store may supplement them without replacing canonical decisions and handoffs.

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

Workstream summaries and handoffs are materialized views, not primary truth. Every summary should state its as-of event/checkpoint and link to source records. When source evidence changes, mark affected summaries stale and regenerate them. A new agent must be able to trace a summary claim back to evidence.

## Retrieval order for a resumed run

1. Read current operating instructions and authority policy.
2. Read the human dashboard and configured issue hub. Treat the current chat and Project chat history as disposable context, not memory. The legacy TASKS.md and conversation.md files are frozen historical snapshots, not active recovery sources; consult them only when an issue explicitly references historical context.
3. Load the assigned work item's latest state and dependencies.
4. Load the most recent handoff/checkpoint.
5. Retrieve relevant decisions and invariants.
6. Inspect referenced source revisions before relying on old technical findings.
7. Continue from verified state; do not assume a summary is current merely because it exists.

## Conflict and supersession

Never delete a conflicting finding to make memory appear consistent. Preserve both, identify the conflict, and resolve through evidence or authorized decision. Decisions must explicitly supersede prior decisions; they do not erase history.

## Privacy and retention

Persist only information necessary for the work and authorized by the user. Do not place secrets, credentials, sensitive personal information, or raw private account data in repository memory. Store references to protected secret stores rather than secret values.
