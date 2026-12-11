# BSME Reviewer — Repository Instructions

## Inherited contract

This repository inherits [`CORE_RULES.md`](CORE_RULES.md), a derived, read-only snapshot of the canonical universal rules. Read it before acting. Never edit the snapshot locally; synchronize it only through the canonical core-rules process.

This file contains **repository operating rules only**: where work belongs, how product changes are verified and delivered, and which repository records own current operating state. It is not a second product specification and does not restate universal agent rules. Product behavior and engineering invariants belong in the README and the owning files under `docs/`.

## Canonical information homes

| Information | Authoritative home |
|---|---|
| Universal invariants and agent execution/approval contract | [`CORE_RULES.md`](CORE_RULES.md) |
| Repository-specific development, verification, and delivery workflow | This file |
| Product overview and product-wide invariants | [`README.md`](README.md) |
| Stable product and subsystem contracts | The relevant file under [`docs/`](docs/) |
| Stable repository operating policy | This file |
| Live discovery index, structural roadmap roots, open PR/branch inventory, and current execution coordination | [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145) |
| Requirements, decisions, implementation evidence, progress, blockers, and task-specific history | The relevant task/workstream issue, PR, commits, reviews, and checks |

Do not create competing project-context files, duplicate issue indexes, or copy volatile operating state into this file. Issue #145 is a compact, read-only discovery index: it points agents to authoritative GitHub records but is not a second home for requirements, implementation details, review evidence, or historical chronology. This file owns stable repository workflow; consult #145 for current task sequencing and status.

## GitHub-native reconstruction and index maintenance

- **No chat-history dependency:** At the start of every task or resumed session, reconstruct relevant context from the repository's current GitHub state. Treat prior chat, summaries, and remembered status as navigation hints only; verify against live records before acting.
- **Follow the evidence chain:** Read the relevant issue and its parent/child or cross-linked issues; inspect linked PRs and their complete current diffs; inspect relevant commits, review conversations, issue comments, check runs, and deployment evidence when they bear on the task. Use closed issues and merged PRs as historical evidence when needed, not as a substitute for current state.
- **Keep each fact in its authoritative home:** Requirements, scope, acceptance criteria, decisions, and blockers belong in the owning issue. Implementation belongs in code and commits. Review feedback and resolution belong in PR review threads. Verification belongs in checks and explicitly recorded test evidence. Completion is established by actual GitHub state and the required delivery evidence. Do not copy these details into #145.
- **Validate the index; do not trust it blindly:** At startup and every safe execution checkpoint, compare #145 against live GitHub state for relevant open issues, open/draft PRs, active implementation branches, base/head SHAs, dependencies, blockers, and next transitions. If the index conflicts with GitHub, GitHub's native records win; correct #145 when authorized and safe, and record only the minimum pointer/status needed for discovery.
- **Refresh after material changes:** Reconcile #145 after creating, closing, reopening, or materially updating an issue; opening, closing, merging, retargeting, or materially updating a PR; creating or deleting an active implementation branch; changing a dependency; or changing a candidate's base/head or merge-readiness. Include exact current head/base evidence where the index tracks it. Do not churn the index for routine commits or status noise that does not change its discovery value.
- **Recover history selectively:** When a task depends on why a decision was made or what was tried, retrieve the relevant issue/PR discussion, review thread, or commit history. Do not reconstruct chronology from chat when the native record exists, and do not dump unrelated history into the live index.
- **Preserve protected boundaries:** This rule does not override approval requirements for modifying protected governance/workflow files, direct default-branch writes, repository settings, or deployments.

## Product documentation map

Read the owning product contract before changing the corresponding subsystem.

