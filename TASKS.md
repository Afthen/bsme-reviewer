# Continuous Improvement Task Board

This file is the user-facing task inbox and shared execution board for long-horizon BSME Reviewer work.

**Edit this file on `conversation/continuous-improvement` to add, reprioritize, clarify, or review tasks.** Keep task descriptions concise; attach detailed requirements or source links where useful. The integration lead maintains statuses, dependencies, verification, and completion notes.

## Status definitions

- **INBOX** — newly added by the user; not yet decomposed or scheduled.
- **READY** — understood, documented, and eligible to start.
- **IN PROGRESS** — actively being worked on.
- **WAITING / VERIFYING** — implementation is paused while targeted/full tests, CI, review, or external work completes.
- **BLOCKED** — cannot proceed without a decision, missing input, or resolved dependency; state the exact blocker.
- **DONE** — completed and verified; include the commit/PR and verification evidence.
- **DEFERRED** — intentionally postponed; preserve the reason and revisit condition.

## User task inbox

<!-- Add new tasks below. Use stable IDs such as CI-001. Remove completed inbox lines and preserve their completion record under Done. -->


## Priority-ordered portfolio

The user's explicit sequence is **1 → 2 → 5 → 4 → 3**. Preserve this order while staggering independent micro-tasks:

1. **CI-001 — Audit outstanding unmerged/unproven engineering branches.** Compare each retained branch against current main; identify unique deliverables versus superseded/ancestral changes. Do not merge stale branches merely to make them green.
2. **CI-002 — Complete integration, full-repository audit, and documentation alignment.** Verify main CI/deployment, reconcile README/docs/source/tests, and close any real integration gaps.
5. **CI-003 — Unified study experience architecture.** Mesh problem generation and MCQ into a coherent student-controlled study flow; add a multi-step equation-selection mode (select equations, do not solve). Make configuration quick, optional, and easy to change. Prepare only genuinely blocking user decisions after independent design/audit work.
4. **CI-004 — Whole-app performance program.** After priorities 1, 2, and 5, profile and optimize startup, loading, generation/derivation, storage, rendering, and mobile interaction. Measure before/after; do not treat Node CPU timing as browser/mobile performance.
3. **CI-005 — Quiz-bee material.** Strictly opportunistic: process source material only while every other active branch/PR is waiting for targeted or full verification. Stop immediately when any higher-priority work requires attention. Content can become MCQ and, after CI-003 defines the integration, problem-generation material.



### CI-003 architecture decomposition (planning only; no implementation authorized yet)

**Portfolio objective:** one cohesive student-facing study experience that can interleave generated numerical problems, MCQ, and equation-selection exercises without collapsing their domain-specific engines or mastery evidence.

**Workstream A — Study-session orchestration**
- Define a small activity contract for `problem`, `mcq`, and `equation-selection` activities: identity/source, setup, render/interaction adapter, completion result, skip/feedback semantics, persistence, and summary.
- Keep current problem and MCQ engines as adapters; avoid rewriting either engine merely to share navigation/session flow.
- Introduce a session plan that supports single-mode sessions, mixed sessions, and user-defined sequences/weights. Persist session plan and progress locally; recover safely after refresh.
- Scheduler advances only at activity boundaries, respects user-selected scope and counts, and can optionally use mastery signals without silently overriding user choices.

**Workstream B — Equation-selection exercise**
- Build a problem graph from the same topic schema/equation inventory and reachable target selection as problem generation.
- Present givens + required target(s), then ask the student to choose and order equations/relations needed to reach the target; no numeric solving is required.
- Validate applicability and dependency order against graph reachability, not a hardcoded answer list. Investigate how to accept multiple mathematically valid paths without rewarding irrelevant/redundant equations.
- The user selected weighted contribution to formula mastery (option B). Equation-selection outcomes must contribute fractional evidence to the existing canonical formula identities; the exact weight and corresponding learning/decay exposure policy remain an explicit decision.

