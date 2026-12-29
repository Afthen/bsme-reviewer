# BSME Reviewer

A browser-based engineering learning system built around one unified, typed knowledge-to-assessment engine.

## What it is

BSME Reviewer helps a learner understand engineering, choose and apply appropriate methods, solve correctly and independently, retain knowledge, and transfer it to unfamiliar situations. Generated Problems and MCQ Review are first-class assessment modes of one engineering-question system, not separate content engines.

## Unified question architecture

- **Canonical source:** strict TypeScript in `src/` defines domain concepts, quantities, relations, constraints, derivations, assessment contracts, and runtime services. Hand-authored JavaScript is not an application source of truth.
- **Generated JavaScript:** browser-executable JavaScript is deterministic compiler output from TypeScript. Generated files are never edited manually.
- **Discovered knowledge:** topic relationships, prerequisite paths, and cross-subject connections are derived from canonical typed facts at runtime.
- **One question model:** a common typed question representation supports conceptual, qualitative, proportional, numerical, and scenario-based items.
- **One physical truth pipeline:** generated problems and numerical MCQs share dimensional admission, quantity-kind validation, domain constraints, independent ground truth, and explainable solution paths.
- **Local-first data:** generated-problem progress is stored in `localStorage`; imported MCQ banks stay on-device in `IndexedDB`. Learner records are not uploaded.

## Where the code and docs live

- Application source: `src/`
- Tests: `test/`
- CI and governance scripts: `scripts/`
- Documentation index: [docs/documentation-index.md](docs/documentation-index.md)
- Key docs: [Architecture](docs/architecture.md), [Learning Design](docs/learning-design.md), [Agent Instructions](AGENTS.md), [Agent Workspace](docs/agent-workspace.md)

## Local static run

From a clean checkout, generate the topic registry before serving the application:

```sh
npm ci
npm run build
npm run verify:types
python3 -m http.server 8000
```

The generated topic registry is derived output. Open `http://localhost:8000` in a browser. The app uses native ES modules and must be served over HTTP; do not open `index.html` through `file://`. For Playwright setup and verification commands, follow [Browser Testing](docs/browser-testing.md).

## Unit converter

Interactive unit conversion uses an in-place dial over the fraction slot being edited. Vertical navigation follows equivalent forms declared by the unit decomposition registry; horizontal navigation selects registered variants for the focused slot. The dial does not create prefixes or compound expressions outside the unit catalog contract. The converter card starts from a neutral value of 1; the caller cannot pass a generated problem answer into its initial value.

## Curriculum and licensure coverage

The source-backed PRC MELE and CHED BSME competency framework, including evidence rules and current coverage limitations, is documented in [Curriculum and licensure coverage](docs/curriculum-coverage.md). Coverage is not claimed from topic names or bank counts alone.

## Product invariants

Product invariants and development conventions live in [AGENTS.md](AGENTS.md) and the subsystem docs linked from [docs/documentation-index.md](docs/documentation-index.md).
