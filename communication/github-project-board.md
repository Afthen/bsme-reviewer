# AI Issue Hub — GitHub Project Board

## Purpose

The GitHub Project board is the user-facing portfolio view over issues in the dedicated AI issue repository. It is a projection, not a separate source of truth. Issue bodies and comments own task contracts and durable communication.

## Required fields

| Field | Type | Purpose |
|---|---|---|
| Status | Single select | Ready, Active, Waiting, Blocked, Review, Done, Cancelled |
| Type | Single select | Task, Discussion, Decision, Incident, Workstream |
| Priority | Single select | Critical, High, Normal, Low |
| Owner seat | Text or single select | Stable seat ID, e.g. auditor-01 |
| Role | Single select | Architect, Engineer, Researcher, Auditor, Integrator, Specialist |
| Workstream | Text or relation | Parent workstream issue |
| Target SHA | Text | Exact product revision under review |
| Last checkpoint | Date | Last verified durable update |

Do not duplicate full descriptions, evidence, or decision rationale into Project fields. Keep fields small and searchable.

## Recommended views

1. **Portfolio:** all open work, grouped by Status.
2. **Agent seats:** active work grouped by Owner seat.
3. **Ready queue:** Status = Ready, sorted by Priority.
4. **Waiting / blocked:** Status = Waiting or Blocked, with blocker visible.
5. **Review gate:** Status = Review, showing target SHA and evidence.
6. **Workstreams:** grouped by Workstream.
7. **Recent completions:** Status = Done, sorted by last checkpoint.

## Lifecycle semantics

- Ready: objective and acceptance criteria are complete; safe to start.
- Active: a named seat has acknowledged ownership.
- Waiting: progress depends on CI, review, another task, or external event.
- Blocked: no safe progress is possible without a user or governance decision.
- Review: implementation/report is complete and awaits independent verification or acceptance.
- Done: acceptance conditions and evidence are recorded.
- Cancelled: work was explicitly stopped with a reason.

A status change is reflected in the issue itself and the Project view. Do not leave a stale Active item merely because its ChatGPT chat still exists.

## Human dashboard relationship

The README on ai/operating-system is the stable entry point and architectural map. The GitHub Project board is the live operational view after it is provisioned. The README should link to the board, not mirror every issue or claim live status.
