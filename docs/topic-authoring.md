# Topic Authoring

Topic folders are the current authoring and migration partitions, not the canonical curriculum graph. The canonical model is typed engineering facts, relations, constraints, assumptions, and provenance; runtime discovery derives cross-topic and curriculum projections from that model. Existing generated registries are transitional outputs. Do not add new manually synchronized topic/bank maps.

## Topic structure and taxonomy

- A legacy topic leaf may contribute variable metadata, canonical relations, physical constraints, source evidence, and an independent oracle. It is not a separate question-generation engine or an authoritative curriculum node.
- Author first-party runtime and topic modules in strict TypeScript. Any browser `.js` counterpart is compiler output, never hand-edited. Do not add new hand-authored JavaScript topic modules.
- Treat category/course/subject labels as classification metadata, not semantic relationships or prerequisite edges. Directory placement alone does not prove a curriculum or physical dependency.
- Shared equations retain one canonical identity and remain topic-agnostic. Taxonomy metadata belongs to the generated topic manifest, not to equation objects.
- Keep incompatible physical assumptions or operating regimes as separate model variants. They may participate in cross-model composition only through explicit, validated boundary relations; do not force them into one equation system.

## Knowledge and assessment authoring

- Preserve equations, quantity metadata, physical domains, assumptions, and source provenance as canonical facts. Solver-ready relations and curriculum/knowledge graphs are derived projections.
- Similar variable names or compatible dimensions produce discovery candidates, not automatic equivalence. Cross-topic composition requires a validated boundary equality or another explicit physical connection.
- Do not author prerequisite DAGs, topic-pair matrices, or parallel question banks to fill perceived gaps. Discover connections from typed facts; record uncertainty and fail closed when evidence is insufficient.
- The shared assessment contract supports conceptual/theoretical and scenario MCQs, numerical MCQs, word/scenario problems, proportionality questions, multi-step MCQs, and structured multi-step assessments. Response modes are limited to single-choice, constrained numeric, and structured fields with explicit deterministic grading; open-ended prose, essays, and free-response questions are out of scope. A topic contributes engineering knowledge and independent truth, not a topic-specific MCQ engine.
- Numerical MCQs and constrained numeric or structured numeric fields must use the same physical validation and independent oracle. MCQ distractors must come from explicit misconception models and produce exactly one defensible correct option.

## Equation inventory

- Include both solver-capable and derivation-only equations in the canonical inventory.
- The solver consumes a derived projection; it does not replace or redefine the canonical inventory.
- The graph/problem engine selects reachable targets dynamically. Do not hardcode fixed givens, starting points, or goal lists in topic definitions.
- Empirical correlations must be explicitly classified. A strict unit requirement alone does not make a relation empirical; dimensional consistency alone does not prove a relation universal.
- Every engineering constant, table value, and coefficient needs a traceable source comment. Do not invent references or course data.
- Application-specific reference tables may select values for variables already present in a topic schema and feed the existing equation graph. Do not introduce a parallel governing equation or duplicate sizing path merely to consume a table.
- Keep reference-only coefficients and comparison values as metadata, separate from solver-capable relations. A reference value such as a tabulated design factor must not become a governing equation unless the underlying physical/empirical model is explicitly intended, classified, sourced, and validated.

## Variable schema and ground truth

- After migration, `system.ts` is the canonical source for physical ground truth and its generated JavaScript output must compute it independently of the solver. Existing `system.js` modules are migration inputs and must retain the independent-oracle boundary until replaced.
- It may use the unit converter at input/output representation boundaries, but must not call the solver to calculate the physical result.
- `createSystem({ sys })` accepts `"SI"` or `"US"` and returns the selected system, unit map (`_u`), display names (`_names`), and values for every non-abstract schema variable.
- The legacy numerical generator may pass validated model-specific factory settings through `generateProblem(..., { systemOptions })`; `sys` is controlled by the selected SI/US/MIXED mode and cannot be overridden by `systemOptions`. Preserve these semantics while moving generation into the shared typed question pipeline; do not create a second MCQ-specific truth path.
- Prefer computing one canonical SI ground-truth state and projecting it at the representation boundary with `projectTopicSystem(varsDb, values, sys, usUnits)` when SI and US are the same physical model expressed in different units. This avoids maintaining duplicated SI/US equations.
- Random source draws must remain raw canonical physical values. Do not choose a display unit or apply `snapClean` inside `makeDraw`; the shared generator selects units from the completed physical values, then snaps independent givens to feasible clean-grid values in those selected units, and finally recomputes dependent values. `typical` is an optional sampling preference, not a prerequisite for neatification; declared physical domains and cross-variable constraints govern feasible snaps. This order applies to SI, US, and mixed-unit problems.
- Keep separate system-specific calculations only when the underlying physical assumptions or operating regimes genuinely differ; do not force distinct models through a generic projection.
- The shared projection helper validates the requested system, requires every schema variable to be present, and converts values using the declared schema unit and explicit US target-unit map.

