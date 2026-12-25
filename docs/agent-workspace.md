# Level 1 GitHub Actions workspace

## Purpose

The Level 1 workspace is a disposable GitHub-hosted runner for repository work that needs a real Node/Chromium environment without Codespaces or a persistent local workspace.

The workflow is intentionally separate from the source branch:

- `control-plane` is checked out from the trusted workflow-triggering `main` commit. It supplies the request parser, task allowlist, executor, and artifact verifier.
- `workspace` is checked out at the exact requested source commit. Bounded file operations are applied there, then only registered task profiles may execute.
- The runner has read-only repository and issue permissions, does not persist checkout credentials, receives no repository secrets, and cannot push, commit, merge, or deploy.
- The runner returns a patch and machine-readable evidence as an Actions artifact. Accepted patches are integrated through a normal feature branch and PR.

## Dispatch

### Issue dispatch

Create an issue as the repository owner with a title beginning `[AGENT WORKSPACE]`. The body must begin with the provenance marker (when present), then the dispatch marker, followed immediately by one fenced JSON request:

<!-- authored-by:assistant -->
<!-- agent-workspace:dispatch:v1 -->

```json
{
  "schemaVersion": 1,
  "taskId": "full-verification",
  "executionProfile": "github-hosted-ephemeral",
  "commitSha": "optional exact 40- or 64-character source commit",
  "writeSet": ["src", "test"],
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

For code changes, add bounded `files` operations and narrow `writeSet` entries to the smallest relevant paths. The request is rejected if any path is outside either the request's declared write set or the selected task profile's static write-path allowlist.

An issue edit triggers a new run only when the request payload changes. Duplicate issue edits do not create duplicate runs.

### Workflow dispatch

The owner may also dispatch the workflow manually. Select a registered task profile and provide an exact 40- or 64-character commit SHA. A complete `request_json` can carry bounded file operations; without it, the workflow performs verification only.

## Registered task profiles

Task definitions live in `scripts/agent-workspace/tasks.json`, not in the request. The request cannot supply shell commands. The trusted generated-output runner installs the lockfile-pinned Chromium binary before executing any profile whose trusted task declares `requiresChromium: true`; non-browser profiles do not install a browser.

| Profile | Purpose | Chromium |
|---|---|---|
| `repository-checks` | Strict TypeScript, generated-output parity, Node regression, static audits | No |
| `browser-e2e` | Canonical browser harness and learner journeys | Yes |
| `full-verification` | Strict typing, full regression/audits, browser journeys, deterministic benchmarks | Yes |
| `ui-quality` | Contrast, accessibility, and browser-interface checks | Yes |
| `governance-checks` | Task-graph, branch-lifecycle, rate-budget, coalescing, and ready-queue contracts | No |

The task profile determines the fixed command list, timeouts, evidence paths, generated output paths, and allowed write paths. Requests cannot override these controls.

## Request and execution limits

The versioned request contract is `schemas/agent-workspace/request.v1.schema.json`.

- Only the repository owner can dispatch.
- The trusted triggering main SHA and checkout SHA are recorded separately. Owner-authored issue requests may specify an optional exact `commitSha` to test a disposable feature-branch commit; it must be a full 40- or 64-character SHA. The controller SHA remains the triggering `main` commit.
- Maximum 20 file operations.
- Maximum 48 KiB per written file and 192 KiB combined file content; the issue-dispatch body itself is capped at 64 KiB by the transport.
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

If Actions is unavailable, queued beyond a useful time, or rate-limited, switch to Level 0: read-only GitHub and Firecrawl inspection. Continue issue/PR/branch reconciliation, source analysis, test-gap discovery, CI diagnosis, architecture review, and patch design. Do not bypass the read-only fallback by claiming unperformed writes or tests. Resume Level 1 when it is available and materially advances the task.

## Operational evidence

The first end-to-end request must be a verification-only `repository-checks` dispatch against an exact current `main` SHA. After its artifact is verified, run a second controlled request that changes a disposable test fixture on an isolated branch and returns a patch. Do not declare Level 1 adopted until both round trips succeed and the workflow's permissions, path controls, artifact integrity, and no-write behavior are independently verified.


## BSME profile registry and verification scope

The committed registry is `scripts/agent-workspace/tasks.json`. The manual workflow-dispatch choices must remain exactly synchronized with its task keys; a profile that exists only in JSON but cannot be selected through the supported transport is not fully exposed. The current BSME profiles are:

| Profile | Intended use | Browser requirement |
|---|---|---|
| `repository-checks` | Strict type verification, generated-output parity, Node regression, and static repository audits | No |
| `browser-e2e` | Canonical Chromium learner journeys and browser harness | Yes |
| `full-verification` | Build/generate, strict typing, full regression/audit, browser journeys, and deterministic application benchmark | Yes |
| `ui-quality` | Contrast, accessibility, and browser-interface quality checks | Yes |
| `typescript-focused` | Strict TypeScript build and generated-output verification for a focused migration slice | No |
| `derivation-focused` | Focused derivation build plus strict type/parity verification | No |
| `governance-checks` | Read-only task-graph, branch-lifecycle, rate-budget, event-audit, coalescing, and ready-queue contract checks | No |

The profile—not the request—owns the command list, timeout, output paths, evidence paths, and permitted write paths. Keep profiles aligned with actual BSME npm scripts and generated-output mappings. Do not copy Wallet's Firefox/PWA profiles or wallet-specific generated-output paths into this repository.

## Workspace execution and acceptance boundaries

- Level 1 is the default execution environment when a registered profile can perform the required work. It is disposable compute, not a persistent terminal or autonomous reasoning agent.
- The trusted controller checkout and requested source checkout are separate identities. Record and verify both; a request may not replace controller-owned identity or inject commands.
- The runner has no repository write token, secrets, OIDC, deployment authority, or permission to commit, push, mutate PRs, or write to `main`. Accepted patches return through an isolated branch and ordinary PR.
- Use only synthetic learner data. Never include real learner records, imported question banks, browser profiles, or personal data in requests, logs, screenshots, traces, fixtures, or artifacts.
- Dispatch acceptance is not execution success. Execution success is not patch acceptance. Verify request/result/checkpoint correlation, artifact manifest digests, actual file inventory, and the returned patch independently.
- A continuation is a new bounded execution against an exact source SHA. It must reference the prior execution and exact checkpoint digest; the checkpoint preserves recovery evidence but does not resume reasoning or create a persistent runner.
- Before accepting a write-bearing patch, select a profile at least as strong as the changed paths require. Repository/tooling changes require repository checks; application behavior requires full verification; UI/runtime changes require full UI verification where that profile is available. Read-only governance checks must never be used to publish source changes.
- If Actions is unavailable, rate-limited, or cannot safely perform the next operation, switch to Level 0 read-only inspection and continue analysis, diagnosis, architecture review, and patch design. Do not repeat an unchanged failed dispatch or claim unperformed execution.


## Cache permissions

The workspace has no Actions write permission. npm and Playwright caches are therefore restore-only lookups (`lookup-only: true`); a cache miss falls through to the ordinary locked install. The workspace must not request broader workflow permissions merely to save a performance cache. Any cache-writing workflow must be a separate trusted control-plane job with a narrowly scoped permission and an independently justified key.


## Generated-output synchronization for new TypeScript sources

The owner-triggered `[SYNC GENERATED OUTPUTS]` workflow supports two request forms:

- **Legacy profile-only:** provide `targetBranch`, `expectedHeadSha`, and a trusted `profile`. The workflow uses that profile's pre-registered `outputPaths`.
- **Source-derived:** use any trusted profile that runs `npm run build:types` and provide `sourcePaths` instead of `outputPaths`. Each path must be a regular `src/**/*.ts` implementation file included in an emitting TypeScript build project. The workflow combines each derived sibling `.js` output with that profile's fixed, trusted `outputPaths`; request data cannot replace or widen the profile allowlist.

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

The physical-domain TypeScript project includes all topic modules under `src/topics/**/*.ts`. Reusable core modules outside that topic tree must be explicitly included in the emitting project and covered by the generated-output contract test before source-derived promotion. The workflow still checks out the exact requested branch head, validates sources against emitting TypeScript projects, runs the trusted compiler profile, requires the changed JavaScript set to equal the combined trusted-and-derived output set exactly, and commits only compiler-produced siblings. Existing profile-only requests remain compatible.
