# Strict TypeScript migration

## Current source inventory — 2026-12-28

**Main source-tree audit:** `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`. The three commits from the previous source audit `59f0acd9c2e839877b9b0cf153e73a5a19893614` to this main head changed README, documentation, Pages assets, and verification files; they did not change `src/` or the TypeScript source inventory. The application-source counts therefore remain stable, while the repository-wide inventory includes tooling and test support.

| Inventory area | JavaScript-like | TypeScript |
|---|---:|---:|
| `src/` application tree | 511 | 365 files (302 runtime implementations, 63 declarations) |
| `scripts/` | 90 | 0 |
| `.github/scripts/` | 2 | 0 |
| `test/` | 165 | 3 |
| `tests/` | 4 | 52 |
| Root application entrypoint | 1 (`app.js`) | 1 (`app.ts`) |
| Whole repository | 773 | 424 |

The `src/` JavaScript count includes 302 compiler-generated siblings, 157 unpaired first-party application sources, 50 vendored files, and two generated registry outputs. Across the repository, 721 JavaScript-like sources are first-party and 418 first-party JavaScript sources remain unpaired. The 90 JavaScript files under `scripts/`, two under `.github/scripts/`, and the predominantly JavaScript test support are part of the migration problem—not invisible infrastructure.

These are source-inventory counts, **not a JavaScript-versus-TypeScript percentage**. Raw repository language percentages conflate authored source, generated output, declarations, vendored code, tests, and tooling. The TypeScript-native target is not yet achieved: 157 unpaired first-party runtime sources remain under `src/`, and repository tooling/test support remains predominantly JavaScript.

