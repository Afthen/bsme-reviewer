# Parallel Execution and Agent Collaboration

## Invariant: parallelism must not create shared mutable ambiguity

Parallelize independent work, not merely separate-looking tasks. Every concurrent agent seat must have a distinct seat ID, run ID, issue assignment, immutable base SHA, exclusive writable file set, dependency contract, acceptance criteria, and handoff destination.

## Seat identity

- Role IDs describe capability classes; seat IDs identify named instances such as auditor-01 and auditor-02.
- A seat may reuse a ChatGPT chat by editing its first user message to create a fresh active conversation path, or start a replacement chat. The user assigns a new run ID; the stable seat ID remains. All continuity is already on GitHub, so no chat-to-chat handoff is needed.
- A ChatGPT chat is disposable execution context, not memory, communication transport, or proof of GitHub authorship. Agents do not need to send progress, checkpoints, or final reports to the chat.
- GitHub @mentions cannot route reliably among logical agents sharing one account. Use explicit seat IDs in issue comments and handoffs.

## Before delegation

1. Define the shared interface or data contract first.
2. Create or inspect the canonical GitHub issue with objective, scope, exclusions, base revision, authority, acceptance criteria, and handoff destination.
3. Inspect current branches and PRs for overlap, ancestry, and existing ownership.
4. Assign each implementation seat a dedicated branch from an explicitly recorded base SHA.
5. Give each seat only the files and outcomes it owns.
6. Identify integration dependencies and the order in which results can be combined.
7. Require an issue ACK/STARTED comment and a complete final handoff.

## Blind parallel review

- Assign auditors different seat IDs and run IDs against the same immutable target revision.
- Each auditor gathers evidence independently and submits its initial report before reading peer reports.
- Keep reports separate until initial reviews are submitted.
- Use separate ChatGPT Projects when strict blind separation is required; chats in one Project may use other chats as context.
- After initial reports are submitted, a designated synthesis seat compares findings and tests disagreements.

## During execution

- Run independent branches concurrently when their contracts and file ownership do not overlap.
- Do not let multiple seats edit the same file concurrently. If unavoidable, serialize edits or establish a single integration owner.
- Keep shared contract changes isolated and land them before dependent implementation.
- Continue independent branches while CI runs; do not wait idly on one slow check.
- A task being split across agents does not split architectural accountability: the orchestrator remains responsible for coherence unless the user changes that assignment.

## Handoff contract

A completed handoff must include:
- Objective and acceptance criteria.
- Seat ID, role ID, chat session, run ID, and parent/delegator where relevant.
- Base SHA and final head SHA.
- Changed files and important design decisions.
- Exact targeted/full/browser/visual test commands and observed results.
- CI run IDs, exact tested SHA, and terminal statuses.
- Known limitations, unresolved risks, and next action/recipient.

A vague completion statement is not a handoff. Never infer success from a green run on a different SHA.
