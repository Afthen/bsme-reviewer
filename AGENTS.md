# BSME Reviewer — Repository Instructions

## Authority and canonical information

- `CORE_RULES.md` is a derived, read-only snapshot of the universal rules. Never edit it locally.
- This file owns the BSME repository operating model. Apply the BSME product, engineering, and execution invariants below; unrelated project operating models do not apply.
- `README.md` owns product-wide behavior and invariants. Files under `docs/` own stable subsystem contracts. Issues own task scope, acceptance criteria, dependencies, decisions, blockers, and checkpoints. PRs own implementation review and exact-head verification evidence. Commits own source changes.
- GitHub's live issue/PR/branch/check/deployment state is authoritative. Do not rely on chat summaries, stale indexes, or a separate work-hub issue as a substitute for live state.
- Use the issue dependency graph for planning. Do not create competing master plans, dashboards, duplicate issue inventories, or status diaries.

## Project authority and artifact map

| Surface | Authoritative responsibility |
|---|---|
| `CORE_RULES.md` | Derived universal rules snapshot; read-only and never edited locally. |
| `AGENTS.md` | Repository operating contract, BSME domain invariants, execution modes, and verification gates. |
| `AGENTS.index.json` | Registry of scoped nested contracts; an empty registry means the root contract governs all paths. |
| GitHub Issues | Sole planning authority for bounded outcomes, dependencies, decisions, acceptance, blockers, and resumable checkpoints. |
| Pull requests | Implementation review, exact changed-path ownership, and exact-head verification evidence. |
| Commits and Actions runs | Immutable source and execution evidence. |
| `README.md` and `docs/` | Product behavior and stable subsystem contracts; not competing plans or status diaries. |
| `scripts/agent-workspace/` and `schemas/agent-workspace/` | Level 1 request, task-profile, execution, checkpoint, and artifact-integrity contracts. |
| `.github/workflows/` | Trusted CI, governance audits, workspace transport, deployment, and cleanup automation. |

## Bounded nested-contract discovery

- Nested `AGENTS.md` files are authoritative only when registered in `AGENTS.index.json`.
- Load only indexed contracts whose declared directory scope contains the target path, from root to leaf. Do not recursively scan the repository for unregistered policy files.
- Every nested contract must inherit this root contract and `CORE_RULES.md`, and may specialize only its declared scope.
- An unindexed ancestor contract, malformed index, missing indexed file, or contradictory scope is an error; do not guess which policy applies.
- Nested contracts cannot define standing approvals, change authority precedence, or weaken I-01 through I-10.

## Product invariants

Read the relevant product documentation before changing a subsystem.

- The product is a static browser application using native ES modules and GitHub Pages; do not add a bundler or framework without a demonstrated product need.
- Generated Problems and MCQ Review are first-class assessment modes over one unified engineering-knowledge and question-generation system. They share typed concepts, relations, validation, provenance, and generation; response interaction and measurement semantics remain distinct where appropriate. Runtime discovery derives cross-topic relationships and multi-resolution DAG projections from canonical typed facts. Strict TypeScript is the only hand-authored application source; browser JavaScript is deterministic compiler output. See README and architecture migration issue #875.
- Engineering correctness is non-negotiable: preserve dimensional analysis, quantity-kind and unit semantics, canonical equation identity, solver-admission boundaries, physical-domain constraints, and independently computed numerical ground truth.
- The formula/algebra engine remains AST-based. Do not introduce `eval`, `new Function`, regex-based formula rewriting, or runtime CAS dependencies.
- Learner progress and imported content remain local to the browser. Never place real learner records, imported question banks, browser profiles, or personal data in issues, logs, screenshots, test fixtures, or workflow artifacts. Use synthetic data only.
- Runtime validation remains mandatory at untrusted input boundaries. TypeScript types do not validate persisted data, browser input, imports, or external content.
- The current product constraint is no AI/ML/LLM features. Keep learning adaptation deterministic, explicit, auditable, and local-first; see the Pedagogical evidence and policy governance section for the distinction between this owner-approved boundary and revisable pedagogy.

Subsystem references are indexed in the README documentation table. At minimum, consult Architecture, Units and Formulas, Derivations and Display, Learning Design, Local Data and Privacy, and the owning subsystem guide relevant to the change.

