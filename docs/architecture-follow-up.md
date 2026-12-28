# Architecture and domain-evidence follow-up

**Owner:** issue #954 / draft PR #973
**Baseline:** `38de13ebe2814533424c677534794e31299eaf8f`
**Preliminary assessment:** [docs/repository-architecture-assessment.md](repository-architecture-assessment.md), delivered by #950 / PR #951.

This file is the working acceptance ledger for the deeper audit. It is deliberately separate from the preliminary assessment: no broad rewrite, framework migration, directory move, or mass conversion is authorized by this plan.

## Architecture direction to evaluate

The owner has established these direction choices for the target architecture:

- **Domain boundaries: modular.** Each domain should own its concepts, invariants, state transitions, and persistence responsibilities; cross-domain dependencies must be explicit.
- **Shared contracts: owned.** Every shared contract needs a clear accountable owner, compatibility boundary, and evolution policy. Avoid a generic shared layer that becomes an unowned dumping ground.
- **Physical-unit typing: quantity-centric.** Engineering APIs should make physical quantities and their unit/dimension/quantity-kind semantics explicit, rather than relying on unrelated raw numbers and loosely associated unit strings.
- **UI architecture: native.** Preserve the native browser ES-module, HTML, and CSS architecture; do not introduce a UI framework/runtime without evidence that it solves a concrete product problem.

These are architecture direction constraints for the audit and proposal, not authorization for a broad rewrite. The audit must show where current boundaries satisfy or violate them, evaluate trade-offs, and propose a reversible migration sequence before implementation.


## Runtime registry contract increment — 2026-12-28

The generated registry now rejects a loaded topic when its runtime core is not an object, its ID differs from the requested registry key, its title/subject differ from the generated manifest, its `varsDb` is not a record, its canonical equations are not an array, or its system factory is absent. Optional spatial and instantiation adapters are checked when present. This closes the runtime-core boundary for the registry loader; it does not validate the full semantic contract of every optional/domain-owned capability.

The registry declaration now exposes an ID-indexed type map for all 29 TypeScript-backed entrypoints. Literal-ID `loadTopic()` calls retain each authored descriptor's exact extension types, while JavaScript-only entries use an explicit common legacy projection. Registry-derived solver admission, solver relation, and exclusion projections are included in both return shapes.

The distinction between domain-owned capability types is intentional: `instantiate` is a function on the spring-network descriptors, while `countRange` is a generic authored range value (for parallel springs, `[2, 4]`), not a universal sampler function. The first validation attempt incorrectly assumed the latter and failed; the guard was corrected to preserve this domain-owned shape and a regression test now exercises it.

## Typed topic-bundle and domain-ownership audit (findings, not decisions)

The current tree has useful pieces of a typed topic contract, but no single end-to-end contract governs authored topic bundles, generated registry loading, semantic discovery, cross-subject composition, quantity semantics, and spatial presentation.

