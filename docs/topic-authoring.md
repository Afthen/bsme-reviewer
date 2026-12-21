# Topic Authoring

Topic source folders are the canonical curriculum structure. Generated registries are derived artifacts; edit source topic leaves, then regenerate them with `npm run gen:registry`. Do not hand-maintain registry indexes.

## Topic structure and taxonomy

- A topic is a leaf module containing its variable schema, canonical equation inventory, and independent ground-truth generator.
- Topic leaves are the only places for topic `index.js` files. Do not add subject/category barrel files.
- When `categoryPath` is declared, it must match the actual directory hierarchy.
- Shared equations retain one canonical identity and remain topic-agnostic. Taxonomy metadata belongs to the generated topic manifest, not to equation objects.
- Keep incompatible physical assumptions or operating regimes in separate topic leaves. A topic's single generated system must satisfy all solver-capable equations in its connected state.

## Equation inventory

- Include both solver-capable and derivation-only equations in the canonical inventory.
- The solver consumes a derived projection; it does not replace or redefine the canonical inventory.
- The graph/problem engine selects reachable targets dynamically. Do not hardcode fixed givens, starting points, or goal lists in topic definitions.
- Empirical correlations must be explicitly classified. A strict unit requirement alone does not make a relation empirical; dimensional consistency alone does not prove a relation universal.
- Every engineering constant, table value, and coefficient needs a traceable source comment. Do not invent references or course data.
- Application-specific reference tables may select values for variables already present in a topic schema and feed the existing equation graph. Do not introduce a parallel governing equation or duplicate sizing path merely to consume a table.
- Keep reference-only coefficients and comparison values as metadata, separate from solver-capable relations. A reference value such as a tabulated design factor must not become a governing equation unless the underlying physical/empirical model is explicitly intended, classified, sourced, and validated.

## Variable schema and ground truth

- `system.js` computes physical ground truth independently of the solver.
- It may use the unit converter at input/output representation boundaries, but must not call the solver to calculate the physical result.
- `createSystem({ sys })` accepts `"SI"` or `"US"` and returns the selected system, unit map (`_u`), display names (`_names`), and values for every non-abstract schema variable.
- Problem generation may pass topic-specific factory settings through `generateProblem(..., { systemOptions })`; `sys` is controlled by the selected SI/US/MIXED mode and cannot be overridden by `systemOptions`. Keep these options explicit, validated, and deterministic.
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

Check topic/schema hygiene, equation coverage, solver reachability, numerical ground truth, physical domains, and both SI and US behavior where applicable. Add regression coverage for changed topic data or behavior.

Use the repository diagnostics described in [Development Workflow](development.md).


## Optional topic reference panels

A topic may expose a plain-data `applicationReference` object when a generated problem benefits from a learner-accessible reference table. The app passes this topic metadata to the problem view; UI rendering belongs in a reusable view module, not in the topic data or the generator. Keep the reference data canonical, preserve source markers, and keep reference selection distinct from changing the generated problem's system options. Reference panels must not introduce alternate governing equations or duplicate equation logic.