**Workstream C — Fast student configuration**
- Keep the first-run path to a few taps: choose scope, choose a session style/preset, choose length, start.
- Progressive disclosure for detailed ratios, order, timers, feedback, and adaptive behavior; remember the student's last setup without making it difficult to change.
- Offer varied lesson/session presets as optional starting points, never as forced curriculum.

**Design defaults resolved from existing product direction (no user question needed):**
1. Scheduling: support both fixed user-selected recipes and adaptive ordering; fixed/preset ordering is the default, adaptive sequencing is opt-in and bounded by the user's selected activity weights.
2. Equation-selection grading: accept any valid dependency-correct graph path that reaches the target; reject irrelevant/redundant equations. Do not grade against only the solver's deterministic reference chain.
3. Mastery domains: keep MCQ mastery separate from formula mastery. The user selected weighted formula-mastery contribution for equation selection (B); its exact evidence/exposure weight is the one remaining blocker.
4. Scope: default to the already-selected topic leaves and MCQ banks, with fast per-activity include/exclude controls.
5. MCQ granularity: short MCQ blocks are the initial mixed-session unit; per-question interleaving can be added later without changing the session contract.
6. Equation-selection UX: ordered tap-to-add/remove with simple reorder controls; immediate applicability feedback; defer full solution reveal until request/completion.
7. Quick start: selected scope → one-tap recipe → session length → start; advanced configuration remains one tap deeper.



**Current source findings (design implications):**
- `app.js` currently exposes two top-level modes (`problems` / `mcq`) and swaps separate views; there is no cross-mode session scheduler.
- Generated problems already expose a multi-step solution DAG via `solveDAG` / `pruneSolutionPath`. Each step identifies a canonical equation and its input/target variables, making it a plausible foundation for equation-selection activities.
- The current graph solver selects one deterministic solution path. A robust equation-selection exercise must validate learner-selected dependency paths and decide how to accept alternate valid paths; do not hardcode a single displayed answer sequence.
- The equation inventory distinguishes solver-capable relations from derivation-only canonical equations. Define which inventory classes are selectable and why; do not silently discard derivation-only equations if they are pedagogically relevant.
- Problem session persistence currently saves one active problem in `localStorage`; MCQ session phase/items/answers are held in module memory. A unified session needs its own versioned session-plan/progress record and safe resume semantics, without breaking existing problem or MCQ persistence.
- Formula mastery and MCQ mastery remain separate evidence domains today (including separate scoring APIs), even though the mastery export/import format carries both. A shared activity/session layer can unify navigation and reporting without merging evidence.
- Existing setup affordances include topic selection, MCQ-bank selection, MCQ study/exam modes, batch counts, and timers. The design should reuse these controls and add progressive disclosure rather than create a long configuration form.



**Candidate architecture shape (to validate, not yet an implementation decision):**
- A thin `StudySession` orchestrator owns session plan, activity order, current index, pause/skip/finish, resume, and session summary.
- Activity adapters wrap the existing generators/views: `ProblemActivity`, `McqActivity`, and `EquationSelectionActivity`. Each activity owns its native answer/feedback semantics and reports a normalized completion event to the orchestrator.
- A mixed plan is an ordered list or weighted recipe of activity types and counts. A quick preset can instantiate it; an advanced panel can expose per-type counts/ratios, ordering, timers, and adaptive selection. Users can still launch a single mode directly.
- Equation selection can start from a generated problem's existing statement/givens/target(s), but withhold its solution. Candidate equations come from the topic's canonical inventory. A validator incrementally tracks known variables and checks each chosen solver-capable relation's applicability, dependency order, contribution to the requested target, and final reachability. A later design pass must account for alternate valid paths and whether derivation-only equations should appear.
- Session-level reporting should report completion/accuracy by activity type and show the existing separate mastery measures without combining their percentages into a misleading single mastery score.