| Existing boundary | Current implementation | Audit finding |
|---|---|---|
| Topic authoring | `types/topic.ts` composes the shared `TopicDescriptor` from named identity, knowledge, system-factory, model-provenance, and spatial-view capabilities. All 29 TypeScript entrypoints have explicit descriptor contracts: 12 use the shared descriptor directly and 17 retain domain-specific extensions. Declaration ownership resolves to 12 shared-contract, 12 topic-local, and five spring-family declarations. | Declaration ownership is explicit, but the full bundle is not closed: 37 JavaScript-only entrypoints, Wind curriculum, sidecar contracts, domain-extension semantics, and all-bundle ingestion/composition remain open. |
| Generated registry declaration | `src/topics/index.d.ts` owns `TypedTopicRegistry`: 29 exact ID-to-module/export type bindings. `loadTopic<T>` returns `LoadedTopicById<T>` for known IDs and the conservative legacy projection for unknown IDs; it does not return `KnowledgeTopicInput`. | The registry preserves each authored descriptor type and a separate legacy-JavaScript projection. Inventory tests verify all 29 IDs, import paths, and export bindings against the generated runtime loader. |
| Knowledge ingestion | `src/core/engineering_theory.ts` defines `KnowledgeTopicInput` over `VariableDatabase`, equations, solver relations, constraints, and assumptions. Its identity and selected model metadata are now derived from `TopicDescriptorCore`. | This remains a legitimate narrower input port for semantic discovery; it is visibly projected from the owned topic descriptor rather than independently defining identity/metadata fields. It is not the authoring bundle. |
| Cross-subject composition | `CrossSubjectTopic` derives common fields and equations from `TopicDescriptorCore`, then adds consumer-specific solver relations and constraints. Domain-owned `instantiate` and `countRange` capabilities are retained as opaque values: the composer only rejects topics that expose them because it requires fixed-schema models. | The consumer no longer assumes that `countRange` is a callable sampler or that every `instantiate` operation has one universal signature. The cross-subject adapter preserves the authored capability shape and rejects capability presence before generation. A canonical spatial-view adapter and complete domain-owned consumer mapping remain open. |
| Physical quantities | `types/topic.ts` consumes `TopicVariableDefinition`; the authoring type carries optional unit/dimension strings plus separate `engineeringQuantityKind` and `unitQuantityKind` assertions. `types/engineering.ts` and `src/cas/algebra.ts` now preserve the two semantic axes separately. | This closes the immediate overloaded-`quantityKind` ambiguity, but the quantity-centric direction is not yet enforced end-to-end at all topic authoring and ingestion boundaries. `engineeringConceptId`, occurrence identity, and boundary ownership still need a complete contract and projection. |
| Spatial boundary | `TopicDescriptor` exposes `createSpatialView`; `CrossSubjectTopic` exposes `createSpatialModel`; spatial composition and renderer adapters also exist as separate modules. | Domain-owned spatial composition, derived spatial models, and native UI views are not represented by one consistent boundary. Preserve the native browser UI; do not make a topic's domain facts depend on a particular renderer. |
| Registry validation | `scripts/gen_registry.js` checks authored bundle structure and metadata at generation time. Runtime `loadTopic()` now validates every loaded bundle's object shape, requested/manifest identity, title and subject consistency, variable metadata record, canonical equations array, system factory, and declared function shapes of optional spatial/instantiation adapters before deriving solver projections. | The runtime core boundary is now exercised across all 66 registry entries. It deliberately does not reinterpret domain-owned generic capabilities such as `countRange` (the parallel-spring range is the authored tuple `[2, 4]`), nor does it establish quantity semantics or validate every domain-specific extension. |
| Contract tests | Compile-time fixtures verify the 29 TypeScript entrypoints and consumer ports. Inventory tests resolve all 29 declaration owners, record direct capability inheritance/members, and cross-check `TypedTopicRegistry` against runtime loader IDs/imports/exports. Runtime core validation covers all 66 bundles. | The 37 JavaScript-only entrypoints still have only the legacy common projection; complete domain-extension validation, consumer-port adaptation, and quantity metadata coherence remain open. |

The generated inventory covers all 66 registry-backed topic bundles, including paired TS/JS files, plus nine non-entrypoint support directories. It records five direct-file shapes: 52 standard `index/relations/schema/system` bundles; nine with `spatial_composition`; three with `diagram`; one with `assumptions`; and one with both `curriculum` and `spatial_composition`. The separate unpaired-JavaScript path inventory records 157 residual application paths, including 37 unpaired entrypoints. These counts answer different questions and must not be conflated.

Representative runtime traces now cover all five shapes:

