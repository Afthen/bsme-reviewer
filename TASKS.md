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

<!-- Add new tasks or answers to Blocked here. Read at every resumed session. After applying an answer or completing a task, remove its line and preserve the decision/completion under Done or the relevant design section. Use QUEUE: SYNC for user-authored task-board updates. -->



## Priority-ordered portfolio

The user's explicit sequence is **1 → 2 → 5 → 4 → 3**. Preserve this order while staggering independent micro-tasks:

1. **CI-001 — Audit outstanding unmerged/unproven engineering branches.** Compare each retained branch against current main; identify unique deliverables versus superseded/ancestral changes. Do not merge stale branches merely to make them green.
2. **CI-002 — Complete integration, full-repository audit, and documentation alignment.** Verify main CI/deployment, reconcile README/docs/source/tests, and close any real integration gaps.
5. **CI-003 — Unified study experience architecture.** Mesh problem generation and MCQ into a coherent student-controlled study flow; add a multi-step equation-selection mode (select equations, do not solve). Make configuration quick, optional, and easy to change. Prepare only genuinely blocking user decisions after independent design/audit work.
4. **CI-004 — Whole-app performance program.** After priorities 1, 2, and 5, profile and optimize startup, loading, generation/derivation, storage, rendering, and mobile interaction. Measure before/after; do not treat Node CPU timing as browser/mobile performance.
3. **CI-005 — Quiz-bee material.** Strictly opportunistic: process source material only while every other active branch/PR is waiting for targeted or full verification. Stop immediately when any higher-priority work requires attention. Content can become MCQ and, after CI-003 defines the integration, problem-generation material.



### CI-003 architecture decomposition (implementation authorized; 2026-11-30)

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
- The user selected weighted contribution to formula mastery (option B). Equation-selection outcomes contribute fractional evidence to canonical formula identities at `phi(-2)`; the associated material-work/decay exposure is also `phi(-2)`. Direct numerical problem-solving remains weight 1.

**Workstream C — Fast student configuration**
- Keep the first-run path to a few taps: choose scope, choose a session style/preset, choose length, start.
- Progressive disclosure for detailed ratios, order, timers, feedback, and adaptive behavior; remember the student's last setup without making it difficult to change.
- Offer varied lesson/session presets as optional starting points, never as forced curriculum.

**Design defaults resolved from existing product direction (no user question needed):**
1. Scheduling: support both fixed user-selected recipes and adaptive ordering; fixed/preset ordering is the default, adaptive sequencing is opt-in and bounded by the user's selected activity weights.
2. Equation-selection grading: accept any valid dependency-correct graph path that reaches the target; reject irrelevant/redundant equations. Do not grade against only the solver's deterministic reference chain.
3. Mastery domains: keep MCQ mastery separate from formula mastery. The user selected weighted formula-mastery contribution for equation selection (B); both evidence and material-work/decay exposure use `phi(-2)`, while direct numerical problem solving remains weight 1.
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



**Approved architecture contract (implementation authorized):**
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
- Keep activity adapters thin; each activity serializes only its resumable state and reports a normalized completion result. MCQ state should persist question IDs/answers rather than duplicate whole imported banks; custom bank content remains in IndexedDB. Keep generated problem state in its existing versioned problem-session format, but add a separate Study namespace/key so a Study activity never overwrites the user's standalone active problem. The orchestrator references the Study problem-session record.
- Session summary reports completed activities and accuracy by type; formula mastery and MCQ mastery remain separately calculated. Equation-selection evidence needs an explicit policy and must not silently be counted as full numeric problem-solving mastery.



**Resolved UX/scheduler defaults (supersedes the earlier exploratory questions):**
- Mixed-practice granularity: short MCQ blocks are the initial activity unit; per-question interleaving is deferred.
- Equation-selection interaction: ordered tap-to-add/remove with simple reorder controls, not drag-only; immediate applicability feedback, with full solution withheld until requested/completion.
- Session scheduling: fixed recipes/user sequences by default; optional adaptive ordering constrained by the user's chosen activity weights.
- Mastery: MCQ remains separate; equation-selection contributes fractional formula evidence and proportional work/decay exposure at `phi(-2)` under the user's B decision.
- Presets: Balanced Mix, Problem Focus, MCQ Focus, Equation Selection, and customizable recipe are candidates. A recall → equation choice → numerical application lesson sequence may be offered as an optional editable preset, not a mandatory learning path.
- The user has authorized phased implementation. Both equation-selection evidence and work/decay exposure use `phi(-2)`; no further product decision currently blocks Phases 1–3.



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
- Do not use a zero-mastery callback as a proxy for a deep, fully visible exercise: source audit found that the same mastery callback currently controls both path depth and cognitive fading, and zero mastery selects the shallowest (one-hop) path. Decouple these concerns with an explicit generation profile (minimum equation-step count independent of mastery; fading disabled independently) rather than falsifying mastery. The exercise statement must expose only givens and the terminal target, not every intermediate variable, and the public generated-problem object must expose `goalVar` explicitly. Keep numeric ground truth and the reference solution private from the learner.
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

### Pure equation-path validator contract — proposed API

`validateEquationPath({ givens, targets, selectedEquationIds, relations, systemMode, varsDb })` should return structured validation data and never touch DOM, numeric system values, or mastery storage.
- Equation-selection adapter call site is explicitly `validateEquationPath({ givens: problem.visibleGivens, targets: [problem.goalVar], selectedEquationIds, relations: problem.solverRelations, systemMode: problem.system.sys, varsDb: problem.varsDb })`. Pass only the system mode string, never the numeric `problem.system` object.

