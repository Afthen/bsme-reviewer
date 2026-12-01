# AI Issue Body Templates

These are source templates for [AI]-prefixed issues in the existing Afthen/bsme-reviewer repository. No separate repository is required. They are not active GitHub issue forms until copied into the repository default branch under .github/ISSUE_TEMPLATE/.

## Task

**Title prefix:** [AI][TASK]  
**Hub:** #145  
**Type:** task  
**Status:** ready  
**Owner seat:** [seat ID]  
**Role:** [role ID]  
**Workstream:** [workstream ID or none]  
**Priority:** [critical | high | normal | low]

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

[Required output, recipient seat/queue, and next state.]

---

## Discussion

**Title prefix:** [AI][DISCUSSION]  
**Hub:** #145  
**Type:** discussion  
**Initiator seat:** [seat ID]  
**Status:** open  
**Requested participants:** [seat IDs or roles]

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
**Decision owner:** [authorized seat or user]  
**Related workstream:** [ID]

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
**Severity:** [critical | high | normal | low]  
**Reporter seat:** [seat ID]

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
**Owner seat:** [seat ID]  
**Status:** proposed | active | waiting | blocked | done

### Outcome

[Longer-horizon objective.]

### Success measures

[Observable measures.]

### Child issues

[Linked tasks, discussions, decisions, and incidents.]

### Dependencies and risks

[External or cross-workstream constraints.]

### Review cadence

[When a human/orchestrator should inspect the workstream.]