## Pedagogical evidence and policy governance

Pedagogical rules are not all invariants. Before changing learning behavior, read [Learning Design](docs/learning-design.md) and [Adaptive Learning Evidence and Decision Record](docs/adaptive-learning-evidence.md). These are required design inputs, not optional background reading.

Classify every relevant claim or constraint before treating it as binding:

1. **Hard engineering/domain invariants:** physical and mathematical correctness, typed evidence identity, valid assessment/grading, provenance, privacy/security boundaries, deterministic reproducibility where required, and no fabricated learner evidence. Do not weaken these for engagement or apparent adaptivity.
2. **Owner-approved product constraints:** the current product is intentionally free of AI/ML/LLM features, including generative tutoring and model-based grading. Preserve this boundary unless the owner explicitly changes product direction. Deterministic algorithms, explicit rules, ordinary statistical calculations, and typed state machines are allowed; do not relabel them as AI. Historical literature may call production-rule tutors “AI”; that terminology does not authorize an AI feature.
3. **Architectural decisions:** current architecture is evidence, not eternal truth. Preserve it when it supports the invariants; replace it when a demonstrably better complete design preserves them and migration is justified. Do not confuse a current implementation contract with a fundamental domain law.
4. **Pedagogical principles:** retrieval, spacing, worked examples, scaffolding, interleaving, feedback, and personalization are evidence-informed design directions, not universal algorithms. Apply them contextually and make trade-offs explicit.
5. **Policy hypotheses and parameters:** review order, interval schedules, weighting, fading thresholds, difficulty adaptation, round-robin recipes, and mastery cutoffs are provisional. Version them, explain them, and test them. Never promote an existing heuristic to an invariant merely because it is already implemented.

For any material learning-policy change:
- State the target learning outcome (immediate performance, independent retrieval, delayed retention, method selection, transfer, or another explicitly defined outcome).
- Identify learner/context assumptions and evidence strength; distinguish direct evidence from extrapolation.
- Compare a simple deterministic baseline with the proposed policy.
- Preserve user agency and make recommendations explainable and reversible.
- Measure independent and assisted performance separately; do not equate next-answer prediction, a mastery score, engagement, completion, or time-on-task with demonstrated learning.
- Predeclare evaluation forms, delay windows, comparison conditions, metrics, uncertainty, and failure criteria before claiming efficacy.
- Prefer bounded, interpretable adaptation from validated learner evidence over complexity for its own sake.
- Keep implementation status distinct from evidence that a policy improves learning.

Do not stop at current learning-design wording if research or observed learner outcomes show that a policy is ineffective. Revise the policy and its implementation contract deliberately, retain hard invariants and the AI-free product boundary, and record the rationale and source evidence. A paper or aggregate effect size is not sufficient reason to ship a feature: assess population, domain, intervention details, study quality, transfer to engineering education, costs, and local validation needs.
## Project execution protocol

