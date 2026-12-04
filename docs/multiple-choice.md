# Multiple-Choice Review

Multiple-choice review is a separate question-bank system, not a generated-problem topic.

## Question banks

- Repository banks live under `src/mcq/<subject>/<set>/set.json`.
- Banks may include optional local assets.
- Users may import JSON or ZIP banks in the browser.
- Imported banks persist in `IndexedDB`.
- Standalone MCQ Study and Exam workflows belong to the MCQ system.
- The unified Study session may schedule MCQ question blocks through an adapter; the MCQ engine still owns question selection, answer grading, timers, and question-level mastery.
- Resumable Study blocks persist question IDs, displayed-option projections, answers, and timer state. Restoration checks source fingerprints and refuses stale question projections.

Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery. The generated-problem curriculum and MCQ bank registry are independent.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.

## Study explanations and source traceability

- A question may include an optional `explanation` string and `sourcePage` array of one-based PDF page numbers.
- In Study mode, the explanation and source page reference are revealed only after the learner submits an answer. They are not exposed before commitment and are not part of the Exam view.
- The MCQ session projection carries explanation and page metadata with the displayed question. These fields participate in its source fingerprint so a restored session is rejected when its rationale or page attribution has changed.
- A bank may retain a `source` object in its source `set.json` with its title, file path, page count, coverage, and provenance note. The generated registry remains a projection and is still regenerated from the bank files; do not edit it manually.
- Source-backed questions should cite the actual source pages supporting the answer and rationale. Do not infer missing technical content from a document title or silently treat OCR uncertainty as established fact.
