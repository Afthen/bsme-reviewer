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

- This branch is the canonical, versioned operating environment for AI agents. The root AGENTS.md on main is only a bootstrap pointer to this branch.
- Agents must fetch/read this branch's AGENTS.md and required directives before substantive work, even when operating from a product or feature branch.
- Keep product source and canonical domain documentation on main/engineering branches; this branch is never merged and may retain historical inherited files only as context.

- Keep this board high-level; put implementation detail and durable history in conversation.md.
- ai/operating-system is the canonical AI control-plane branch; never merge it into main. Maintain AGENTS.md, directives/, TASKS.md, conversation.md, decisions/, and handoffs/ here. Do not add product code or product-domain documentation.
- Code changes use isolated branches and PRs to main; pending-aggregates-quiz-bee is read-only.
- Read the User task inbox at every resumed session and every micro-task boundary. Process QUEUE: SYNC immediately.
- Use WAITING for CI, review, or engineering dependencies. Reserve User decision needed for genuine blocking questions that require the user's input; do not put implementation tasks or ordinary CI failures there.
- Keep independent branches moving while CI runs. A status checkpoint does not end an active work cycle.
- Run targeted tests during iteration, then exact-head full, browser, and visual verification at phase completion. Attack the app as both a malicious and an inexperienced user; turn discovered failures into invariant-level fixes and regressions.
- Do not merge without the repository's required authorization.
