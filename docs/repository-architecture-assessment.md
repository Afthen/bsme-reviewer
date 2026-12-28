# Repository architecture assessment — preliminary evidence

**Status:** Draft / evidence collection in progress. This is not a final architecture decision, rewrite plan, or claim that the repository audit is complete.
**Audited default-branch snapshot:** `59f0acd9c2e839877b9b0cf153e73a5a19893614` (`main`, refreshed 2026-12-28).
**Governing assessment issue:** [#950](https://github.com/Afthen/bsme-reviewer/issues/950).
**Related learner-journey work:** [#946](https://github.com/Afthen/bsme-reviewer/issues/946) / [PR #947](https://github.com/Afthen/bsme-reviewer/pull/947) merged at this snapshot. Its exact-head BSME, UI, browser-performance, spatial-visual, statement-corpus, issue/PR governance, and real-browser workspace checks passed. This establishes engineering acceptance for the implemented journeys, not learner competence or pedagogical efficacy.

## Executive assessment

The repository is not a blank-slate architecture problem. It already contains meaningful typed domain infrastructure: a canonical engineering-theory model, evidence-preserving knowledge-graph projections, a typed assessment engine, physical-domain validation, a source-backed CHED/PRC curriculum catalog, and a change-aware CI verification planner. The main architectural risk is **transitional incompleteness and inconsistent ownership at the edges**, not the absence of any coherent model. The exact current tree has advanced by one paired Study activity-definition module since the committed migration baseline; current tree counts below supersede the older baseline counts.

Three facts are already established:

1. The stated TypeScript-native target is not yet achieved. A fresh recursive-tree count at `59f0acd9c2e839877b9b0cf153e73a5a19893614` records 511 application JavaScript sources, 365 TypeScript files, 302 same-path runtime TypeScript/JavaScript pairs, and 157 legacy unpaired first-party JavaScript sources (with 50 vendored JavaScript files and two generated manifest outputs separately classified). The committed migration baseline was reconciled in PR #953 and now matches the recursive application-source inventory: 511 application JavaScript sources, 365 TypeScript files, 302 same-path runtime TypeScript/JavaScript pairs, and 157 legacy unpaired first-party JavaScript sources. The repository-wide tooling inventory is separately recorded in `docs/typescript-migration.md`. A path-level distribution shows 156 of those 157 unpaired sources are under `src/topics` (92 `machine_design`, 64 `powerplant_design`); the remaining file is `src/ui/spatial_svg_atlas.js`. The topic modules are not homogeneous application glue: they form repeated domain bundles with `schema.js`, `relations.js`, `system.js`, `index.js`, and occasional `spatial_composition.js` files. They require a module-contract and domain-validation migration strategy, not a blind conversion batch.
2. Curriculum source coverage and demonstrated learning coverage are deliberately distinct. The canonical catalog carries CHED and PRC source relationships, but the current coverage contract does not claim that catalog presence, course mapping, question-bank presence, or assessment availability proves knowledge coverage or learner attainment.
3. Agent-led bounded engineering execution is now operationally demonstrated, but it does not replace independent deterministic verification. The issue-body workspace controller has passed read-only and write-bearing artifact round trips. The main-checkpoint controller also completed a full exact-head cycle in [run #52205361791](https://github.com/Afthen/bsme-reviewer/actions/runs/52205361791): candidate validation, all five candidate acceptance workflows, main fast-forward, and post-write exact-main checks. The broader CI/CD consolidation remains unmeasured and incomplete.

## Method and evidence boundary

This refreshed pass inspected the live main commit above, the TypeScript migration baseline, architecture and migration contracts, curriculum coverage documentation and catalog, representative physical-domain, unit, equation, knowledge, assessment, learner UI, and CI orchestration modules, plus the live workflow inventory. It traced the production assessment composition root and the generated topic registry into representative legacy topic bundles. It also inspected the active learner-journey issue/PR so this assessment does not duplicate that implementation. A draft follow-up [#954 / PR #973](https://github.com/Afthen/bsme-reviewer/pull/973) now carries a machine-readable 157-path inventory checked against this exact main snapshot, a generated-loader map, and a regression test (3/3 passed). The inventory confirms 66 generated topic loaders, 37 unpaired JavaScript entrypoints, and 154 files grouped under 37 registered bundles. It does not yet trace source-body import edges or transitive consumers. Exhaustive call-graph classification and competency-level TOS coverage remain incomplete.

Only confirmed facts are stated as findings. Where the repository has not yet been traced end to end, the report marks the question unresolved rather than inferring correctness from type declarations, filenames, or documentation claims. The counts below are freshly recomputed from the recursive Git tree at the exact audited SHA; the older committed migration baseline is shown separately where relevant.

### Prior audit evidence and temporal limits

`docs/repository-audit-2026-12-25.md` and `docs/development-throughput.md` already contain substantial historical evidence. The latter records a complete available Actions-history pagination pass of 16,842 runs through 2026-12-22, a 100-run workflow fan-out window, representative suite medians, matrix runner-seconds, commit fragmentation, and exact-head acceptance observations through 2026-12-26. This assessment reuses those records rather than claiming no measurements exist.

The 2026-12-22 measurements include 23 ready-queue handoffs, 20 task-graph audits, and 20 branch-lifecycle audits in the latest 100-run window; representative medians of 105 s for BSME tests, 77 s for UI Quality, and 269 s for Browser Performance; and about 792 runner-seconds for a representative 16-shard matrix. The same document records later trigger-policy corrections and predecessor-head exact-SHA results.

These are historical, time-bounded measurements. A fresh 100-run Actions sample on the 2026-12-27 main snapshot spans 16:06:48Z–22:58:18Z and confirms 19 workflow definitions. It records 24 post-PR task-graph triggers, 21 post-PR branch-lifecycle triggers, eight canonical issue-DAG audits and eight ready-queue handoffs. The post-CI workflows now have exact-head/preflight coalescing, so trigger counts are not counts of full audits. Six generated-output sync runs were skipped because their comments lacked the required canonical request marker; the owner-managed `BSME_AUTOMATION_TOKEN` was already configured and verified by successful promotions in #888. The same sample includes two successful agent-workspace runs, including a 35.5-second TypeScript-focused run that returned one generated runtime patch.

The current sample still does not establish queue time or runner-seconds: the returned run-level API timestamps do not separate queue from execution, and elapsed workflow duration is not job-level runner cost. Before retiring or consolidating workflows, collect job-level queue/setup/execution/cancellation/runner-seconds by exact PR head and changed-path class. Preserve the historical measurements as a comparison point and account for workflow-policy changes since their capture.

## Confirmed current-state findings

### 1. Language ownership and generated output

Main's `scripts/typescript-migration-baseline.json` records:

| Measure | Count | Meaning |
|---|---:|---|
| Application JavaScript sources under `src/` | 511 | Current first-party runtime JavaScript in the audited tree |
| TypeScript files under `src/` | 365 | Current application TypeScript sources |
| Paired runtime TypeScript/JavaScript implementations under `src/` | 302 | Same-path TypeScript sources with committed JavaScript runtime counterparts |
| Legacy unpaired JavaScript sources under `src/` | 157 | First-party JavaScript without a same-path TypeScript source |
| Vendored JavaScript files | 50 | Separately classified vendor code |
| Generated manifest outputs | 2 | Topic and MCQ index outputs |
| Whole-repository JavaScript-like files | 769 | 737 `.js`, 28 `.cjs`, and 4 `.mjs` files |
| Whole-repository TypeScript files | 423 | Includes application, test, tooling, and type-support sources |

The older committed migration baseline records 510 application JavaScript sources, 364 TypeScript files, and 301 paired runtime implementations. It is not the current tree count; the extra pair is the Study activity-definition module merged in PR #947.

The baseline is explicit and reproducible. Its `legacyUnpairedSources` array allows a more useful first classification:

| Unpaired source group | Count |
|---|---:|
| `src/topics/machine_design/**` | 92 |
| `src/topics/powerplant_design/**` | 64 |
| `src/ui/spatial_svg_atlas.js` | 1 |

The 156 topic modules follow a repeated domain-plugin pattern. A representative machine-design bundle has `schema.js` importing shared `DIMENSIONS` and declaring variable metadata/domains/units; `relations.js` uses `defineRelation` and `compileRelations`; `system.js` implements SI/US numerical ground truth; and `index.js` composes the topic descriptor from those pieces. A representative powerplant bundle similarly uses `projectTopicSystem` and a separate spatial composition module that declares equipment, ports, and process connections. These files are domain logic and content, not merely presentation code.

The basename inventory is 38 `system.js`, 37 `index.js`, 36 `relations.js`, 34 `schema.js`, eight `spatial_composition.js`, and three other files. This suggests a stable module contract that has not yet been expressed as a single typed contract. The next migration step should define and validate the topic bundle interface, add representative type/contract tests, and migrate one domain slice at a time while preserving independent numerical oracles. Each topic formula and SI/US system requires domain review; the raw file count is not a safe conversion plan.

The remaining one unpaired UI file, `src/ui/spatial_svg_atlas.js`, should be audited separately because it has a different ownership and migration path. The 157-path inventory and generated-loader regression are currently in draft PR #973; their passing checks do not complete the source-body import graph.



Generated JavaScript is committed because the application uses native browser ES modules. The established migration pattern compiles TypeScript to the existing `.js` import path and verifies output parity. The workspace task profiles use explicit output allowlists; a new TypeScript module must be registered in both the focused and full profiles, and feature-only outputs need a temporary allowlist exemption until merge. This is a sound safety boundary, but it adds a maintenance obligation whenever a new runtime module is introduced.

**Confirmed problem:** the TypeScript-native goal is not complete while 157 legacy unpaired first-party JavaScript sources remain. **Unresolved:** which of those sources are active production paths, duplicate implementations, data-only modules, or safe-to-retire legacy paths. A path-by-path call-graph and consumer audit is required before prioritizing migration.

### 2. Engineering knowledge and domain ownership

`src/core/engineering_theory.ts` defines a typed knowledge model with quantity occurrences, unit semantics, relations, assumptions, constraints, and provenance. Its documentation explicitly says similar quantities are not silently merged and that discovery emits evidence-bearing candidates. `src/core/knowledge_graph.ts` builds evidence-preserving graph projections from that model; candidate correspondences remain separate from asserted derivation edges.

`src/core/equation.ts` owns canonical equation entities and solver-capable relation projections. It keeps the distinction between an equation existing in the knowledge taxonomy and being admitted to the numerical solver. This is an important domain boundary: taxonomy presence must not imply solver capability.

`src/core/assessment_engine.ts` consumes typed engineering knowledge and shared question contracts. The engine delegates generation adapters to `assessment_generation.ts` and response evaluation to `assessment_validation.ts`; the latter distinguishes correct, partial, incorrect, unsupported, and invalid responses. This is a meaningful separation of generation from response evaluation.

**Strength:** a shared, typed knowledge-to-assessment direction exists and is documented. **Unresolved:** the complete production call graph from every topic module through ingestion/discovery, equation admission, problem generation, question generation, and UI is not yet established. In particular, the remaining unpaired JavaScript topic modules may still carry authoritative content or logic outside the newer typed model.

### 2a. Representative typed execution path

The inspected modules establish the following component contracts:

1. **Knowledge construction:** `createEngineeringKnowledgeTheory(topics)` in `src/core/engineering_theory.ts` creates the typed theory from topic inputs. `composeEngineeringKnowledgeTheory(...)` combines scoped inputs, while `discoverEngineeringKnowledgeStructures(...)` returns evidence-bearing structural correspondence candidates rather than silently merging similar quantities.
2. **Graph projection:** `buildEngineeringKnowledgeGraph(...)` in `src/core/knowledge_graph.ts` projects typed theory into graph nodes and edges. Its node and edge types distinguish quantities, relations, derivations, concepts, models, topics, and subjects; discovery candidates remain distinguishable from asserted derivations.
3. **Assessment orchestration:** `createAssessmentEngine(options)` in `src/core/assessment_engine.ts` accepts an `AssessmentProblemProvider`. For word-problem, multi-step MCQ, and structured multi-step requests, it explicitly refuses to proceed without a provider; when one is supplied it calls `problemProvider.generate(knowledge, model, request)`.
4. **Assessment adaptation:** `src/core/assessment_generation.ts` exposes adapters such as `createGeneratedProblemAssessment(...)`, `adaptGeneratedProblemToAssessment(...)`, and `createStructuredMultiStepAssessment(...)` to convert generated problem candidates into typed assessment forms.
5. **Response evaluation:** `evaluateAssessmentResponse(...)` in `src/core/assessment_validation.ts` evaluates submitted responses and returns structured field/response evaluations, keeping correctness and unsupported/invalid states explicit.
6. **Curriculum boundary:** `isCurriculumCatalog(value)` in `src/ui/curriculum_explorer_controller.ts` validates unknown catalog input before the explorer controller uses it. This validates shape, not the completeness or assessment coverage of every catalog entry.
7. **Learner activity orchestration:** `coordinateStudyActivity(...)` and `renderStudyActivityWithRecovery(...)` in `src/ui/study_activity_coordinator.ts` route activity work through injected services and explicit recovery behavior.

This is a real architectural spine: typed knowledge, graph projection, provider-based problem generation, assessment adaptation, response evaluation, catalog validation, and learner orchestration have explicit module contracts. It is not yet a proven end-to-end production trace for every topic. In particular, the runtime composition root that injects each `AssessmentProblemProvider`, the active consumers of legacy topic modules, and the persistence path from evaluation to longitudinal learner evidence still require call-site tracing.

### 2b. Production assessment composition and evidence boundary

The typed assessment path is connected to the production application; it is not only a set of isolated module tests:

1. **Application composition:** `app.ts` instantiates `createAssessmentSessionController(...)` and supplies `getTopics: getSelectedTopics`. `getSelectedTopics()` calls `loadTopics(selectedTopicIds)` through the generated topic registry, rejects loaded topics without a typed system factory or equation relations, then builds the shared equation-material projection and configures the mastery pool.
2. **Session orchestration:** `src/ui/assessment_sessions.ts` creates `createAssessmentRuntime(...)` for generated MCQ Review, structured multi-step, and word-problem flows. Generated MCQ artifacts pass through `toGeneratedMcqSets(...)`; the controller exposes the shared `evaluateAssessmentResponse(...)` evaluator to the learner UI.
3. **Runtime composition:** `createAssessmentRuntime(sources)` builds `EngineeringKnowledgeTheory` from selected topics plus optional knowledge-only topics and injects a `createProblemProvider(...)` into `createAssessmentEngine(...)`. The provider uses seeded randomness and `generateSelectedProblem(...)`; the latter selects a cross-subject composition or calls the existing `generateProblem(...)` path for a single topic.
4. **Candidate validation:** the provider calculates `evaluateGeneratedProblemTrace(...)` before emitting an assessment candidate. That routine excludes target/intermediate values supplied by the topic's `createSystem` factory and recomputes them by replaying each isolated equation AST through `evaluatePhysicalAST(...)`. This is a distinct recomputation path from the topic system output, but it reuses the same relation AST and physical AST evaluator. It should not be described as a fully independent engineering oracle until it is cross-checked against independently implemented domain calculations and source evidence.
5. **Response and persistence:** structured assessment rendering calls `evaluateAssessmentResponse(...)` and persists the submitted response plus evaluation under local key `bsme.assessmentEvidence.v1`; in-progress drafts use `bsme.assessmentDraft.v1`. The local-data contract says this structured-attempt store is not included in the portable mastery export. Formula, MCQ, and unit-conversion evidence have separate stores in the mastery subsystem. No production consumer was found that reconciles structured-attempt records into the mastery aggregates. This is an explicit evidence-domain boundary; whether and how structured attempts should contribute to longitudinal learner modeling remains an open product/evidence decision, not an assumption to resolve by merging stores.

`app.ts` also imports `generateProblem(...)` directly for the ordinary Study problem path, while generated assessment modes enter through `assessment_sessions` → `assessment_runtime` → `generateSelectedProblem`. The single-topic path converges on the same lower-level problem generator, but the orchestration and response/evidence adapters differ. This is a real integration seam that should be preserved or deliberately unified based on distinct measurement semantics, not removed by superficial module consolidation.

### 2c. Legacy topic modules are active production inputs

The legacy JavaScript topic files are not all dead migration residue. `app.ts` imports `TOPIC_MANIFEST` and `loadTopics(...)` from the generated `src/topics/index.js`; `getSelectedTopics()` loads the selected topic implementations through that registry. Its generated `LOADERS` table dynamically imports topic `index.js` modules, and `loadTopic(...)` applies dimensional solver admission, validates equation derivations, and projects solver relations before returning the topic.

A representative Machine Design bundle, `bushed_pin_coupling`, has an `index.js` that composes `schema.js`, `relations.js`, and `system.js`. Its schema imports shared TypeScript dimensions, its relation module imports the TypeScript `defineRelation`/`compileRelations` implementation, and its system module supplies a separate SI/US numerical state. A representative ideal Brayton bundle also imports a separate `spatial_composition.js`. These are mixed-language domain plug-ins with live consumers, not interchangeable UI scripts. The migration target should be a typed topic-bundle contract that preserves authored assumptions, unit metadata, independent numerical behavior, and spatial semantics.

**Limit:** this establishes a concrete production path and representative bundle contract; it does not yet classify every one of the 156 unpaired topic files, prove every leaf is reachable from the active registry, or distinguish all shared helpers from topic-owned logic. Those remain file-level inventory work before a migration batch can be authorized.

### 3. Physical quantities, units, and validation

`src/core/physical-domain.ts` provides a canonical physical-domain evaluator. `src/core/physical_constraints.ts` imports that evaluator and `src/cas/units/definitions.ts`, performs unit conversion before domain/constraint comparisons, and models variable-domain, linear, and relational constraints. `src/cas/units/definitions.ts` imports the shared dimensional definitions from `src/core/dimensions.ts` and contains semantic unit definitions, prefixes, and aliases.

This is evidence of a deliberate layered design rather than proof of a single fully unified physical-truth path. `src/core/problem_gen.ts` still imports several compatibility surfaces, including `physical_constraints.ts`, equation relations, unit definitions, algebra/AST code, and constants. The problem generator is a large legacy-shaped module with a TypeScript implementation, and its end-to-end admission and oracle path needs a dedicated trace.

**Strength:** dimension and physical-domain validation have explicit typed contracts and unit conversion is not silently mixed into the canonical evaluator. **Unresolved:** a repository-wide audit of quantity-kind compatibility, affine temperatures versus intervals, compound-unit semantics, aliases, conversion boundaries, and independent numerical oracles across all production generators and assessment adapters.

### 4. Curriculum and licensure coverage

`src/curriculum/catalog.json` is a large provenance-bearing catalog with explicit non-claims. `docs/curriculum-coverage.md` records the authoritative PRC MELE Tables of Specifications and CHED CMO No. 97, s. 2017. It distinguishes the three MELE examination subjects from CHED program outcomes and curriculum course groups.

The documented crosswalk contains 65 Annex II source rows covering 67 sample-course IDs and all 12 CHED BSME program outcomes. Course mapping status is deliberately separate from end-to-end coverage status. The catalog preserves source discrepancies, grouped course rows, split components, and the ambiguous Annex II `L` mark rather than silently normalizing them.

The coverage document explicitly states that no overall MELE, MESL, or BSME Integrative coverage percentage is claimed. It defines separate unmapped, candidate, knowledge-backed, assessment-backed, and validated states. This is the correct evidence discipline.

A direct inspection of the current machine-readable catalog sharpens the remaining gap: its three PRC examination groups contain 27 catalog competency entries (Machine Design 6, Power Plant 13, Mathematics 8). These are not yet verified as one-to-one official TOS headings. The human-readable `docs/curriculum-coverage.md` summary organizes the same sections into 4, 6, and 8 broader groupings respectively, so the catalog/source hierarchy must be reconciled before competency coverage is claimed. The official TOS PDF also prints separate cognitive and difficulty totals; in the Power Plant section the footer difficulty distribution is 54/36/10, while the six cognitive totals (13/34/35/14/1/3) imply 47/35/18 under the header grouping. The two printed distributions are preserved separately; this apparent source inconsistency requires authoritative clarification. The Mathematics catalog competency weights (24/8/14/8/10/14/12/10) also differ from the human-readable TOS summary item counts (32/12/15/12/10/9/6/4); Machine Design and Power Plant catalog competencies have no within-group weights. Catalog weights are therefore not a consistent representation of official item allocation. `contentCrosswalk` contains 66 generated-problem topic rows and 67 MCQ-bank rows; 115 of 133 rows link to a broad PRC examination group, while zero rows link to a specific competency. The other 18 rows are explicitly supplemental rather than MELE content (eight supplemental-foundation banks and ten external Civil Service Examination banks). The catalog does not normalize the detailed official TOS subtopic/item rows, six cognitive categories, or per-subtopic difficulty distributions into structured assessment coverage fields. `curriculumToLicensure` has 68 course-to-licensure rows; 42 carry catalog competency IDs, 26 do not, 21 unique IDs are represented, five catalog competency entries have no course mapping, and four rows contain ambiguous group/competency arrays. These IDs are not yet reconciled to official TOS subtopic/item identifiers, and they do not link the 133 contentCrosswalk rows to individual competencies. The 12 CHED program outcomes are each course-mapped, but all 12 remain `coverageStatus: "unmapped"`; Annex II I/E/D progression marks do not establish attainment. The catalog therefore enumerates competency candidates and broad examination-group links; it does not yet establish detailed official TOS topic/competency coverage or learner outcome attainment. A course-mediated candidate join across `curriculumToLicensure` and `contentCrosswalk` identifies 16 competencies with candidate content (137 associations across 115 unique content rows), six course-mapped competencies with no matching content row, and five competencies without course mapping. These remain candidate links only; direct competency links in `contentCrosswalk` remain zero. Nine further course-matched rows cross PRC group boundaries: eight supplemental foundation algebra banks and one Power Plant piping/hydraulics topic linked through a Fluid Mechanics course; the latter requires reconciliation. The catalog has 27 competency entries but only 26 unique IDs because `thermodynamics` is reused in Mathematics and Power Plant; four course mappings are ambiguous. Use `{prcGroupId, competencyId}` as the join key until a controlled schema migration resolves the collision. Five candidate-bearing competencies use ambiguous course mappings, and 22 candidate content rows are shared across two competency entries: 10 stress-analysis rows across Strength of Materials/Stress Analysis and 12 thermodynamics rows across Mathematics/Power Plant. These overlaps are not independent coverage evidence.

**Confirmed gap:** a curriculum crosswalk is not yet a complete competency-to-canonical-knowledge-to-valid-assessment-to-learner-evidence trace. The catalog's 65 course-mapping rows and 12 program outcomes do not establish that every PRC TOS competency is represented, independently assessed, or validated in learner journeys. A full MELE topic-by-topic audit remains required; do not substitute course titles, topic counts, or bank counts for it.

#### 4a. Representative TOS candidate vertical traces

Two representative candidate slices are now documented and regression-tested in draft PR #973:

- **Stress Analysis / Strength of Materials:** ten generated topic IDs resolve through `src/topics/index.js` into active `src/topics/machine_design/stress/**` modules with schema, relation graph, and SI/US system. The existing mechanical regression suite loads all ten and includes textbook-backed independent reference cases (including Beer & Johnston Problem 2.53 and Shigley Example 6-2). The `mechanics-deformable-bodies` course mapping is shared by both group-scoped competencies, so the ten rows remain ambiguous candidates rather than validated coverage.
- **Thermodynamics / Ideal Brayton:** `powerplant_design_brayton_ideal` resolves through the topic registry with typed schema, SI/US relation variants, deterministic system, and a conceptual spatial process composition. The existing test checked physical inequalities and first-law closure; PR #973 adds a separate closed-form ideal-Brayton efficiency/state oracle and SI/US conversion assertions. The topic is course-mediated candidate content for both Mathematics and Power Plant Thermodynamics because the catalog cross-lists `thermodynamics-1/2` across both groups.

These traces establish live runtime and numerical-test paths, not final PRC coverage. Neither yet maps an exact official TOS subtopic/item row through assessment response evaluation into persisted learner evidence. The group-scoped competency identity and shared course/content associations remain explicit review requirements.
## 5. Assessment and learner evidence

The typed assessment contracts support conceptual, scenario, numerical, proportionality, word-problem, and structured/multi-step response forms. Response evaluation is explicit and objective; unsupported symbolic equivalence is not silently accepted. The architecture documents that generated problems and MCQ Review are assessment modes over shared knowledge and generation infrastructure, not independent content engines.

The mastery and adaptive-learning contracts distinguish exposure, attempt, correctness, independent performance, retention, and transfer. The curriculum coverage document also prohibits upgrading coverage status merely because a course map or assessment exists.

**Confirmed product risk:** these distinctions must survive every UI projection. The active learner-journey work (#946/#947) has already exposed places where MCQ presentation counts could be mistaken for mastery percentages, and where early session termination could be described as completion. PR #947 is actively correcting these semantics and the learner-facing Study journey; it is not yet merged at the audited point. This assessment therefore treats those corrections as pending exact-head acceptance, not as shipped main behavior.

### 6. UI and learner journey

The current UI has a Study activity coordinator, separate activity renderers, a topic/mastery tree, a session launcher, and MCQ setup/review surfaces. The UI is not simply one page; it coordinates curriculum scope, question banks, problem-solving, equation identification, unit conversion, session lifecycle, and learner evidence.

The active PR #947 is improving the learner-facing contract: shared activity definitions, descriptions for each activity, explicit Study/Test eligibility and timing, a dynamic scope explanation mapping selected activities to curriculum topics, question banks, or the unit catalog, and reason-specific session-summary next steps. It also corrects the MCQ exposure-only presentation contract. These are coherent improvements because the presentation now explains the domain relationships rather than exposing terse internal activity labels.

**Unresolved:** the complete learner journey still needs a final exact-head audit of curriculum discovery, progressive disclosure, topic/bank scope, all activity modes, loading/error/recovery states, review/summary usefulness, narrow viewport behavior, keyboard/screen-reader interaction, and consistency across navigation. Do not infer overall UX completion from isolated UI Quality or browser journey checks.

### 7. Repository layout and CI/CD

The current repository contains 19 GitHub Actions workflow files and eight registered agent-workspace task profiles. The workflows include core regression, a 16-shard derivation matrix, UI Quality, Browser Performance, Spatial Visual Verification, statement-corpus review, deployment, issue/PR bijection, workspace execution, generated-output synchronization, and agent/branch governance workflows.

`scripts/ci_verification_plan.mjs` is a central changed-path validation planner. It selects targeted tests and derives specialized workflow requirements from changed paths. This is a meaningful foundation for adaptive validation. The specialized checks still provide independent verification and must not be removed merely because an agent can choose what to run.

The agent-workspace issue-body transport is operational on main. The bounded executor checks exact source SHAs, registered task profiles, output/write allowlists, execution budgets, and artifact manifests; it has no repository write token or deployment authority. Successful verification-only and write-bearing runs have demonstrated artifact correlation and independently verified generated patches. The reasoning agent remains the coordinator and patch applier. The separate generated-output sync workflow is also active; its `BSME_AUTOMATION_TOKEN` prerequisite is resolved by #888/#889. The six skipped sync runs in the current sample lacked a valid request marker, rather than failing authentication.

**Unresolved:** the current event sample confirms orchestration fan-out, while the post-CI preflight gates coalesce stale/duplicate completions. It does not yet prove which of the current 19 workflows duplicate expensive work or which wrappers can safely be retired. Refresh queue time, setup time, command duration, duplicate runner-seconds, reruns, and failure-diagnosis cost by workflow and changed-path class. Preserve the derivation matrix and specialized independent oracles unless an equivalent replacement is demonstrated.

The README's latest security inventory reports that `main` is not protected and no repository rulesets were returned; the integration could not read the classic protection detail endpoint (403). Therefore automated required-check enforcement is not established by available evidence. This is distinct from a human-approval gate: a zero-human-review policy can still require deterministic status checks and prohibit force pushes. No repository setting was changed in this assessment.

**Follow-up:** [issue #954](https://github.com/Afthen/bsme-reviewer/issues/954) tracks the deeper file-level, TOS, physical-domain, evidence-lineage, and CI-cost work. This report closes the preliminary assessment deliverable; it does not claim those follow-ups complete.

## Root-cause hypotheses to test next

| Hypothesis | Evidence so far | What remains to prove |
|---|---|---|
| The main source-language problem is transitional dual ownership, not the raw JS percentage. | 157 legacy unpaired JS sources remain; 301 TS runtime implementations are paired. | Trace each unpaired file to active consumers, data ownership, and retirement/migration cost. |
| The typed engineering model is a real emerging source of truth but does not yet own every legacy topic path. | Typed theory, equation, physical-domain, and assessment modules exist alongside many unpaired topic modules. | Trace ingestion and runtime generation across representative topics and subjects. |
| Curriculum source coverage is more complete than assessment/evidence coverage. | CHED/PRC crosswalk is explicit; end-to-end coverage states remain unmapped where evidence is absent. | Complete a TOS competency-by-competency semantic mapping and independent assessment-oracle audit. |
| UI gaps arise partly from domain relationships being hidden at presentation boundaries. | PR #947 adds shared activity descriptions, scope explanations, and reason-specific summary guidance. | Complete end-to-end usability and recovery audit after PR acceptance. |
| CI/CD complexity is partly orchestration duplication, but some workflows are genuinely independent acceptance layers. | 19 workflows, eight workspace profiles, central changed-path planner, and specialized acceptance. | Collect runtime/fan-out evidence before any workflow retirement. |

## Alternatives and trade-offs

1. **Incremental modular-monolith evolution (current leading candidate, not final approval).** Preserve native ES modules and static delivery; migrate active first-party runtime slices to strict TypeScript; establish domain-owned contracts and explicit adapters; keep independent engineering oracles and evidence semantics. This has the lowest migration and deployment risk and can be verified in vertical slices.
2. **Broad rewrite or framework migration.** Could create a cleaner target structure, but would introduce large behavior, persistence, and content migration risk before the current domain boundaries and consumer graph are fully known. No evidence currently justifies it.
3. **Directory-first reorganization.** May make the tree look cleaner while preserving duplicated sources of truth and cross-layer dependencies. Should follow ownership and dependency findings, not precede them.
4. **Agent-only CI with deterministic CI removed.** Rejected as a trust model. The agent can adaptively coordinate and execute bounded work, but it is not an independent oracle. Deterministic type checks, domain tests, artifact integrity, browser journeys, and release gates remain necessary.

## Recommended investigation sequence

1. Finish the current learner-journey increment (#946/#947) and preserve honest exposure/attempt/mastery semantics.
2. Produce a TOS topic-level matrix linking each PRC competency to canonical knowledge, valid assessment/oracle, and learner-evidence state; expose gaps without fabricating content.
3. Classify all 157 legacy unpaired JavaScript sources by active call path, ownership, duplication, generated/data status, and migration/retirement option.
4. Trace representative engineering domains end to end: source topic → canonical quantities/relations → equation admission → generated problem/question → independent oracle → response evaluation → evidence persistence → UI.
5. Audit physical quantity and unit semantics across boundary cases, including quantity-kind compatibility and temperature point/interval behavior.
6. Refresh the historical CI measurements in `docs/development-throughput.md` against current main, then consolidate only proven duplicate orchestration while preserving specialized acceptance.
7. Revisit directory/module layout only after the ownership and dependency graph is evidenced.

## Open questions

- Which of the 157 unpaired JavaScript files are still production-authoritative, and which are safe to retire?
- Does every active topic enter the typed engineering-theory model, or do parallel topic-specific generation paths remain?
- Are independent numerical oracles complete across all problem/assessment types, or concentrated in selected domains?
- Which PRC TOS competencies lack canonical knowledge, valid assessment, or learner evidence?
- Are the CHED program-outcome mappings traceable to course learning outcomes and assessment evidence beyond the currently documented Statics slice?
- Which UI states remain confusing after the current learner-journey PR is accepted?
- Which CI workflows duplicate commands, and what is the measured cost of that duplication?

## Completion boundary

This report is intentionally preliminary. It does not satisfy the issue's exit criteria and must not be presented as a completed repository audit. Continue the investigation, add file-level evidence and representative call-graph traces, validate each material finding, and revise recommendations when new evidence contradicts the hypotheses above. Do not start a broad rewrite, framework migration, or directory move based on this draft.

## Current governance and release boundary (2026-12-28)

- Current main is `25c27d6ba8d80f0db45cf3a877cb286dbc77ee52`. The branch object reports `protected: false`, and the repository rulesets endpoint returned an empty list. The classic branch-protection endpoint is not accessible to the connected integration; no required-check or force-push protection is demonstrated.
- The README operational checkpoint is now updated on main through the trusted controller at `9f6c9ed`; the candidate validation and fast-forward succeeded. The latest post-write verification failed at UI Quality because the clean-checkout Chromium test could not load KaTeX from jsDelivr. PR #976 replaces that runtime CDN dependency with same-origin pinned assets and updates Pages assembly. This PR keeps `README.md` identical to main; rerun the controller after the local-asset fix merges.
- PR #958 / issue #957 merged the explicit Pages release gate at main SHA `25c27d6`. Successful `workflow_run` completions now perform exact-head validation only; the build and deploy jobs require an owner-triggered `workflow_dispatch`, exact current-main SHA, and `AUTHORIZE-PAGES-RELEASE`. Post-merge run [#52194189456](https://github.com/Afthen/bsme-reviewer/actions/runs/52194189456) passed validation and skipped both build and deploy.
- The previously verified Pages source remains `59f0acd9c2e839877b9b0cf153e73a5a19893614`; no new production release was authorized or performed by the PR #958 merge.
- **Historical authorization gap:** the earlier automatic deployment of `ff32a2f` was triggered after merge without a direct owner approval recorded. Its release identity is verified, but authorization-policy compliance was not.
- The connected GitHub integration has no repository-settings write operation. Branch protection, required-check rules, force-push restrictions, and environment reviewer configuration remain administrative work; do not claim they are configured or bypass them through a workflow.

These remain governance and release-evidence gaps, not reasons to weaken exact-SHA validation or introduce human-review requirements silently. The bounded main-checkpoint controller is implemented and has passed candidate validation and serialized fast-forward; its latest post-write verification failed on the external KaTeX dependency. After PR #973 removes that dependency, rerun the controller and verify exact-main checks. Separately establish whether required-check/force-push protection can be inspected or changed through an owner-authorized route.