**Proposed equation-selection validation contract (to prove with tests before UI work):**
1. Initialize a known-variable set from the generated problem's givens and the requested target set from the problem's active goals.
2. The learner chooses equation identities in order. For each choice, resolve the topic's active relation variant; reject duplicates, unknown identities, or non-applicable relations.
3. A relation is applicable only when exactly one of its variables is unknown and that target can be isolated by the existing AST algebra engine. Add the newly derived variable to the known set; do not evaluate any numeric value for the learner.
4. Finish only when every requested target is reachable. Build the reverse dependency closure from the requested targets and reject any chosen equation that is irrelevant or redundant.
5. Accept any valid dependency-correct chain, not just the one deterministic path selected by today's `solveDAG`. Test alternate routes, multi-target branches, wrong order, duplicates, cycles, irrelevant equations, and unreachable targets.
6. Initial candidate pool should be scoped to the generated problem's topic/instantiation and solver-capable relation inventory. Treat derivation-only equations as a deliberate follow-up eligibility decision, not accidental candidates.

**Proposed session state model:**
- `StudyPlan`: version, selected topic IDs, selected MCQ bank IDs, session strategy, activity recipe/counts, timer/feedback options, and a reproducible seed.
- `StudySessionState`: plan reference, materialized activity queue, cursor, current activity state, per-activity outcomes, pause/status, and updated timestamp.
- Keep activity adapters thin; each activity serializes only its resumable state and reports a normalized completion result. MCQ state should persist question IDs/answers rather than duplicate whole imported banks; custom bank content remains in IndexedDB. Keep generated problem state in its existing versioned problem-session format and link it from the orchestrator.
- Session summary reports completed activities and accuracy by type; formula mastery and MCQ mastery remain separately calculated. Equation-selection evidence needs an explicit policy and must not silently be counted as full numeric problem-solving mastery.



**Remaining UX/scheduler decisions to resolve before implementation:**
- Granularity of mixed practice: alternate after every MCQ question, or after short MCQ blocks? Existing MCQ Study Mode is question-at-a-time inside a batch, while problem generation is naturally one multi-step problem per activity. A short block may avoid excessive context switching; per-question interleaving is more cohesive but requires a deeper MCQ adapter.
- Equation-selection interaction: choose equations in order (recommended because the learner must understand prerequisites), or choose an unordered set and let the app order it. Mobile interaction should use tap-to-add/remove and simple reorder controls rather than relying on drag-only gestures.
- Feedback timing: immediate validation after each selected equation versus submit-the-whole-chain. A useful compromise is immediate applicability feedback with optional hints, but defer revealing the full solution until the student requests it or finishes.
- Recognition evidence: keep equation-selection attempts in a distinct recognition ledger, or allow them to contribute a defined fractional amount to formula mastery. Recommendation: separate evidence first; do not conflate formula recognition with numerical problem-solving skill.
- Session recipes: candidate presets are Balanced Mix, Problem Focus, MCQ Focus, Equation Selection, and a customizable recipe. A lesson preset may arrange activities as recall → equation choice → numerical application; presets must remain optional and editable.



**MCQ adapter constraints found in source:**
- `src/ui/mcq_view.js` owns an internal `setup → active → summary` phase machine, a full `sessionItems` batch, answer map, timers, and pause state. `startNewMcqBatch(customItems)` can start a supplied batch, but completion currently always transitions to the MCQ summary view.
- For mixed sessions, the orchestrator needs an explicit completion boundary/callback/event so MCQ can return control after a one-question or short-block activity instead of trapping the student in its standalone summary screen. Avoid brittle DOM interception.
- MCQ Study Mode already provides one-question-at-a-time feedback within a batch. Exam Mode is a whole-sheet workflow and is best preserved as a standalone mode initially, rather than interleaved mid-exam.
- A practical first integration can use short MCQ blocks as activity units, then return to the shared session controller at block completion. Per-question interleaving can be added if the user prefers it and the adapter contract supports it cleanly.