| Concern | Required reference |
|---|---|
| System boundaries, generated-problem pipeline, topics, Study, persistence | [Architecture](docs/architecture.md) |
| Physical 2D models and visual acceptance | [Spatial Models](docs/spatial-models.md) |
| Recursive composition and reusable component semantics | [Spatial Composition](docs/spatial-composition.md) |
| Domain semantics, constraints, and solver boundaries | [Spatial Domain Semantics](docs/spatial-domain-semantics.md) |
| Capability-based layout and physical-preservation rules | [Spatial Layout Strategies](docs/spatial-layout-strategies.md) |
| Spatial vertical-slice contracts | [Spatial Vertical Slices](docs/spatial-vertical-slices.md) |
| Projection-only SVG rendering | [Spatial SVG Renderer](docs/spatial-svg-renderer.md) |
| Unit semantics, catalog, formulas, and source traceability | [Units and Formulas](docs/units-and-formulas.md) |
| First-principles derivation graphs and mathematical rendering | [Derivations and Display](docs/derivations-and-display.md) |
| Formula evidence, aggregation, selection, and practice exposure | [Mastery](docs/mastery.md) |
| Scientific parameter classes and goal eligibility | [Constant Classification](docs/constant-classification.md) |
| MCQ banks, imports, persistence, and mastery isolation | [Multiple-Choice Review](docs/multiple-choice.md) |

If a product rule is missing from its owning specification, update that specification as part of the product change. Do not add the missing domain rule to this repository workflow file.

## Product development workflow

- The production application at the GitHub Pages root is the primary delivery target: https://afthen.github.io/bsme-reviewer/. The `dev` branch and `/previews/dev/` are secondary inspection surfaces, not substitutes for production delivery.
- Before implementation, inspect the exact current `main` SHA, the product README, the owning product documentation, the relevant source call path, and direct tests. Diagnose the violated invariant and root cause before changing code.
- State the scope, affected responsibilities/interfaces, acceptance conditions, and regression strategy before implementation. Use a focused branch based on the exact inspected `main` SHA.
- Make the smallest coherent change at the correct architectural boundary. Preserve unrelated work. Use expected-SHA/HEAD checks for writes; if upstream state moves unexpectedly, stop and reconcile rather than overwrite or force-push.
- During iteration, run the narrowest relevant tests and add regression coverage for the root cause. Test invalid states that must be rejected and unusual valid states that must remain accepted.
- Immediately before committing, re-read the current README, affected product references, and task requirements. Review the final diff against the original invariant and acceptance conditions.
- Every product PR must pass `npm run audit` and all required checks on its exact final head before integration. Any later commit invalidates earlier exact-head evidence. Use the full required browser/visual checks for affected interfaces.
- Integrate only when dependency order, exact tested head, required review, and the applicable explicit approval are satisfied. Refresh source and target refs immediately before integration, then re-check dependent/stacked PRs.
- A feature is not live merely because it is merged. Confirm the successful Pages deployment for the merged `main` SHA before reporting production delivery.
- Keep preview learner storage namespaced away from production learner data.

## Repository boundaries

- Product source, tests, product documentation, executable CI, and production deployment are maintained on `main`.
- `ai/operating-system` is a separate control-plane branch containing only its designated entry-point/dashboard material. Never integrate it into product `main`.
- Do not merge, push to `main`, modify protected governance/workflow files, or deploy except under the explicit approval requirements in `CORE_RULES.md` and the current operating contract in issue #145.

## Integration candidate queue (E-12)

The canonical live candidate-status and target-branch merge-gate authority is [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145). Keep volatile candidate state there, not in this file. This section defines BSME's recording and transition procedure; the universal invariant is in the synchronized `CORE_RULES.md` E-12.

### Conflict-free development ownership (E-18)

