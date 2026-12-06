# Architecture

BSME Reviewer is a browser-based engineering study application with independent learning engines, a shared typed curriculum projection, and a unified Study-session orchestrator:

- **Generated problems:** multi-step engineering problems built from topic equation inventories, a shared algebra/unit engine, and independently calculated ground truth.
- **Multiple-choice review:** repository question banks, with separate study and exam workflows. Previously imported local banks remain readable/removable for existing users; new bank uploads are not exposed.
- **Study activities:** one learner-controlled, finite session queue that cycles through the selected modes and typed curriculum scope. It coordinates independent engines without merging scoring, evidence, or persistence domains.

The generated-problem curriculum focuses on Mechanical Engineering subjects, including Machine Design, HVAC/Air Conditioning, and Powerplant Design. MCQ banks remain an independent registry and content domain; the user-facing curriculum projection composes both registries without inserting MCQ records into the generated-problem topic catalog.

## Generated-problem pipeline

- Each topic is a **leaf module** containing its variable schema, canonical equation inventory, and independent ground-truth generator.
- Generated problem statements are ordered documents of semantic content blocks with typed inline segments, not monolithic topic-authored HTML. The shared composer derives tabular blocks from variable collection metadata and chooses a semantic insertion slot; renderers own presentation. Topic modules declare data meaning, never table markup or fixed layout.
- The equation inventory includes solver-capable and derivation-only equations. The solver uses a derived projection; it does not replace or redefine the canonical inventory.
- The shared AST-based formula and algebra engine handles symbolic operations. Do not use `eval`, `new Function`, regex-based formula rewriting, or a runtime CAS dependency.
- The graph/problem engine selects reachable targets dynamically. Topics do not hardcode fixed givens, starting points, or goal lists.
- `system.js` computes physical ground truth independently of the solver. It may use the unit converter at representation boundaries, but must not call the solver to calculate the physical result.
- `createSystem({ sys })` accepts `"SI"` or `"US"` and returns the selected system, unit map (`_u`), display names (`_names`), and values for every non-abstract schema variable.
- Problem generation may pass validated topic-specific factory settings through `generateProblem(..., { systemOptions })`; the selected SI/US/MIXED mode always controls `sys` and cannot be overridden by those settings.
- Generation order is physical values first, display-unit selection second, and neatification last. Source draws use canonical schema units without rounding; the completed state is projected into SI/US or mixed display units using the actual sampled magnitudes. Independent givens are then snapped to the nearest feasible clean-grid values in their selected units, except variables whose schema declares `snap: false` because independent neatification would break a coupled conservation invariant. `typical` ranges narrow candidates when present but are not required; declared physical domains and cross-variable topic/equation constraints are rechecked after each proposed snap, with bounded fixed-point retries for values initially blocked by another given. Dependent answers are recomputed from the snapped givens. Variables in conservation-coupled source states can opt out with `snap: false`; do not independently round them and then weaken or bypass the domain oracle.
- Physical-domain constraints are declared in variable schemas (`domain`), on equations (`constraints`), or at topic level for whole-model invariants. Bounds are expressed in canonical schema units and enforced after converting sampled/display values back to those units. Generated source states, givens after snapping, and solved outputs outside a declared domain are rejected and the problem draw is retried.

## Physical 2D spatial models

New generated problems carry only the `projection-layout` spatial-view variant alongside their text statement. Topic registration rejects the legacy `createSpatialModel` adapter. The `legacy-model` variant is retained only when restoring serialized version-2 sessions that already contain a flat spatial model; it is not a generation path. Spatial views derive from the same resolved physical state and remain outside equation solving, scoring, and mastery.

