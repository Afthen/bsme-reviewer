# Level 1 GitHub Actions workspace

## Purpose

The Level 1 workspace is a disposable GitHub-hosted runner for repository work that needs a real Node/Chromium environment without Codespaces or a persistent local workspace.

The workflow is intentionally separate from the source branch:

- `control-plane` is checked out from the trusted workflow-triggering `main` commit. It supplies the request parser, task allowlist, executor, and artifact verifier.
- `workspace` is checked out at the exact requested source commit. Bounded file operations are applied there, then only registered task profiles may execute.
- The runner has read-only repository and issue permissions, does not persist checkout credentials, receives no repository secrets, and cannot push, commit, merge, or deploy.
- The runner returns a patch and machine-readable evidence as an Actions artifact. Accepted patches are integrated through a normal feature branch and PR.

## Dispatch

### Owning task issue-body dispatch

The default-branch `.github/workflows/agent-workspace.yml` accepts owner-authored `issues.opened` and `issues.edited` events, plus manual `workflow_dispatch`. For issue-body dispatch:

- Use the existing owner-authored task issue; do not create a separate temporary dispatch issue. The issue must retain exactly one owning PR under E-21.
- The current workflow requires the issue title to begin with `[AGENT WORKSPACE]`. Keep the actual task description in the remainder of the title.
- The event actor and issue author must both be the repository owner. The workflow runs from the trusted default-branch control plane and checks out the exact requested source SHA separately.
- Append exactly one `<!-- agent-workspace:dispatch:v1 -->` marker to the issue body, followed immediately by one fenced JSON request. The issue body may retain its task scope, acceptance criteria, and failure ledger above the request.
- The request cannot supply shell commands. It selects only a registered task profile and may include bounded file operations within that profile's write allowlist.

Example request block:

````markdown
<!-- agent-workspace:dispatch:v1 -->
```json
{
  "schemaVersion": 1,
  "taskId": "repository-checks",
  "executionProfile": "github-hosted-ephemeral",
  "commitSha": "exact 40- or 64-character source commit",
  "files": [],
  "execution": {
    "iteration": 1,
    "maxIterations": 5,
    "timeBudgetSeconds": 1800,
    "outputBudgetBytes": 5242880,
    "fileBudget": 20
  }
}
```
````

The workflow's issue-event condition requires the owner as actor and issue author, the title prefix, and the dispatch marker. The request parser independently checks the owner identity, title prefix, marker uniqueness, fenced JSON, request schema, exact SHA, and registered task profile before checkout. The workflow compares the extracted request JSON payload with the previous issue-body revision; ordinary status edits that leave the request bytes unchanged do not rerun the task. Removing the marker disables dispatch.

Do not use an issue-comment canonical-status block for this workflow. Its transport is the issue body. The generated-output synchronization workflow below is a separate issue-comment transport.

### Manual workflow dispatch

The owner may also dispatch the workflow manually. Select a registered task profile and provide an exact 40- or 64-character commit SHA. A complete `request_json` can carry bounded file operations; without it, the workflow performs verification only. The connected agent must not claim to have dispatched manually unless an actual run is observed.

### Generated-output synchronization comment dispatch

Generated-output promotion uses the existing canonical-status comment on the owning issue, with one `<!-- generated-output-sync:v1 -->` marker followed immediately by one fenced JSON request. This is handled by `.github/workflows/sync-generated-outputs.yml`, not the agent-workspace workflow. Its validator rejects comments without the canonical first-line marker, duplicate request markers, oversized comments, and request blocks not immediately following the marker.

Generated-output consumption uses an immutable claim tag and completion uses an immutable result tag under `generated-output-sync/v1/{claim,result}/<requestId>`. Each annotated tag records request identity, expected and actual/output SHAs, source paths, workflow run, status, and failure stage. The canonical status comment remains the agent-maintained task ledger; the workflow does not mutate issue comments and therefore needs no `issues: write` permission. The workflow file must exist on the default branch for its `issue_comment` event to trigger.

## Registered task profiles