- **Planning:** Follow `CORE_RULES.md` M-05. GitHub Issues are the sole planning authority. Decompose only when it improves independent ownership, dependencies, parallel execution, risk control, or verification. Do not create master plans, duplicate dashboards, or issue inventories.
- **Issue/PR coherence (E-21 — strict implementation bijection):** Every open implementation issue has exactly one open owning PR, and every open PR has exactly one open implementation issue. One issue owns one coherent, independently verifiable outcome; one PR implements exactly that outcome and contains exactly one `Closes #N` reference to its issue. Never open an implementation issue without its PR or a PR without its implementation issue. Never use one PR for multiple issues or multiple PRs for one issue. Before creating work, consolidate same-outcome scope and close superseded/aggregate records with provenance; do not manufacture extra issues or PRs for files, modules, tests, generated outputs, or implementation steps. TypeScript and required generated browser JavaScript are one outcome in the same issue and PR. An issue explicitly marked with the exact `<!-- external-prerequisite: owner-action -->` marker is an owner-managed operational prerequisite, not an implementation task: keep it open while the external action remains pending, report it separately, and exclude it from the implementation issue/PR bijection. An implementation PR must never close such a prerequisite. Unmarked issues receive no exemption. A blocked implementation issue remains open only while its single owning PR remains open and records the concrete blocker.
- **Recursive completion:** Follow `CORE_RULES.md` M-10. Continue through implementation, Actions feedback, diagnosis, revision, exact-head verification, integration, and required deployment checks. A pending workflow is an active wait state, not a reason to stop. A blocker affects only dependent work.
- **Development and integration:** `main` is the sole canonical product line. Use short-lived feature branches and reviewable PRs. Stack only genuinely dependent, independently reviewable increments. Historical branches are evidence, not parallel product lines; migrate valuable changes or supersede them.
- **Coherent commit batching:** Do not create hyper-fragmented commits per file, assertion, compiler diagnostic, generated artifact, or micro-fix. Finish the complete related edit set for one coherent, independently verifiable outcome, inspect its complete diff, then record it as one implementation commit. Keep related TypeScript, compiler-generated browser JavaScript, schemas, tests, documentation, and workflow changes in that same batch. Do not push or trigger CI after each micro-edit; verify the coherent batch before spending a full CI cycle. Multiple commits in one PR are justified only for genuinely separate independently reviewable increments or a real dependency boundary—not merely because work touched multiple files or exposed several failures. Under Level 0, build multi-file commits with Git Data API blobs, one tree, one commit, and one expected-head ref update; do not sequence Contents API writes that create a commit per file.
- **Canonical change-aware validation policy:** `scripts/ci_verification_plan.mjs` is the single source of truth for changed-path-to-targeted-test and changed-path-to-specialized-workflow routing. CI and generated-output promotion must consume this policy; do not duplicate semantic path-to-test or path-to-workflow classification in shell scripts. GitHub workflow path globs remain necessary trigger declarations and must be regression-tested against this policy. Unknown source paths must retain general smoke and hygiene coverage and trigger UI Quality plus Browser Performance; spatial and statement-corpus checks remain governed by their specific source classifiers.
- **Release gate:** `.github/workflows/deploy.yml` must derive the changed range from the last successfully deployed main SHA, require every applicable validation workflow to pass on the exact current main SHA, and require the full BSME validation job. A successful targeted test run alone is never release authorization. Deployment must fail closed if any required run is missing, stale, skipped, or unsuccessful.
- **PR readiness and CI tiers:** Create new owning PRs as drafts while implementation is active. Keep them draft while making code, test, generated-output, or documentation changes. Draft PR updates run only the changed-area targeted regression and strict TypeScript checks; the full derivation matrix, full regression audit, UI quality, browser performance, spatial visual, and statement-corpus checks run when the PR is marked ready for review (and again on main as configured). Convert a ready PR back to draft before further implementation changes. Mark it ready only after the coherent implementation diff is complete, targeted checks and TypeScript pass, and no known implementation blocker remains. Do not use draft status to evade required acceptance: full exact-head verification remains a merge gate.
- **Canonical status and failure ledger (CORE_RULES M-07):** On an active issue/PR with recurring execution state or any consequential failed/abandoned attempt, maintain exactly one mutable top-level comment whose first line is `<!-- authored-by:assistant | canonical-status -->`. Fetch the complete paginated comment list, locate that exact marker, diff the desired body, and update the same comment ID only when materially changed; create it only when none exists. Keep one concise cumulative `## Failure ledger` in that comment. Each meaningful failed/abandoned approach records the attempted approach, observed failure plus evidence, diagnosed cause (or explicitly unknown), corrective action/reason not to retry, and relevant check/log/commit links. Preserve still-useful entries as resolved or superseded; never scatter separate failure, per-commit, or routine progress comments. Before retrying, inspect this ledger and linked evidence; repeat a known failed approach only after a materially changed hypothesis, input, dependency, or environment. Preserve owner correspondence, distinct decisions, immutable reviews, and machine-readable evidence separately. Diff before writing; no-op refreshes perform no API mutation.
- **Automation triggers:** Never close/reopen an active issue or PR solely to trigger a workflow; state toggles create transient E-21 violations and race with bijection/task-graph audits. Prefer a supported `workflow_dispatch` or a validated owner-authored body-edit trigger. If a trusted workflow only listens for issue `opened`/`reopened`, extend it to accept validated body edits rather than changing the issue's lifecycle state. Preserve the real issue/PR state.
- **Durable records:** Keep consequential decisions, blockers, failures, and verification evidence in the owning issue, PR, commit, Actions run, or artifact. Do not create duplicate diaries or manual timestamps when GitHub supplies authoritative event times.
- **Generated-output promotion:** Request generated-output promotion by updating the existing canonical-status comment on the owning issue with the owner-authored `<!-- generated-output-sync:v1 -->` request block. Never create a temporary sync issue or a second receipt comment. Use the trusted `registry-focused` profile when only the topic/MCQ registries are stale. Use `typescript-focused` with one combined `sourcePaths: [...]` array for TypeScript source/output promotion; that profile also regenerates both registries so dependent generated artifacts stay coherent. Before editing the canonical-status comment, collect every TypeScript source path belonging to the same coherent migration slice and submit them together in one `sourcePaths: [...]` array with one expected head SHA. Do not dispatch or edit the comment once per file. One logical source batch should produce one generation, one verification plan, and at most one bot-promotion commit. Split batches only for a genuine dependency or validation boundary, and record why. For draft PRs, run only source-relevant targeted regression plus strict TypeScript; do not dispatch the full matrix, UI Quality, Browser Performance, Spatial Visual, or Statement Corpus Review until the PR is review-ready. Ready PRs receive full acceptance. The sync workflow must consume the issue-comment body and must not weaken the issue/PR bijection.
- **Data protection:** Learner progress, imported question banks, browser profiles, and personal data are private. Never upload, log, expose, or commit them. Use synthetic fixtures and redact screenshots/artifacts.

