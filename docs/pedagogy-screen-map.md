# Pedagogy screen map

Maps each learner screen to the evidence-backed principles it applies, the citation in `docs/learning-ux-evidence.md`, and the exact control or rule in code that applies it. Gaps are marked honestly, each with one plain next step.

All citations (E1-E12) come from `docs/learning-ux-evidence.md`. This map adds no new research, no new claims, and no new evidence outside that document.

## Screen list

| Screen | Code surface | Driving evidence |
|---|---|---|
| Study | `src/ui/study/study_launcher_view.ts`, `src/ui/study/study_workspace_view.ts` | E1, E2, E5, E6, E7, E9, E10, E11, E12 |
| Problem | `src/ui/problem/problem_view.ts`, `src/ui/study/study_problem_activity.ts` | E2, E5, E6, E7, E9, E10, E12 |
| MCQ Review | `src/ui/mcq/mcq_view.ts`, `src/ui/study/study_mcq_activity.ts` | E2, E3, E4, E8 |
| Mastery | `src/ui/mastery/mastery_view.ts` | E1, E10, E11, E12 |
| Review later | `src/ui/study/review_later_view.ts` | E3, E4 |
| Atlas | `src/ui/atlas/atlas_view.ts` | E9, E12 |
| Spatial views | `src/ui/spatial/spatial_scene_view.ts`, `src/ui/spatial/spatial_svg_renderer.ts` | E9, E12 |
| Learn (first view / home) | `src/ui/study/study_launcher_view.ts` | E1, E9, E11, E12 |

"Learn" is not a separate code screen. It maps to the first view / Study home landing, which `docs/learning-ux-evidence.md` covers under "First view" and "Home and topic screen decisions".

## Study

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E1 | Bloom (1968), mastery criterion | Learner should not advance before meeting the criterion | `buildMasteryTracking` in `src/core/study/flow_state.ts` gates state by `FLOW_MASTERY_CRITERION` (0.80); `renderStudyLauncherView` shows mastery state per topic |
| E2 | Roediger & Karpicke (2006), retrieval practice | Primary study action is answering a problem, not reading | Study launcher presents activities where the learner answers before seeing support; answer input is primary |
| E5 | Sweller & Cooper (1985), worked examples | Worked example shown after a failed attempt, never replacing the problem | Wrong-answer actions offer "Show a worked example" after attempts; problem view keeps the problem as the primary task; the Study launcher exposes learner-visible Hint timing and Worked example frequency settings (`renderSupportSettings` in `src/ui/study/study_launcher_view.ts`, persisted by `loadStudySupportSettings` / `saveStudySupportSettings` in `src/core/study/study_preferences.ts`) |
| E6 | Chi et al. (1989), self-explanation | Structured prediction and selection prompts instead of free-form text | `step-ans-input` and structured assessment fields use typed, bounded inputs per `LD-CON-004` |
| E7 | Hattie & Timperley (2007), formative feedback | Feedback names the principle and shows the next action | Wrong-answer feedback renders principle, reason, and next actions (`wrong-answer-feedback`, `wrong-answer-next`) |
| E9 | Sweller (1988), cognitive load | One primary task per screen; secondary detail collapsible | `solution-item`/`solution-body` are collapsible; session bar holds progress in one place |
| E10 | Ericsson et al. (1993), deliberate practice | Repeat loop: attempt, feedback, retry or next | `wrong-answer-actions` offers retry / worked example / move on; skip records no credit |
| E11 | Zimmerman (2002), self-regulated learning | Visible progress and goals; pause and resume | `study-session-bar` shows progress; `flowState.nextAction` states one clear next action and why |
| E12 | W3C (2023), WCAG 2.2 | Keyboard order, contrast, reduced motion, screen-reader labels | `aria-describedby`, `:focus-visible`, reduced-motion block in `styles/material3.css`, 44px touch targets (`#study-open-review-later`, etc.) |

### Gap

None. E5's "mixed or thin" note says hint timing and worked-example frequency are tunable. Both are now learner-visible settings in the Study launcher (`renderSupportSettings` in `src/ui/study/study_launcher_view.ts`). Hint timing (`on-request` default, `after-wrong-answer`) controls the Hint control through `applyHintTimingAvailability` in `src/ui/study/study_support_controls.ts`. Worked example frequency (`repeated-wrong-answer` default, `every-wrong-answer`) controls the wrong-answer primary action through `selectWrongAnswerPrimaryAction` in `src/core/study/flow_state.ts`. Settings persist locally under `bsme.studySupportSettings.v1`.

### Next step

None.

---

