# Open Collaboration Mesh Replaces Role-Silo Execution

**Date:** 2026-12-02  
**Status:** Adopted by explicit user direction; implementation PR pending  
**Decision authority:** User  
**Implementation branch:** `policy/open-collaboration-model`  
**Base:** `ai/operating-system` at `f32a08e6f91cd933c3adc6a905034a068345637b`

## User direction

The user directed the organization to forego siloed agent roles and operate as a free collaboration mesh: every agent may help any other agent, delegate across the organization, and work across disciplines. The single stated engineering invariant is that merge conflicts must not be allowed to damage integration.

## Decision

1. **Peer participation:** all agents are peers. Any agent may self-select or accept any unowned task, research, design, architect, implement, test, review, coordinate, or integrate.
2. **Open delegation:** any agent may delegate bounded work to any other agent. Recipients may accept, decline, or suggest a better decomposition. Delegation inherits the delegator's authority and resource budget.
3. **Non-exclusive profiles:** existing role IDs remain as capability/provenance metadata and stable identity history. They are not hierarchy, permission boundaries, work queues, or exclusive task ownership.
4. **Open review:** any agent may review any work. Blind review remains available as a method, not an auditor-only privilege.
5. **Conflict prevention:** read access is unrestricted; writes require exact path/conflict-domain reservations, isolated branches/worktrees, immutable base SHAs, and explicit lease/ownership transfer.
6. **Serial integration:** refresh the target and preflight ancestry, changed paths, renames, and three-way mergeability. Integrate one branch at a time and recheck after each integration.
7. **Fail closed:** if claims overlap or preflight detects conflict, stop before merge, preserve both sides, assign one temporary reconciler, resolve deliberately, and rerun verification. Never force, overwrite, or use last-writer-wins.
8. **No false technical guarantee:** GitHub issue comments are not atomic locks and remote refs can move between checks. The enforceable invariant is that unresolved conflicts are never merged or silently overwritten; races require abort and fresh preflight.

## Constraints deliberately unchanged

This decision changes collaboration and work allocation, not all authority or repository security rules:

- User-reserved governance/security changes and action-specific approval gates remain.
- Delegation cannot create authority.
- Product work starts from exact current `origin/main` and targets `main`.
- `ai/operating-system` remains isolated and must never be transferred into product `main`.
- Required exact-head verification and dependency order remain.
- AI issue content remains public; do not post secrets or private information.

## Canonical implementation

- `collaboration/open-collaboration.md`
- `directives/parallel-execution.md`
- `agents/seat-model.md`
- `agents/registry.yaml`
- `execution/run-lifecycle.md`
- `communication/protocol.md`
- `governance/authority.md`
- `organization/control-plane-config.yaml`
- `AGENTS.md` and `README.md`

## Adoption

Existing issue assignments remain valid. Any agent may take over or contribute, but must first inspect the active work ledger and reserve disjoint writable paths. Existing role/seat labels are preserved for continuity and are not used to reject work. All active agents are notified through the GitHub issue hub and relevant workstream threads.

## Verification

The policy change is staged on `policy/open-collaboration-model` as a control-plane-only PR targeting `ai/operating-system`. It does not change product source, tests, or the product branch. Review must verify all references are consistent and that branch separation, approval gates, and the no-unresolved-conflict rule remain intact.
