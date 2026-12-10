# Derivations and Display

Derivation authoring and numerical equation solving are related but distinct concerns.

## Derivation graph

- First-principles development is authored as a graph of references to canonical equations.
- It is distinct from isolating an equation for a requested variable.
- Derivation graphs must be acyclic.
- Every equation reference must resolve within the topic inventory.

## Principle → application → instance

For a numerical solution step whose authored derivation graph encodes direct equation substitutions, the learner-facing presentation has three linked layers:

1. **Principle** displays the selected step's active canonical governing equation for the current SI/US variant.
2. **Application** substitutes source equations into the downstream equation along directed derivation-graph edges, but stops at the current learner-known frontier. A parent output that is an explicit given or a correctly answered intermediate remains a symbolic leaf; only unknown parent outputs are recursively substituted. Mixed frontiers expand only the unknown branches. Composition uses the shared mathematical AST and source equations' active system variants; the UI does not rewrite formulas with regular expressions or create a parallel equation catalogue. If every parent output is already known and the Application collapses to the Principle equation, omit redundant Principle/Application cards and render the base relation with its learner-aware Instance.
3. **Instance** applies the existing aligned numeric renderer to the composed application equation (or base relation when no additional Application layer is needed). It receives only the learner-knowledge projection: explicit givens and correctly answered steps. Numeric value precedence is exact learner-submitted override → learner-projected known state (including givens or explicit reveal) → hidden expected value only when the target is explicitly allowed to be shown. The hidden expected value must never outrank a known learner value. While the target variable is not itself learner-known, suppress the final boxed target result even though the generated ground-truth value exists on the solver step. The result can appear only after that target is provided as a given, correctly answered, or explicitly revealed.

An edge must correspond to an actual symbolic substitution of the source equation's left-hand variable into its target equation. Edges requiring cancellation, rearrangement, or another transformation not represented as direct substitution do not get a speculative application layer; the existing authored graph and numeric derivation remain available. Missing equations, conflicting unit contracts, invalid formulas, or failed isolation also fail closed.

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

## Authored MCQ mathematics

Student-facing MCQ stems, options, answers, and explanations use the shared KaTeX auto-render contract in src/ui/math_typesetting.js. Delimiters are ordered longest-first: $$...$$ for display math, then \[...\] for display math, \(...\) for inline math, and $...$ for inline math. Single-dollar math is inline, not display; question-bank answer keys must exactly match their corresponding option strings after TeX normalization. Control Engineering source TeX is audited across every math-bearing field, and rendered browser checks reject KaTeX error output. This presentation path does not merge MCQ content or mastery into generated-problem formula data.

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
