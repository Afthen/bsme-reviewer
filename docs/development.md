# Development Workflow

AI agents must start with the repository-root [`AGENTS.md`](../AGENTS.md), which bootstraps the canonical instructions from the unmerged [`ai/operating-system` branch](https://github.com/Afthen/bsme-reviewer/tree/ai/operating-system). Retrieve that branch's `AGENTS.md` and required `directives/` before substantive work. The control-plane branch is never merged into `main`; product-domain contracts remain in this branch.

## Requirements and local setup

- Use Node.js 24 for development and verification.
- The application uses native browser ES modules; there is no bundler.
- KaTeX is loaded from a CDN.
- Generated-problem progress and the active session use browser `localStorage`; imported MCQ banks use `IndexedDB`.

From the repository root:

~~~bash
npm run gen:registry
python3 -m http.server
~~~

Open http://localhost:8000.

## Common commands

| Command | Purpose |
|---|---|
| `npm test` | Sanitize MCQ data, regenerate registries, and run the test suites. |
| `npm run audit` | Run tests, duplicate-code scan, and dead-code scan. |
| `npm run gen:registry` | Regenerate topic and MCQ registries from source folders. |
| `npm run clean:mcqs` | Sanitize repository MCQ banks. |
| `npm run skeleton` | Generate a compact repository map for AI-assisted inspection. |
| `npm run ctx` | Process repository context requests from `tmp/ctx_req.txt`. |
| `npm run apply` | Apply a patch bundle from `tmp/patch.txt`. |

Generated registries are derived files. Edit source topic leaves or MCQ sets, then regenerate.

### Real-app browser interaction testing

Use Playwright with Chromium to exercise the actual application page and its real controls—not only isolated DOM fixtures. The browser workflow covers app-mode changes, Study setup, generated problem solving, equation identification, MCQ, unit conversion, refresh/resume, and the problem unit-converter overlay.

Local setup and execution (Node.js 24 required):
```sh
npm ci
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
node scripts/verify_equation_selection_browser.js
node scripts/verify_study_persistence_browser.js
```

Each script starts its own local static server and launches Chromium. The Playwright suite should be extended whenever a learner-facing interaction or state transition changes; test the actual click path, visible state, refresh/recovery, and desktop/mobile behavior where relevant.

### Equation-identification UI verification

Treat equation identification as a learner-owned decision, not a DAG gate that reveals the only valid next button. Keep eligible candidates selectable; assess an explicit equation/output-variable proposal and explain missing prerequisites, redundancy, output mismatch, and target irrelevance. Exercise KaTeX fallback, malformed expressions, multiple targets, branching/convergent dependencies, alternate paths, persisted partial selections, and narrow mobile layouts.

For multi-step numerical problems, attack knowledge-state isolation. Every learner-visible representation of a solution—not only its numeric substitutions—must respect demonstrated knowledge. A derivation may substitute only explicit givens and correctly answered values. If the generated relation uses an unanswered ancestor, find an independent relation that derives the current target from demonstrated knowledge; never substitute the hidden ancestor's ground-truth value or leave the original dependency graph visible when an alternate relation is selected. If no independent path exists, a correct downstream answer may infer its necessary visible ancestors, but only after checking the DAG and only when no independent relation is available. Verify both cases, transitive prerequisites, alternate paths, partial answers, undo/refresh persistence, and that the converter starts at 1 with no API accepting the hidden answer.

## AI-assisted repository inspection

The deterministic context tool inspects source and runs diagnostics. The generated skeleton is a navigation aid, not source code. Read the actual implementation before proposing or changing it; do not infer behavior from filenames, symbol names, or partial excerpts.

Run `npm run skeleton` to create the compact map. Run `npm run ctx` to process directives in `tmp/ctx_req.txt` and write results to `tmp/ctx_res.txt`. The context cache is a delivery ledger, not a source archive; use `npm run ctx -- --reset` to clear it.

| Directive | Use |
|---|---|
| `OUTLINE path` | List JavaScript symbols and source ranges. |
| `READ path#symbol` or `READ path:a-b` | Read exact symbols or source ranges. |
| `GREP term @ path` | Find call sites, contracts, and source lines. Supports regex (`-E`) and fuzzy (`-f`) search. |
| `TOPIC topic` | Inspect a topic's schema, equations, derivations, and solver projection. |
| `REGISTRY [section]` | Inspect live unit, dimension, constant, palette, or coupled-variable registries. |
| `GRAPH topic [givens=A,B] [target=X]` | Inspect solver reachability and degrees of freedom. |
| `DERIVE topic relation target` | Inspect one derivation and its numerical check. |
| `UNIT expr` / `CONVERT unitA -> unitB` | Inspect unit parsing, dimensions, and conversion. |
| `SOLVE "formula" target` | Inspect symbolic isolation. |
| `HYGIENE [topic]` | Run focused schema and topic checks. |
| `FAILURES [topic]` / `TRACE ...` | Diagnose derivation-matrix failures and trace numeric artifacts. |
| `AUDIT-LATEX`, `AUDIT-STEP`, `RENDER-STEP`, `STEP-AST` | Inspect derivation structure and rendering. |
| `PROBLEM-STEPS topic` | Inspect a generated problem progression. |

The command handler in `scripts/fulfill_ctx.js` is authoritative for directive syntax and options. If documentation and implementation disagree, inspect the handler and tests, then correct the documentation.

## Recursive planning and parallel execution

Long-horizon work is planned as a recursively decomposed hierarchy:

- **Portfolio / parent objective:** user-visible outcome, deadline, scope boundary, and final acceptance criteria.
- **Workstreams:** independently owned architecture, domain-model, integration, verification, or documentation areas.
- **Milestones:** reviewable deliverables with explicit dependencies and exit criteria.
- **Tasks:** bounded changes that can be tested and committed independently.
- **Microtasks:** the smallest safe implementation or verification unit; finish one, inspect the task inbox, and re-plan before starting another.

Every active node records status, owner, dependencies, acceptance evidence, risk, and next action. A parent cannot be marked DONE while any required child remains open or unverified. If a task reveals a deeper architectural issue, recursively decompose that issue rather than adding a local patch.

**Parallelization rules:**
- Run independent workstreams concurrently only when their writable file ownership does not overlap.
- Define shared contracts first; downstream topic adapters can then be developed independently against the same spatial-model API.
- Run targeted tests and browser visual checks in parallel with independent code review or documentation work.
- Use CI matrix shards for independent test domains; reserve full-suite verification for the exact final PR head.
- Keep integration and dependency-sensitive work serialized. Do not parallelize by creating conflicting edits to the same files.
- While CI is running, advance an independent ready task; do not wait idle. Re-check the inbox after every completed microtask, even if CI is still running.

For visual work, split domain-model invariants, topic-specific model adapters, rendering, and browser visual verification into distinct workstreams. The rendered screenshots—not source markup—are the high-level acceptance evidence. **Verify both the isolated fixture and the real application itself.** Open the actual app, exercise the real user workflow that consumes the changed subsystem, generate representative and adversarial states through the app's normal data path, and capture/review the resulting desktop and mobile screenshots. Fixture-only screenshots, static mockups, SVG/source inspection, and automated DOM assertions are insufficient on their own. Check that the app is actually displaying the intended current state (not stale, fallback, or fixture-only content), and inspect layout, geometry, text, clipping, overflow, and interaction state in the rendered pixels. If a defect is found, fix the shared cause and repeat the app-level capture.

## Continuous improvement and branch isolation

For long-running repository maintenance, use the [continuous improvement and branch protocol](./continuous-improvement-protocol.md). It defines how to keep work continuous across branches, monitor CI to completion, distinguish validation from a merged-and-audited milestone, and preserve the conversation archive and handout branches as isolated references.

## Mandatory conversation continuity

A status-only reply is not a reason to end an active conversation turn. Treat user-visible progress messages as checkpoints and continue the next safe, actionable micro-task in the same active work cycle. Pause only for a genuine blocker, a decision that requires the user, or an execution boundary; do not imply background work can continue after the active session ends.

The user wants concise, minimal chat updates so active work remains visible and the conversation stays active. Keep all substantive findings, decisions, progress evidence, and handoffs in `conversation.md` and `TASKS.md`; chat updates are brief pointers, not the project log. When a blocking question is committed to `TASKS.md`, send a minimal chat message directing the user to check the Blocked section. Every substantive engineering session must update `conversation.md` on the `conversation/continuous-improvement` branch. This is a required project artifact, not an optional summary. Record decisions, rationale, progress, branch/PR/commit references, exact test and audit results, CI run IDs/statuses, merges, blockers, and handoffs. Keep it current during the work, especially before changing objectives, handing work to another agent, asking the user for a decision, or pausing. The archive/task-board branch may retain inherited repository files/history from its original base. Keep new branch-specific changes limited to `conversation.md` and `TASKS.md`; do not add or modify code or other general documentation there, and do not merge it. See the [continuous improvement protocol](./continuous-improvement-protocol.md).

## Change workflow

1. **Locate and read:** Use the skeleton, `OUTLINE`, or `GREP` to find the relevant implementation, then read the actual source.
2. **Understand the contract:** Inspect related topic data, shared registries, call sites, and tests. Use specialized diagnostics only when they help distinguish likely causes.
3. **Design before coding:** Establish the root cause, invariant, affected modules, and regression test. Stay in planning mode until implementation is explicitly authorized.
4. **Patch the actual source:** Read the exact target before constructing a patch. The context tool inspects; it does not modify files.
5. **Iterate with targeted tests only:** While implementation is in progress, run only the narrowest relevant tests. Do not run the full suite during ordinary iteration.
6. **Final verification on the PR:** Targeted tests run on every PR update. The full job runs on `main` pushes, when a non-draft PR is opened/reopened or marked ready for review, and through `workflow_dispatch` with `test_files` left blank. After the final code commit to a PR, dispatch **BSME Reviewer Tests** on that PR branch with a blank `test_files` input; verify the run's head SHA exactly matches the PR head. If another commit is pushed afterward, dispatch the full run again. The PR is merge-eligible only after that exact-head full `npm run audit` run and all required audits reach a terminal green state. Intermediate `synchronize` events do not run the full suite.
7. **Parallelize independent PR verification:** Separate PR branches may run their full verification concurrently. Do not serialize them behind a full verification already running on `main`.
8. **Merge cadence:** Merge each dependency-ready PR as soon as its own exact-head full verification is green. After each merge, let the normal `main` push workflow run, but do not wait for that run to finish before merging another independently verified PR. Preserve dependency order and re-check each remaining PR's base/head diff after every integration.
9. **Handle main-branch results:** Monitor the accumulating `main` runs. A pending main run is not a merge gate for another independently green PR. If a main run later fails, inspect whether it exposes an integration regression or shared failure; pause affected merges and fix the root cause. Once the queue of PRs is drained, allow the latest `main` full verification to finish and confirm the final integrated state is green.
10. **Return to targeted iteration on failure:** If a PR's full verification fails, diagnose with targeted tests, fix the root cause, and rerun its full verification only after the fixes are complete. Repeat until all required checks are green.
11. **Re-read documentation before every commit:** Immediately before committing, re-read the README, Engineering Philosophy, Development Workflow, and all affected subsystem documentation. Check the final diff against those rules.
12. **Report accurately:** State what changed, which tests and audits ran, their results, and anything not verified.

Partial edits use `DIFF path/to/file` fences with `<<<<`, `====`, and `>>>>` hunks. Full replacements use a `FILE:` header; deletions use `DELETE:`. The patch parser and applier in `scripts/lib/` define the exact format. Do not claim a patch was applied unless it was actually run and verified.

## Problem-generation invariants

Problem generation follows a physical-state contract:

1. Construct a valid source system and preserve its canonical values.
2. Sample display units without changing physical meaning.
3. Neatify givens only when the candidate preserves every applicable domain, relation, and full-state invariant.
4. Recompute reachable dependent values from the selected givens.
5. Validate the final state and solution path before exposing the problem.

A relation may declare multi-variable linear constraints using `terms: [{ variable, coefficient }]` and `equals`. Every term is normalized to the first term's canonical unit before the residual is evaluated. The default tolerance is scale-relative; an explicit tolerance is expressed in that same canonical unit. These constraints must be checked whenever all referenced state values are available—even when some terms are not selected as givens—because stale derived values can otherwise make a seemingly valid snap physically inconsistent.

For each physical relation, test both impossible configurations that must be rejected and unusual valid configurations that must remain accepted. Include SI, US, mixed-unit, boundary, and seeded randomized cases. Use an independent domain-law oracle (for example, normalize a bearing span to millimetres and verify `a+b=L`) rather than relying only on the generator's own validator. Preserve every discovered counterexample as a regression.

## Tests and audits

Use Node.js 24.

~~~bash
# Focused regression
node --test test/<relevant_test>.js

# Full test suite
npm test

# Full repository verification
npm run audit
~~~

Use the narrowest relevant test while iterating. Before completion, run `npm test`; run `npm run audit` when a full repository audit is required. Never hide a failing test by renaming, skipping, weakening, or deleting it. Bug fixes should include regression coverage.

## Adversarial verification (mandatory)

Do not stop at the happy path or at tests that mirror the implementation. For every changed subsystem, identify its assumptions and actively try to make them fail. Choose attacks appropriate to the domain: boundary and extreme values, zero/near-zero values, sign reversals, precision and overflow limits, malformed/missing/duplicated data, contradictory or underdetermined states, reordered operations, repeated calls, interrupted workflows, concurrency, and recovery after partial failure.

Use an independent oracle wherever possible: domain equations, dimensional analysis, independently calculated expected values, metamorphic properties (translation/rotation/reflection/scale invariance), or a separately implemented reference. A test that only repeats the implementation's own algorithm is weak evidence. Include both invalid cases that must be rejected and unusual but valid cases that must remain accepted; adversarial testing must not turn into over-restrictive validation.

When an attack succeeds, preserve the exact failing input/sequence, fix the shared invariant or architectural boundary, and add a regression test. Do not patch only the triggering example or relax the test to get a green result. Record which attack classes were attempted, their outcomes, and meaningful blind spots. Surviving a documented attack set increases confidence; no finite test set proves absolute robustness.

The test suite covers topic/schema hygiene, algebra and solver behavior, registry-backed unit-conversion activities and mastery, numerical ground truth, derivation rendering, formula and MCQ mastery, repository context tools, and Study UI/session models. Test files and the current runner are the authoritative inventory.

## Definition of done

- [ ] The root cause is addressed without violating architecture or data contracts.
- [ ] New or changed equations, units, schemas, and topic metadata follow the documented rules.
- [ ] Ground truth remains independent of the solver.
- [ ] Relevant regression tests are added or updated.
- [ ] Targeted tests pass during iteration; full verification passes after implementation is complete.
- [ ] If full verification failed, targeted iteration resumed before the final full run.
- [ ] The README and relevant documentation were re-read immediately before each commit.
- [ ] No tests are skipped, weakened, or removed to obtain a green run.
- [ ] No dead code or avoidable duplication is introduced.
- [ ] Documentation remains aligned with implementation.
- [ ] The commit uses Conventional Commits.

## Commit convention

Use `type(scope): short description`.

Common types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.

Common scopes: `core`, `ui`, `topic:<name>`, `mcq`, `mastery`.

## Merged-branch cleanup

After merging, prune the source branch when the merge is confirmed on the intended target and no open PR or stacked branch depends on it. Confirm actual merge target and ancestry first; closed PR status alone does not authorize deletion. Retain protected archive/handout and designated long-lived branches. If ref deletion is unavailable through connected tooling, report the exact safe-to-delete branch list for manual cleanup.


## User-instruction continuity (mandatory)

Treat every user instruction as a candidate durable project requirement. Whenever the user gives an instruction, changes a priority/order, grants or removes authorization, adds an exception, clarifies an ambiguity, or repeats an existing requirement:

1. Capture the instruction's intent and scope in `conversation.md` on the `conversation/continuous-improvement` archive branch during the same work session. Repetition is a signal that the existing documentation or operating procedure was insufficient; do not merely acknowledge it in chat.
2. Update the canonical document(s) governing the affected behavior **directly on `main`**. Do not create a separate branch or PR for documentation-only changes.
3. Propagate the applicable rule into the handoff/task notes of every affected active engineering branch or PR so parallel work cannot silently violate it. Do not rewrite another agent's implementation branch or create conflicting edits; use an explicit handoff or PR comment where needed.
4. Re-read the changed documentation and verify that the wording is consistent, actionable, and does not contradict a higher-level invariant. If the requested instruction conflicts with existing documentation or architecture, record the conflict and ask only when it cannot be resolved from established project intent.
5. Record the documentation/branch propagation status in the conversation log. Do not claim the rule is institutionalized until the canonical docs and affected workstreams have actually been updated.

This applies to one-time instructions as well as repeated instructions. Do not make the user repeat themselves to obtain durable compliance. Documentation-only changes require no tests; any accompanying executable-code changes retain normal test requirements.


## Recursive planning and zero-idle execution

This is a long-horizon project. Maintain a recursive, fractal plan at four levels: portfolio → workstream → milestone → task → micro-task. Every level must identify its objective, deliverables, dependencies, risks/decision points, current status, and measurable completion condition. Keep the next micro-task ready before the current one finishes, and re-plan after material discoveries, scope changes, completed milestones, or new user instructions.

Always seek safe parallelism and staggered execution. While targeted or full tests, CI, reviews, or deployments are running, advance independent work: inspect other branches, audit source and documentation, plan dependent milestones, analyze benchmark results, or work on non-conflicting files/branches. Avoid idle waiting, but never violate dependency ordering or create conflicting concurrent edits.

At the start of each resumed work session, inspect the user task board at `conversation/continuous-improvement:TASKS.md`, then check branch/PR/CI state before choosing the next micro-task. The board is the shared source of truth for user-submitted work, priorities, statuses, dependencies, and completion evidence. Keep it current as work moves through INBOX, READY, IN PROGRESS, WAITING / VERIFYING, BLOCKED, DONE, or DEFERRED.

The `## User task inbox` also carries the user's answers to questions under `Blocked`. Match each answer to its blocker, apply it to the design/task record, remove the processed inbox line, and preserve the decision under Done or the relevant history. **Inspect the inbox immediately after every completed micro-task or task, regardless of whether its parent task/phase is complete and regardless of any tests/CI still running. Never wait for tests, workflows, PRs, or phase completion before checking it.** A user commit with exact subject `QUEUE: SYNC` requires an inbox check immediately after the currently executing atomic micro-task; do not start another micro-task first. Process any queued item/answer and re-plan before proceeding. Leave running tests in flight and switch to independent queued work when safe. Also inspect the board at every resumed session even without that subject. GitHub commits cannot wake this chat agent or enable background polling between active work cycles.

A task is DONE only when its stated completion criteria and required verification are satisfied. Record exact commits/PRs, test outcomes, benchmark evidence, and deployment status as applicable. Preserve completed task history rather than deleting it.