1. Validate inputs and build a unique relation lookup by equation ID. Resolve each relation's active variant using `systemMode`, matching `solveDAG`'s variant rule (`variant.nodes` and `variant.baseFormula` fall back to the base relation).
2. Initialize `known` from the explicit generated givens. Do not treat every variable present in the hidden system object as known; that would leak the answer. Reject a target already included in givens.
3. Process selected IDs in learner order. Reject unknown IDs and duplicate equation IDs. For each relation, compute unknown nodes relative to `known`; exactly one must remain. Zero means no new variable/redundancy; more than one means not yet applicable/wrong order.
- Also prevent two distinct relation IDs with the same canonical `masteryId` from being selected in one path. The validator may resolve different active variants by system mode, but one canonical formula identity contributes at most once per submitted activity.
4. Use the existing AST `isolateVariable(baseFormula, targetVar, varsDb)` as the algebra eligibility check. If isolation fails, return a typed non-isolatable result. Do not evaluate the isolated expression numerically.
5. Record each accepted step's equation ID, canonical mastery ID, produced variable, and input variables; add the produced variable to `known`. Strictly increasing known-variable count prevents cycles.
6. Completion requires every target to be known. Walk backward from each target through the selected step that produced it and its input variables. Every selected equation must be in this reverse dependency closure; otherwise report it as irrelevant/redundant.
7. A valid alternate sequence passes even if it differs from the generator's private reference chain. A valid prefix can return `complete:false` so the UI can continue; final submission must distinguish incomplete from invalid.
8. Support target arrays in the validator contract, even though the current generated-problem public object exposes one `goalVar`. Multi-target generation can remain a later enhancement.

**Result shape:** `{ validPrefix, complete, acceptedSteps, knownVariables, missingTargets, invalidSelection, irrelevantEquationIds, dependencyEquationIds }`. Keep failure reasons typed (unknown, duplicate, no-new-variable, multiple-unknowns, non-isolatable, incomplete, irrelevant).

**Evidence boundary:** selection toggles/reorders and immediate applicability feedback are provisional UI state only. Commit evidence once per submitted attempt. Formula evidence should be attributed to the selected equation's canonical `masteryId`; never count the same canonical identity twice in one activity. Use the approved evidence classification in the Activity adapter contract: reject non-applicable/wrong-order picks without mastery evidence; incomplete/abandoned paths emit none; after target reachability, dependency-contributing equations receive success evidence and applicable-but-irrelevant extras receive failure evidence.

**Validator tests:** one-step target; multi-step chain; alternate valid route; SI/US active variant; wrong order; duplicate relation IDs, duplicate canonical mastery IDs, and unknown IDs; zero unknowns; multiple unknowns; non-isolatable equation; target already given; unreachable target; irrelevant extra branch; redundant equation; multiple targets; and proof that the validator does not depend on hidden numeric values.

### Equation-selection problem-generation contract — important coupling discovered

- `generateProblem` currently omits the `goalVar` returned by `generateAutonomousProblem` from its public object. Expose the target explicitly as an additive field; never infer it from array order.
- The current problem object exposes `givens: path.givens`, which includes constants that may be hidden from the learner by `statementGivens`. Expose the exact displayed input list as `visibleGivens` (or an equally explicit field) and make the equation-selection validator initialize from that field only. With the equation-selection profile's full-given policy, all required constants become visible; never assume `givens` always equals the displayed set.
- The same mastery callback currently controls both requested graph depth (`determineGraphDistance`) and cognitive fading (`pruneSolutionPath`). Zero mastery yields a one-hop path; using it to disable fading would defeat the required multi-step exercise. Do not fake mastery values as a workaround.
- Add an explicit generation profile that separates path depth from mastery/fading (for example, a requested/minimum hop depth and an independent fading policy). Preserve existing default behavior for ordinary generated problems.
- The current statement builder receives every non-faded solution target. With fading disabled, that would expose intermediate target variables as requested deliverables. Equation-selection must present only givens and the terminal goal; provide a terminal-only statement-goal policy rather than reusing the normal visible-step list.
- The normal statement builder also hides some constants from the givens when the mastery callback says they are already known. Equation-selection's initial prompt should explicitly show every required input/given (including constants required by candidate relations), because its validator must initialize from exactly what the learner is told. Add a generation-profile switch for full given presentation rather than inferring this from a fake mastery score.
- Keep the existing `options.mode` system-unit choice independent from a named exercise/generation profile. The profile should express path-depth requirements, fading policy, statement-goal presentation, and given visibility as separate concerns; avoid adding unrelated boolean flags with ambiguous interactions.
- Keep the generated system's numeric values and reference solution private to grading/diagnostics. The learner sees the generated givens and terminal target only.
- Test generation profiles for actual multi-step paths, no faded required relations, terminal-only statement text, explicit goal identity, and unchanged default problem-generation behavior.
- A requested minimum step depth is a real constraint, not a preference: retry generation within a bounded, documented draw budget and return a typed "no eligible path at requested depth" result if unavailable. Never silently downgrade an equation-selection exercise to a one-step problem. The Study setup can offer another selected topic or a lower-depth preset explicitly.

### Activity adapter, application-shell, and resume contract — source-audited

