# BSME Reviewer — Repository Instructions

## Authority and artifact map

- `CORE_RULES.md` is a derived, read-only universal rules snapshot. Never edit it locally.
- GitHub's live issue/PR/branch/check/deployment state is authoritative—never substitute chat summaries, stale indexes, or duplicate dashboards/master plans.

| Surface | Owns |
|---|---|
| `CORE_RULES.md` | Universal rules (read-only). |
| `AGENTS.md` / `AGENTS.index.json` | Operating contract, invariants, verification gates, and registered nested contracts. |
| GitHub Issues | Sole planning authority (M-05): bounded outcomes, dependencies, decisions, blockers, checkpoints. |
| Pull requests | Review, changed-path ownership, and exact-head verification evidence. |
| Commits & Actions runs | Immutable source and execution evidence. |
| `README.md` & `docs/` | Product behavior and stable subsystem contracts (not plans or status diaries). |
| `scripts/agent-workspace/`, `schemas/agent-workspace/`, `.github/workflows/` | Level 1 contracts, trusted CI, governance audits, deployment, and cleanup automation. |

## Bounded nested-contract discovery

- Nested `AGENTS.md` files apply only when registered in `AGENTS.index.json`. Load only indexed contracts covering the target path (root to leaf); do not recursively scan for unregistered policy files.
- Nested contracts inherit this file and `CORE_RULES.md`, specialize only their declared scope, and cannot define standing approvals, alter precedence, or weaken I-01 through I-10.
- Treat an unindexed ancestor contract, malformed index, missing indexed file, or contradictory scope as an error.

## Tool and context discipline

- Use built-in `read` (with `offset`/`limit`), `grep` (scoped by `path`/`include`/`limit`), and `glob` for file inspection. Do not use `Get-Content`/`cat`/`type`, `rg`/`Select-String`, or `Get-ChildItem`/`ls` in `shell` except when piping to a script that emits a concise summary.
- For files over ~250 lines, `grep` for the symbol/section first, then read only the needed line window. Never dump multiple large files in one command.
- Keep `gh api graphql` / `gh issue` / `gh pr` output bounded with `--jq` field selection and small pagination limits; fetch full bodies only for the specific item you need.
- Do not write large dumps to temp files just to search and print them back into stdout; compute and print the summary inside the script.
- After compaction, avoid re-reading entire files when a targeted line range or `grep` match suffices.

## Durable memory and handoffs

- Treat `docs/` (long-lived architecture/decisions) and GitHub Issues/PRs (active workstream state) as the only cross-session memory—never rely on chat history.
- Agent lessons log: `docs/agent-lessons.md` (slowdowns, dead ends, failures; update entries in place).
- Lazy-load only the specific doc or issue needed for the current task (using `read` slices or `gh ... --jq`), never bulk-read unrelated history.
- Before stopping or handing off mid-task, post a short checkpoint (branch/SHA, what passed/failed, next step) to the active issue/PR.

## Product invariants

Consult the relevant README-indexed subsystem docs before editing (Architecture, Units and Formulas, Derivations and Display, Learning Design, Local Data and Privacy, and the owning guide).