## Physical-domain constraints

- Declare physically admissible ranges on variable metadata with `domain`, for example `domain: { min: 0, minInclusive: false }` for a strictly positive length or modulus.
- Domain bounds are expressed in the variable schema's canonical `unit`, never in a sampled/display unit.
- Use equation-level `constraints: [{ variable: "x", domain: { min: 0 } }]` when an admissibility rule belongs to a particular equation or physical model rather than every use of that variable.
- Equation constraints may also express cross-variable inequalities, e.g. `{ left: "b", operator: "<", rightVariable: "L" }`. Both sides are converted to the left variable's canonical unit before comparison.
- Topic-level `constraints` apply to every generated configuration, including when the constrained equation is not selected in the learner's solution path. Use these for whole-model geometric or operating-envelope invariants.
- The shared problem generator converts values back to canonical units and validates source states, givens after rounding, and every solved output. An invalid physical state rejects the draw; it must never be presented as a valid answer.
- Do not impose blanket positivity on signed quantities (forces, moments, stresses, coordinates, or temperatures with a datum). Choose domains from the actual physical definition and sign convention.
- Add tests for boundary values, invalid values, and mixed-unit inputs whenever domains are introduced.

## Validation

Check typed-model/schema hygiene, relation admission, discovery evidence, solver reachability, independent numerical ground truth, physical domains, premise provenance, assessment response validity, and both SI and US behavior where applicable. Add regression coverage for changed topic data or behavior.

Use the repository diagnostics described in [Development Workflow](development.md).


## Topic descriptor and capability ownership

The shared `TopicDescriptor` is composed from named capabilities owned by the topic contract:

- `TopicIdentityCapability`: stable topic identity, title/subject/category taxonomy, and learner-facing noun.
- `TopicKnowledgeCapability`: the topic-owned variable schema and canonical equation inventory.
- `TopicSystemFactoryCapability`: the independent physical ground-truth factory and its domain-specific options.
- `TopicModelProvenanceCapability`: model classification, empirical-validation status, assumptions, and sources.
- `TopicSpatialViewCapability`: the canonical optional `createSpatialView` adapter.

Domain extensions must declare their own capability rather than widening the shared descriptor with arbitrary fields. Current typed examples use `TopicApplicationReferenceCapability<TReference>` for the shaft application reference (a plain-data record), and `TopicInstantiationCapability<TArgs, TInstance>` with a separate `TopicCountRangeCapability<TRange>` for spring-network instancing. The runtime registry checks every typed entrypoint has a non-empty learner-facing noun and validates optional provenance metadata and application-reference record shape; it deliberately leaves count-range semantics opaque to the shared layer. Keep instantiation arguments and count-range semantics generic: other topic families use a sampler function and additional method/hierarchy arguments, while spring networks use a fixed tuple range. Do not pretend these are one universal count contract.

`TopicDescriptorCore` is a type-only projection for consumer ports such as knowledge ingestion and cross-subject composition. It is derived from `TopicDescriptor`; it is not a second authoring contract. Consumer-specific normalized fields remain explicit at their adapter boundaries.

The Wind Powerplant `curriculum` payload remains outside the shared descriptor until its data shape, provenance, and learner-facing consumer have an explicit owner. Authored curriculum data without a consumer is not demonstrated learner-facing curriculum. Keep `createSpatialModel` as a legacy adapter only; new topic authoring uses `createSpatialView`.

## Optional topic reference panels

A topic may expose a plain-data `applicationReference` object when a generated problem benefits from a learner-accessible reference table. The app passes this topic metadata to the problem view; UI rendering belongs in a reusable view module, not in the topic data or the generator. Keep the reference data canonical, preserve source markers, and keep reference selection distinct from changing the generated problem's system options. Reference panels must not introduce alternate governing equations or duplicate equation logic.
