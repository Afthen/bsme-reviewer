# Discovery-First Engineering Knowledge Architecture

**Status:** Governing architectural direction  
**Scope:** All engineering knowledge ingestion, equation/constraint reasoning, topic discovery, problem generation, premise generation, and learner-facing projections.

## 1. Product objective

BSME Reviewer is to evolve from a topic-organized question bank with a solver into a discovery-first engineering knowledge system.

The system must accept new subjects, topic schemas, quantities, equations, constraints, and engineering models without requiring maintainers to enumerate topic pairs, manually author cross-subject links, or predefine every useful abstraction. It must discover reusable mathematical and engineering structure from the semantics of the supplied knowledge.

The target is open-ended extensibility: adding a valid knowledge source should expand the structures the system can discover without requiring a corresponding hand-authored integration for every existing subject. This does not mean unbounded runtime, unchecked inference, or permission to invent physical laws.

## 2. Governing invariant: semantic preservation under composition

**Every accepted transformation or discovered structure must preserve the semantics of its evidence, including mathematical meaning, quantity identity, units/dimensions, assumptions, applicability conditions, constraints, and provenance.**

A model theory denotes a set of admissible assignments. Let \(T=(X,D,R,C,A,P)\), where \(X\) is the set of quantity occurrences, \(D\) their typed domains, \(R\) the relations, \(C\) the constraints, \(A\) the scoped assumptions, and \(P\) the provenance. Its denotation is:

\[
\llbracket T \rrbracket_A = \{\sigma \in D^X \mid \sigma \text{ satisfies } R \land C \text{ under } A\}.
\]

This gives each operation a precise obligation:

- A derived relation \(\phi\) is sound only when every admissible assignment satisfies it: \(\forall \sigma \in \llbracket T \rrbracket_A,\; \phi(\sigma)\).
- Two theories are equivalent only when their denotations are equal under an explicit quantity mapping and the same assumptions/domains.
- Composition with an explicit boundary condition \(B\) denotes the constrained product \(\{(\sigma_1,\sigma_2) \in \llbracket T_1 \rrbracket \times \llbracket T_2 \rrbracket \mid B(\sigma_1,\sigma_2)\}\). The boundary is an assumption/constraint, never an inferred identity.
- Eliminating intermediate quantities is existential projection of the admissible-state set. It is not simply deleting variables from an equation; guards and domain restrictions must survive.
- Approximate transformations must declare whether they over- or under-approximate the original set and state their error/domain conditions.
- A structural analogy or correspondence candidate does not alter the denotation. It becomes a model relation only after a proof or explicit scoped assumption is supplied.

A candidate may be mathematically derivable yet not be a valid engineering relationship in every physical context. The system must keep these claims separate:

- **Syntactic similarity:** expressions or labels look alike. This is not proof of equivalence.
- **Mathematical equivalence:** expressions or constraints are equivalent under stated domains and assumptions.
- **Dimensional compatibility:** units/dimensions permit a comparison or operation. This is necessary in many cases, but not sufficient to establish physical identity.
- **Engineering compatibility:** quantity kinds, physical roles, constitutive assumptions, operating domains, and constraints support the proposed connection.
- **Causal or process interpretation:** requires explicit causal/process evidence. Algebraic participation alone never proves causality or physical sequence.
- **Pedagogical suitability:** a valid derivation is not automatically a good problem premise or learner explanation.

Never silently upgrade one level into another.

## 3. Canonical knowledge substrate

The architecture must converge on a typed, provenance-carrying constraint/relation substrate. It is the source from which solver graphs, dependency DAGs, topic maps, equation families, problem candidates, and explanatory structures are projected.

A conceptual knowledge record includes:

- **Entities and quantities:** canonical identity, quantity kind, aliases, semantic role where evidenced, and value/state identity.
- **Types:** dimensions, units, quantity kinds, scalar/vector/tensor or other relevant mathematical structure, and admissible conversions.
- **Relations and constraints:** equations, inequalities, constitutive relations, balances, definitions, boundary conditions, and other typed relationships.
- **Assumptions and domains:** idealizations, operating ranges, sign conventions, model choices, applicability restrictions, and singularity/domain guards.
- **Provenance:** source topic/document, source relation identity, derivation chain, transformations, and confidence/evidence classification.
- **Context:** system/component identity, boundary membership, and process-stage information only when explicitly supported.