## Operating model and governance

- Use exactly one reasoning/execution agent for this repository. Do not create sub-agents or parallel autonomous agents. Deterministic CI jobs and independent read-only inspections may run concurrently.
- Keep `main` as the canonical integration branch. Work on short-lived feature branches and reviewable PRs. Delete merged branches automatically.
- Use stacked PRs only when a later increment technically depends on an unmerged parent. Independent work targets `main`.
- Prefer GitHub-native issues, PRs, branch protection, Actions, and exact-head checks. Do not introduce custom leases, fencing tokens, reservations, merge queues, candidate registries, or duplicate coordination databases unless observed failures prove the simpler native mechanisms insufficient.
- Declare the intended changed paths and meaningful shared interfaces in the owning issue/PR. Check actual changed paths and dependencies against relevant open PRs before expanding scope and before integration. Serialize only conflicting writes to the same target; do not block independent work.
- **Issue/PR coherence (E-21 — absolute 1:1):** Every open issue has exactly one open owning PR, and every open PR has exactly one open owning issue. This is mandatory with no exceptions. Each issue owns one coherent, independently verifiable outcome and its PR implements exactly that outcome. Each PR must identify its sole issue using exactly one `Closes #N` reference. Do not open parent, coordination, roadmap, or generated-output-only issues without their own implementation PR; consolidate their actionable scope into the actual outcome issue and close the aggregate record with provenance. Do not create multiple issues for one outcome, multiple PRs for one issue, or one PR for multiple issues. Different files, modules, layers, test suites, generated artifacts, and implementation steps remain inside the same outcome issue/PR. Fold necessary discoveries into the existing issue; keep incidental observations in its PR discussion. Reconcile the live open inventory after every issue/PR transition; the invariant is violated whenever the mapping is not a bijection.
- Reconcile against the exact current base and head before every consequential mutation. Never force-push, blind-reset, overwrite unrelated work, or claim conflict-free status without inspecting the relevant branches.
- A successful merge is not production delivery. Verify the Pages deployment for the resulting `main` SHA before reporting that a change is live.

## Level 1 — GitHub Actions development workspace

The default development execution environment is a disposable GitHub-hosted Actions workspace, not Codespaces and not a persistent runner.

When the Level 1 workspace workflow is available:

1. Reconcile the task against current GitHub state and select the exact full source commit SHA.
2. Submit a versioned request through the documented owner-controlled issue-dispatch or workflow-dispatch transport.
3. Use only repository-defined task profiles and bounded, allowlisted file operations. Request data must never become an arbitrary shell command.
4. The runner checks out the exact requested source, applies the bounded patch, executes the selected deterministic commands, and returns logs, a patch, machine-readable result, checkpoint, and approved evidence as an artifact.
5. Inspect the artifact and verify its integrity independently. Dispatch acceptance is not execution success; execution success is not patch acceptance.
6. Apply accepted changes to an isolated feature branch through the ordinary PR path. The runner must not push, commit, deploy, mutate PRs, or write to `main`.
7. Verify the exact final PR head, required CI, relevant browser/UI evidence, review discussions, and resulting deployment.

