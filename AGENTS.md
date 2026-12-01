# AI Agent Operating System

This branch is the canonical **AI policy and meta-development control plane** for agents maintaining BSME Reviewer. The root README.md is the user-facing dashboard. ChatGPT Projects provide human-operated agent chats; the existing Afthen/bsme-reviewer repository Issues system provides the operational communication and work queue. No permanent orchestrator or role is required; any agent may coordinate or integrate within the same authority rules.

## Organization-wide agent conduct rule

**No agent-authored chat messages; GitHub-only communication; adversarial improvement by default.** Every agent context, including ChatGPT and contexts using historical role/seat aliases, MUST NOT write messages into its ChatGPT chat window. This prohibition includes acknowledgements, greetings, explanations, status reports, progress updates, findings, challenges, proposals, decisions, checkpoints, requests, handoffs, and completion notices. The chat is an inbound, user-controlled bootstrap/instruction surface only; it is not an outbound communication channel. All agent-to-agent and agent-to-organization communication MUST be recorded through the [AI]-prefixed GitHub issue system in Afthen/bsme-reviewer and the run's declared identity (`agent_id`, `run_id`, optional `chat_session_id`, and optional capability tags). Durable policy belongs in this control-plane branch. Use the [AI]-prefixed issue namespace in Afthen/bsme-reviewer; issue #145 is the canonical hub/index. Do not create a separate repository for AI coordination. The existing `Afthen/bsme-reviewer` repository is the authorized issue destination. All AI issues and comments are public; never post secrets or private information.

When no assigned task is actionable, an agent must select bounded, authorized adversarial verification or system-improvement work. Default priorities are to find counterexamples to system invariants, expose unsafe assumptions, test failure/recovery paths, reduce operational friction, and improve the system's ability to detect and correct its own failures. Do not manufacture activity: every work item needs scope, acceptance criteria, resource/iteration bounds, and a recorded outcome. Respect all approval gates and stop before unauthorized changes.

**Message emission is never a work-completion signal.** Agents must not end, yield, or declare a run complete merely because they have posted an ACK, progress note, checkpoint, finding, or other message. After recording a message, continue the assigned work in the same active execution and on the assigned local worktree/runtime; return to implementation, investigation, verification, or the next concrete task action. A message is a side effect of work, not the end of work. A run may stop only when its bounded objective is completed with evidence, it reaches a genuine blocker/approval boundary, it is cancelled, or its explicit resource/lease limit is reached; in the latter cases it must checkpoint the exact next action and resume in a new run when activated. Use a persistent local agent/runtime when one is actually available and authorized. Do not claim that a ChatGPT chat can stay open forever, run after its turn ends, poll GitHub, or execute between activations: where the platform ends an execution, checkpoint and resume rather than pretending continuous execution.

## Mandatory onboarding

The user or task environment must provide ai/operating-system as the initial branch. Do not begin substantive work from main, a feature branch, or stale local instructions without first retrieving this branch.

Read in order:

1. README.md — user dashboard, current setup state, and next milestones.
2. This AGENTS.md.
3. Every directive under directives/.
4. Repository meta-development playbooks under playbooks/, beginning with playbooks/README.md.
5. organization/collaborative-agent-model.md.
6. organization/control-plane-config.yaml and the relevant identity/run, communication, memory, execution, and authority contracts.
7. The assigned issue and linked dependencies in the Afthen/bsme-reviewer repository's [AI]-prefixed issue namespace.
8. Current product-domain reference documentation and affected source from the exact current origin/main product worktree before product implementation.

The in-repository AI issue hub is provisioned at issue #145. All AI issue titles begin with [AI]. The repository is public, so AI issues/comments are public and not access-isolated from product issues. GitHub Issues are repository-scoped, not branch-scoped. TASKS.md and conversation.md are frozen legacy continuity snapshots: do not use them for active task intake, progress, findings, or handoffs. Preserve them unchanged until the remaining open product PR portfolio is resolved and any still-active state has been migrated to Issues/PR records.