**Study setup and active-session UI contract**
- Top-level navigation becomes **Problems | Study | MCQ**. Study has a dedicated setup/resume view; active activities reuse the existing Problem/MCQ panels plus a new Equation Selection panel. Keep the shared Study progress/control bar outside the activity panels so it persists across transitions.
- Setup view shows a compact summary of current selected topic leaves and MCQ banks, one-tap recipe cards, and a 1–4 rounds control. Start is one action after scope/recipe/length are already selected. Advanced settings are one tap deeper and expose activity counts/ratios, fixed sequence vs mastery-informed ordering, MCQ block size, and activity-specific timer/feedback.
- Remember the last setup configuration separately from the active session. A paused session shows Resume and End; it must not be replaced by Start without explicit confirmation.
- Presets requiring an unavailable source are disabled with a concise reason rather than silently dropping that activity. If no topics are selected, Problem/Equation Selection recipes are unavailable; if no MCQ banks are selected, MCQ recipes are unavailable. The user can still start a single-domain recipe using the available scope.
- Active Study progress bar shows overall activity index/count and current activity type. Controls: Pause/Resume, Skip current activity, Finish session. Skip and Finish early use the non-punitive evidence rules; no hidden automatic advancement.
- The Problem panel's Generate Next control becomes Next Activity only while Study owns it; MCQ's per-block question progress remains visible beneath the shared session progress. Standalone controls/labels remain unchanged.
- Equation Selection panel: prompt with visible givens and terminal target; searchable/grouped candidate-equation list; ordered selected-equation tray; tap-to-add/remove and explicit Up/Down reorder controls (never drag-only); immediate typed applicability feedback; one-step undo; clear complete/incomplete/irrelevant status. Do not reveal the private reference path or numeric solution.
- Session summary groups native metrics into Problems, Equation Selection, and MCQ sections, reports skipped/unfinished activities and elapsed active time, and links to each mastery view. No single combined accuracy or mastery percentage.
- Accessibility: keyboard-operable equation add/remove/reorder, visible focus, labelled controls, status announcements for applicability/completion, and no interaction that depends only on color or drag gestures.

**Top-level UX integration**
- Add a third top-level **Study** mode while preserving direct **Problems** and **MCQ** modes. Study setup is additive; standalone entry points remain unchanged.
- `loadAppMode()` currently recognizes only `mcq` and falls back to `problems`; `applyAppMode()` also treats every non-MCQ mode as Problems. Add explicit Study-mode restore/setup/resume handling rather than letting the persisted `study` value fall through.
- The MCQ-bank dropdown is currently visible only in MCQ mode; it must be available during Study setup and locked/deferred during an active session. Topic selection is in the sidebar and needs the same active-session scope protection.
- `MASTERY_CHANGED_EVENT` currently routes sidebar refresh by the two-mode `appMode` branch. In Study mode route the refresh according to the active adapter's evidence domain (formula vs MCQ), or update both safely; do not accidentally refresh only formula mastery after an MCQ answer.
- The current shell has fixed `#view-problem` and `#view-mcq` panels. Problem rendering depends on fixed IDs inside `#view-problem`; MCQ rendering depends on `#view-mcq` and its internal `#mcq-stage`. Do not assume either renderer can currently mount into an arbitrary component root.
- Initial integration should let the orchestrator activate the existing panel appropriate to the current activity, while adding shared Study-mode setup/progress chrome. A later component-root refactor is not a prerequisite unless the fixed-panel approach proves insufficient.
- In Study mode, selected topics and selected MCQ banks are snapshotted into the plan. Changing global selections later must not mutate an already-started session.

**Linked lesson bundles**
- Support an optional bundle ID shared by related activities. In the **Recall → Choose → Apply** recipe, materialize one generated problem once; the queue references it as MCQ recall block → Equation Selection → numerical Problem. Equation Selection shows only the givens/terminal target; the following Problem activity mounts the same underlying problem instance for numerical work.
- Store the shared problem instance in the Study-specific problem-session namespace. Equation-selection picks/validator state stay in the Study adapter snapshot. This avoids regenerating a different physical scenario between recognition and application and preserves the private reference solution.
- Generate a linked bundle lazily when its first activity becomes current, then retain it in the Study problem-session namespace until the bundle's final linked activity completes. Queue entries store only bundle IDs/roles, not a pre-generated graph for every future round. This keeps one resumable active problem while supporting multiple rounds/bundles.
- Other recipes may use independent problem instances; sharing a bundle is an explicit recipe property, not an implicit assumption for every mixed session. Do not place the numeric solution in learner-facing equation-selection state.

**StudyPlan and scheduler contract — proposed concrete shape**
- `StudyPlan`: schema version, session ID, immutable scope snapshot (`topicIds`, `mcqBankIds`), recipe ID, rounds/session length, per-activity counts, MCQ block size, fixed/adaptive strategy, generation profile/difficulty settings (including minimum equation-step count for linked bundles), optional activity-specific timers/feedback, and deterministic seed.
- Use **recipe rounds** as the quick session-length unit initially (for example 1–4 rounds), rather than promise an inaccurate minute estimate across activities with very different durations. A round repeats the chosen recipe; display its activity makeup before Start. The user can customize counts/order one level deeper.
- Example editable recipes:
  - **Balanced Mix:** one Problem → one Equation Selection → one MCQ block (default block size 5).
  - **Recall → Choose → Apply:** one MCQ block → one Equation Selection → one Problem.
  - **Problem Focus / MCQ Focus / Equation Selection:** repeat only the selected activity type, respecting the selected scope.
- Fixed sequence is default. Adaptive mode may reorder only the materialized activity tokens allowed by the user's recipe/counts; it must not alter totals, starve an enabled activity, or override a fixed user sequence. Seeded scheduling is materialized once and persisted.
- For the first implementation, "adaptive" means a mastery-informed ordering computed once when the session queue is materialized, using the current mastery snapshot and the user's exact recipe quotas. It is not a live mid-session re-planner. This keeps refresh/resume deterministic and avoids silently changing the user's plan after results arrive. A later live-adaptive scheduler would require explicit persisted scheduler state and a separate design review.
- `StudySessionState`: plan snapshot, materialized queue with stable activity IDs/source IDs, cursor, current adapter snapshot, completed/skipped outcomes, status (`active|paused|ended`), and timestamps. The queue is authoritative on resume.
- Normalized activity result: `activityId`, `type`, `status`, `startedAt`, `completedAt`, `activeDurationMs`, and native metrics. Examples: problem steps answered/revealed; MCQ questions answered/correct; equation path complete/selected. Summary groups metrics by activity type and never averages across types.
- Skip/early-end semantics are explicit and non-punitive for untouched material. A problem's already submitted steps retain their existing evidence; untouched steps gain none. MCQ answers already selected retain their immediate MCQ evidence; unanswered items are ignored. Equation-selection provisional picks create no evidence until submitted. Early end preserves the partial summary and does not silently mark remaining activities complete.
- Session-wide pause preserves current activity and cursor. Resume starts paused; an explicit user action resumes. Finish-early ends the session with remaining queue items unattempted; it does not generate mastery penalties.

