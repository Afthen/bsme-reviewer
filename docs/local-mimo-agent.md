# Standalone local MiMo developer agent

## Purpose and boundary

This document describes a companion **developer tool**, not a BSME Reviewer application feature. It runs on the owner's Windows machine, uses a local Ollama model for reasoning, and works against a fresh disposable checkout of this repository.

The BSME Reviewer learner application remains static/browser-based, deterministic, local-first, and free of AI/ML/LLM runtime dependencies. Do not import this companion agent into the application, its browser bundle, learner data path, or production deployment.

GitHub is the canonical source of truth for repository source, issues, pull requests, commits, checks, and deployment. Development is **local-first, GitHub-synchronized**: the agent owns and maintains its own managed repository clone, creates isolated task worktrees, edits and tests locally, and pushes meaningful checkpoints to short-lived remote feature branches. GitHub remains authoritative; the local clone is a cache and execution environment, never a competing source of truth. The companion agent is not a replacement for issue/PR governance, Level 0 GitHub-native execution, or Level 1 GitHub Actions. The repository is also the agent's **durable project memory**: canonical instructions, architecture, decisions, research, procedures, and verified findings live there. The local task journal preserves execution continuity, not project truth.

## Owner environment baseline

Verified on 2026-12-26:

| Component | Observed value |
|---|---|
| OS interaction | Windows PowerShell |
| CPU | AMD Ryzen 7 7735HS |
| GPU | Integrated AMD Radeon graphics |
| System memory | 16 GB |
| Ollama model | `mimo-v2.6:9b-q4_K_M` |
| Ollama API | `http://localhost:11434` responds |
| Node.js | `v22.23.5` |
| npm | `12.2.3` |
| GitHub CLI | `2.108.0` |
| Git | Installed and callable |
| GitHub CLI auth | `Afthen` authenticated; repository access verified |

Additional measured facts and limits:

- The model advertises a 262144-token context, but the initial controlled local tests used an 8192-token context. Do not equate advertised context with practical capacity on a 16 GB shared-memory machine.
- Ollama successfully offloaded the text model to the Vulkan GPU. The vision projector fell back to CPU after a shared-memory allocation failure. The initial developer agent is text-only and does not require vision.
- A controlled generation run with thinking disabled produced 75 tokens in 26.94 seconds (about 2.78 tokens/second). Treat this as a historical baseline, not a guaranteed throughput.
- A structured `/api/chat` test proved that MiMo can emit a correctly shaped function/tool call. It did **not** prove that a caller can execute the tool, return its result, or continue the model conversation. That multi-turn execution loop remains to be implemented and tested.
- The Ollama API returned the installed model from `/api/tags`. An empty `ollama ps` means no model was loaded at that instant; it does not mean the model is unavailable.
- The owner does not maintain a current local clone as part of the normal GitHub/ChatGPT workflow. The existing `$HOME\bsme-reviewer` folder was identified as an old checkout and must not be treated as current source.
- The separate `$HOME\bsme-local-agent` directory was created successfully by the owner on 2026-12-26; implementation files have not yet been created.

Do not record, print, prompt with, or commit authentication tokens. The local GitHub CLI uses the OS credential/keyring mechanism; only the CLI process should access that credential.

## Intended architecture

```text
Owner task
   |
   v
Local Node.js orchestrator
   |---- repository-backed context retrieval (canonical project memory)
   |---- durable task journal / checkpoints (execution continuity)
   |---- bounded tool registry and argument validation
   |---- managed Git clone + isolated task worktree manager
   |---- fixed command runner and output/time limits
   |---- GitHub CLI/API adapter (credentials stay outside model context)
   |
   +---- Ollama HTTP API ---- MiMo reasoning/tool-call generation
   |
   +---- GitHub fetch -> exact-SHA feature worktree -> local tests
   |
   +---- checkpoint commits -> feature-branch pushes -> PR / CI
   |
   +---- feature branch / PR -> GitHub CI and independent verification
```

The model proposes intent and structured tool calls. The orchestrator—not the model—owns execution, permissions, filesystem access, process lifecycle, retries, persistence, and verification.

### Multi-turn tool loop

