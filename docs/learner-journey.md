# Learner journey and experience contract

**Status:** Active product-design contract. The normative learning requirements remain in [Learning Design](learning-design.md); shared visual and interaction requirements remain in [Interface System](interface-system.md). This document maps the learner's end-to-end journey and identifies implementation gaps; it does not replace those authorities.

## Product question

At each point, the learner should be able to answer: **What should I do now, why is it appropriate, and what will I learn or demonstrate by doing it?**

The application is a learning environment, not an administration console. Curriculum structure, activity types, assessment configuration, persistence, and analytics are implementation concepts that must be translated into learner-meaningful choices and feedback.

## Journey map and current implementation

| Stage | Learner goal | Current surface / source | Required product behavior | Audit disposition |
|---|---|---|---|---|
| Enter | Understand where to begin | App shell, Study launcher | One clear primary learning action, understandable purpose, and accessible routes to curriculum and review | Audit shell and landing state; don't add a second dashboard |
| Scope | Choose relevant engineering knowledge | Curriculum tree with progressive subject/category disclosure and evidence-help disclosure | Keep the initial scope view compact; expand only the hierarchy the learner chooses; explain mastery estimates, MCQ presentation-only counts, and unassessed states | **Improved in PR #947:** removed hard-coded default expansion of Machine Design and PIPE-CNS; keyboard expand/collapse and evidence explanation are covered. Real learner discoverability remains unvalidated |
| Choose activity | Understand what each activity asks them to do | Shared `study_activity_definitions.ts`, activities selector, Study/Test session-mode control | Explain learning task, response mode, scope, and meaningful difference between Study and Test | **Implemented in PR #947:** shared activity definitions, learner-facing descriptions, accessible detail links, and explicit Study/Test mode rules |
| Prepare | Understand planned workload | Session quota and optional test timer | State question count, selected activity types, scope, and test-only time constraint before launch | **Implemented in PR #947:** one shared question count, selected activities/scope, and optional Test-only timer are explained before launch |
| Participate | Focus on the current engineering task | Activity workspace and session bar | Keep the task primary; expose progress, skip/end controls, and feedback at the moment they are relevant | **Covered in PR #947:** browser journeys exercise all four activities, desktop/mobile interactions, automatic interruption restore, and a forced preparation failure followed by successful retry without consuming the question slot |
| End / timeout | Understand why work stopped | Canonical StudySession endReason | Distinguish completed, ended early, and timed out without grading unanswered work as incorrect | **Corrected in PR #947:** summary now distinguishes early end, timeout, and planned completion; broader journey audit remains open |
| Review | Understand what happened | Study summary and MCQ summary | Separate presented, attempted, completed, skipped, abandoned, and scored evidence; show only supported metrics | Audit summary projections and labels |
| Continue | Know a useful next step | Study session summary and return navigation | Offer a contextually justified next action while preserving learner agency | **Implemented in PR #947:** completion, early end, and timeout each receive process-based next-step guidance; no unsupported mastery recommendations |
| Revisit | Interpret progress over time | Mastery tree, MCQ bank evidence, Data | Explain evidence source, denominator, assessment status, and limitations | MCQ bank evidence is shown as `Encountered` activity history, not a pure presentation-only count; no bank-level aggregate mastery percentage or bar is displayed. Wider longitudinal evidence remains open |

## Session-summary next step

The summary distinguishes completion, early end, and Test timeout, then provides a next action based only on the persisted lifecycle and presented count:

- **Completed:** review the outcomes, then choose what to practice next.
- **Ended early:** if planned activities remain unpresented, state how many and offer a return to activity setup to continue or adjust the plan; otherwise ask the learner to review outcomes before choosing what to do next.
- **Test timeout:** direct the learner to review completed answers separately from unanswered items before setting up another Test.

These are process/navigation recommendations, not mastery recommendations. Unanswered work is never described as incorrect, and the next-step copy does not infer competence from exposure or completion.
## Activity choice contract