**Adapter lifecycle contract**
Each adapter should implement a narrow lifecycle, independent of the other activity engines:
- `prepare(planEntry, context) -> materializedActivity`: resolve stable source identities and content.
- `mount(materializedActivity, savedState, callbacks)`: render/restore the activity using its existing view.
- `snapshot() -> serializableState`: return only state needed to resume.
- `pause()`, `resume()`, and `dispose(reason)`: control activity-local resources without deciding the next activity.
- Callbacks: `onProgress(snapshot)`, `onComplete(result)`, and `onSkip(reason)`. Completion/skip must be idempotent at the adapter boundary; the orchestrator owns queue advancement.
- Normalized result fields: activity ID/type, terminal status (completed/skipped/abandoned), timestamps/active duration, and activity-native metrics. Keep metric dimensions distinct by activity type; never average their scores into one synthetic mastery/accuracy value.

**Problem adapter**
- Reuse the existing generated problem and `problem_session.js` persistence. The problem view is tied to fixed DOM IDs and emits `bsme:problem-session-changed` on input/answer/reveal changes; the app currently persists the active problem in response.
- The existing problem-session module uses one fixed key, `bsme.currentProblemSession`. Reuse its versioned serialization/validation but add a namespace/key parameter; keep the current key as the standalone default and use a separate Study key. This prevents Study generation from overwriting a partially completed standalone problem.
- The problem-session change event listener must persist to the key for the active app context. On mode switches, load the corresponding standalone or Study problem into the shared fixed problem view; the Study restore path resolves the topic from the plan snapshot, not global selection.
- Add a key/namespace parameter to `saveProblemSession`, `loadProblemSession`, `restoreProblemSession`, and `clearProblemSession`, retaining `PROBLEM_SESSION_STORAGE_KEY` as the default for all existing callers. Regression tests must prove Study save/restore/clear never alters the standalone key and the legacy no-argument API remains unchanged.
- Source audit confirms the current signatures are `saveProblemSession(topicId, problem, storage)`, `loadProblemSession(storage)`, `restoreProblemSession(topics, selectedTopicIds, storage)`, and `clearProblemSession(storage)`. Add the optional storage-key/namespace after the existing `storage` argument to preserve every existing caller; default to `PROBLEM_SESSION_STORAGE_KEY`, and use a distinct Study key.
- The current `app.js` persistence listener saves the problem only when `appMode === "problems"`. Study mode must extend that path for an active ProblemActivity; otherwise mixed-session answer progress will not persist. Resume must load the topic/problem referenced by the immutable session plan, not regenerate from the mutable global selection.
- `getSelectedTopics()` also reconfigures the active formula-mastery material pool from global `selectedTopicIds`. A running Study session must configure the pool from its snapshotted topic scope and prevent global selection changes from mutating the active session's pool/queue. Disable or defer topic/bank selector changes during an active session; when leaving/ending Study mode, restore the standalone selected-scope pool.
- The Study session plan is the authority for source IDs. Do not use the current global selection as a substitute when restoring an activity. Missing plan sources require explicit recovery.
- Switching from Study to standalone Problems/MCQ should pause and checkpoint the Study session, not silently abandon it or let its activity keep running. Returning to Study offers Resume / End; Resume restores the plan's material pool and exact cursor.
- A paused Study plan remains immutable even if the user changes standalone topic/bank selections for future sessions. When outside Study, configure the standalone material pool from the current global selection; on resume, restore the paused plan's pool. Starting a new Study session while one is paused/active requires an explicit replace/end decision rather than overwriting it.
- A browser reload with a persisted Study app mode should restore the Study setup/resume screen, not generate a fresh problem. A reload while another mode is persisted must still preserve the paused Study session for later return.
- Completion can be derived from every non-faded solution step having `isAnswered` true. Revealing a solution step is currently an answered/failed mastery event, so the activity may complete with a reveal; this must remain explicit in the result metrics.
- Skipping or abandoning a problem must not synthesize failures for untouched steps. Existing generation/refresh/skip behavior must remain free of mastery work.
- The current Generate Next Problem button is app-owned and always generates a new problem. In Study mode its action must be intercepted through an explicit callback/adapter contract to advance the session, while standalone Problems mode keeps its existing behavior.
- Persist the current problem using its existing session record and link it to the current Study activity ID in the orchestrator envelope. Do not duplicate the full problem graph in the Study queue.

