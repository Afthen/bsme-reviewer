# Parallel Execution and Agent Collaboration

## Invariant: parallelism must not create shared mutable ambiguity

Parallelize independent work, not merely separate-looking tasks. Every concurrent workstream must have an explicit owner, immutable base SHA, exclusive writable file set, dependency contract, acceptance criteria, and handoff destination.

## Before delegation

1. Define the shared interface or data contract first.
2. Inspect current branches and PRs for overlap, ancestry, and existing ownership.
3. Assign each agent a dedicated branch from an explicitly recorded base SHA.
4. Give each agent only the files and outcomes it owns.
5. Identify integration dependencies and the order in which results can be combined.
6. Require the agent to report exact changed files, commits, tests, CI runs, risks, and remaining work.

## During execution

- Run independent branches concurrently when their contracts and file ownership do not overlap.
- Do not let multiple agents edit the same file concurrently. If unavoidable, serialize edits or establish a single integration owner.
- Keep shared contract changes isolated and land them before dependent implementation.
- Continue independent branches while CI runs; do not wait idly on one slow check.
- A task being split across agents does not split architectural accountability: ChatGPT remains responsible for coherence unless the user changes that assignment.

## Handoff contract

A completed handoff must include:
- Objective and acceptance criteria.
- Base SHA and final head SHA.
- Changed files and important design decisions.
- Exact targeted/full/browser/visual test commands and observed results.
- CI run IDs, exact tested SHA, and terminal statuses.
- Known limitations, unresolved risks, and follow-up tasks.

A vague completion statement is not a handoff. Never infer success from a green run on a different SHA.
