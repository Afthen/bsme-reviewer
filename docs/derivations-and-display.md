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

## Problem statement composition

Problem statements are ordered semantic content, not one indivisible paragraph. A topic may keep a legacy HTML string or return a `problem-statement` document whose blocks are rendered in authored order.

Built-in block types:

- `paragraph`: an ordered array of typed inline segments.
- `table`: a semantic caption, labeled columns, and rows of typed inline-segment arrays.

Built-in inline segment types are `text`, `math`, `variable`, `value`, `unit`, and `emphasis`. Text is escaped; the shared renderer resolves variable symbols, values, and units from the problem context and creates the interactive spans used by the existing tooltip/unit pipeline. New block and inline types can be registered centrally.

A topic does not implement its own table HTML or modify the problem view to place a table; it supplies semantic blocks in the required order.

For repeated sampled values, variable metadata can declare a shared `statementSeries` identity, caption, row/value labels, and numeric sample index. The default composer groups multiple given members into one table at the first member's position and sorts rows by numeric index. Table cells are assembled from typed variable/value segments, so the physical values remain in the system state and metadata only describes presentation.

The ordered document is rendered to the established HTML string before it is attached to the generated problem. Session persistence and derivation-matrix consumers continue to receive a string. Generated interactive variable/unit spans remain intact for the normal math-rendering and tooltip pipeline.