1. Build a request from the task, relevant repository instructions, and retrieved source excerpts. Do not dump the entire repository into the prompt.
2. Call Ollama's chat endpoint with the registered tool schemas.
3. Validate every returned tool name and argument object against the local registry.
4. Execute the selected tool using its implementation and fixed executable/argument policy.
5. Append the tool result using the exact tool-call correlation ID required by the Ollama conversation format.
6. Call the model again with the updated conversation.
7. Repeat until the model returns a final response, the task reaches a bounded iteration/time/output limit, or a fatal condition occurs.
8. Persist the request, messages needed for recovery, tool-call IDs, tool results, task state, and checkpoint before/after consequential operations.

A generated tool call is only a proposal. It is not proof that the operation ran or succeeded.

### Initial tool surface

Start read-only. Add capabilities in small, testable groups.

| Tool group | Initial boundary |
|---|---|
| Repository identity | Read repository metadata and default branch |
| GitHub inspection | Read issues, PRs, commits, branches, workflow runs, checks, and changed files |
| Source retrieval | Read bounded files and directory listings from an exact ref |
| Workspace | Report active workspace, current SHA, changed paths, and task checkpoint |
| Diagnostics | Check Ollama reachability, model availability, and installed runtime versions |

After the read-only loop is verified, add bounded workspace edits, fixed repository test profiles, and agent-managed branch/commit/push/PR operations. Every mutation must require an explicit task write set and expected source/head SHA. The model may request an operation through a narrow schema; it never receives arbitrary `git`, `gh`, or shell execution.

### Execution and safety boundaries

- Never expose a generic PowerShell or shell tool to the model.
- Never interpolate model-supplied strings into a shell command. Use Node process APIs with a fixed executable and validated argument arrays.
- Reject unknown tool names, extra/unexpected fields, invalid types, oversized arguments/results, path traversal, symlinks, and paths outside the task workspace/write set.
- Bound model iterations, request size, response size, command time, process output, changed-file count, and total task duration. Support cancellation and child-process termination.
- Keep GitHub credentials in the OS credential store / GitHub CLI. Do not pass tokens, credential files, or the full parent process environment into model prompts, logs, or artifacts.
- The user's current GitHub CLI identity has broad repository permissions. The local orchestrator must expose only the specific branch-scoped operations needed for the task. The model must not receive direct access to `gh auth token`, arbitrary `gh api`, or arbitrary `git push`.
- General task execution must not mutate the default branch. Use a short-lived feature branch and normal PR path. Respect `CORE_RULES.md` I-10 for protected changes and approval-gated actions; autonomy does not mean bypassing repository security or verification.
- A local temporary checkout is not a hostile-code sandbox. Do not claim that a temp directory alone isolates untrusted code. Keep secrets out of child environments, use bounded fixed commands, and document the residual risk.
- Do not include learner records, imported question banks, browser profiles, or personal data in prompts, test artifacts, or logs.
- Do not create parallel reasoning agents. One reasoning agent owns the task; deterministic tools and independent tests may run concurrently.

## Local-first Git and workspace lifecycle

The agent owns all repository clones and workspaces under `$HOME\\bsme-local-agent`; the owner does not maintain or synchronize a BSME checkout. Use one managed, non-bare clone as the shared object store, for example `$HOME\\bsme-local-agent\\repos\\Afthen\\bsme-reviewer`, and create one Git worktree per task under `$HOME\\bsme-local-agent\\workspaces\\<task-id>`. This keeps the shared clone's working tree separate from task edits while allowing worktrees to share Git objects efficiently. Do not use or modify the stale `$HOME\\bsme-reviewer` checkout.

For each task:

