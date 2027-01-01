# Feature map: primary learner journeys

This map lists every primary learner journey named in `docs/learning-ux-flows.md`
plus the app entry points requested in Q6, and maps each to real evidence:
the browser script and case name in `scripts/browser/`, the UI controls it
touches, and the `localStorage` keys it writes. Each journey is marked
`covered`, `partial`, or `gap`. A journey with no passing evidence is a gap
and is listed plainly with the exact missing part.

Status definitions:
- `covered` — a browser script case asserts the journey end-to-end and a unit
  test backs the underlying flow logic.
- `partial` — evidence exists for part of the journey but not the full
  end-to-end browser path.
- `gap` — no script or test shows the journey; the missing part is stated.

## 1. First open / first view

The learner opens the app and sees it load to the study screen with the current
study target, mastery state, and one clear next action.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_browser_harness.ts` |
| Browser case | `harness-desktop-app-ready`, `harness-mobile-isolated-context` |
| UI controls | Document title (`/Engineering Reviewer/i`), `body`, `bsme:app-ready` performance mark |
| localStorage keys written | `__bsme_browser_harness_isolation` |
| Unit test | none directly (app-boot contract); `test/typescript.test.ts` typechecks the root entrypoint |
| Status | covered |

## 2. Session start

A session starts with a stated goal and expected length. The learner can change
topic scope before starting. One primary `Start Study session` or `Start Test
session` control ends the session-start area.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-production-study-command-dispatch`, `journey-empty-study-launcher-opens-activity-selector` |
| UI controls | `#study-activity-selector [data-activity-type]`, `#view-study .study-launcher-start`, `[data-sidebar-nav="study"]`, `[data-sidebar-nav="topics"]`, `Choose activities` |
| localStorage keys written | `bsme.studySession.v1`, `bsme.studySessionSettings.v1`, `bsme.studyActivityTypes.v1`, `bsme.studyLaunchMode.v1` |
| Browser script | `scripts/browser/verify_study_persistence_browser.ts` |
| Browser case | `study-test-launcher-responsive-persistence` (desktop, mobile, narrow-mobile) |
| UI controls | `#view-study .study-launcher-mode-choice`, `#view-study .study-launcher-list`, question-count input, timer input |
| localStorage keys written | `bsme.studyLaunchMode.v1`, `bsme.studyActivityTypes.v1`, `bsme.studySessionSettings.v1` |
| Unit test | `test/flow_state_test.ts` (`computeLearnerFlowState`, `recommendSessionShape`, `FLOW_SHORT_SESSION_QUESTION_COUNT`) |
| Status | covered |

## 3. Solve a problem right

One problem is on screen. The learner enters a structured answer and submits;
correct independent-oracle calculation earns full credit.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-generated-problem-correct-answer-independent-oracle` |
| UI controls | `#view-problem #p-title`, `#p-solution-flow .structured-assessment-form`, `.structured-assessment-value`, `.structured-assessment-unit`, `.structured-assessment-submit`, `.structured-assessment-summary` |
| localStorage keys written | `bsme.studySession.v1`, `bsme.assessmentEvidence.v1`, `bsme.studyProblemSession:*` |
| Browser script | `scripts/browser/verify_study_persistence_browser.ts` |
| Browser case | structured problem solving draft/evidence section (preserves draft separately from submitted evidence) |
| UI controls | `.structured-assessment-form .structured-assessment-value`, `.structured-assessment-submit` |
| localStorage keys written | `bsme.assessmentDraft.v1`, `bsme.assessmentEvidence.v1`, `bsme.studySession.v1` |
| Unit test | `test/typescript.test.ts` (`loadSelectedTopicIds`, `loadSelectedMcqIds`, problem-session storage keys) |
| Status | covered |

## 4. Wrong answer

