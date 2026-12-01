# BSME Reviewer — Task Board

Keep this board short and scannable. Detailed design, investigation, and history belong in `conversation.md`.

## Status key
- **INBOX** new user input
- **READY** eligible to start
- **IN PROGRESS** active
- **WAITING** CI/review/dependency pending
- **BLOCKED** needs a user decision
- **DONE** verified
- **DEFERRED** intentionally postponed

## User task inbox
- you've misunderstood the purpose of the # Blocked. That's is more so for blocking questions. Implementation questions/decisions that needs my input in order to proceed. Remove that, as well as being sure to handle this QUEUE: Sync. Also, clean this md file. I've already specified this as a rule before, but this is for short, bulleted, high level overview of things. For long horizon and low level things, that's what the conversation.md is for. 

## Priority order

| Priority | Task | Status | Current note |
|---|---|---|---|
| 1e | CI-026 — Study mode and every activity-type refresh persistence audit | DONE | PR #110 merged as `2a9489c576028220cb2d7a9dc0118a5fdbc5ef47`; targeted #46573441587, browser #46573441557, visual #46573441739, and exact-head full #46573817021 all passed. Covers all top-level modes, all Study presets/rounds, and active problem/MCQ/equation/unit-conversion refresh checkpoints; wrong/partial problem feedback persists as model state |
| 1f | CI-027 — Real-app Playwright interaction testing | DONE | PR #113 merged as `d64be450de81df011cc49fdacb5ec2699722e72f`; exact-head full #46575590693 and real Chromium browser #46575590654 passed. Latest integrated main `65ef31c96ad8a2cb8124a5c7370ac8b0062f267f` passed full `npm test` and GitHub Pages deployment in run #46582742596 |
| 1g | CI-029 — Equation-identification reasoning integrity | DONE | PR #114 merged as `63a59ea2feeab3194c1d87e88c421cbc4efdd0a0`. Exact-head full #46576430474 (16 shards + full audit) and Chromium browser #46576430488 passed; post-merge main full #46578287960, browser #46577949584, and Pages #46578288050 passed |
| 1j | CI-031 — Changed-file selector full-history fetch | DONE | PR #123 merged as `adb9813a71f64640382ac1e0ddb9ed178fb2b62f`; targeted selector #46579193545 and exact-head full audit #46579310975 passed (918 tests, 0 failures, 16/16 matrix shards, aggregate gate). Latest integrated main full `npm test` and Pages deployment passed in run #46582742596 |
| 1k | CI-032 — Composite Study recipe scenario persistence | DONE | PR #126 merged as `65ef31c96ad8a2cb8124a5c7370ac8b0062f267f`; targeted #46582195635, Chromium browser/desktop-mobile benchmarks #46582195638, exact-head full audit #46582563225 (918 passed, 0 failed; 16/16 matrix shards) passed. Latest integrated main full `npm test` and Pages deployment passed in run #46582742596 |
| 1l | CI-033 — Comprehensive engineering unit catalog | IN PROGRESS | PR #127 remains the parent milestone; #132 and #133 are stacked follow-ups. PR #135 adds the NIST B.9 volume/capacity family but its matrix exposed a shared RHS result-frame mismatch. PR #136 isolates the derivation fix; targeted CI passed on exact head `f350eef1396f0dafae8fc50448b88b42069767b3`; exact-head full matrix/rest #46628923504 is in progress. Keep #135 unmerged until #136's full matrix passes, then retarget #135 to #136 and rerun. CI-035 remains a browser-acceptance dependency; no merge without user authorization. |
| 1m | CI-034 — Mobile numeric-keyboard Enter behavior | READY FOR REVIEW | PR #130 is ready for review. Targeted tests passed; Browser Performance Baseline and Spatial Diagram Visual Verification passed. Mobile Chromium confirmed Enter/Done submits in place and Tab navigates. Physical Samsung-device validation remains outstanding. |
| 1i+ | CI-035 — Equation-selection target reachability and non-poisoning choices | IN PROGRESS | PR #128 (`fix/ci-035-equation-selection-frontier`) remains the parent workstream and its branch was not modified. Review found that its target trace retains only shortest-depth producers, falsely rejecting longer valid routes, and mislabels already-known outputs as `not_on_target_path`. Stacked PR #131 (`fix/ci-035-all-valid-target-paths`) fixes both with path-sensitive acyclic tracing and distinct lock reasons; targeted CI passed 264/264, including the longer-route and circular-detour regressions. Keep #131 stacked until #128 is resolved, then retarget and run browser acceptance. CI-033 remains blocked until the integrated equation-selection browser journey passes. |
| 1n | CI-036 — Shaft application allowable-stress reference data | READY FOR REVIEW | PR #129 is ready for review. Latest exact-head targeted suite passed 500/500 and rendered-visual verification passed. The Main/Line/Short data is canonical topic-system data; `systemOptions` now flows through `generateProblem` without overriding SI/US/MIXED mode. Browser baseline remains blocked by the separate CI-035 composite equation-path failure; do not merge until the stacked equation-selection fix is integrated and browser acceptance passes. |
| 1i | CI-030 — Equation assessment result isolation | DONE | PR #125 merged as `1d2bd6d1a0879c346a3a52d542d2c394f90f7003`; exact-head full audit 917 passed/0 failed, 16/16 matrix shards and aggregate gate passed (#46579991320); Chromium browser checks passed (#46579726699). Integrated main `npm test` and Pages deployment passed in #46582742596 |
| 1h | CI-028 — Learner knowledge isolation + bevel gears | DONE | PR #120 merged as `c806c35d4a23928afa59426e098bbc80c4b8b025` from exact head `b2183fa34e6f4d412569ad48c0ff376eabae6efc`. Full audit: 918 passed, 0 failed; all 16 derivation-matrix shards passed; spatial visual verification passed across six viewports and actual app diagrams; Playwright browser passed equation-selection, Study mode/topic persistence, real unit-label click-through, and desktop/mobile startup benchmarks. Post-merge main full #46578287960, browser #46577949584, and Pages #46578288050 passed |
| 1 | CI-001 — Audit retained branches | DONE | [Audit](conversation.md#priority-ordered-branch-audit-refresh) |
| 2 | CI-002 — Integration, repo audit, docs alignment | DONE | [Verification](conversation.md#priority-2-complete--post-merge-verification-green) |
| 2a | CI-018 — Constraint-aware neatification | DONE | PRs #98/#99/#101 merged; final main CI #46525352865 and Pages #46525352898 passed |
| 2b | CI-019 — XMB constellation UI | DONE | PR #100 merged as `a4a4fb47`; exact full CI #46524322842, main CI #46524618258, Pages #46524618219 passed |
| 2c | CI-020 — Fathom unit registry | DONE | PR #102 merged as `b31e86d8`; exact full CI #46525007258, main CI #46525352865, Pages #46525352898 passed |
| 1a | CI-021 — Classroom readiness: UI/UX, performance, Machine Design correctness | DONE | PR #104 `8a5e323f`; exact PR full #46531440649, post-merge main full #46531969821 (835 tests + 16 shards), browser #46531969756, and Pages #46531969799 all green |
| 5 | CI-003 — Unified Study experience | DONE | PR #91 merged; exact full CI and post-merge main CI/Pages passed |
| 5a | CI-011 — Duolingo-style Study flow | DONE | Problem, MCQ, and equation choice as interleaved activity types in one session; quick presets plus user control |
| 5b | CI-012 — Equation-selection learner activity | DONE | Learner-facing view and Study adapter integrated; weighted mastery callbacks tested |
| 5c | CI-013 — Unit-conversion activity | DONE | PR #92 merged; exact-head full CI #46481190296 and main CI #46481760331 passed; Pages #46481759873 passed |
| 4 | CI-004 — Whole-app performance | DONE | PR #106 merged as `2c0ca5f`; exact-head full #46542798338 and browser #46542783680 passed |
| 4a | CI-015 — System-aware theme and contrast audit | DONE | PR #94 `e51874d`; exact full CI #46512393081, main CI #46513454302, and Pages #46513454173 passed |
| 4b | CI-016 — Unit conversion pair discovery | DONE | PR #97 `eadcc45d`; exact full CI #46519030123, main CI #46519323581, and Pages #46519323836 passed |
| 4c | CI-017 — Browser startup and sidebar profile | DONE | PR #103 merged as `39a88aa6`; initial browser baseline green. PR #104 further improves generated-registry startup/sidebar and records before/after metrics |
| 3 | CI-005 — Quiz-bee material | DEFERRED / BINARY ACCESS BLOCKED | During the PR #125 verification wait, inventoried 33 source PDFs on `pending-aggregates-quiz-bee` (read-only). The GitHub connector only returns UTF-8 text and rejects PDF bytes; the container has no outbound GitHub DNS. No extraction or branch modification performed. Resume only when PDF bytes can be read through an approved source path |
| 1b | CI-014 — Geometric variation, 2D spatial models, and adversarial hardening | DONE | PR #105 merged as `e21874ac`; rebased exact head `a91e15d`; targeted #46570191941, full #46570453813 (16 shards + rest audit), browser #46570191949, and visual #46570191955 passed. Post-merge main full/browser/Pages #46574078206/#46574078257/#46574078158 passed |
| 1c | CI-024 — Machine Design equation-identification DAG UI and KaTeX | DONE | PR #108 merged as `fe777b69`; exact-head targeted #46564182809 and browser #46564182772 passed; latest exact-head full #46564388895 passed (16/16 matrix shards + rest audit + aggregate gate). Post-merge main full CI #46564610599, browser #46564610312, and Pages #46564610589 all passed |
| 1d | CI-023 — Adversarial problem-generation and physical-constraint audit | DONE | PR #107 merged as `1a82a80`; targeted #46566411780 (288/0), browser #46566411768, exact-head full #46566606907 (16/16 shards; rest audit 842/0) passed |

## CI-014 recursive execution tree

- **CI-014 / physical 2D spatial diagrams** — DONE; PR #105 merged and post-merge main checks passed.
  - **014-A / domain model and constraints** — DONE: points, segments, arrows, polygons, circles, dimensions, labels; finite/reference validation; polygon self-intersection checks; deterministic coordinate propagation; explicit failure for underdetermined geometry; SI/US canonical conversion.
  - **014-B / projection and renderer** — DONE: high-level model to accessible SVG; uniform x/y scale; collision-aware labels; responsive model-aspect sizing; desktop/mobile screenshot review passed.
  - **014-C / topic adapters** — DONE: shaft bearing span (L=a+b), randomized spur-gear pitch mesh (C=r1+r2), and thick-walled cylinder section (t=r_o-r_i) integrated into generated problems. Straight bevel pitch-cone geometry is being added in CI-027.
  - **014-D / visual verification** — DONE: 9-model fixture across six desktop/mobile/tablet/landscape viewports and actual app shaft/gear/thick-cylinder desktop/mobile screenshots passed Playwright checks and were visually inspected. Gear label overlap was fixed with a common-tangent pitch-point leader; aspect-aware sizing fixed mobile shaft whitespace.
  - **014-E / integration and evidence** — DONE: generated-problem integration and exact-head full suite #46541023634 passed (16/16 matrix shards + rest audit); visual #46540997625 and browser #46540997825 passed. Canonical adversarial coverage/blind-spots record synchronized from main via merge commit cb0f285.
  - **014-G / adversarial geometry verification** — DONE: polygon topology, numeric extremes, malformed/cyclic inputs, contradictory/underdetermined constraints, metamorphic invariance, mixed units, seeded reproducibility, multilingual label collision/clipping, marker IDs, generic polygon fill, six viewport profiles, and actual app overflow were attacked; all retained regression/visual checks passed.

  - **CI-022 / additional topic adapters** — READY as a separate follow-up; add each family only when its physical geometry and assumptions are unambiguous. Not a blocker for CI-014.

Dependencies: 014-A establishes the stable scene contract; 014-B and 014-C can proceed independently against it; 014-D depends on both; 014-E depends on the visual and full-suite acceptance evidence. Independent CI test shards, browser performance, and visual verification run concurrently. Each workstream is recursively decomposed into reviewable milestones/tasks/microtasks; a parent is never DONE while a required child is open.

## Waiting
- CI-033 browser acceptance is waiting on CI-035: the existing composite Study browser journey can accept an irrelevant shafting equation and then reaches a dead frontier; repair the target-rooted equation-choice path before claiming the complete browser baseline.
## Blocked
- CI-033's real-app browser gate is blocked by CI-035's equation-selection path regression. The pressure-unit click-through is ordered after the Study persistence check in the same browser workflow, so it has not executed yet.

## Done
- **CI-025 — learner-owned equation identification:** PR #109 merged as `891edb1d`. Governing invariant: preserve the learner's decision; separate candidate visibility, mathematical applicability, and assessment. All eligible equations remain selectable; learner proposes equation + output variable; symbolic assessor diagnoses prerequisites, redundant equations, output mismatch, and target irrelevance. Targeted #46570263342, exact-head full #46570351393 (16 shards + rest audit), browser #46570263323, and post-merge main tests/Pages #46572485313/#46572485233 passed.
- **CI-014 integration:** PR #105 rebased onto current main and merged as `e21874ac`; exact-head targeted #46570191941, full #46570453813 (16 shards + rest audit), browser #46570191949, and visual #46570191955 passed. Post-merge main tests/browser/Pages #46574078206/#46574078257/#46574078158 passed.
- **CI-026 — refresh persistence:** PR #110 merged as `2a9489c576028220cb2d7a9dc0118a5fdbc5ef47`. App mode and Study recipe/round preferences persist; active problem, MCQ, equation-selection, and unit-conversion checkpoints resume after refresh. Exact PR full #46573817021, browser #46573441557, and spatial visual #46573441739 passed; post-merge main full #46574078206, browser #46574078257, and Pages #46574078158 passed.
- **CI-027 — Real-app Playwright interaction testing:** PR #113 merged as `d64be450de81df011cc49fdacb5ec2699722e72f`; exact-head full and real Chromium browser checks passed.
- **CI-028 — Knowledge-State Isolation and bevel gears:** PR #111 was superseded/closed without merge; its completed work was integrated through PR #120, merged as `c806c35d4a23928afa59426e098bbc80c4b8b025`. Ground truth remains separate from learner knowledge; derivations substitute only givens and demonstrated answers; the unit converter starts neutral; topic tags persist independently from mastery-tree selection. Straight bevel-gear SI/US relations and pitch-cone spatial model are integrated.
- **Merge authorization update — 2026-12-01:** user clarified that the prior conditional merge authorization applies to all PRs, not only #108. PR #107 merged as `1a82a80`; PR #106 merged as `2c0ca5f`; PR #105 remains open because GitHub reported merge conflicts, not because authorization is missing.
- **CI-014 engineering acceptance:** PR #105 head `cb0f285e6e9237283e9f051d025163e95fd5cd9e`; exact full verification #46541023634 passed (all 16 matrix shards + rest audit), rendered visual verification #46540997625 passed (nine diagrams, six viewport profiles, actual app shaft/spur/thick-cylinder desktop/mobile), and browser baseline #46540997825 passed. Screenshots were downloaded and manually inspected, including the corrected generic polygon fill and multilingual label/leader stress. Three adapters: shaft span, randomized spur gear pitch circles, thick-cylinder radial section. PR intentionally remains open/unmerged pending user authorization.
- **CI-021:** PR #104 `8a5e323f` delivered classroom UI polish, generated-registry startup/sidebar performance, and Machine Design formula/domain checks. Exact PR full #46531440649 (835 passed, 0 failed; all 16 matrix shards and audits green), targeted #46531225219 (480/0), PR browser #46531749103, post-merge main full #46531969821 (835/0; all 16 shards), main browser #46531969756, and Pages deployment #46531969799 all passed.
- **CI-001:** retained branch audit completed; stale branches were not revived.
- **CI-002:** PR #82 `359f282b`; main full CI #46415407912 and Pages #46415409219 passed.
- **CI-003:** PR #91 `bb9bb248` unified Study mode, presets, mixed activity queue, progress/skip/end, summaries, and resume. Exact full PR CI #46473277973 passed; post-merge main full CI #46474371388 and Pages #46474371454 passed.
- **CI-011/012:** learner-facing Study flow and equation-identification activity are DONE. Equation identification uses `phi(-2)` evidence/work exposure; numerical problem-solving weight 1; MCQ mastery separate.
- **CI-013:** PR #92 merged. Separate unit-conversion mastery ledger is persisted independently from formula and MCQ mastery; exact PR full CI and post-merge main/Pages checks passed.
- **CI-015:** PR #94 `e51874d` adds System/Light/Dark themes, OS-following System mode, persistent overrides, semantic contrast-safe palettes, and WCAG AA regression coverage. Exact full CI #46512393081 (814 tests, all matrix shards green), main CI #46513454302, and Pages #46513454173 passed.
- **CI-004 baseline extension:** `perf/ci-004-study-baseline` commit `782b8c0`; workflow #46512923455 passed. Cold unit-pair discovery 125 ms; cached exercise generation 0.122 ms; 200-activity Study queue materialization 0.401 ms; save/load under 0.7 ms. Browser/mobile profiling remains outstanding.
- **CI-004 phase 1:** PR #95 `f88aa785` merged. Full exact-head CI #46517884958 passed (819 tests, 0 failures), main CI #46518382077 and Pages #46518382041 passed. Formula save fell from 13.98 ms to 0.005 ms; append after formula save fell from 27.164 ms to 6.945 ms; incremental append measured 7.176 ms. Full rebuild after external replica writes remains supported and measured 18.522 ms.
- **CI-016:** PR #97 `eadcc45d` merged. Exact full CI #46519030123 passed (820 tests, 0 failures), main CI #46519323581 and Pages #46519323836 passed. Precomputing unit semantic bags reduced cold discovery from 76.742 ms to 52.13 ms in the current benchmark, with all 796 pairs exactly equivalent. Stacked PR #96 was closed because PR #95 had already changed the benchmark/workflow files.
- **CI-006/007:** app baselines and MCQ snapshot optimization merged.
- **CI-009:** PR #89 `53bc2172`; exact full CI #46456686360 and main full CI #46457207919 passed; matrix sharding reduced wall time 65%.
- **CI-010:** US liquid quart `qt` added (¼ US liquid gallon); PR #90 `ff209ce1`; exact full CI #46458741524 passed; main CI #46461041738 and Pages #46461041790 passed.
- **CI-018:** Constraint-aware neatification merged through PRs #98, #99, and #101; final main full CI #46525352865 and Pages #46525352898 passed.
- **CI-019:** XMB constellation UI merged as PR #100 `a4a4fb47`; exact PR full CI #46524322842, main CI #46524618258, and Pages #46524618219 passed.
- **CI-020:** Fathom (`ftm`, aliases `fathom`/`fathoms`) merged as PR #102 `b31e86d8`; exact PR full CI #46525007258, main CI #46525352865, and Pages #46525352898 passed.
- **CI-017:** Browser startup/sidebar baseline merged as PR #103 `39a88aa6`; exact PR full CI #46527686618, browser baseline #46527530038, main full CI #46527986710, main browser #46527986972, and Pages deployment #46527986849 passed.

## Operating rules
- Keep this board concise; link each high-level task to its exact `conversation.md` detail section.
- Archive/task-board branch: `conversation/continuous-improvement`; never merge it. Maintain only `conversation.md` and `TASKS.md` here.
- `pending-aggregates-quiz-bee` is read-only. All code work uses isolated branches and PRs to `main`.
- Canonical documentation changes go directly to `main`; docs-only changes need no tests.
- Run targeted tests during iteration and full verification on the exact final PR head before merge. Main receives full verification after merges; independent green PRs may proceed without waiting for unrelated main runs.
- Read the inbox at every resumed session and immediately after each micro-task. `QUEUE: SYNC` means switch to the inbox as soon as the current micro-task ends; do not wait for tests or larger tasks.
- Parallel agents must introduce themselves in their first response with task ID, scope, base branch/SHA, and working branch. They must not directly edit `conversation.md` or `TASKS.md`; they hand off through their own PR description/comment, and the integration lead records the result in these files.
- Put blocking questions under **Blocked**. Commit with `QUESTION: <TASK-ID> — <short decision>`. Continue independent work; ask only when all remaining work is blocked.
- Keep plans, docs, and chat updates brief. No repeated narration or elaborate plans for routine tasks.
- A status-only reply is a checkpoint, not a reason to end an active conversation turn; continue the next safe micro-task in the same active work cycle. Pause only for a genuine blocker, required user decision, or actual execution boundary; do not imply background execution after the session ends.


## CI-014 adversarial hardening — 2026-12-01

- User added the governing rule: always attempt to break the system; survival of deliberate attacks increases confidence, but finite tests do not prove absolute robustness. Attacks must be broad, independent of implementation assumptions, and failures must become root-cause fixes plus regression cases.
- Canonical documentation updated directly on main: Engineering Philosophy commit `fc0f00754cc9d55b2e66d361af72a59038530bb8`; Spatial Models commit `ca9d3913323097a9ab22cfe2e28a41bf19a6eec9`.
- PR #105 was reviewed adversarially. The polygon validator's strict proper-crossing predicate missed non-adjacent endpoint touches/collinear overlaps and did not reject repeated consecutive vertices (zero-length edges).
- Added regression coverage for non-adjacent vertex-on-edge contact, collinear overlapping edges, and zero-length polygon edges; updated the shared polygon validator with inclusive segment intersection checks, zero-edge rejection, translated area calculation, and non-finite area rejection.
- Feature branch: `feat/ci-014-spatial-geometry`; test commit `0622f3f274ecbcd3d011629ef27504c0672bce8d`; validator commit `04051aad901f7e4a3ab7c660c007d20145f25d64`. Confirmed both edits are present on the branch. Exact-head targeted/full/visual verification remains pending; do not claim the correction is verified yet.
- Posted the new adversarial acceptance requirement and finding to PR #105 (comment ID 7295340569). No merge authorization was given.