`src/ui/study_activity_definitions.ts` is the single typed source for activity names, learner-facing descriptions, and scope. The sidebar selector and session launcher consume the same definitions so labels and explanations cannot drift.

| Activity | What the learner does | Scope source |
|---|---|---|
| Problem solving | Solve a generated engineering problem using the selected curriculum topics. | Selected curriculum topics |
| MCQ Review | Review questions from the selected question banks. | Selected MCQ banks |
| Equation Identification | Choose governing equations and build a valid solution path. | Selected curriculum topics |
| Unit Conversion | Practice registered engineering units and conversions. | Registered unit catalogue; no topic/bank selection |

Study mode supports all selected activities for practice, with one shared question count and learner-paced progression. Test mode supports Problem solving and MCQ Review only; its total time limit is optional. Study-only activity selections remain saved for the next Study session.

Each activity choice is a full-width, wrapping checkbox row. Its explanatory text is associated with the control using `aria-describedby`. The Study/Test mode group is similarly associated with its mode explanation. The layout must remain readable at narrow viewports without horizontal overflow or clipped detail text. The selector also updates a polite live scope note as choices change: topic-based activities map to selected curriculum topics, MCQ Review maps to selected question banks, and Unit Conversion maps to the registered engineering unit catalogue.


## Interruption, pause, and resume semantics

The product's pause/resume contract is interruption restoration, not a separate manual pause button. `restoreStudySession(...)` normalizes a persisted non-ended session to `paused`; when Study is entered, `resumeStudySessionFromStorage()` resumes the same immutable plan and current activity automatically. There is no resume-confirmation interstitial or `.study-resume-button`. For Test, the absolute deadline is checked before resume; if it elapsed while the learner was away, the session expires instead of gaining extra time.

`scripts/verify_study_persistence_browser.js` exercises reload restoration and asserts the session returns to `active`, the session bar is visible, and no resume button appears. The real-browser journey suite covers problem, MCQ, equation identification, and unit conversion restoration. Core session tests separately cover the pause/resume transitions. A manual pause control is intentionally not part of the current contract; adding one would require a deliberate Test-timer policy.

## Activity preparation failure and recovery

Preparation failure must not consume a queue slot, mark the activity as presented, or silently grade it. The learner sees a specific recoverable error and can retry the same current activity; failures are bounded, and after the retry limit the UI removes Retry while preserving the remaining queue and offering the existing session-end path.

**Covered in PR #947:** the new browser journey aborts the selected topic module's first load, verifies the error state and unchanged cursor/presentation state, removes the fault, retries, and confirms the same question slot loads successfully. Unit tests cover the retry limit and error-view behavior. The launcher-level unexpected-error path now routes its `Retry activity` action back to the current activity rather than the launcher.

## Curriculum tree progressive disclosure

The application previously initialized the topic tree with `Machine Design` and `PIPE-CNS` hard-coded as expanded subjects. That made the first view depend on two fixed subject IDs and exposed deep labels before the learner had chosen a scope. The application now uses the tree's generic collapsed default: all subject branches start closed, and learners expand/collapse branches with the keyboard or pointer. The topic-tree model already tests the generic collapsed default and ArrowRight/ArrowLeft behavior; the browser journey now verifies those behaviors in the production sidebar.

This reduces initial hierarchy density without changing topic taxonomy, selection semantics, mastery ordering, or the 292px desktop sidebar. The sidebar is intentionally collapsed for the Study summary and active learning workspace. A narrower fixed sidebar was not introduced because it would further reduce label width. The remaining question is not whether the tree can disclose progressively, but whether learners can find their intended topic efficiently; that requires task-based usability evidence rather than another taxonomy redesign inferred from one screenshot.

## Evidence semantics

Use only distinctions represented by the underlying data model. In particular:

