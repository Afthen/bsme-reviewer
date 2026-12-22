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

## Level 0 fallback

If the Level 1 Actions workspace is unavailable, rate-limited, queued beyond a useful time, or cannot make progress, switch to Level 0: the lowest available authorized GitHub-native execution path. **Level 0 is write-capable, not read-only.**

Level 0 may inspect repository state and use GitHub REST/Git Data APIs to create short-lived branches, blobs, trees, commits, expected-head feature-branch ref updates, source/documentation edits, and ordinary issue/PR maintenance. Continue implementation through these operations rather than stopping at analysis or patch design. Use normal branch/PR events to trigger repository Actions checks when available, then inspect their exact-head results and artifacts.

Level 0 does not imply a local shell, package manager, browser, or arbitrary remote command runner. If those are unavailable, use GitHub-native writes and repository automation, and isolate only the specific operation that still cannot be performed. A failed clone or DNS lookup does not disable GitHub API access.

The same authorization and verification rules apply: use exact source and expected head SHAs, bounded write sets, short-lived branches, one owning issue/PR under E-21, ordinary PR integration, required CI, independent verification, and I-10 approval gates. Never bypass branch protection, push directly to main, force-push, rewrite history, or claim unperformed tests. The Level 1 runner remains a disposable read-only executor; accepted source changes are integrated through normal PRs.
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
- If Actions is unavailable, rate-limited, or cannot safely perform the next operation, switch to Level 0 write-capable GitHub-native execution. Continue authorized source/documentation edits, feature-branch commits, issue/PR maintenance, and ordinary PR workflows through the available APIs; trigger and inspect normal CI where available. If local shell/browser execution is unavailable, isolate that capability rather than downgrading all of Level 0 to read-only. Do not repeat an unchanged failed dispatch or claim unperformed execution.


## Cache permissions

The workspace has no Actions write permission. npm and Playwright caches are therefore restore-only lookups (`lookup-only: true`); a cache miss falls through to the ordinary locked install. The workspace must not request broader workflow permissions merely to save a performance cache. Any cache-writing workflow must be a separate trusted control-plane job with a narrowly scoped permission and an independently justified key.


## Generated-output synchronization for new TypeScript sources

The owner-triggered `[SYNC GENERATED OUTPUTS]` workflow supports two request forms:

- **Legacy profile-only:** provide `targetBranch`, `expectedHeadSha`, and a trusted `profile`. The workflow uses that profile's pre-registered `outputPaths`.
- **Source-derived:** use the trusted `typescript-focused` profile and provide `sourcePaths` instead of `outputPaths`. Each path must be a regular `src/**/*.ts` implementation file included in an emitting TypeScript build project. The workflow derives its sibling `.js` output path and rejects any generated diff outside that exact set.

Example request:

```json
{
  "targetBranch": "migration/example-typescript-slice",
  "expectedHeadSha": "0123456789abcdef0123456789abcdef01234567",
  "profile": "typescript-focused",
  "sourcePaths": [
    "src/topics/example/index.ts",
    "src/topics/example/system.ts"
  ]
}
```

This removes the need to merge a separate trusted-main output allowlist before every new TypeScript slice. The workflow still checks out the exact requested branch head, validates sources against the emitting TypeScript projects, runs the trusted compiler profile, requires the changed JavaScript set to equal the derived outputs exactly, and commits only compiler-produced siblings. Existing profile-only requests remain compatible.