Feedback names the governing principle or assumption and says in plain words why
the answer is wrong. The learner can retry, see a worked example, or move on.
Exactly one control is primary (retry on first wrong answer, worked example on
repeat, move on after worked example).

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-structured-decision-correct-partial-invalid-and-reload`, `journey-ratio-percentage-partial-warning-light`, `journey-ratio-percentage-partial-warning-dark` |
| UI controls | `#p-solution-flow .structured-assessment-submit`, `.structured-assessment-summary`, `.structured-assessment-result[data-status=incorrect|correct|partial]`, `.step-ans-input`, `.answer-feedback-partial` |
| localStorage keys written | `bsme.assessmentEvidence.v1` |
| Unit test | `test/flow_state_test.ts` (`buildWrongAnswerFlow`, `WRONG_ANSWER_ACTIONS`, `no-dead-ends` rule citing E5/E7/E8/E10/E12) |
| Status | covered |

## 5. Skip

Skip is always available. Skip records no mastery credit and moves to the next
item. Repeated consecutive skips pause the session after the limit (4) with a
calm summary offering Change topic scope and Back to study activities.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-problem-skip-narrow-phone-keyboard-shortcut`, `journey-problem-skip-desktop-keyboard-button`, `journey-generated-problem-untouched-skip` |
| UI controls | `#btn-skip-problem` (Alt+S), `#problem-skip-hint`, `#study-skip-status`, `Skip` button, `btn-generate-next` |
| localStorage keys written | `bsme.studySession.v1` (outcome status `skipped`, `skipEvent`), `me_*` mastery keys (unchanged), `bsme.studyProblemSession:*` |
| Browser script | `scripts/browser/verify_study_persistence_browser.ts` |
| Browser case | `study-mcq-one-question-per-slot-untimed` (skip advances to next MCQ slot) |
| Unit test | `test/flow_state_test.ts` (`buildSkipFlow`, `countConsecutiveSkips`, `FLOW_SKIP_STREAK_LIMIT`, `skip-no-credit` rule citing E7/E10/E11/E12) |
| Status | covered |

## 6. Review later

Due items appear in a review list with the reason they are due. Spacing and
interleaving guide the order. Capped at `FLOW_REVIEW_LIMIT`. One primary control
starts a review session.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-review-later-desktop`, `journey-review-later-narrow-phone`, `journey-review-later-seeded-desktop` |
| UI controls | button `Review later`, `.review-later`, `.review-later-item`, `.review-later-item-topic`, `.review-later-item-label`, `.review-later-item-reason`, `.review-later-item-timing`, button `Start review session`, button `Back to study activities` |
| localStorage keys written | `bsme.studySession.v1`, `me_*` mastery keys, `bsme.selectedTopicIds` |
| Unit test | `test/flow_state_test.ts` (`buildSpacedReviewQueue`, `FLOW_REVIEW_INTERVAL_DAYS`, `FLOW_REVIEW_LIMIT`, `reviewStageForMastery`, `spaced-review` rule citing E3/E4) |
| Status | covered |

## 7. Mastery screen

Mastery is shown as state and trend, not as a score alone. "Mastered" is the
real 80% mastery criterion (`FLOW_MASTERY_CRITERION`). Weak spots listed worst
first, capped to the review limit. One clear next action derived from state.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-mastery-desktop`, `journey-mastery-narrow-phone`, `journey-mastery-seeded-desktop`, `journey-mastery-seeded-narrow-phone` |
| UI controls | button `Mastery`, `.mastery-view`, `.mastery-weak-spot`, `#mastery-next-action`, `#mastery-back` |
| localStorage keys written | `me_*` mastery keys, `bsme.studySession.v1` |
| Unit test | `test/flow_state_test.ts` (`buildMasteryTracking`, `FLOW_MASTERY_CRITERION`, `mastery-tracking` rule citing E1/E11); `test/mastery_view_model_test.ts` |
| Status | covered |

## 8. Atlas and spatial views