- **Not assessed** means no qualifying assessment evidence exists for the relevant scope. It does not mean zero competence.
- **Presented** means an activity was shown to the learner. It does not establish an attempt or outcome.
- **Attempted** requires recorded response/interaction evidence; presentation alone is insufficient.
- **Completed** means the activity lifecycle recorded a completed outcome. It is not automatically a correct response, independent performance, retention, or transfer.
- **Correct / score** may be shown only when the activity records valid scoring evidence under its own assessment contract.
- **Independent performance, delayed retention, and transfer** require their own supported evidence and must not be inferred from immediate completion or a mastery display.

Do not collapse these states into a single progress percentage or imply that an unassessed denominator is a deficit.

## Session outcome semantics

The canonical `StudySessionState.endReason` distinguishes:
- `completed`: the planned queue reached its terminal state;
- `finished-early`: the learner ended the session before the planned queue was exhausted;
- `test-timeout`: the test deadline ended the session.

The summary is a projection of this canonical state and its outcomes. It must never describe `finished-early` as complete. It must not change persisted outcomes to make the presentation look more successful. Unanswered work is not graded as incorrect. Counts describe recorded outcomes and presented work, not competence.

## Interface principles

1. Put the active learning task and its immediate purpose ahead of internal taxonomy and configuration.
2. Keep curriculum discoverable, but progressively disclose hierarchy and move scope selection into a context appropriate to the task.
3. Preserve independent concepts: curriculum scope, selected activity types, Study/Test launch mode, and session settings are not interchangeable.
4. Use one coherent navigation model across Study, MCQ Review, Curriculum, Topics, and Data; preserve existing destinations unless a real learner task proves the information architecture should change.
5. Keep content readable at desktop and narrow viewport widths. Avoid fixed proportions that compress labels or leave the task surface unusably narrow.
6. Make summary and progress states explainable, actionable, and faithful to their evidence.
7. Maintain keyboard, touch, screen-reader, theme, reduced-motion, and 320px viewport support.

## Audit method and acceptance

For each journey stage, inspect the rendered interface, controller/state transitions, canonical data, and tests. Record the learner goal, actual route and transitions, canonical source/evidence semantics, accessibility and responsive behavior, existing tests and missing coverage, and whether the current contract is correct, stale, or unimplemented.

A proposed design is accepted only when its behavior is traced to the canonical state model, preserves engineering and assessment integrity, and has browser coverage for successful and failure/empty/early-exit paths. UI availability is not learner competence; passing automated checks is not evidence of pedagogical efficacy.

## Initial verified findings (2026-12-27)

- The supplied 928px-wide Study screenshot shows a 292px fixed desktop sidebar, causing the curriculum taxonomy to dominate the viewport; subject labels wrap into narrow multi-line blocks. PR #947 now collapses the sidebar for session summaries and removes the arbitrary default expansion of two subject branches; the remaining 292px scope-navigation width is unchanged and requires learner-task validation.
- The screenshot shows `Study session complete` with zero completed/skipped/abandoned outcomes and one of five activities presented.
- `renderStudySummaryView()` previously selected the headline from launch mode only. It did not inspect `endReason`.
- The canonical session model records `finished-early` separately from `completed` and `test-timeout`. The counters can accurately describe early termination while the headline is false.
- The early-end headline defect is corrected in PR #947 and covered for Study and Test. Activity selection is explicitly named as next-session configuration, while Study/Test is labeled as the session mode. The full learner-journey audit remains in progress; no claim is made that the wider information architecture or pedagogy is complete.

## Requirement-to-implementation trace (initial audit)