**MCQ block adapter**
- Use Study Mode only for initial mixed sessions; preserve Exam Mode as standalone.
- The current MCQ view already accepts supplied materialized items via `startNewMcqBatch(customItems)`, but it has no completion callback and always enters the standalone summary. Add an explicit mixed-session completion hook; do not intercept DOM or infer completion from rendered text.
- Source audit confirms `startNewMcqBatch(customItems)` resets index, answers, timed-out items, pause state, and timer; `renderMcqSets()` resets the module to setup; and `finishSession()` always switches to the standalone summary. Mixed mode therefore needs a dedicated entry/resume API plus an explicit completion callback that bypasses summary only for mixed blocks.
- `mcq_view.js` keeps phase, mode, items, index, answers, timeout set, and pause state private. Expose a deliberate serializable snapshot/restore contract for mixed blocks; do not inspect DOM or rely on rendered state.
- `mcq_timer.js` currently calculates elapsed time as wall-clock `Date.now() - sessionStartMs`, so paused time is included. Its countdown pauses, but elapsed time does not. Add active-time snapshot/restore with pause exclusion and remaining-countdown restoration.
- `buildSessionItems()` applies option shuffling/subset selection, then retains only displayed option text and answer letter. It discards the original option-index projection. Extend the materialized item with the selected original indices in display order and a stable source fingerprint; reconstruct from the bank without reshuffling and reject changed source content on resume.
- MCQ Study records question mastery immediately when an option is selected, while advancing/finishing is a separate user action. A block adapter must preserve this timing and must not record a second attempt when restoring an answered question.
- MCQ block snapshots must also include current index, answer map, timed-out question IDs, countdown remaining seconds/lock state, elapsed block time, and pause state. On restore, begin paused; resuming restarts the current question countdown from its saved remaining seconds rather than resetting to the full configured duration.
- The current `mcq_timer.js` exposes remaining seconds and lock state but its elapsed value is only finalized at `finishSession()`. Add a serializable timer snapshot/restore contract (including elapsed offset) for mixed blocks; do not count time spent paused/outside Study as active block time.
- Study session chrome should own pause/resume. The MCQ toolbar's internal pause control must delegate to the orchestrator (or be suppressed in mixed mode) so two independent pause states cannot diverge. Standalone MCQ retains its current internal pause behavior.
- A short block is one activity. On its final Next/Finish action, the adapter returns a normalized block result to the orchestrator without trapping the student in the standalone summary. Standalone completion continues to render the existing summary/retry workflow.
- Materialized MCQ items currently include shuffled option text and the correct letter. For compact resume, persist stable `setId/questionId` references plus the displayed option-index projection (selected original option indices and their display order, since some banks sample subsets rather than merely permuting all options) and answer/progress state, then reconstruct question content from repository/IndexedDB banks. Persist a stable source fingerprint for each question so an overwritten bank or changed repository item is detected rather than silently substituted. Do not copy entire custom banks into the Study session.
- If a referenced custom bank/question is deleted or unavailable on resume, preserve the session record and present an explicit unavailable-activity recovery choice; do not silently discard the queue or fabricate question content.
- Current MCQ mastery append events have generated device/revision IDs but no caller-supplied idempotency key. A crash between mastery recording and session checkpoint can cause a duplicate or lost attempt on recovery. Before promising exactly-once resume, add a stable attempt event ID (derived from session/activity/question identity) and deduplicate it in the MCQ event store. Keep ordinary standalone attempts working with generated IDs.

**Equation-selection adapter**
- Use the same generated problem's topic, physical system, givens, goal variable, and solver relation projection. The goal must be explicit in the materialized activity; do not infer it from array ordering.
- The adapter owns the ordered selected equation IDs and current known-variable set; the validator is a pure graph/algebra function and has no DOM or mastery side effects.
- Separate local applicability feedback from final evidence emission. A learner may reorder/remove selections while constructing a path; do not create repeated mastery attempts for every UI toggle. Commit evidence once per submitted/completed attempt using a stable activity/attempt identity.
- Accept any complete valid dependency path; reject unknown/duplicate/non-applicable/redundant/irrelevant equations and incomplete paths. Candidate relations are solver-capable relations for the generated topic/system; derivation-only canonical equations remain excluded until separately justified.
- **Recommended per-formula evidence classification:** while constructing a path, non-applicable/wrong-order choices are rejected with immediate feedback and are not mastery events; the learner can reorder and retry. Do not emit formula evidence for an incomplete/abandoned path. Once the target is reached, reverse dependency closure identifies the selected equations that actually contribute: contributing equations receive success evidence, while selected applicable-but-irrelevant extras receive failure evidence. A correction/resubmission is a new attempt with a new event ID. This separates formula recognition from ordering mistakes and avoids penalizing untouched/unfinished work.
- Keep this policy as the implementation default unless test design reveals a contradiction. Test wrong-order correction (no false formula penalty), valid alternate paths, irrelevant extras (failure only for the irrelevant relation), incomplete/abandoned paths (no formula evidence), and corrected resubmissions (new idempotent attempt). This classification is governed by the approved fractional policy: contributing formula evidence and its work/decay exposure use `phi(-2)`.

**Study session persistence and recovery**
- Use a dedicated versioned `localStorage` envelope, separate from the existing problem session and MCQ bank IndexedDB. It stores a frozen plan snapshot, materialized queue/order, cursor, activity statuses/outcomes, current activity ID, adapter snapshot, and checkpoint timestamp.
- Materialize the queue once at session start and persist it. Do not reshuffle/recompute it after refresh. Store a reproducible seed for diagnostics, but the persisted queue is authoritative.
- MCQ resume stores IDs and the displayed option-index projection rather than bank contents. Problem resume links to the Study-namespaced problem-session record. Equation-selection resume stores selected IDs/order and validator progress, not numeric solution values.
- Restore an interrupted session as paused and require an explicit Resume / End choice. Timer state should restore without silently counting wall-clock time as mastery exposure. Elapsed-time accounting may use timestamps, but the mastery work clock remains learner-activity-based.
- A corrupt/unsupported session envelope must be preserved for diagnostics or safely quarantined; never silently overwrite it with a fresh session. Provide an explicit discard/restart path.
- If a referenced Study problem-session record is missing, corrupt, or no longer resolvable to its snapshotted topic, do not silently generate a different problem for the same bundle ID. Preserve the session and offer explicit recovery: restart that bundle with a new ID, skip the linked activities, or end the session. A new random problem is never presented as if it were the original.
- If localStorage is unavailable, quota-exceeded, or a checkpoint write fails, do not silently claim the session is resumable. Before Start, either block resumable Study startup with a clear storage error or offer an explicitly labeled non-resumable session. During an active session, checkpoint failure must surface immediately and preserve the last known good snapshot; never overwrite it with partial/corrupt state.
- Plan scopes are immutable snapshots. Missing source material should produce a recoverable unavailable activity, not a silently mutated plan.
- Persist at meaningful state transitions and answer checkpoints. For any evidence-bearing activity that can be replayed after interruption, use idempotent evidence event IDs so persistence ordering cannot duplicate or lose evidence.
- For every evidence-bearing action, checkpoint a pending evidence event (stable ID + payload) before applying mastery; apply it through the idempotent API; then mark it applied in the activity snapshot. On restore, replay pending events with the same IDs. Completion result and cursor advancement should be one atomic session-envelope write; duplicate adapter completion callbacks are ignored by activity ID.

