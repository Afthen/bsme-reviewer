# Semantic problem-statement composition

## Purpose and boundary

The problem-statement renderer turns the already-selected problem inputs into a coherent exposition. It is a presentation layer over existing problem facts, not a solver, answer generator, or second source of engineering truth.

The composition pipeline is:

1. Build a statement IR from explicit givens, visible goals, system values, variable metadata, selected solution-path relations, and declared collection metadata.
2. Validate the IR and reject unsupported or malformed semantic structures.
3. Compose a bounded set of valid layouts from the validated facts.
4. Render semantic blocks and typed inline segments through the shared renderer.

The generic composer has no backend, account, API-key, LLM, or mandatory network dependency.

## Fact classes

- **Explicit facts** come from the caller's selected givens, visible goals, and selected solution path. Their canonical variable keys, values, units, and provenance are preserved.
- **Safe contextual facts** may be derived only from declared metadata that already exists in the topic/variable contract. They may group or label information but must not create a new engineering value or relationship.
- **Unsupported facts** include unselected equation-inventory relationships, inferred process stages, missing variable metadata, and malformed collection structure. They are omitted or rejected; they are never guessed.

A relation appearing in a topic's equation inventory does not make it a selected solution step. Only the explicit selected path can create selected-relation facts.

## Composition primitives and constraints

The IR uses bounded semantic nodes for paragraphs, sequences, tables, and inline segments. Composition may:

- group related facts when the declared metadata establishes that relationship;
- render structured collections as a table when the row/column contract is valid, or as ordered prose when a table would be misleading;
- vary the placement of independent facts;
- retain declared process-stage order for selected solution steps;
- choose a deterministic alternative from a supplied seed/chooser.

Composition may not:

- add, remove, duplicate, mutate, or numerically alter facts or goals;
- change units or conflate quantities with different dimensions;
- reverse a declared process sequence;
- narrate a relationship merely because its equation exists in the topic inventory;
- expose goal answers as givens;
- infer unsupported metadata or silently repair malformed collection definitions.

The number of candidate layouts is bounded by the number of statement facts. Recursive expansion and uncontrolled combinatorial candidate growth are not permitted.

## Determinism and variation

The chooser/seed affects exposition layout only. It must not affect problem physics, generated values, selected relations, or answer computation. The same semantic input and seed produce the same statement IR and rendered output. Different seeds may produce different valid expositions, but their fact projections must remain identical.

Tests should compare semantic fact projections rather than snapshotting one preferred sentence. Tests also verify that explicit inputs remain unchanged, including when the caller supplies a frozen system object.

## Collections and units

A collection is rendered as a table only when its declared collection ID, row index, column identity/order, and cell structure are internally consistent. Sparse cells remain empty; the renderer must not invent values to fill them. Inconsistent collection metadata falls back to scalar facts or fails closed according to the IR validation result.

Each variable retains its own unit identity through composition. Mixed-unit and cross-domain facts remain distinct typed quantities; composition does not normalize them by relabeling or merging their dimensions.

## Topic-specific composer extension contract

A topic-specific composer remains authoritative for its topic. It receives the immutable semantic context and may choose among valid semantic layouts, but it must:

- use canonical variable keys and existing metadata;
- return supported semantic block/inline-segment nodes;
- preserve explicit fact IDs, values, units, goals, and selected-path order;
- avoid mutating the input system, variable metadata, or IR;
- avoid introducing relations that are not in the selected path;
- leave rendering, escaping, math, unit, and variable formatting to the shared renderer.

No topic composer may inject raw HTML or bypass the typed rendering boundary.

## Verification boundary

The test suite covers empty and populated inputs, duplicate occurrences, aliases, unknown/missing metadata, sparse and malformed collections, hostile text, selected/unselected relations, process-stage order, mixed-unit and cross-domain facts, deterministic alternatives, custom composers, and seeded representative topic shapes.

Browser/UI quality checks validate the rendered surface, but a post-merge Pages deployment and learner-journey acceptance remain separate release checks. The composition contract does not claim those checks have been completed by unit tests alone.
