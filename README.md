# BSME Reviewer

A browser-based engineering learning system built around one unified, typed knowledge-to-assessment engine.

## Unified question architecture

The active architectural migration and acceptance contract is tracked in [#875](https://github.com/Afthen/bsme-reviewer/issues/875). This README defines the intended direction; subsystem documents and implementation are being reconciled against it.

**Generated Problems and MCQ Review are first-class assessment modes of one engineering-question system, not separate content engines.** The system discovers engineering knowledge and constructs assessable questions from shared typed domain models. Numerical problems, conceptual and scenario MCQs, word problems, proportionality questions, multi-step scenarios, and cross-subject assessments use the same canonical concepts, relations, constraints, validation, provenance, and solution evidence. Their presentation, response interaction, scoring policy, and mastery evidence may differ; their underlying engineering truth must not be duplicated.

The architecture is compiler-oriented and TypeScript-first:

- **Canonical source:** strict TypeScript defines domain concepts, quantities, relations, constraints, derivations, assessment contracts, and runtime services. Hand-authored JavaScript is not an application source of truth.
- **Generated JavaScript:** browser-executable JavaScript is deterministic compiler output from TypeScript. Generated files are never edited manually; the checked-in/runtime-consumed output must be reproducible and verified against its TypeScript source.
- **Discovered knowledge:** topic relationships, cross-topic connections, prerequisite paths, and multi-resolution knowledge/assessment DAGs are derived from canonical typed facts and constraints at runtime. Curated metadata may seed or constrain discovery, but manually maintained graph edges and duplicated topic maps are not authoritative.
- **One question model:** a common typed question representation supports conceptual, qualitative, proportional, numerical, and scenario-based items. Response formats (MCQ, constrained numeric entry, and structured multi-step response) are adapters over that representation.
- **One physical truth pipeline:** generated problems and numerical MCQs share dimensional admission, quantity-kind validation, domain constraints, equation/relation selection, independent ground truth, and explainable solution paths. Distractors are generated from explicit misconception/error models and must never compromise the unique correct answer.
- **First-class assessment modes:** MCQ, constrained numerical entry, and structured multi-step work remain independently configurable learner experiences with appropriate scoring, feedback, persistence, and mastery semantics. Shared knowledge does not imply that unlike evidence or denominators are blindly merged.
- **Runtime composition:** the system can discover meaningful cross-subject relations and compose new problem premises and question variants without requiring a manually authored bank or graph for every combination. Discovery must be bounded, deterministic where required, explainable, provenance-bearing, and fail closed when evidence is insufficient.

The migration is architectural, not a compatibility exercise. When an old boundary or duplicated representation conflicts with the unified model, replace it rather than preserving it indefinitely. Existing learner data must be handled through an explicit, tested migration policy; it must not dictate the new domain architecture.


The application uses native browser ES modules. It is a local browser application; generated-problem progress is stored in `localStorage`. Previously imported MCQ banks remain on-device in `IndexedDB` for existing users; the student interface no longer offers bank uploads. Learner records are not uploaded to the KaTeX asset CDN. The three version-pinned KaTeX 0.19.1 assets use verified SRI, but their requests still disclose ordinary network metadata such as IP address and request timing to jsDelivr. If the CDN is unavailable, math is shown as literal TeX source; this is not full offline rendering.

## Documentation

| Guide | What it covers |
|---|---|
| [Interface System](docs/interface-system.md) | GitHub Primer Product UI patterns, semantic tokens, component behavior, responsive and accessibility rules. |
| [Browser Testing](docs/browser-testing.md) | Canonical Playwright harness, isolated browser cases, local setup, interaction rules, and failure artifacts. |
| [Agent Instructions](AGENTS.md) | Repository-specific development workflow, runtime, verification, and delivery conventions. Product behavior belongs in the README and subsystem documentation. |
| [Agent Workspace](docs/agent-workspace.md) | Exact-SHA ephemeral execution, registered task profiles, bounded requests, checkpoints, artifacts, and Level 0 fallback. |
| [Agent Events](docs/agent-events.md) | Source-native event identity, versioned metadata, commit correlation, and audit boundaries. |
| [Agent Responsibility Matrix](docs/agentic-responsibility-matrix.md) | Agent/system responsibility boundaries, enforcement paths, and verified adoption status. |
| [Repository Audit (2026-12-25)](docs/repository-audit-2026-12-25.md) | Durable audit findings, unresolved risks, historical work to re-intake, and continuation priorities. |
| [Per-chat Agent Initiation](docs/agent-chat-initiation.md) | Reusable session bootstrap that points agents to canonical policy, audit evidence, and the #875/#879 workstream. |
| [Architecture](docs/architecture.md) | Unified engineering knowledge and question generation, runtime discovery, assessment modes, TypeScript compilation, and persistence boundaries. |
| [Engineering Knowledge Discovery](docs/engineering-knowledge-discovery.md) | Canonical engineering evidence, runtime discovery, multi-resolution DAG projections, cross-subject premise composition, unified question models, and coverage evidence. |
| [Local Data and Privacy](docs/local-data-and-privacy.md) | Browser storage inventory, portable mastery export/import scope, retention, deletion, and external asset privacy boundary. |
| [Spatial Models](docs/spatial-models.md) | Physical 2D scene models, constraints, proportional projection, topic adapters, and visual verification. |
| [Spatial Composition](docs/spatial-composition.md) | Renderer-independent recursive component definitions, parameterized instances, local frames, typed ports, connections, and validation boundaries. |
| [Spatial Layout Strategies](docs/spatial-layout-strategies.md) | Capability-based domain-aware layout strategies, physical geometry preservation, schematic DAG arrangement, and explicit unsupported outcomes. |
| [Spatial Vertical Slices](docs/spatial-vertical-slices.md) | Executable recursive physical geometry and typed process-schematic compositions, with independent domain oracles and real-app visual verification. |
| [Spatial SVG Renderer](docs/spatial-svg-renderer.md) | Projection-only accessible SVG rendering from validated semantic projections and layout results. |
| [Spatial Extension Guide](docs/spatial-extension-guide.md) | Contributor workflow for adding an independent domain family through existing composition, projection, strategy, and renderer contracts. |
| [Spatial SVG Evidence Atlas](docs/spatial-svg-atlas.md) | Multiscale, vector-preserving evidence composition, source SVG contracts, manifests, and resource budgets. |
| [Spatial Domain Semantics](docs/spatial-domain-semantics.md) | Domain/geometry/layout/rendering ownership, representation semantics, constraint classes, solver capabilities, diagnostics, and independent vertical-slice oracles. |
| [Units and Formulas](docs/units-and-formulas.md) | Engineering-wide unit coverage, SI/US/CGS systems, dimensional and quantity-kind semantics, conversion models, formula syntax, and source traceability. |
| [Derivations and Display](docs/derivations-and-display.md) | First-principles derivation graphs and textbook-style mathematical rendering conventions. |
| [Mastery](docs/mastery.md) | Formula evidence, material-weighted aggregation, problem selection, and practice exposure. |
| [Adaptive Learning Evidence](docs/adaptive-learning-evidence.md) | Durable research synthesis, deterministic personalization loop, heuristic decisions, and validation protocol. |
| [Learning Design](docs/learning-design.md) | Normative pedagogical requirements: outcomes, retrieval, diagnosis, scaffolding, interleaving, conceptual learning, cross-domain knowledge, notation, analytics, validation, and accessibility. |
| [Constant Classification](docs/constant-classification.md) | Scientific parameter classes, goal eligibility, and sampled physical values. |
| [Multiple-Choice Review](docs/multiple-choice.md) | MCQ as a first-class response/assessment mode, bank import transition, distractor models, and assessment evidence. |

## Local static run

From a clean checkout, generate the topic registry before serving the application:

```sh
npm ci
npm run gen:registry
npm run verify:types
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The app uses native ES modules and must be served over HTTP; do not open `index.html` through `file://`. The generated topic registry is derived output (currently transitional)—never hand-edit `src/topics/index.js`; the target curriculum projection is discovered from typed knowledge rather than manually synchronized topic/bank registries. For Playwright setup, supported browser versions, and verification commands, follow [Browser Testing](docs/browser-testing.md).

## Unit converter

Interactive unit conversion uses an in-place dial over the fraction slot being edited. Vertical navigation follows equivalent forms declared by the unit decomposition registry; horizontal navigation selects registered variants for the focused slot. The dial does not create prefixes or compound expressions outside the unit catalog contract. The converter card starts from a neutral value of 1; the caller cannot pass a generated problem answer into its initial value. It presents the value, source unit, converted result, target unit, and factor-label derivation together.

## Project invariants

- Fix root causes rather than symptoms.
- Audit dimensional validity before equation evaluation or solver admission. Strict unit contracts fail closed on mismatches or unresolved units; known mismatches are never evaluated. Dimensionful empirical coefficients and reference quantities are explicit typed variables, not dimensionless numeric literals.
- Preserve canonical equation identity across topic leaves. Topic-specific dimensional admission belongs in a sidecar keyed by equation identity and schema; solver relations are identity-preserving filtered projections of the canonical inventory.
- Keep physical equations free of unit-conversion logic.
- Maintain one canonical source for topics, equations, and a source-backed engineering-wide unit catalog.
- Compose generated problem statements from ordered semantic blocks and typed inline segments; structured collections become tables through shared metadata rather than topic-specific markup.
- Cover documented units used across engineering disciplines, not only units currently present in topic schemas; audit coverage against authoritative standards and handbooks.
- Keep linear, affine, logarithmic, contextual, and lookup-based measurement scales semantically distinct; never invent a universal conversion for a reference-dependent scale.
- Keep generated-problem ground truth independent of the solver.
- Keep engineering diagrams derived from validated spatial models; SVG is a rendering output, never the physical source of truth.
- Preserve planar proportions and topology; reject underdetermined or contradictory geometry rather than inventing plausible-looking coordinates.
- Keep assessment evidence semantically typed. Shared question generation does not authorize merging unlike scoring denominators or mastery evidence; retain independent projections where their measurement semantics differ.
- Keep internal activity-progress orchestration thin; visible Study Modes remain independent multi-select controls, while one bottom-of-launcher CTA creates a finite session over all selected modes and curriculum scope. The queue composes mode-specific response/presentation adapters over shared question generation; it does not merge unlike scoring policies or mastery evidence ledgers.
- Keep the Study/Test launch preference separate from selected Study activity types and Curriculum scope. Test presentation filters to selected Problem Generation and MCQ Review without clearing hidden activity selections.
- Keep one session-level question-count preference independent of selected activity modes and curriculum scope. Study is untimed. Test alone has an optional whole-session deadline; zero disables it. Active session plans snapshot the quota, queue, and deadline so later launcher changes cannot mutate in-progress work.
- Keep Study Modes selection independent from curriculum scope. One discovered curriculum/knowledge projection can expose all eligible assessment modes without requiring parallel topic and bank taxonomies.
- Enforce knowledge-state isolation with allow-listed exercise projections and unique visible prerequisite-chain inference; keep equation-identification candidates selectable and assess only after learner commitment. Reuse a problem snapshot only when a recipe explicitly declares a shared scenario bundle.
- Preserve learner decision ownership: do not reveal the intended answer by disabling alternatives before the learner commits; assess explicit reasoning-bearing choices and give diagnostic feedback. Rejection feedback must not disclose the correct output variable or next equation; distinct equation/output hypotheses are separate evidence, while identical retries are idempotent.
- Isolate learner knowledge from ground truth: learner-facing derivations and tools may use only givens and demonstrated answers; the unit converter always starts at 1 and cannot receive a hidden problem answer.

## Curriculum and licensure coverage

The source-backed PRC MELE and CHED BSME competency framework, including evidence rules and current coverage limitations, is documented in [Curriculum and licensure coverage](docs/curriculum-coverage.md). Coverage is not claimed from topic names or bank counts alone.
