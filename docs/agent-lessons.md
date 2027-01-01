# Agent lessons

Canonical lessons log. One file. Update entries in place; do not append receipts or changelogs.

Required fields per entry: Date, Area, Order or process issue, Repetition, Fix, Status.

## Deploy gate
- Date: 2026-12-30
- Area: deploy
- Order or process issue: Pages deploy was configured as workflow_dispatch-only, so merges did not publish until a manual check.
- Repetition: Any workflow whose trigger is narrower than the event it should guard.
- Fix: After any merge, compare release.json sourceSha with main; make the machine check part of CI.
- Status: closed

## Alias paths on a subpath
- Date: 2026-12-30
- Area: pages subpath
- Order or process issue: Import map aliases were written root-absolute before verifying subpath deployment.
- Repetition: Any new alias or asset path added without a subpath boot check.
- Fix: Keep aliases relative to the site base; enforce with test/site_base_paths_test.ts and the subfolder boot check.
- Status: closed

## Windows path handling
- Date: 2026-12-30
- Area: Windows paths
- Order or process issue: URL paths were passed to path.resolve and generated .cjs used backslash escaping.
- Repetition: Any script that mixes URL paths with filesystem path helpers or generated CommonJS.
- Fix: Do not pass URL paths to path.resolve; test on both path separators.
- Status: closed

## Local full test hang
- Date: 2026-12-30
- Area: browser tests
- Order or process issue: The full derivation matrix was run locally on Windows before the affected tests.
- Repetition: Any broad browser or matrix run on Windows.
- Fix: Run only affected tests first with npm run test:changed, then use CI for the full matrix.
- Status: open

## Silent long turn
- Date: 2026-12-30
- Area: agent runs
- Order or process issue: A long turn produced no progress output and was interrupted by a runner restart.
- Repetition: Any long-running check or migration left in the foreground.
- Fix: Report a one-line status when resuming after a runner restart, keep turns short, start long checks in the background.
- Status: open

## Workflow required compiled governance output
- Date: 2026-12-30
- Area: CI governance
- Order or process issue: A workflow required generated CommonJS before building it.
- Repetition: Any step that loads generated output before the build step.
- Fix: Build governance scripts with npm run build:tooling before any step that requires them, or avoid requiring generated output.
- Status: closed

## Agent guidance verifier generalisation
- Date: 2026-12-30
- Area: agent guidance
- Order or process issue: Reusable checks were mixed into a candidate-specific verifier before splitting.
- Repetition: Any refactor of a verifier that combines candidate and reusable checks.
- Fix: Keep reusable checks in validateAgentGuidance and call it from validateSnapshot; run typecheck:node after refactoring.
- Status: closed

## Required CI check names
- Date: 2026-12-30
- Area: CI required checks
- Order or process issue: Required check names were chosen from a list before confirming each check reports on every PR.
- Repetition: Any change to required checks or branch protection.
- Fix: Before a check becomes required, confirm on a real pull request that it has reported on the current head; prefer checks from a workflow that always runs.
- Status: open

## Governance and inventory before first push
- Date: 2026-12-30
- Area: strict TypeScript migration
- Order or process issue: Governance or inventory work ran after the first push, so CI failed on a baseline that should have been refreshed first.
- Repetition: Any migration that regenerates inventory or governance output.
- Fix: Run build, the relevant inventory sync, and the affected test file before the first push, not after CI reports.
- Status: open

## Service worker change without harness update
- Date: 2026-12-30
- Area: browser harness
- Order or process issue: A network behaviour change landed without first updating the browser harness that depends on it.
- Repetition: Any change that alters fetch or caching.
- Fix: When a change alters fetch or caching, update the harness and run the affected browser check in the same push.
- Status: open

## Browser scripts need python3 on Windows
- Date: 2026-12-30
- Area: browser tests
- Order or process issue: verify_github_interface and verify_study_persistence spawn python3, which resolves to the Microsoft Store stub and exits 9009 on Windows.
- Repetition: Any browser script that spawns python3 on a Windows host.
- Fix: Put a working python3 executable first on PATH for local browser checks (the py launcher copied as python3.exe), or use a Node static server.
- Status: open