| Shape / representative bundle | Runtime ownership and consumer | Evidence and remaining limitation |
|---|---|---|
| Standard: `variable_loads` | Its registered entrypoint imports the nested demand-hierarchy model; the bundle's schema, relations, and system use the flattened hierarchy to define variables, equations, and generated state. | `test/powerplant_design_topics_test.js` exercises hierarchy construction, generated values, depth-independent traversal, and invalid topology. The nested directory is support for the parent topic, not a separate registry topic. |
| Spatial composition: Ideal Brayton and Wind Powerplant | Each topic exports `createSpatialView`; `src/core/problem_gen.ts` invokes the adapter on the resolved physical state and rejects incomplete projection/layout results. | Existing spatial and powerplant tests exercise recursive compositions and physical/system constraints. This confirms a runtime path, not independent proof of every diagram's domain equations. |
| Diagram: Bevel Gears, Diesel Cycle, Shaft Rigidity/Deflection | All three diagram modules feed the same `createSpatialView` consumer. Bevel Gears and Diesel Cycle have typed entrypoints and typed diagram modules. Shaft Rigidity/Deflection still has an unpaired JavaScript entrypoint and JavaScript schema/relations/system beside its typed diagram module. | `test/spatial_model_test.js`, `test/mechanical_topics_test.js`, and `test/shafting_system_projection_test.js` check geometry, SI/US projection, cycle continuity, and invalid-state rejection. The shaft-span projection test alone is not an independent oracle for the shaft system. |
| Assumptions: Cooling Tower | The typed `system.ts` imports `COOLING_TOWER_SYNTHETIC_ASSUMPTIONS`; the drift fraction is explicitly synthetic, and water properties identify their 25 °C reference point and narrow-range limitation. | `test/cooling_tower_balance_test.js` checks independent water/solids balances, feasibility, SI/US property projections, and declared assumptions. The topic's local descriptor does not expose the assumption module through `modelAssumptions` or `sources`, so its full provenance is not part of the topic-level metadata contract. |
| Curriculum + spatial composition: Wind Powerplant | The JavaScript entrypoint imports and exports the six-video `WIND_POWERPLANT_CURRICULUM` payload alongside its system and spatial composition. | `test/powerplant_design_topics_test.js` checks the lecture outline and equation family. Repository symbol search found no runtime consumer beyond the topic entrypoint; `topic.curriculum` appears only in that test. The payload is not in `TopicDescriptor` and is not surfaced by the current learner UI. Treat it as authored but not demonstrated learner-facing curriculum until an owning consumer and source-of-truth decision are established. |

The source-import graph on the current candidate reports 464 source nodes, 1,462 literal import/re-export edges, zero unresolved imports, and zero parse errors. It is a reproducible **import graph**, not a function call graph: it does not prove which exported functions are invoked, which topic behaviors are exercised by each consumer, or whether a module is an independent numerical oracle. The graph output is emitted by the script/test run and is not embedded in either inventory JSON.

The nine support directories have distinct observed roles and consumers:

| Support directory | Observed ownership / consumers |
|---|---|
| `src/topics/common` | Shared circular cross-section geometry relation imported by Machine Design shaft-base relations and Power Plant piping-hydraulics relations. |
| `src/topics/hvac/common` | HVAC base variables feed Air Properties, Dryers, and the three air-handling schemas; psychrometric base relations are composed by Air Properties. |
| `src/topics/machine_design/common` | Gear, pressure-vessel, shaft, and stress base schemas/relations are reused across their topic families. `shaft_base_schema.ts` itself composes `stress_base_schema.ts`, so ownership is layered rather than a flat shared bucket. |
| `src/topics/machine_design/couplings/common` | Shared coupling schema/relations depend on shaft-base contracts; the remaining `system_base.js` is imported by five coupling system factories and is still unpaired JavaScript. |
| `src/topics/machine_design/springs` | `types.d.ts` is declaration-only support, not a runtime topic module. |
| `src/topics/machine_design/springs/common` | Shared spring base schema/relations are consumed by period/frequency, cantilever-leaf, helical-coil, series, and parallel spring topics. |
| `src/topics/machine_design/springs/systems/common` | The typed ground-truth helper is shared by the Series and Parallel system factories. |
| `src/topics/powerplant_design/common` | Powerplant base variables are reused by Boiler, Energy Balance, Diesel Engine, Diesel Heat Balance, and Combustion; the directory also owns shared flow/energy and plant-economics relations. |
| `src/topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy` | Nested model/schema/relations/system modules support the parent Variable Loads topic; they are not independent registry entries. |

These are representative path-and-consumer traces, not a complete per-export call graph or a claim that every shared module has one settled domain owner. The import graph establishes literal dependency edges; the named tests establish selected exercised behavior. Remaining source ownership work includes all-bundle consumer mapping, function-level call paths, dynamic/reflection edges, generated-versus-authored provenance, and independent-oracle coverage.

### Typed entrypoint and consumer ownership

