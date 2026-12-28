# Multiple-choice review

MCQ Review is a first-class assessment and response mode within the unified engineering-question system. It is not intended to remain an independent knowledge or content engine. Existing bank files and workflows are migration inputs. The target system generates conceptual, scenario-based, word/scenario, proportionality, and numerical MCQs from the same typed knowledge, premise, validation, and provenance pipeline used for generated numerical and structured multi-step problems. MCQ-specific presentation, option selection, grading, exam behavior, and mastery evidence remain explicit adapters/policies where their semantics differ. See architectural migration issue [#875](https://github.com/Afthen/bsme-reviewer/issues/875).

## Canonical authored-content migration status

- The PR #759 Algebra source bank (96 questions across 12 sections) is preserved at `test/fixtures/migration_inputs/algebra_pr759_source.json` as a test-only migration input. It is not loaded as a legacy runtime bank.
- Thirteen items have been migrated into the verified runtime as typed `AuthoredAssessmentQuestion` records in `src/core/assessment_authored_algebra.ts`: Q1–Q2 (order of operations), Q8 (fraction division), Q17 and Q19 (scientific notation), Q27 (principal square-root simplification), Q33 (polynomial addition), Q9 (dimensioned mixture proportions), Q10 (percentage discount), Q12 (percentage increase), Q57 (linear equations), Q73 (quadratic equations), and Q81 (linear functions). They use MESL order-of-operations, scientific-notation, radical, polynomial-addition, ratio, currency-percentage-change, linear-equation, linear-function, and quadratic knowledge models; relation-backed solution steps; source provenance; misconception-backed distractors; and independent answer oracles. The generated MCQ manifest projects them into eight section-specific sets.
- The source fixture retains 21 independent answer oracles. Q3 is preserved as a relation-backed candidate and excluded from the verified runtime until independently validated. The remaining 82 questions are not yet migrated into the canonical question model and must not be counted as runtime assessment coverage.
- The four PR #835 Power Plant banks (32 questions) are preserved at `test/fixtures/migration_inputs/powerplant_pr835_source.json` as test-only migration inputs. Their old IDs are intentionally absent from the runtime MCQ manifest and curriculum crosswalk. Their source structure is guarded, but their answer correctness is not yet independently validated.
- Future migration must preserve useful item content and provenance while rebuilding questions over canonical typed knowledge. Do not restore the old bank JSON files or parallel bank engine merely to make these items appear in the UI.

## Ownership and shared selection

- Repository banks live under `src/mcq/<subject>/<set>/set.json`; generated MCQ manifests are projections of those source files.
- Banks imported in earlier releases remain stored in `IndexedDB` and separate from repository source. The student interface exposes no question-bank add/import action; the legacy custom-bank store is retained only to read and remove previously imported banks. The global **Import data** control is for portable mastery payloads, not question-bank ingestion. The mastery export does not contain custom-bank question content; see [Local Data and Privacy](local-data-and-privacy.md).
- MCQ banks appear as typed selectable leaves in the shared Curriculum & Mastery hierarchy alongside generated-problem topic leaves. There is one user-facing curriculum selector, not a separate MCQ header dropdown.
- The shared projection groups each MCQ bank using its own subject/category metadata. Parent checkboxes operate across both topic and bank descendants and expose indeterminate state for partial selection.
- The current implementation persists bank IDs separately from generated-problem topic IDs. This is a storage/migration detail, not the target knowledge architecture; the future curriculum projection is derived from shared typed knowledge and assessment records.
- Control Engineering diagrams currently use bank-local recursive models at `src/mcq/control_engineering/<bank>/diagrams/<diagram-id>.json`. Each diagram-bearing question references a stable `diagramId` and accessible `diagramAlt`; each model owns typed component ports, connections, explicit routes, source PDF pages, and its referencing question ids. The shared loader attaches the model and `renderMcqQuestionMedia` uses `renderSpatialSvg` on Study, Exam, and graded Summary surfaces. SVG is generated output, never semantic source truth. This is a presentation/model migration boundary, not a separate engineering-knowledge engine.
- Previously imported banks appear in the same hierarchy and can still be removed from their leaf. Their existing local data is preserved; new uploads are not available.
- MCQ bank leaves in Curriculum & Mastery show **Encountered: x/n**, a count of questions with recorded activity history, not a mastery estimate. Pure-MCQ parent branches may aggregate this count only; no MCQ percentage or progress bar is displayed. Internal question-selection priority remains a heuristic and must not be presented as learner competence until event provenance distinguishes independent/assisted attempts and outcomes.

## Assessment-mode boundaries (transitional implementation)

- **MCQ Exam Mode is adaptive practice, not a standardized assessment.** It uses `selectBatch`, which prioritizes fresh questions and then lower internal review-priority scores from the same MCQ ledger used in Study. The event record does not distinguish mode, assistance/reveal, assessment contract, or integrity provenance. Its session score is a practice result, not independent competence evidence.

The current MCQ engine and bank registry below describe legacy implementation details to be migrated. Do not extend the separation into a permanent architecture or add a second knowledge/relationship model. New capabilities should be designed against the unified contracts in README and issue #875.



- Standalone MCQ Study and Exam are learner-facing assessment modes. They must consume the shared question/knowledge model rather than define an independent content engine.
- A unified Study/Test session represents every selected-bank MCQ item as one question unit with a bank-scoped `(bankId, questionId)` identity. The session planner snapshots the unique selected MCQ references and allocates one MCQ question per lane turn. It does not own answer grading, scoring, or mastery.
- In Study mode, MCQ Review uses the existing one-question-at-a-time flashcard workflow with no countdown, timeout, or forced advance. The learner controls progression.
- In Test mode, MCQ Review uses the existing exam presentation for the current queue item. The MCQ engine does not own the Test deadline; the session orchestrator enforces one optional whole-session deadline across all eligible Test activities. Answer selections checkpoint through the shared Study/Test command dispatcher. Expiry checkpoints the active MCQ state and ends the session without submitting unanswered work as incorrect; a sheet already submitted before expiry is recorded as completed, even if the learner has not dismissed its summary.
- The session-settings owner stores one question quota and one optional Test time limit independently from the Study/Test selector, activity selection, and curriculum scope. Legacy MCQ-owned count/timer preferences migrate non-destructively; legacy per-question Study timer values are ignored.
- Interrupted sessions restore the immutable queue, selected MCQ identities, active question projection, answers, and whole-Test deadline. Restore resolves each saved MCQ identity against its selected bank and validates the current source fingerprint.
- The MCQ response adapter owns choice presentation and answer interpretation; the assessment-mode policy owns question-level scoring/mastery and its standalone Exam timer. Study has no MCQ-owned timer; the shared session orchestrator owns Test time.
- Do not merge unlike MCQ and formula mastery denominators or evidence ledgers. Do unify their knowledge, premise, question construction, physical validation, and provenance. Existing bank and topic registries are migration inputs, not permanent independent authorities.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.


## Legacy persisted-bank trust boundary

Legacy custom MCQ banks are read from IndexedDB as untrusted data. The storage adapter validates the complete bank and each question before exposing it to session construction; malformed records fail closed but remain removable from the curriculum selector. MCQ stems and options are reconstructed through a constrained formatting allowlist. Scripts, active elements, event handlers, arbitrary attributes, and URL-bearing markup are not retained. Cross-origin image and base URLs from legacy records are rejected; data-raster and bounded relative/same-origin media remain supported. The existing KaTeX pass runs only after safe DOM reconstruction, so TeX remains text until the math renderer processes it.

## Control Engineering diagram presentation

The shared `renderMcqQuestionMedia` boundary wraps every recursive Control Engineering diagram in a native keyboard-operable expand/collapse button. The compact state is a bounded preview; expansion reveals the complete SVG without changing its semantic model, layout, viewBox, or provenance. The control exposes `aria-expanded` and `aria-controls`, and is shared by Study, Exam, and graded Summary. Schematic node, edge, and annotation labels use one rendered-width-relative font-size ratio, keeping their CSS-pixel size consistent across diagram extents; the renderer expands its viewBox around the resulting text bounds. Non-Control-Engineering media and other spatial renderer consumers retain their existing presentation.


## Proportionality MCQ template

The shared proportionality template lives in `src/core/proportionality.ts`; `src/core/assessment_generation.ts` builds a premise from relation changes and a matching independent oracle, then emits either a single-choice or numeric response from the same truth model. `createProportionalityConceptualAssessment` also derives direct/inverse and exponent MCQs from a validated relation, with three explicit misconception models. Existing `GeneratedProblem` results can be adapted into the same word-problem question model after the solver final agrees with the system oracle. It represents a law as `y ∝ Π(xᵢ^(pᵢ/qᵢ))`, with signed rational exponents and input change factors (`new value / original value`). It computes the output ratio, classifies increase/decrease/no-change, and generates deterministic distractors from explicit misconception strategies (ignoring/reversing exponents, dropping changed variables, doubling/halving exponents, or ignoring direct/inverse terms).

- The MCQ adapter emits exactly four distinct choices with one correct option and diagnostic/derivation metadata for each distractor.
- If a premise cannot yield three distinct, defensible distractors, the adapter returns no MCQ response. Regenerate the premise or choose a constrained numeric or structured multi-step adapter; never pad the option list with arbitrary values.
- The law must be anchored to the shared knowledge relation and quantities, and the numerical result still requires independent physical validation.

## MCQ mathematical presentation

- All authored MCQ math is normalized at the MCQ-owned typesetMcqMath boundary before the shared KaTeX auto-renderer runs. Within recognized TeX delimiters, \frac and \tfrac are promoted to \dfrac, so inline as well as display math uses a full-height stacked numerator and denominator. Prose outside math delimiters is unchanged.
- The shared typesetMath helper and Generated Problem's direct rendering/derivation path are not modified by this policy. Generated Problem intentionally retains its existing mix of compact and full-size fractions.
- The recursive SVG renderer currently emits diagram labels as plain SVG text and does not typeset TeX. The 27 Control Engineering semantic diagrams must therefore remain equation-free in their learner-facing label/description/composition fields until an SVG-native math-label representation is introduced. A regression test rejects raw TeX delimiters and fraction macros in those fields, preventing a fraction from silently appearing as compressed or unrendered SVG text. Any future equation-bearing diagram must add a genuine full-height SVG math representation and bounds/accessibility tests before its equation is admitted.


## Structured engineering decisions

Structured multi-step questions may include a bounded `selection` field for a governing equation, assumption, or constraint. Each option has a stable ID, canonical evidence ID, and provenance; the response contract names exactly one correct option. Grading is deterministic and field-level. The generator may offer equation choices only from relation IDs already anchored in the question's canonical knowledge set. If the evidence cannot support at least two distinct options, it does not fabricate a choice field.

Selection fields are presented as native controls and persist with the same learner attempt, evaluation, and reload restoration as numeric and explicitly accepted symbolic fields. They are not open text and do not imply arbitrary algebraic equivalence.