The 157 unpaired application paths are classified in [the repository source inventory](repository-source-inventory.md), but classification is not call-graph evidence. Direct/transitive imports, production runtime reachability, domain ownership, independent-oracle status, and safe migration/deletion boundaries remain open under [issue #954](https://github.com/Afthen/bsme-reviewer/issues/954). Migrate cohesive domain slices only after those paths and contracts are traced; do not mass-convert by extension or filename.

The detailed staged-migration notes below preserve historical implementation constraints and acceptance records. Their old exact-head and "latest staging" statements are historical evidence, not the current repository checkpoint. Current source ownership and architecture follow-through are tracked in #954/#973.

## Current composition-root audit — 2026-12-28

At main `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`, root `app.ts` is **1,320 lines**. Its current responsibilities remain broader than a thin composition root:

- Lines 112–275: runtime value validation/normalization, domain adapters, mastery projection, and equation-manifest loading.
- Lines 276–503: activity/curriculum selection, topic materialization, MCQ bank selection, and curriculum-explorer launch.
- Lines 504–737: study settings, session state persistence/checkpointing, presentation tracking, timers, restore, start/skip/complete/end transitions, and summary rendering.
- Lines 738–918: current activity dispatch and rendering, including problem, equation, and MCQ paths.
- Lines 919–1,164: MCQ set loading/selection, launcher wiring, mastery projection, and application mode switching.
- Lines 1,165–1,320: curriculum selection change, header actions, problem restoration, and problem generation.

The existing typed owners—`study_session_launcher.ts`, `study_session_completion.ts`, `study_activity_coordinator.ts`, `study_problem_activity.ts`, `curriculum_explorer_controller.ts`, and the MCQ view modules—are the starting points for further decomposition. The source-import graph is literal import evidence, not a function call graph or proof of runtime ownership. The remaining work is to move orchestration/state ownership into explicit modular domains and leave `app.ts` responsible for composition and startup.

The target is not "TypeScript everywhere" at any cost. Preserve the agreed direction: modular domain boundaries, explicitly owned shared contracts, quantity-centric physical-unit typing, and native browser UI architecture. Tooling and test support also need typed contracts, but migration must be sequenced by behavior and ownership rather than raw file count.

## Goal

Move application runtime, test support, and repository tooling to strict TypeScript while preserving the existing native-browser ES-module architecture, static GitHub Pages delivery, engineering semantics, and learner-facing behavior.

This is an incremental runtime migration, not a TypeScript configuration exercise. A module counts as migrated only when its actual production call path uses the TypeScript-authored implementation and its generated JavaScript is verified against the source.

## Compiler baseline

TypeScript 5.9.3 is pinned in `package.json` and `package-lock.json`.

The root `tsconfig.json` enforces:

- `strict`
- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`
- `noImplicitOverride`
- `noFallthroughCasesInSwitch`
- consistent file-name casing
- no JavaScript inclusion as a substitute for type coverage
- no output from the root typecheck

Run:

```sh
npm ci
npm run verify:types
```

The TypeScript CI job runs the same verification on the exact triggering commit. Do not treat a green check from an earlier head as evidence for a later commit.

## Runtime migration pattern

For each cohesive runtime responsibility:

1. Inspect the existing JavaScript call path, domain documentation, and focused regression tests.
2. Define explicit input/output contracts and runtime validation boundaries. Types do not validate browser input, persisted state, imported content, or other untrusted data.
3. Move the implementation into a strict `.ts` source module.
4. Compile the TypeScript source to the existing browser-imported `.js` path using a focused `tsconfig.*.json` build configuration.
5. Keep the generated JavaScript committed and compiler-produced. Never hand-edit it.
6. Verify generated output byte-for-byte against the TypeScript source.
7. Test both the typed module's semantics and the existing application adapter/call path.
8. Run relevant browser journeys, then the full exact-head regression and deployment checks.

Preserve the existing native ES-module format and runtime paths. Do not introduce a bundler, framework, or runtime dependency merely to accommodate TypeScript.

## Strictness rules

- Keep compile-time contract fixtures under `tests/types/` in the root `tsconfig.json` (`noEmit: true`). Never include them in an emitting application project: doing so creates untracked JavaScript beside the fixtures, pollutes the whole-repository migration inventory, and causes the read-only audit to fail after `build:types`.

- No `allowJs` as a migration shortcut.
- No blanket `any`, `@ts-ignore`, broad suppression, or unchecked casts.
- Prefer `unknown` at untrusted boundaries, followed by explicit validation.
- Keep domain contracts narrow and semantically meaningful: dimensions, quantity kinds, units, physical domains, equation identity, solver admission, and derivation metadata must not collapse into generic dictionaries.
- Keep independent numerical ground truth and domain-law test oracles independent from the implementation under test.
- Do not weaken an existing invariant or regression to make a migration compile.

## Current foundation

The first strict runtime slice is `src/core/physical-domain.ts`. It owns the canonical physical-domain evaluator; the existing `src/core/physical_constraints.js` adapter delegates canonical-bound checks to the generated `src/core/physical-domain.js` module after unit normalization.

The initial typed contracts are in `types/engineering.ts`. Compile-time fixtures are in `tests/types/engineering.contract.ts`; compiler, generated-output parity, and focused runtime semantics are checked by `tests/typescript.test.js`.

## Migration inventory

Baseline on `main` before the first runtime slice (commit `be2fab1be1a52ffacb41dc67ecefdbfd5dcbbc2d`):

| Area | JavaScript files | Runtime TypeScript files | Declaration files |
|---|---:|---:|---:|
| `src/` | 439 | 0 | 50 |
| `scripts/` | 51 | 0 | 0 |
| `test/` | 93 | 0 | 0 |

PR #973 exact-head inventory at `28d74bc875a4232d269f1dbdfb55210b45ed7b8c` (2026-12-28), including the topic-bundle inventory, knowledge-semantics, PRC/CHED evidence-matrix, independent US pressure-vessel oracles, and the registered learner-evidence integrity warning TypeScript module, recorded by `scripts/typescript-migration-baseline.json`:

| Area | JavaScript-like files | TypeScript-like files | Unpaired JavaScript-like sources |
|---|---:|---:|---:|
| `src/` | 511 | 365 | 157 |
| Repository root | 1 | 1 | 0 |
| `.github/scripts/` | 2 | 0 | 2 |
| `scripts/` | 92 | 0 | 92 |
| `test/` | 171 | 3 | 171 |
| `tests/` | 4 | 54 | 4 |
| `types/` | 0 | 2 | 0 |
| `bombadil/` | 0 | 1 | 0 |
| **Total** | **781** | **426** | **426** |

JavaScript-like counts include `.js`, `.cjs`, and `.mjs`; TypeScript-like counts include `.ts`, `.cts`, and `.mts`. The 57 TypeScript files under `test/` and `tests/` are test/type-support sources, not runtime application implementations. The two files under `types/` are shared type support, and root `app.ts` is the strict TypeScript source for the public `app.js` browser entrypoint. The manifest records exact unpaired source paths outside `src/` as well as the remaining `src/` remainder. Across the 781 JavaScript-like files, 744 are `.js`, 29 are `.cjs`, and 8 are `.mjs`. The 92 JavaScript-like files under `scripts/` comprise 57 `.js`, 29 `.cjs`, and 6 `.mjs`; `.github/scripts/` adds 2 `.mjs` files. The existing Bombadil loopback and Lean/TypeScript conformance runners remain repository tooling; the new `scripts/source_import_graph.mjs` and `scripts/topic_bundle_inventory.mjs` are explicitly counted as unpaired JavaScript audit tooling, not migrated application TypeScript. `test/topic_bundle_inventory_test.js` is included in the JavaScript test-support count. The Bombadil specification and `tests/types/topic-bundle.contract.ts` remain test-support TypeScript; the latter is a compile-time assertion over all 29 typed topic entrypoints. The preserved PR #759 Algebra corpus is a test-only migration fixture, not a learner-facing runtime bank; 21 independent answer oracles protect its source integrity while the remaining questions are re-authored into the unified knowledge and assessment model.

Declaration-only `.d.ts` files do not count as migrated runtime code. Track the inventory as slices land; the JavaScript remainder must shrink rather than grow without an explicit migration reason.

## Engineering and product invariants

A migration must preserve the product contracts documented in [Architecture](architecture.md), [Units and Formulas](units-and-formulas.md), [Derivations and Display](derivations-and-display.md), [Learning Design](learning-design.md), and the relevant subsystem guides.

In particular:

- Generated-problem ground truth remains independently calculated; the solver is not its own oracle.
- Dimensional analysis, unit conversion, quantity-kind semantics, physical domains, and equation admission remain fail-closed.
- Generated-problem and MCQ mastery/persistence remain separate.
- Learner data remains local; use synthetic fixtures only.
- Native ES modules and the current GitHub Pages application remain the delivery architecture.

## Baseline verification evidence

The first migration PR's exact head passed strict typecheck, TypeScript build, generated-output parity, focused TypeScript tests, the full Node regression matrix, browser E2E, and the browser-performance workflow.

Under the same 4× CPU-throttled GitHub Actions Chromium profile, the initial baseline was:

- App-ready median: 1,130 ms desktop and 1,199 ms mobile.
- Study problem activity start median: 742 ms desktop and 688 ms mobile.
- Study skip transition median: 86 ms desktop and 78 ms mobile.
- Startup JavaScript heap median: 11.41 MB desktop and 11.29 MB mobile.

These are repeatable lab baselines, not physical-device guarantees. Use the same benchmark workflow and profile for comparisons.


## Historical migration checkpoint (PR #931 workstream)

At PR #931 exact code head `8016942e644946b0511a5a6ade3bf4040b8fd7ec` (historical snapshot), `src/` contained 364 TypeScript files: 301 runtime implementations and 63 declaration files. Its 510 JavaScript files comprised 301 paired compiler outputs, 157 unpaired first-party application sources, 50 vendored files, and 2 generated registry manifests. The new reusable `src/core/vector3.ts` module supplies finite-number-safe 3D dot/cross primitives; its `src/core/vector3.js` sibling is compiler-generated through the trusted output-sync workflow. The new Statics dot-product and cross-product knowledge models in `src/curriculum/mesl/courses/statics.ts` use dimensionally coherent force·displacement and position×force examples. The existing `src/ui/mcq_safe_content.ts` renderer remains part of this strict runtime inventory and its JavaScript sibling is compiler-generated. Outside `src/`, the repository contains 258 JavaScript-like sources: the public root `app.js` entrypoint has its paired `app.ts` source, plus 2 `.github/scripts/` files, 87 `scripts/` files, 164 `test/` files, and 4 `tests/` files. The repository-wide inventory at that historical PR #931 checkpoint contained 768 JavaScript-like and 422 TypeScript-like files, with 414 unpaired first-party JavaScript sources in total. The 55 test-support TypeScript files, 2 shared type files, and root `app.ts` are tracked separately from `src/` runtime implementations. Numerical quadrature, theme contrast, mastery events, math typesetting, the mastery palette, the curriculum explorer, unified assessment modules, study-session elapsed-time formatting, validated learner-selection storage, study problem-session storage-key lifecycle, migrated MESL topic knowledge including Engineering Economics, the root application, the problem presenter, the safe MCQ content renderer, and the new Vector3 primitive are authored in strict TypeScript with deterministic generated siblings. First-party scripts and substantial test support remain outside the strict TypeScript graph. Across the 768 JavaScript-like files at that historical checkpoint, 736 were `.js`, 28 were `.cjs`, and 4 were `.mjs`; the 87 files under `scripts/` comprised 57 `.js`, 28 `.cjs`, and 2 `.mjs`. Update this paragraph and the inventory manifest together whenever a migration batch changes the counts.

The quadrature module's type contract now constrains the supported method set, rule descriptors, coefficient output, and integration/formula APIs. Its existing exactness and admissibility tests remain the behavioral oracle. The TypeScript build emits to the existing native ES-module path; no browser runtime compiler is introduced.

## Historical root application composition and problem presenter migration (PR #879 workstream)

The root `app.ts` and `src/ui/problem_view.ts` sources, strict project membership, migration inventory, and compiler-generated JavaScript siblings are staged on `migration/875-root-app-typescript`. The generated `app.js` and `src/ui/problem_view.js` outputs were promoted with the pinned compiler in commit `e55568995e030e55ddf0aba9ef0017679484e157`. Exact-head runs `51906666473` (source `30002fce`) and `51909129081` (source `e0580858`) both passed `build:types`, registry generation, and strict TypeScript verification; both reported an empty generated-output patch. Their full audits stopped on task-registry contract regressions, not application-source diagnostics, so neither run reached browser E2E or the app benchmark. Run `51910173726` exercised the new repository-wide output freshness gate and found one stale compiler output, `src/ui/study_problem_activity.js`; the strict-type command failed before the full audit. A bounded one-file promotion in commit `338b0f8c6c05d0a8af44796fae28d28dcafa265e` now matches the generated JavaScript to `study_problem_activity.ts`. Full verification then passed on `7d32b825` (1,965 tests, browser E2E, app benchmark) and again on exact latest code commit `426a08c7` (1,966 tests, browser E2E, app benchmark); the latter run checked out the exact requested SHA and returned no generated-output patch drift.

### Historical composition-root decomposition note

At the historical PR #879 checkpoint, `app.ts` was recorded at 1,293 lines and still owned curriculum selection, study-session orchestration, MCQ loading/selection, problem restoration/generation, and application event wiring. PR #879 subsequently merged; its exact-head acceptance records below are historical and do not establish the current composition-root state.

The current main audit is recorded above: `app.ts` is now 1,320 lines and still owns those cross-domain responsibilities. Continue from the existing typed owners rather than duplicating them. The remaining decomposition is tracked under #954/#973; do not treat the merged PR #879 as an open implementation or claim that the composition-root problem is solved.

At the historical PR #879 checkpoint, the migration inventory recorded 157 unpaired first-party JavaScript sources under `src/` (300 paired compiler outputs against 509 application JavaScript files). The current main inventory remains 157 unpaired sources, with 302 paired outputs against 511 application JavaScript files. This is not a completed repository-wide strict-TypeScript migration.

### Stable runtime contract

- Preserve the public browser entrypoint `/app.js`; do not move it under `src/` or introduce a bundler.
- Preserve the named export `dispatchStudyCommand(command, payload)`. Browser learner journeys and Node integration checks use this stable entrypoint and export.
- Keep generated browser JavaScript compiler-produced and committed. Root `app.ts` is the one explicit root-source exception and emits only `app.js`.

### Source dependency boundary

- Root `app.ts` is now the source for the public `app.js` entrypoint. Its 41 runtime imports retain the existing dependency graph; 38 local imports resolve to strict TypeScript siblings, while the two generated topic/MCQ manifests already have declaration files.
- `src/ui/problem_view.ts` now supplies the strict presenter implementation. All 17 local modules imported by the presenter already have TypeScript siblings; the former unpaired JavaScript dependency is now covered by the emitting project.
- The emitting `tsconfig.study.json` and strict `tsconfig.json` now explicitly include `app.ts` and `src/ui/problem_view.ts`. Their generated outputs are allowlisted as `app.js` and `src/ui/problem_view.js`. No other root TypeScript implementation is permitted.

### Existing behavior and consumers to preserve

The presenter exports `renderProblemView`, `isAnswerCorrect`, `classifyAnswer`, `classifyVariableAnswer`, `closeAutomaticSolutionSteps`, and the `parseAnswerInput` re-export. Preserve these names and semantics.

Direct regression consumers include:

- `test/problem_session_test.js` — persisted problem-session and automatic-step behavior.
- `test/unit_catalog_test.js` — answer parsing/classification and registered-unit semantics.
- `test/strict_answer_frame_test.js` — exact answer-frame grading.
- `test/run_test.js` — presenter integration/export contract.
- `scripts/verify_learner_journeys_browser.js` — live browser learner journey.

The root entrypoint also composes topic/MCQ registries, problem generation, assessment sessions, study command dispatch, local persistence, browser UI controllers, and recovery. Reuse existing typed contracts from `src/core/study_commands.ts`, `src/core/problem_session.ts`, `src/core/problem_gen.ts`, the study/session modules, and `types/engineering.ts`. Define narrow presenter/application interfaces for active problems, solution steps, relations, topic references, and command payloads. Keep DOM and persisted-data boundaries validated; do not introduce blanket `any`, unchecked casts, or a parallel generic application model.

### Required one-batch write set

The complete batch includes both TypeScript sources, both compiler-generated JavaScript outputs, strict and emitting project membership, the migration inventory/baseline, generated-output and output-coverage allowlists, change-aware test routing, presenter and application regression tests, browser journey coverage, and this migration documentation. The source files, generated siblings, strict project membership, inventory, and output allowlists are staged. `verify:types` now invokes `verify:generated`, which checks root `app.js` and every tracked `src/**/*.js` output against `HEAD`; its regression test covers root and nested output drift while ignoring TypeScript-only edits. The hosted exact-head freshness gate passed on `426a08c7`; the build returned no generated-output patch drift. Generate outputs using the pinned repository TypeScript compiler; never hand-edit them.

The `typescript-focused` task profile now explicitly permits this bounded write set and the two output paths. The generated-output request validator permits only root `app.ts` as an exception to the `src/**/*.ts` rule. The full-verification profile carries the same output allowlist. The change-aware selector routes `app.ts` like `app.js` and includes strict answer-frame tests for the presenter.

### Acceptance for this slice

1. **Passed** Strict `tsconfig.json` and emitting `tsconfig.study.json` compile both sources without diagnostics.
2. **Passed on exact code head `426a08c7`** Root `app.js`, `src/ui/problem_view.js`, and `src/ui/study_problem_activity.js` are committed from the pinned compiler. Repository-wide `verify:generated` passed with no changed output paths.
3. **Passed** The TypeScript inventory records the two additional runtime implementations and two fewer unpaired JavaScript sources; declarations and generated manifests remain excluded from runtime counts.
4. **Passed on exact code head `426a08c7`** The full regression audit passed (1,966/1,966 across 144 files), and browser E2E passed across learner journeys, equation selection, persistence, pressure conversion, GitHub Primer, Curriculum Explorer, Principle/Application/Instance, and desktop/mobile performance checks.
5. **Core exact-head verification passed on `426a08c7`; latest staging head still pending** A fresh run is required after the subsequent parser-based workflow-test and documentation commits. Remaining release gates are the dedicated 16-shard matrix/REST/aggregate workflow, UI/accessibility, spatial visual verification, statement-corpus review, and merged-main Pages artifact verification. The root composition-root decomposition above is also still required.

Do not start a source-only half migration. Keep the existing `app.js` URL and `dispatchStudyCommand` export until the complete batch is ready.



### Learner-evidence integrity warning TypeScript increment — PR #973

The learner-evidence integrity warning is owned by the existing `src/ui/mastery_transfer_view.ts` module, which already belongs to the trusted Study TypeScript build profile; its browser JavaScript is compiler output. The accompanying `test/learner_evidence_integrity_warning_test.js` is JavaScript test support and is explicitly included in the unpaired outside-`src/` inventory. This adds one JavaScript test-support file without increasing the application runtime TypeScript inventory: `src/` remains 511 JavaScript files / 365 TypeScript files (302 runtime implementations, 63 declarations), with 302 paired compiler outputs and 157 unpaired first-party application sources; repository totals are 781 JavaScript-like / 425 TypeScript-like files.