Task definitions live in `scripts/agent-workspace/tasks.json`, not in the request. The request cannot supply shell commands. The trusted generated-output runner installs the lockfile-pinned Chromium binary before executing any profile whose trusted task declares `requiresChromium: true`; non-browser profiles do not install a browser.

| Profile | Purpose | Chromium |
|---|---|---|
| `repository-checks` | Strict TypeScript, generated-output parity, Node regression, static audits | No |
| `browser-e2e` | Canonical browser harness and learner journeys | Yes |
| `full-verification` | Strict typing, full regression/audits, browser journeys, deterministic benchmarks | Yes |
| `ui-quality` | Contrast, accessibility, and browser-interface checks | Yes |
| `typescript-focused` | Strict TypeScript build, deterministic emit, type contracts, focused migration write set | No |
| `derivation-focused` | Focused derivation build and strict type/parity verification | No |
| `registry-focused` | Canonical topic and MCQ registry generation and verification | No |
| `governance-checks` | Read-only task-graph, branch-lifecycle, rate-budget, coalescing, and ready-queue checks | No |

The committed registry is `scripts/agent-workspace/tasks.json`. Manual workflow-dispatch choices and request schema task IDs must match its keys exactly. A profile present only in JSON but unavailable through a supported transport is not operationally exposed. Keep profiles aligned with this repository's npm scripts and BSME acceptance requirements; do not copy task profiles or output paths from unrelated projects. The task profile determines the fixed command list, timeouts, evidence paths, generated output paths, and allowed write paths. Requests cannot override these controls. Every new TypeScript module with a generated JavaScript runtime output (built with npm run build, never committed) must also be added to the appropriate profile's exact `outputPaths` allowlist and covered by a registry test; otherwise a successful compiler run can omit its generated file from the returned patch. When a new module exists only on a feature branch, register its output in both focused and full profiles and add a temporary `futureOutputs` exemption to `test/typescript_output_allowlist_test.js`; remove that exemption once the source lands on `main`.

## Request and execution limits

The versioned request contract is `schemas/agent-workspace/request.v1.schema.json`.

- Only the repository owner can dispatch.
- The trusted triggering main SHA and checkout SHA are recorded separately. Owner-authored canonical-status comment requests may specify an exact `commitSha` to test a disposable feature-branch commit; it must be a full 40- or 64-character SHA. The controller SHA remains the triggering `main` commit.
- Maximum 20 file operations.
- Maximum 48 KiB per written file and 192 KiB combined file content; the canonical-status comment itself is capped at 64 KiB by the transport.
- Only relative POSIX paths within approved repository areas are accepted.
- Path traversal, symlinks, `.github`, `.env*`, secrets, `AGENTS.md`, `CORE_RULES.md`, and generated registry files are rejected.
- Commands come only from the trusted task profile.
- Each command has a fixed argument vector, timeout, and bounded output capture.
- No arbitrary shell fragments, secrets, write tokens, OIDC, Git push, Git commit, PR mutation, or deployment are available to the workspace process.

The workflow uses an ephemeral runner and does not claim to be a hostile-code sandbox. Run only repository-authorized work and synthetic fixtures.

## Artifacts and acceptance

The artifact contains:

- exact normalized request bytes (the same bytes hashed into the checkpoint) and request digest
- machine-readable execution result
- command logs and exit status
- exact requested, checked-out, and controller commit SHAs
- changed-path list and generated patch
- checkpoint with parent/checkpoint correlation
- SHA-256 artifact manifest

Do not treat dispatch acceptance as execution success. Verify the artifact manifest and checkpoint, inspect the patch, then apply accepted changes to an isolated feature branch. Run normal PR CI on the final exact head. The workspace runner itself never mutates GitHub source state.

## Progress, ETA, and waiting protocol

Every execution writes `progress.json` and embeds it in `result.json`: current command/stage, stage index, completed/total stages, start and last-update timestamps, elapsed time, budget deadline, and ETA with basis/confidence. The elapsed clock and ETA begin when the registered executor starts; they exclude Actions queue time, dependency installation, and browser provisioning. Treat the live workflow run/job state as the source for those earlier phases.

