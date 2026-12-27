# First-party unpaired JavaScript path inventory

**Audit main SHA:** `ff32a2fe9d0480da3f5e9d604d44b561fbe8aaa1`  
**Baseline source:** `scripts/typescript-migration-baseline.json` (baseline commit `8016942e644946b0511a5a6ade3bf4040b8fd7ec`)  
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
- The generated topic registry provides a concrete set of direct dynamic-import entrypoints.
- Topic bundle membership is inferred only where a sibling `index.js` exists in the same directory.
- The JSON records each path, current-tree presence, bounded role classification, inferred bundle, and direct registry-entrypoint status. The demand-hierarchy model and wind-power curriculum reference were inspected by source body because their roles are not captured by conventional filenames.

## What this does not establish

This is a **path inventory**, not the completed source-ownership audit required by #954. It does not yet establish direct/transitive import edges, whether each module is actually loaded in production, the full domain owner for every module, whether numerical systems are independent oracles, or whether any file is safe to delete or migrate. The `importGraphStatus` field deliberately remains `not-traced-in-this-inventory`; do not treat an unclassified call path as unreachable.

The next evidence increment must inspect source bodies and trace every registry entrypoint through its local imports and active consumers. Only then can the repository define and test a typed topic-bundle contract without risking formula, unit, spatial, or assessment behavior.