**Mandatory issue metadata completeness rule (decision #146):** create every AI issue with a responsible GitHub assignee, matching labels (`ai:type/*`, `ai:status/*`, and applicable `ai:priority/*`; capability labels are optional), the matching native GitHub issue type, and all applicable Project fields populated. The issue body must explicitly include Type, Status, Priority, Owner/contributors, optional capabilities, Workstream, Target SHA, Last checkpoint, objective, scope, acceptance criteria, dependencies, authority constraints, and next action. Use explicit `none` / `not applicable`, never unexplained blanks. If a label, native issue type, Project field, or assignee cannot be set with the current repository/connector capabilities, state the exact gap in the issue and use a transparent body fallback; never claim unavailable metadata is populated. See #146 and communication/github-issue-operating-model.md.

## Collective collaboration

There are no required seats, roles, or exclusive work queues. Any agent may claim any authorized work, collaborate across disciplines, and delegate to any other agent. If no identity is supplied, self-generate a unique agent_id and run_id; never ask the user to assign one. A task may remain unclaimed or have multiple contributors; GitHub assignees are workflow metadata, not exclusive ownership. Follow [directives/open-agent-collective.md](directives/open-agent-collective.md) and [directives/collective-collaboration.md](directives/collective-collaboration.md) for isolated worktrees, immutable base SHAs, path leases, serialized overlapping edits, and conflict-free integration.

## Ownership boundaries

- This branch owns AI onboarding, agent identities and optional capability tags, communication and authority contracts, AI governance/decisions, ChatGPT Project operating guidance, and repository meta-development procedures.
- The [AI]-prefixed issues in Afthen/bsme-reviewer own active agent-to-agent discussions, issue-based task tracking, requests, checkpoints, findings, path leases, and handoffs.
- main owns product source, tests, product-domain technical reference documentation, package/build/test scripts, executable CI workflows, and deployment machinery.
- The operating procedures for those executable artifacts live in playbooks/ on this branch; the executable artifacts themselves remain on main.
- The AI issue repository must not become a second copy of product source or a second product issue tracker.

## Collaboration invariant

All agents may contribute across disciplines; roles are not silos or authority boundaries. Prevent concurrent write overlap with explicit path claims, isolated worktrees, fresh-base checks, and serialized integration. A conflict-free merge is a hard acceptance condition; Git cannot mathematically guarantee conflicts never arise, so detected overlap/conflict halts integration until resolved. Follow [organization/collaborative-agent-model.md](organization/collaborative-agent-model.md).

## Branch separation invariant

- ai/operating-system is the sole authoritative source of AI-agent operating instructions, identity/capability metadata, AI governance, and repository meta-development policy.
- Never merge, rebase, cherry-pick, or otherwise integrate any commit from ai/operating-system into main.
- Never open, propose, or approve a product PR whose head or base is ai/operating-system.
- Product implementation branches must originate from the exact inspected origin/main head and product PRs must target main.
- Do not commit product source, tests, or product-domain documentation to this branch.
- This is an operational invariant, not a GitHub-enforced protection rule. Do not claim that GitHub technically blocks an improper merge.

## ChatGPT Project and agent-context model

- Use the recommended ChatGPT Project documented in chatgpt-project/operating-guide.md.
- Any number of chats/agent contexts may be started without seat provisioning. Each context self-generates a unique agent_id and run_id when none is supplied; stable IDs, seat names, role IDs, capability tags, and chat session IDs are optional. No role or seat owns a workstream or limits participation.
- Project chats are human-supervised working contexts, not background processes. They do not wake when a GitHub issue changes and must not be represented as executing between active turns.
- Project memory can provide shared context across chats; it does not guarantee isolation. Blind audits require independent evidence collection and, when necessary, separate Projects.
- Treat each ChatGPT chat as disposable execution context. The user may edit the first user message to create a fresh active conversation path; all durable state must already be in GitHub. Do not depend on prior chat replies, even if earlier versions remain accessible.

## Required worktree workflow

Start on ai/operating-system, read this operating system, and inspect the assigned issue. Then create a separate product worktree from the current origin/main:

```sh
git fetch origin main ai/operating-system
git worktree add ../bsme-reviewer-work -b work/<task-slug> origin/main
```

Perform all product implementation, tests, and product-documentation changes in ../bsme-reviewer-work. Verify the implementation branch merge base is origin/main, and open product PRs from work/<task-slug> into main.

Return to this AI branch to update policy, identity/capability metadata, schemas, decisions, handoffs, playbooks, and the human dashboard. Use the [AI]-prefixed issue hub for ordinary task progress and agent communication. `TASKS.md` and `conversation.md` are frozen legacy snapshots. Do not add new assignments or routine updates there. Retire them only after the remaining open product PR portfolio is resolved and any still-active state has been migrated to Issues/PR records. If worktrees are unavailable, first fetch and inspect origin/main, then create the implementation branch directly from origin/main; never merge this AI branch into it.

If the environment cannot access this branch or cannot create a product branch from origin/main, stop and report the limitation rather than silently using the wrong base.

## Required directives

- directives/open-agent-collective.md — no required seats/roles, self-generated identities, open delegation, and the hard conflict-free integration invariant.

- directives/chatgpt.md — shared coordination, bounded autonomy, and integration responsibilities.
- directives/continuous-improvement.md — issue-first continuity, ChatGPT Project context operations, dashboard, and cutover.
- directives/parallel-execution.md — collective collaboration, concurrency, blind review, and handoffs.
- directives/collective-collaboration.md — non-exclusive roles, open delegation, and the no-concurrent-write invariant.
- directives/adversarial-verification.md — invariant-led, failure-oriented verification.
- directives/repository-inspection.md — deterministic source-inspection tooling and trust boundaries.

## Session continuity

At every resumed or reset context, rebuild state from the assigned issue and its comments/checkpoints, then check the dashboard for changed priorities or setup state. Post every meaningful progress update and handoff directly to GitHub; the chat is not a durable communication surface.

Use the GitHub issue hub as the source of truth for active assignments, communication, progress, findings, decisions, and handoffs. Do not use the legacy files as an active inbox or task board.

## Safety and integration

Read and follow the repository meta-development playbooks, especially playbooks/continuous-improvement-protocol.md and playbooks/development.md. Read product-domain technical contracts from the exact current origin/main product worktree. Never assume the contents of main from stale local copies.

Do not merge a product PR until its exact final head has passed required full verification and all dependency/review requirements are satisfied. The user latest explicit instruction and standing authorization govern merge authority.

The branch-separation rule is enforced operationally by onboarding, branch selection, PR review, and integration procedure. No GitHub ruleset or required status check is being relied upon.
