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
| Live repository operating policy and issue index | [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145) |
| Live structural roadmap and candidate Master Plan root index | [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145) |
| Live open PR/branch inventory and exact-head review evidence | [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145) |
| Requirements, decisions, progress, blockers, and task-specific evidence | The relevant task/workstream issue and PR |

Do not create competing project-context files, duplicate issue indexes, or copy volatile operating state into this file. Issue #145 owns the live issue index, volatile status, and current execution coordination. This file owns stable repository workflow; consult #145 for current task sequencing and status.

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

## Active integration queue (E-12)

The canonical live queue field is the **Active integration slot** section in [Issue #145 — AI Work Hub](https://github.com/Afthen/bsme-reviewer/issues/145). Keep volatile candidate state there, not in this file. This section defines only BSME's recording and transition procedure; the universal invariant remains in `CORE_RULES.md` E-12.

### Candidate throughput and integration boundary

- **Independent work may coexist:** The one-agent rule in `CORE_RULES.md` M-08 limits concurrent reasoning/execution agents, not the number of independently actionable workstreams. The single integration slot in E-12 limits final-integration sequencing, not focused development.
- **Multiple focused candidates are permitted:** The single agent may move sequentially between independently actionable candidates, maintaining separate focused branches and multiple open or draft PRs. Each candidate retains its own governing Master Plan issue, scope, dependencies, and evidence. Do not bundle unrelated candidates merely to preserve a one-PR queue.
- **Blocked work does not freeze unrelated work:** When a candidate is waiting on a concrete dependency, owner-controlled evidence, review, or other blocker, record it as blocked and proceed to another candidate only when that work is genuinely independent and within the authorized priority envelope. Resume the blocked candidate when its stated clearing event occurs.
- **One final-integration candidate:** At most one PR may be designated `active` and occupy the final-integration slot. Other candidates may be `focused`, `queued`, or `blocked`; they must not perform competing final-integration sequencing while the slot is occupied. An empty slot does not trigger automatic promotion.
- **Use stacks only for real dependencies:** Use native stacked branches/PRs when a reviewable increment technically depends on an earlier unmerged increment. Keep unrelated candidates on independent branches. Maintain explicit parent/base relationships and apply E-13's exact-head, diff, checks, and post-merge retarget/revalidation requirements to every affected stack member.
- **Keep the live inventory complete:** Record every active implementation branch and every open PR in #145, including draft PRs and their candidate root, branch/PR, status, dependencies, blocker/next event, and exact head when available. Keep the single active-slot field and the non-active inventory synchronized after branch/PR creation, status/base/head changes, merge, or closure.

Maintain these fields together in #145:

- **Active integration candidate:** exactly one PR entry, or `EMPTY`. When occupied, identify the PR, branch, governing Master Plan issue, target/base, and the exact head SHA selected for final integration work.
- **Other open PRs (non-active):** list every other open PR with exactly one local status: `focused`, `queued`, or `blocked`. Include the dependency or concrete blocker/next event where relevant. Draft PRs remain non-active unless explicitly selected.
- **Last slot transition:** record the date, previous and new designation, reason, and the relevant PR/base/head evidence. Update this with the slot field in the same issue-body edit.

### Status and transition procedure

- `focused`: implementation or review is still being developed; it is not undergoing final integration.
- `queued`: a reviewable PR is waiting for explicit promotion to the active slot. Queue order is informational, not an automatic promotion order.
- `blocked`: a named prerequisite, dependency, owner-assisted acceptance, or required evidence is outstanding. State the blocker and the event that will clear it.
- `active`: reserved for the single PR explicitly named in **Active integration candidate**. No other PR may carry this status.

Promote a queued PR only after inspecting its governing issue/plan and relevant dependency graph; confirming its target and base against the current `main` (or intended stack parent); checking the exact PR head and complete diff; confirming applicable exact-head checks, reviews, complete comment/review threads, and absence of unresolved blockers; and recording the designation in #145. Revalidate the exact base/head immediately before integration. A promotion is a queue decision, not merge approval.

Before replacing an active candidate, explicitly release or demote it in #145 first. Record the transition and then designate the successor in the same canonical queue update; never leave two active entries, even transiently in the recorded state. Do not promote automatically because a PR is next in a list, has passing checks, is marked ready, or is the only open PR.

Release the slot when the candidate merges, closes/withdraws, or is deliberately returned to focused/queued work. Immediately reconcile #145's active field and non-active PR list after a PR opens, changes status/base/head, merges, or closes. If a selected candidate's base or head changes, mark its prior exact-head validation stale and do not continue final integration until the new state is revalidated. For stacked PRs, only one stack member may occupy the slot; revalidate and retarget each successor after its parent changes or merges.

An `EMPTY` slot is valid. It does not authorize automatic promotion, merging, default-branch writes, or bypassing any I-10 approval gate.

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