- **Declare write ownership before editing:** Every implementation issue/PR must state its planned write set: exact files where known, otherwise the narrowest stable directories/modules, plus generated outputs, public interfaces, schemas, manifests, lockfiles, and other shared resources it may affect. Keep this declaration in the task's canonical issue; reconcile it whenever scope expands.
- **Reserve overlapping ownership:** Active candidates may proceed concurrently only when their write sets and shared-resource dependencies are disjoint. An overlap requires an explicit handoff or one designated owner/serialized queue for the overlapping paths; it does not freeze unrelated candidates. Do not rely on branch names or agent intent as a substitute for a path/resource reservation.
- **Check continuously:** Compare declared ownership and actual changed paths against main and all relevant open PR branches at task start, before expanding scope, before commit, and immediately before integration. Include renames, case-insensitive path collisions, generated outputs, lockfiles, central configuration, and declared API/schema/interface dependencies. If a complete active-branch inventory cannot be obtained, mark the collision check incomplete and do not claim conflict-free readiness.
- **Generated artifacts:** Source leaves are independently owned where possible. Generated registries/indexes and other shared outputs have a single integration owner: contributors change source inputs and record the expected regeneration; regenerate shared outputs only after the relevant source changes are coordinated, then verify deterministic output. Never commit competing generated snapshots from independently running branches without reconciling their source inputs.
- **Fail closed before merge:** A path/resource collision, missing ownership declaration, stale target, changed diff, or unresolved semantic dependency blocks integration. Reconcile on the latest target, inspect the full resulting diff, rerun affected exact-head checks, and only then release the target-specific merge gate. Never use force-push, destructive cleanup, or blind conflict resolution to clear the gate.
- **Concurrency remains the default:** Keep disjoint implementation, review, test, and preparation work moving concurrently. Serialize only the overlapping write/resource or same-target mutation. A blocked candidate must not hold unrelated candidates.
- **Required evidence:** Record the ownership declaration and collision-preflight result in the canonical task issue/PR. The eventual automated gate must test both cases: disjoint write sets are allowed concurrently; overlapping paths/resources are rejected before merge. A manual review alone is not a substitute once an automated checker exists.

#### Machine-readable write-set declarations and preflight

- Every implementation PR body must contain one `write-set` block:
  ```text
  <!-- write-set:start -->
  {"paths":["src/module/file.js"],"resources":["topic:subject/leaf"],"depends_on":[]}
  <!-- write-set:end -->
  ```
- `paths` must enumerate every changed repository path, including both old and new paths for a rename. The declaration may include additional planned paths, but may never omit an actual changed path.
- `resources` names semantic/shared ownership beyond exact paths: topic leaves, shared topic modules, generated registries, test inventories, browser probes, central contracts, and public APIs. Use stable, specific keys; declare an empty array only when no additional shared resource is affected.
- `depends_on` lists the PR numbers whose unmerged work this candidate technically requires. Stacked candidates target the parent branch; unrelated candidates target `main`.
- The tested collision engine is `scripts/write_set_conflicts.js`; its regression coverage is in `test/run_hygiene_test.js`. It compares actual paths and renames, declared shared resources, target-branch changes since the merge base, and open PRs with the same target. It fails closed on missing/incomplete candidate declarations, unresolved mergeability, target overlap, and detected collisions.
- All currently open PRs were backfilled with declarations. New PRs created on/after 2026-12-12 must declare write sets; missing peer declarations after that cutoff block integration.
- **Enforcement status:** the engine is implemented and tested, but the required GitHub Actions pre-merge gate is not yet wired because editing `.github/workflows/` is separately approval-gated under I-10. Until that protected gate is authorized and enabled, manually run the same path/resource/target preflight and do not describe the engine as an automatic merge blocker. Known collisions remain blocked regardless of a green product test suite.


### Candidate throughput and integration boundary

