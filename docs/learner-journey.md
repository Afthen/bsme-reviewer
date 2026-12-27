# Learner journey and experience contract

**Status:** Active product-design contract. The normative learning requirements remain in [Learning Design](learning-design.md); shared visual and interaction requirements remain in [Interface System](interface-system.md). This document maps the learner's end-to-end journey and identifies implementation gaps; it does not replace those authorities.

## Product question

At each point, the learner should be able to answer: **What should I do now, why is it appropriate, and what will I learn or demonstrate by doing it?**

The application is a learning environment, not an administration console. Curriculum structure, activity types, assessment configuration, persistence, and analytics are implementation concepts that must be translated into learner-meaningful choices and feedback.

## Journey map and current implementation

| Stage | Learner goal | Current surface / source | Required product behavior | Audit disposition |
|---|---|---|---|---|
| Enter | Understand where to begin | App shell, Study launcher | One clear primary learning action, understandable purpose, and accessible routes to curriculum and review | Audit shell and landing state; don't add a second dashboard |
| Scope | Choose relevant engineering knowledge | Curriculum tree, topic mastery tree | Reveal hierarchy progressively; explain scope and evidence without implying unassessed content is weak or mastered | Existing tree and selection behavior must be evaluated against learner tasks |
| Choose activity | Understand what each activity asks them to do | Study Modes and Study/Test launcher | Explain learning task, response mode, scope, and meaningful difference between Study and Test | Keep independent selections independent; clarify concepts in learner language |
| Prepare | Understand planned workload | Session quota and optional test timer | State question count, selected activity types, scope, and test-only time constraint before launch | Preserve deterministic finite plan and settings |
| Participate | Focus on the current engineering task | Activity workspace and session bar | Keep the task primary; expose progress, skip/end controls, and feedback at the moment they are relevant | Audit all four activity types and recovery states |
| End / timeout | Understand why work stopped | Canonical StudySession endReason | Distinguish completed, ended early, and timed out without grading unanswered work as incorrect | **Confirmed defect:** summary headline ignored finished-early |
| Review | Understand what happened | Study summary and MCQ summary | Separate presented, attempted, completed, skipped, abandoned, and scored evidence; show only supported metrics | Audit summary projections and labels |
| Continue | Know a useful next step | Return navigation and curriculum selection | Offer a contextually justified next action while preserving learner agency | Review next-step behavior; no unsupported mastery recommendations |
| Revisit | Interpret progress over time | Mastery tree, MCQ bank evidence, Data | Explain evidence source, denominator, assessment status, and limitations | No equivalence between activity completion and demonstrated competence |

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

- The supplied 928px-wide Study screenshot shows a 292px fixed desktop sidebar, causing the curriculum taxonomy to dominate the viewport; subject labels wrap into narrow multi-line blocks.
- The screenshot shows `Study session complete` with zero completed/skipped/abandoned outcomes and one of five activities presented.
- `renderStudySummaryView()` previously selected the headline from launch mode only. It did not inspect `endReason`.
- The canonical session model records `finished-early` separately from `completed` and `test-timeout`. The counters can accurately describe early termination while the headline is false.
- The early-end headline defect is corrected in this change and covered for Study and Test. The full learner-journey audit remains in progress; no claim is made that the wider information architecture or pedagogy is complete.
