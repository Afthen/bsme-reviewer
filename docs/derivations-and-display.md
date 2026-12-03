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

## Problem statement composition

Generated problem statements are ordered semantic documents, not topic-authored HTML strings. Paragraphs and table cells contain typed inline segments; the shared renderer owns escaping, variable/unit interaction spans, and TeX display.

A variable can declare `statementCollection` metadata containing:

- `id`: the collection identity shared by related values
- `index`: the numeric sample/row index
- `columnId`, `columnLabel`, and `columnOrder`: stable column semantics
- `title` and `rowLabel`: table caption and row-header meaning

The generic composer groups values by collection and index, sorts rows numerically, and sorts columns by declared order. It inserts the resulting semantic table block among the other statement blocks using a shared position chooser. The Solar PV topic declares collection metadata only; it does not create table markup or choose a fixed location.

The rendered statement remains an HTML string at the generated-problem boundary for compatibility with problem-session persistence and existing derivation audits.
Inline segment types are handled by a central renderer registry. Extensions register a renderer for a semantic type and receive the child-rendering function for nested segments; unregistered types fail explicitly. The generated problem still receives rendered HTML, not the intermediate document.