| Requirement / learner task | Current implementation | Existing verification | Initial finding |
|---|---|---|---|
| App entry and primary navigation | `index.html`; `src/ui/sidebar_view.ts` | `test/sidebar_view_test.js`; browser journeys in `scripts/verify_learner_journeys_browser.js` | Navigation destinations exist, but global destinations and Study-specific configuration share one sidebar. Evaluate whether context controls should remain visible during active tasks and summaries. |
| Study activity selection and launch | `src/ui/study_launcher_view.ts`; `src/ui/study_workspace_view.ts`; `src/core/study_session_launcher.ts` | `test/study_launcher_view_test.js`; `test/study_workspace_view_test.js`; `test/study_session_launcher_test.js` | Activity types, Study/Test mode, curriculum scope, and settings are separately modeled. Their presentation still needs learner-task validation. |
| Curriculum scope and evidence tree | `src/ui/topic_mastery_tree.ts`; `src/ui/topic_mastery_tree_model.ts` | `test/topic_mastery_tree_test.js`; `test/mastery_selection_test.js` | Tree semantics and evidence-specific labels exist. The dense taxonomy and compact percentages/counts in the screenshot are a discoverability/interpretation problem even where underlying evidence semantics are careful. |
| Curriculum catalog | `src/ui/curriculum_explorer_controller.ts`; `src/ui/curriculum_explorer_view.ts` | `test/curriculum_explorer_controller_test.js`; `test/curriculum_explorer_view_test.js`; `test/curriculum_catalog_test.js` | Separate catalog and selection tree exist; relationship between formal curriculum, generated-problem topics, and MCQ banks must be explained in learner language. |
| Session lifecycle and persistence | `src/core/study_session.ts`; `src/core/study_session_completion.ts`; `src/core/study_session_timer.ts` | `test/study_session_test.js`; `test/study_session_completion_test.js`; `test/study_session_timer_test.js` | Canonical lifecycle distinguishes completion, early end, and timeout. UI projection previously collapsed two states into completion; corrected in PR #947. |
| Study session summary | `src/ui/study_launcher_view.ts::renderStudySummaryView`; `src/core/study_session_format.ts::getStudySessionSummaryHeading` | `test/study_launcher_view_test.js` | Early-end and timeout language now follows lifecycle reason; activity counts and scores remain outcome-derived. Broader feedback and next-step usefulness remain to audit. |
| Problem activity | `src/ui/study_problem_activity.ts`; `src/core/problem_session.ts` | `test/study_problem_activity_test.js`; browser journeys in `scripts/verify_learner_journeys_browser.js` | Existing browser paths cover correct, partial, invalid, skip, and reload recovery; ensure journey narrative makes learning purpose and evidence boundaries visible. |
| MCQ activity and standalone review | `src/ui/study_mcq_activity.ts`; `src/ui/mcq_study_view.ts`; `src/ui/mcq_summary_view.ts` | `test/study_mcq_activity_test.js`; `test/mcq_test.js`; `test/mcq_setup_view_test.js`; browser journeys | MCQ has a distinct assessment contract and summary. Audit consistency with mixed Study sessions without merging scoring or mastery ledgers. |
| Equation identification and unit conversion | `src/ui/study_activity_coordinator.ts`; `src/ui/study_unit_conversion_activity.ts`; activity-specific views | `test/study_activity_coordinator_test.js`; `test/study_unit_conversion_activity_test.js`; browser journeys | Activity-specific flows exist; ensure they share consistent session navigation and summary semantics. |
| Progress / mastery interpretation | `src/ui/topic_mastery_tree_model.ts`; `src/ui/topic_mastery_tree.ts`; `docs/mastery.md` | `test/topic_mastery_tree_test.js`; `test/mcq_mastery_storage_test.js`; `test/mastery_colors_invariants_test.js` | Model distinguishes observed, attempted, decayed, unassessed evidence. Presentation is information-dense and should prioritize the evidence meaning over unexplained percentages. |
| Responsive / accessible navigation and controls | `styles/base.css`; `styles/github.css`; `src/ui/sidebar_view.ts`; topic tree keyboard handlers | `test/sidebar_view_test.js`; browser journeys and UI Quality workflow | Keyboard/drawer behaviors are implemented. Need viewport-specific visual evidence and focused journeys for summary, dense curriculum labels, focus restoration, and no-overflow at 320px. |

This trace is an initial implementation map, not a pass/fail certification. Existing unit tests and browser journeys are evidence of covered code paths, not proof that the information architecture is understandable or improves learning. Findings must be updated as each surface is inspected and tested.


## Summary experience requirements