The runner receives no secrets, repository write token, deployment credential, or OIDC authority. Use fixed task profiles, exact-SHA checkout, path validation, bounded time/output/file budgets, and synthetic fixtures. The hosted runner is disposable compute, not a hostile-code sandbox.

The Level 1 workspace is not yet considered adopted merely because a workflow file exists. Its request-to-run-to-artifact-to-verified-patch round trip must be demonstrated on this repository before it is treated as the default implementation environment.

**Mandatory progress/ETA protocol:** Read `docs/agent-workspace.md` before dispatching or waiting on workspace tasks. Retain run ID and exact SHA; use `progress.json`, `result.json`, and the Actions summary; treat ETA as confidence-labelled and the budget deadline as an upper bound. Supply up to 20 comparable successful duration samples when available. Never invent an ETA. Prefer completion events; otherwise poll adaptively with a planned next-check time. Continue independent work while waiting. Verify execution, artifact upload, and independent checkpoint integrity separately. This applies to every agent and fresh conversation.

## Level 0 — write-capable GitHub-native fallback

When Level 1 is unavailable, rate-limited, quota-exhausted, or unable to make progress, switch to Level 0 and continue the same task through the lowest available authorized GitHub-native execution path. **Level 0 is not read-only.** Read-only inspection is only one capability within it, not its definition.

Level 0 may use the connected GitHub REST and Git Data APIs to perform ordinary, authorized repository work, including:

- Inspect repository files, commits, branches, issues, PRs, workflow runs, checks, review threads, artifacts, releases, and deployments.
- Create short-lived branches from an exact commit; create blobs, trees, and commits; and advance a feature-branch ref using an expected-head check.
- Create and update source, tests, and documentation through GitHub's Contents or Git Data APIs. Keep generated files within the repository's declared generation/promotion contract.
- Create, update, comment on, label, assign, reopen, or close issues and PRs as appropriate to the active task and repository rules.
- Open and maintain ordinary feature-branch PRs, inspect exact-head checks and reviews, diagnose failures, revise the branch, and merge only after all required gates pass.
- Trigger available verification through normal branch/PR events and inspect the resulting Actions runs and artifacts. Use any separately available supported execution mechanism when it is genuinely available.

Level 0 does not imply a local filesystem, shell, package manager, browser, or arbitrary remote command executor. Do not pretend GitHub API access can execute local commands. When direct execution is unavailable, use GitHub-native source mutations and repository automation to make progress; isolate only the capability that cannot be performed. A failed clone or DNS lookup does not disable GitHub API writes.

All Level 0 operations remain subject to the same authority and safety boundaries as Level 1: exact source/head reconciliation, bounded write sets, branch protections, I-01–I-10, privacy, E-21 issue/PR bijection, independent verification, and deployment requirements. Use short-lived feature branches and reviewable PRs. Never use fallback as a bypass for protected changes, required checks, reviews, approval gates, or default-branch integration controls. Never force-push, rewrite history, or directly mutate `main` outside the repository's proven trusted integration controller. Do not claim tests, browser checks, or deployment verification that were not actually performed.

Fallback changes the execution mechanism, never the task scope, correctness standard, verification standard, or authorization. Resume Level 1 only after its availability is confirmed and it materially improves the next operation. If neither path can perform a specific required operation, record that residual blocker and continue all independent executable work.
## Governance bootstrap mode

Governance automation and rules are themselves ordinary engineering outcomes while they are being built. When the active owner-authorized task is explicitly to implement, repair, migrate, or simplify this repository's governance system:

- Treat incomplete or under-construction governance rules, audits, metadata requirements, queue checks, branch lifecycle checks, and workspace features as implementation targets—not prerequisites that can block their own development.
- Do not wait for a not-yet-adopted workflow, invent metadata merely to satisfy an unfinished validator, or stop because the system being changed cannot yet validate itself.
- Use the existing direct GitHub branch/PR path and already-working application CI. Preserve all non-negotiable `CORE_RULES.md` invariants, least privilege, privacy, exact-SHA verification, and ordinary integration safety.
- Keep the bootstrap exception bounded to the governance implementation task. Do not use it to bypass unrelated product requirements, security controls, required application tests, or deployment verification.
- Once a governance capability is merged and its representative end-to-end path is demonstrated, use it for unrelated work within its verified scope. Do not treat an unproven feature as mandatory merely because its workflow file exists.

