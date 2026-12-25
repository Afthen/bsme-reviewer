# Strict TypeScript migration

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

Current whole-repository inventory at the PR #879 checkpoint:

| Area | JavaScript-like files | TypeScript-like files | Unpaired JavaScript-like sources |
|---|---:|---:|---:|
| `src/` | 507 | 360 | 158 |
| Repository root | 1 | 0 | 1 |
| `.github/scripts/` | 2 | 0 | 2 |
| `scripts/` | 83 | 0 | 83 |
| `test/` | 161 | 3 | 161 |
| `tests/` | 4 | 52 | 4 |
| `types/` | 0 | 2 | 0 |
| **Total** | **758** | **417** | **409** |

JavaScript-like counts include `.js`, `.cjs`, and `.mjs`; TypeScript-like counts include `.ts`, `.cts`, and `.mts`. The 55 TypeScript files under `test/` and `tests/` are test/type-support sources, not runtime application implementations. The two files under `types/` are shared type support. The manifest records exact unpaired source paths outside `src/` as well as the existing `src/` remainder. Across the 758 JavaScript-like files, 729 are `.js`, 25 are `.cjs`, and 4 are `.mjs`. The 25 CommonJS and 4 ESM files are Node tooling; `app.js` is the browser entrypoint, and JavaScript under `test/` and `tests/` is Node test support. The 83 files under `scripts/` comprise 56 `.js`, 25 `.cjs`, and 2 `.mjs`; `.github/scripts/` adds 2 `.mjs` files. The preserved PR #759 Algebra corpus is a test-only migration fixture, not a learner-facing runtime bank; 21 independent answer oracles protect its source integrity while the remaining questions are re-authored into the unified knowledge and assessment model.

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


## Current migration checkpoint (PR #879 workstream)

At the current PR #879 checkpoint recorded by `scripts/typescript-migration-baseline.json`, `src/` contains 361 TypeScript files: 298 runtime implementations and 63 declaration files. Its 508 JavaScript files comprise 298 paired compiler outputs, 158 unpaired first-party application sources, 50 vendored files, and 2 generated registry manifests. Outside `src/`, the repository contains 252 JavaScript-like sources: root `app.js` (1008 lines), 2 `.github/scripts/` files, 83 `scripts/` files, 162 `test/` files, and 4 `tests/` files. The repository-wide inventory therefore contains 760 JavaScript-like and 418 TypeScript-like files, with 410 unpaired first-party JavaScript sources in total. The 55 test-support TypeScript files and 2 shared type files are tracked separately from runtime implementations. Numerical quadrature, theme contrast, mastery events, math typesetting, the mastery palette, the curriculum explorer, the unified assessment modules, the study-session elapsed-time formatter, validated learner-selection storage, study problem-session storage-key lifecycle, and migrated MESL topic knowledge including Engineering Economics are authored in strict TypeScript with deterministic generated siblings. This is not repository-wide completion; root orchestration, first-party scripts, and substantial test support remain outside the strict TypeScript graph. Update this paragraph and the inventory manifest together whenever a migration batch changes the counts.

The quadrature module's type contract now constrains the supported method set, rule descriptors, coefficient output, and integration/formula APIs. Its existing exactness and admissibility tests remain the behavioral oracle. The TypeScript build emits to the existing native ES-module path; no browser runtime compiler is introduced.

## Next runtime slice: root application composition and problem presenter

This is the next complete runtime migration batch. It is prepared in the task registry and compiler configuration, but the two TypeScript source files have **not** been authored yet.

### Stable runtime contract

- Preserve the public browser entrypoint `/app.js`; do not move it under `src/` or introduce a bundler.
- Preserve the named export `dispatchStudyCommand(command, payload)`. Browser learner journeys and Node integration checks use this stable entrypoint and export.
- Keep generated browser JavaScript compiler-produced and committed. Root `app.ts` is the one explicit root-source exception and emits only `app.js`.

### Source dependency boundary

- Root `app.js` is 1,008 lines with 41 local imports. 38 imports resolve to strict TypeScript siblings; the two generated topic/MCQ manifests already have declaration files.
- The only direct unpaired runtime dependency imported by `app.js` is `src/ui/problem_view.js` (1,150 lines). All 17 local modules imported by that presenter already have TypeScript siblings.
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

The migration must include both TypeScript sources, both compiler-generated JavaScript outputs, strict and emitting project membership, the migration inventory/baseline, generated-output and output-coverage allowlists, change-aware test routing, presenter and application regression tests, browser journey coverage, and this migration documentation. Generate outputs using the pinned repository TypeScript compiler; never hand-edit them.

The `typescript-focused` task profile now explicitly permits this bounded write set and the two output paths. The generated-output request validator permits only root `app.ts` as an exception to the `src/**/*.ts` rule. The full-verification profile carries the same output allowlist. The change-aware selector routes `app.ts` like `app.js` and includes strict answer-frame tests for the presenter.

### Acceptance for this slice

1. Strict `tsconfig.json` and emitting `tsconfig.study.json` pass with both sources.
2. Generated `app.js` and `problem_view.js` match compiler output byte-for-byte.
3. TypeScript output inventory and migration baseline shrink by exactly the migrated runtime sources, without counting declarations or generated manifests as runtime implementations.
4. Existing presenter, answer-frame, problem-session, app integration, command-dispatch, persistence, and browser learner journeys pass unchanged in meaning.
5. The exact-head targeted suite passes, followed by ready-tier matrix/REST, UI/accessibility, browser journeys/performance, spatial verification, statement-corpus review, and merged-main Pages artifact verification.

Do not start a source-only half migration. Keep the existing `app.js` URL and `dispatchStudyCommand` export until the complete batch is ready.