## Problem

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E2 | Roediger & Karpicke (2006), retrieval practice | Primary study action is answering a problem, not reading | Solution steps render before the answer input (`step-ans-input`); the problem is the primary task |
| E5 | Sweller & Cooper (1985), worked examples | Worked example after a wrong answer, never replacing the problem | Wrong-answer actions include "Show a worked example"; the problem statement and steps stay visible |
| E6 | Chi et al. (1989), self-explanation | Structured prediction and selection prompts instead of free-form text | Structured assessment fields (`structured-assessment-field`) use typed value/unit/selection inputs |
| E7 | Hattie & Timperley (2007), formative feedback | Feedback names the principle and shows the next action | `wrong-answer-feedback` renders principle, plain reason why, and next actions; `wrong-answer-principle` / `wrong-answer-why` / `wrong-answer-next` |
| E9 | Sweller (1988), cognitive load | One primary task per screen; secondary detail collapsible | `solution-item` / `solution-body` collapse by default; `formula-derivation` and `spatial-figure` are secondary, collapsible detail |
| E10 | Ericsson et al. (1993), deliberate practice | Repeat loop: attempt, feedback, retry or next | `wrong-answer-actions` offers retry / worked example / move on; skip (`#btn-skip-problem`, Alt+S) records no credit |
| E12 | W3C (2023), WCAG 2.2 | Keyboard order, contrast, reduced motion, screen-reader labels | `:focus-visible` outlines, reduced-motion block, labelled controls, phone actions stack at 320px/390px with 44px targets |

### Gap

None. E8 (concept inventories show stable misconceptions) applies to MCQ distractors authored in `src/mcq/*`, not to numeric problem answers. The problem screen does not claim E8. This scope note is documented in [Multiple-choice review](multiple-choice.md).

### Next step

None.

---

## MCQ Review

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E2 | Roediger & Karpicke (2006), retrieval practice | Review asks for an answer before showing support | MCQ options require a selected answer before feedback is revealed |
| E3 | Cepeda et al. (2006), spaced review | Review queue shows due items first; session end states when and what comes back | Spaced review queue (`buildSpacedReviewQueue`) orders due items first; review later shows `dueTiming` per item |
| E4 | Rohrer & Taylor (2007), interleaving | Mixed-topic sessions are the default for review | Mixed-topic MCQ sessions are the default; blocked practice remains for first exposure |
| E8 | Hestenes et al. (1992), concept inventories | MCQ distractors come from documented misconception patterns | MCQ bank distractors (`src/mcq/**/set.json`) are authored from documented misconception patterns, not arbitrary errors |

### Gap

None. The evidence-to-screen table in `docs/learning-ux-evidence.md` now lists an MCQ Review row (E2, E3, E4, E8), added by #1113.

### Next step

None.

---

## Mastery

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E1 | Bloom (1968), mastery criterion | Mastery tree shows clear mastery state and meaning of mastered | `buildMasteryViewModel` in `src/ui/mastery/mastery_view.ts` sets `meaningLine` ("Mastered means reaching at least 80% mastery") and entries with state/label |
| E1 | Bloom (1968), mastery criterion | Honest weak-spot list | `weakSpots` section lists below-criterion topics worst first with reason |
| E10 | Ericsson et al. (1993), deliberate practice | Focused repetition with feedback | `nextAction` button offers a contextually justified next step |
| E11 | Zimmerman (2002), self-regulated learning | Visible progress and goals | `averageMastery`, `assessedCount`, `masteredCount`, and `summary` show done and left in plain words |
| E12 | W3C (2023), WCAG 2.2 | Keyboard order, labels, live regions | `mastery-live-region` (`aria-live="polite"`), labelled entries and buttons |

### Gap

None. The mastery view fully covers its mapped evidence (E1, E10, E11) plus E12 for accessibility. Evidence: `test/mastery_view_model_test.ts`, `test/flow_state_test.ts`, and `scripts/browser/verify_learner_journeys_browser.ts`.

### Next step

None.

---

## Review later

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E3 | Cepeda et al. (2006), spaced review | Review queue shows due items first; session end states when and what comes back | `renderReviewLaterView` lists due items with `reason` and `dueTiming` ("Last reviewed N days ago"); "Start review session" is the primary control |
| E4 | Rohrer & Taylor (2007), interleaving | Mixed-topic sessions are the default for review | Description text: "Due items, in review order. Mixed topics stay interleaved." |

### Gap

None. The review later screen fully covers its mapped evidence (E3, E4). Evidence: `test/review_later_view_test.ts`, `test/flow_state_test.ts`, and `scripts/browser/verify_learner_journeys_browser.ts`.

### Next step

