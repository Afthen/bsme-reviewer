# Agent lessons

Canonical lessons log. One file. Update entries in place; do not append receipts or changelogs.

One entry per pattern. When a chat hits a pattern already in this file, add its report to that entry and raise `Seen` instead of adding a new entry.

Required fields per entry: Date, Area, Order or process issue, Repetition, Fix, Status. Optional field: Seen (how many chats hit this pattern).

## Clean worktree per task
- Date: 2026-12-31, merged 2027-01-01
- Area: worktrees
- Order or process issue: Chats shared one checkout, reused stale worktrees, or ran git worktree and git stash there. Edits collided, edits were lost, and one chat worked from the wrong branch. A stale worktree also held a branch at an old main commit.
- Repetition: Any task that edits a branch in a worktree shared with another chat or reused from an earlier run.
- Fix: Make one clean worktree per branch from origin/<branch> started from newest origin/main, link node_modules from the main checkout, and keep git worktree and git stash out of the shared folder. Remove the worktree after merge.
- Seen: 3 chats
- Status: open

## Baseline regeneration order
- Date: 2026-12-30, merged 2027-01-01
- Area: strict TypeScript migration
- Order or process issue: The migration baseline was regenerated before npm run build, in a tree that held build output from other branches, or in the same commit as other edits. Governance and inventory work also ran after the first push, so CI failed on a stale baseline. Branches then conflicted on scripts/typescript-migration-baseline.json and on docs/documentation-index.md.
- Repetition: Any change that regenerates scripts/typescript-migration-baseline.json or other inventory output.
- Fix: In a clean worktree from origin/<branch> on newest main: npm run build, then node --import ./scripts/ci/alias_loader.mjs scripts/build/sync_ts_inventory.js, then commit only the regenerated file, all before the first push. Keep the baseline change alone in one commit.
- Seen: 5 chats
- Status: open

