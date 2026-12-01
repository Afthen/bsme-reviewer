# BSME Reviewer — Task Board

Keep this file short and scannable. Design details, investigations, decisions, and history belong in [conversation.md](conversation.md).

## Current focus

- **CI-038 — Powerplant Design diagrams** — IN PROGRESS · [PR #138](https://github.com/Afthen/bsme-reviewer/pull/138). Topic-linked boiler, Brayton, Diesel-cycle, feedwater-heater, combustion, plant-energy-balance, wind, and chimney diagrams. Exact-head model tests pass; real-app visual and browser checks are running.
- **CI-037 — Unified Study activity selector** — READY FOR REVIEW · [PR #137](https://github.com/Afthen/bsme-reviewer/pull/137). Activity modes are multi-select controls in Topics & Mastery; curriculum scope remains in the mastery tree; MCQ banks remain separately selected. Exact-head full matrix and rest audit passed.
- **Powerplant Design curriculum** — IN PROGRESS · prioritize Powerplant Design topics, process diagrams, and adversarial end-to-end study workflows. Machine Design work remains preserved, not active focus.

## Maintained workstreams

- **CI-033 — Engineering unit catalog** — WAITING · PRs #127 and #132–#136. The shared derivation matrix still has numeric mismatches; keep the volume/capacity work stacked until the result-frame issue is resolved.
- **CI-035 — Equation identification** — WAITING · the all-valid-path/frontier correction is integrated into #137; preserve the remaining parent/stacked history until dependencies are reconciled.
- **CI-036 — Shaft application reference** — WAITING · [PR #129](https://github.com/Afthen/bsme-reviewer/pull/129) holds Main / Line / Short reference data; [PR #140](https://github.com/Afthen/bsme-reviewer/pull/140) adds the selectable reference panel. Targeted tests are green; Machine Design is no longer the active curriculum focus.
- **CI-034 — Mobile Enter behavior** — READY FOR REVIEW · [PR #130](https://github.com/Afthen/bsme-reviewer/pull/130). Automated mobile-browser checks pass; physical-device keyboard verification remains outstanding.
- **CI-005 — Quiz-bee source extraction** — DEFERRED · source PDFs remain inaccessible through the current connector/runtime path.

## Operating rules

- `ai/operating-system` is the sole AI-agent entry point and control plane. It must never be merged, rebased, cherry-picked, or otherwise integrated into `main`.
- Never open, propose, or approve a PR with `ai/operating-system` as its head or base. All product PRs must originate from an implementation branch created from the exact inspected `origin/main` head and target `main`.
- Shared engineering contracts on `main` (including `docs/continuous-improvement-protocol.md` and the branching/testing/cleanup workflow in `docs/development.md`) apply to humans and AI equally; preserve and follow them.
- AI-specific onboarding and coordination remain on this branch. This is an agent operating rule, not a GitHub-enforced ruleset or required status check. Do not claim technical merge protection exists.
- The branch contains only `AGENTS.md`, AI directives, `TASKS.md`, `conversation.md`, AI decisions, and AI handoffs. Do not add product code, tests, product documentation, build tooling, or deployment files.
- Agents must be given this branch as their initial branch and read its entry point, directives, task board, and inbox before substantive work.
- Create a separate product worktree/branch from the exact current `origin/main` head for all implementation and product-documentation work.
- Return to this branch only to maintain AI task status, conversation history, decisions, and handoffs.
- Read the User task inbox at every resumed session and every micro-task boundary. Process `QUEUE: SYNC` immediately.
- Use WAITING for CI, review, or engineering dependencies. Reserve User decision needed for genuine blocking questions that require the user's input.
- Keep independent branches moving while CI runs. A status checkpoint does not end an active work cycle.
- Run targeted tests during iteration, then exact-head full, browser, and visual verification at phase completion. Attack the app as both a malicious and an inexperienced user; turn discovered failures into invariant-level fixes and regressions.
- Do not merge without the repository's required authorization.