1. Ensure the managed clone exists. If absent, clone `https://github.com/Afthen/bsme-reviewer.git` into the agent-owned repository directory. If present, validate its remote and repository identity before use.
2. Fetch/prune `origin` and resolve the selected base ref to an exact commit SHA. Never base work on a stale local branch or an unverified summary.
3. Reconcile the task against live issues, PRs, remote branch state, dependencies, and checks. If resuming, inspect the existing task worktree and remote branch before creating anything.
4. Create a unique short-lived feature branch from the exact SHA and add a task worktree at the corresponding workspace path. Record repository path, worktree path, branch, base SHA, and task ID in the journal.
5. Read `CORE_RULES.md`, `AGENTS.md`, `README.md`, and relevant subsystem contracts from that exact worktree/base SHA before editing.
6. Execute read-only inspection first. Bound all later writes by the issue/PR scope and declared path set.
7. Edit and run only registered verification commands locally. Use fixed executables and validated argument arrays; never expose arbitrary shell execution to MiMo.
8. Commit coherent, reviewable checkpoints locally. Push meaningful milestones to the task's remote feature branch—not every individual edit—using the expected remote head and safe fast-forward semantics. Never push directly to the default branch. Do not force-push; any exceptional recovery must be separately authorized and use an explicit expected-head lease.
9. On restart, fetch the remote branch and reconcile local HEAD, upstream HEAD, unpushed commits, dirty files, and journal state before retrying any operation. A successful push/commit must not be duplicated merely because its response was not journaled.
10. Inspect the complete diff, verify the final exact branch head, open/update the ordinary PR, and inspect exact-head CI plus required independent evidence.
11. After merge or explicit abandonment, preserve the journal and verification evidence. Remove a task worktree only when clean or when all uncommitted work is safely retained; keep the managed clone/cache. Never automatically discard uncommitted changes.

Git authentication must use a configured OS credential helper or Git Credential Manager / GitHub CLI integration. Detect and verify the available mechanism during setup; do not assume it exists. Never put tokens in remote URLs, command arguments, environment variables exposed to MiMo, prompts, logs, or artifacts. The orchestrator may invoke a fixed Git operation using the host credential helper, but the model cannot invoke arbitrary `git` or `gh` commands.

The workspace manager must not assume the old checkout is current or that the user will manually keep a clone synchronized. Local execution is not a hostile-code sandbox; retain the documented residual-risk controls.

## Durable state and resumption

Persist at least:

- task ID and owner request;
- repository identity, source SHA, branch, and PR number when present;
- model identifier and non-secret runtime settings;
- current lifecycle state and bounded iteration count;
- ordered model/tool-call correlation records;
- tool arguments after validation and redacted tool results;
- completed operations and mutation idempotency keys;
- current write set and changed-file inventory;
- command names, exit codes, bounded logs, and verification evidence;
- checkpoint parent/digest and next safe action;
- failures, diagnosis or explicit uncertainty, corrective action, and whether retry conditions changed.

A restart must load the last durable state and inspect GitHub/workspace reality before repeating a mutation. Never assume an operation failed merely because the process stopped before recording its response.

## Repository-backed durable context

The repository is the long-term memory for the project. A fresh session reconstructs its working context from authoritative project records instead of depending on a previous conversation.

Keep three kinds of context distinct:

1. **Canonical project memory (GitHub repository):** governing instructions, product invariants, architecture, subsystem contracts, accepted/rejected decisions, research records, validation procedures, and durable engineering findings. These are version-controlled, reviewable, attributable, and available to every future session.
2. **Live operational truth (GitHub state):** current source SHA, issues, PRs, reviews, commits, CI runs, and branch state. Always refresh this; never treat a written summary as proof of current status.
3. **Execution continuity (local task journal):** current task ID, user request, source SHA, retrieved context references, conversation/tool-call state, completed operations, uncommitted workspace changes, verification evidence, and next safe action. This is resumable process state, not canonical project memory.

### Session bootstrap and retrieval

At the start of every task or resumed session:

1. Resolve the repository and fetch its current default-branch SHA.
2. Read CORE_RULES.md, AGENTS.md, and README.md from that exact SHA.
3. Read the task's issue/PR and current branch/check state, if applicable.
4. Classify the task (product area, subsystem, risk, and expected write set).
5. Retrieve only the relevant canonical documentation, decision records, research, source files, and tests. Follow links/references in those records when needed.
6. Build a compact context manifest containing each source path, exact commit SHA, and relevant line/range or content digest. Include retrieved excerpts in the model context, not the entire repository.
7. If the task changes direction or reveals a dependency, retrieve additional context before acting.