The session summary must restore the learner's context from the immutable session plan, not from mutable next-session preferences in the sidebar. When a session ends, collapse the dense next-session sidebar so the summary receives the primary workspace; navigation remains available through the hamburger toggle. It presents planned activity types and planned question count, explains why the session ended, then reports recorded outcomes and how many questions were presented. The summary must not imply that a learner completed work simply because it was planned or presented, and must not infer correctness, independence, retention, or transfer from completion.


## Study versus Test eligibility

Test mode supports Problem solving and MCQ Review. Equation Identification and Unit Conversion remain Study activities. When a learner switches to Test, the launcher must explicitly identify selected Study-only activities that are excluded from that Test and confirm that their preferences remain saved for the next Study session. An empty Test state must distinguish no activity selected from only Study-only activities selected.


## Empty-launch recovery

The Study launcher's Choose activities action must open the Study sidebar activity selector, preserve Study as the active workspace destination, and must not redirect to the Curriculum/Topics destination. Curriculum scope selection remains a separate learner task.


## Active workspace focus

When a Study/Test session starts, collapse the next-session and curriculum sidebar so the current engineering task owns the primary workspace. Keep navigation available through the hamburger. Learner-facing activity names must be consistent between the sidebar selector and the main launch summary.


## Mastery display semantics

A percentage in the curriculum tree must be visibly labeled as a mastery estimate, not shown as an unexplained percentage. Its accessible title and the progressive `How to read this tree` disclosure identify the evidence basis and explicitly avoid claiming validated independent competence, delayed retention, or transfer. Unassessed and decayed states remain explicit and are not rendered as zero mastery.


## Partial evidence display

For aggregate curriculum and MCQ nodes, show a mastery estimate and mastery bar only when every item in that aggregate has retained evidence. When any item is unassessed or decayed, show retained-evidence coverage and the explicit missing/decayed counts instead; do not render a partial-coverage aggregate percentage or mastery bar that treats missing evidence as low performance. This presentation rule does not change the internal selection-priority index.


## MCQ exposure versus assessment

The MCQ curriculum summary's `seen` count is a history signal, not an attempt-level denominator and not a pure presentation-only exposure count. The current projection computes it as `seenBase + deduplicated attempt-event count`, so it can include prior presentation history and recorded answer attempts. The mastery tree labels this count **Encountered** and explains it as prior activity history (presentation and/or answer attempt). It does not display a bank-level aggregate mastery percentage or bar. Correctness, independent performance, delayed retention, transfer, and validated assessment outcomes require separate evidence and must not be inferred from Encountered.

### Current attempt provenance (source audit on PR #973)

New MCQ events now persist an explicit provenance object:

| Field | Current value | What it establishes—and what it does not |
|---|---|---|
| `mode` | `study` or `exam` | Distinguishes the delivery path. Study events are recorded when an option is selected; Exam events are recorded when the answer sheet is submitted. |
| `inAppAssistance` | `none` | The current MCQ flow applies no in-app hint or scaffold before the recorded response. It says nothing about external assistance or prior exposure outside that attempt. |
| `retrievalTiming` | `unclassified` | No immediate-versus-delayed retrieval classification is established. |
| `assessmentIntegrity` | `unvalidated` | No proctoring, identity, or assessment-integrity validation is claimed. |
| `scoringBasis` | `authored-key` | Correctness is determined from the authored answer key; it is not an independently reviewed rubric. |

Historical events without this object remain unknown; they are not retroactively classified. Event identity is stable per session/set/question, duplicate events are idempotent, and conflicting provenance for the same event identity is rejected.

The provenance is stored for audit, but the current compatibility mastery projection still flattens events into per-question boolean attempt outcomes. It does not yet separate Study and Exam attempts when calculating its heuristic mastery summary, and it does not produce a validated exam score. There is no assessment-contract version, delayed-retrieval evidence, external-assistance signal, or demonstrated retention/transfer. The learner-facing boundary remains unchanged: a recorded answer is not necessarily independent performance, and assessment availability is not demonstrated competence.