None.

---

## Atlas

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E9 | Sweller (1988), cognitive load | One primary task per screen | Atlas is navigation/orientation ("Navigation and orientation across curriculum topics"), not a practice task |
| E12 | W3C (2023), WCAG 2.2 | Keyboard order, labels, contrast | `atlas-live-region` (`aria-live="polite"`), labelled groups/buttons, grouped topic outline |

### Gap

None. The atlas screen fully covers its mapped evidence (E9, E12). Evidence: `test/atlas_view_model_test.ts` and `scripts/browser/verify_learner_journeys_browser.ts`.

### Next step

None.

---

## Spatial views

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E9 | Sweller (1988), cognitive load | One primary task per screen | Spatial diagram is secondary detail attached to the problem/assessment task (`#p-spatial-diagram`), not a separate primary screen |
| E12 | W3C (2023), WCAG 2.2 | Keyboard-reachable with a text list alternative; text alternative carries the same facts as the graphic | SVG uses `role="img"` with `aria-label`, `aria-labelledby` (title + description), `figcaption` (`spatial-caption`), and `spatial-label` elements |

### Gap

None. The spatial views fully cover their mapped evidence (E9, E12). Evidence: `test/spatial_svg_renderer_test.ts` and `scripts/browser/verify_spatial_visual.ts`.

### Next step

None.

---

## Learn (first view / home)

### Principles applied

| Evidence | Citation | Principle | Control or rule in code |
|---|---|---|---|
| E1 | Bloom (1968), mastery criterion | First view shows mastery state and one clear next action | Study launcher renders `topicMastery` (per-topic mastery) and `flowState.nextAction` (one clear next action and why) |
| E9 | Sweller (1988), cognitive load | Session flow policy details stay collapsed; one primary task | Session flow policy and recent sessions stay in collapsed `<details>` panels |
| E11 | Zimmerman (2002), self-regulated learning | Visible progress and goals; learner can pause/resume | Mastery state summary plus per-topic state and trend; session start states goal and expected length |
| E12 | W3C (2023), WCAG 2.2 | Focus order, labels, reduced motion, contrast tokens | Focus order follows visual order; controls labelled; reduced-motion respected; `md-sys-` contrast-checked tokens |

### Gap

None. The first view fully covers its mapped evidence (E1, E9, E11, E12). Evidence: `test/study_launcher_view_test.ts` and `test/home_topic_screen_rendered_test.ts`.

### Next step

None.

---

## Learner journey and evidence coverage

Each screen in the screen list must have one row here. The learner-journey entry names a real file and heading or row text in that file. The evidence files are concrete tests, docs, or scripts that exist in the repository. A closed gap ("None") is valid only when this row lists at least one existing test, doc, or script.

| Screen | Learner journey entry | Evidence files |
|---|---|---|
| Study | `docs/feature-map.md`: `2. Session start` | `test/study_launcher_view_test.ts`, `test/study_workspace_view_test.ts`, `test/flow_state_test.ts` |
| Problem | `docs/feature-map.md`: `3. Solve a problem right` | `test/study_problem_activity_test.ts`, `test/flow_state_test.ts` |
| MCQ Review | `docs/learner-journey.md`: `MCQ activity and standalone review` | `test/study_mcq_activity_test.ts`, `test/mcq_test.ts` |
| Mastery | `docs/feature-map.md`: `7. Mastery screen` | `test/mastery_view_model_test.ts`, `test/flow_state_test.ts` |
| Review later | `docs/feature-map.md`: `6. Review later` | `test/review_later_view_test.ts`, `test/flow_state_test.ts` |
| Atlas | `docs/feature-map.md`: `8. Atlas and spatial views` | `test/atlas_view_model_test.ts` |
| Spatial views | `docs/feature-map.md`: `8. Atlas and spatial views` | `test/spatial_svg_renderer_test.ts`, `scripts/browser/verify_spatial_visual.ts` |
| Learn (first view / home) | `docs/feature-map.md`: `1. First open / first view` | `test/study_launcher_view_test.ts`, `test/home_topic_screen_rendered_test.ts` |

## How to read this map

- "Evidence" is the ID from `docs/learning-ux-evidence.md` (E1-E12). The "Citation" column names the source already listed in that document.
- "Control or rule in code" names the file, function, class, ID, or rule that applies the principle. It is drawn from the current source; it is not a guarantee of learner outcomes.
- "Gap" marks where a cited principle's mixed/thin note is not yet reflected in the screen, or where the evidence doc has no screen-level row. Each gap has exactly one plain next step.
- "Learn" is not a separate code screen; it maps to the first view / Study home landing.
