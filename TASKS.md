> **TRANSITIONAL RECORD — NOT THE TARGET TASK SYSTEM.** This legacy board is preserved during migration to the dedicated AI issue repository. Do not delete or abandon active information until the cutover checklist in README.md is complete. After cutover, GitHub issues become the canonical task/workstream records and this file is retired as a live board.

# BSME Reviewer — Task Board

This is a transitional task-board snapshot only. Until the dedicated AI issue repository is provisioned and cutover is complete, use it as a fallback queue and use conversation.md only for continuity/history. After cutover, issues become the canonical task and discussion records.

## AI Operating System transition

- **ChatGPT Project agent seats** — PREPARED · Chats are disposable execution contexts, not memory or communication channels. All operational messages, checkpoints, findings, and handoffs go directly to GitHub. The user can edit the first message to reset the active conversation path or open a fresh chat for the same seat; each reset receives a new run ID. User must create the Project and configure the GitHub connector.
- **Dedicated AI issue hub** — WAITING USER · GitHub Issues are repository-scoped, not branch-scoped. Create a separate repository, suggested name Afthen/bsme-reviewer-ai; private visibility is recommended but remains the user's choice. Enable Issues. The repository does not currently exist in the connected account listing.
- **Issue-based cutover** — WAITING · After the dedicated repository is provisioned, configure labels/board, migrate genuinely active tasks, then retire TASKS.md as the live queue and preserve conversation.md as historical archive.
- **Autonomous runtime** — NOT DEPLOYED · This design uses manually activated/supervised Project chats. GitHub issue comments do not wake chats automatically.

## Current focus

