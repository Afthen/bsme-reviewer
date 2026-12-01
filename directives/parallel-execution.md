# Open Collaboration and Conflict-Free Parallel Execution

## Operating model: a free collaboration mesh

All agent seats are peers. There are no role-owned queues, exclusive disciplines, or role-based work permissions. Any agent may discover, claim, contribute to, delegate, review, or coordinate any task, regardless of its declared role/capability profile.

Role IDs remain optional capability and provenance metadata. They help describe experience and find useful collaborators; they do not define hierarchy, restrict task selection, grant authority, or create exclusive ownership. Existing named seats remain stable. New agents may use neutral `agent-NN` IDs.

The goal is broad collaboration with one hard engineering invariant: **never merge unresolved conflicting work or silently overwrite another agent's changes.** Prevent conflicts through isolated work and disjoint write sets; detect any unexpected overlap before integration.

## Self-selection and delegation

1. Any agent may inspect the shared [AI issue hub](https://github.com/Afthen/bsme-reviewer/issues/145), select an unowned task, or propose a new bounded task.
2. Before starting, inspect the task, linked PRs, current branch heads, and all active write reservations.
3. Record a start/reservation comment with the exact task, agent/run identity, base SHA, branch/worktree, writable paths, conflict domains, lease, and acceptance criteria.
4. Any agent may delegate to any other agent. Delegation must state objective, output, scope, allowed actions, constraints, acceptance criteria, source revision, budget/lease, and return destination.
5. Delegation is optional, not hierarchical. A recipient may accept, decline, or suggest a better decomposition. Delegation never increases the delegator's authority or resource budget.
6. Any agent may coordinate a task or integration temporarily. Coordination is a responsibility taken for that work item, not a permanent gatekeeper role.
7. Agents may collaborate on the same issue, including multiple reviewers and implementers, provided their writable paths do not overlap. Prefer independent read-only reviews when that yields stronger evidence.

## Write-set reservation protocol

GitHub Issues/comments are the shared ledger, not an atomic locking service. Reservations therefore require a check-before-claim discipline and fail-closed handling of races.

A write reservation must include:
- work item and agent ID / role metadata / run ID;
- exact immutable base SHA and target branch;
- isolated branch/worktree;
- exact writable file paths and broader conflict domains (manifests, generated outputs, directory/file changes, renames, lockfiles, shared configuration);
- lease expiry or release condition;
- acceptance criteria and expected handoff.

Rules:
- Read-only inspection is unrestricted.
- One active writer per path or conflict domain. A path may be reserved by only one run at a time.
- Disjoint write sets may proceed in parallel on separate branches/worktrees.
- Do not claim a path already reserved by another active run. Ask the current writer to expand the reservation or transfer ownership.
- Before each write, refresh the reservation and branch head. If another claim appeared or the lease is ambiguous, stop before mutating.
- A reservation is not a security boundary or atomic mutex. Simultaneous claims, stale leases, and connector races must be resolved explicitly before any write.
- Shared-file changes are serialized. The outgoing writer commits and hands over the exact resulting SHA; the next writer starts from that SHA.
- Never edit a collaborator's branch or force-push/rewrite their history without explicit coordination.

## Branch and integration protocol

- Each implementation run uses an isolated branch/worktree from the exact current target SHA. Product branches originate from current `origin/main` and target `main`; control-plane changes originate from `ai/operating-system` and target only that branch.
- Never transfer commits from `ai/operating-system` into product `main`.
- Independent branches may run concurrently only when their write sets and conflict domains are disjoint.
- Before integration, refresh the target head; inspect full ancestry, renames, additions/deletions, changed paths, and dependent PRs. Run an explicit merge-conflict preflight against the latest target.
- Integrate one branch at a time. After each integration, refresh the target and re-evaluate every queued branch before the next integration.
- If the preflight detects overlap or a merge conflict, do not merge. Preserve all work and assign one temporary reconciler after agreeing on the combined intended result. The reconciler must have explicit write ownership for the overlapping paths.
- No force merge, blind overwrite, last-writer-wins, or conflict-marker commit is permitted.
- A green CI run on a different SHA does not authorize integration. Required exact-head verification and approval gates still apply.

The process aims to make merge conflicts exceptional and detectable before merge. It cannot technically prevent an external actor from pushing an overlapping change or GitHub from changing a target between checks. When that race occurs, abort the integration attempt and repeat preflight; never merge an unresolved conflict.

## Blind review and open review

- Any agent may request independent review from any other agent.
- For blind review, reviewers work independently against the same immutable SHA and submit initial findings before reading peer reports.
- For collaborative review, agents may share findings and jointly test disagreements.
- Reviewers are not restricted to an auditor role; any agent can review. The label "auditor" describes a capability, not exclusive permission.

## Handoff

A handoff records:
- objective and acceptance criteria;
- agent ID, optional capability profile, chat session, run ID, and parent/delegator where relevant;
- base SHA and final head SHA;
- changed files and released/reserved paths;
- design decisions and remaining risks;
- exact tests/commands, CI run IDs, tested SHAs, and terminal results;
- next action and receiving agent/queue.

A handoff may transfer path ownership. Ownership transfers only when the outgoing writer has stopped editing and records the final commit SHA and released paths. A vague completion statement is not a handoff.