- Static browser app using native ES modules on GitHub Pages; do not add a bundler or framework without demonstrated need.
- Generated Problems and MCQ Review are first-class modes over one unified typed engineering-knowledge and generation system (see README and #875). Strict TypeScript is the sole hand-authored application source; browser JS is deterministic compiler output.
- Preserve dimensional analysis, quantity-kind/unit semantics, canonical equation identity, solver-admission boundaries, physical-domain constraints, and independently computed numerical ground truth.
- Keep the formula/algebra engine AST-based (no `eval`, `new Function`, regex formula rewriting, or runtime CAS dependencies).
- Learner progress and imported content stay local to the browser. Never commit, log, or upload real learner data, imported question banks, browser profiles, or personal data; use synthetic fixtures and redacted screenshots/artifacts only.
- Validate all untrusted inputs at runtime (persisted data, browser input, imports, external content); TypeScript types are not runtime validation.
- **No AI/ML/LLM features** (owner-approved product boundary). Keep learning adaptation deterministic, explicit, auditable, and local-first.
- Backward compatibility is not a default constraint: favor forward-only cleanup of internal APIs/schemas, while never silently discarding learner-owned progress or history (any data migration/reset must be explicit, tested, and visible).

## Pedagogical evidence and policy governance

Before changing learning behavior, read [Learning Design](docs/learning-design.md) and [Adaptive Learning Evidence and Decision Record](docs/adaptive-learning-evidence.md) for the full epistemic hierarchy and policy checklist. Keep hard domain/privacy invariants and the AI-free boundary intact; treat existing heuristics, thresholds, and schedules as provisional. Any material learning-policy change must name its target outcome, assumptions/evidence limits, simple deterministic baseline comparison, explainable/reversible agency, separate assisted vs independent measurement, and predeclared evaluation criteria.

## Discovery-first engineering knowledge architecture

Before changing equation reasoning, cross-subject discovery, generated problems, or premise composition, read [Engineering Knowledge Discovery](docs/engineering-knowledge-discovery.md).

- Typed, provenance-carrying constraints/relations and admissible-state semantics are the foundation; DAGs, CAS ops, topic maps, and statements are projections, not competing sources of truth.
- Extend the existing semantic statement IR and renderer for premise generation (no second AST, renderer, or topic-specific HTML path). Every engineering claim must retain source-fact IDs or an explicit scoped assumption.
- Premise generation must be evidence-grounded, multi-relation, and multi-subject capable without topic-pair matrices or invented causality.

## Execution protocol

- **Single agent:** Use one reasoning/execution agent; do not spawn sub-agents or parallel autonomous agents. Deterministic CI jobs and read-only inspections may run concurrently.
- **Branches & integration:** `main` is the sole product line. Use short-lived feature branches and reviewable PRs; stack only for genuine technical dependencies. Reconcile exact base/head before mutations; never force-push or blind-reset. Prefer GitHub-native issues/PRs/Actions/branch protection over custom coordination databases.
- **E-21 strict issue <-> PR <-> branch bijection (no exemptions except owner-action):** Every open implementation issue has exactly one open owning PR, and every open PR has exactly one open implementation issue with exactly one `Closes #N` and exactly one dedicated feature branch. One issue/PR/branch owns one coherent, independently verifiable outcome (including its TS source, generated JS, tests, schemas, and docs). Stale or merged feature branches must be promptly cleaned up post-merge (using branch lifecycle and cleanup automation) so that abandoned branches do not accumulate. Issues carrying the exact `<!-- external-prerequisite: owner-action -->` marker are owner-managed prerequisites excluded from bijection and must never be closed by implementation PRs. Reconcile live open inventory after every issue/PR/branch transition.
- **Coherent batching & root-cause fixes:** Trace the full affected path and group failures by root cause before editing. Commit related source, strict TS, emitted JS, tests, schemas, docs, and workflow changes as one batch (no per-file/per-assertion/micro-fix commits). Under Level 0, use Git Data API blobs + one tree + one commit + expected-head ref update.
- **Canonical status & failure ledger (M-07):** On active issues/PRs with recurring state or consequential failed/abandoned attempts, maintain exactly one top-level comment starting with `<!-- authored-by:assistant | canonical-status -->`. Paginate all comments to find it, diff before writing (no-op refreshes make no mutation), and keep one cumulative `## Failure ledger` (approach, observed failure + evidence, cause, corrective action/why not to retry, links). Never scatter separate failure or per-commit comments.
- **Automation triggers:** Never close/reopen an active issue or PR solely to trigger a workflow; prefer `workflow_dispatch` or validated body-edit triggers.
- **Generated-output promotion:** Commit TS source and deterministic emitted JS together whenever the local compiler is available. The issue-comment `<!-- generated-output-sync:v1 -->` path (updated inside the canonical-status comment) is a batch fallback only: use `registry-focused` when only registries are stale, or `typescript-focused` with one combined `sourcePaths: [...]` array of at least two related TS sources and one expected head SHA. Never use it as a one-file commit generator.
- **PR readiness & CI tiers:** Open PRs as drafts while actively changing code/tests/generated outputs/docs (draft updates run targeted regression + strict TS). Mark ready only when the coherent batch is complete and targeted checks pass; ready PRs and `main` run the full derivation matrix, full audit, UI quality, browser performance, spatial visual, and statement-corpus checks. Convert back to draft before further implementation edits. Full exact-head verification remains a merge gate.
- **Routing & release gate:** `scripts/ci/ci_verification_plan.mjs` is the sole source of truth for changed-path-to-test/workflow routing (do not duplicate classification in shell scripts; workflow path globs must stay regression-tested against it). `.github/workflows/deploy.yml` must derive the changed range from the last deployed `main` SHA, require all applicable validation workflows + full BSME validation on the exact current `main` SHA, and fail closed.
- **Durable records & reporting:** Keep decisions, blockers, failure evidence, and resumable checkpoints in the owning issue/PR (no duplicate diaries). Keep chat receipts concise; report issue transitions as **opened**, **closed**, or **blocked**. Do not repeat settled plans or claim background execution.

## Execution environments & governance bootstrap

Read [docs/agent-workspace.md](docs/agent-workspace.md) before dispatching or waiting on Level 1 workspace tasks (including the progress/ETA protocol and task profiles).

- **Level 1 (Actions workspace):** Disposable, secret-free, read-only runner using fixed allowlisted profiles (`scripts/agent-workspace/tasks.json`). Dispatch acceptance is not execution success; execution success is not patch acceptance—verify artifact integrity independently. Do not treat Level 1 as the default until its full round trip is demonstrated.
- **Level 0 (GitHub-native fallback):** **Write-capable** via connected GitHub REST and Git Data APIs (branches, blobs/trees/commits with expected-head checks, issues/PRs). It provides no local shell, browser, or secret management and remains subject to all safety, privacy, E-21, and exact-head gates. Never claim unperformed tests or execution.
- **Governance bootstrap mode:** When explicitly implementing, repairing, migrating, or simplifying repository governance itself, incomplete governance rules/audits under construction are implementation targets—not blockers. Use the direct branch/PR path and working application CI while keeping `CORE_RULES.md` invariants, least privilege, privacy, and exact-head verification intact.

## Strict TypeScript migration

- Keep TypeScript pinned in the lockfile with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`.
- No `allowJs`, blanket `any`, `@ts-ignore`, broad suppressions, or unchecked casts. Use `unknown` + runtime validation at untrusted boundaries.
- Migrate one cohesive runtime responsibility at a time (`.d.ts` files do not count as migrated runtime). Build generated JavaScript with `npm run build`; never commit generated JavaScript. Emitted JS must be reproducible byte-for-byte from the committed compiler config—never hand-edit generated output.

Machine-enforced (see `npm run verify:agent-rules`): no hand-written JS outside the alias shim and ratchet allowlists (`scripts/ci/check_no_handwritten_js.js`), no committed generated output (`scripts/ci/check_committed_generated_output.js`), folder direction (`scripts/ci/check_folder_direction.js`), import depth (`scripts/ci/check_relative_imports.js`), and the Node TypeScript ratchet (`scripts/ci/check_node_typecheck_baseline.js`).
- Pair migrations with strict compile-time contract fixtures and runtime tests using independent engineering oracles.

## Verification, test discipline, and delivery

- Fast iteration: `npm run verify:types`, `npm run audit`, and focused Node tests for changed modules (preserving discovered counterexamples as regressions).
- Browser/visual/perf changes: run the canonical Playwright harness across learner journeys, persistence/refresh, error states, desktop/mobile/narrow-mobile layouts; visually inspect screenshots for visual changes; compare deterministic desktop/mobile perf artifacts against baseline.
- Test invariants, not private helpers: protect independent physical truth, dimensional/domain validity, provenance completeness, selected-source membership, acyclic derivation dependencies, deterministic seeded generation, single defensible MCQ answer with distinct misconception-backed distractors, response-mode equivalence, fail-closed handling, and real Chromium learner journeys. Source-text/workflow contract tests are justified only for security, permission, trigger, allowlist, or governance invariants.
- Keep CI failure-oriented (suppress verbose passing logs; upload diagnostics on failure) and optimize total feedback latency and confidence, not vanity test counts.
- **Recursive completion (M-10):** A pending workflow is an active wait state, not completion. Continue through Actions feedback, root-cause fixes, exact-head verification (any new commit invalidates prior evidence), integration, and verified **Pages deployment for the merged `main` SHA** before reporting a change as live. Never claim an unverified check passed.

## Path aliases

Use these stable aliases instead of deep relative imports. Leave imports inside the same folder relative.

- `@core/*` -> `src/core/*`
- `@ui/*` -> `src/ui/*`
- `@topics/*` -> `src/topics/*`
- `@mastery/*` -> `src/mastery/*`
- `@curriculum/*` -> `src/curriculum/*`
- `@cas/*` -> `src/cas/*`
- `@mcq/*` -> `src/mcq/*`
- `@spatial/*` -> `src/spatial_extensions/*`
- `@vendor/*` -> `src/vendor/*`
- `@scripts/*` -> `scripts/*`
- `@test/*` -> `test/*`
- `@helpers/*` -> `test/helpers/*`
- `@contracts/*` -> `types/*`

`scripts/ci/check_relative_imports.js` fails a change when an import crosses folders with two or more `../` levels. TypeScript configs use `baseUrl` and `paths`; the browser uses the import map in `index.html`; Node uses `scripts/ci/alias_loader.mjs`.

The Node loader is a two-file JavaScript shim (`scripts/ci/alias_loader.mjs` and `scripts/ci/alias_resolver.mjs`). It must stay JavaScript because Node loads `--import` files before TypeScript compilation or generated JavaScript exists. It contains only alias registration and resolution; it is not a general script and is the only new hand-written JavaScript exception in this change.

- Use `npm run test:changed` while working; run `npm test` before the PR.