ETA is an estimate, never a deadline. Supply up to 20 `durationHistoryMs` samples from recent successful runs of the same profile, materially unchanged command set, and comparable runner class. With at least three samples, ETA uses their median (medium confidence for 3–4, high for 5–20). With fewer samples, the current run may expose a low-confidence extrapolation weighted by configured command timeouts. With no completed stage and insufficient history, ETA remains null. The configured budget deadline is a hard upper bound, never a predicted finish.

The Actions summary reports execution, artifact upload, and checkpoint verification separately. Execution success does not prove upload or integrity verification.

### Agent waiting behavior

1. Retain the workflow run ID and exact requested SHA; dispatch acceptance is not completion.
2. Before upload, use live workflow/job state for current stage and elapsed time. Do not assume a progress artifact already exists.
3. Use ETA only as a confidence-labelled scheduling estimate. If unavailable, do independent work; use the budget deadline only as an outer bound.
4. Prefer supported host completion events. GitHub `workflow_run` triggers dependent workflows but does not inherently wake a separate conversational agent. Otherwise use bounded adaptive polling with a planned next-check time.
5. Continue independent inspection, issue/PR reconciliation, test preparation, and other ready work while waiting.
6. Separately confirm execution completion, artifact upload, and checkpoint/artifact integrity before accepting a patch.

## Level 0 fallback

If Actions is unavailable, queued beyond a useful time, rate-limited, or blocked by a transport-specific approval, switch to Level 0 GitHub-native execution. **Level 0 is write-capable for ordinary repository work; it is not defined as read-only.** Use the connected GitHub REST and Git Data APIs to inspect state, create short-lived feature branches, create blobs/trees/commits, advance feature refs with expected-head checks, and update the owning issue/PR. Keep all changes on the authorized feature branch and use the ordinary PR path.

Level 0 does not provide a local shell, package manager, browser, arbitrary remote command execution, secret management, or permission to bypass protected changes. Do not claim tests or generated outputs were executed when they were not. If one capability is unavailable (for example, a repository secret cannot be configured through the connector), record that precise prerequisite as pending and continue every independent executable task. Never bypass fork protections, environment approvals, or protected-change rules. Resume Level 1 when it is available and materially advances the next operation.

## Operational evidence

The first end-to-end request must be a verification-only `repository-checks` dispatch against an exact current `main` SHA. After its artifact is verified, run a second controlled request that changes a disposable test fixture on an isolated branch and returns a patch. Do not declare Level 1 adopted until both round trips succeed and the workflow's permissions, path controls, artifact integrity, and no-write behavior are independently verified.


## Workspace execution and acceptance boundaries

- Level 1 is preferred only when the active default-branch transport, exact-SHA request, execution, artifact integrity, and patch-application round trip have been independently verified. Until that adoption gate is met, use the write-capable Level 0 fallback rather than treating a workflow file's presence as proof of operational readiness. It is disposable compute, not a persistent terminal or autonomous reasoning agent.
- The trusted controller checkout and requested source checkout are separate identities. Record and verify both; a request may not replace controller-owned identity or inject commands.
- The runner has no repository write token, secrets, OIDC, deployment authority, or permission to commit, push, mutate PRs, or write to `main`. Accepted patches return through an isolated branch and ordinary PR.
- Use only synthetic learner data. Never include real learner records, imported question banks, browser profiles, or personal data in requests, logs, screenshots, traces, fixtures, or artifacts.
- Dispatch acceptance is not execution success. Execution success is not patch acceptance. Verify request/result/checkpoint correlation, artifact manifest digests, actual file inventory, and the returned patch independently.
- A continuation is a new bounded execution against an exact source SHA. It must reference the prior execution and exact checkpoint digest; the checkpoint preserves recovery evidence but does not resume reasoning or create a persistent runner.
- Before accepting a write-bearing patch, select a profile at least as strong as the changed paths require. Repository/tooling changes require repository checks; application behavior requires full verification; UI/runtime changes require full UI verification where that profile is available. Read-only governance checks must never be used to publish source changes.
- If Actions is unavailable, rate-limited, queued beyond a useful interval, or cannot safely perform the next operation, switch to the write-capable Level 0 GitHub-native fallback described above. Continue authorized feature-branch edits, commits, issue/PR maintenance, source analysis, diagnosis, architecture review, and test-gap work through the connected GitHub APIs. If only a specific operation is unavailable (such as configuring a repository secret), record that prerequisite as pending and continue independent work. Do not repeat an unchanged failed dispatch or claim unperformed execution.