The exact TypeScript schema is an implementation decision. Do not freeze this conceptual model into a premature universal ontology. Prefer a small compositional core and domain extensions with explicit contracts.

## 4. Core reasoning operations

The substrate must support independently testable operations:

1. **Canonicalization:** normalize equivalent representations, aliases, units, and relation forms without conflating distinct physical quantities.
2. **Equivalence:** identify expressions/relations that are equivalent under explicit assumptions and domains. Preserve proof obligations and rewrite provenance.
3. **Composition/unification:** connect compatible relations through canonical quantities or compatible typed interfaces. Composition must not invent causality.
4. **Elimination/projection:** eliminate intermediate variables to derive new constraints or relationships. Preserve guards, domains, and possible extraneous-solution conditions.
5. **Invariant and pattern discovery:** detect conservation relations, symmetries, dimensionless groups, recurring algebraic forms, and reusable structural patterns where supported by evidence.
6. **Decomposition:** factor complex relations or systems into reusable substructures without losing coupling constraints.
7. **Projection:** derive useful views—DAGs, hypergraphs, solver frontiers, equation families, curriculum relationships, and problem-generation paths—from the same canonical source.

These operations must be composable and incrementally extensible. A DAG is a useful projection for dependency and solution ordering; it is not the universal representation of engineering knowledge. A CAS is a reasoning component; it is not the complete semantic model.

## 5. Existing system: reuse, replace, do not duplicate

The repository already contains:
- a formula/variable solver DAG and reachable-path selection;
- a custom AST parser and bounded symbolic algebra/isolation implementation;
- dimensional analysis and unit conversion/validation;
- topic schemas and solver-relation inventories;
- problem generation and selected solution-path projection;
- semantic statement IR and renderer, with seeded cross-domain corpus and adversarial/editorial/accessibility hardening from merged #819 (including shafting, HVAC psychrometrics, Diesel cycle, solar PV, and actual Brayton examples). Treat this as the premise-rendering baseline to extend, not a parallel system to replace.

These are existing assets, not proof that the discovery architecture is complete. Audit their actual contracts and limits before implementation. Extend them where they preserve the governing invariant. Replace them when their representation blocks the desired architecture. Do not build a parallel CAS, parallel graph, parallel quantity registry, or parallel statement system merely to avoid refactoring.

The current graph solver is a solver-oriented projection, not a general knowledge graph. The current CAS is bounded custom symbolic algebra, not a general-purpose theorem prover. Do not assume it supports arbitrary elimination, proof-producing equivalence, or global invariant discovery until demonstrated by code and tests.

## 6. Discovery must be runtime-driven

- Discover relationships from loaded knowledge and typed relation participation, not a manually curated topic-pair matrix.
- Do not hardcode subject names, discipline pairs, or lists of expected cross-subject connections into generic discovery logic.
- A shared alias or matching display label is not canonical identity.
- A shared canonical key alone is not sufficient: verify quantity kind, dimension, unit convertibility, relation participation, model assumptions, and context.
- Where identity is uncertain, retain separate entities and expose a candidate mapping with evidence rather than merging them.
- Support relations involving more than two subjects and arbitrary-length derivation chains. Avoid an architecture whose core type or algorithm assumes exactly two topics.
- Use bounded, deterministic search strategies and explicit resource budgets. Open-ended extensibility must not become combinatorial explosion.

## 7. Problem generation and premise generation

Problem generation is a first-class product outcome, not an MCQ-only feature. The same knowledge substrate must support numerical engineering problems, symbolic derivations, conceptual questions, and MCQs.

A generated problem must be grounded in a valid selected relation/constraint subgraph and a solvable target. Its givens, unknowns, goals, units, constraints, and solution path must be consistent with that selected structure.

Premise generation must be a semantic planning process, not random block rearrangement, synonym substitution, topic-name concatenation, or free-form invention.

A premise planner must:
- select a coherent physical/system boundary and relevant evidence;
- identify the actual roles of entities and quantities only where supported;
- express the selected relations at the level the derivation proves;
- preserve operating conditions, assumptions, domains, and units;
- distinguish supplied facts, mathematically derived facts, safe structural groupings, and unsupported narrative claims;
- compose multi-relation and multi-subject scenarios without assuming a two-topic ceiling;
- choose a natural explanatory form (prose, structured givens, tables, diagrams, or mixed presentation) based on the information structure;
- produce deterministic output from an explicit seed where reproducibility is required;
- validate that rendering preserves every required fact and does not expose hidden answers or executable markup.