- **No artificial candidate cap:** Multiple independent PRs may undergo final review, dependency/base validation, exact-head verification, required review, and integration preparation at the same time. Do not designate a single active integration candidate or impose a fixed concurrency number.
- **Single-agent execution remains:** `CORE_RULES.md` M-08 still limits the connected repository ecosystem to exactly one reasoning/execution agent. That agent switches between candidates sequentially; deterministic CI, scripts, and ordinary tools may run independently where safe.
- **Blocked work does not freeze unrelated candidates:** Record a concrete blocker and clearing event, then proceed to independently actionable work within the authorized priority envelope. A candidate waiting on owner-controlled evidence does not block unrelated candidates.
- **Readiness is not merge permission:** A candidate is `integration-ready` only after its dependency graph, intended target/base, exact head, complete diff, required exact-head checks/reviews, and unresolved discussions have been inspected. This status does not grant I-10 approval.
- **Serialize target mutations, not candidate preparation:** The merge gate is target-specific. At most one merge/write operation to a given target branch may be in flight. Immediately before a mutation, refresh the target and candidate refs, verify dependency order and full diff, confirm exact-head checks/reviews and discussion state, and satisfy I-10 approval. Record the result before releasing the gate.
- **Revalidate after every merge:** After a target mutation, refresh the target head and revalidate every affected candidate. Any changed base/head invalidates affected exact-head evidence and requires applicable checks to rerun. For stacked PRs, retarget successors after parent integration and verify their diff excludes already-integrated parent changes.
- **Use stacks only for real dependencies:** Use native stacked branches/PRs when an independently reviewable increment technically depends on an earlier unmerged increment. Keep unrelated candidates on independent branches. Maintain explicit parent/base relationships and apply E-13's exact-head, diff, checks, and post-merge revalidation requirements.
- **Keep the live inventory complete:** Record every active implementation branch and every open PR in #145, including draft PRs, candidate root, branch/PR, status, target/base, dependencies, blocker/next event, and exact head where available. Reconcile after branch/PR creation, status/base/head changes, merge, or closure.

### Queue fields and statuses

Maintain these fields together in #145:

- **Target merge gate:** one state per target branch, such as `OPEN` or `HELD — PR #N`, with the current mutation and exact target/head recorded while held. Never represent this as an active-candidate slot.
- **Candidate inventory:** every open PR with candidate root, branch, target/base, exact head, dependencies, status, readiness evidence, and blocker/next event.
- **Last target mutation:** record date, PR, target branch, pre-merge target SHA, exact PR head, resulting merge SHA, checks/review evidence, and affected candidates requiring revalidation.

Use these statuses:

- `focused`: implementation or review is still being developed.
- `queued`: a reviewable PR is waiting on a named prerequisite, verification, review, dependency, priority decision, or merge-gate turn.
- `blocked`: a concrete prerequisite or owner-controlled action is outstanding; state the clearing event.
- `integration-ready`: dependency/base/head/diff/check/review/discussion requirements are verified; multiple independent candidates may hold this status simultaneously.
- `merge-gate-held`: one specific target mutation is in progress under the serialized target gate.
- `merged` / `withdrawn`: terminal states reflecting actual GitHub state.

A candidate may become `integration-ready` when its evidence is complete; no promotion ceremony or slot reassignment is needed. Before merging, acquire/confirm the target-specific gate, re-fetch all relevant state, satisfy I-10, and perform at most one target mutation. Release the gate only after recording the actual result and revalidating affected candidates. Queue order is informational, never automatic approval. No queue status or gate position authorizes merging, default-branch writes, workflow/rules changes, or settings changes.

## Runtime and verification