- `src/core/spatial_model.js` owns the legacy high-level planar representation, entity references, constraint validation, deterministic coordinate propagation, topology checks, world bounds, and uniform-scale projection. It remains explicit for unmigrated consumers only.
- `src/core/spatial_physical_view.js` projects recursive component-local geometry into the physical-preservation strategy; `src/core/spatial_geometry.js` owns renderer-neutral affine transforms and geometry bounds. The bevel and shaft topic adapters use this shared path on candidate #292.
- `src/ui/spatial_scene_view.js` renders legacy-model payloads only for previously saved version-2 sessions. All current topic adapters use semantic composition, validated projection/layout, and `src/ui/spatial_svg_renderer.js`; no new generated problem can enter the legacy renderer. SVG is terminal output; never infer engineering geometry by inspecting or editing SVG strings.
- Topic adapters live beside their topic systems. They convert the generated SI/US state into one canonical geometry unit and declare the actual spatial relationships.
- The shaft-span adapter enforces `L = a + b`; the spur-gear adapter enforces tangent pitch circles and center distance `C = r_1 + r_2`; the thick-cylinder adapter enforces concentric radii and `t = r_o - r_i`; the straight-bevel adapter models intersecting right-angle shaft axes, a common pitch-cone apex/generator, cone distance, pitch-cone angles, and face width in an axial section. Boiler, open-feedwater, and combustion process adapters use explicit process-topology projections rather than physical scale geometry. Models carry captions that distinguish proportional physical geometry from conventional schematic symbols or omitted profiles.
- The generic model supports points, segments, arrows, polygons, circles, dimensions, and labels. Constraints include horizontal/vertical alignment, coincidence, distance, ordering, offsets, parallelism, and perpendicularity. The propagation solver resolves only explicitly determined coordinate relationships; underdetermined geometry must fail rather than be guessed.
- Projection uses one scale factor for both planar axes. Label placement is collision-aware, and desktop/mobile browser screenshots are required to verify the rendered result. A passing SVG parse or source-code review is not visual acceptance.

See [Spatial Models](spatial-models.md) for the model contract and visual acceptance checklist.

## Topics and taxonomy

- Topic source folders are the canonical generated-problem curriculum structure. `scripts/gen_registry.js` generates runtime manifests. The Pages build and browser-performance workflow run it before serving/publishing, so the generated equation-material manifest is available at startup and the mastery sidebar does not need to dynamically import every topic leaf.
- Topic leaves are the only places for topic `index.js` files. Do not add subject/category barrel files or edit generated indexes manually.
- When `categoryPath` is declared, it must match the actual directory hierarchy.
- Shared equations retain one canonical identity and remain topic-agnostic. Taxonomy metadata belongs to the generated topic manifest, not to equation objects.
- Keep incompatible physical assumptions or operating regimes in separate topic leaves. A topic's single generated system must satisfy all solver-capable equations in its connected state.

### Shared curriculum projection

- `src/ui/topic_mastery_tree.js` is a presentation projection over the generated topic manifest and the independent MCQ bank manifest. It is the single user-facing curriculum selector.
- Generated-problem topics and MCQ banks remain typed leaves with their original IDs. Each registry remains authoritative for its own content, taxonomy metadata, and persistence.
- Internal projection keys are namespaced by node type, so independent topic IDs, MCQ bank IDs, and taxonomy labels cannot alias even when their literal strings match.
- Parent selection operates on the union of descendant topic IDs and MCQ bank IDs. A parent is checked only when all descendants are selected and indeterminate when only some are selected.
- Topic IDs and MCQ bank IDs are persisted separately. The projection never writes MCQ content or mastery into the generated-problem topic registry.
- Formula mastery aggregates only formula evidence. MCQ mastery is displayed on its MCQ-bank leaf and remains in the MCQ ledger; unlike evidence domains are never averaged together.
- Legacy imported MCQ banks appear as leaves in this same tree and can be removed there; the student interface does not offer a new-bank importer. There is no second header dropdown or separate MCQ mastery sidebar.

## Study Modes and unified Study sessions

