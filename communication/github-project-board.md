# AI Issue Hub — GitHub Project Board

## Purpose

The optional GitHub Project board is a user-facing portfolio view over [AI]-prefixed issues in the existing Afthen/bsme-reviewer repository. It is a projection, not a separate source of truth. Issue bodies and comments own task contracts and durable communication. No board is currently configured or verified.

## Required fields

| Field | Type | Purpose |
|---|---|---|
| Status | Single select | Ready, Active, Waiting, Blocked, Review, Done, Cancelled |
| Type | Single select | Task, Discussion, Decision, Incident, Workstream |
| Priority | Single select | Critical, High, Normal, Low |
| Contributors/claimants | Text or people | Current contributing agent IDs or `unclaimed`; not an exclusive owner lock |
| Capabilities (optional) | Labels or text | Self-described expertise hints only; never permissions or eligibility boundaries |
| Workstream | Text or relation | Parent workstream issue |
| Target SHA | Text | Exact product revision under review |
| Last checkpoint | Date | Last verified durable update |

Do not duplicate full descriptions, evidence, or decision rationale into Project fields. Keep fields small and searchable.

## Recommended views

1. **Portfolio:** all open work, grouped by Status.
2. **Contributors:** active work grouped by current contributors/claimants; unclaimed work remains visible.
3. **Ready queue:** Status = Ready, sorted by Priority.
4. **Waiting / blocked:** Status = Waiting or Blocked, with blocker visible.
5. **Review gate:** Status = Review, showing target SHA and evidence.
6. **Workstreams:** grouped by Workstream.
7. **Recent completions:** Status = Done, sorted by last checkpoint.

## Lifecycle semantics

- Ready: objective and acceptance criteria are complete; safe for any suitable authorized agent to claim.
- Active: one or more contributors are advancing the work; no exclusive seat or role owns it.
- Waiting: progress depends on CI, review, another task, or external event.
- Blocked: no safe progress is possible without a user or governance decision.
- Review: implementation/report is complete and awaits independent verification or acceptance.
- Done: acceptance conditions and evidence are recorded.
- Cancelled: work was explicitly stopped with a reason.

A status change is reflected in the issue itself and the Project view. Assignees are GitHub workflow metadata only; they do not establish exclusive logical ownership or authority. Do not leave a stale Active item merely because its ChatGPT chat still exists.

## Human dashboard relationship

The README on ai/operating-system is the stable entry point and architectural map. If a GitHub Project board is later configured, it will be a view over [AI]-prefixed issues in this same repository. Until then, use the [AI issue search](https://github.com/Afthen/bsme-reviewer/issues?q=is%3Aissue+is%3Aopen+%5BAI%5D) and hub issue #145. Do not claim a board is live.
