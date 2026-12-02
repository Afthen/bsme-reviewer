# Derivations and Display

Derivation authoring and numerical equation solving are related but distinct concerns.

## Derivation graph

- First-principles development is authored as a graph of references to canonical equations.
- It is distinct from isolating an equation for a requested variable.
- Derivation graphs must be acyclic.
- Every equation reference must resolve within the topic inventory.

## Mathematical display conventions

Preserve textbook-style unit layout:

- Thin spacing between numerical values and units.
- Native degree symbols and explicit percent text.
- In-situ unit conversion.
- No coefficient of one.
- No fused conversion scalars.
- Compound fraction towers are limited to four visual rows.
- Keep scalar multipliers outside unit fractions.
- Cancel the highest valid AST node.

Use the derivation and rendering diagnostics in [Development Workflow](development.md) when investigating a display or derivation defect.

## Human-readable derivation dependencies

A derivation edge references a graph node ID, not a display label. The renderer resolves the parent node through the active derivation graph, then resolves that node's `equationId` against the active equation inventory. Dependency captions prefer an explicit node label, then the referenced equation name; the raw equation ID is only a final fallback. Graph identity therefore remains separate from presentation.
