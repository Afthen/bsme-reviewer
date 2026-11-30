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

## Variable schema and ground truth

- `system.js` computes physical ground truth independently of the solver.
- It may use the unit converter at input/output representation boundaries, but must not call the solver to calculate the physical result.
- `createSystem({ sys })` accepts `"SI"` or `"US"` and returns the selected system, unit map (`_u`), display names (`_names`), and values for every non-abstract schema variable.
- Prefer computing one canonical SI ground-truth state and projecting it at the representation boundary with `projectTopicSystem(varsDb, values, sys, usUnits)` when SI and US are the same physical model expressed in different units. This avoids maintaining duplicated SI/US equations.
- Keep separate system-specific calculations only when the underlying physical assumptions or operating regimes genuinely differ; do not force distinct models through a generic projection.
- The shared projection helper validates the requested system, requires every schema variable to be present, and converts values using the declared schema unit and explicit US target-unit map.

## Validation

Check topic/schema hygiene, equation coverage, solver reachability, numerical ground truth, and both SI and US behavior where applicable. Add regression coverage for changed topic data or behavior.

Use the repository diagnostics described in [Development Workflow](development.md).
