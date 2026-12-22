# Multiple-choice review

MCQ Review is a first-class assessment and response mode within the unified engineering-question system. It is not intended to remain an independent knowledge or content engine. Existing bank files and workflows are migration inputs. The target system generates conceptual, word/scenario, proportionality, and numerical MCQs from the same typed knowledge, premise, validation, and provenance pipeline used for free-response problems. MCQ-specific presentation, option selection, grading, exam behavior, and mastery evidence remain explicit adapters/policies where their semantics differ. See architectural migration issue [#875](https://github.com/Afthen/bsme-reviewer/issues/875).

## Ownership and shared selection

- Repository banks live under `src/mcq/<subject>/<set>/set.json`; generated MCQ manifests are projections of those source files.
- Banks imported in earlier releases remain stored in `IndexedDB` and separate from repository source. The student interface exposes no question-bank add/import action; the legacy custom-bank store is retained only to read and remove previously imported banks. The global **Import data** control is for portable mastery payloads, not question-bank ingestion. The mastery export does not contain custom-bank question content; see [Local Data and Privacy](local-data-and-privacy.md).
- MCQ banks appear as typed selectable leaves in the shared Curriculum & Mastery hierarchy alongside generated-problem topic leaves. There is one user-facing curriculum selector, not a separate MCQ header dropdown.
- The shared projection groups each MCQ bank using its own subject/category metadata. Parent checkboxes operate across both topic and bank descendants and expose indeterminate state for partial selection.
- Selected MCQ bank IDs remain separately persisted from generated-problem topic IDs. The projection never copies bank content or mastery into the generated-problem topic registry.
- Control Engineering diagrams use bank-local recursive models at `src/mcq/control_engineering/<bank>/diagrams/<diagram-id>.json`. Each diagram-bearing question references a stable `diagramId` and keeps its question-specific accessible `diagramAlt`; each model owns typed component ports, connections, explicit routes, source PDF pages, and the complete referencing question-ID inventory. The shared loader attaches the model to the question, and one `renderMcqQuestionMedia` callback uses `renderSpatialSvg` on Study, Exam, and graded Summary review surfaces. SVG is generated output, never the semantic source of truth. This migration is tracked by #299 and remains separate from generated-problem topic truth.
- Previously imported banks appear in the same hierarchy and can still be removed from their leaf. Their existing local data is preserved; new uploads are not available.
- MCQ mastery is shown on every bank leaf using the same student-facing row, percentage, and progress bar as generated-topic leaves, regardless of whether the bank is currently selected. The denominator comes from the manifest and observed attempts come from the MCQ ledger; a populated bank with no attempts displays **Not assessed · 0/n**. Pure-MCQ parent branches may aggregate their question-weighted MCQ evidence; mixed parents never average MCQ with formula evidence. It is never combined with formula mastery or unit-conversion mastery.

## Assessment-mode boundaries (transitional implementation)

The current MCQ engine and bank registry below describe legacy implementation details to be migrated. Do not extend the separation into a permanent architecture or add a second knowledge/relationship model. New capabilities should be designed against the unified contracts in README and issue #875.



- Standalone MCQ Study and Exam workflows belong to the MCQ system.
- A unified Study/Test session represents every selected-bank MCQ item as one question unit with a bank-scoped `(bankId, questionId)` identity. The session planner snapshots the unique selected MCQ references and allocates one MCQ question per lane turn. It does not own answer grading, scoring, or mastery.
- In Study mode, MCQ Review uses the existing one-question-at-a-time flashcard workflow with no countdown, timeout, or forced advance. The learner controls progression.
- In Test mode, MCQ Review uses the existing exam presentation for the current queue item. The MCQ engine does not own the Test deadline; the session orchestrator enforces one optional whole-session deadline across all eligible Test activities. Answer selections checkpoint through the shared Study/Test command dispatcher. Expiry checkpoints the active MCQ state and ends the session without submitting unanswered work as incorrect; a sheet already submitted before expiry is recorded as completed, even if the learner has not dismissed its summary.
- The session-settings owner stores one question quota and one optional Test time limit independently from the Study/Test selector, activity selection, and curriculum scope. Legacy MCQ-owned count/timer preferences migrate non-destructively; legacy per-question Study timer values are ignored.
- Interrupted sessions restore the immutable queue, selected MCQ identities, active question projection, answers, and whole-Test deadline. Restore resolves each saved MCQ identity against its selected bank and validates the current source fingerprint.
- The MCQ engine owns question rendering, answer grading, question-level mastery, and its own standalone Exam timer. Study has no MCQ-owned timer; the shared session orchestrator owns Test time.
- Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery. The generated-problem curriculum and MCQ bank registry remain independent.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.


## Control Engineering diagram presentation

The shared `renderMcqQuestionMedia` boundary wraps every recursive Control Engineering diagram in a native keyboard-operable expand/collapse button. The compact state is a bounded preview; expansion reveals the complete SVG without changing its semantic model, layout, viewBox, or provenance. The control exposes `aria-expanded` and `aria-controls`, and is shared by Study, Exam, and graded Summary. Schematic node, edge, and annotation labels use one rendered-width-relative font-size ratio, keeping their CSS-pixel size consistent across diagram extents; the renderer expands its viewBox around the resulting text bounds. Non-Control-Engineering media and other spatial renderer consumers retain their existing presentation.


## MCQ mathematical presentation

- All authored MCQ math is normalized at the MCQ-owned typesetMcqMath boundary before the shared KaTeX auto-renderer runs. Within recognized TeX delimiters, \frac and \tfrac are promoted to \dfrac, so inline as well as display math uses a full-height stacked numerator and denominator. Prose outside math delimiters is unchanged.
- The shared typesetMath helper and Generated Problem's direct rendering/derivation path are not modified by this policy. Generated Problem intentionally retains its existing mix of compact and full-size fractions.
- The recursive SVG renderer currently emits diagram labels as plain SVG text and does not typeset TeX. The 27 Control Engineering semantic diagrams must therefore remain equation-free in their learner-facing label/description/composition fields until an SVG-native math-label representation is introduced. A regression test rejects raw TeX delimiters and fraction macros in those fields, preventing a fraction from silently appearing as compressed or unrendered SVG text. Any future equation-bearing diagram must add a genuine full-height SVG math representation and bounds/accessibility tests before its equation is admitted.