- **Shared contract owner:** `types/topic.ts` owns the shared descriptor and named capabilities. Twelve typed entrypoints use `TopicDescriptor` directly.
- **Domain contract owners:** Seventeen typed entrypoints use domain-specific interfaces: twelve declarations are topic-local `index.ts` owners; five spring entrypoints share the family-owned `src/topics/machine_design/springs/types.d.ts`.
- **Typed registry owner:** `src/topics/index.d.ts` owns the exact `TypedTopicRegistry` ID-to-module/export map. The inventory builder cross-checks all 29 entries against generated runtime loaders and records each declaration owner, inherited capability names, and directly declared members.
- **Knowledge ingestion:** `KnowledgeTopicInput` in `src/core/engineering_theory.ts` is the knowledge-engine projection derived from `TopicDescriptorCore`; it intentionally does not own presentation, spatial, or application-reference capabilities.
- **Cross-subject composition:** `CrossSubjectTopic` in `src/core/topic_connections.ts` is the composition projection derived from `TopicDescriptorCore`, with solver relations, physical constraints, and explicit quantity/boundary gates. Instantiation/count-range topics remain unsupported by the fixed-schema composer and are rejected rather than silently flattened.
- **Problem generation:** `TopicRecord` in `src/core/problem_gen.ts` remains a consumer-owned projection with overlapping capability signatures; alignment with shared spatial/instantiation/count-range capabilities remains open.
- **Application and study presentation:** `CurrentTopic` in `app.ts` and `ProblemTopicViewModel` in `src/ui/study_problem_activity.ts` both derive identity/application-reference fields from `TopicPresentationProjection`; the Study problem-view port now passes the structured reference record through to the renderer rather than typing it as a string.
- **Boundary:** declaration ownership and registry parity are now explicit, but they do not prove that every domain extension, assumptions/curriculum/diagram/spatial sidecar, runtime consumer, and persisted knowledge representation has a complete semantic contract. Those remain open.

### Discussion #854 — discovery-first architecture and delivered foundations

