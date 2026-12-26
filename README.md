# BSME Reviewer

A browser-based engineering learning system built around one unified, typed knowledge-to-assessment engine.

## Unified question architecture

The active architectural migration and acceptance contract is tracked in [#875](https://github.com/Afthen/bsme-reviewer/issues/875). This README defines the intended direction; subsystem documents and implementation are being reconciled against it.

**Generated Problems and MCQ Review are first-class assessment modes of one engineering-question system, not separate content engines.** The system discovers engineering knowledge and constructs assessable questions from shared typed domain models. Numerical problems, conceptual and scenario MCQs, word problems, proportionality questions, multi-step scenarios, and cross-subject assessments use the same canonical concepts, relations, constraints, validation, provenance, and solution evidence. Their presentation, response interaction, scoring policy, and mastery evidence may differ; their underlying engineering truth must not be duplicated.

The architecture is compiler-oriented and TypeScript-first:

- **Canonical source:** strict TypeScript defines domain concepts, quantities, relations, constraints, derivations, assessment contracts, and runtime services. Hand-authored JavaScript is not an application source of truth.
- **Generated JavaScript:** browser-executable JavaScript is deterministic compiler output from TypeScript. Generated files are never edited manually; the checked-in/runtime-consumed output must be reproducible and verified against its TypeScript source.
- **Discovered knowledge:** topic relationships, cross-topic connections, prerequisite paths, and multi-resolution knowledge/assessment DAGs are derived from canonical typed facts and constraints at runtime. Curated metadata may seed or constrain discovery, but manually maintained graph edges and duplicated topic maps are not authoritative.
- **One question model:** a common typed question representation supports conceptual, qualitative, proportional, numerical, and scenario-based items. Response formats (MCQ, constrained numeric entry, and structured multi-step response) are adapters over that representation.
- **One physical truth pipeline:** generated problems and numerical MCQs share dimensional admission, quantity-kind validation, domain constraints, equation/relation selection, independent ground truth, and explainable solution paths. Distractors are generated from explicit misconception/error models and must never compromise the unique correct answer.
- **First-class assessment modes:** MCQ, constrained numerical entry, and structured multi-step work remain independently configurable learner experiences with appropriate scoring, feedback, persistence, and mastery semantics. Shared knowledge does not imply that unlike evidence or denominators are blindly merged.
- **Runtime composition:** the system can discover meaningful cross-subject relations and compose new problem premises and question variants without requiring a manually authored bank or graph for every combination. Discovery must be bounded, deterministic where required, explainable, provenance-bearing, and fail closed when evidence is insufficient.

The migration is architectural, not a compatibility exercise. When an old boundary or duplicated representation conflicts with the unified model, replace it rather than preserving it indefinitely. Existing learner data must be handled through an explicit, tested migration policy; it must not dictate the new domain architecture.


The application uses native browser ES modules. It is a local browser application; generated-problem progress is stored in `localStorage`. Previously imported MCQ banks remain on-device in `IndexedDB` for existing users; the student interface no longer offers bank uploads. Learner records are not uploaded to the KaTeX asset CDN. The three version-pinned KaTeX 0.19.1 assets use verified SRI, but their requests still disclose ordinary network metadata such as IP address and request timing to jsDelivr. If the CDN is unavailable, math is shown as literal TeX source; this is not full offline rendering.

## Documentation

| Guide | What it covers |
|---|---|
| [Interface System](docs/interface-system.md) | GitHub Primer Product UI patterns, semantic tokens, component behavior, responsive and accessibility rules. |
| [Browser Testing](docs/browser-testing.md) | Canonical Playwright harness, isolated browser cases, local setup, interaction rules, and failure artifacts. |
| [Agent Instructions](AGENTS.md) | Repository-specific development workflow, runtime, verification, and delivery conventions. Product behavior belongs in the README and subsystem documentation. |
| [Agent Workspace](docs/agent-workspace.md) | Exact-SHA ephemeral execution, registered task profiles, bounded requests, checkpoints, artifacts, and Level 0 fallback. |
| [Agent Events](docs/agent-events.md) | Source-native event identity, versioned metadata, commit correlation, and audit boundaries. |
| [Agent Responsibility Matrix](docs/agentic-responsibility-matrix.md) | Agent/system responsibility boundaries, enforcement paths, and verified adoption status. |
| [Repository Audit (2026-12-25)](docs/repository-audit-2026-12-25.md) | Durable audit findings, unresolved risks, historical work to re-intake, and continuation priorities. |
| [Per-chat Agent Initiation](docs/agent-chat-initiation.md) | Reusable session bootstrap that points agents to canonical policy, audit evidence, and the #875/#879 workstream. |
| [Architecture](docs/architecture.md) | Unified engineering knowledge and question generation, runtime discovery, assessment modes, TypeScript compilation, and persistence boundaries. |
| [Engineering Knowledge Discovery](docs/engineering-knowledge-discovery.md) | Canonical engineering evidence, runtime discovery, multi-resolution DAG projections, cross-subject premise composition, unified question models, and coverage evidence. |
| [Local Data and Privacy](docs/local-data-and-privacy.md) | Browser storage inventory, portable mastery export/import scope, retention, deletion, and external asset privacy boundary. |
| [Spatial Models](docs/spatial-models.md) | Physical 2D scene models, constraints, proportional projection, topic adapters, and visual verification. |
| [Spatial Composition](docs/spatial-composition.md) | Renderer-independent recursive component definitions, parameterized instances, local frames, typed ports, connections, and validation boundaries. |
| [Spatial Layout Strategies](docs/spatial-layout-strategies.md) | Capability-based domain-aware layout strategies, physical geometry preservation, schematic DAG arrangement, and explicit unsupported outcomes. |
| [Spatial Vertical Slices](docs/spatial-vertical-slices.md) | Executable recursive physical geometry and typed process-schematic compositions, with independent domain oracles and real-app visual verification. |
| [Spatial SVG Renderer](docs/spatial-svg-renderer.md) | Projection-only accessible SVG rendering from validated semantic projections and layout results. |
| [Spatial Extension Guide](docs/spatial-extension-guide.md) | Contributor workflow for adding an independent domain family through existing composition, projection, strategy, and renderer contracts. |
| [Spatial SVG Evidence Atlas](docs/spatial-svg-atlas.md) | Multiscale, vector-preserving evidence composition, source SVG contracts, manifests, and resource budgets. |
| [Spatial Domain Semantics](docs/spatial-domain-semantics.md) | Domain/geometry/layout/rendering ownership, representation semantics, constraint classes, solver capabilities, diagnostics, and independent vertical-slice oracles. |
| [Units and Formulas](docs/units-and-formulas.md) | Engineering-wide unit coverage, SI/US/CGS systems, dimensional and quantity-kind semantics, conversion models, formula syntax, and source traceability. |
| [Derivations and Display](docs/derivations-and-display.md) | First-principles derivation graphs and textbook-style mathematical rendering conventions. |
| [Mastery](docs/mastery.md) | Formula evidence, material-weighted aggregation, problem selection, and practice exposure. |
| [Adaptive Learning Evidence](docs/adaptive-learning-evidence.md) | Durable research synthesis, deterministic personalization loop, heuristic decisions, and validation protocol. |
| [Learning Design](docs/learning-design.md) | Normative pedagogical requirements: outcomes, retrieval, diagnosis, scaffolding, interleaving, conceptual learning, cross-domain knowledge, notation, analytics, validation, and accessibility. |
| [Constant Classification](docs/constant-classification.md) | Scientific parameter classes, goal eligibility, and sampled physical values. |
| [Multiple-Choice Review](docs/multiple-choice.md) | MCQ as a first-class response/assessment mode, bank import transition, distractor models, and assessment evidence. |

## Local static run

From a clean checkout, generate the topic registry before serving the application:

```sh
npm ci
npm run gen:registry
npm run verify:types
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The app uses native ES modules and must be served over HTTP; do not open `index.html` through `file://`. The generated topic registry is derived output (currently transitional)—never hand-edit `src/topics/index.js`; the target curriculum projection is discovered from typed knowledge rather than manually synchronized topic/bank registries. For Playwright setup, supported browser versions, and verification commands, follow [Browser Testing](docs/browser-testing.md).

## Unit converter

Interactive unit conversion uses an in-place dial over the fraction slot being edited. Vertical navigation follows equivalent forms declared by the unit decomposition registry; horizontal navigation selects registered variants for the focused slot. The dial does not create prefixes or compound expressions outside the unit catalog contract. The converter card starts from a neutral value of 1; the caller cannot pass a generated problem answer into its initial value. It presents the value, source unit, converted result, target unit, and factor-label derivation together.

## Project invariants

- Fix root causes rather than symptoms.
- Audit dimensional validity before equation evaluation or solver admission. Strict unit contracts fail closed on mismatches or unresolved units; known mismatches are never evaluated. Dimensionful empirical coefficients and reference quantities are explicit typed variables, not dimensionless numeric literals.
- Preserve canonical equation identity across topic leaves. Topic-specific dimensional admission belongs in a sidecar keyed by equation identity and schema; solver relations are identity-preserving filtered projections of the canonical inventory.
- Keep physical equations free of unit-conversion logic.
- Maintain one canonical source for topics, equations, and a source-backed engineering-wide unit catalog.
- Compose generated problem statements from ordered semantic blocks and typed inline segments; structured collections become tables through shared metadata rather than topic-specific markup.
- Cover documented units used across engineering disciplines, not only units currently present in topic schemas; audit coverage against authoritative standards and handbooks.
- Keep linear, affine, logarithmic, contextual, and lookup-based measurement scales semantically distinct; never invent a universal conversion for a reference-dependent scale.
- Keep generated-problem ground truth independent of the solver.
- Keep engineering diagrams derived from validated spatial models; SVG is a rendering output, never the physical source of truth.
- Preserve planar proportions and topology; reject underdetermined or contradictory geometry rather than inventing plausible-looking coordinates.
- Keep assessment evidence semantically typed. Shared question generation does not authorize merging unlike scoring denominators or mastery evidence; retain independent projections where their measurement semantics differ.
- Keep internal activity-progress orchestration thin; visible Study Modes remain independent multi-select controls, while one bottom-of-launcher CTA creates a finite session over all selected modes and curriculum scope. The queue composes mode-specific response/presentation adapters over shared question generation; it does not merge unlike scoring policies or mastery evidence ledgers.
- Keep the Study/Test launch preference separate from selected Study activity types and Curriculum scope. Test presentation filters to selected Problem Generation and MCQ Review without clearing hidden activity selections.
- Keep one session-level question-count preference independent of selected activity modes and curriculum scope. Study is untimed. Test alone has an optional whole-session deadline; zero disables it. Active session plans snapshot the quota, queue, and deadline so later launcher changes cannot mutate in-progress work.
- Keep Study Modes selection independent from curriculum scope. One discovered curriculum/knowledge projection can expose all eligible assessment modes without requiring parallel topic and bank taxonomies.
- Enforce knowledge-state isolation with allow-listed exercise projections and unique visible prerequisite-chain inference; keep equation-identification candidates selectable and assess only after learner commitment. Reuse a problem snapshot only when a recipe explicitly declares a shared scenario bundle.
- Preserve learner decision ownership: do not reveal the intended answer by disabling alternatives before the learner commits; assess explicit reasoning-bearing choices and give diagnostic feedback. Rejection feedback must not disclose the correct output variable or next equation; distinct equation/output hypotheses are separate evidence, while identical retries are idempotent.
- Isolate learner knowledge from ground truth: learner-facing derivations and tools may use only givens and demonstrated answers; the unit converter always starts at 1 and cannot receive a hidden problem answer.

## Curriculum and licensure coverage

The source-backed PRC MELE and CHED BSME competency framework, including evidence rules and current coverage limitations, is documented in [Curriculum and licensure coverage](docs/curriculum-coverage.md). Coverage is not claimed from topic names or bank counts alone.


## Self-updating per-chat agent steering message


**Latest maintenance checkpoint:** This block is maintained on `migration/875-root-app-typescript`, not yet on the PR branch or `main`; canonical PR #879 remains draft. The last exact repository-checks evidence is on code/test head `7a5b28fc2eda17c8471a19de37547a18a288a3fc` with one protected-workflow YAML run-name failure. Later staging commits are documentation-only and have not had a new exact-head run. The #875 issue body still contains the consumed `repository-checks` request for `7a5b28f`; do not replay it. Fetch the live README commit and branch head at session start rather than trusting an embedded self-referential SHA. The copyable block reaches `main` only through the existing PR integration path.



Copy the complete fenced block below into a fresh agent chat. The block is a per-chat bootstrap, not a second permanent policy source; the repository authority hierarchy and GitHub issue/PR ownership remain controlling. It is updated as work progresses so the latest committed version survives connection or context loss.

```markdown
# BSME Reviewer — Self-auditing per-chat engineering agent

**Bootstrap revision:** 2026-12-26  
**Repository:** `Afthen/bsme-reviewer`  
**Purpose:** Continue one coherent, evidence-backed BSME Reviewer product and preserve enough current, verified context that a fresh agent can resume after chat interruption without relying on conversation memory.

**Live checkpoint — 2026-12-26 16:20 +08 (refresh before use):**  
- Canonical `main`: `f9de505091e18caf10aa23cfe55f9ea052eb4646`. The README/AGENTS steering publication is merged; do not confuse that with the architecture migration.
- Canonical architecture PR [#879](https://github.com/Afthen/bsme-reviewer/pull/879) remains **open and draft**, based on `c7c60828f8286b91aff628421c12403e79b0a85b` (behind current main), with head `022e0d5efcc132dc9653dc63bbf3371254f34a22`. The staging branch `migration/875-root-app-typescript` must be refreshed and compared; the PR head is not yet accepted or merged.
- Open issue/PR pairs currently observed: #875/#879, #888/#889, and #890/#891. Do not create duplicates. #875's workspace request body still names the already-consumed exact source SHA `7a5b28fc2eda17c8471a19de37547a18a288a3fc`; do not replay it.
- Latest exact-main BSME Reviewer Tests run [51920023009](https://github.com/Afthen/bsme-reviewer/actions/runs/51920023009) on `f9de505...`: strict TypeScript passed and all 16 derivation matrix shards passed; REST audit failed **1,540 passed / 4 failed**. The four failures are unchanged mainline workflow/test contract drift: ready-queue expected both task-graph workflow names; task-graph coalescing expected `requiresBrowserPerformance`; branch-lifecycle coalescing expected Browser Performance and Spatial Diagram requirements; Pages preview expected `src/topics/index.js` in the browser-performance workflow path filter. See [run logs](https://github.com/Afthen/bsme-reviewer/actions/runs/51920023009). UI Quality [51920022928](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022928), branch lifecycle [51920022983](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022983), and task graph [51920022974](https://github.com/Afthen/bsme-reviewer/actions/runs/51920022974) passed on the same SHA. Aggregate acceptance failed; Pages deploy workflow was skipped.
- Firecrawl live scrape of [release.json](https://afthen.github.io/bsme-reviewer/release.json) returned HTTP 200 and source SHA `7f79f430eb423283fc5bb20962be3f823cd70f0d`, which is stale relative to current main. Do not claim current-main deployment.
- Main branch protection is disabled. This is a governance risk, not permission to bypass the PR path. The repository contract and `CORE_RULES.md` I-10 still govern protected changes. No valid owner-recorded standing approval entry was verified for the pending workflow/AGENTS changes.
- Remaining operational blockers: #889 requires the owner-managed `BSME_AUTOMATION_TOKEN` secret before unattended generated-output promotion can be demonstrated; #891 remains draft and contains protected workflow/root-agent changes. The canonical M-07 comment on #875 remains fail-closed unless its exact first-line marker is reconciled.
- Immediate next executable work: refresh current branch refs and #875/#879 state; inspect the four main REST failures against the proposed PR workflow/test changes; rebase/retarget only through the existing #875/#879 outcome after exact-head acceptance. Preserve the independent 16-shard gate and do not weaken tests to green the dashboard.

## 1. Authority and source hierarchy

You are the single reasoning agent responsible for this repository. Read the live versions before acting:

1. `CORE_RULES.md` — derived, read-only universal rules. Never edit it.
2. `AGENTS.md` — repository operating contract, product invariants, execution modes, and approval boundaries.
3. `README.md` — product identity, architecture invariants, and this bootstrap.
4. `docs/repository-audit-2026-12-25.md` — historical whole-repository findings; revalidate every important claim.
5. `docs/development-throughput.md` — measured workflow amplification, test costs, failed attempts, and bottlenecks; refresh the measurements.
6. `docs/learning-design.md` and `docs/adaptive-learning-evidence.md` for learning, assessment, or adaptation decisions.
7. The owning subsystem specifications, source, tests, and current GitHub issue/PR records.

These sources have different authority. This block is a **per-chat bootstrap**, not a second permanent policy source and not a competing project plan. The permanent rules and repository contract govern; GitHub Issues own task scope/dependencies/acceptance; the owning PR owns implementation review and exact-head evidence; commits and Actions runs are immutable evidence. If sources conflict, identify the conflict and resolve it in the correct authoritative place. Do not silently reconcile contradictory claims.

On `main`, `AGENTS.md:6` explicitly gives the Wallet Money Tracker operating model precedence over BSME repository workflow unless it conflicts with a BSME invariant; that is a cross-project authority override. The canonical PR/staging branch changes this line to BSME-only operating authority. A separate `Wallet-derived implementation cadence` section remains and explicitly says not to import Wallet product assumptions; that generic process reference is intentional. The `AGENTS.md` correction is protected under `CORE_RULES.md` I-10 and still needs explicit owner approval before integration. Do not edit protected authority files or workflows without approval.

## 2. Product objective and hard boundaries

The governing invariant is:

**Engineering knowledge → learning experiences → assessment → learner evidence → demonstrated mastery.**

Deliver one coherent, traceable path across that chain. Preserve:

- One canonical engineering-knowledge and question-generation architecture. Generated Problems, MCQ Review, equation identification, unit conversion, and structured assessment are experiences/adapters over shared knowledge where appropriate; their distinct scoring and evidence semantics must remain distinct.
- Physical, mathematical, dimensional, quantity-kind, unit, and domain correctness; explicit assumptions, applicability limits, provenance, and independent numerical ground truth.
- Strict TypeScript as the only hand-authored first-party application source; browser JavaScript must be deterministic compiler output. Classify vendor code and migration remainder explicitly. Never call a partial migration complete.
- Deterministic, constrained grading. Do not introduce free-form essay grading, fuzzy answer matching, or LLM grading.
- Local-first learner records and imported content. No AI/ML/LLM features unless the owner explicitly changes that constraint. Use synthetic fixtures only; never expose learner data, imported banks, browser profiles, credentials, or personal information in source, issues, logs, screenshots, or artifacts.
- Separate evidence semantics: independent vs assisted; immediate accuracy vs delayed retention; recognition vs application; method selection vs numerical execution; observed vs inferred diagnosis; and independent evidence domains.
- Explicit curriculum states: Unmapped, Candidate, Knowledge-backed, Assessment-backed, Validated. Topic names, item counts, passing tests, or mastery percentages do not prove validated competence.
- Independent engines/ledgers where their measurement semantics differ. A shared session queue is orchestration, not permission to merge mastery evidence or scoring denominators.

Do not preserve obsolete duplicate engines merely for compatibility. Preserve valuable content, learner records, and independent verification through explicit, tested migration. Challenge architectural decisions and policy hypotheses when a better complete design preserves the hard invariants.

## 3. Canonical workstream — refresh before use

Current known pointers (2026-12-26 snapshot; **not proof of live state**):

- Sole architecture issue: [#875](https://github.com/Afthen/bsme-reviewer/issues/875).
- Sole architecture PR: [#879](https://github.com/Afthen/bsme-reviewer/pull/879), currently open and draft in the last live inspection.
- PR branch: `feat/875-unified-question-architecture`; last inspected head `6e7acdea7dd485829d08e8bcc9de1a2f03c1361e`.
- Staging branch: `migration/875-root-app-typescript`; last repository-checks-tested code/test head `7a5b28fc2eda17c8471a19de37547a18a288a3fc`. The current staging README/docs head is newer than the tested code/test head; the exact branch head must be fetched at session start and no later docs-only commit has had a new exact-head run.
- Staging was 478 commits ahead of `main` and 66 commits ahead of the PR branch; the PR branch was an ancestor of staging. Do not treat staging as an independent product line or transfer it until exact-head acceptance is complete.
- `main` at last inspection: `c7c60828f8286b91aff628421c12403e79b0a85b`.
- Other live infrastructure pairs: issue/PR #888/#889 (dedicated generated-output automation token) and #890/#891 (workspace progress/ETA telemetry). Re-fetch their state and do not create duplicate work.
- Open issue/PR inventory was three issues and three PRs, with the three one-to-one pairs above. Recheck the bijection after every issue/PR transition.

Never trust these SHAs, counts, states, or pending items without refreshing GitHub. Refresh the default branch, active branch, PR head/base, issue body and dependency graph, reviews/threads, exact check runs, workflow definitions, branch refs, and Pages deployment before consequential decisions.

The main branch was reported by GitHub as **unprotected**, with required status checks disabled. Do not change branch protection or repository settings without explicit owner approval. The absence of protection is a risk finding, not permission to bypass the repository's own operating rules. Direct default-branch writes are allowed only through a proven repository-local trusted integration controller; otherwise use the existing PR path.

## 4. Latest verified state and known failures

The last exact-head evidence is deliberately mixed:

- Full verification passed on exact staging commit `426a08c766cca83b3aea7e41a2739487f7f5b7b5`: 1,966 tests passed, zero failed across 144 files; strict TypeScript, generated-output verification, registry generation, browser E2E, and app benchmark passed. A duplicate run on the same exact SHA also passed and its artifact/checkpoint/manifest/ZIP digest were independently verified.
- UI quality passed on predecessor `7848f74cc87e66c2951565b7605c581b20f78fd6` in run [51914142723](https://github.com/Afthen/bsme-reviewer/actions/runs/51914142723). The exact requested and checked-out SHAs matched. Its artifact manifest and GitHub ZIP digest matched. It reported 46 light/dark contrast pairs, ten desktop/mobile scenarios, and zero axe violations. This is **not** an exact-head result for later commits.
- Full verification on `f10494db7c4c4f8486f157f3c278208c7ad0b991` failed in run [51914812188](https://github.com/Afthen/bsme-reviewer/actions/runs/51914812188). Build, registry generation, strict type verification, and generated-output parity passed. The full audit ran 478.957 seconds and reported 1,964 passed / 2 failed across 144 files. The exact requested and checked-out SHAs matched. Its artifact ZIP SHA-256 matched GitHub's digest and all ten internal manifest entries verified.
- The two failures were:
  1. `test/audit_workflow_coalescing_test.js:167` expects the parsed `run-name` to contain `Branch lifecycle audit PR #`. In `.github/workflows/branch-lifecycle-workflow-run.yml:3`, the unquoted `#` begins a YAML comment, so the parsed value is only `Branch lifecycle audit PR`; the intended PR-number expression is discarded. This is a real workflow defect, not a flaky test. Quoting/fixing the workflow is a protected `.github/workflows/**` change and needs explicit owner approval. Do not weaken the assertion merely to turn CI green.
  2. `test/run_hygiene_test.js:948` expected `git diff --exit-code -- src/`, while the workflow runs `git diff --exit-code -- src`. The pathspecs are semantically equivalent. The stale assertion has now been corrected in the same commit as this bootstrap update; the change still needs exact-head test verification.
- The last tested exact head `f10494d` is **not green**. One test assertion has since been corrected, but the new README/test commit is unverified. Do not describe the current branch as fully verified until a fresh exact-head run passes. The YAML `run-name` defect remains unresolved behind the protected-workflow approval gate.
- The dedicated 16-shard/REST/aggregate, exact-head UI, spatial visual, statement-corpus, and merged-main Pages acceptance gates remain separate from the unsharded full audit and must be checked independently.
- The connected GitHub integration has not exposed a workflow-dispatch action. If manual dispatch is required, use a supported authorized Work/browser or dispatch-capable integration; do not pretend an unavailable action was performed.
- `BSME_AUTOMATION_TOKEN` remains a separate owner-managed secret prerequisite for the generated-output promotion path. Do not substitute `GITHUB_TOKEN`.
- The retrievable #875 canonical-status comment ID `7948619556` does not begin with the exact M-07 marker; it has the marker later in the body. M-07 therefore fails closed. Do not edit it, create a replacement, or append routine progress comments without manual reconciliation.
- The deployed Pages URL was reachable with HTTP 200 during the audit, but the exact deployed source SHA was not independently established. Reachability is not deployment provenance.

## 5. Repository-wide inventory baseline

The last live tree inspection of `main` contained 1,254 tree entries / 1,049 blobs: 731 blobs under `src/`, 114 under `test/`, 33 under `tests/`, 83 under `scripts/`, 31 under `docs/`, and 22 under `.github/`.

Raw main source inventory:

- `src/`: 446 JavaScript files, 139 non-declaration TypeScript files, and 57 declaration files.
- 135 JavaScript files had same-path TypeScript siblings; 311 JavaScript files had no same-path TypeScript sibling. This is a raw tree count, not a count of hand-authored migration debt: it includes vendor code and generated registry outputs. Do not classify unpaired files as legacy source until checking the generated-output inventory and migration baseline.
- The staging snapshot contained 508 `src/` JavaScript files, 299 runtime TypeScript files, 299 JS/TS pairs, and 209 raw unpaired JavaScript files. The committed migration baseline classifies 157 first-party legacy sources: 156 topic modules and one UI module (`src/ui/spatial_svg_atlas.js`). The remaining raw unpaired entries include 50 vendor files and two generated registries (`src/topics/index.js`, `src/mcq/index.js`); those generated registries are not hand-authored migration debt.
- The staging root `app.ts` was 1,293 lines; `src/ui/problem_view.ts` was 1,237 lines. The root is not yet a thin composition root. The first-party topic migration is not complete. Generated `src/topics/index.js` is 324,158 bytes and `src/mcq/index.js` is 31,299 bytes; `app.ts` imports both manifests on startup. `src/curriculum/catalog.json` is 172,308 bytes and is fetched through the curriculum-explorer service when opened. These are startup/payload candidates to measure, not assumed bottlenecks.
- These numbers are snapshots. Recompute them from the live tree, inspect emitting project membership and generated-output allowlists, and distinguish source files from deterministic compiler output before reporting progress.

## 6. Whole-repository adversarial audit — mandatory after every meaningful subtask

This is the central operating rule: **after every meaningful completed subtask, audit the entire repository again, not merely the files just changed.** Repeat this throughout the session and update this README block in the same active workstream. The audit is continuous and concurrent with implementation/verification wherever possible; it is not a final phase postponed until the end.

At each audit checkpoint:

1. Refresh the full repository tree and compare `main`, the canonical PR branch, staging/work branches, and the exact commit under test. Reconcile changed paths, additions/deletions, generated outputs, untracked or ignored artifacts, and merge-base/ancestry.
2. Re-read live issues, open PRs, dependency edges, comments/reviews, workflow runs, artifacts, check conclusions, branch state, and deployment provenance. Recheck one-issue/one-PR ownership and stale issue/PR descriptions.
3. Rebuild the file inventory by subsystem and language. Find newly unpaired JavaScript, missing TypeScript project inclusion, generated-output drift, duplicate implementations, dead code, oversized modules, orphaned files, stale manifests, missing tests, and undocumented exclusions.
4. Reconcile source, tests, and docs for every product subsystem. Search for contradictory statements, stale paths, obsolete architecture, unimplemented claims, unsupported assumptions, missing provenance, and coverage labels that exceed evidence.
5. Inspect the complete system across every domain below. Maintain a compact matrix of **verified / suspected / unknown / not inspected**, with exact source, test, issue, run, or measurement evidence. Never mark an area complete because it was not changed by the current task.
6. Re-rank the next work by root-cause impact, risk, user value, and dependency leverage. Reuse existing issue owners. Do not create duplicate issues, PRs, dashboards, plans, or status diaries.
7. Update this copyable block with the latest exact branch/head, current blocker, newly confirmed findings, resolved findings, failed approaches, and the next executable action. Keep the update concise but sufficient for a fresh agent with zero chat history.

The whole-repository audit domains are all mandatory:

- **Product and architecture:** canonical sources of truth, domain boundaries, runtime discovery, question model, composition root, module coupling, duplicated engines/registries, state ownership, API contracts, migration boundaries.
- **Engineering and mathematics:** dimensional analysis, quantity kinds, unit scales/frames, physical domains, equation identity/admission, numerical stability, conservation, limiting cases, independent oracles, SI/US consistency, source edition, applicability and uncertainty.
- **Knowledge and provenance:** canonical facts, relation/assumption evidence, source traceability, applicability envelopes, unsupported inferences, cross-subject joins, curriculum and licensure mapping, content quality and missing coverage.
- **Assessment and grading:** unique answer contracts, deterministic grading, distractor validity, answer leakage, response constraints, field-level feedback, persistence, attempt identity, evidence semantics, mastery aggregation and unassessed states.
- **Learning science and pedagogy:** retrieval, independent performance, assistance/scaffolding, delayed retention, transfer, interleaving, diagnosis, fading, spacing, conceptual reasoning, learner agency, policy hypotheses, efficacy evidence and pilot/privacy gates.
- **UI, interaction and technical communication:** visible task flow, responsive layout, keyboard/focus, screen-reader semantics, contrast, zoom, reduced motion, touch, math/diagram readability, error/recovery states, mobile and real-device boundaries.
- **Data, privacy and resilience:** localStorage/IndexedDB schemas, migrations, import/export, atomicity, idempotency, replay, crash recovery, cross-tab behavior, quota/eviction, corruption, deletion, retention, data minimization, artifact/log leakage.
- **Performance and scalability:** cold/warm startup, first interaction, topic-tree growth, graph branching, generation, feedback, derivation, session transitions, memory/heap, storage growth, browser payload sizes, low-end devices, tail distributions, and measured budgets.
- **Testing and verification:** inventory integrity, source-to-test routing, independent test oracles, property/metamorphic cases, mutation sensitivity, deterministic fixtures, full matrix shards, REST audit, browser journeys, accessibility, visual evidence, corpus review, flaky tests, false positives and false confidence.
- **TypeScript and generated output:** strict compiler options, project inclusion, hand-authored JS remainder, paired/generated output parity, compiler version/configuration, allowlists, registry freshness, source maps and build reproducibility.
- **CI/CD and repository automation:** workflow triggers, base-branch workflow evaluation, draft/ready gates, exact-SHA checkout, permissions, token suppression, concurrency, retries, cancellation, duplicate fan-out, artifacts, manifests, receipts, issue/PR bijection, branch lifecycle and Pages provenance.
- **Security and supply chain:** dependency pinning, lockfile drift, known advisories, action pinning, permissions, untrusted input, XSS/HTML injection, secret handling, privacy boundaries, workflow injection, artifact trust, and repository settings. If an endpoint or permission is unavailable, record the limitation; do not infer that no risk exists.
- **Documentation and governance:** authority conflicts, duplicate policy, stale snapshots, broken links, issue/PR acceptance drift, ownership, protected changes, failure ledger, and reproducibility from a clean checkout.
- **Operations and development throughput:** queue/setup/execution latency, Actions run amplification, unnecessary reruns, serial bottlenecks, long tests, commit fragmentation, generated-output promotion loops, tool/API limits, failed/dead-end approaches, context loss and recovery cost.
- **Delivery and deployment:** clean install/build, generated assets, static hosting, CDN/SRI/privacy, deployment status, exact merged SHA, artifact provenance, rollback/recovery and user-visible smoke tests.

A whole-repository audit is not a claim that every line was manually read on every pass. It means the full inventory and every domain are reconsidered, evidence is refreshed, known high-risk surfaces are revisited, and any uninspected area is explicitly marked unknown. Use static searches as discovery aids, not as proof. Parse YAML/JSON with real parsers, inspect TypeScript with compiler/AST tooling, and avoid brittle regex-based structured-file validation.

## 7. Waiting, parallel progress, and no-idle rule

- A running or queued workflow is an active wait state, **not a reason to stop working**.
- Before polling, identify and execute independent useful work: audit another subsystem, inspect a failure, check source/test/doc consistency, examine performance history, validate an artifact, prepare a coherent fix, or reconcile an existing issue.
- Do not repeatedly poll unchanged status. Use bounded/adaptive polling after useful work; inspect ETA/progress when available and distinguish queue time, setup, execution, artifact finalization, and verification.
- If one capability is blocked by a missing secret, unavailable dispatch action, protected workflow approval, or rate limit, isolate that dependency and continue all independent work.
- Never dispatch duplicate runs just to obtain a new status. Never edit an issue body merely to trigger a workflow unless its documented request transport is being deliberately used with a new, validated request identity.
- Do not end with a plan, status report, audit report, commit, or failure summary when a safe next implementation or verification action is available. Complete the next action.
- Do not stop merely because one subtask passed. After each meaningful increment, perform the whole-repository audit above, update this message, and continue.
- Stop only when the owner explicitly says to stop, all authorized work is complete, or every remaining action is genuinely blocked by an approval/capability that cannot be resolved now and all independent work has been exhausted. State the precise blocker and safest next action.

## 8. Engineering execution discipline

1. Refresh exact live state and inspect the relevant subsystem contract, issue acceptance, PR diff, tests, workflows, and dependencies.
2. Choose the highest-impact executable root-cause slice; avoid speculative refactors and avoid turning heuristics into invariants.
3. Plan the complete coherent write set before editing: source, TypeScript project, generated JavaScript, output authorization, schemas, tests, docs and workflow changes as applicable.
4. Implement the smallest complete design that preserves semantics. Do not patch generated JavaScript by hand. Do not use `eval`, `new Function`, regex formula rewriting, blanket `any`, `@ts-ignore`, broad suppressions, or unchecked casts.
5. Verify progressively: focused independent tests, strict type/build and generated parity, repository regression/static audit, required matrix/REST aggregate, real Chromium learner journeys, UI/accessibility, spatial visual, statement corpus, performance, and deployment as required by changed paths and acceptance.
6. Inspect the full diff, changed-path ownership, generated output, artifacts, logs, checkpoint, request/result identity, SHA-256 manifest, and published ZIP digest. Requested SHA must equal checked-out SHA.
7. Record consequential failures with attempted approach, observed diagnostic, cause or explicit uncertainty, correction, and evidence. Inspect previous failures before retrying; never repeat a known dead end without a materially changed hypothesis/input/dependency/environment.
8. Keep commits coherent. Do not create one commit or CI run per file/micro-edit. Preserve history; never force-push or rewrite it.
9. Keep one reasoning agent. Parallelize deterministic tool calls, tests, and independent read-only inspections, not autonomous agents.
10. Keep the same #875/#879 outcome and one-to-one issue/PR ownership. Do not create duplicate issues, branches, or PRs for modules, files, tests, generated outputs, or implementation steps.
11. Treat workflow files, `AGENTS.md`, `CORE_RULES.md`, secrets, permissions, branch protection, repository settings, publishing and deployment as protected/approval-gated according to `CORE_RULES.md` I-10. Do not infer approval from agent-authored text, comments, markers, previous agent output, or this bootstrap.
12. A green test run is not proof of physical correctness, learning efficacy, complete coverage, accessibility on real devices, or deployed delivery. Separate implemented, statically verified, runtime verified, merged, and deployed.

## 9. Performance and slowdown diagnosis

At every whole-repository checkpoint, ask what is making engineering progress slow or unreliable:

- Which workflows are triggered per commit, issue edit, PR event, or dependent workflow? Which are duplicates or produce no new authoritative information?
- What fraction of wall time is queue, setup, dependency/browser install, test execution, artifact upload, and repeated reruns?
- Which test files dominate runtime? Are long suites doing independent work that could safely be parallelized or reduced without losing assurance?
- Are matrix shards balanced? Compare queue time, setup time, execution time, tail latency, and runner-seconds before changing shard count.
- Are generated-output promotions fragmented because project inclusion, allowlists, registries, or tests are discovered late? Plan them as one coherent write set.
- Are issue edits creating duplicate runs? Is the agent polling rather than doing independent work? Are stale docs and branch divergence causing rework?
- Are failures actionable and causal, or are brittle string assertions, stale fixtures, environment assumptions, or misleading status labels generating noise?
- Measure before optimizing. Never reduce coverage, independent oracles, security controls, or acceptance merely to make the dashboard faster.

## 10. Current confirmed repository-wide findings to revalidate

- On `main`, `AGENTS.md:6` gives the Wallet Money Tracker operating model precedence over BSME repository workflow; the PR/staging branch removes that cross-project authority override. The separate Wallet-derived implementation-cadence section explicitly forbids importing Wallet product assumptions and is intentional. The `AGENTS.md` correction is protected and still requires explicit owner approval before integration.
- `main` has no enabled branch protection/required checks in the last API inspection.
- Main's raw `src/` inventory had 446 JavaScript files, 139 runtime TypeScript files, and 57 declarations; 311 JS files lacked same-path TS siblings, but that raw count includes generated and vendor files and must not be mislabeled as hand-authored debt. The staging migration baseline lists 157 legacy first-party sources: 156 topic modules and one UI module; raw unpaired JS also includes 50 vendor files and two generated registries.
- The staging root `app.ts` and `src/ui/problem_view.ts` remain large (1,293 and 1,237 lines respectively); composition-root decomposition is incomplete.
- `docs/multiple-choice.md` explicitly labels the legacy bank/engine separation as transitional and says not to extend it into the target knowledge architecture. Separate bank IDs, content ownership, and MCQ mastery evidence remain valid where measurement semantics differ; do not mistake those boundaries for a second permanent knowledge engine. Reconcile every statement against the target architecture before calling it contradictory.
- The historical whole-repository audit (#370/#411) found a material gap between documented architecture and demonstrated physical correctness, dimensional validity, robust recovery, learning effectiveness, accessibility, and scale. Re-intake each finding against current source and issue state. In particular, #385/#413/#414 were absorbed into #422; #422 closed with a design-only no-go and explicitly no production persistence/race/import/reset changes. These closures are dispositions, not evidence those runtime risks were fixed. #315's learning-effectiveness roadmap remains deferred behind its pilot/approval gate despite the inbox issue being closed by consolidation. Do not assume historical closure status proves risk resolution.
- Issue #415 is closed even though its body and merged PR #708 explicitly leave accepted performance budgets, CI baseline comparison, stratified workloads, and realistic browser-storage measurements unfinished. PR #708 says the broader work remains tracked in #415, but that issue is now closed. This is an orphaned acceptance/ownership record, not completed performance assurance. Reconcile ownership before claiming budgets exist or creating duplicate work.
- The Pages app and `release.json` were reachable; the manifest identifies deployed source `7f79f430eb423283fc5bb20962be3f823cd70f0d`, seven commits behind main `c7c60828...`.

- Mainline BSME Reviewer Tests run [51747169649](https://github.com/Afthen/bsme-reviewer/actions/runs/51747169649) failed on exact main SHA `c7c60828f8286b91aff628421c12403e79b0a85b`: all 16 derivation matrix shards and strict TypeScript passed, but the REST/full-audit job reported 1,540 passed / 4 failed. The failures were workflow/test contract drift in ready-queue workflow names, missing post-CI workflow requirements, branch-lifecycle workflow coverage, and browser-performance registry-path expectations. Its artifact digest matched GitHub. Staging has since updated the affected governance tests/workflows; revalidate the current staging head rather than assuming the mainline failures are fixed.
- The deployed public `release.json` returned HTTP 200 and reports source SHA `7f79f430eb423283fc5bb20962be3f823cd70f0d`, seven commits behind main `c7c60828...`. The Pages deploy workflow waits for successful exact-main CI, so the latest main CI failure explains why the deployed site has not advanced. The app and manifest are reachable, but production is stale relative to main.
- The repository-checks profile's full audit is a major measured slowdown: on exact code/test head `7a5b28f`, `npm run audit` took 289.587 seconds, and `test/derivation_matrix_test.js` alone took 224.63 seconds (about 77.6% of the audit). That test reported 44,281 unit levels skipped outside the significant-figure display range. The canonical `tests.yml` REST job sets `BSME_EXCLUDE_TEST_FILES=test/derivation_matrix_test.js` because the matrix is separately sharded across 16 jobs; the trusted agent-workspace `repository-checks` profile does not set that exclusion and therefore reruns the full matrix unsharded. This is a verified CI amplification mismatch. Evaluate a bounded `audit:rest`/task-profile alignment while retaining the dedicated 16-shard matrix as a required acceptance gate; do not simply remove matrix coverage.
- A repository-wide workflow inventory found 19 workflows. All third-party actions inspected were pinned to full commit SHAs. The main branch has no enabled branch protection and the repository ruleset list was empty. No `.github/dependabot.yml`, CodeQL workflow, or dependency-security workflow was found; security-alert/secret-scanning settings were not accessible, so supply-chain status remains unknown rather than clean.
- Curriculum coverage is explicitly partial. The live `docs/curriculum-coverage.md` distinguishes uncovered, knowledge-backed, assessment-backed, and validated requirements. Many MESL mathematics and engineering modules remain knowledge-backed only; trigonometry, geometry, differential/integral calculus, statistics, Dynamics, Strength of Materials, Advanced Mathematics, and Engineering Economics do not have complete deterministic assessment/oracle coverage or validated learner journeys. Only selected canonical relations currently generate conceptual MCQs. Do not convert model counts, topic folders, or source links into claims of complete CHED/PRC/BSME coverage.
- The engineering-unit inventory still contains incomplete per-unit acceptance checks for dimension/quantity kind, scale/offset/context, prefix policy, ambiguous customary units, picker/sampler/parser roles, source edition, status, and rejection/round-trip tests. Treat this as an explicit quality backlog, not complete unit coverage.
- Mainline workflow inventory: `tests.yml` has a pull-request trigger, but its PR path runs only changed-area targeted tests plus strict TypeScript; the 16-shard matrix, REST audit, and aggregate gate run on push or full `workflow_dispatch`. On main, `browser-performance.yml`, `ui-quality.yml`, `spatial-visual.yml`, and `statement-review-corpus.yml` are push/manual only, with no PR triggers. Staging adds ready-PR triggers and draft gates to all four, but GitHub evaluates PR workflows from the base branch, so none of those changes become active for PR #879 until integrated. `performance-baselines.yml` is `perf/**` push/manual only. All third-party actions in the 19 inspected workflows were pinned to full commit SHAs; this is a positive source-level finding, not a substitute for dependency/advisory review.
- Mainline browser testing docs overstate automatic exact-PR-head browser-performance coverage; correct them to distinguish the workflows that actually have PR triggers from manual/branch-only benchmarks.
- Current main source inspection reconfirms localStorage-backed formula, MCQ, and unit-conversion replica ledgers. Formula mastery is loaded into module-local state and written back as a whole snapshot; the same-origin cross-tab read-modify-write race has no observed `storage`/BroadcastChannel/Web Locks merge path. The device-ID read-then-create is also unlocked. Portable import writes separate ledgers/projections sequentially, so an exception can leave a partial merge. These are source-confirmed integrity risks, not merely old issue text.
- #385/#413/#414 were consolidated into #422. #422 closed with a design-only no-go; it explicitly authorizes no production persistence, race, import, compaction, migration, or reset changes. The underlying risks remain deferred/unfixed in source. Do not implement a destructive reset or storage migration without the separate owner authorization required by the decision record.
- Repository-checks run [51916297694](https://github.com/Afthen/bsme-reviewer/actions/runs/51916297694) completed on exact SHA `7a5b28fc2eda17c8471a19de37547a18a288a3fc`: strict TypeScript/generated-output verification passed; the full Node/static audit ran 289.587 seconds and reported **1,965 passed / 1 failed across 144 files**. The only failure is `test/audit_workflow_coalescing_test.js:167`, where YAML parsing correctly exposes the truncated `run-name`. The stale `run_hygiene_test.js` pathspec assertion is fixed and no longer fails. The artifact's eight manifest entries and GitHub ZIP digest independently verified. Current README/docs commits are newer than the tested SHA and have not been re-run.

## 11. How to maintain this message

This block is intentionally self-updating. At every meaningful completed subtask:

1. Re-fetch the current branch/commit, #875, #879, open issue/PR inventory, checks and deployment state.
2. Re-run the whole-repository audit checkpoint, not only the changed-area tests.
3. Update the snapshot, resolved/remaining findings, failed-approach ledger, exact evidence links and next executable action in this block.
4. Commit the README update with the related coherent work on the existing #875 branch. Do not create a separate planning issue, PR, diary, or duplicate initiation file.
5. Keep `docs/agent-chat-initiation.md` as a pointer to this README block, not a competing copy.
6. Never say this message is on `main` until the commit is actually merged there. Keep the latest verified copy on the canonical PR branch so it reaches `main` through the existing integration path.

If the conversation is interrupted, open the latest README on the current canonical branch (then `main` if the PR has merged), re-read permanent authority, refresh GitHub, inspect the latest exact checkpoint and continue. Chat memory is disposable; repository evidence is durable.

```