## Cache permissions

The workspace has no Actions write permission. npm and Playwright caches are therefore restore-only lookups (`lookup-only: true`); a cache miss falls through to the ordinary locked install. The workspace must not request broader workflow permissions merely to save a performance cache. Any cache-writing workflow must be a separate trusted control-plane job with a narrowly scoped permission and an independently justified key.


## Generated-output synchronization for new TypeScript sources

The owner-triggered `[SYNC GENERATED OUTPUTS]` workflow supports two request forms:

- **Legacy profile-only:** provide `targetBranch`, `expectedHeadSha`, and a trusted `profile`. The workflow uses that profile's pre-registered `outputPaths`.
- **Source-derived:** use any trusted profile that runs `npm run build:types` and provide `sourcePaths` instead of `outputPaths`. Each path must be a regular `src/**/*.ts` implementation file or the one explicit root entrypoint `app.ts`, included in an emitting TypeScript build project. Root `app.ts` derives only to root `app.js`; no other root TypeScript path is accepted. The workflow combines each derived sibling `.js` output with that profile's fixed, trusted `outputPaths`; request data cannot replace or widen the profile allowlist.

Example request:

```json
{
  "targetBranch": "migration/example-typescript-slice",
  "expectedHeadSha": "0123456789abcdef0123456789abcdef01234567",
  "profile": "full-verification",
  "sourcePaths": [
    "src/topics/example/index.ts",
    "src/topics/example/system.ts"
  ]
}
```

The emitting `tsconfig.study.json` project explicitly includes root `app.ts` and `src/ui/problem/problem_view.ts` for the application migration. The trusted output profiles explicitly allow root `app.js` and `src/ui/problem/problem_view.js`. The root entrypoint is a narrow exception, not permission for arbitrary root TypeScript sources. The physical-domain project includes all topic modules under `src/topics/**/*.ts`; reusable core modules outside that tree must be explicitly included in an emitting project and covered by generated-output contract tests before source-derived promotion. The workflow still checks out the exact requested branch head, validates sources against emitting TypeScript projects, runs the trusted compiler profile, requires the changed JavaScript set to equal the combined trusted-and-derived output set exactly, and commits only compiler-produced siblings. Existing profile-only requests remain compatible.


## Exact-SHA generated-output patch collection (2026-12-25)

- `typescript-focused` runs the trusted `build:types`, `gen:registry`, and `verify:types` commands against the exact requested source commit. `registry-focused` runs only registry generation and its deterministic `--check` verification.
- The request schema's fixed `taskId` enum must match the trusted `scripts/agent-workspace/tasks.json` keys exactly. A profile present in one but absent from the other is a contract failure.
- Task `outputPaths` are a bounded allowlist, not proof that every path exists in every requested branch. Patch collection includes paths that exist in the workspace or remain tracked in the Git index; absent, untracked allowlist entries are skipped. Tracked deletions remain eligible so legitimate removals are preserved.
- Continue rejecting traversal, symlinks, non-regular targets, ignored files, and over-budget patches. Never add placeholder/sentinel files to a promoted patch merely to satisfy stale pathspecs.
- A successful workspace artifact is not a repository commit. Verify exact requested/checked-out SHA, request/result/checkpoint correlation, SHA-256 manifest, and the actual changed-path inventory; inspect the patch and promote only the approved generated outputs on the owning feature branch.
- When the PR base branch advances, refresh the PR's base SHA and trigger a new synchronize event. Rerunning an older workflow run retains its original event payload; it cannot validate against a newer merge-base identity.


## REST audit and exact-head matrix split

