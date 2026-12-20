# Level 0 / Level 1 development workspace

## Capability boundary

### Level 0 — read-only continuation

Level 0 is the fallback when GitHub Actions, the Level 1 workspace, or a required API is unavailable or rate-limited.

It can continue useful work that does not require changing or executing repository source:

- inspect issues, pull requests, branches, commits, checks, logs, workflow files, artifacts, and deployments;
- investigate failures and dependencies, review diffs, identify test gaps, and design bounded changes;
- reconcile task scope and preserve exact failure evidence in the owning issue;
- continue independent read-only analysis while a Level 1 operation is unavailable.

Level 0 cannot edit repository source, apply patches, run builds/tests/browser checks, or claim execution evidence. Do not use Codespaces, local shells, persistent VMs, self-hosted runners, or another source-execution backend as a substitute. A Level 1 failure changes the execution mechanism, not the task scope or correctness standard.

### Level 1 — GitHub-hosted ephemeral runner

The only source-patch and command-execution environment is `.github/workflows/agent-workspace.yml`.

The workflow:

1. Accepts a request only from the repository owner, on the default branch, through manual workflow dispatch or an owner-authored issue carrying the exact dispatch marker.
2. Checks out the trusted control plane at the triggering main SHA and compiles the strict TypeScript workspace modules.
3. Validates a versioned request against a closed task-profile registry. The request cannot provide shell commands.
4. Checks out the exact requested source SHA into a separate workspace with Git credentials disabled.
5. Applies bounded file operations only under the selected profile's write roots. Path traversal, absolute paths, control characters, duplicate paths, oversized files, symlinked parents, and the workspace control-plane source are rejected.
6. Installs locked target dependencies with lifecycle scripts disabled, then runs only the profile's fixed command list without a shell.
7. Collects a binary patch, changed-path list, bounded command logs, and machine-readable result.
8. Writes a SHA-256 artifact manifest and durable checkpoint, then verifies their integrity before uploading the artifact.
9. Has read-only GitHub permissions. It cannot push, create branches, merge, deploy, or mutate issues/PRs.

The runner is disposable. No repository write token, deployment secret, OIDC authority, or production learner data is provided to it. The target repository's own source is executed without secrets; this is not a hostile-code sandbox.

## Dispatch

### Owner-authored issue request

Create an issue titled `[AGENT WORKSPACE] short task description`. The body must contain the exact marker on its own line, followed immediately by one fenced JSON request. For assistant-authored requests, retain the provenance marker first.

<!-- authored-by:assistant -->
<!-- agent-workspace:dispatch:v1 -->
```json
{
  "schemaVersion": 1,
  "taskId": "repository-checks",
  "executionProfile": "github-hosted-ephemeral",
  "commitSha": "40-character-or-64-character-exact-commit-sha",
  "sourceBranch": "migration/feature-branch",
  "files": [],
  "timeBudgetSeconds": 600,
  "outputBudgetBytes": 1048576,
  "fileBudget": 20
}
```

The workflow accepts issue events only when the actor and issue author are the repository owner and the title begins with `[AGENT WORKSPACE]`. Editing the body triggers reevaluation; only a changed dispatch payload executes again. Metadata-only edits are no-ops. Correct a failed request by editing the existing issue's fenced JSON rather than creating duplicate dispatch issues.

### Manual workflow dispatch

Manual dispatch requires the same complete JSON request in the `request_json` input and must target `main`.

## Registered task profiles

The initial profiles deliberately expose only existing BSME commands:

| Profile | Fixed commands | Chromium |
|---|---|---|
| `repository-checks` | `npm run verify:types`, `npm run test:targeted` | No |
| `full-verification` | `npm run verify:types`, `npm run audit` | No |
| `browser-e2e` | Registry generation, canonical harness, learner journeys, equation selection, Study persistence, pressure-unit interactions, GitHub interface, startup benchmark | Yes |

Browser E2E, accessibility, visual quality, and performance profiles must be added only after their existing BSME harnesses are wired into the profile registry and independently verified. Do not claim those capabilities are available merely because Wallet has them.

## Request and execution limits

- Request schema version: 1.
- Source revision: exact 40- or 64-character hexadecimal commit SHA, paired with a validated short branch name. The branch must currently resolve to that exact SHA; code patches are forbidden against `main`, which is accepted only for read-only verification requests.
- Maximum file operations: 20.
- Maximum individual file content: 48 KiB.
- Maximum combined patch content: 256 KiB.
- Maximum execution budget: 1,800 seconds.
- Maximum command output: 5 MiB.
- Maximum per-run artifact inventory: 200 files and 20 MiB.
- Commands are fixed by task profile; request JSON cannot add arguments or environment variables.
- File paths must remain under the registered profile's write roots. The `.github` control plane, package manifests, and workspace runner source are not writable through the initial profiles.

## Artifact hand-back

The uploaded artifact contains:

- `request.json`: normalized, validated request;
- `result.json`: exact requested/checked-out revisions, runner identity, command results, changed paths, and errors;
- `command-NN.log`: bounded command output;
- `changes.patch`: source changes, including newly created files;
- `artifact-manifest.json`: sorted file sizes and SHA-256 digests;
- `checkpoint.json`: request/result/manifest digests and the next action.

The workflow verifies the manifest and checkpoint before upload. The receiving agent must still retrieve the artifact, inspect the patch and evidence, independently verify the exact source/base, and apply accepted changes through a normal short-lived branch and PR. A successful runner execution is not a merge or deployment.

## Current adoption status

The TypeScript request/profile protocol, bounded file applier, command runner, issue dispatch parser, artifact manifest, checkpoint, and workflow are under implementation in PR #585. The real synthetic issue-to-artifact round trip has not yet been demonstrated. Until that acceptance test passes, treat Level 1 as implemented but not yet proven operational; continue Level 0 read-only work without claiming source execution.