## Run one test file locally and let CI run the full suite
- Date: 2026-12-30, merged 2027-01-01
- Area: test selection
- Order or process issue: The full suite or full derivation matrix run locally on Windows hung or timed out. scripts/ci/run_tests.js with a filter still starts every test file. test:changed maps src/*.ts to built .js but not test/*.ts, so an edited browser test was skipped.
- Repetition: Any local test run for one changed test file.
- Fix: Run the changed test directly with node --import ./scripts/ci/alias_loader.mjs test/<name>.js; a .ts test runs as its built .js path. Let CI run the full suite.
- Seen: 3 chats
- Status: open

## Report the real pushed head
- Date: 2026-12-31, merged 2027-01-01
- Area: agent reporting
- Order or process issue: One chat reported a branch as pushed when the branch had zero commits, so the reported head was main's SHA. Another reported a head SHA that never reached the remote.
- Repetition: Any push or handoff report.
- Fix: After the push, run git ls-remote origin <branch> and report the exact SHA it returns. If the SHA is not there, the push did not happen.
- Seen: 2 chats
- Status: open

## Verify against newest origin/main before you act
- Date: 2026-12-31, merged 2027-01-01
- Area: pull request readiness
- Order or process issue: A fix was written for a duplicate topic id said to be on main, but the duplicate lived only in unmerged PR #1142. A green PR could not merge while its base was behind main. The merge call reported missing required checks while all checks were green and the base equaled main.
- Repetition: Any bug report about main, any PR called ready, and any merge that reports missing checks with green checks.
- Fix: Check the claimed bug on newest origin/main before writing a fix. Compare the PR base with newest main before calling the PR ready, and merge main in first. When the merge call reports missing checks while all are green and the branch is current, update the branch once, then merge again.
- Seen: 3 chats
- Status: open

## Browser checks before a UI change lands
- Date: 2026-12-30, merged 2027-01-01
- Area: browser tests
- Order or process issue: A learner-screen change broke browser journeys on main and blocked the deploy, because the release gate needs every required workflow green on the exact head. A fetch or cache change landed without updating the browser harness that depends on it. Local browser scripts launch Chromium once per case, and they spawn python3, which is a Microsoft Store stub on Windows (exit 9009).
- Repetition: Any UI, fetch, or caching change, and any local browser check on Windows.
- Fix: Run the browser journey checks for the changed flow before the PR. When a change alters fetch or caching, update the harness in the same push. Locally, run only the affected case and put a real python3 first on PATH.
- Seen: 4 chats
- Status: open

## Keep a turn cheap and visible
- Date: 2026-12-30, merged 2027-01-01
- Area: agent runs
- Order or process issue: A chat polled in a loop with ScheduleWakeup, including a 1-second wakeup. A chat dumped tens of thousands of lines of test output. A long turn printed no progress and was cut by a runner restart.
- Repetition: Any wait for a long command, any command that can print a large log, and any long-running check.
- Fix: Wait once for a real wait, never a wakeup loop or a 1-second wakeup. Print counts and failures only. Start long checks in the background and report a one-line status when you resume.
- Seen: 3 chats
- Status: open

## Commit work as you go
- Date: 2026-12-31
- Area: agent runs
- Order or process issue: A provider error cut a response mid-stream before the chat had committed, so the chat had to re-verify its own working state.
- Repetition: Any long turn or network-dependent step that can be interrupted.
- Fix: Commit setup and each finished file as you go, so an interrupted turn costs no rework.
- Seen: 1 chat
- Status: open

## Fix the TypeScript source and verify agent rules
- Date: 2026-12-31
- Area: strict TypeScript migration
- Order or process issue: A chat wrote a hand-written .js copy of a .ts file and did not run npm run verify:agent-rules. AGENTS.md bans committing generated JS.
- Repetition: Any fix that touches TypeScript source or build output.
- Fix: Fix the .ts source, run npm run build, and run npm run verify:agent-rules before you push.
- Seen: 1 chat
- Status: open

## Rebase a stacked branch after a squash merge
- Date: 2027-01-01
- Area: git workflow
- Order or process issue: A squash merge of a stacked branch leaves the upper branch carrying the old commits.
- Repetition: Any stacked branch whose lower PR was squash merged.
- Fix: Rebase the upper branch with git rebase --onto origin/main <old-head>, not a merge.
- Seen: 1 chat
- Status: open

## Name the real skill folders
- Date: 2027-01-01
- Area: agent guidance
- Order or process issue: A brief named one aggregated skill folder that does not exist. The skills are 24 separate folders under .agents/skills, each with its own SKILL.md.
- Repetition: Any brief or skill reference that assumes one aggregated file.
- Fix: Run ls .agents/skills first and name real folders such as .agents/skills/principle-*/SKILL.md.
- Seen: 1 chat
- Status: open

## Tests make their own scratch directory
- Date: 2027-01-01
- Area: test hygiene
- Order or process issue: test/run_hygiene_test.ts needed a repo-level tmp/ directory that only some CI jobs create.
- Repetition: Any test that needs a scratch directory.
- Fix: Create the directory with fs.mkdtempSync(path.join(os.tmpdir(), ...)) inside the test.
- Seen: 1 chat
- Status: open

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

## Material 3 styles authored fresh per screen
- Date: 2026-12-31
- Area: styles
- Order or process issue: The Problem screen's Material 3 block had to be authored fresh because styles/material3.css on main held only the Study styles.
- Repetition: Any token rollout slice where the shared CSS file does not yet contain a prior screen's block.
- Fix: Land one screen's token block per slice, and keep each screen's block self-contained.
- Status: closed

## MCQ gap pick depends on reading the map
- Date: 2026-12-31
- Area: documentation
- Order or process issue: The MCQ gap pick only worked because the chat read docs/pedagogy-screen-map.md first and found the Problem point was already covered.
- Repetition: Any gap-selection task that relies on a map or index document.
- Fix: Read the map before choosing a gap.
- Status: closed