### CI-003 implementation phase map (authorized; implementation sequencing and exit gates)

| Phase | Deliverable | Dependencies | Exit gate |
|---|---|---|---|
| 1. Equation exercise core | Generation profile, public terminal goal, terminal-only prompt, pure alternate-path validator | Topic/problem generator contracts | Targeted graph/generation tests prove minimum depth, no fading, exact visible givens, alternate valid paths |
| 2. Weighted mastery | Named equation-selection evidence API, phi(-2) success/failure mass and work exposure, source attribution, idempotency | Approved policy (complete) | Targeted mastery/replica/import tests prove weighted evidence, work clock, dedupe, v5 compatibility |
| 3. Session core | Pure plan/recipe materializer, seeded queue, cursor transitions, versioned persistence/recovery | Adapter/result contracts | Deterministic scheduler, exact quotas, pause/resume/skip/early-end, corrupt/missing state tests |
| 4. Activity adapters | Problem namespace + bundle reuse; MCQ block callback/state restore/fingerprints; equation-selection state adapter | Phases 1–3 interfaces | Adapter lifecycle, exactly-once completion/evidence, no standalone regressions |
| 5. Study shell and UX | Third Study mode, setup/presets/rounds, progress/transition/summary, selector/pool scope management | Phase 4 adapters | Mobile/keyboard acceptance, few-tap setup, correct mode restore, separate mastery summaries |
| 6. Integration hardening | Cross-activity resume, deleted-source recovery, full standalone regression, docs alignment | Phase 5 | Full repository audit on exact PR head; then normal PR/main verification protocol |

**Parallelization opportunity:** Phase 1 equation graph/generation work, Phase 3 pure scheduler/state work, and Phase 2 mastery work can be isolated on separate branches now that the exposure policy is decided. Phase 4 adapters can be split by MCQ vs problem/equation files; avoid concurrent edits to `app.js`/shared shell. Phase 5 integrates after adapter contracts stabilize. Each PR gets its own final full verification; independent PR verifications may run concurrently, and merges follow the documented exact-head green rule.

**Design exit additions**
- Prove exactly-once or explicitly documented at-most-once evidence behavior across refresh/crash boundaries for MCQ and equation-selection activities.
- Test that standalone Problems/MCQ/Exam flows are unchanged, mixed MCQ completion returns to Study scheduler exactly once, and missing/deleted source recovery preserves the session queue.
- Regression-test the settled problem completion/reveal/skip semantics and equation-selection partial-path evidence classification during implementation.

### Weighted formula-mastery integration — design note

- Preserve existing direct problem attempts at weight 1.
- Add a named, explicit weighted-attempt API for equation-selection evidence; do not expose arbitrary weights to unrelated callers.
- The user-approved evidence factor is `phi(-2)` from `src/mastery/constants.js` (approximately `0.3819660112501051`); reference the symbolic helper rather than hardcoding the decimal. Apply it to both success and failure evidence. Each formula event increments the raw attempt/source counters once while adding fractional Beta evidence. The approved material-work multiplier is `phi(-2)`, matching the evidence factor.
- The proposed API is a named `recordEquationSelectionAttempt(target, success, { eventId })` wrapper with policy-owned weights, not a public arbitrary-weight argument. Its internal work multiplier is `phi(-2)`; direct numerical problem-solving remains weight 1.
- The existing MCQ append path already stores event IDs in its per-device event list; extend its API to accept a caller-supplied stable idempotency ID and return without appending when that ID already exists. Use a device-scoped ID derived from session/activity/question so refresh retries are safe; standalone calls continue generating IDs automatically.
- Formula mastery is aggregate-counter based rather than event-log based. For equation-selection and resumable Study problem attempts, add an optional per-record processed-event-ID ledger in the device replica, check it before advancing the work clock, and preserve it through replica export/import. Session state is local-only, so device-scoped IDs avoid cross-device session collisions. Keep the ledger additive for older v5 snapshots and validate its shape.
- The current taxonomy test asserts an exact key set for the legacy flat `readMasteryStore()` record (`attempts/failures/lastWork/partialAttempts/successes`). Preserve that compatibility projection: keep event IDs and equation-selection source counters in the v5 replica records, expose source totals through `getMasteryDetails`, and do not add them to the legacy flat record unless the test/contract is deliberately revised.
- Do not deduplicate by activity ID alone if the same formula can be attempted more than once within a single activity; include a submission-attempt identity and canonical formula key in the event ID. A retry after correction is a new attempt; a refresh replay of the same submitted attempt reuses the original ID.
- The approved evidence fraction also determines its material-work exposure fraction: `phi(-2)` for equation-selection; direct problem-solving exposure remains `1`.
- Keep raw equation-selection attempt/success/failure counters as optional source-attribution fields on canonical formula records; normalize absent fields to zero for older v5 replica snapshots and preserve cross-device idempotence.
- Keep MCQ evidence in its existing independent store.
- Before implementation, verify replica validation, legacy migration, export/import compatibility, and aggregation tests. Both the evidence and work-exposure factors are approved as `phi(-2)`. 
- Add focused regression cases: old v5 payloads without new optional metadata still import; new source counters/event IDs survive v5 round-trip; duplicate formula event IDs do not increment attempts/evidence or advance work; duplicate MCQ event IDs do not append or increment device revision; direct problem attempts retain weight 1; equation-selection successes and failures each add exactly `phi(-2)` evidence; and the chosen exposure factor advances the work clock exactly once. Preserve the legacy flat-record exact-key assertion by keeping new metadata in replica records and the details projection.

## In progress

