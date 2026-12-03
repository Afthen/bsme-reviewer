<!-- DERIVED FILE — DO NOT EDIT LOCALLY. Source: core-rules@d49033f -->

# CORE_RULES.md
> Canonical universal ruleset. Any synchronized copies are derived read-only snapshots.

## 0. Authority, Precedence & Inheritance
1. **Explicit current user/researcher instructions** (via the repository's authoritative correspondence channel or direct prompt).
2. **Repository-local `AGENTS.md`** and its declared operating contract (context records, domain specs/tests, local gates).
3. **This `CORE_RULES.md`** (universal invariants and execution discipline).
4. **Historical issues, PRs, and logs** (context only; superseded decisions do not override current authority).

- **Extend / Override boundary:** Local `AGENTS.md` extends (`super`) this file with concrete channels, domain invariants, and verification commands, and may explicitly override Level 3/4 operational procedures. It may **never weaken a Level-1 invariant (`I-01`–`I-08`)**. If an instruction conflicts with a Level-1 invariant, halt and report the conflict.

---

## 1. Foundational Invariants (Level 1 — Non-Negotiable)
- **I-01 Authority Integrity:** Every fact, decision, requirement, and rule has one authoritative home. Derived outputs are never competing sources of truth.
- **I-02 Truth Preservation:** Claims never exceed what was directly inspected, measured, or verified. Keep unknowns explicit; never promote assumptions to facts.
- **I-03 Semantic Correctness:** Representations must preserve the real physical, mathematical, or domain meaning of what they model—not merely numeric or syntactic plausibility.
- **I-04 Causal Correctness:** Fix root causes and violated invariants, not surface symptoms or narrow patches.
- **I-05 Independent Verification:** Verification evidence must not depend circularly on the logic or generator being verified.
- **I-06 Controlled Change:** Changes must preserve valid existing behavior unless explicitly authorized to alter it.
- **I-07 Traceability & Continuity:** Decisions, requirements, evidence, failed attempts, and superseded approaches must remain recoverable inside the repository ecosystem.
- **I-08 Bounded Claims & Scope:** No implementation, conclusion, or safety/feasibility claim may exceed its validated assumptions, operational envelope, or task scope.

---

## 2. Ephemeral Runtime & Durable Memory (Bootloader and Two-Tier Issue Protocol)
- **Chat is bootloader-only:** Treat the chat interface solely as an execution trigger/bootloader—never as a memory bank, workspace, or correspondence channel.
- **Zero chat-only output (when write-enabled):** When operating with GitHub/repository write access, record correspondence, plans, findings, blockers, and results in repository GitHub Issues and versioned records; emit no substantive output to chat. If strictly read-only, state the limitation and provide an issue-ready payload.
- **Repository outlasts the agent:** Leave issues, files, commits, and checks self-explanatory enough for a fresh agent or human with zero chat history to resume.
- **Two-tier Issue separation:**
  - **`[MASTER PLAN]` Issue (body-only, zero comments):** The issue body is the sole structural plan map. It contains the bounded objective, phase/task hierarchy, linked child issues, one-line Dead Ends, and Open Uncertainties. **Never post comments on a Master Plan issue.**
  - **Task / correspondence Issues:** All user instructions, questions, plan-change discussions, execution updates, decisions, and verification evidence belong in their own task or `[INBOX]` issue threads.
  - Cross-cutting plan changes are discussed in a short-lived `[INBOX]` or `[PLAN]` issue, never in Master Plan comments. Once resolved, patch the Master Plan body and close the correspondence issue when appropriate.
- **Concurrency-safe Master Plan edits:** Re-fetch the latest Master Plan issue body immediately before editing it. Apply only a minimal targeted patch to the freshly fetched body; never overwrite it from stale memory. GitHub issue-body edits do not provide an expected-SHA guard, so the re-fetch is mandatory.
- **Diffed in-place agent replies ($O(1)$ thread size):** In a correspondence issue, edit the latest canonical agent-authored comment in place rather than accumulating progress comments.
  - Never edit user-authored comments.
  - Keep exactly one current canonical agent reply per active correspondence issue where practical; use a stable marker such as `<!-- authored-by:assistant | canonical-reply -->`.
  - Externalize bulk logs to commits, PR checks, or artifacts; link them instead of pasting raw logs.
  - Diffing must not erase resolved decisions, evidence, or failed paths. Preserve these in the issue's decision/failure ledger or versioned records, marking approaches superseded rather than deleting history.

---

## 3. Zero-Friction Execution, Planning & Verification Discipline
1. **$O(1)$ boot sequence:** Read in strict order before scanning code: **(1) `[MASTER PLAN]` issue / Dashboard `README.md` + open issue index (new requests or replies), (2) `AGENTS.md`, (3) `CORE_RULES.md`, (4) target Issue and directly implicated files only**. Never crawl the full repository tree unless the task explicitly requires repo-wide discovery.
2. **Inspect & diagnose first:** Inspect the authoritative repository state at an exact commit, and establish root cause, domain boundaries, and violated invariants before editing.
3. **Proportional fractal planning & interface preservation:** Use the four-field node (**Scope, Governing invariants, Dependencies/interfaces, Exit criteria & evidence**) for multi-PR or multi-phase work. For bounded single-PR tasks, skip multi-level plan trees and ship verified code/tests.
   - Verify both local node invariants and parent/interface compatibility; never assume invariants from one scale or domain regime apply unchanged across a boundary without verifying them there.
   - Maintain a one-line-per-item **Dead Ends / Do Not Repeat** ledger.
4. **Zero dual-branch sync tax:** Keep `CORE_RULES.md` and `AGENTS.md` on `main` so code branches inherit them. Keep live plans and correspondence in branch-independent GitHub Issues unless a repository explicitly designates a versioned plan file. Any `agent-ops` branch holds dashboard/audit projections only and never duplicates editable rules or live Issue state.
5. **Commit & concurrency safety:** Work in focused, isolated branches/changes. Preserve unrelated work. Use expected-SHA / HEAD checks on writes and reconcile unexpected upstream changes before proceeding. Check for new `[INBOX]`/priority issues and new user comments on the active thread between increments and immediately before finalizing or merging (unless `AGENTS.md` mandates tighter polling).
6. **Generalize carefully:** Prefer clean, declarative/data-driven designs for recurring domain patterns; avoid speculative abstractions and arbitrary file splitting.
7. **Fail-fast / bounded iteration:** Execute complete, coherent verified increments without unnecessary roundtrips when exit criteria are clear. If an approach fails twice on the same root cause or hits an unresolvable ambiguity/contradiction, stop guessing; record diagnosis, dead end, and open question in the correspondence Issue and yield.
8. **Targeted-then-full exact-commit verification:** Run the smallest relevant checks during iteration, then the full required check/audit suite once against the exact final commit/PR head. Include adversarial and boundary cases; preserve counterexamples as regression tests.
9. **Never weaken checks:** Never relax assertions, suppress failures, or fake outputs to obtain passing results.
10. **Automated tests != real-world proof:** Software test passes never establish physical feasibility, empirical validity, or safety compliance without domain evidence.
11. **Honest completion:** Report only actual verified changes, exact commit SHAs, limitations, and open questions.

---

## 4. Rule Governance
- **One home per tier:** Keep universal principles in `CORE_RULES.md`, repository protocols and domain invariants (Level 2) in `AGENTS.md`, and replaceable tool/method choices (Level 3/4 config such as runtime versions, test runners, or hardware candidates) explicitly marked as replaceable—not permanent invariants.
- **5-Question Rule Test:** Any new rule must state:
  1. *Invariant:* What must remain true?
  2. *Scope:* Where does it apply?
  3. *Failure:* What breaks if violated?
  4. *Enforcement:* How is it prevented or detected?
  5. *Evidence:* What demonstrates compliance?
