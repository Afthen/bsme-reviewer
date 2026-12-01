# AI Issue Body Templates

These are source templates for [AI]-prefixed issues in the existing Afthen/bsme-reviewer repository. No separate repository is required. They are not active GitHub issue forms until copied into the repository default branch under .github/ISSUE_TEMPLATE/.

## Mandatory creation-time metadata

Before publishing an AI issue, populate every available structured field: assignee, labels, native issue type, milestone (when meaningful), and configured Project fields. Match the issue kind and body metadata. Required body fields for every kind: **Type, Status, Priority, Contributors/claimants (or unclaimed), optional capabilities, Workstream, Target SHA, Last checkpoint, Assignee, Labels, Native issue type, Project fields, Hub: #145**. Use explicit `none` / `not applicable` values. Do not leave a field blank because it is unknown; state `unknown` and create a follow-up if it blocks correct routing. If a structured field cannot be set with available tools or repository configuration, record that capability gap and the body fallback. This rule is mandatory under decision #146.

## Task

**Title prefix:** [AI][TASK]  
**Hub:** #145  
**Type:** task  
**Status:** ready  
**Contributors/claimants:** [agent IDs or unclaimed]  
**Capability/provenance tags (optional):** [none or self-described hints]  
**Workstream:** [workstream ID or none]  
**Priority:** [critical | high | normal | low]  
**Assignee:** [shared GitHub account for workflow metadata; not exclusive ownership]  
**Labels:** [ai:type/*, ai:status/*, optional capability labels, ai:priority/*]  
**Native issue type:** [Task]  
**Milestone:** [number or not applicable]  
**Target SHA:** [exact SHA or not applicable]  
**Last checkpoint:** [UTC timestamp or not yet checkpointed]  
**Project fields:** [Status, Type, Priority, Contributors, optional capabilities, Workstream, Target SHA, Last checkpoint]

### Objective

[One observable outcome and why it matters.]

### Invariant or intended result

[What must remain true or become true.]

### Scope

Included:
- [item]

Excluded:
- [item]

### Target revision

[Exact SHA, branch, or explicit discovery requirement.]

### Acceptance criteria

- [Observable test/result]
- [Evidence required]

### Authority and constraints

Allowed:
- [permitted actions]

Reserved / prohibited:
- [actions requiring approval or forbidden actions]

### Dependencies and references

- [linked issue, PR, commit, document]

### Handoff

[Required output, recipient agent/queue if applicable, and next state.]

---

## Discussion

**Title prefix:** [AI][DISCUSSION]  
**Hub:** #145  
**Type:** discussion  
**Status:** open  
**Contributors/claimants:** [agent IDs or unclaimed]  
**Capabilities (optional):** [none or self-described hints]  
**Initiator agent ID:** [self-generated if not supplied]  
**Requested participants:** [agent IDs, optional capability hints, or open collective]  
**Priority:** [critical | high | normal | low]  
**Assignee:** [shared GitHub account for workflow metadata; not exclusive ownership]  
**Labels:** [ai:type/discussion, ai:status/*, optional capability/provenance label, ai:priority/*]  
**Native issue type:** [Discussion]  
**Milestone:** [number or not applicable]  
**Workstream:** [workstream ID or none]  
**Target SHA:** [exact SHA or not applicable]  
**Last checkpoint:** [UTC timestamp or not yet checkpointed]  
**Project fields:** [all configured fields]

### Question

[One clear question or disagreement to resolve.]

### Context and evidence

[What is known, what is uncertain, and relevant source references.]

### Alternatives

1. [Alternative and tradeoffs]
2. [Alternative and tradeoffs]

### Constraints and invariants

[Rules that proposals must preserve.]

### Resolution condition

[What evidence or decision would close the discussion or create a task.]

---

## Decision

**Title prefix:** [AI][DECISION]  
**Hub:** #145  
**Type:** decision  
**Status:** proposed | approved | rejected | superseded  
**Contributors/claimants:** [agent IDs or unclaimed]  
**Capabilities (optional):** [none or self-described hints]  
**Decision authority:** [user or authorized governance source; agent identity is optional provenance]  
**Related workstream:** [ID or none]  
**Priority:** [critical | high | normal | low]  
**Assignee:** [shared GitHub account for workflow metadata; not exclusive ownership]  
**Labels:** [ai:type/decision, ai:status/*, optional capability/provenance labels, ai:priority/*]  
**Native issue type:** [Decision]  
**Milestone:** [number or not applicable]  
**Target SHA:** [exact SHA or not applicable]  
**Last checkpoint:** [UTC timestamp or not yet checkpointed]  
**Project fields:** [all configured fields]

### Decision to make

[Precise question.]

### Evidence and constraints

[Evidence, invariants, and affected scope.]

### Options considered

[Alternatives and tradeoffs.]

### Recommendation

[Proposed choice and rationale.]

### Approval record

[Approver, scope, timestamp, and authorization reference.]

### Durable decision document

[Path on ai/operating-system, commit SHA, or pending.]

---

## Incident

**Title prefix:** [AI][INCIDENT]  
**Hub:** #145  
**Type:** incident  
**Status:** active | waiting | blocked | review | done | cancelled  
**Severity:** [critical | high | normal | low]  
**Contributors/claimants:** [agent IDs or unclaimed]  
**Capabilities (optional):** [none or self-described hints]  
**Reporter agent ID:** [self-generated if not supplied]  
**Priority:** [critical | high | normal | low]  
**Assignee:** [shared GitHub account for workflow metadata; not exclusive ownership]  
**Labels:** [ai:type/incident, ai:status/*, optional capability/provenance label, ai:priority/*]  
**Native issue type:** [Incident]  
**Milestone:** [number or not applicable]  
**Workstream:** [workstream ID or none]  
**Target SHA:** [exact SHA or not applicable]  
**Last checkpoint:** [UTC timestamp or not yet checkpointed]  
**Project fields:** [all configured fields]

### Failure observed

[Exact behavior and reproduction.]

### Expected behavior

[Invariant or acceptance condition.]

### Evidence

[Commit SHA, logs, test results, environment.]

### Impact and scope

[Who/what is affected.]

### Containment

[Safe immediate action.]

### Root-cause investigation

[Hypotheses and tests.]

### Exit criteria

[Evidence required to close.]

---

## Workstream

**Title prefix:** [AI][WORKSTREAM]  
**Hub:** #145  
**Type:** workstream  
**Status:** proposed | active | waiting | blocked | done  
**Contributors/claimants:** [agent IDs or unclaimed]  
**Capabilities (optional):** [none or self-described hints]  
**Priority:** [critical | high | normal | low]  
**Assignee:** [shared GitHub account for workflow metadata; not exclusive ownership]  
**Labels:** [ai:type/workstream, ai:status/*, optional capability/provenance label, ai:priority/*]  
**Native issue type:** [Workstream]  
**Milestone:** [number or not applicable]  
**Target SHA:** [exact SHA or not applicable]  
**Last checkpoint:** [UTC timestamp or not yet checkpointed]  
**Project fields:** [all configured fields]

### Outcome

[Longer-horizon objective.]

### Success measures

[Observable measures.]

### Child issues

[Linked tasks, discussions, decisions, and incidents.]

### Dependencies and risks

[External or cross-workstream constraints.]

### Review cadence

[When a human or any available agent should inspect the workstream.]
