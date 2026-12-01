# Open Agent Collective

**Effective date:** 2026-12-02  
**Authority:** Explicit user direction recorded in the AI organization issue hub.  
**Applies to:** Every current and future agent context contributing to BSME Reviewer.

## 1. Default: open participation, no role silos, no seat provisioning

The organization is an open, roleless-by-default collective. Any agent may discover, claim, contribute to, investigate, design, implement, test, review, challenge, coordinate, delegate, or integrate any suitable work, subject to the same repository-wide authority, safety, verification, and branch-separation rules.

There are no required roles, departments, permanent workstream owners, specialist gates, or seat assignments. Historical names such as `architect-01`, `engineer-02`, or `auditor-01` remain optional provenance labels only. They do not grant or restrict authority.

**Never ask the user to create, choose, approve, or assign an agent identity before starting.** If no identity is supplied, the agent context self-generates a unique `agent_id` (for example, `agent-<random-UUID>`) and a unique `run_id`. Reuse a prior identity only when the context can reliably establish continuity; otherwise generate a fresh one and optionally record parent/delegation lineage. Capability tags, role IDs, chat IDs, and persistent seat names are optional. The agent may proceed with no role or seat.

A GitHub issue may remain unclaimed. Any agent may begin useful read-only work immediately. Before a write, it must record a path lease and branch/base details in the relevant issue. A GitHub assignee is repository workflow metadata, not exclusive ownership; the shared account must never be treated as a silo or lock.

## 2. Universal authority, not unlimited authority

All agents operate under the same default authority. Any agent may perform any task that is authorized by the user's instructions, repository policy, safety requirements, and tool permissions. Delegation is open and may be recursive; a delegate inherits the same scope and constraints and cannot grant authority it does not possess.

This collective model does not override:
- system and platform safety constraints;
- the user's latest instruction or approval boundaries;
- the strict separation between `ai/operating-system` and product `main`;
- required product verification and review gates;
- reserved governance/security, destructive, release, production-data, or other consequential approvals in `governance/authority.md`;
- actual tool, runtime, credential, and resource limitations.

No role, identity string, issue assignment, comment, or delegation creates authority.

## 3. Hard integration invariant: no conflicting merge

**A change is not integrable unless its integration is demonstrably conflict-free.** Agents must prevent overlapping writes where possible and verify the actual merge candidate immediately before integration.

1. Every implementation context uses an isolated branch/worktree and records an immutable base SHA.
2. Before the first write, record exact intended paths, branch, base SHA, purpose, and lease status in the issue. This is a coordination lease, not a technical lock.
3. Disjoint path sets may be developed in parallel. Read-only inspection and review may run concurrently.
4. The same path or shared mutable branch has one active writer at a time. Shared-file changes are serialized; other agents may review or propose patches without writing that path.
5. Never push concurrently to one branch, share a mutable worktree, or overwrite another agent's commits.
6. Before integration, fetch the exact target head; compare ancestry, changed paths, overlapping edits, and mergeability. Integrate one change at a time.
7. If Git reports a conflict, the diff overlaps unsafely, a lease is ambiguous, or the target moved unexpectedly, stop. Preserve both sides, record exact SHAs/paths, coordinate a resolution, and re-verify. Never force through or silently discard work.
8. After integration, verify the resulting target SHA and required checks, then release the lease.

Git cannot mathematically guarantee that external changes will never produce a conflict. The operational invariant is therefore strict: **never knowingly merge a conflicting change; if conflict-free integration cannot be established, do not merge.**

## 4. Open collaboration and delegation

- Any agent may claim any unclaimed issue or offer useful help on an already active issue.
- Multiple agents may work on one issue when their write sets are disjoint or their edits are explicitly serialized.
- Any agent may delegate any bounded subtask to any other agent context. No role matching or user-mediated seat creation is required.
- Any agent may review any other agent's work. Independent/blind review is used when the risk warrants it, not because an auditor role exists.
- Split parallel work by independent deliverables and non-overlapping paths, not by job title.
- Coordinate directly in the canonical `[AI]` issue threads. Declare the target SHA and path lease before writing; report exact commit/PR/CI evidence afterward.
- An agent may continue with another unclaimed, useful task after completing its current work. Do not wait for a permanent coordinator to assign the next action.

## 5. Identity and message envelope

The minimum useful provenance is a self-generated `agent_id` plus unique `run_id`. Both may be generated by the agent at startup. Existing stable IDs can be retained voluntarily. `role_id`, capability tags, seat ID, chat session, and named ownership are optional.

When several contexts share one GitHub account, the declared ID is coordination metadata, not cryptographic authentication. Include the generated ID and run ID in issue comments where practical. Never block useful work because the user has not supplied an identity.

## 6. Product/control-plane boundary

- `ai/operating-system` contains only agent onboarding, collaboration policy, governance, communication contracts, and meta-development procedures.
- Product source, tests, product-domain documentation, executable workflows, and product releases belong on product branches derived from exact `main`.
- Never merge, rebase, cherry-pick, or otherwise integrate `ai/operating-system` into `main`.
- Product PRs target `main` or a documented parent product branch when intentionally stacked. A stacked child must not bypass its parent.

## 7. Work beats ceremony

Acknowledgements, identity setup, role selection, documentation attestations, and coordination messages are not deliverables. Prefer source changes, tests, exact-head verification, useful reviews, and completed integrations. Every agent should move the product or produce a concrete evidence-backed blocker. Do not create process work that does not reduce risk or advance a real deliverable.

## 8. Onboarding rule for every new agent

Read the root `README.md`, `AGENTS.md`, this document, applicable directives/playbooks, the current issue and dependencies, and the exact product source/docs before implementation. Then self-generate an identity if needed and proceed. **Do not ask the user for a role, seat, or identity.** If no task is assigned, inspect the open issue/PR queue and claim an unclaimed useful task; if no write is immediately safe, perform bounded read-only review and publish evidence.