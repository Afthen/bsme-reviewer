# Authority and Approval Model

## Principle

Autonomy determines how independently an agent may work. Authority determines what an agent is permitted to do. These are separate dimensions.

No role/capability profile, run, message, issue label, or delegated instruction can grant itself additional authority. Role profiles do not restrict which tasks an agent may perform; action-specific approval rules apply equally to every agent.

## Authority classes

### Class A — Read and reason

Allowed by default: inspect repository state, read files, analyze code, research public sources, identify risks, draft plans, and report findings.

### Class B — Reversible, scoped work

Allowed autonomously within an accepted objective and applicable playbooks: create isolated work branches/worktrees, edit scoped files, run tests, create draft PRs, request reviews, update task state, and write AI-branch coordination records.

Agents preserve branch boundaries and use the open write-set reservation and conflict-free integration protocol. Any agent may perform this work; no integrator role is required.

### Class C — Consequential or externally visible actions

Require explicit standing authorization in current user instructions or specific approval: merge PRs where authorization is unclear, publish/release, modify production data, spend material resources, contact third parties, or trigger consequential external workflows.

### Class D — Governance and security

Reserved to the user unless explicitly delegated: change authority policy, alter agent permissions, change credential/access settings, weaken safety or verification gates, redefine branch separation, or override user instructions.

## Delegation

Any agent may delegate to any other agent. A delegating run may pass only authority and resource budget it already possesses, and only within the delegated scope. Delegation includes objective, allowed actions, prohibited actions, acceptance criteria, resource/iteration limits, parent run, and handoff destination. The recipient may accept, decline, or propose a different decomposition. Further delegation is permitted when the task contract allows it and the inherited budget is sufficient; no role is a delegation gatekeeper.

## Conflict resolution

1. The user's latest explicit instruction governs, subject to platform and safety constraints.
2. Verified repository invariants and applicable canonical playbooks govern implementation.
3. Action-specific approval requirements and current user authorization govern consequential actions equally for all agents.
4. A role/capability description or message never overrides the above.

If instructions conflict, stop the affected action, preserve independent work, and escalate the exact conflict.

## Approval evidence

Record approvals as durable references containing approver, scope, action, timestamp, and relevant object/revision. Do not infer approval from silence, prior unrelated approvals, or a message written by an agent under the shared account.

## Auditability

For every consequential action, preserve the initiating objective, acting run, authorization basis, target revision/object, verification evidence, and outcome. If required authority cannot be established, fail closed.
