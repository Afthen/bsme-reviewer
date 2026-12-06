# Multiple-choice review

Multiple-choice review remains an independent question-bank domain, not a generated-problem topic. Its source content, exam/study workflows, question grading, and mastery ledger are owned by the MCQ subsystem.

## Ownership and shared selection

- Repository banks live under `src/mcq/<subject>/<set>/set.json`; generated MCQ manifests are projections of those source files.
- Banks imported in earlier releases remain stored in `IndexedDB` and separate from repository source. The student interface exposes no question-bank add/import action; the legacy custom-bank store is retained only to read and remove previously imported banks. The global **Import data** control is for portable mastery payloads, not question-bank ingestion.
- MCQ banks appear as typed selectable leaves in the shared Curriculum & Mastery hierarchy alongside generated-problem topic leaves. There is one user-facing curriculum selector, not a separate MCQ header dropdown.
- The shared projection groups each MCQ bank using its own subject/category metadata. Parent checkboxes operate across both topic and bank descendants and expose indeterminate state for partial selection.
- Selected MCQ bank IDs remain separately persisted from generated-problem topic IDs. The projection never copies bank content or mastery into the generated-problem topic registry.
- Control Engineering diagrams use bank-local recursive models at `src/mcq/control_engineering/<bank>/diagrams/<diagram-id>.json`. Each diagram-bearing question references a stable `diagramId` and keeps its question-specific accessible `diagramAlt`; each model owns typed component ports, connections, explicit routes, source PDF pages, and the complete referencing question-ID inventory. The shared loader attaches the model to the question, and one `renderMcqQuestionMedia` callback uses `renderSpatialSvg` on Study, Exam, and graded Summary review surfaces. SVG is generated output, never the semantic source of truth. This migration is tracked by #299 and remains separate from generated-problem topic truth.
- Previously imported banks appear in the same hierarchy and can still be removed from their leaf. Their existing local data is preserved; new uploads are not available.
- MCQ mastery is shown on every bank leaf using the same student-facing row, percentage, and progress bar as generated-topic leaves, regardless of whether the bank is currently selected. The denominator comes from the manifest and observed attempts come from the MCQ ledger; a populated bank with no attempts displays **Not assessed · 0/n**. Pure-MCQ parent branches may aggregate their question-weighted MCQ evidence; mixed parents never average MCQ with formula evidence. It is never combined with formula mastery or unit-conversion mastery.

## Engine boundaries

- Standalone MCQ Study and Exam workflows belong to the MCQ system.
- A unified Study session includes one MCQ Review activity per cycle when MCQ is selected and one or more selected banks contain questions. It pools the complete selected-bank scope in one MCQ-owned selection pool and uses the launcher's question-count preference, bounded by the available question total. The shared session queue does not own MCQ question selection, grading, scoring, or mastery.
- In Study launch mode, MCQ Review uses the existing one-question-at-a-time flashcard workflow. Its timer duration is per question and restarts when the learner moves to another question.
- In Test launch mode, MCQ Review uses the existing scrollable Exam sheet over the same selected-bank pool. Answers are not graded until the learner submits or the total-test timer expires; expiry submits once and transitions to the existing graded summary. Unanswered questions remain unanswered and are not written as incorrect mastery attempts.
- The MCQ launcher stores the question count, Study per-question duration, and Test total duration separately from the Study/Test selector and the sidebar activity selection. A timer duration of zero means disabled.
- Interrupted launcher MCQ sessions restore the selected question projections, answers, mode, count, remaining timer, and elapsed time through the existing MCQ snapshot/source-fingerprint validation path. Restore resolves every saved question against the current set of participating selected banks.
- The MCQ engine owns question selection, answer grading, timers, answer/checkpoint restoration, and question-level mastery.
- Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery. The generated-problem curriculum and MCQ bank registry remain independent.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.


## Control Engineering diagram presentation

The shared `renderMcqQuestionMedia` boundary wraps every recursive Control Engineering diagram in a native keyboard-operable expand/collapse button. The compact state is a bounded preview; expansion reveals the complete SVG without changing its semantic model, layout, viewBox, or provenance. The control exposes `aria-expanded` and `aria-controls`, and is shared by Study, Exam, and graded Summary. Schematic node, edge, and annotation labels use one rendered-width-relative font-size ratio, keeping their CSS-pixel size consistent across diagram extents; the renderer expands its viewBox around the resulting text bounds. Non-Control-Engineering media and other spatial renderer consumers retain their existing presentation.


## MCQ mathematical presentation

- All authored MCQ math is normalized at the MCQ-owned typesetMcqMath boundary before the shared KaTeX auto-renderer runs. Within recognized TeX delimiters, \frac and \tfrac are promoted to \dfrac, so inline as well as display math uses a full-height stacked numerator and denominator. Prose outside math delimiters is unchanged.
- The shared typesetMath helper and Generated Problem's direct rendering/derivation path are not modified by this policy. Generated Problem intentionally retains its existing mix of compact and full-size fractions.
- The recursive SVG renderer currently emits diagram labels as plain SVG text and does not typeset TeX. The 27 Control Engineering semantic diagrams must therefore remain equation-free in their learner-facing label/description/composition fields until an SVG-native math-label representation is introduced. A regression test rejects raw TeX delimiters and fraction macros in those fields, preventing a fraction from silently appearing as compressed or unrendered SVG text. Any future equation-bearing diagram must add a genuine full-height SVG math representation and bounds/accessibility tests before its equation is admitted.
