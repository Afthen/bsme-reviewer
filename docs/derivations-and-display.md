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

The selected semantic composition now drives the generic renderer's output order and grouping; it no longer shuffles arbitrary content blocks around a fixed opening and closing template. Collection rows and columns retain their declared numeric/order semantics. Multi-row, multi-column collections render as accessible tables; single-row, single-column, or otherwise compact collections render as ordered prose with explicit row and column labels. Sparse cells remain visible as em dashes. The Solar PV topic declares collection metadata only; it does not create table markup or choose a fixed location.

The rendered statement remains an HTML string at the generated-problem boundary for compatibility with problem-session persistence and existing derivation audits.
Inline segment types are handled by a central renderer registry. Extensions register a renderer for a semantic type and receive the child-rendering function for nested segments; unregistered types fail explicitly. The generated problem still receives rendered HTML, not the intermediate document.


### Semantic statement snapshot and custom composer contract

Before generic or topic-specific composition, the shared builder creates a frozen statement IR. The snapshot contains only permitted presentation facts: system identity, explicit givens (including exact value and unit), visible goals (never their numeric answer), valid declared collection tables, and the selected solution-path projection. The selected-path projection is a frozen list of `stepIndex`, `relationId`, `target`, `nodes`, and `visible`; formulas, right-hand-side expressions, expected values, and solver answer payloads are not projected into it.

The composition layer accepts only five node kinds:

- `fact`: a reference to one visible IR fact
- `group`: facts sharing an explicit collection identity and row
- `paragraph`: an ordered presentation grouping of fact/group/table/sequence nodes
- `table`: a declared collection with its source row and column order
- `sequence`: an ordered list only when a source contract declares order (currently the selected solution path)

The validator rejects duplicate IDs, dangling references, hidden facts, duplicate fact use, cycles, unsupported grouping, and incomplete fact coverage. Invalid collection metadata falls back to scalar givens rather than an inferred table. Invalid selected-path metadata is omitted rather than reconstructed from the topic's full equation catalog. Candidate layouts are capped at eight and selected through a dedicated seeded chooser. Display aliases and composition selection use separate streams, so composition selection is independent of alias-cache state and does not consume the problem generator's physical random stream. The generic renderer follows the selected layout deterministically; the legacy position chooser remains available only to backward-compatible custom composers.

The topic-specific extension signature is backward compatible: the original first five arguments remain unchanged, followed by `statementContext`, `statementIR`, `statementComposition`, and `chooser`. A custom composer remains authoritative and returns an ordered semantic block array; the shared generic renderer does not override it. Existing five-argument composers continue to work; new composers should consume the frozen IR/context rather than infer relationships from the full topic equation inventory. For the generic path, the renderer consumes the selected composition and emits the existing ordered semantic block document. It records source fact IDs on rendered blocks and checks that the explicit visible-fact projection is complete and unchanged. Selected-path relations constrain structure only; formulas, hidden steps, and solver values are never rendered. The generated-problem boundary remains an HTML string, and the typed inline/block renderer registries remain the only HTML boundary.