**Conceptual flow (subject to the blocking choices below):**

```text
Selected topics + MCQ banks
          |
          v
Quick preset / custom recipe
          |
          v
Versioned StudySession plan + resumable queue
          |
          v
Scheduler -----> Problem adapter ------> existing problem generator/view
    |            MCQ adapter ----------> existing MCQ bank/session engine
    |            Equation adapter -----> generated problem graph + path validator
    |
    +---- completion events / per-activity results
                         |
                         v
               Session summary + progress
                 /                 \
       formula mastery          MCQ mastery
       (unchanged)              (unchanged)
```

The scheduler owns ordering and resume; each activity adapter owns its native content and grading. A combined session dashboard may summarize both evidence domains but must not average their mastery percentages as if they were interchangeable.



**Generated-problem reuse detail:**
- `buildSingleGraphPath` already chooses and returns a single `goalVar`, but `generateProblem` currently omits that field from its public problem object. A future equation-selection builder should expose the intended terminal target explicitly (rather than guessing it from the last array element), while keeping the reference solution private to grading.
- Use a zero-mastery/fading-disabled generation policy for the initial equation-selection exercise so the full chain is assessable; then show only the givens and terminal target, not the numerical solution or preselected equation sequence.
- Keep a reference path for diagnostics/hints, but grade against graph reachability from the givens to the target. Alternate routes that satisfy the same graph rules should pass.



**Proposed interaction flow:**
1. **Start:** keep the current topic and MCQ-bank selections as the default scope; show a few one-tap recipe cards and a session-length control.
2. **Customize (optional):** expand to include/exclude activity types, set counts or ratios, choose MCQ block size, set timers/feedback, and choose fixed vs adaptive ordering. Remember the last configuration.
3. **Study:** one shared progress header shows activity type and overall session progress. Pause, skip, or exit are session-level actions; each activity retains its familiar native interaction.
4. **Transition:** after an activity completes, the scheduler selects the next item and displays a brief transition label. Avoid forcing a full summary screen between every activity.
5. **Finish:** show total time and completed/accurate counts by activity type, plus links to the existing separate formula and MCQ mastery views. Never imply one blended mastery percentage.
6. **Direct access:** preserve the existing Problems and MCQ standalone entry points; the new mixed-session experience is additive, not a forced replacement. MCQ Exam Mode remains a standalone exam workflow.

This keeps the default setup to scope → recipe → length → start, with advanced controls one tap deeper.



**Verification strategy for a future implementation:**
- **Graph validator unit tests:** direct one-step target, multi-step chain, valid alternate route, wrong order, duplicate equation, redundant equation, irrelevant branch, unreachable target, multiple target dependencies, variant-specific relations, and non-isolatable equation.
- **Scheduler unit tests:** exact activity counts/ratios, deterministic seeded ordering, no unintended starvation, explicit sequence preservation, optional adaptive strategy bounded by user-selected activity weights, skip/pause/finish transitions, and resume at the exact cursor.
- **Persistence tests:** versioned session-plan migration/rejection, refresh during each activity type, MCQ block answer/index restoration by stable question IDs, deleted custom-bank handling, and coexistence with existing problem-session data.
- **Adapter/integration tests:** MCQ block completion returns to the orchestrator exactly once (without standalone summary trapping the mixed flow); problem and equation-selection activities report completion consistently; standalone Problems, MCQ Study, and MCQ Exam behavior remains unchanged.
- **UI acceptance:** keyboard and touch support, reduced-motion behavior, responsive mobile controls, configuration path of only a few taps, clear activity/progress labels, and no blended mastery percentage.
- **Performance acceptance:** profile after correctness is established; measure session setup, activity transition, and resume on desktop and a constrained mobile viewport. Do not optimize by removing correctness checks or persistence guarantees.