- **Replaceable toolchain baseline:** Node.js 22.16.0 is pinned by `.nvmrc`; `package.json` and `package-lock.json` require `>=22.16.0`. Treat this as current tooling configuration, not a permanent architectural invariant.
- `npm test` runs the canonical test pipeline; `npm run audit` is the full repository verification gate required on each product PR's exact head.
- Use focused tests during iteration. Common commands include `node --test test/<focused_test>.js`; run the full audit and all applicable required CI checks at the phase/PR boundary.
- `npm run gen:registry` regenerates the topic registry from source inputs. Edit topic leaves or MCQ sets, then regenerate; never hand-maintain generated indexes.
- `npm run clean:mcqs` runs the MCQ-bank sanitation step; the canonical test pipeline also performs its required preparation.
- For browser-facing changes, use the real application with Playwright/Chromium. Exercise actual controls and state transitions, including refresh/recovery and relevant desktop/mobile viewports. Fixture-only DOM tests or screenshots are not visual acceptance.
- For visual changes, inspect rendered application output at desktop and mobile viewports, including narrow mobile where affected. Check geometry, text, clipping, overflow, and interaction states.
- For physical generation, validate the complete physical state: construct canonical values, select display units, neatify only within feasible domains and coupled constraints, recompute dependent values, and validate the final state. Use an independent domain-law oracle and SI, US, and mixed-unit cases where applicable.
- Apply adversarial verification to relevant boundaries: zero/near-zero, sign changes, extremes, precision, malformed/missing/duplicate/contradictory data, alternate paths, stale state, interrupted operations, and recovery. Preserve every discovered counterexample as a regression. Never weaken a test to obtain a green result.
- Static inspection is not test execution. Do not claim a test, browser check, visual inspection, physical validation, or deployment unless exact evidence was observed.


## Codespaces execution protocol

Every Codespaces task or probe recorded in an issue must include its complete repository-preparation sequence **inside the runnable command block**, before any task-specific command. State the exact target branch and expected baseline SHA in the issue text and repeat the branch selection in the code block; never rely on a separate setup block or an assumed current checkout.

### Required preflight sequence

1. Start from the repository root and inspect the current branch and worktree.
2. Preserve any tracked or untracked user changes before switching branches. If the worktree is dirty, create a clearly named stash with `git stash push --include-untracked`; do not discard, overwrite, or silently relocate user work. Report the stash name so it can be restored deliberately.
3. Fetch and prune remote refs with `git fetch --prune origin`.
4. Explicitly switch to the issue's named target branch. If no local branch exists, create it tracking the matching `origin/<branch>`.
5. Update only with fast-forward semantics (`git pull --ff-only`); never force-pull, reset, or rewrite local history to make the checkout match.
6. Verify the active branch, worktree status, exact `HEAD` SHA, and required runtime/tool versions before running the probe.
7. Keep probe changes isolated. Do not commit temporary instrumentation or generated artifacts unless the issue explicitly authorizes a product change. After execution, record results and inspect `git status`; retain or revert only the task's own temporary changes, never unrelated user work.

### Copy-ready shell preflight

Every issue's task-specific shell block must begin with this pattern, substituting its exact branch and issue-specific stash label:

```sh
set -euo pipefail
TARGET_BRANCH="main"
STASH_LABEL="pre-codespaces-ISSUE-<number>-$(date -u +%Y%m%dT%H%M%SZ)"

# Inspect first; preserve rather than discard any existing work.
git status --short --branch
if [[ -n "$(git status --porcelain)" ]]; then
  git stash push --include-untracked -m "$STASH_LABEL"
  echo "Preserved pre-existing work in stash: $STASH_LABEL"
fi

# Refresh remote knowledge and switch explicitly to the requested branch.
git fetch --prune origin
if git show-ref --verify --quiet "refs/heads/$TARGET_BRANCH"; then
  git switch "$TARGET_BRANCH"
else
  git switch --track -c "$TARGET_BRANCH" "origin/$TARGET_BRANCH"
fi
git pull --ff-only origin "$TARGET_BRANCH"

# Fail closed if the checkout is not what this issue requested.
test "$(git branch --show-current)" = "$TARGET_BRANCH"
git status --short --branch
git rev-parse HEAD
node --version
```

Do not use destructive cleanup shortcuts such as `git reset --hard`, `git clean -fd`, or force checkout as generic preparation. A clean worktree is achieved by preserving existing work, not deleting it. If the target branch is not available remotely, stop and report the missing ref instead of silently switching to another branch.

## Performance measurement