When no coherent premise can be proven, fail closed with a clear structured statement. Do not fabricate a causal story to make a candidate sound natural. A technically correct but awkward premise is preferable to a polished false one; improve the planner rather than relaxing truth constraints.

## 8. Strict TypeScript and generated artifacts

- All newly authored runtime logic must be strict TypeScript.
- TypeScript is the authoritative source. JavaScript siblings and browser runtime artifacts are generated only by the trusted compiler/build workflow.
- Never hand-edit generated JavaScript to make a feature pass.
- Enforce strict compiler settings, source/generated parity, and exact-head checks in automation.
- No runtime eval/new Function or unsafe formula-string execution.
- New types must encode invalid states out where practical; validate untrusted topic/problem data at runtime boundaries.

## 9. Validation and acceptance

Every discovery or generation capability must have deterministic tests for:

- canonical identity versus aliases and false matches;
- dimension, unit conversion, quantity-kind, and contextual incompatibility;
- equation/relation participation and actual selected-path traversal;
- multi-relation and multi-subject composition;
- equivalence under assumptions, domain restrictions, and singularities;
- elimination correctness and extraneous-solution guards;
- conservation/invariant/pattern discovery with independent checks;
- provenance completeness and reproducible derivation traces;
- preservation of givens, goals, values, units, and answer isolation;
- premise factuality, semantic coherence, and unsupported-causality rejection;
- seeded determinism and adversarial/malformed inputs;
- generated TypeScript/JavaScript parity and browser behavior.

Use independent engineering oracles where a numerical/physical claim is material. Dimensional checks and internal solver agreement are not independent proof of physical correctness.

Verify the actual learner flow, not just helper functions. Verify the deployed Pages artifact against the exact tested main SHA before calling the product outcome delivered.

## 10. Architecture evolution and replacement policy

Backward compatibility is not a default requirement. Do not preserve legacy data shapes, APIs, topic adapters, graph structures, generated artifacts, tests, or workflows solely because they already exist.

When a clearly superior complete design is established:
1. identify the authoritative replacement and migration/cutover boundary;
2. update all consumers, schemas, fixtures, tests, generated artifacts, documentation, and workflows as one coherent change;
3. remove obsolete paths rather than leaving permanent compatibility layers;
4. preserve only externally meaningful semantics, learner-owned data, privacy, safety, and explicitly required product behavior;
5. prove the replacement through focused, full, and end-to-end acceptance.

Avoid speculative abstraction. Make the smallest core that supports general composition, then prove extensibility by adding previously unrelated knowledge families without adding pair-specific code.

## 11. Execution continuity for disposable agents

This document is durable architectural memory. Agents are replaceable; repository artifacts are authoritative.

Before changing this subsystem, each agent must read this document, the root `AGENTS.md`, the current owning issues/PRs, and the relevant implementation. Do not rely on chat history or a previous agent's summary.

Record decisions, rejected approaches, schema contracts, test evidence, blockers, and exact resumable checkpoints in the owning issue/PR and durable docs. Do not leave essential knowledge only in a conversation.

Do not stop at a design report, issue creation, first passing test, or initial PR. Continue recursively through implementation, newly exposed work, integration, exact-head verification, and deployment. Preserve useful prior work, but discard or replace it when evidence shows a better complete design. Do not claim another agent was paused or terminated unless the platform confirms it.


## 12. Additional existing foundations discovered during the code audit

Do not design as though the repository has only the basic CAS and solver DAG. The following adjacent foundations already exist and must be considered before adding new contracts:

