# Engineering Knowledge Discovery and Question Construction

## Authority and status

This is the governing subsystem contract for the unified architecture in [issue #875](https://github.com/Afthen/bsme-reviewer/issues/875). It describes the destination and invariants; it does not claim that migration is complete. Existing topic folders, MCQ banks, generated registries, and browser modules are migration inputs until their replacements are implemented and verified.

## Canonical engineering evidence

The canonical model is a typed collection of engineering facts, not a directory tree, course list, question bank, or manually maintained graph. It must represent:

- Concepts and quantities, including quantity kind, dimension, canonical unit, sign convention, and physical domain.
- Relations/equations, including symbolic form, variable roles, solver/derivation capability, applicable model regime, and equation-level constraints.
- Model assumptions, boundary conditions, empirical status, approximations, and admissible-state restrictions.
- Source evidence and provenance for constants, coefficients, table values, authored facts, and derived facts.
- Independent physical or mathematical oracles used to validate generated truth.

A quantity-name match or dimensional match is only a discovery signal. It does not prove semantic equivalence. Similar occurrences remain namespaced until evidence establishes a safe correspondence. Never silently merge quantities, assumptions, or models.

Every accepted transformation must preserve the model's admissible solution set, or explicitly record the assumptions, guards, approximation, and resulting restriction. Dimensional consistency is necessary, not sufficient, for a relation to be valid.

## Runtime discovery and graph projections

Discovery consumes canonical typed facts and constraints. It must not depend on hand-authored topic-pair matrices, manually synchronized prerequisite edges, or duplicated topic/bank taxonomy registries.

The runtime pipeline should:

1. Ingest typed model definitions and normalize quantity occurrences, relations, assumptions, constraints, and provenance.
2. Discover candidate quantity correspondences using compatible dimensions and quantity kinds, canonical identities, variable roles, and relation structure. Retain evidence and uncertainty; do not turn candidates into equivalence automatically.
3. Discover relation patterns and possible cross-model connections. A cross-model composition requires an explicit, provenance-bearing boundary equality or another validated physical connection; equal-looking variable names are not enough.
4. Build typed graph projections at the resolutions needed by the consumer: quantity, relation, concept, model, topic, subject, and curriculum requirement.
5. Derive prerequisite/derivation paths from actual relation dependencies and solution paths. Do not invent a pedagogical edge merely because two topics are adjacent in a curriculum.
6. Produce deterministic ordering, bounded candidate evaluation, diagnostics, and explicit unsupported outcomes.

A multi-resolution DAG is a projection of the discovered semantic graph, not a second source of truth. Edges must carry a declared meaning (for example, derives-from, constrains, instance-of, or candidate-correspondence) and provenance. Cycles and ambiguous dependencies must be surfaced and handled explicitly; never silently delete edges to force a DAG. Subject/course labels are classification metadata, not proof of mathematical dependency.

Current reusable foundations include `src/core/knowledge/engineering_theory.ts`, which discovers evidence-bearing quantity correspondences and structural relation patterns, and `src/core/knowledge/topic_connections.js`, which composes multiple topic models using explicit boundary equations. These are foundations to extend and migrate, not permission to create another graph registry.

The runtime graph-projection slice is implemented in `src/core/knowledge/knowledge_graph.ts` and loaded lazily by `src/curriculum/knowledge_graph.ts`. Its concept view groups quantity occurrences only when they carry an explicit `engineeringConceptId`; display-name, symbol, or dimensional similarity never creates a concept node or accepted semantic equivalence. It combines the legacy topic registry with typed MESL foundations and course models in one derived theory, then exposes quantity and relation dependency views, explicit model-composition links, and subject classification views. Only parsed solver-capable equations with an explicit quantity target create derivation edges. Candidate correspondences remain separate evidence and never become equivalence or dependency edges. The Curriculum explorer exposes these views on demand with bounded rendering and cycle diagnostics.

This is an initial projection layer, not completion of the target architecture: concept, topic, prerequisite, and curriculum-requirement projections still need evidence-backed canonical inputs; the remaining topic/bank crosswalks have not all been replaced; and full browser learner-journey acceptance for the new explorer remains outstanding.

## Premise generation

Premise generation extends the existing semantic statement IR and renderer. Do not introduce a parallel statement AST, topic-specific HTML renderer, or manually authored premise bank as the permanent generation path.

Every engineering claim in a premise must be traceable to selected source facts or an explicit scoped assumption. A generated premise should:

- Select a bounded, physically compatible path through one or more relations.
- Preserve units, quantity kinds, domains, constraints, operating regimes, and source provenance.
- Distinguish given values, contextual facts, conditions, assumptions, and requested targets.
- Use a reproducible seed for deterministic variants and tests.
- Reject unsupported causal links, contradictory conditions, ungrounded coefficients, and physically inadmissible states.

Cross-subject composition is allowed when the discovered relations share a defensible physical boundary. It must not be forced by a subject-pair lookup table. If no defensible composition exists within the candidate/depth budget, return a diagnostic rather than inventing a connection.

## One question model, multiple response modes

Generated Problems and MCQ Review are first-class assessment modes over one knowledge-to-question pipeline. A question carries its prompt, premise facts, solution/derivation, knowledge anchors, generation trace, and provenance regardless of how the learner responds.

The shared question kinds include conceptual/theoretical MCQ, scenario-based MCQ, numerical MCQ, word/scenario problem, proportionality/increase-decrease question, multi-step computational MCQ, and structured multi-step assessment. Response adapters support single-choice, constrained numeric, exact accepted symbolic forms within structured fields, and structured multi-field responses. Open-ended free-response essays, arbitrary prose grading, fuzzy matching, and LLM grading are explicitly out of scope per #875.

Presentation, scoring, feedback, persistence, and mastery evidence may remain mode-specific where their measurement semantics differ. Do not merge unlike denominators or evidence ledgers merely because the underlying question model is shared.

A single-choice board-review item has exactly four distinct options and exactly one defensible correct option. Every distractor must identify the misconception/error model and preserve a diagnostic derivation. If the generator cannot produce enough distinct, defensible distractors, it must reject/regenerate the candidate or use another response mode; it must never pad the options with fabricated answers.

The proportionality template represents a law such as (y \propto \prod_i x_i^{p_i/q_i}) with signed rational exponents and input change factors (x_{i,new}/x_{i,old}). It evaluates the output ratio deterministically, classifies increase/decrease/no-change, and derives distractors from explicit errors such as ignoring/reversing exponents or omitting changed variables. It adapts into the shared MCQ response contract only when four distinct options are available.

Every numerical response, including numerical MCQs, requires an identified independent oracle and physical/dimensional validation. A correct option derived from the same unverified assumption is not independent evidence.

## Curriculum and licensure coverage

Keep source authorities distinct:

- CHED CMO No. 97, s. 2017 defines the sample BSME curriculum; institutional curricula and electives may vary.
- PRC Board Resolution No. 57, s. 2013 defines the current catalogued MELE TOS structure unless a replacement is verified.
- The MESL / BSME Integrative scope supplied by the owner is a local integrative-study scope, not an official CHED course group or PRC examination subject.

Coverage is requirement-level evidence, not a count of topic folders or bank files. A defensible coverage record links an authoritative requirement to canonical concepts/relations, authored or generated questions, response modes, independent oracles, and passing tests. Mark requirements as uncovered, partially supported, or validated; do not convert a group-level taxonomy tag into a coverage claim.

## TypeScript and migration rules

- Strict TypeScript is the only hand-authored application source language.
- Browser JavaScript is deterministic compiler output from the committed TypeScript configuration. Never hand-edit generated output; verify it byte-for-byte.
- Third-party vendor code may remain in its vendor boundary. First-party JavaScript is a migration remainder, not an exemption.
- Existing MCQ banks and topic modules are migration inputs. Preserve their useful content, source references, diagrams, constraints, and independent oracles, then migrate them into the shared model.
- Remove obsolete duplicate registries and engines when the typed replacement is complete. Do not keep permanent compatibility layers just to preserve internal implementation details.
- Learner-owned progress/history is different: never discard it silently; use an explicit, tested migration policy.

## Current implementation gaps

At the initial #875 migration checkpoint, the repository already had a typed engineering-theory discovery module, an N-topic composition path, and a numerical problem generator with physical constraints/oracles. MCQ bank JSON and its runtime remained a separate legacy content path. The shared assessment contracts, generated-problem adapter with independent system-oracle comparison, deterministic proportionality premise builder, proportionality MCQ/numeric factory, and relation-derived conceptual MCQ generator are the first implementation slice; they do not yet constitute a unified runtime generator, complete premise composer, runtime curriculum projection, or full TypeScript migration. Keep those acceptance items open until the real application path and deployment are verified.


The executable runtime projection currently includes quantity, relation, model, topic, and subject views. Concept and curriculum-requirement views remain gated on explicit canonical concept identities and source-backed requirement mappings; do not infer either from names or course adjacency.