[Discussion #854](https://github.com/Afthen/bsme-reviewer/discussions/854) and the canonical [Engineering Knowledge Discovery contract](engineering-knowledge-discovery.md) govern this architecture. The topic-bundle ownership work in this PR is a necessary boundary/adapter audit; it is not a replacement for the typed engineering-theory substrate and it is not completion of the wider architecture.

**Already delivered — preserve and extend, do not duplicate:**

- PR [#846](https://github.com/Afthen/bsme-reviewer/pull/846) supplies the typed engineering-theory kernel: occurrence-preserving quantities, relation expressions, assumptions, constraints, unit semantics, provenance, and N-topic structural discovery.
- PR [#853](https://github.com/Afthen/bsme-reviewer/pull/853) supplies immutable, proof-carrying multi-theory composition through explicit provenance-bearing boundary assertions; it preserves quantity occurrences rather than merging them.
- PR [#842](https://github.com/Afthen/bsme-reviewer/pull/842) integrates that foundation with bounded symbolic elimination and problem generation over selected multi-subject derivation paths.
- The derived runtime graph projection already exposes quantity, relation, model, topic, and subject views. Candidate correspondences remain separate evidence; explicit concept identity is required for concept grouping, and source-backed requirement mappings gate curriculum-requirement views.
- The existing immutable statement IR and renderer are the premise-generation path. Do not introduce a competing graph registry, solver, statement AST, or renderer.

**Remaining architecture gaps:**

- Complete migration of legacy topic modules, MCQ banks, and taxonomy/crosswalk inputs into the shared typed knowledge-to-question pipeline; MCQ bank JSON/runtime remains a separate legacy path.
- Complete source-backed canonical concept, occurrence, boundary, assumption, and curriculum-requirement inputs across every domain. The concept and curriculum-requirement projections remain gated; names, symbols, dimensions, and course adjacency are not substitutes for canonical identities.
- General equivalence-class and conservation/invariant discovery, stronger proof-level distinction between mathematical equivalence and physical/engineering compatibility, and broader independent physical-oracle coverage remain open.
- The cross-subject consumer adapter in this branch still has a fixed solver schema and rejects topics exposing generic `instantiate`/`countRange` capabilities rather than flattening them. This is a consumer limitation; it does not mean N-topic discovery or proof-carrying composition is absent.
- Full multi-resolution curriculum projections, normalized official PRC TOS coverage, validated assessment/learner-evidence links, and real browser learner-journey acceptance remain incomplete.

**Invariants:** accepted transformations must preserve the admissible solution set or record explicit assumptions, guards, approximations, and restrictions. Quantity correspondences remain candidates until evidence supports a stronger relation. Cross-model composition requires explicit, provenance-bearing physical boundaries. A multi-resolution DAG is a derived projection, not a competing source of truth; cycles and ambiguity must be surfaced rather than silently removed. No hand-authored all-pairs subject/topic matrix, LLM correctness dependency, or similarity-based equivalence is permitted. E-graphs remain a candidate technique, not an adopted dependency.

**Boundary of this PR:** the 29-entry declaration-owner map and consumer projections make current ownership visible. They do not establish semantic completeness of all domain extensions or finish the #854/#843/#442 architecture.

### Quantity semantics and cross-subject composition — exact head `fde4992`

The earlier single `quantityKind` field conflated two different questions: what behavior a unit has in the unit system, and what engineering quantity a variable represents. The current implementation separates them:

- `UnitQuantityKind` is owned by the unit registry and describes unit behavior (for example linear, absolute temperature, temperature interval, angular displacement, or angular/cyclic frequency). A topic may assert this metadata, but the registry is authoritative and rejects a mismatch.
- `EngineeringQuantityKind` is a typed engineering-semantic classification (currently power, torque, energy, thermal energy, and efficiency). A declaration is checked against the registered physical dimension; a false declaration such as dimensionless ratio as power remains unknown/rejected.
- The CAS variable contract and engineering-theory projection preserve both fields independently. Missing engineering semantics remain explicitly undeclared; they are not inferred from a display name or a generic linear unit.
- Cross-subject candidate discovery compares registered unit dimensions and unit kinds and rejects explicitly conflicting engineering quantity kinds. Actual theory composition has the stronger gate: compatible dimensions, unit kinds, matching engineering quantity semantics, and a non-generic semantic kind on both occurrences, plus an explicit declared-boundary or problem-assumption record. Candidate discovery is not itself proof of physical identity.
- Adversarial tests distinguish torque from energy even though both have the same physical dimensions, reject engineering quantity declarations inconsistent with unit dimensions, and use physically valid power/torque/energy fixtures for cross-subject tests.

Exact-head verification: BSME targeted regression passed **1,009 tests across 34 files** and strict TypeScript passed in [run #52287569756](https://github.com/Afthen/bsme-reviewer/actions/runs/52287569756). The full REST audit, 16-shard matrix, UI/browser acceptance, and accessibility/responsive checks remain outstanding because the PR is draft. This increment does not complete the full quantity-centric authoring contract, canonical concept/boundary ownership across all topic bundles, or all cross-subject semantic mappings.

### Shared topic core projection — exact head `735b61e`

A type-only shared projection, `TopicDescriptorCore`, now owns the common identity, title/subject/category, variable database, equation set, system factory, and model-provenance fields selected by runtime consumers. It is a `Pick` of the authored `TopicDescriptor`, not a competing bundle definition.

- `KnowledgeTopicInput` derives its identity and selected model metadata from `TopicDescriptorCore`, while retaining its narrower semantic-ingestion fields and untrusted normalization boundary for equations, constraints, and assumptions.
- `CrossSubjectTopic` and its input port derive common descriptor fields from the same core projection. Their normalized solver relations, constraints, instancing/count capabilities, and legacy spatial-model rejection remain consumer-specific.
- The exact-head type check initially found the app's `CurrentTopic.category` declaration was narrower than the descriptor's explicit nullable category. It was corrected to `string | null`, preserving the descriptor's actual contract instead of coercing null into an empty or invented category.
- Exact-head BSME tests and strict TypeScript passed on `735b61e` in [run #52290437350](https://github.com/Afthen/bsme-reviewer/actions/runs/52290437350): **1,009 tests passed across 34 files**, strict TypeScript passed. Trusted generated-output verification completed in [run #52290474337](https://github.com/Afthen/bsme-reviewer/actions/runs/52290474337); no generated JavaScript changes were necessary.

This is a first consumer-port reconciliation, not completion of the full topic-bundle contract. Capability ownership (`applicationReference`, `curriculum`, `instantiate`, `countRange`, spatial adapters), runtime registry validation, all-bundle ingestion projection, and canonical concept/occurrence/boundary semantics remain open.

### Explicit topic capability ownership — exact head `b02e504`

The shared descriptor is now a composition of named capability interfaces: identity, knowledge/schema, system factory, model provenance, and spatial view. This makes the ownership boundary explicit without adding optional catch-all fields to the descriptor.

- The shafting torsion topic declares its application reference through `TopicApplicationReferenceCapability<TReference>`.
- Spring-network topics declare count-based instancing through `TopicInstantiationCapability<TArgs, TInstance>` and a separate `TopicCountRangeCapability<TRange>`.
- The instantiation and range contracts are intentionally separate and generic. Other current topic families use a function-valued range sampler and additional method/hierarchy arguments; the spring networks use a fixed tuple range. A universal `countRange: [min,max]` or `instantiate(count)` assumption would misrepresent those topic contracts.
- Wind Powerplant curriculum remains outside the shared descriptor until its shape, provenance, and runtime learner consumer are established. `createSpatialView` is the canonical spatial capability; `createSpatialModel` remains legacy-only.

Trusted generated-output verification [#52291608236](https://github.com/Afthen/bsme-reviewer/actions/runs/52291608236) completed successfully with no generated JavaScript changes. Exact-head tests and strict TypeScript passed in [#52291564133](https://github.com/Afthen/bsme-reviewer/actions/runs/52291564133): **1,009 tests passed across 34 files**. Full REST/matrix and browser/UI acceptance remain outstanding while the PR is draft.

### Independent-oracle audit for representative physical slices

The first vertical-slice tests were not uniformly independent: the original Brayton, static-failure, and Mohr-transformation checks derived expected values from fields returned by the same `createSystem()` under test. Those tests could therefore adapt to an incorrect change in the system's declared inputs. They now use separately declared SI/US fixtures and recompute expected outputs independently:

- Ideal Brayton: fixed air-standard input fixture; independently calculate compressor/turbine states, compressor/turbine/net work, heat input/rejection, both efficiency identities, first-law closure, net power, and unit-registry projections.
- Static failure: fixed fourth-quadrant principal-stress/material fixtures; independently calculate Tresca, von Mises, Saint-Venant, Beltrami-Haigh, Rankine, Coulomb-Mohr, Modified Mohr, allowable stress, and required area.
- Mohr transformation: fixed 2D/3D stress fixtures; independently calculate circle geometry, principal stresses/angles, transformed stresses, 3D shear/mean/von-Mises stress, and principal strain.

These are independent analytical regression fixtures, not external textbook benchmarks. Existing source-backed cases (including Beer & Johnston, Shigley, Hibbeler, and NCEES reference material) remain separately identified in the stress test suite. The audit still does not establish independent-oracle completeness for every topic/domain, nor does a passing formula fixture establish full learner assessment or competency coverage.

The present layout is domain-oriented in parts (`machine_design`, `powerplant_design`, and other topic families), and the native HTML/CSS/ES-module UI remains intact. That is not yet proof of modular domain ownership: shared support, quantity definitions, system factories, spatial compositions, registry loading, and consumer ports still cross these boundaries without a complete ownership/call-site map.

### Proposed, reversible sequence (not an accepted architecture decision)

1. Decide whether to evolve `TopicDescriptor` into the single owned topic-bundle contract or replace it; do not add another generic shared interface before resolving its existing overlap.
2. Define the topic quantity boundary around explicit quantity kind, dimension identity, canonical unit, domain constraints, and provenance, aligned with the authoritative unit registry. Remove the competing `VariableMetadata` shapes rather than layering another weak alias over them.
3. Keep `KnowledgeTopicInput` as a deliberately narrower semantic-ingestion projection and make `CrossSubjectTopic` a derived consumer port or explicit adapter, not a parallel bundle definition.
4. Separate domain-owned spatial composition from renderer-specific native UI views, preserving current validated geometry, topology, and learner-facing behavior.
5. Align the generated registry declaration, generation-time checks, runtime validation, and type fixtures with the selected contract. Test all observed bundle shapes, including shared support and optional spatial capabilities.
6. Migrate one representative vertical slice end-to-end only after the contract is validated against its independent SI/US oracle, unit semantics, spatial output, and actual application consumers. Then sequence the remaining domains by ownership and dependency evidence.

This proposal does not authorize a mass JavaScript conversion, directory move, new UI framework, duplicate compatibility layer, or broad rewrite. The contract must make invalid domain data difficult to express while preserving a reversible path for the 157 legacy sources and the current generated registry.

## TypeScript migration baseline interpretation

The current source inventory must be read as source-of-truth versus generated-output evidence, not as a raw language-percentage contest:

- Under `src/`, the baseline records 302 runtime TypeScript implementations and 157 first-party unpaired JavaScript sources. The 511 JavaScript-file count also includes compiler-generated paired outputs, vendored JavaScript, and generated registry outputs.
- At audited main SHA `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`, repository tooling remains predominantly JavaScript: `scripts/` has 90 JavaScript-like files and no TypeScript sources; `.github/scripts/` has two JavaScript-like files and no TypeScript sources. Test support has 165 JavaScript-like files and three TypeScript files under `test/`, plus four JavaScript-like files and 52 TypeScript files under `tests/`.
- The #973 candidate adds `scripts/source_import_graph.mjs` and four JavaScript regression files. Its candidate-head inventory therefore records 91 script JavaScript files and 169 test JavaScript files; the new script is explicitly inventoried as first-party unpaired tooling rather than being mistaken for a paired TypeScript output. These branch-local counts do not rewrite the main-baseline counts above.

The migration target includes runtime code, test support, and repository tooling. These counts do not justify a mass conversion; they establish that source ownership, typed contracts, and migration sequencing must include tooling and tests rather than treating the application runtime as the whole migration.

## Progress ledger

| Workstream | Current evidence | Completion requirement | Status |
|---|---|---|---|
| Legacy topic source ownership | Added `docs/repository-source-inventory.json`: all 157 baseline paths are present in the exact audited tree; 37 unpaired `index.js` files are direct entrypoints among 66 generated topic loaders; 154 paths sit in 37 registered bundle directories. | File-by-file direct/transitive imports, ownership, source kind, consumer reachability, independent numerical/spatial behavior, and typed bundle contract | Path inventory and representative traces for all five bundle shapes and nine support directories recorded; exhaustive per-bundle consumer/function-call tracing, dynamic/reflection edges, and contract consolidation still open |
| PRC MELE TOS mapping | Structure inventory: 3 weighted sections; catalog competencies 6/13/8 vs summary groups 4/6/8; Math weights differ from summary item counts, Machine/Power lack weights; 68 course mappings (42 with competency IDs, 21 unique, five unmapped, four ambiguous); 12 CHED outcomes course-mapped but all coverage-unmapped; 133 content-crosswalk rows (115 PRC-group-linked, of which 9 carry reviewed direct topic-to-competency/TOS-subtopic links and 106 remain group-only; 18 supplemental). Course-mediated join yields 137 candidate associations across 115 unique content rows for 16 competencies; six mapped competencies have no content candidate, five lack course mapping, and nine cross-group course matches (eight supplemental algebra banks, one Power Plant piping/hydraulics topic associated with Fluid Mechanics) are flagged. The catalog has 27 competency entries but only 26 unique IDs (`thermodynamics` is reused across Mathematics and Power Plant); four course mappings are ambiguous and require `{prcGroupId, competencyId}` identity. Five candidate-bearing competencies use ambiguous courses; 22 candidate rows are shared between Strength of Materials/Stress Analysis (10) and Mathematics/Power Plant Thermodynamics (12), so those associations must not be double-counted. Power Plant difficulty 54/36/10 and cognitive 13/34/35/14/1/3 are separate, independently reported distributions; no equivalence is inferred. | Validate course-mediated candidates against detailed official TOS subtopics, knowledge/equations, assessments, independent oracles, and learner evidence; resolve source and weighting discrepancies | Structure inventory, course-mediated candidate join, two representative vertical traces, and Machine Design row-level cognitive allocation (32 item-bearing rows) added/tested; Mathematics row-level cognitive allocation (43 rows) is now normalized from rendered page 10; Power Plant aggregate cognitive discrepancies remain explicit and unnormalized; detailed TOS-row semantic validation remains open |
| Physical quantity and oracle audit | Stress Analysis slice exercises ten registered SI/US topic systems with existing textbook-backed regression cases; Ideal Brayton now has an independent closed-form analytical oracle and SI/US checks. Typed unit/dimensional core and separate topic systems exist; AST replay alone is not independent. | Cross-domain SI/US, affine temperature, compound-unit, conversion, and independent numerical-oracle tests across all domains | Partial; two representative vertical slices verified, broader audit open |
| Learner evidence lineage | Structured attempts, MCQ, equation, unit-conversion, and mastery records have separate persistence boundaries | Explicit validity/decay/aggregation policy; preserve exposure vs attempt vs correctness vs competence | Partial; integration policy unresolved |
| Agentic CI/CD cost | Registered workspace profiles and exact-head artifact manifests work; current sample shows coalesced post-CI triggers | Job-level queue/setup/execution/runner-seconds and measured duplicate-work analysis; adaptive profile selection proposal | Partial; job-level cost not measured |
| Repository protection | Main currently reports unprotected; ruleset inventory empty; classic protection details unavailable to the integration | Automated required checks and force-push protection without human-review requirements, or documented capability blocker | Unresolved |
| Steering-message integration | Main `bc88421b3739e386edb33bba0938f19a73effa3b` contains the trusted main-only README checkpoint integrated by controller run [#52318202735](https://github.com/Afthen/bsme-reviewer/actions/runs/52318202735); all five candidate acceptance workflows passed before integration. PR branch merge commit `09355faa32b7d5d6ebe940bb0d01ef1f60f95b91` brings that checkpoint into the feature branch. The checkpoint still records the prior PR head and seven direct links; current branch head and nine-link inventory require a refresh. | Refresh the steering checkpoint through the trusted controller after this ownership/curriculum reconciliation; keep README changes main-only. Repository protection settings remain unverified; no settings were changed. | Controller integration succeeded; checkpoint refresh pending; protection status unresolved |
| Release authorization | Historical run [#52187896737](https://github.com/Afthen/bsme-reviewer/actions/runs/52187896737) deployed `ff32a2fe9d0480da3f5e9d604d44b561fbe8aaa1` and verified its public `release.json`; no direct owner approval was recorded for that historical deployment. This was subsequently corrected by PR #958 / issue #957: current `deploy.yml` lets `workflow_run` events perform exact-head validation only, while build/deploy require an owner-triggered `workflow_dispatch`, exact current-main SHA, and `AUTHORIZE-PAGES-RELEASE`. Validation-only run [#52224097597](https://github.com/Afthen/bsme-reviewer/actions/runs/52224097597) completed without build or deploy. Environment reviewer settings remain unreadable through the integration. | Verify the existing owner-dispatch gate and exact-SHA/public-manifest behavior; inspect environment reviewer settings only through an authorized settings route. Do not weaken full-suite, artifact, or public-manifest checks. | Owner-dispatch release gate implemented; workflow-run validation-only behavior confirmed; environment reviewer settings unverified; no release of current main claimed |

## Required evidence format

For each mapped source or competency, record the exact repository path/ID, current consumer, source-of-truth boundary, test/oracle, evidence status, and unresolved assumptions. Use `candidate`, `mapped`, `validated`, or `unmapped` explicitly. A filename match or group-level PRC link is not proof of runtime reachability or competency coverage.

## Guardrails

- Preserve independently implemented engineering numerical systems and authored domain assumptions.
- Do not treat AST replay of the same relation definition as an independent oracle.
- Do not merge structured assessment evidence into mastery aggregates without a pedagogical validity contract.
- Do not remove deterministic acceptance gates in favor of model judgement.
- Do not mass-convert the 156 legacy topic files; migrate one verified domain slice at a time after the typed topic-bundle contract exists.
- Do not introduce human-review approval gates as part of automated branch protection; deterministic required checks are compatible with autonomous execution.

## Closure

Close issue #954 only when every workstream has reproducible evidence and all remaining gaps are explicitly accepted or resolved. The draft PR may accumulate incremental, independently verified work; do not mark it ready merely because this ledger exists.


## Repository-history follow-through

The closure and discussion reconciliation is recorded in [Repository closure and discussion follow-through audit](repository-follow-through-audit.md). It distinguishes delivered implementation, design-only no-go decisions, not-planned proposals, superseded branches, and the one confirmed premature closure (#415). The README steering checkpoint remains main-only and is updated through the trusted checkpoint controller, not from this feature branch.


## Verification and status source

This document records durable audit findings and migration proposals, not mutable branch status. The exact current PR head, passing and skipped workflow runs, and remaining acceptance are maintained in the canonical status comment on issue #954 and the owning PR #973. Do not copy a branch SHA into this static architecture document; every candidate commit requires fresh exact-head verification.

The audit currently includes the learner-evidence identity/provenance correction, Machine Design and Mathematics row-level TOS cognitive normalization, and the typed topic-contract/domain-ownership assessment. Power Plant row-level cognitive allocations remain unnormalized after rendered review: page 6–9 group summaries total 99 cognitive allocations across 100 items, the overall row prints 100, and section 6.0 itself prints 18 items but only 17 cognitive allocations. The visible 6.1 and 6.7 subtopic rows each assign one evaluation item, while the section 6.0 summary prints one. The overall row also differs from the sum of group summaries by one Application/Analysis allocation. Preserve the printed values; do not infer which aggregate cell is wrong. Function-level call tracing, complete domain ownership, independent-oracle coverage, and full learner-journey/assessment closure remain open. Draft PR checks do not constitute full acceptance.