**Exit criteria for design phase:** data-flow diagram, activity contract, session persistence/state model, scheduler rules, equation-path validation strategy, UI setup flow, migration impact, test plan, and a short decision list containing only choices that cannot be inferred from established architecture.

### Weighted formula-mastery integration — design note

- Preserve existing direct problem attempts at weight 1.
- Add a named, explicit weighted-attempt API for equation-selection evidence; do not expose arbitrary weights to unrelated callers.
- The approved evidence fraction should also determine its material-work exposure fraction unless the user explicitly chooses otherwise.
- Keep raw equation-selection attempt/success/failure counters as optional source-attribution fields on canonical formula records; normalize absent fields to zero for older v5 replica snapshots and preserve cross-device idempotence.
- Keep MCQ evidence in its existing independent store.
- Before implementation, verify replica validation, legacy migration, export/import compatibility, and aggregation tests. The exact fraction remains blocked.

## In progress

- **CI-003 — Unified study experience architecture.** Source audit, activity/session model, graph-path validator, quick-start UX, and verification plan are prepared. User selected weighted contribution to formula mastery (option B); define the evidence weight and proportional practice-work/decay policy before implementation.

## Ready / next

- **CI-004 — Whole-app performance program.** Start only after CI-003 design/decision phase reaches its exit criteria. Use profiling and browser/mobile measurements, not assumption-driven cleanup.
- **CI-005 — Quiz-bee material.** Deferred to verification-only idle windows; do not displace CI-003 or CI-004.

## Waiting / verifying

_No outstanding verification from PR #82; its post-merge main verification and deployment are both green._

## Blocked

- **CI-003 decision — Equation-selection evidence weight and exposure semantics.** The user chose **B: weighted contribution to formula mastery**. The remaining blocking decision is the fractional evidence weight for a correct/incorrect equation-selection attempt and whether its practice-work/decay exposure should be scaled by the same factor. Recommendation to evaluate: begin with a transparent fractional weight (candidate 0.5, not yet approved), apply the same fraction to the activity's material-work cost so recognition practice does not trigger full numerical-solving decay, and keep the activity type visible in evidence/audit records. Do not silently treat recognition as a full-strength numerical attempt. Record the user's answer here before implementation.

## Done

- **Inbox maintenance rules (2026-11-30).** Added routine conversation-archive condensation/aggregation and clean-inbox completion handling. Removed both completed instructions from the intake area and preserved them as permanent process rules.
- **CI-002 — Complete integration, full-repository audit, and documentation alignment.** PR #82 merge commit `359f282ba4faa851f7314dcff9760a22e61b23d9` passed post-merge main full verification #46415407912 (753 passed / 0 failed in 318.97 s; duplicate scan and dead-code audit succeeded) and Pages deployment #46415409219 succeeded.
- **CI-001 — Audit retained unmerged/unproven branches.** Current main has no open PRs. `feat/alien-factor-exclusions` is fully behind main (0 unique commits); `feat/constant-parameter-classification` has no unique constants-registry/docs deliverable (those blobs are already on main; remaining branch differences are stale generator/test ancestry); `perf/reproducible-baseline-benchmarks` has its benchmark deliverables already integrated through PR #76/#81; `refactor/shafting-canonical-si` has its ASME shaft system already on main and its test file is an older subset of main's stronger contract coverage. None should be revived or merged. Preserve refs until safe branch cleanup is available.
- **CI-006 — Establish application CPU baselines.** PR #81 merged as `31496e2f33179052b74e71154bb35f89dfcaeb4b`; exact-head targeted/full and performance workflows passed.
- **CI-007 — MCQ batch mastery snapshot optimization.** PR #82 merged as `359f282ba4faa851f7314dcff9760a22e61b23d9`. On the 56-bank / 1,855-question synthetic benchmark, batch selection improved from ~2,081 ms to ~3.45 ms; combined all-bank summary from ~2,143 ms to ~1.63 ms. Exact-head targeted/full verification and performance workflow passed before merge.