- **Meta-development ownership migration** — COMPLETE · [PR #143](https://github.com/Afthen/bsme-reviewer/pull/143) merged as `00951ec1`. Six repository-building guides now live under `ai/operating-system/playbooks/`; their former product-branch copies and README developer-workflow links are removed. Exact-head full CI run #46654010812 passed (16/16 shards + remaining audit).
- **Repository structure cleanup** — WAITING · Audit of `main` at `00951ec1` is complete. The top-level product layout is already coherent; keep `app.js` beside `index.html` as the static-site entry pair. Defer grouping `scripts/` and `test/` by responsibility until the overlapping tooling/test PRs (#127, #137, #138, #140) are integrated. No product files were changed during this audit.
- **CI-037 — Unified Study activity selector** — WAITING · [PR #137](https://github.com/Afthen/bsme-reviewer/pull/137). Exact-head full audit passed, but rendered app/persistence acceptance is blocked by the composite equation-path browser failure seen on main. Do not merge until the root cause is fixed and real-browser verification is green.
- **CI-038 — Powerplant Design diagrams** — WAITING · [PR #138](https://github.com/Afthen/bsme-reviewer/pull/138). Exact-head full audit passed, but rendered-visual verification times out and browser persistence hits the same composite equation-path failure.
- **Powerplant Design curriculum** — IN PROGRESS · prioritize Powerplant Design topics, process diagrams, and adversarial end-to-end study workflows. Machine Design work remains preserved, not active focus.

## Maintained workstreams

- **CI-033 — Engineering unit catalog** — WAITING · PRs #127 and #132–#136. Recent exact-head full runs for #127, #132, #134, #135, and #136 failed derivation-matrix shards; #133 has targeted-only success. Preserve stack order and fix the shared derivation mismatches before merging.
- **CI-035 — Equation identification** — WAITING · PRs #128/#131 remain stacked; #137 carries the all-valid-path/frontier correction. Verify #137 in the real app before closing or deleting the old stack.
- **CI-036 — Shaft application reference** — WAITING · [PR #129](https://github.com/Afthen/bsme-reviewer/pull/129) full audit and spatial visuals passed, but browser persistence failed at the composite equation path. [PR #140](https://github.com/Afthen/bsme-reviewer/pull/140) remains a draft stacked on #129.
- **CI-005 — Quiz-bee source extraction** — DEFERRED · source PDFs remain inaccessible through the current connector/runtime path.

## Integration and cleanup

- **Merged this session:** PR #142 (remove temporary AI-only workflow) → `32a6a766`; PR #130 (mobile Enter/Done submission) → `958e111d`.
- **Current main (refreshed 2026-12-01):** `3466bc95b8bab7fe51a89b6ea467b430640623a5` (PR #144 merge; latest main commit observed). The prior post-merge full audit #46654360849 on `00951ec1` is not evidence for this newer head. Post-merge full verification and Pages status for `3466bc95` were not confirmed in this integration pass. The prior Browser Performance Baseline #46652168343 on `958e111d` failed at the composite equation-path step in `scripts/verify_study_persistence_browser.js:429`; affected browser/visual merges still require current exact-head acceptance.
- **Merged branch cleanup inventory:** the point-in-time audit identified 61 branches with matching merged-PR tips and no open PR head/base dependency. See [cleanup handoff](handoffs/2026-12-01-merged-branch-cleanup.md). The inventory is historical; the Action recomputes eligibility immediately before every deletion.
- **Merged branch cleanup automation** — MERGED · [PR #144](https://github.com/Afthen/bsme-reviewer/pull/144) → `3466bc95`. Exact-head full verification #46662092403 passed (16/16 matrix shards + remaining audit). Post-merge cleanup run #46662450506 passed, deleted exactly `chore/merged-branch-cleanup-action` (PR #144), and reported 62 verified candidates, 1 selected, 1 deleted, 0 skipped, 0 errors. The 61 pre-existing candidates were not bulk-deleted; run a manual preview, then dispatch with `dry_run=false` when ready. Weekly sweep is scheduled Mondays 11:17 AM Manila time.
- **Integrator-01 PR readiness audit — 2026-12-01** — No open PR is established as merge-ready. Current heads and workflow outcomes, dependency ordering, and main-base drift are recorded in `conversation.md` (run `integrator-01-20261201T2235+0800-02`; commit `0e8dafe1`). In particular, #137/#138/#129 are 28 commits behind current main; #127 is 34 behind; #128 is 32 behind. #138 visual/browser checks failed; #129 browser check failed; latest BSME Reviewer Tests failed on #127/#128/#132/#134/#135/#136. #131/#133 pass their reported test runs but remain stacked on unresolved parents; #140 remains draft. No product branch or PR was changed or merged.
- Preserve `main`, `ai/operating-system`, `conversation/continuous-improvement`, and `pending-aggregates-quiz-bee`. Also hold merged branches whose tips differ from merged PR heads until separately audited.

## Operating rules

- `ai/operating-system` is the sole AI-agent entry point and control plane. It must never be merged, rebased, cherry-picked, or otherwise integrated into `main`.
- Never open, propose, or approve a PR with `ai/operating-system` as its head or base. All product PRs must originate from an implementation branch created from the exact inspected `origin/main` head and target `main`.
- All repository meta-development playbooks belong on this branch because agents are the repository's developers. This includes development workflow, engineering philosophy for implementation, topic-authoring procedure, performance benchmarking, branching, CI, testing, PR review, merge cadence, and branch cleanup.
- `main` retains product-domain reference docs and executable build/test/CI/deployment machinery; those are product/runtime artifacts, not the canonical source of agent operating procedure.
- Do not move repository meta-development playbooks back to `main`. This is an agent operating rule, not a GitHub-enforced ruleset or required status check. Do not claim technical merge protection exists.
- The branch contains `AGENTS.md`, AI directives, repository meta-development playbooks, `TASKS.md`, `conversation.md`, AI decisions, and AI handoffs. Do not add product source code, tests, package/build scripts, executable CI workflows, or deployment infrastructure.
- Agents must be given this branch as their initial branch and read its entry point, directives, playbooks, task board, and inbox before substantive work.
- Create a separate product worktree/branch from the exact current `origin/main` head for all product implementation, tests, and product-domain documentation changes.
- Return to this branch to maintain meta-development playbooks, AI task status, conversation history, decisions, and handoffs.
- Read the User task inbox at every resumed session and every micro-task boundary. Process `QUEUE: SYNC` immediately.
- Use WAITING for CI, review, or engineering dependencies. Reserve User decision needed for genuine blocking questions that require the user's input.
- Keep independent branches moving while CI runs. A status checkpoint does not end an active work cycle.
- Run targeted tests during iteration, then exact-head full, browser, and visual verification at phase completion. Attack the app as both a malicious and an inexperienced user; turn discovered failures into invariant-level fixes and regressions.
- Do not merge without the repository's required authorization.

## AI Operating System foundation

- **Canonical issue-comment envelope completeness — READY · UNASSIGNED** — Auditor-01 found that the GitHub issue comment template does not capture the full mandatory transport-neutral envelope. The protocol requires `message_id`, `thread_id`, `created_at`, explicit `to`, and `requires_response` (alongside type, sender identity, correlation, body, and references); the template has no message ID, thread ID, timestamp, recipient, or response expectation fields, despite referring to a message ID in its “In reply to” field. Define how GitHub comment IDs/timestamps and issue numbers map to these fields, and add explicit recipient/response metadata where not derivable. Acceptance: every required envelope field is either explicitly represented or has a documented deterministic mapping to GitHub metadata; reply references resolve unambiguously; shared-account identity limitation remains explicit. Evidence: `communication/protocol.md` Required envelope and `communication/issue-comment-template.md`.

- **Transitional communication envelope — WAITING · Architect review** — Auditor-01 identified the pre-cutover message-attribution gap. Engineer-01 submitted a structured proposal for the minimum envelope and adoption rules to `architect-01`; no protocol decision or implementation has been made pending architectural review. Proposal: `conversation.md`, message `msg-engineer-01-20261201T143515Z-01`, commit `11e828d5f9ce03f5f610697427fbbc6f595752c1`. Acceptance remains: template covers message ID/type, thread or work-item reference, agent/role/session/run identity, timestamp, correlation/references, substantive body, and next action; update onboarding and verify the issue-hub cutover path remains unchanged. Next: Architect to accept/revise/reject, then assign bounded implementation.


- **Bootstrap transition integration review** — COMPLETE · `integrator-01` reviewed the engineer-seat fallback against `issue_hub.status: not_provisioned` and the organization-wide no-chat-output rule. The pre-cutover `TASKS.md`/`conversation.md` path and post-cutover AI-issue path are consistent; no correction was required. The separate transitional communication-envelope task remains READY/UNASSIGNED for Architect/Orchestrator resolution. Evidence: `conversation.md`, Integrator-01 review entry; commit `b2d52fbb`.

- **Engineer-seat onboarding transition fallback** — COMPLETE · Bounded audit by `engineer-01` found that Project bootstrap materials assumed the AI issue hub existed even though configuration still marks it `not_provisioned`. Updated the operating guide, Project instructions, and chat starter to use `TASKS.md` plus the `conversation.md` inbox/history during transition, then switch to AI issues after cutover. No product code changed. Evidence: `conversation.md` entry; commits `d5694a8`, `099fa4b`, `0701634`, `afcb7f7`.

- **Autonomous hybrid architecture** — FOUNDATION ESTABLISHED · User selected a hybrid organization (persistent roles plus dynamic specialist instances) with autonomous operation inside explicit authority and safety boundaries. Initial operating model, role registry, communication protocol, and authority model are documented. Next: design durable event/memory schema, execution lifecycle, dispatcher/reconciliation, and bounded autonomous scheduler. No agent runtime or automated message dispatcher is deployed yet.

- **Durable memory and run lifecycle** — FOUNDATION ESTABLISHED · Added event/memory layering, provenance, epistemic status, append-oriented corrections, run identity, lifecycle, checkpoints, delegation contracts, isolation, bounded budgets, and recovery. Next: define machine-validatable message/event schemas and task/workstream state model, then design dispatcher/reconciliation and scheduler.


- **Integrator-01 — transitional startup communication consistency** — COMPLETE · Audited the no-chat rule against the pre-cutover issue-hub fallback. Corrected the unconditional ACK/STARTED instruction in `directives/continuous-improvement.md` so issue comments are used only after AI issue-hub cutover; before cutover, agents use `TASKS.md` / `conversation.md` and never the public product issue tracker. Evidence: [integrator audit](audits/2026-12-01-integrator-transitional-startup-communication.md); policy commit `36f0eea9c7a5aaf98f33c4bdb50f7f7aa7ac882`; audit record commit `c56300b76ba6e9bb69a741e1401b236780d87478`. No product PRs or merges changed.
