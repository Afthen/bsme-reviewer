# Agent Handoffs

Store durable handoffs for delegated or resumed work here when a GitHub issue, PR description, or task-specific artifact is insufficient on its own.

Every handoff must identify:

- objective and bounded scope;
- contributing agent IDs or `unclaimed`; optional capability/provenance tags may be included but are never required;
- source, base, and head revisions as applicable;
- changed files and durable output references;
- relevant decisions and dependencies;
- exact verification evidence and outcomes;
- unresolved risks, blockers, and required approvals;
- latest checkpoint and next concrete action.

The assigned `[AI]` GitHub issue remains authoritative for active task status, contributors/claimants, progress, and agent communication. No exclusive identity label owns a handoff. Link a handoff from that issue and keep the issue's latest checkpoint pointer current. Do not synchronize active state into `TASKS.md` or `conversation.md`; both are frozen legacy snapshots and must remain unchanged until the approved retirement conditions are met.