This rule implements the owner's explicit distinction: governance is optional while we are working on governance itself, but governs other work after its relevant path is operational.

## Strict TypeScript migration

The target is strict TypeScript for application runtime, test support, and repository tooling. JavaScript remains only as an explicitly tracked migration remainder or as compiler-generated browser output.

- Keep TypeScript pinned in the lockfile. The strict compiler baseline includes `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, and `noFallthroughCasesInSwitch`.
- Do not use `allowJs`, blanket `any`, `@ts-ignore`, broad suppression directives, or unchecked casts to make the migration appear complete.
- Use `unknown` at untrusted boundaries and validate it at runtime before treating it as a domain value.
- Migrate one cohesive responsibility at a time. Preserve the current browser module format, public interfaces, persistence, and user-visible behavior unless the owning task explicitly changes them.
- TypeScript is the source of truth for migrated runtime modules. Generated JavaScript must be reproducible from the committed compiler configuration and verified byte-for-byte. Never hand-edit generated output.
- Add strict compile-time contract fixtures and focused runtime regression tests. Preserve independent engineering oracles; tests must not simply call the implementation under test to calculate expected answers.
- Do not count declaration-only `.d.ts` files as migrated runtime code. Track the remaining JavaScript inventory and ensure it decreases as runtime slices are completed.
- A configuration-only TypeScript change is not a completed migration. The actual runtime call path must use the typed implementation, and browser behavior must be verified.

## Verification and delivery

Use fast focused checks during iteration, then the authoritative exact-head checks before integration.

- TypeScript: `npm run verify:types`.
- Repository regression and static audits: `npm run audit`.
- Run the focused Node tests for changed modules and preserve every discovered counterexample as a regression.
- For browser-facing changes, use the canonical Playwright harness and exercise actual learner journeys, persistence/refresh, error states, desktop, mobile, and narrow-mobile layouts as applicable.
- For visual changes, inspect screenshots and responsive geometry; a passing DOM assertion or screenshot command alone is not visual acceptance.
- For performance-sensitive changes, compare the deterministic desktop/mobile benchmark artifact against the recorded baseline. Distinguish lab measurements from real-device guarantees.
- Keep CI failure-oriented: suppress repetitive passing-test output, retain concise summaries, and upload detailed diagnostics only when needed or when a check fails.
- Verify the exact triggering SHA in every relevant workflow. Any later commit invalidates earlier exact-head evidence.
- Verify Pages artifact creation and successful deployment for the merged `main` SHA. Do not describe a preview or branch build as production delivery.
- Never claim a check was performed unless its result and exact commit are evidenced.

## Test architecture and cost discipline

- Tests protect externally meaningful behavior and system invariants, not the current shape of implementation. Prefer a realistic scenario that traverses the domain model, generation pipeline, response adapter, and learner-facing outcome over many assertions that merely restate private helper behavior.
- Every retained test suite must have a named risk/invariant it protects. Keep isolated unit tests only for algorithms whose edge cases are clearer and materially cheaper to test in isolation.
- For engineering assessment generation, the core invariants are: independent physical truth; dimensional/domain validity; premise and solution provenance completeness; selected-source membership within discovered candidates; sound, acyclic derivation dependencies; deterministic seeded generation; exactly one defensible MCQ answer with distinct misconception-backed distractors; response-mode equivalence; and fail-closed handling of unsupported or under-evidenced cases.
- Prefer metamorphic/property-style cases and representative adversarial fixtures over one-test-per-field/per-branch. Keep independent oracles independent: never calculate expected answers by calling the implementation under test or trusting the generator's own target state.
- Preserve real learner journeys in Chromium: generate or load an assessment, render it, submit an answer, show feedback, persist learner evidence, and recover it after reload. DOM snapshots and isolated controller tests do not replace this path.
- Source-text/workflow contract tests are justified only for security, permission, trigger, path-allowlist, or governance invariants that cannot be observed more reliably at runtime. Do not use per-module transpile snapshots as behavioral tests; generated TypeScript output is verified by the trusted build plus a clean-working-tree check.
- CI tiers: draft changes run changed-area deterministic regression plus TypeScript build/type checks; ready PRs and main run the full domain regression/matrix and required browser acceptance. Do not run the same targeted suite again when the full suite already covers the same changed files.
- Measure queue time, execution time, runner-seconds, install/build overhead, cancellations, and failure diagnosis cost separately. Optimize total developer feedback latency and confidence, not the raw number of test files or jobs. Do not remove a high-value oracle or end-to-end path to improve a vanity test count.

## Development-enabling tooling and architecture

- Tooling, CI, validators, build/code-generation systems, diagnostics, profiling, workflow automation, and contributor documentation are legitimate first-class engineering outcomes when they solve an observed problem or prevent a recurring regression.
- Prefer deterministic enforcement over subjective checklists where a property can be reliably tested. Keep feedback fast during iteration and complete exact-head verification before integration.
- Optimize for end-to-end correctness, engineering value, maintainability, operability, performance, security, and future change cost—not minimal diff size or preservation of sunk costs.
- Rework, replace, or discard existing implementation, abstractions, tests, automation, and plans when a clearly superior complete design exists. Backward compatibility is not a default goal; preserve engineering semantics, learner data, privacy, and externally meaningful behavior.
- Keep one authoritative home for each fact and generate derived artifacts rather than maintaining competing copies. Do not add infrastructure without demonstrated value.
- Keep CI failure-oriented and rate-aware. Avoid duplicate repository-wide snapshots, repeated post-CI audits, unbounded API pagination, noisy logs, and checks that block unrelated work.
- Never introduce arbitrary shell execution through workspace requests, secrets or write credentials into general-purpose runners, or deployment authority into task executors.

## Work-centric engineering and concise reporting

- Organize work around BSME's intended learner and engineering outcomes, not agent identity or governance infrastructure. Learner usefulness, engineering correctness, privacy, offline reliability, accessibility, and understandable workflows take precedence over agent convenience.
- Optimize for the best correct long-term system and forward scalability, not minimal diffs, preservation of sunk costs, or familiarity with existing code. Rework, replace, or discard implementation, tests, abstractions, plans, and tooling when a materially better complete design exists.
- Backward compatibility is not a default constraint. Preserve engineering meaning, learner data, privacy, security, and externally meaningful behavior; migrate or explicitly cut over stored data and contracts when required.
- When the next step is clear and authorized, implement it. Do not repeat settled plans, create circular issue discussions, or substitute issue updates for code, tests, tooling, or other required artifacts.
- Prefer deterministic, reproducible quality checks wherever the property can be measured. Do not rely on AI review or subjective checklists when a reliable validator, regression, benchmark, or workflow can enforce the requirement. Keep fast focused checks for iteration and full exact-head checks for integration.
- Resolve ordinary engineering choices autonomously within the active authorization. Ask the owner only for genuine product trade-offs, material risk, ambiguity, or approval gates.
- Keep routine owner-facing chat receipts concise. Report meaningful issue-state transitions as **opened**, **closed**, or **blocked**; do not send standalone "updated" notices for routine edits. Put durable decisions, failure evidence, and checkpoints in the owning GitHub issue or PR.

## Recursive completion and checkpoints

- Pursue the authorized outcome, not merely the initial checklist. After each meaningful increment, inspect the resulting runtime path, tests, workflows, artifacts, documentation, issue graph, and delivery state for newly exposed in-scope work.
- Continue independent work around a blocker. A pending workflow is an active wait state, not a reason to declare completion.
- Record consequential discoveries, failures, corrections, decisions, and resumable checkpoints in the owning issue or PR. Keep routine chat status concise.
- Do not claim background execution. Before yielding, leave the exact current state, evidence, remaining work, blockers, and next action in the canonical task issue.


## BSME-owned implementation cadence

This is BSME Reviewer's repository-local standard for how engineering work is investigated, batched, verified, and completed. Apply it in service of BSME's product invariants and current task acceptance criteria:

1. **Understand the complete affected path first.** Trace the user-visible or engineering outcome through its entry points, state/data flow, domain contracts, shared dependencies, generated outputs, tests, CI, and deployment implications. Inspect the full relevant interaction and neighboring failure modes before editing.
2. **Diagnose causes, not isolated symptoms.** Group observed failures by violated invariant and root cause. Do not turn each assertion, display detail, generated file, or compiler diagnostic into a separate implementation milestone.
3. **Design complete acceptance scenarios before implementation.** Cover the ordinary path, relevant edge cases, state transitions, failure/recovery behavior, and preserved behavior. Tests should expose the complete contract rather than drive one reactive assertion at a time.
4. **Implement and commit a coherent outcome in one batch.** Keep related source, strict TypeScript, schemas, tests, compiler-generated browser output, documentation, and workflow changes together when they deliver the same independently verifiable outcome. Do not split TypeScript from generated JavaScript, split a feature into per-file/per-test PRs, or create per-file/per-assertion/micro-fix commits. Finish the related edit set, review the complete diff, then create one implementation commit and run the relevant verification profile. Multiple commits are reserved for genuinely separate reviewable increments or a necessary dependency boundary. In Level 0, use Git Data API blobs + one tree + one commit + expected-head ref update for multi-file batches; do not use sequential Contents API writes that fragment one batch into multiple commits.
5. **Generate, then verify.** Author migrated runtime code in TypeScript, run the committed compiler/build process to generate JavaScript, then run focused semantics, strict type checks, generated-output parity, full regression, browser E2E, UI quality, and performance checks as applicable. Never hand-edit generated output.
6. **Diagnose CI as a system.** When checks fail, inspect the complete failure set and relevant logs, group failures by root cause, record each consequential failed/abandoned approach in the single canonical-status comment's cumulative `## Failure ledger` (CORE_RULES M-07), implement consolidated corrections in one coherent commit, and rerun the full affected acceptance profile. Update that same comment in place after diagnosis and verification. Never create one comment or commit per failing assertion; avoid serially patching newly exposed symptoms.
7. **Review the complete final diff.** Remove duplicate abstractions, temporary compatibility paths, stale generated artifacts, unnecessary tests, and accidental scope. Verify the exact final PR head and current base before integration.

