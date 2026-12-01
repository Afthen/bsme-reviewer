# BSME Reviewer

A browser-based study tool for engineering problem solving and multiple-choice review.

The project has two independent learning engines coordinated by a unified Study experience:

- **Generated Problems** — multi-step engineering problems built from topic equation inventories, shared algebra and unit engines, and independent numerical ground truth.
- **Multiple-Choice Review** — repository and user-imported question banks with separate study and exam workflows.
- **Study sessions** — a session orchestrator that interleaves problem solving, equation identification, unit conversion, and MCQ review without merging their underlying engines or mastery ledgers.

The application uses native browser ES modules. It is a local browser application; generated-problem progress is stored in `localStorage`, while imported MCQ banks use `IndexedDB`.

## Quick start

Requires Node.js 24.

~~~bash
npm run gen:registry
python3 -m http.server
~~~

Open http://localhost:8000.

See [Development Workflow](docs/development.md) for commands, tests, repository tools, and contribution workflow.

## Documentation

| Guide | What it covers |
|---|---|
| [Engineering Philosophy](docs/engineering-philosophy.md) | The project's governing principles: root-cause fixes, reusable representations, source-of-truth discipline, and validation. |
| [Architecture](docs/architecture.md) | The two learning engines, Study orchestration, generated-problem pipeline, topic taxonomy, and persistence boundaries. |
| [Spatial Models](docs/spatial-models.md) | Physical 2D scene models, constraints, proportional projection, topic adapters, and visual verification. |
| [Topic Authoring](docs/topic-authoring.md) | Topic leaf structure, equation inventories, schemas, ground truth, and curriculum taxonomy. |
| [Units and Formulas](docs/units-and-formulas.md) | Engineering-wide unit coverage, SI/US/CGS systems, dimensional and quantity-kind semantics, conversion models, formula syntax, and source traceability. |
| [Derivations and Display](docs/derivations-and-display.md) | First-principles derivation graphs and textbook-style mathematical rendering conventions. |
| [Mastery](docs/mastery.md) | Formula evidence, material-weighted aggregation, problem selection, and practice exposure. |
| [Constant Classification](docs/constant-classification.md) | Scientific parameter classes, goal eligibility, and sampled physical values. |
| [Performance Benchmarking](docs/performance-benchmarking.md) | Reproducible CPU benchmarks, profiling procedure, and optimization acceptance. |
| [Multiple-Choice Review](docs/multiple-choice.md) | MCQ bank layout, imports, persistence, and separation from generated-problem mastery. |
| [Development Workflow](docs/development.md) | Local setup, commands, AI-assisted inspection, testing, audits, and definition of done. |
| [Continuous Improvement and Branch Protocol](docs/continuous-improvement-protocol.md) | Session continuity, mandatory conversation logging, branch isolation, CI monitoring, and integration rules. |
| [Parallel AI Collaboration](docs/ai-collaboration.md) | Branch isolation, task ownership, testing, handoffs, and integration rules for parallel coding agents. |

## Unit converter

Interactive unit conversion uses an in-place dial over the fraction slot being edited. Vertical navigation follows equivalent forms declared by the unit decomposition registry; horizontal navigation selects registered variants for the focused slot. The dial does not create prefixes or compound expressions outside the unit catalog contract. The converter card starts from a neutral value of 1; the caller cannot pass a generated problem answer into its initial value. It presents the value, source unit, converted result, target unit, and factor-label derivation together.

## Project invariants

- Fix root causes rather than symptoms.
- Keep physical equations free of unit-conversion logic.
- Maintain one canonical source for topics, equations, and a source-backed engineering-wide unit catalog.
- Cover documented units used across engineering disciplines, not only units currently present in topic schemas; audit coverage against authoritative standards and handbooks.
- Keep linear, affine, logarithmic, contextual, and lookup-based measurement scales semantically distinct; never invent a universal conversion for a reference-dependent scale.
- Keep generated-problem ground truth independent of the solver.
- Keep engineering diagrams derived from validated spatial models; SVG is a rendering output, never the physical source of truth.
- Preserve planar proportions and topology; reject underdetermined or contradictory geometry rather than inventing plausible-looking coordinates.
- Keep MCQ question-bank mastery and unit-conversion mastery separate from generated-problem formula mastery.
- Keep Study session orchestration thin; activity engines retain their own scoring and persistence contracts.
- Keep multi-select Study activity modes independent from curriculum scope: modes are selected in the sidebar, curriculum topics in the mastery tree, and MCQ banks in the bank selector; persist each domain under its own owner.
- Enforce knowledge-state isolation with allow-listed exercise projections and unique visible prerequisite-chain inference; keep equation-identification candidates selectable, assess only after learner commitment, and reuse one persisted problem snapshot across every activity sharing a Study bundle.
- Preserve learner decision ownership: do not reveal the intended answer by disabling alternatives before the learner commits; assess explicit reasoning-bearing choices and give diagnostic feedback. Rejection feedback must not disclose the correct output variable or next equation; distinct equation/output hypotheses are separate evidence, while identical retries are idempotent.
- Isolate learner knowledge from ground truth: learner-facing derivations and tools may use only givens and demonstrated answers; the unit converter always starts at 1 and cannot receive a hidden problem answer.
- Test the shared contracts affected by every change.
- Deliberately attack every changed system's assumptions and invariants; preserve discovered failures as root-cause fixes and regression tests.

The detailed rules and rationale live in the guides above. When documentation and implementation disagree, inspect the source code and tests, then update the documentation to match verified behavior.


## Instruction continuity

User instructions are durable project requirements, not disposable chat context. Whenever the user gives a new instruction, clarifies an existing one, or repeats a requirement, record it in `conversation.md` on the `conversation/continuous-improvement` archive branch and update the relevant canonical documentation directly on `main`. Do not create a separate documentation branch or documentation-only PR. Carry applicable requirements into the handoff and operating notes of every affected active engineering branch/PR. See [Continuous Improvement and Branch Protocol](docs/continuous-improvement-protocol.md).


## Long-horizon task board

User-submitted tasks, priorities, statuses, and completion evidence are maintained in [`TASKS.md` on the `conversation/continuous-improvement` branch](https://github.com/Afthen/bsme-reviewer/blob/conversation/continuous-improvement/TASKS.md). The `## User task inbox` is also where the user answers questions under `Blocked`; processed lines are removed and preserved in the decision/completion history. See the development guide for recursive planning, parallel execution, and the immediate `QUEUE: SYNC` handoff signal.