- `types/engineering.ts` defines `DimensionVector`, `QuantityKind`, `UnitReference`, `VariableMetadata`, `EquationDefinition`, and initial physical-constraint types. Several topic schemas import `TopicVariableDefinition` from this module. However, this is not yet one universal runtime contract: `TopicVariableDefinition` uses string dimensions and is imported by several topic schemas; the `VariableMetadata` interface in this file uses dimension vectors but is not the runtime type used by the CAS; `src/cas/algebra.ts` defines another permissive `VariableMetadata`; and other runtime modules define their own metadata. Audit actual adoption and generated/runtime validation before treating any one type as canonical.
- `src/cas/units/definitions.ts` and the unit AST/registry carry dimension vectors, quantity kinds, unit roles/kinds (including linear, point, and delta semantics), scales, offsets, and conversion relationships. Prefer deriving unit facts from this canonical registry instead of duplicating unit compatibility rules in discovery code.
- `src/core/physical_constraints.ts` already has typed variable-domain, linear, and relational constraints. `types/engineering.ts` contains a narrower, overlapping `PhysicalConstraint` union, while `src/core/relation_builder.ts` exposes an open-record `RelationConstraint`. Reconcile these contracts rather than adding a fourth constraint vocabulary.
- Equation and topic models already carry relation derivations, constraints, classifications, provenance fields, and independent ground-truth systems. Their metadata is inconsistently typed and often optional; preserve the distinction between solver capability, source provenance, derivation evidence, and physical assumptions.
- The recursive spatial composition platform demonstrates a useful architectural pattern: separate authoritative domain semantics from recursive composition, typed interfaces, projections, strategy/layout, and rendering; preserve one-way data flow and source identity; allow reusable definitions and N-level composition without a closed diagram-family catalogue. See `docs/spatial-composition.md` and `docs/spatial-domain-semantics.md`. Reuse this separation/composition principle where useful, but do not mistake the spatial graph for an equation/constraint theory or route engineering inference through rendering structures.

**Critical integration rule:** a TypeScript interface existing in the repository does not prove that production topic data conforms to it. The migration must consolidate duplicate metadata/constraint contracts, validate actual loaded data at runtime boundaries, and ensure the generated browser path consumes the canonical typed source. Do not create a parallel quantity registry or a second unit/dimension system.


## 13. Semantic identity is not dimensional identity

The architecture must distinguish at least three different notions that are easy to conflate:

1. **Unit semantics:** how a value behaves under conversion and arithmetic (dimension vector, unit role, quantity kind such as absolute temperature versus temperature interval, scale, and offset).
2. **Engineering quantity concept:** what physical quantity the symbol represents (for example, torque, energy, pressure, enthalpy, mass flow, or angular velocity), including its role in a model.
3. **Quantity occurrence:** one variable in one model/system scope, with its own identity, state, unit, assumptions, and provenance.

Equal dimensions and convertible units establish neither equal engineering concepts nor equal physical occurrences. Torque and energy share dimensions but are not interchangeable; inlet and outlet pressure may be the same engineering concept but are distinct occurrences; two uses of the word “power” may represent different boundaries or model roles.

Therefore:

- Never merge quantity occurrences because keys, aliases, symbols, labels, dimensions, or units happen to match.
- Use the unit registry for unit semantics, not as a complete engineering ontology.
- Model candidate cross-source correspondences explicitly. A candidate correspondence must carry its evidence (semantic metadata, relation-role signature, model boundary, constraints, and source provenance) and a status such as declared, proven, inferred-candidate, or rejected.
- Only a correspondence with sufficient evidence may become an equality/unification constraint in a composed model. A structural analogy may be retained as an analogy, but must not be used as physical equality.
- Keep model scope and boundary identity in the relation. The same quantity concept can have multiple occurrences in a system, and those occurrences can be connected by a relation (for example, a loss or efficiency relation) rather than collapsed into one value.
- If the source schemas do not contain enough evidence, expose a candidate or leave the models separate. Do not guess.

## 14. Canonical theory and proof-carrying transformations

Use the following as the conceptual shape of the canonical substrate. This is a semantic contract, not a mandate to use these exact interface names:

- **Model scope:** stable identity for a physical system/model, its domain, boundary, assumptions, operating regime, and source topic(s).
- **Symbol occurrence:** a model-local quantity occurrence with stable local identity, display notation, engineering concept classification (when known), unit semantics, admissible domain, and source metadata.
- **Relation hyperedge:** a typed n-ary relation over symbol occurrences. It may be an equality, inequality, balance, constitutive law, definition, empirical correlation, boundary condition, or other explicitly classified relation. It carries its AST/predicate, solver capability, assumptions, constraints, and provenance.
- **Correspondence:** an evidence-bearing mapping between occurrences or concepts. Equality, unit conversion, shared boundary, structural analogy, and causal connection are different correspondence kinds.
- **Derivation record:** an immutable proof/evidence trace identifying parent relations, transformation operation/version, symbol substitutions, assumptions used, guards discharged, and resulting relation.
- **Projection:** a derived view for target-solving DAGs, equation-selection activities, curriculum maps, diagrams, premise plans, and question generation. A projection may omit detail but cannot add truth.