- **CI-009 — Test-throughput optimization.** User approved recommendation A: PR updates run targeted tests; full `npm run audit` runs on `main` pushes and via explicit blank-input `workflow_dispatch` against the final exact PR head. Implement this policy with safeguards, then add per-file/per-test timing and benchmark balanced Node test shards across multiple runners. Preserve every test, assertion, audit, and process isolation. PR #87 `ci/test-throughput-optimization` was squash-merged as `dd12dd23fc09123e0eba19f7f11329ccc1a1117b` after exact-head full run #46449743992 passed. Targeted CI #46443624568 passed; the exact-head full run #46449743992 is currently running, with checkout-SHA verification green. Timing instrumentation uses Node 24's per-file `test:summary` and per-test `test:complete` events. Preliminary source audit: the 319 s full run is dominated by tests; cleanup/registry generation and duplicate/dead-code audits contribute only a few seconds. Five recent full-suite samples range from 220.25 s to 336.07 s (median 245.79 s), so baseline variance is high and a single before/after sample is insufficient. The public `ubuntu-latest` runner is 4 vCPU/16 GB; Node 24's default outer runner can execute 3 test-file processes while `derivation_matrix_test.js` itself spawns 4 worker threads, creating likely CPU oversubscription. `run_test.js` (73.6 KB) and `powerplant_design_topics_test.js` (44.2 KB) are large candidates, but per-file timing must confirm. Node 24 supports `--test-shard`; balance shards only after measured durations. Exact-head full verification #46449743992 passed on PR #87 head `1df0e6491436bc8843fe6ee3d262a51b39e2c817`: 754 passed / 0 failed in 225.60 s; duplicate and dead-code audits passed. Timing shows `test/derivation_matrix_test.js` alone takes 225.38 s (1 test), while the next slowest files are `unit_catalog_test.js` 18.25 s (29 tests), `run_test.js` 16.76 s (234 tests), and `ctx_test.js` 3.38 s. Thus the matrix is the clear wall-clock bottleneck; `run_test.js` and `powerplant_design_topics_test.js` are not the leading bottlenecks (`powerplant_design_topics_test.js` was 0.53 s). Main post-merge full verification #46450815564 and deployment #46450815283 are running. PR #89 `ci/distributed-derivation-matrix` is ready for review after targeted CI #46452547940 passed on head `57517a4ec80547abbc1aee1f1a9ef3f803c25d9d`; exact-head distributed full verification #46452750091 is queued. First targeted run #46451897684 inadvertently selected the full matrix file on synchronize (225 s), revealing a workflow mapping issue; corrected in commit `57517a4ec80547abbc1aee1f1a9ef3f803c25d9d` so matrix-file changes target the fast hygiene/partition contract tests instead. Updated targeted run #46452547940 is pending behind the prior run. The implementation assigns each topic to exactly one of eight shards, runs all remaining tests and audits in the `rest` job, and retains a single `full` aggregator check. It adds tests for partition completeness and file include/exclude semantics. Main post-merge run #46450815564 passed; deployment #46450815283 passed. PR #88's syntax fix commit `9455fee5d78f27fad86962d3dd03e4073401ee3d` passed targeted and full CI #46450524951. Next: validate PR #89 targeted tests, mark ready for exact-head full verification, inspect all eight shard durations/case totals, and compare with the 225.60 s baseline. Do not merge until all shards, rest tests, audits, and exact-head verification are green.
- **CI-003 — Unified study experience implementation.** Design decisions and architecture are complete enough to begin phased implementation. The user authorized proceeding and approved `phi(-2)` for both equation-selection evidence and associated work/decay exposure. Active isolated branches: Phase 1 `feat/study-equation-exercise` (draft PR #83; latest CI #748 queued after replacing the bad fixture with a known non-invertible algebra case and excluding non-assessable/derivation-only candidates); Phase 2 `feat/study-weighted-mastery` (draft PR #84; latest CI #741 pending after encapsulating the fixed policy and preserving source metadata across ancestor/legacy writes; #739 still in progress on an earlier head); Phase 3 `feat/study-session-core` (draft PR #85; #736 targeted tests passed; #744 in progress after linear-time queue validation, contiguous linked groups, and final-callback idempotency hardening). All branches start from main `3aa4c50116dbe08563d9302ef9e932da62f39b88`; keep file ownership isolated and run only targeted tests during iteration. Phase 1 PR #83 commit `2174e316703adcaf7b1df6f506b82a929ccbf862`: targeted + full CI #46440757927 green (**764 passed / 0 failed, 245.79 s**); review thread #611404 resolved. Phase 2 PR #84 commit `3d7213e49b11968e8ca86845f9c63ca8f8e2131f`: legacy-v5 compatibility regression added; targeted + full CI #46440864700 green (**757 passed / 0 failed, 336.07 s**); review thread #611407 resolved. Phase 3 PR #85 commit `3189703c42b207482ec4cd949f2854e679c1af21`: generation-profile and queue/recipe integrity validation plus tampering tests added; targeted + full CI #46441112192 green (**765 passed / 0 failed, 243.52 s**); review threads #611409 resolved. All three exact heads are fully verified and all review threads are resolved; PRs remain draft pending final readiness/integration cadence. Phase 4 independent primitives are underway: PR #86 `feat/study-problem-session-namespace` head `10bfddc32aecb9c96b69210d603c50a3eabae332` (targeted CI #46442560347 green; full skipped while draft); PR #88 `feat/study-mcq-option-projection` head `733e3d992911c26e5b4aff9cfa2d5ab80e764121` (targeted CI #46444120193 running; full skipped while draft).

## Ready / next

- **CI-004 — Whole-app performance program.** Start only after CI-003 implementation and integration reach its exit criteria. Use profiling and browser/mobile measurements, not assumption-driven cleanup.

- **CI-005 — Quiz-bee material.** Deferred to verification-only idle windows; do not displace CI-003 or CI-004.

## Waiting / verifying

_No outstanding verification from PR #82; its post-merge main verification and deployment are both green._

## Blocked




## Done

- **CI-009 policy decision (2026-11-30).** User approved recommendation A: targeted tests on each PR update; full verification on main pushes and an explicit blank-input workflow dispatch against the final exact PR head. This preserves the full final gate while avoiding repeated full runs on intermediate commits.

- **CI-003 weighted mastery policy decision (2026-11-30).** User approved the recommendation to apply `phi(-2) = 1 / phi(2) ≈ 0.38196601125` to both equation-selection evidence mass and material-work exposure. The named equation-selection mastery API owns this policy; apply the factor to both success and failure evidence, and to the corresponding work/decay exposure. Keep activity type visible in evidence/audit records; direct numerical problem-solving evidence remains weight 1. Use the symbolic helper from `src/mastery/constants.js`, not a duplicated decimal.
- **Inbox response and communication rules (2026-11-30).** User designated the inbox as the place to answer Blocked questions, requested that project communications be routed to `conversation.md`/`TASKS.md` rather than chat, and changed `QUEUE: SYNC` handling to switch immediately after the current micro-task. These rules are now active; processed inbox lines were removed.
- **Inbox maintenance rules (2026-11-30).** Added routine conversation-archive condensation/aggregation and clean-inbox completion handling. Removed both completed instructions from the intake area and preserved them as permanent process rules.
- **CI-002 — Complete integration, full-repository audit, and documentation alignment.** PR #82 merge commit `359f282ba4faa851f7314dcff9760a22e61b23d9` passed post-merge main full verification #46415407912 (753 passed / 0 failed in 318.97 s; duplicate scan and dead-code audit succeeded) and Pages deployment #46415409219 succeeded.
- **CI-001 — Audit retained unmerged/unproven branches.** Current main has no open PRs. `feat/alien-factor-exclusions` is fully behind main (0 unique commits); `feat/constant-parameter-classification` has no unique constants-registry/docs deliverable (those blobs are already on main; remaining branch differences are stale generator/test ancestry); `perf/reproducible-baseline-benchmarks` has its benchmark deliverables already integrated through PR #76/#81; `refactor/shafting-canonical-si` has its ASME shaft system already on main and its test file is an older subset of main's stronger contract coverage. None should be revived or merged. Preserve refs until safe branch cleanup is available.
- **CI-006 — Establish application CPU baselines.** PR #81 merged as `31496e2f33179052b74e71154bb35f89dfcaeb4b`; exact-head targeted/full and performance workflows passed.
- **CI-007 — MCQ batch mastery snapshot optimization.** PR #82 merged as `359f282ba4faa851f7314dcff9760a22e61b23d9`. On the 56-bank / 1,855-question synthetic benchmark, batch selection improved from ~2,081 ms to ~3.45 ms; combined all-bank summary from ~2,143 ms to ~1.63 ms. Exact-head targeted/full verification and performance workflow passed before merge.
- **CI-008 — Test-suite throughput research (2026-11-30).** Latest successful full run #46433379934: 763 passed / 0 failed; tests consumed 302.02 s of a 5m14s job. `npm ci` took ~0.63 s; duplicate/dead-code audits plus redundant registry generation took ~2.6 s, so the test suite is the dominant cost. Current public `ubuntu-latest` runner has 4 CPUs/16 GB; Node 24's CLI defaults to `availableParallelism() - 1` test-file workers (3 here), with process isolation. Recent sample: 9 cancelled of 12 workflow runs; six cancelled full-verification steps had already consumed a combined 345 s. The workflow currently runs both targeted and full jobs on PR `synchronize`, then workflow-level `cancel-in-progress: true` cancels earlier commits. Large suites include `test/run_test.js` (73.6 KB; repeated all-topic validation/generation/derivation loops) and `test/powerplant_design_topics_test.js` (44.2 KB). Recommended next: add per-file/per-test timing via Node `test:summary`/`test:complete` reporter events; use Node 24 `--test-shard` across multiple runners with measured balanced file groups; split the monolithic suite only if timings show it dominates. Preserve process isolation, all 763 tests, and all audits. Cached `npm ci` and static audits are not worthwhile first targets.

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

Treat that commit subject as an explicit signal to re-read the latest task board and switch to its updated tasks immediately after finishing the current micro-task at hand. Do not wait for a later work-cycle boundary. Also inspect the task board at the start of each resumed work session, even if that subject was not used.

**Execution limitation:** GitHub commits do not independently wake or notify this chat agent. I can inspect and act on the commit when a conversation/work cycle is active; I cannot promise continuous background polling or immediate reaction between turns. The signal makes the intended handoff unambiguous once the next work cycle begins.


## Blocking-question commit convention

Whenever a decision genuinely requires user input, add or update its entry under **Blocked** and commit the task-board change with this exact subject format:

`QUESTION: <TASK-ID> — <short decision>`

Use the same prefix and task ID for every blocking-question commit. The corresponding `conversation.md` entry must contain the evidence, alternatives, consequences, recommendation, and link to the task-board question. Do not use this convention for ordinary progress or queue refreshes (`QUEUE: SYNC` remains reserved for user-submitted task-board updates).

## Conversation continuity rule

All substantive progress reports, findings, decisions, handoffs, and engineering-session messages are recorded in `conversation.md` on this branch; task intake, priorities, statuses, and blockers remain in `TASKS.md`. The user wants concise, minimal chat updates so active work remains visible and the conversation stays active. Use chat only for brief keepalive pointers and to tell the user when a blocking question has been committed; never substitute chat history for the durable project record or flood the chat with per-microtask narration. Do not voluntarily close an active work cycle while actionable repository work remains. When no safe action can proceed without user input, record the blocker in **Blocked**, continue independent work, and wait for the next user interaction. GitHub commits cannot run or wake this chat agent between active conversation turns.