The context engine should prefer, in order: explicit governing instructions; canonical subsystem/decision/research records; current source and tests; current issue/PR discussion; then task-local observations. A lower-authority source cannot silently override a higher-authority invariant.

### Knowledge write-back

At task completion or a meaningful milestone, classify discoveries:

- **Canonical and reusable:** update the existing authoritative document or decision record through the normal branch/PR workflow.
- **Task-specific status:** update the linked issue/PR and local task journal.
- **Transient reasoning:** do not write it to the repository.

Update an existing canonical record rather than creating duplicate summaries. When a decision changes, revise or supersede the old decision explicitly and preserve provenance. Do not let generated session summaries become a second policy source. Documentation changes are ordinary repository changes and receive normal review and verification.

### Retrieval implementation

Do not introduce a vector database, embeddings service, or separate knowledge-management product for the first implementation. Start with GitHub's repository tree, file/content APIs, code/issue search where available, Markdown links/headings, and exact-SHA local checkout search. Add a local lexical index only if measured retrieval latency or coverage justifies it; make it rebuildable from GitHub and disposable. Any future semantic index is a cache, never the source of truth.

The model should receive a bounded, task-specific context pack. Track token/character budgets, source provenance, freshness, and truncation. If an important governing or subsystem source cannot be retrieved, stop and report the missing evidence rather than inventing its contents.

## Relationship to existing BSME execution levels

- **Level 0** is the write-capable GitHub-native path described by root `AGENTS.md`; it can inspect and mutate ordinary authorized repository state through GitHub APIs, but it does not provide a local shell or execute project tests.
- **Level 1** is the disposable GitHub Actions workspace. It checks out exact SHAs, executes only registered bounded profiles, and returns artifacts/patches. It is not a persistent reasoning agent and has no repository write credential.
- **Local MiMo agent** supplies a persistent local reasoning/orchestration loop and a local execution environment. It must preserve the same issue/PR, exact-SHA, write-set, verification, privacy, and protected-change rules. It is not automatically equivalent to Level 1's isolation or evidence guarantees.

Use whichever execution path can safely perform the next operation. Do not claim that a GitHub API read executed a test, or that a successful model response proves a tool succeeded.

## Implementation sequence and current status

1. [x] Confirm Ollama model availability and local API reachability.
2. [x] Confirm GitHub CLI authentication and repository access.
3. [x] Confirm Node.js, npm, Git, and GitHub CLI versions.
4. [x] Confirm MiMo structured tool-call generation.
5. [x] Create the separate companion-agent directory (owner-confirmed PowerShell output, 2026-12-26).
6. [ ] Implement repository-backed session bootstrap and context retrieval alongside the Ollama client and multi-turn tool execution loop.
7. [ ] Add strict schemas, tool allowlisting, bounded outputs/timeouts, cancellation, and error handling.
8. [ ] Add safe read-only GitHub inspection tools.
9. [ ] Implement the agent-owned managed clone and exact-SHA per-task Git worktree lifecycle.
10. [ ] Add durable checkpoints and restart/resumption tests, including remote/local branch reconciliation.
11. [ ] Add bounded edits, fixed test profiles, local commits, safe feature-branch checkpoint pushes, and PR creation.
12. [ ] Verify a complete end-to-end task on a disposable feature branch with exact-head CI evidence.

The first implementation milestone is deliberately small: one read-only tool call, executed by the orchestrator, with its real result returned to MiMo in a second model turn. Then implement managed clone/worktree creation and recovery before enabling local writes. Do not add arbitrary shell execution or broad write tools.

## Session handoff

For a fresh session, start with issue [#895](https://github.com/Afthen/bsme-reviewer/issues/895) and this document. Re-check live GitHub state and the local machine; this document is a baseline, not proof that current processes, credentials, branches, or local files remain unchanged.

The owner has no maintained local BSME checkout in the normal workflow. Continue using the separate companion-agent directory. Ask for a local command only when a fact cannot be obtained from GitHub or an already verified tool result. Do not ask the owner to repeat the hardware, Ollama, or CLI checks already recorded here unless the environment has changed.