- Profile before optimizing. Correctness tests and coverage must remain intact.
- Compare only like-for-like runs: same commit context, Node/browser version, runner/device class, topic/data volume, viewport, CPU/network throttling, warmup, and repetition count.
- Report median and p95, preserve raw JSON/artifacts, and record the environment and configuration. CPU benchmarks do not measure browser rendering, layout, paint, animation, or mobile frame pacing.
- For browser profiling, measure cold load and representative interactions with repeated runs on desktop and mobile; inspect long tasks, scripting, layout, paint, and dropped frames. Device emulation is not a substitute for real-device confirmation.
- Respect reduced-motion settings. Performance improvements must not weaken functional, mathematical, accessibility, or unit invariants.

## Documentation maintenance

- Keep the README concise: product purpose, architecture-level orientation, product-wide invariants, and links to detailed contracts.
- Keep detailed, stable product behavior in its owning `docs/` specification. Avoid duplicate rules across documents; link to the owning contract instead.
- Keep this file limited to repository workflow and local verification/delivery conventions.
- Keep current plans, task chronology, operating decisions, and verification evidence in the canonical GitHub issues and PRs.
- When a product contract changes, update its owning documentation with the implementation and tests. Re-read the changed documentation and inspect the final diff before opening the PR.

## Topic authoring

- Topic source folders define curriculum taxonomy. A topic leaf owns its variable schema, canonical equation inventory, and independent ground-truth generator. Do not add subject/category barrel files or manually maintain generated manifests.
- A declared `categoryPath` must match the actual directory hierarchy. Shared equations retain one canonical identity; taxonomy metadata belongs to the topic manifest, not equation objects.
- Include solver-capable and derivation-only equations in the canonical inventory. Let the shared graph engine discover reachable targets; do not hardcode givens, starting points, or goal lists.
- Keep incompatible physical assumptions or operating regimes in separate topic leaves. One generated physical system must satisfy all solver-capable equations in its connected state.
- Generate ground truth independently of the solver. Construct canonical physical values first; project display units only at representation boundaries. Select display units after raw physical values exist, constrain sampled/rounded givens to physical domains and coupled constraints, recompute dependent values, and validate the final state.
- Declare physical domains and cross-variable constraints in schema/equation metadata at the canonical unit boundary. Do not impose blanket positivity on quantities whose sign is physically meaningful. Validate source states, rounded givens, and solved outputs.
- Source engineering constants, table values, and coefficients. Keep reference-only coefficients separate from governing equations unless a sourced, classified, validated model explicitly makes them governing relations.
- Validate schema hygiene, equation coverage, solver reachability, independent numerical ground truth, physical domains, and SI/US/mixed-unit behavior. Add regression tests for every changed topic contract.
- Read [Architecture](docs/architecture.md), [Units and Formulas](docs/units-and-formulas.md), and the relevant domain contract before changing a topic. Those documents remain authoritative for detailed product semantics.

## Repository-specific tooling

The context helper in `scripts/fulfill_ctx.js` is a navigation aid, not an authority. Its command handler defines the supported syntax. Check the current handler before using directives such as `OUTLINE`, `READ`, `GREP`, `TOPIC`, `REGISTRY`, `GRAPH`, `DERIVE`, `UNIT`, `CONVERT`, `SOLVE`, or `HYGIENE`. Source code, tests, and product documentation remain authoritative.

### SA-01 — Permanent standing approval for PR merges

The owner grants permanent standing approval under CORE_RULES.md I-10(b) for the agent to merge pull requests into the repository's default branch without requesting separate approval for each PR.

This approval is conditional on the agent independently verifying:
- The exact PR head has passed all applicable required checks.
- The complete diff and relevant review discussion have been inspected.
- No unresolved blockers, failing checks, or unaddressed review requests remain.
- The PR's base and head are current and have been revalidated immediately
  before merging.
- The merge is consistent with repository governance and the applicable Master Plan and integration queue.

The agent may select the appropriate merge method.

This approval does not authorize direct pushes to the default branch, force-pushes, enabling auto-merge, changes to workflows or governance files, changes to secrets, permissions, branch protection or repository settings, or deployments. Those remain subject to their separate approval requirements.

The owner may revoke or modify this standing approval at any time.