The `repository-checks` and `full-verification` profiles use `npm run audit:rest`. This runs the full REST/static regression suite while excluding only `test/derivation_matrix_test.js`, which remains a required, separate 16-shard gate in `.github/workflows/tests.yml`. Do not remove or reduce the matrix to make workspace runs faster. Full acceptance is triggered by ready-for-review pull requests and main/performance-branch pushes; draft pull-request updates run only changed-area targeted regression plus strict TypeScript. Do not add a feature-branch push trigger for a draft PR, because push events do not carry the pull-request draft gate. Browser-performance PR runs use the candidate sample size (3 benchmark repetitions and 10 interaction repetitions), not the mainline baseline sample size.

## Current dispatch caveat

The default-branch `.github/workflows/agent-workspace.yml` uses owner-authored issue-body edits and manual `workflow_dispatch`; the issue-body request parser and payload-change guard are covered by `test/agent_workspace_test.js`. The issue-body workspace transport is adopted: the read-only and write-bearing round trips passed in [run #52133956270](https://github.com/Afthen/bsme-reviewer/actions/runs/52133956270) and [run #52135153796](https://github.com/Afthen/bsme-reviewer/actions/runs/52135153796). Their request/result/checkpoint identities and artifact manifests were independently correlated; the bounded runner returns patches and does not receive repository write credentials. The reasoning agent remains the patch applier.

The separate generated-output sync workflow is active on `main` and requires an owner-authored canonical-status comment with exactly one `generated-output-sync:v1` request. The `BSME_AUTOMATION_TOKEN` prerequisite was configured by the repository owner and verified by successful promotions [#52066987805](https://github.com/Afthen/bsme-reviewer/actions/runs/52066987805) and [#52067335117](https://github.com/Afthen/bsme-reviewer/actions/runs/52067335117); PR #889 is merged and issue #888 is closed. The old #875 status comment is not a valid dispatch surface: #875 is closed and its historical marker is malformed. Use an active owning issue with a canonical-status first-line comment, such as #946 or #950. Six generated-output sync workflow runs in the latest 100-run sample were skipped because no qualifying request marker was supplied; this is not evidence of a missing token.


## 2026-12-27 CI and task-profile correction

The five full-acceptance workflows no longer include the canonical feature branch in their push filters. Full acceptance is initiated by ready-for-review PR events (and configured main/performance pushes); draft PR updates run only changed-area targeted regression and strict TypeScript. PR-head workflow definitions are active for PR events, as confirmed by live runs on PR #879, so do not assume workflow changes wait until merge into the base branch.

Both TypeScript task profiles run strict type/generated-output verification before invoking the compiler. They then generate and verify registries; the TypeScript-focused profile now includes the registry verification step. This avoids running the clean-generated-output check after the build has intentionally changed generated files.




## PStack adoption browser evidence — 2026-12-29

Two bounded, read-only `browser-e2e` workspace executions completed successfully:

- Iteration 1: [run #52449480770](https://github.com/Afthen/bsme-reviewer/actions/runs/52449480770), exact SHA `367769154b05c9ce5ccb230f2189df275ca6f2e7`, execution `exec-7e33b860-f76f-4b9e-b0c6-ac4a54526388`, checkpoint digest `f410c327ec5b557f228f872e2bedf54eba61025c192fd32a1ad49b35b66889a7`.
- Iteration 2: [run #52450867071](https://github.com/Afthen/bsme-reviewer/actions/runs/52450867071), exact SHA `fe0b54de4aaacaefc5ee0d634a9ecfe614414d4f`, execution `exec-1db49cf4-a582-4ead-9517-f39d1eb0d30d`, parent execution/checkpoint matching iteration 1.

Both ran `npm run browser:e2e` to exit code 0 in approximately 236 seconds. The second covered harness readiness, 29 learner journeys, Study persistence/reload, equation selection, pressure-unit behavior, and responsive interface checks. All seven manifest entries in each artifact were independently recomputed; both patches were empty. This proves bounded continuation and failure-to-corrected-iteration recovery, not interruption recovery or Level 0 fallback. The profile has no separate success screenshot/trace paths; command logs and structured evidence are retained.

### Failed-execution recovery proof

- Failed iteration 1: [run #52456050447](https://github.com/Afthen/bsme-reviewer/actions/runs/52456050447), execution `exec-6eeac7dd-47de-4212-a648-04bb9063ef58`, exact checkpoint digest `d63e0fbcead1fdf632864ebd26bcd55f899b38067555795f500760654abda114`. The read-only full audit exposed two integration defects and retained its failure checkpoint.
- Corrected iteration 2: [run #52460049570](https://github.com/Afthen/bsme-reviewer/actions/runs/52460049570), execution `exec-ec24d451-3c89-489b-ae80-b8fb387cb53f`, exact source SHA `dfc51b2fa8294e3da7f8e056a3a9d0379876d9e8`. Its request and checkpoint both bind the parent execution ID and exact parent checkpoint digest. Strict TypeScript and `audit:rest` passed (2,046 tests, 0 failures across 150 files); nine manifest entries were independently verified and the patch was empty.
- This demonstrates failure-to-corrected-iteration recovery. It does not demonstrate process interruption recovery; Level 0 fallback was not exercised because Level 1 remained available.

## Task-routable application-verification playbook

The registered `browser-e2e` task profile remains the canonical browser execution route. Before selecting or interpreting that profile for user-visible behavior, read [the application-verification skill](agent-skills/application-verification/SKILL.md) and select the relevant journey from [the application feature map](app-feature-map.json). The skill defines how to bind evidence to an exact source SHA, drive the real application, inspect persisted effects, handle failure artifacts, and report limitations. It does not add a task profile, runner, workflow, controller, or permission. The initial map covers only generic Study-session lifecycle/recovery; it explicitly excludes subject-specific curriculum and Integrative Subject work. Its latest exact-head browser evidence is [run #52458122519](https://github.com/Afthen/bsme-reviewer/actions/runs/52458122519) against `164d41ad877910d069ed25774fd3537a00223a9e`; the deterministic Study-session unit command passed in the full read-only audit [#52457703676](https://github.com/Afthen/bsme-reviewer/actions/runs/52457703676), though it is not part of browser:e2e.




## Task-routable formal-verification playbook

When a change touches a high-consequence pure function, state machine, persistence protocol, concurrency/retry path, or other claim that ordinary tests do not adequately explore, read [the formal-verification skill](agent-skills/formal-verification/SKILL.md) before choosing a tool. It distinguishes Lean reference-model theorems from production TypeScript, TLA+/TLC model checking from implementation conformance, and bounded model results from universal claims. It requires explicit assumptions/bounds, exact-source linkage, negative controls, and a tested correspondence argument. The integrated formal-assurance controller and current Study-session pilot remain owned by #977 / PR #979; this playbook adds guidance only and must not edit or duplicate that work. The bounded owner pilot passed [formal workflow #52320336065](https://github.com/Afthen/bsme-reviewer/actions/runs/52320336065) at exact head `fd433ee33858285d07f30312bb387be0a6458c57` (12 Study-session and 14 marker vectors; TLC 775 generated / 281 distinct states, zero errors); this is not a general production refinement proof.

## Task-routable correction playbook

When an operator correction, review finding, revert, or workaround suggests a repeated agent mistake, read [the correction playbook](agent-skills/correction/SKILL.md) and record qualifying evidence in [the correction ledger](agent-corrections/ledger.json). A mistake class requires at least two independent occurrences. The playbook routes production changes to the owning issue and controller changes to #977; it does not create a new task profile or authorize edits to another agent's product work.

## Path aliases

Repository code uses stable path aliases instead of deep relative imports. See `AGENTS.md` for the full alias list. The browser resolves them through the import map in `index.html`; Node resolves them through `scripts/ci/alias_loader.mjs`. `scripts/ci/check_relative_imports.js` fails when an import crosses folders with two or more `../` levels.

The Node loader is a two-file JavaScript shim (`scripts/ci/alias_loader.mjs` and `scripts/ci/alias_resolver.mjs`). It must stay JavaScript because Node loads `--import` files before TypeScript compilation or generated JavaScript exists. It contains only alias registration and resolution.

- Use `npm run test:changed` while working; run `npm test` before the PR.