Every derived relation must have a derivation record. Every operation must declare its proof strength and obligations. A transformation that cannot discharge its obligations must return an explicit unknown/rejected result, not a plausible-looking relation.

Relations form a hypergraph/factor graph, not necessarily a DAG. Physical systems may contain cycles, feedback, recirculation, and coupled balances. A target-specific solver may derive an acyclic solution plan from a cyclic theory; do not force the underlying physical model to be acyclic.

### Minimum proof/guard obligations

- Algebraic rearrangement: preserve equivalence only over the original expression domain; record nonzero-denominator and inverse-function restrictions.
- Unit conversion: preserve dimension, unit role, quantity kind, and affine offsets; point and interval values are not interchangeable.
- Variable substitution/unification: prove or explicitly declare the correspondence and preserve scope/boundary distinctions.
- Relation composition: verify shared symbols and compatible assumptions/constraints; never infer causal direction from shared variables.
- Elimination: preserve excluded values, domain restrictions, and possible extraneous solutions; independently validate the resulting relation.
- Empirical relation use: preserve calibration range, source, uncertainty, and model classification; never promote it to a universal law.
- Invariant discovery: provide a reproducible derivation and a check against independent fixtures or model invariants.

## 15. Premise planning as a proof-constrained projection

The premise planner consumes a selected derivation subgraph plus the generated problem's visible givens/goals and model-scope facts. It must not operate on the full equation inventory as though every relation were active.

A candidate premise plan should be an immutable typed structure containing:

- the represented system/model scopes and any proven boundary connections;
- visible facts and their source identities;
- selected relations and derivation IDs that justify each relationship statement;
- explicit assumptions and applicable operating conditions;
- requested outputs, without hidden answer values;
- presentation choices (prose groups, tables, diagrams, or neutral structured fallback).

Validate the plan before rendering:

1. Every engineering claim resolves to an explicit source fact or a derived relation with a complete proof trace.
2. Every selected relation belongs to the actual selected derivation path or a separately proven, explicitly admitted context relation.
3. No relation is described as causal, temporal, or process-ordered unless its typed semantics establish that interpretation.
4. All visible givens/goals and units are preserved exactly; hidden answers and faded solution details remain excluded.
5. Every cross-model connection is justified by a correspondence record, not a shared display string.
6. The premise does not imply that two systems are physically integrated merely because their equations can be algebraically composed.
7. If a coherent scenario cannot be proven, render a neutral, well-structured problem statement rather than fabricating a narrative.

The planner may discover a more natural presentation from the structure of the selected subgraph, but presentation quality is subordinate to proof fidelity. Deterministic planning and rendering must be testable without a language model.


## 16. The deeper mathematical invariant: preserve admissible-state semantics

The most fundamental representation is not a graph. It is a typed relation over admissible engineering states.

For a model (M), let (X={x_1,ldots,x_n}) be its quantity occurrences, let each (x_i) have an admissible domain (D_i), and let (C) be the set of declared constraints under assumptions (A). The model denotes the set:

[
\operatorname{Sol}(M;A)=
\left\{x\in\prod_i D_i\;\middle|\;\bigwedge_{c\in C}c(x;A)\right\}.
]

An equation, inequality, balance, constitutive law, or boundary condition is therefore a relation over its participating quantities—not merely a string or a recipe for calculating one selected variable.

**The governing mathematical invariant is that every accepted transformation preserves the admissible-state set, or explicitly records how and why it changes that set.** This refines the semantic-preservation rule into a testable contract.

### Consequences for the core operations

- **Equivalent rewriting:** preserve the same solution set over the same declared domain. If dividing by a variable, applying a non-injective function, or inverting a function changes the domain or introduces/excludes roots, record and validate the guard conditions.
- **Composition:** combine models by conjunction of their constraints after applying an explicit, justified correspondence between quantity occurrences. Composition is not automatic equality of same-named variables. The resulting solution set is the intersection/join induced by that correspondence.
- **Elimination:** remove intermediate variables by existential projection. A derived relation over remaining variables is correct only if its solution set equals the projection of the original model's solution set, subject to declared assumptions. Preserve excluded values and domain restrictions.
- **Assumption refinement:** adding an operating condition or idealization intentionally restricts the admissible-state set. Record it as a new scoped assumption; never silently treat the refined model as equivalent to the original.
- **Approximation:** represent the approximation and its validity/error bounds explicitly. Do not encode an approximate model as an exact equality.
- **Invariant discovery:** a candidate invariant must hold for every admissible state in the model (or in an explicitly scoped subset), not merely for sampled examples.
- **Equivalence discovery:** compare relation semantics under an explicit mapping of quantity occurrences and assumptions. Similar formulas, matching units, or matching graph shapes are candidate evidence, not proof.
- **Projection:** a solver DAG, hypergraph, curriculum map, diagram, or premise plan is a view of the same model. It may omit details for a declared purpose, but it must not imply a larger or different admissible-state set.

