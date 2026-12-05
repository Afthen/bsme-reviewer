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
- MCQ mastery is shown on the bank leaf using the same student-facing row, percentage, and progress bar as generated-topic leaves. Pure-MCQ parent branches may aggregate their question-weighted MCQ evidence; mixed parents never average MCQ with formula evidence. It is never combined with formula mastery or unit-conversion mastery.

## Engine boundaries

- Standalone MCQ Study and Exam workflows belong to the MCQ system.
- The activity launcher starts MCQ Review directly when that Study Mode is enabled and one or more banks are selected.
- The MCQ engine owns question selection, answer grading, timers, answer/checkpoint restoration, and question-level mastery.
- Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery. The generated-problem curriculum and MCQ bank registry remain independent.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.