## Conversation archive maintenance

- Routinely condense/aggregate `conversation.md` so it remains navigable and avoids unbounded repetition. Review it at every resumed work session; perform a consolidation when there are roughly 10 new substantive entries or 10,000 net new characters, whichever comes first, and sooner when repeated history is obscuring current work.
- Preserve all active decisions, unresolved questions, architecture invariants, exact commit/PR/test/deployment evidence, and enough historical context to reconstruct why a decision was made. Aggregate superseded progress narration and duplicate intermediate details; never discard unique technical findings or unresolved user instructions.
- Keep a short current-state section near the top and retain dated milestone details below it. Record the consolidation date and a concise summary of what was aggregated.

## User task inbox hygiene

- Treat `## User task inbox` as a clean intake area. When an inbox item is completed, remove its line from the inbox and record the completed task under **Done** with the action/evidence/commit reference. Do not leave completed instructions occupying the typing area.
- If an item is only partially complete, keep it in the inbox or promote it into the priority/status sections with a stable task ID; do not silently drop it.

## Planning and execution rules

1. Maintain a recursive, fractal plan: portfolio → workstream → milestone → task → micro-task. Every level should have an objective, deliverables, dependencies, owner/status, risks or decision points, and a measurable completion condition.
2. Re-plan after meaningful discoveries, scope changes, completed milestones, or new user instructions. Keep a short next-action queue so the next micro-task is ready before current work finishes.
3. Parallelize and stagger independent work. While any test suite or PR verification runs, use the time for non-conflicting planning, source audits, documentation, benchmark analysis, or work on independent branches. Do not idle waiting for CI. Respect dependencies and avoid concurrent edits to the same files/branch.
4. User's priority order and explicit constraints override convenience. Quiz-bee work is idle-time work only, as specified above.
5. A task is not DONE merely because code was written or a PR was opened. Record exact commit/PR, targeted and full verification state, performance evidence where relevant, and deployment state where applicable.
6. Re-read README and the relevant canonical documentation before starting and when handing off each substantial workstream. If documentation appears wrong or conflicts with established requirements, treat it as a blocking decision; do not silently redefine project intent.
7. Record new user instructions and decisions in `conversation.md` on this branch and update canonical docs directly on `main`. Documentation-only changes require no tests and must not use a separate docs branch or PR.
8. Keep completed work visible in this board; do not erase history. Update status and next actions as work progresses.

## User task-board signal

When the user commits task-board changes, use this exact commit subject:

`QUEUE: SYNC`

Treat that commit subject as an explicit signal to re-read the latest task board and incorporate its changes at the next available work-cycle boundary. Also inspect the task board at the start of each resumed work session, even if that subject was not used.

**Execution limitation:** GitHub commits do not independently wake or notify this chat agent. I can inspect and act on the commit when a conversation/work cycle is active; I cannot promise continuous background polling or immediate reaction between turns. The signal makes the intended handoff unambiguous once the next work cycle begins.


## Blocking-question commit convention

Whenever a decision genuinely requires user input, add or update its entry under **Blocked** and commit the task-board change with this exact subject format:

`QUESTION: <TASK-ID> — <short decision>`

Use the same prefix and task ID for every blocking-question commit. The corresponding `conversation.md` entry must contain the evidence, alternatives, consequences, recommendation, and link to the task-board question. Do not use this convention for ordinary progress or queue refreshes (`QUEUE: SYNC` remains reserved for user-submitted task-board updates).

## Conversation continuity rule

All substantive progress reports, findings, decisions, handoffs, and engineering-session messages are recorded in `conversation.md` on this branch. Keep chat updates to concise pointers or material user-facing decisions; do not rely on chat history as the project record. Do not voluntarily close an active work cycle while actionable repository work remains. When no safe action can proceed without user input, record the blocker in **Blocked**, continue independent work, and wait for the next user interaction. GitHub commits cannot run or wake this chat agent between active conversation turns.
