# First-party unpaired JavaScript path inventory

**Audit main SHA:** `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`  
**Path inventory source:** `docs/repository-source-inventory.json` (baseline commit `8016942e644946b0511a5a6ade3bf4040b8fd7ec`). The whole-repository language inventory is tracked separately in `scripts/typescript-migration-baseline.json`.  
**Purpose:** Establish a current-tree path inventory for issue [#954](https://github.com/Afthen/bsme-reviewer/issues/954).

## Counts

- **157** first-party unpaired JavaScript paths are listed by the committed migration baseline.
- **0** are absent from the audited recursive Git tree.
- **37** are direct generated-registry topic entrypoints among **66** registered loaders.
- **154** paths are grouped under a directory with a registered topic `index.js`.
- All **157** paths now have a bounded role classification; the two atypical `model.js` and `curriculum.js` modules were inspected to classify their actual contents.

| Domain | Files |
|---|---:|
| `machine_design` | 92 |
| `powerplant_design` | 64 |
| `ui` | 1 |

| Path role | Files |
|---|---:|
| `shared-domain-support` | 1 |
| `topic-entrypoint` | 37 |
| `topic-relations` | 36 |
| `topic-system-implementation` | 38 |
| `topic-schema` | 34 |
| `spatial-composition` | 8 |
| `demand-hierarchy-model` | 1 |
| `curriculum-source-reference` | 1 |
| `spatial-verification-ui` | 1 |

## What this establishes

- The listed legacy paths are checked against the exact current main tree, not assumed to still exist from the older baseline.
- The generated topic registry provides a concrete set of direct dynamic-import entrypoints. At the PR #973 checkpoint, all 29 TypeScript entrypoints have explicit descriptor-level contracts; the 37 unpaired JavaScript topic entrypoints remain a separate strict-migration backlog.
- Topic bundle membership is inferred only where a sibling `index.js` exists in the same directory.
- The JSON records each path, current-tree presence, bounded role classification, inferred bundle, and direct registry-entrypoint status. The demand-hierarchy model and wind-power curriculum reference were inspected by source body because their roles are not captured by conventional filenames.

## What this does not establish

This is the **unpaired-JavaScript path inventory**, not the complete topic-bundle inventory. The separate [`topic-bundle-inventory.json`](topic-bundle-inventory.json) enumerates all 66 registry-backed bundles, their paired TS/JS modules, direct-file shapes, and nine non-entrypoint support directories. The separate AST graph below now establishes literal static imports, re-exports, literal dynamic imports, and app-root reachability for the recorded source set. It still does not establish function-level call sites, complete runtime behavior, the full domain owner for every module, whether numerical systems are independent oracles, or whether any file is safe to delete or migrate. The `importGraphStatus` field deliberately remains `not-traced-in-this-inventory` because graph output is not embedded in this path-inventory JSON; do not treat an unclassified call path as unreachable.

The full bundle inventory distinguishes five direct-file shapes across the 66 registered topics: 52 standard index/relations/schema/system bundles; nine with spatial composition; three with diagrams; one with assumptions; and one with curriculum plus spatial composition. It also records nine non-entrypoint support directories. This is a structural inventory, not a call graph. The next evidence increment must trace function-level calls and active consumers for each of the five shapes before consolidating overlapping topic descriptor, semantic-ingestion, and cross-subject consumer contracts.

Regenerate or verify the committed bundle inventory with `node scripts/topic_bundle_inventory.mjs` or `node scripts/topic_bundle_inventory.mjs --check`. The generator parses the generated registry with the TypeScript AST; `test/topic_bundle_inventory_test.js` checks the artifact against the current registry and directory contents.


## Reproducible AST import graph

The path inventory is now complemented by `scripts/source_import_graph.mjs`, which emits a machine-readable JSON graph:

```sh
node scripts/source_import_graph.mjs > tmp/repository-source-graph.json
```

The graph parses `app.ts`, all first-party `src/**/*.ts` implementation sources, the two shared `types/**/*.ts` sources, all 157 unpaired first-party JavaScript sources, and the generated topic/MCQ registries. It uses the TypeScript AST and the repository's `tsconfig.json` resolver; explicit browser `.js` imports resolve to paired `.ts` sources where present or to the actual JavaScript runtime file otherwise. Type-only imports are distinguished from runtime edges. Declaration-only targets are recorded as declaration edges, not runtime modules.

**Historical exact graph run (superseded):** PR #973 head `e5e293a3c50d0a336b4c7ca73c18583f8da2e898`, with `main` base `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`. Subsequent PR source changes mean these graph counts are not current acceptance evidence; rerun the AST graph at the candidate head before using reachability to justify migration or deletion. The targeted BSME tests and strict TypeScript job passed in [run #52227201650](https://github.com/Afthen/bsme-reviewer/actions/runs/52227201650).

| Graph measure | Result |
|---|---:|
| Nodes | 464 |
| TypeScript implementation sources | 302 |
| Shared type sources | 2 |
| Unpaired JavaScript sources | 157 |
| Generated registries | 2 |
| Import/re-export edges | 1,445 |
| Static imports | 1,323 |
| Re-exports | 18 |
| Literal dynamic imports | 100 |
| Type queries | 4 |
| Unresolved relative/alias imports | 0 |
| Parse errors | 0 |
| Runtime-reachable nodes from `app.ts` | 456 |
| Runtime-reachable unpaired JavaScript sources | 156 |
| Unpaired JavaScript not reachable from the app root | 1 |

The single unpaired JavaScript path not reachable from the `app.ts` literal-import graph is `src/ui/spatial_svg_atlas.js`. It is used by `test/spatial_svg_atlas_test.js` and `test/spatial_renderer_visual.html`; its role is spatial visual-verification support, not an application module to delete. The 156 reachable legacy JavaScript sources are active production dependencies through the application and generated topic registry, so they are not dead-code candidates.

This is a **literal import graph**, not a proof of all runtime behavior. It does not infer computed dynamic imports, reflection, external URL loading, browser host injection, or safe deletion. Unreachable-by-literal-graph is not synonymous with dead code. The graph excludes declaration files as nodes, while recording resolved declaration-only targets separately. The report is reproducible against any checkout; the counts above are tied to the exact PR source SHA stated here, not to a claim that the full architecture audit is complete.

## Representative import traces (sampled, not exhaustive)

The generated `src/topics/index.js` contains 66 dynamic topic-loader imports. Comparing those paths with the 157 unpaired-source inventory finds 37 loader entrypoints that are themselves unpaired JavaScript; the remaining 29 loader entrypoints are not in the unpaired list because they have paired TypeScript source. This confirms registry linkage for those 37 entrypoints, but not full runtime reachability for every imported dependency.

Two sampled topic-bundle traces were followed through their direct local imports:

| Bundle | Direct import trace | What it establishes |
|---|---|---|
| `machine_design/couplings/flexible/bushed_pin_coupling` | `index.js` → `schema.js`, `relations.js`, `system.js`; `relations.js` → `core/relation_builder.js`, shared coupling `relations.js`; `system.js` → `schema.js`, shared coupling `system_base.js`; shared `system_base.js` → shared `schema.js`, `cas/units/index.js`. | A conventional four-part bundle with shared domain support and core unit/relation dependencies. The source comment explicitly labels the SI/US operating cases synthetic and the service factor illustrative; it is not a sourced design recommendation. |
| `machine_design/couplings/flexible/kinematic_joints/single_cardan_joint` | `index.js` → `schema.js`, `relations.js`, `system.js`; `schema.js` → `core/dimensions.js`, shared coupling `schema.js`; `relations.js` → `core/relation_builder.js`, shared coupling `relations.js`; `system.js` → `schema.js`, shared coupling `system_base.js`, `cas/units/index.js`. Shared coupling relations then reuse `core/relation_builder.js` and shaft-base relations. | A bundle that composes a topic-specific schema/relation/system with common coupling and shaft contracts. Its system source explicitly rejects the 90° singular configuration. |
| `machine_design/pressure_vessels/thick_walled_cylinders` | `spatial_composition.js` → `cas/units/index.js`, `core/dimensions.js`, `core/spatial_composition.js`, `core/spatial_layout.js`. | A spatial-composition sidecar depends on shared geometry/layout and unit conversion; the topic's canonical system remains the stated value source. |

These traces are source-level samples only. They do not yet enumerate every direct/transitive edge, verify all dynamic runtime consumers, prove independent oracle status, or establish safe migration/deletion for the 157 paths. The remaining #954 acceptance still requires a generated or reproducible graph across all bundle shapes and a typed topic-bundle contract.