This gives the architecture one compositional mathematical basis for topics, systems, equations, constraints, and derived structures. A dependency DAG remains useful for one target-solving strategy; the underlying theory may contain cycles and multiple simultaneous constraints.

### Generation contract

A generated problem selects a scoped model slice (M'), supplies visible givens that constrain its admissible states, and selects one or more target quantities. Before delivery, the system must establish that the givens and assumptions admit at least one valid state and that the requested target is derivable/identifiable under the selected relations. If multiple values remain possible, the generator must either add justified givens or choose a different target; it must not present an underdetermined problem as uniquely solvable.

A cross-subject problem composes model slices only through justified correspondences and explicit boundary assumptions. The premise planner then projects that composed slice into learner-visible facts while preserving the same physical and mathematical meaning. This is the common foundation for numerical problems, symbolic derivations, conceptual questions, and MCQs.


## 17. Premise generation extends the existing statement IR

The premise system is not starting from zero. The repository already has a substantial semantic statement pipeline:

- `src/core/statement_types.ts` defines explicit system, given, goal, collection, and selected-relation facts; typed composition nodes; and source-fact references.
- `src/core/statement_ir.ts` builds immutable statement IR, deterministic seeded composition, selected-path facts, and validation.
- `src/core/problem_statement.ts` composes and renders semantic documents, including accessible tables and typed inline content.
- Merged #819 provides a seeded cross-domain premise corpus and adversarial/editorial/accessibility hardening. Earlier #712, #804, and #805 work provides additional deterministic rendering and boundary-test evidence.

This is the existing projection layer. Do not build a second premise renderer, statement AST, or topic-specific HTML path. The new premise planner must feed a proof-constrained plan into this IR and renderer.

Mandatory rules:

- Every generated paragraph or structured block that makes an engineering claim must cite non-empty source fact IDs.
- Selected relation facts must reference the actual selected derivation relation IDs, participating quantity occurrences, and operands.
- The premise may group facts into a scenario, but it may not add physical relationships not represented by a source fact, derived relation, or explicit scoped assumption.
- Use the existing deterministic seed/chooser and validation path. Add new composition nodes only when the current algebra cannot express a genuinely new semantic structure.
- Keep answer values out of visible goal facts and premise text; preserve answer-isolation tests.
- Validate both semantic IR and rendered output. A valid IR does not excuse a renderer that drops, duplicates, or invents content.

The current pairwise #842 composer is not an acceptable final premise implementation: it creates a fixed two-topic sentence and supplies an empty source-fact list for that paragraph. Replace that shortcut with the proof-constrained planner while preserving the useful corpus and renderer tests.

## 18. Forward-only migration policy

Backward compatibility is not a constraint on the internal architecture. When the canonical theory, relation contracts, or premise planner replaces an older representation:

- Replace the old contract and migrate every call site in the same coherent change. Do not keep two competing sources of truth, dual-write paths, compatibility adapters whose only purpose is preserving obsolete internal APIs, or silent fallback behavior.
- Delete obsolete pairwise/topic-specific implementations and tests once their responsibilities are covered by the canonical discovery and composition pipeline. Preserve valuable regression fixtures and semantic corpus cases, not obsolete architecture.
- New runtime logic is strict TypeScript. Browser JavaScript is generated by the trusted compiler workflow; never hand-maintain TypeScript/JavaScript twins.
- Persisted learner progress is not a reason to preserve obsolete internal models, but it must not be silently erased. Any data reset or migration must be explicit, versioned, tested, and documented. If a data set is intentionally disposable, state that clearly before resetting it.
- Prefer one canonical implementation and derived projections. Temporary adapters are allowed only at ingestion boundaries and must be removed when source data has migrated.
- "Unbounded" means open-ended topic count, relation arity, recursive composition depth, and extensible domain concepts—not unlimited runtime work. Algorithms must expose deterministic resource budgets and report incomplete discovery rather than silently truncating or inventing results.