- The header has no separate Study, Problems, or MCQ tabs. The Curriculum & Mastery sidebar begins with **Study Modes**, where Problem Generation, MCQ Review, Equation Identification, and Unit Conversion are independent multi-select choices presented as a Primer checkbox ActionList. Multiple modes may remain selected simultaneously, and their selected order persists.
- A mode toggle updates its visible state and persisted preference immediately. Toggling a mode does not launch an activity or mutate an in-progress activity.
- The main Study view begins with an independent **Study / Test** launch-mode selector, before the activity list. This preference is separate from selected Study activity types and Curriculum scope.
- In **Study** mode, one session includes every selected activity type. In **Test** mode, the queue includes only selected Problem Generation and MCQ Review activities; Equation Identification and Unit Conversion are excluded for that launch without removing or rewriting their sidebar selections. Returning to Study restores their participation.
- The mode selector and MCQ launcher settings persist independently from the activity-selection set. MCQ settings contain one question count plus separate Study per-question and Test total-timer durations. A duration of zero disables that timer.
- The MCQ row exposes its question count and the timer appropriate to the current launch mode. Each cycle's MCQ activity loads all selected banks into one MCQ-owned pool and selects the requested bounded count. Study uses the existing one-question-at-a-time flashcard workflow and restarts its timer per question. Test uses the existing scrollable Exam sheet, defers grading until submission or total-timer expiry, and submits automatically on timeout. The existing MCQ summary, answer evaluation, and question-level mastery remain authoritative.
- Problem Generation participates in Test mode through its existing generated-problem engine. Test filtering and the MCQ exam sheet do not merge its content, scoring, persistence, or mastery with MCQ. The launcher has one primary bottom-of-list session CTA and a compact 1–5 cycle goal; it does not expose a second per-activity launch path or a separate multi-step session-builder panel.
- One launch creates one versioned plan containing all currently eligible selected modes, selected topic IDs, selected MCQ bank IDs, the requested cycle goal, and a deterministic seed. The recipe round-robins across selected modes; topic-based activities visit every selected topic once per cycle, MCQ uses one pooled activity over all selected banks, and Unit Conversion contributes one topic-independent activity per cycle.
- The default goal is one complete cycle; the learner may choose up to five cycles or end the session early. The session bar reports cycle and queue position, not mastery. The immutable queue and cursor persist across refresh and restore; changing the curriculum selection after launch does not rewrite the active session's scope.
- Interrupted work resumes automatically when the learner returns to Study; no separate resume confirmation or blocked launcher is inserted. A learner who prefers another activity can choose **End session**, then **Back to study activities**. The activity-state engine also supports explicit scenario bundles where a scenario is deliberately authored. The Study UI does not create cross-mode bundles. Problem and equation activities without an explicit bundle own separate generated-problem snapshots; an explicitly bundled activity restores its exact shared snapshot and fails closed if that snapshot is missing.
- Activity adapters dispatch to the existing problem view, MCQ Study workflow, symbolic equation-path validator, and unit-conversion exercise. They retain independent scoring and mastery ledgers.
- Problem-solving completion requires all visible solution steps to be answered; a learner may explicitly skip an activity or end the current activity flow.
- Eligible numerical solution steps with an authored equation-derivation DAG present three linked layers: the active canonical governing principle, a system-variant-aware symbolic application formed by direct substitutions represented by the DAG edges, and the numeric instance rendered from the learner-knowledge projection. The instance receives only explicit givens and correctly answered steps, never hidden ground-truth values. Its final boxed target result is suppressed while that target is absent from learner knowledge; it becomes visible only after the target is a given or a correctly answered step. Unsupported graph transformations fail closed to the existing derivation display; canonical equation identities remain the only formula source.
- Learner-facing derivations use a knowledge projection: numeric substitutions are limited to explicit givens and correctly answered steps, never the complete hidden ground-truth state. The unit converter starts at the neutral input `1` and its API does not accept a problem answer. If an independent relation can derive the current target from demonstrated knowledge, that relation is rendered instead of one that consumes an unanswered prerequisite. If no independent path exists, a correct downstream answer may infer and greenlight only the unique visible prerequisite chain, following one unanswered direct parent at a time; stop at branching, missing, faded, or cyclic dependencies, or when an ancestor has an independent route. An available independent path prevents inferred credit for that ancestor.
- Equation identification presents givens, targets, and the eligible equation inventory as mathematical symbols. The dependency graph defines mathematical reachability, not a pedagogical answer order: candidate visibility, mathematical applicability, and assessment are separate contracts. Every eligible equation remains inspectable and selectable; the learner proposes both an equation and the quantity to isolate. A pure symbolic assessor checks whether the other quantities are known, whether the proposed output is isolatable, and whether it contributes to the requested target, then returns a diagnostic reason. The UI never disables alternatives to reveal the correct next equation. KaTeX rendering is explicit where available, with a readable fallback when the renderer is unavailable. The path validator accepts any valid route rather than forcing the generator's reference path and never needs numeric solution values.
- Equation-identification success/failure evidence and work exposure use the approved `phi(-2)` weight. Numerical problem-solving remains full weight. MCQ question mastery remains independent.
- Unit conversion uses only registered unit choices and canonical conversion semantics, including affine temperature point/delta rules. Its mastery ledger is keyed by physical dimension and quantity kind and remains independent of formula and MCQ mastery.
- The activity summary reports activity counts and MCQ accuracy without averaging unlike mastery domains.
- Interrupted activities preserve problem state, equation-path selections, unit-conversion answer/attempt state, and MCQ question projections/answers. A generated-problem draft preserves its entered value, wrong/partial classification, and learner-visible diagnostic text across refresh; restoration redraws that diagnostic without recording another attempt. MCQ restoration revalidates source fingerprints against the current bank.