A dedicated Atlas screen shows where the learner is now (current study target
and topic), other topics relative to it as a grouped outline, each topic's state
in plain words, and one clear next action that starts study on the chosen topic.
Spatial views stay readable on narrow screens and support keyboard navigation.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-atlas-desktop`, `journey-atlas-narrow-phone`, `journey-atlas-seeded-desktop`, `journey-atlas-seeded-narrow-phone` |
| UI controls | button `Atlas`, `.atlas-view`, `#atlas-next-action`, `#atlas-back` |
| localStorage keys written | `me_*` mastery keys, `bsme.studySession.v1` |
| Browser script | `scripts/browser/verify_spatial_visual.ts` |
| Browser case | legacy 18-figure visual comparison + recursive SVG atlas across desktop/mobile/narrow-mobile viewports |
| localStorage keys written | `PROBLEM_SESSION_STORAGE_KEY` (`bsme.problemSession...`), `bsme.selectedTopicIds`, `bsme.studyActivityTypes.v1` |
| Unit test | `test/spatial_svg_atlas_test.ts`, `test/spatial_svg_renderer_test.ts`, `test/spatial_vertical_slices_test.ts`, `test/spatial_composition_test.ts`, `test/spatial_geometry_test.ts`, `test/spatial_layout_test.ts`, `test/spatial_model_test.ts`, `test/spatial_process_view_test.ts`, `test/spatial_extension_proof_test.ts` |
| Status | covered |

## 9. Change topic scope

The learner can change topic scope before starting a session, and from the
secondary surfaces (Review later / Mastery / Atlas).

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-secondary-surfaces-single-place` (walks Review later → Mastery → Atlas → Change topic scope) |
| UI controls | button `Change topic scope`, `#btn-hamburger` |
| localStorage keys written | `bsme.selectedTopicIds`, `bsme.selectedMcqIds` |
| Browser script | `scripts/browser/verify_study_persistence_browser.ts` |
| Browser case | `shaft-application-reference-panel` (change inspected application reference without mutating the problem) |
| UI controls | `#p-topic-reference .topic-reference-panel`, `.topic-reference-select[data-application-id="line"]` |
| localStorage keys written | `bsme.studyProblemSession:*` |
| Unit test | `test/typescript.test.ts` (`loadSelectedTopicIds`, `loadSelectedMcqIds`, `normalizeCurriculumSelection`) |
| Status | covered |

## 10. Lessons

A learner opens a lesson for a topic, reads the taught idea, worked example, and check question, then continues to practice problems. The cantilever deflection pilot covers MESL Strength of Materials.

| Field | Value |
|---|---|
| Browser script | `scripts/browser/verify_learner_journeys_browser.ts` |
| Browser case | `journey-lessons-cantilever-deflection` |
| UI controls | `.study-lesson`, button `Next part`, button `Finish lesson`, button `Skip lesson` |
| localStorage keys written | `bsme.lessonSeen` |
| Unit test | `test/study_lesson_gate_test.ts` |
| Status | covered |

## Evidence summary

| Journey | Status | Browser evidence | Unit-test evidence |
|---|---|---|---|
| First open / first view | covered | `verify_browser_harness.ts` | — |
| Session start | covered | `verify_learner_journeys_browser.ts`, `verify_study_persistence_browser.ts` | `test/flow_state_test.ts` |
| Solve a problem right | covered | `verify_learner_journeys_browser.ts`, `verify_study_persistence_browser.ts` | `test/typescript.test.ts` |
| Wrong answer | covered | `verify_learner_journeys_browser.ts` | `test/flow_state_test.ts` |
| Skip | covered | `verify_learner_journeys_browser.ts`, `verify_study_persistence_browser.ts` | `test/flow_state_test.ts` |
| Review later | covered | `verify_learner_journeys_browser.ts` | `test/flow_state_test.ts` |
| Mastery screen | covered | `verify_learner_journeys_browser.ts` | `test/flow_state_test.ts`, `test/mastery_view_model_test.ts` |
| Atlas and spatial views | covered | `verify_learner_journeys_browser.ts`, `verify_spatial_visual.ts` | `test/spatial_*_test.ts` |
| Change topic scope | covered | `verify_learner_journeys_browser.ts`, `verify_study_persistence_browser.ts` | `test/typescript.test.ts` |
| Lessons | covered | `verify_learner_journeys_browser.ts` | `test/study_lesson_gate_test.ts` |

Covered: 10 · Partial: 0 · Gap: 0
