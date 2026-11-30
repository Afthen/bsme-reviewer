# BSME Reviewer — Continuous Improvement Log

> This branch is a durable conversation and engineering-context archive. It is intentionally separate from production and must never be merged into `main`.

## Operating model

- Repository: [Afthen/bsme-reviewer](https://github.com/Afthen/bsme-reviewer)
- Production integration target: `main`.
- Quiz-bee handout source: `pending-aggregates-quiz-bee`.
- The handout branch is read-only for engineering work. Read and reference its files, but do not commit to it, alter its history, or merge it.
- Engineering work happens on dedicated branches and is proposed through separate PRs targeting `main`.
- This conversation branch contains this file only as the ongoing report, decision, and handoff archive. Do not merge it.
- Keep reports here detailed; chat responses should be concise summaries, completed non-question items, and a notification/link that this file was updated.
- Treat the work as a long-horizon maintenance programme. Make incremental, reviewable changes; do not perform broad speculative rewrites.
- During implementation, run only relevant targeted tests. Run full tests and repository-wide audits at meaningful completion points.
- Preserve independent topic definitions where their engineering assumptions or physical regimes genuinely differ. Refactor avoidable repeated scaffolding and common behavior.

## User's standing requirements

1. Refactor avoidable duplication, including repeated topic-level structures, without collapsing genuinely independent topic definitions.
2. Modernize GitHub Actions to action releases that natively use/support Node.js 24. Do not rely on GitHub's forced runtime transition as the compatibility plan.
3. Dark mode should be substantially darker: target a near-black main background around 5–10% luminance (initial palette exploration: `#0D0D0D` to `#1A1A1A`), with clearly differentiated surfaces and readable contrast.
4. Use `pending-aggregates-quiz-bee` as a read-only source for quiz-bee handouts; it may be consulted when curriculum coverage is relevant. Do not merge this branch.
5. Keep this conversation branch and its PR unmerged.

## Repository baseline (2026-11-30)

- Default branch: `main`.
- Main HEAD at initial inspection: `417750540b9c9a0d7e0122d84132232065d57d9a`.
- Main tree: `02bd3f0b8075443dbfdc19c01e828ae973973651`.
- Handout branch HEAD: `aa78083ab27483a722e4debd22c4d9156c172b63`.
- Handout branch parent is the inspected main HEAD; it adds the `pending aggregates quiz bee/` folder.
- Repository is public and the connected GitHub identity has push/admin permissions.
- No open PRs were returned by the initial open-PR search.
- The project is a native-browser-ES-module application, not a bundled application.
- Current package scripts include `test`, `test:targeted`, `audit:duplicates` (jscpd), `audit:dead-code` (knip), and `audit`.
- Current package declares Node 22 in README and development docs.
- Current workflows: `.github/workflows/tests.yml` and `.github/workflows/deploy.yml`.
- Current workflows use `actions/checkout@v4`, `actions/setup-node@v4`; tests also use `actions/upload-artifact@v4`; Pages uses `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`. setup-node config currently selects Node 22.
- Topic source lives under `src/topics/`; initial recursive tree scan returned 362 topic-related paths across Machine Design, HVAC, and Powerplant Design, plus the generated topic index. The repeated leaf-module pattern needs a careful structural audit.
- Existing documentation includes architecture, development, engineering philosophy, topic authoring, units/formulas, derivations/display, mastery, and MCQ guidance.

## Initial research notes

### Quiz-bee handouts

The handout branch contains a dedicated folder named `pending aggregates quiz bee` with PDFs. The visible inventory includes engineering economics, integral calculus, plane and spherical trigonometry, plane and solid geometry, surveying, and transportation engineering. The handout branch has not been modified.

### CI modernization

The initial workflows still target Node 22 and use older major action versions. The maintenance pass must check each action's own `action.yml` runtime and release notes, not merely assume a newer major is Node 24-native. In particular, distinguish the runtime used by the action from the Node version installed for project commands. Keep runner minimum-version requirements and action compatibility in view.

### Duplication policy

jscpd is already present as an audit command, but it is not sufficient by itself. Inspect:
- duplicated topic leaf boilerplate and repeated schema/registration patterns;
- common equation metadata and projection patterns;
- repeated tests and fixtures;
- repeated UI/CSS structures;
- duplicated control flow in core engines.

A shared abstraction is appropriate only where behavior and invariants are genuinely shared. Preserve topic-local equations, schemas, ground-truth generators, and assumptions when they represent independent physical models.

### Dark mode

Inspect the actual theme tokens, CSS cascade, component overrides, and test coverage before changing colors. Target a main near-black surface, then define progressively lighter elevated surfaces, borders, muted text, and focus/selection states. Verify contrast and ensure light mode is unchanged.

## Work log

### 2026-11-30 — Repository discovery

- Located repository `Afthen/bsme-reviewer`.
- Verified `main` and `pending-aggregates-quiz-bee` refs.
- Confirmed handout branch is a direct child of the inspected main commit.
- Inspected root layout, package scripts, workflows, documentation inventory, and topic tree.
- No engineering files have been changed in this initial discovery stage.
- Next: confirm exact Node 24-native action versions from their release manifests; inspect theme implementation and topic leaf patterns; then create a focused engineering PR from `main`.

## Decisions and questions

No blocking questions have been identified yet. Decisions will be added here as they arise, with the relevant code evidence and trade-offs.