## Changed test TypeScript not selected by test:changed
- Date: 2026-12-30
- Area: test selection
- Order or process issue: test:changed maps changed src/*.ts paths to generated .js but does not map test/*.ts, so modified browser test files are skipped and only run_hygiene is selected.
- Repetition: Any change to a test/*.ts file when running test:changed before commit.
- Fix: Run the modified test file directly until canonicalGeneratedSourcePath maps test/*.ts to *.js.
- Status: open

## Baseline drift on shared working trees
- Date: 2026-12-31
- Area: strict TypeScript migration
- Order or process issue: The TypeScript migration baseline is regenerated with leftover build files from other branches, so typescript_migration_inventory_test.js fails in CI.
- Repetition: Any baseline regeneration on a working tree that contains build output from other branches.
- Fix: Regenerate the baseline in a clean git worktree built from origin/<branch>.
- Status: open

## PRs left behind main
- Date: 2026-12-31
- Area: pull request readiness
- Order or process issue: A green PR cannot merge while its base is old, and the API only says required checks are expected.
- Repetition: Any PR whose base is not the newest main.
- Fix: Compare the PR base with newest main before calling a PR ready, and update or merge main first.
- Status: open

## Branches touching the same baseline JSON
- Date: 2026-12-31
- Area: strict TypeScript migration
- Order or process issue: Branches that edit the same baseline JSON conflict with each other in series.
- Repetition: Any branch that changes scripts/typescript-migration-baseline.json alongside other work.
- Fix: Keep the baseline file change alone in a small commit so the conflict is trivial.
- Status: open

## Green PRs wait on merge despite green checks
- Date: 2026-12-31
- Area: PR merge
- Order or process issue: A green PR sat unmerged because the merge call reported "4 of 4 required status checks are expected" even when all four checks were success and the base equaled main.
- Repetition: Any PR merge where the required-checks message appears while all checks are green and the branch is current with main.
- Fix: When that message appears with green checks, update the branch once, then merge; do not hunt for a missing check. Retry later if the update does not clear it.
- Status: open

## Material 3 styles authored fresh per screen
- Date: 2026-12-31
- Area: styles
- Order or process issue: The Problem screen's Material 3 block had to be authored fresh because styles/material3.css on main held only the Study styles.
- Repetition: Any token rollout slice where the shared CSS file does not yet contain a prior screen's block.
- Fix: Land one screen's token block per slice, and keep each screen's block self-contained.
- Status: closed

## Branch conflict on documentation index and baseline JSON
- Date: 2026-12-31
- Area: merge
- Order or process issue: A branch conflicted with main on both docs/documentation-index.md and scripts/typescript-migration-baseline.json because the baseline is regenerated by a script.
- Repetition: Any branch that touches a doc index or a script-regenerated baseline at the same time as main.
- Fix: Regenerate the baseline in a clean worktree after merging main, and commit only the regenerated file.
- Status: open

## Provider error cut a response mid-stream
- Date: 2026-12-31
- Area: agent runs
- Order or process issue: A provider error cut a response mid-stream, and the chat had to re-verify its own working state before committing.
- Repetition: Any long turn or network-dependent step that can be interrupted.
- Fix: Commit setup and each finished file as you go, so a cut response costs no rework.
- Status: closed

## MCQ gap pick depends on reading the map
- Date: 2026-12-31
- Area: documentation
- Order or process issue: The MCQ gap pick only worked because the chat read docs/pedagogy-screen-map.md first and found the Problem point was already covered.
- Repetition: Any gap-selection task that relies on a map or index document.
- Fix: Read the map before choosing a gap.
- Status: closed

## Shared and stale git worktrees
- Date: 2026-12-31
- Area: worktrees
- Order or process issue: Another process switched branches in the same worktree while a chat worked, and a stale worktree held a branch at an old main commit so the branch had to be reset before a stashed change could be reapplied.
- Repetition: Any task that edits a branch in a worktree shared with another chat or reused from an earlier run.
- Fix: Create one clean worktree per branch from origin/<branch> before edits, start it from newest origin/main, and remove it after merge.
- Status: open

## Build output changes the migration baseline
- Date: 2026-12-31
- Area: strict TypeScript migration
- Order or process issue: The migration baseline was regenerated after npm run build emitted gitignored JS into src/, so the baseline changed again and had to be regenerated in the right order.
- Repetition: Any baseline regeneration that runs before the build step.
- Fix: Run npm run build first, then regenerate scripts/typescript-migration-baseline.json, then commit only the regenerated file.
- Status: open

## Chromium launched once per browser case
- Date: 2026-12-31
- Area: browser tests
- Order or process issue: Browser scripts launch Chromium once per case, so a 45-case evidence run is slow.
- Repetition: Any local run of the full browser evidence case set.
- Fix: Run only the affected browser case locally and let CI run the full case set.
- Status: open

## Report the real pushed head SHA
- Date: 2026-12-31
- Area: agent reporting
- Order or process issue: A chat said a branch was pushed while the branch had zero commits, so the reported "head" was main's SHA.
- Repetition: Any push or handoff report.
- Fix: Run git rev-parse HEAD on the branch after the push and report that exact value.
- Status: open

## Hand-written JavaScript copy of a TypeScript source
- Date: 2026-12-31
- Area: strict TypeScript migration
- Order or process issue: A chat wrote a hand-written .js copy of a .ts file to make a fix land and did not run npm run verify:agent-rules; AGENTS.md line 84 bans committing generated JS and line 99 lists the machine checks.
- Repetition: Any fix that touches TypeScript source or build output.
- Fix: Fix the .ts source, build with npm run build, and run npm run verify:agent-rules before you push.
- Status: open

## Whole test suite run locally
- Date: 2026-12-31
- Area: test selection
- Order or process issue: A chat ran the full test runner twice to check one change, and both runs timed out; scripts/ci/run_tests.js with a name filter still starts every test file.
- Repetition: Any local test run for a single changed file.
- Fix: Run one test file directly with node --import ./scripts/ci/alias_loader.mjs test/<name>.js and let CI run the full suite.
- Status: open

## Shared worktree and stash use
- Date: 2026-12-31
- Area: worktrees
- Order or process issue: git worktree and git stash were used in a shared folder where other chats run, so other chats lost work.
- Repetition: Any task in a folder shared with other chats.
- Fix: Make your own worktree from origin/<branch> and keep git worktree and git stash out of the shared folder.
- Status: open

## Polling loops and short wakeups
- Date: 2026-12-31
- Area: agent runs
- Order or process issue: A chat polled in a loop with ScheduleWakeup, including a 1-second wakeup, instead of waiting once.
- Repetition: Any wait for a long-running command or background job.
- Fix: Do not poll; use one wakeup for a real wait, never a wakeup loop or a 1-second wakeup.
- Status: open

## Large terminal output dumps
- Date: 2026-12-31
- Area: tool output
- Order or process issue: A chat dumped tens of thousands of lines of test output and wasted its own context.
- Repetition: Any command that can print a large log.
- Fix: Print counts and failures only, not full logs.
- Status: open

## Unverified bug report before a fix
- Date: 2026-12-31
- Area: issue verification
- Order or process issue: A task said a duplicate topic id was on main, but it was not; the duplicate lived in unmerged PR #1142. A fix was written before checking newest origin/main.
- Repetition: Any task that reports a bug or failure on main.
- Fix: Check the claimed bug on newest origin/main before you write a fix, and record where it really lives.
- Status: open

## Batch 5 — 2027-01-01
- Date: 2027-01-01
- Area: agent guidance
- Order or process issue: Briefs naming a single aggregated skill folder send agents to a non-existent path; the real skills are 24 separate skill folders under **.agents/skills**, each with its own SKILL.md file. Agents lose a step finding out.
- Repetition: Any brief or skill reference that assumes a single aggregated file rather than checking the **.agents/skills** directory structure.
- Fix: Always verify the real path exists under **.agents/skills** before relying on a skill reference; list the 24 concrete skill folders when referencing agent skills.
- Status: open

- Date: 2027-01-01
- Area: worktrees
- Order or process issue: A shared checkout with a dirty worktree makes parallel work collide. Two turns lost edits or worked from the wrong branch. Use a fresh `git worktree` per task and link `node_modules`.
- Repetition: Any task that edits a branch in a worktree shared with other chats or reused from an earlier run.
- Fix: Create one clean worktree per branch from origin/<branch> before edits, start it from newest origin/main, and remove it after merge. Link node_modules in each worktree to avoid hoisting conflicts.
- Status: open

- Date: 2027-01-01
- Area: agent reporting
- Order or process issue: An agent can report a pushed head SHA that never reached the remote. Check `git ls-remote origin <branch>` against the claimed SHA before you report done.
- Repetition: Any push or handoff report where the claimed HEAD SHA is not verified against the remote.
- Fix: Run `git rev-parse HEAD` on the branch after the push and run `git ls-remote origin <branch>` to confirm the SHA was actually pushed before reporting.
- Status: open

- Date: 2027-01-01
- Area: test hygiene
- Order or process issue: `test/run_hygiene_test.ts` needed a repo-level `tmp/` directory that only some CI jobs create. Tests that need a scratch directory must make their own with `fs.mkdtempSync(os.tmpdir())`.
- Repetition: Any test that relies on a scratch directory that CI may or may not provide.
- Fix: Tests that need a scratch directory must create their own with `fs.mkdtempSync(os.tmpdir())` rather than relying on a repo-level `tmp/` directory.
- Status: open

- Date: 2027-01-01
- Area: browser workflows
- Order or process issue: A learner-screen change can break browser workflows on `main` and then block the deploy, because the release gate needs every required workflow green on the exact head. Run the browser journey checks for the changed flow before the PR, or expect a red main.
- Repetition: Any UI or screen change merged into main without first running the browser journey checks.
- Fix: Run the browser journey checks for the changed flow before the PR, or expect a red main. Guard the release gate to fail closed when browser checks are skipped.
- Status: open

- Date: 2027-01-01
- Area: git workflow
- Order or process issue: A squash merge of a stacked branch leaves the upper branch carrying the old commits. Rebase the upper branch with `git rebase --onto origin/main <old-head>`, not a merge.
- Repetition: Any stacked branch merge where the upper branch retains old commits after a squash merge.
- Fix: Rebase the upper branch with `git rebase --onto origin/main <old-head>` instead of a merge, ensuring the upper branch starts fresh from origin/main.
- Status: open