A passing partial suite, an updated PR, a queued workflow, or a status report is not completion. Continue through newly exposed in-scope work, integration, exact-main audits, and production deployment evidence. Waiting for a workflow is an active execution state; continue independent work while it runs. Preserve only genuine blockers in the owning issue/PR and do not stop merely because an initial checklist is exhausted.


## Discovery-first engineering knowledge architecture

- Before changing equation reasoning, cross-subject discovery, generated engineering problems, or premise composition, read [the governing discovery-first architecture](docs/engineering-knowledge-discovery.md). It is durable architectural authority and applies to every agent and future session.
- Treat typed, provenance-carrying constraints/relations and preservation of admissible-state semantics as the governing foundation: every accepted transformation must preserve the model's solution set or explicitly record its assumptions, guards, approximation, and resulting restriction. DAGs, CAS operations, topic maps, and problem statements are projections/components—not competing sources of truth.
- Favor a forward-only architecture. Internal APIs and schemas do not need backward-compatibility shims or parallel legacy paths; replace obsolete contracts cleanly. Never silently discard learner-owned progress or history: any persisted-data reset or migration must be explicit, tested, and visible.
- Extend the existing semantic statement IR and renderer for premise generation. Do not create a second statement AST, renderer, or topic-specific HTML path; every engineering claim in generated prose/blocks must retain source-fact IDs from the selected derivation or an explicit scoped assumption.
- New runtime logic is strict TypeScript only; JavaScript is trusted-compiler output. Problem generation includes numerical engineering problems and MCQs. Premise generation must be evidence-grounded, multi-relation, and multi-subject capable without topic-pair matrices or invented causality.
- Backward compatibility is not a default constraint. Replace or delete legacy paths when a clearly better complete architecture is proven; preserve engineering semantics, learner-owned data, privacy, security, and externally meaningful behavior.
- Agents must read the architecture and live owning issues/PRs before work, and leave decisions, evidence, and resumable checkpoints in durable repository artifacts. Chat summaries are not architectural memory.


## Generated-output batching

- Commit TypeScript source and deterministic emitted JavaScript in the same coherent change whenever the local compiler is available. The trusted issue-comment output-sync path is a batch fallback only; requests must include at least two related TypeScript sources and must never be used as a one-file commit generator.
