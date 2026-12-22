# BSME Reviewer

A browser-based study tool for engineering problem solving and multiple-choice review.

The project has two independent learning engines coordinated by a unified Study experience:

- **Generated Problems** — multi-step engineering problems built from topic equation inventories, shared algebra and unit engines, and independent numerical ground truth.
- **Multiple-Choice Review** — repository question banks with separate study and exam workflows. Previously imported local banks remain available to existing users, but new bank uploads are no longer exposed in the student interface.
- **Study activities** — independently multi-selectable modes orchestrated by one immutable, finite question queue. A deterministic round-robin planner allocates the session-wide question quota across eligible activity/topic/bank lanes; each generated problem, equation-identification task, unit-conversion prompt, and MCQ item counts as one learner-facing question. MCQ bank identities remain bank-scoped, and each activity retains its own engine, scoring, and mastery ledger.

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
| [Architecture](docs/architecture.md) | The two learning engines, Study orchestration, generated-problem pipeline, topic taxonomy, and persistence boundaries. |
| [Engineering Knowledge Discovery](docs/engineering-knowledge-discovery.md) | Canonical constraint theory, admissible-state semantics, cross-topic discovery, composition/elimination, and evidence-grounded premise planning. |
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
| [Learning Design](docs/learning-design.md) | Normative pedagogical requirements: outcomes, retrieval, diagnosis, scaffolding, interleaving, conceptual learning, cross-domain knowledge, notation, analytics, validation, and accessibility. |
| [Constant Classification](docs/constant-classification.md) | Scientific parameter classes, goal eligibility, and sampled physical values. |
| [Multiple-Choice Review](docs/multiple-choice.md) | MCQ bank layout, imports, persistence, and separation from generated-problem mastery. |

## Local static run

From a clean checkout, generate the topic registry before serving the application:

```sh
npm ci
npm run gen:registry
npm run verify:types
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The app uses native ES modules and must be served over HTTP; do not open `index.html` through `file://`. The generated topic registry is derived output—never hand-edit `src/topics/index.js`. For Playwright setup, supported browser versions, and verification commands, follow [Browser Testing](docs/browser-testing.md).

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
- Keep MCQ question-bank mastery and unit-conversion mastery separate from generated-problem formula mastery. Project every bank's denominator and ledger evidence independently of current selection; an unattempted populated bank is "Not assessed", not observed 0% mastery, and checkbox selection never changes the low-to-high mastery order.
- Keep internal activity-progress orchestration thin; visible Study Modes remain independent multi-select controls, while one bottom-of-launcher CTA creates a finite session over all selected modes and curriculum scope. The queue is orchestration only and never merges the engines or evidence ledgers.
- Keep the Study/Test launch preference separate from selected Study activity types and Curriculum scope. Test presentation filters to selected Problem Generation and MCQ Review without clearing hidden activity selections.
- Keep one session-level question-count preference independent of selected activity modes and curriculum scope. Study is untimed. Test alone has an optional whole-session deadline; zero disables it. Active session plans snapshot the quota, queue, and deadline so later launcher changes cannot mutate in-progress work.
- Keep Study Modes selection independent from curriculum content selection; persist each state under its own owner. One typed curriculum projection displays generated-problem topic leaves and MCQ-bank leaves together, while their registries, IDs, and mastery ledgers remain separate. Modes are independent and can be selected together in user-defined order.
- Enforce knowledge-state isolation with allow-listed exercise projections and unique visible prerequisite-chain inference; keep equation-identification candidates selectable and assess only after learner commitment. Reuse a problem snapshot only when a recipe explicitly declares a shared scenario bundle.
- Preserve learner decision ownership: do not reveal the intended answer by disabling alternatives before the learner commits; assess explicit reasoning-bearing choices and give diagnostic feedback. Rejection feedback must not disclose the correct output variable or next equation; distinct equation/output hypotheses are separate evidence, while identical retries are idempotent.
- Isolate learner knowledge from ground truth: learner-facing derivations and tools may use only givens and demonstrated answers; the unit converter always starts at 1 and cannot receive a hidden problem answer.