## Data flow and persistence

- The browser app uses native ES modules; there is no bundler.
- KaTeX is loaded from a CDN.
- Generated-problem progress, the selected Study Modes, and active activity progress use browser `localStorage`. Standalone problem practice has its own snapshot key; Study stores each independent problem activity separately and derives a shared snapshot key only for an explicitly bundled activity.
- Previously imported MCQ banks remain in `IndexedDB` for existing users; new uploads are not offered in the student interface.
- The application is a local browser application, not a server-backed multi-user service.

For the rationale behind these boundaries, see [Engineering Philosophy](engineering-philosophy.md). For authoring rules, see [Topic Authoring](topic-authoring.md).

## Problem statement composition

- `buildProblemStatementDocument` creates an ordered semantic block sequence; `buildProblemStatement` renders it to the existing HTML-string boundary used by generated problems, sessions, and audits.
- Paragraph content uses typed inline segments such as text, strong emphasis, variables, units, TeX values, and math groups. Text and metadata labels are escaped by the shared renderer; topic modules do not author HTML.
- Variable metadata may declare `statementCollection` with collection identity, sample index, column identity/label/order, table title, and row label. The generic composer groups values by collection and index, creates one row per sample, and orders columns and sample indexes deterministically.
- The shared composer chooses an insertion position for semantic content blocks between the opening context and requested task. Tests can inject a deterministic position chooser; topic modules do not hardcode page placement.
- Block and inline renderers are registered centrally. New statement content types extend the renderer contract without adding topic-specific markup to the problem view.
- Inline segment renderers are registered by semantic type and may be unregistered by their owner. Unknown segment types fail explicitly instead of silently disappearing.


## Spatial extension proof

The spatial platform is extended by domain-owned modules rather than a central diagram-family switch. A domain extension defines its own reusable components, typed ports, domain oracle/validator, and semantic projection, then supplies an existing capability-compatible layout strategy and renderer. The executable open-belt-drive example in `src/spatial_extensions/open_belt_drive.js` demonstrates a new mechanical domain using reusable pulley instances, a typed flexible-belt connection, independently derived pitch-length/speed-ratio data, physical-preservation layout, and the generic SVG renderer. Its test is `test/spatial_extension_proof_test.js`. This is an extension proof, not a production generated-problem topic adapter or a claim that the renderer draws belt wrap/contact geometry. See [Spatial Extension Guide](spatial-extension-guide.md).
