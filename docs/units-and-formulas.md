# Units and Formula Language

The unit system and formula language are shared infrastructure. Topic equations describe physical relationships; conversion and dimensional behavior belong to the shared registries and engines.

## Unit registry

Register dimensions, atomic units, scales, aliases, prefixes, quantity kinds, and selectable unit forms in `src/cas/units/definitions.js`.

- Absolute temperatures and temperature intervals are different quantity kinds.
- Affine offsets belong in the unit registry.
- Unit conversions occur at representation boundaries, not inside physical equations.
- Strict unit contracts describe both the required evaluation frame and the required answer unit.
- Avoid hardcoded conversion factors in topic equations and unit-string conditionals.

## Formula conventions

- Use explicit multiplication.
- Use parenthesized exponents.
- Variable keys are case-sensitive.
- Formula strings contain exactly one equality.
- Trigonometric functions take a bare angle variable.
- Symbolic operations are handled by the shared AST-based formula/algebra engine.

Do not use `eval`, `new Function`, regex-based formula rewriting, or a runtime CAS dependency.

## Empirical relations and sources

Empirical correlations must be explicitly classified. A strict unit requirement alone does not make a relation empirical; dimensional consistency alone does not prove a relation universal.

Every engineering constant, table value, and coefficient needs a traceable source comment. Do not invent references or course data.

See [Topic Authoring](topic-authoring.md) for how equations and variables are organized in topic leaves.
