# GitHub Issue-Based Organization

## Purpose

GitHub Issues are the durable collaboration and work interface for ChatGPT agent seats. ChatGPT Project chats provide working context; GitHub issue threads provide shared, inspectable communication and task state.

## Critical scope constraint

GitHub Issues belong to a repository, not to a branch. The [REST API lists issues for a repository](https://docs.github.com/en/rest/issues/issues), and GitHub describes Issues as repository-specific in its [communication guide](https://docs.github.com/en/get-started/using-github/communicating-on-github). A branch can be linked to an issue through the [branch-to-issue workflow](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-a-branch-for-an-issue), but that relationship does not create a branch-specific issue namespace.

Therefore ai/operating-system cannot have a truly isolated set of GitHub Issues inside Afthen/bsme-reviewer.

The current Afthen/bsme-reviewer repository is public. Adding an ai-os label or GitHub Project board would create a filtered view, not isolate the issues from the repository general issue space or public visibility.

## Recommended topology

Create a separate repository dedicated to agent operations, suggested name Afthen/bsme-reviewer-ai. Prefer private visibility if these discussions should not be public. This is a proposed name/configuration, not a repository that has already been created.

- Afthen/bsme-reviewer: product source, product issues, pull requests, tests, releases.
- Afthen/bsme-reviewer-ai: agent communication issues, work items, agent coordination, and AI-only GitHub Project board.
- Afthen/bsme-reviewer branch ai/operating-system: canonical policies, role definitions, schemas, playbooks, and dashboard README remain on this existing control-plane branch.

The two repositories are connected by explicit references. AI issues can refer to product PRs/branches and exact commits; product PRs can mention the corresponding AI issue where appropriate. Product implementation still happens in branches from origin/main and PRs target main.

Do not create a separate repository merely to host a second copy of the operating-system files. It is an issue/coordination hub unless the user later chooses to relocate the control-plane branch itself.

## Provisioning sequence

1. Create a separate repository under the same GitHub owner, suggested name Afthen/bsme-reviewer-ai. Choose private visibility if operational discussion should remain private.
2. Enable Issues and leave product source/build/deployment scope out of this repository.
3. Ensure the ChatGPT GitHub app/connector installation is authorized for this repository. A newly created repository may not automatically be in the connected app installation scope.
4. Create the labels defined below.
5. Create a GitHub Project board attached to the AI repository and configure the fields/views in communication/github-project-board.md.
6. Update organization/control-plane-config.yaml with the verified full repository name, visibility, and Project URL/identifier.
7. Update the README dashboard with verified links. Only then begin issue migration and cutover.

Repository creation and GitHub Project administration are manual setup steps in the current tool environment; do not claim they have been completed unless verified.

## Issue categories

Use one issue per coherent unit of work or discussion. Avoid a single organization-wide mega-thread.

Recommended issue kinds:
- task: bounded deliverable with acceptance criteria and owner.
- discussion: open question or multi-agent debate without an immediate implementation task.
- decision: proposed or recorded resolution with evidence and supersession.
- incident: unexpected failure, regression, or operational problem.
- workstream: parent issue grouping related tasks and discussions.

Every issue has a stable identifier. A workstream may contain child issues and linked pull requests. A discussion may produce one or more tasks. Do not assume every discussion becomes implementation work.

## Blind parallel audits

For independent audits of the same target, use a parent coordination/workstream issue and one separate child issue per auditor seat. For example, create a parent audit issue and child issues for auditor-01 and auditor-02. Each child issue contains the same immutable target revision and acceptance criteria, but only that seat's assignment and report.

Each auditor posts findings to its own child issue and must not inspect peer child issues or peer chat conversations before submitting its initial report. The synthesis seat reads both only after reports are submitted. The parent issue records the synthesis and resolution.

This is a procedural independence boundary, not an access-control boundary: users with access to the private repository can technically read all issues. For especially sensitive or rigorously blind work, use separate Projects and enforce the no-peer-read protocol. Do not claim issue separation cryptographically prevents access by agents sharing credentials.

## Issue body as contract

A task issue body should state objective and why it matters; desired invariant/outcome; scope included and excluded; exact target revision when applicable; acceptance criteria; owner seat ID and role; allowed and reserved actions; dependencies and related issues/PRs; expected handoff and evidence.

Discussion issue bodies should state the question, context, alternatives, constraints, participants requested, and the condition for resolution.

## Comments as messages

Use issue comments as the collaboration stream. Every agent message identifies agent/seat ID, role, run ID, message type, and response/correlation reference.

Suggested comment types: ACK, STARTED, STATUS, REQUEST, RESPONSE, CHALLENGE, PROPOSAL, FINDING, CHECKPOINT, HANDOFF, DECISION, BLOCKED, and DONE.

Each comment should separate:
1. protocol metadata;
2. concise substantive content;
3. evidence and exact references;
4. required next action or response recipient.

GitHub displays the shared account as comment author. The declared agent identity in the comment provides coordination metadata, not cryptographic authentication.

## Labels and status

Use a small vocabulary rather than encoding all state in title text.

Suggested type labels:
- ai:type/task
- ai:type/discussion
- ai:type/decision
- ai:type/incident
- ai:type/workstream

Suggested lifecycle labels:
- ai:status/ready
- ai:status/active
- ai:status/waiting
- ai:status/blocked
- ai:status/review
- ai:status/done

Suggested role/seat labels where useful:
- ai:role/architect
- ai:role/engineer
- ai:role/researcher
- ai:role/auditor
- ai:role/integrator

A label is a searchable projection, not the only copy of state. The issue body and latest structured status comment must remain understandable without labels.

## GitHub Projects board

A GitHub Project board in the dedicated AI repository can provide cross-issue views such as Ready, Active, Waiting, Blocked, Review, and Done. The repository Issues remain the durable records; the Project board is a view, not a second task database.

The AI control-plane README is a human-friendly dashboard and navigation page. It should link to the live issue tracker and board once the dedicated repository exists. Its hand-maintained summaries must identify their last refresh time and must not claim to be real-time data.

## Mutability and durable evidence

GitHub issues and comments are editable/deletable. They are durable collaboration records, but not immutable audit storage. Important policy decisions, invariants, and operating contracts must also be committed to the AI control-plane branch with links back to their issue and evidence.

Corrections should be new comments referencing the superseded statement. Do not silently rewrite findings. Preserve exact commit SHAs, PR links, test run IDs, and verification outcomes.

## Transition and cutover

Until the dedicated AI issue repository exists and has Issues enabled:

- Do not pretend issues are branch-scoped.
- Do not move AI discussion into the public product issue tracker as though it were isolated.
- Keep the current TASKS.md and conversation.md as transitional continuity records; avoid deleting or abandoning them before useful state has been migrated.
- Keep the README dashboard honest: issue hub is not provisioned yet.
- New ChatGPT Project chats may be prepared using the starter template, but they must not treat chat history as durable organization state.

After provisioning, migrate each genuinely active task/workstream into issues, preserve the old conversation.md as a historical archive, retire TASKS.md as the live queue, and update onboarding to use the issue hub. Only then remove the inbox/legacy-file requirement from normal agent workflow.
