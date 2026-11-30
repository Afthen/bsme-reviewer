# Multiple-Choice Review

Multiple-choice review is a separate question-bank system, not a generated-problem topic.

## Question banks

- Repository banks live under `src/mcq/<subject>/<set>/set.json`.
- Banks may include optional local assets.
- Users may import JSON or ZIP banks in the browser.
- Imported banks persist in `IndexedDB`.
- Quiz and exam workflows belong to the MCQ system.

Do not merge MCQ question-bank mastery or architecture into generated-problem formula mastery. The generated-problem curriculum and MCQ bank registry are independent.

Use `npm run clean:mcqs` to sanitize repository MCQ banks and `npm test` to run the canonical test pipeline.
