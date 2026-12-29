# Repository audit and continuation record

**Audit date:** 2026-12-25  
**Repository:** [Afthen/bsme-reviewer](https://github.com/Afthen/bsme-reviewer)  
**Canonical implementation issue:** [#875](https://github.com/Afthen/bsme-reviewer/issues/875)  
**Sole owning implementation PR:** [#879](https://github.com/Afthen/bsme-reviewer/pull/879)  
**Canonical implementation branch:** `feat/875-unified-question-architecture`  
**Status:** Historical audit findings preserved for continuity. Refresh all live GitHub state before acting.

## 1.1 Fresh canonical-ledger checkpoint (2026-12-25)

The canonical #875 ledger was re-read after this report was first written. It contains newer, more precise state than the earlier audit snapshot; this subsection takes precedence wherever the two differ.

- Issue #875 is open. PR #879 is open and draft. It remains the sole architecture implementation PR.
- The ledger records feature-branch head `d317196a41922f71cd069864da00787cd5063946` and main head `931df9c813644b1d6b55cabfa631dcb7bdfbbf3b` at that checkpoint. Refresh both before acting.
- Governance PR [#885](https://github.com/Afthen/bsme-reviewer/pull/885) is merged at main commit `931df9c`. It enables the trusted main workflow's owner-authored issue-comment path and registers the focused registry/TypeScript profiles.
- Bounded promotion-limit PR [#887](https://github.com/Afthen/bsme-reviewer/pull/887) is also merged. The trusted source-path limit is now 200, with regression coverage for a 153-path batch and rejection above the bound. It is a narrow CI prerequisite, not a second architecture implementation PR.
- The canonical ledger describes a 153-file strict-TypeScript migration in PR #879. An initial output promotion at `d317196` compiled all four emitting projects and regenerated both registries, but only promoted the pre-existing allowlist. Newly introduced derived output `src/ui/sidebar_view.js` was omitted, causing exact-head output parity and learner-navigation failures. Do not treat that promotion as completion.
- A subsequent 153-path request was rejected before compilation because `src/core/spatial/spatial_component_view.ts` was not in an emitting TypeScript project. That source was added to `tsconfig.study.json` in commit `0df9947`; no generated output was committed by that failed attempt.
- The ledger's pending request still names expected source head `0df994786f39e782e09f7c2615a99d82e2ae1b96`, while the ledger records the later generated-output promotion commit `d317196...` as branch head. Therefore the pending request must not be replayed unchanged. Refresh the live branch and issue ledger, then create a new request identity for the current exact source head and complete bounded source set.
- The current ledger explicitly says the trusted validator rejected an optional `requestNonce`; the intended request identity is deterministic from target branch, expected head, profile and source paths. Do not add unsupported request fields.
- The current ledger's next actions are to promote all TypeScript-derived JavaScript and both registries from the exact current head, inspect the promotion commit and exact-head CI, then complete learner journeys, independent engineering oracles and MCQ restore proof. PR #879 remains draft.

This checkpoint corrects older audit wording that implied the workflow prerequisite and promotion-limit work were still pending. It does not prove the final 153-file promotion, exact-head acceptance, merge or deployment.


> This document is a durable audit record, not a competing roadmap or status dashboard. Issue #875 owns task scope, dependencies, acceptance and checkpoints; PR #879 owns implementation review and exact-head verification; the repository's governing docs remain authoritative for product and agent contracts.

## 1. Executive assessment

The repository has made substantial progress toward a unified engineering-knowledge and assessment architecture. Its strongest direction is coherent: canonical typed engineering facts feed discovery, question generation, constrained assessment, learner evidence and eventually defensible mastery claims.

The principal risk is no longer a lack of architectural direction. It is **delivery completeness and integration**: broad migrations remain in flight, generated-output promotion and CI must be verified on the trusted default branch, curriculum knowledge is not equivalent to assessment coverage, and the final product acceptance path has not been demonstrated end to end.

The governing invariant is:

**One authoritative, traceable path from engineering knowledge to learning experiences, assessment, learner evidence and demonstrated mastery.**

Keep that invariant central. Do not mistake the existence of a typed model, generated question, passing unit suite, mastery score or curriculum label for demonstrated learner competence.

## 2. Authority and live workstream

The repository already has a deliberate authority hierarchy:

- `CORE_RULES.md`: derived, read-only universal rules snapshot.
- `AGENTS.md`: repository operating contract and BSME-specific invariants.
- `README.md`: product identity and product-wide architecture invariants.
- `docs/learning-design.md` and `docs/adaptive-learning-evidence.md`: normative learning requirements and evidence/policy governance.
- Other subsystem documents: stable technical contracts for their respective domains.
- GitHub issue #875: sole planning and continuation authority for the unified architecture.
- GitHub PR #879: sole implementation and review path for that outcome.
- Commits and Actions runs: immutable source and verification evidence.

Do not create a replacement master plan, duplicate issue inventory, status diary, parallel owning PR, or second implementation branch. Update the existing issue's canonical ledger/checkpoint and PR evidence in place.

The root `AGENTS.md` and `CORE_RULES.md` were inspected during this audit. In particular, respect CORE_RULES authority, truth, semantic correctness, independent verification, traceability, bounded claims and approval rules. Do not edit derived `CORE_RULES.md` locally.

## 3. Architecture: what is working

The feature branch and PR description document meaningful progress in these areas:

- Shared typed engineering-theory, knowledge, quantity, relation, assumption, constraint, derivation and provenance contracts.
- Shared question/premise/reasoning/response/generation contracts for conceptual, scenario, proportionality, numerical and structured multi-step assessments.
- Deterministic constrained grading, unit-aware numeric responses, field-level feedback and bounded evidence-backed selections.
- Independent replay/oracle validation rather than trusting the solver's own target values.
- Runtime discovery and multi-resolution knowledge graph projections, with explicit concept identity and provenance rather than name/dimension-based equivalence inference.
- Cross-subject composition with bounded, evidence-backed relations and fail-closed outcomes.
- Recursive spatial composition, physical layout preservation, typed ports/connections, SVG projection and independent spatial/domain oracles.
- Real-browser coverage for important structured-assessment and persistence journeys.
- Curriculum source documentation that distinguishes MESL scope, CHED BSME outcomes and PRC MELE requirements.

These are substantial foundations. They do not yet establish full curriculum coverage, complete source migration, complete assessment coverage or release readiness.

## 4. Critical delivery gaps

### 4.1 Whole-application TypeScript migration is not complete

The branch's migration baseline records 341 TypeScript files, including 278 runtime implementations and 63 declarations, 278 paired JavaScript outputs, 158 unpaired first-party JavaScript files under `src/`, 50 vendored JavaScript files and two generated registry manifests. The baseline's own scope excludes root `app.js` and first-party scripts.

The audit's broader structural inventory also found substantial JavaScript outside the strict TypeScript graph, including a large root orchestrator and first-party scripts. The PR description records root orchestration extraction as started, not complete.

**Required outcome:** inventory every application/runtime/build script and classify it as strict-TypeScript source, deterministic generated output, data/manifest, vendored code or explicitly justified exception. Migrate complete dependency slices with compiler project inclusion, generated output, output authorization, tests and inventory updates as one coherent change. Renaming files or adding declarations is not migration.

### 4.2 Generated-output workflow: branch fix exists; default-branch runtime remains a gate

The earlier audit of the trusted default-branch workflow found a serious request-replay and stale-work risk. Since then, governance PR #885 has merged to main and the current feature-branch `.github/workflows/sync-generated-outputs.yml` contains a materially stronger request lifecycle design:

- A request ID is parsed by the trusted validator.
- A durable receipt block is stored in the canonical issue ledger.
- Duplicate request IDs become no-ops.
- The expected target SHA is checked before dependency installation and compilation.
- Accepted, stale, failed, cancelled and successful outcomes are recorded with run identity and failure stage.
- Generated writes are constrained to the authorized write set.
- Exact-head CI is resolved and checked before the request is treated as complete.

PR #885 has updated the trusted default-branch workflow path and focused profiles, and PR #887 has raised the bounded source-path limit to 200. The feature branch's receipt-based request lifecycle still needs exact reconciliation with the trusted main implementation and runtime verification on the actual default-branch workflow. The issue-comment workflow executes from the default branch; static branch tests cannot substitute for that runtime evidence. Preserve the distinction between branch implementation, trusted-main behavior and deployed behavior.

### 4.3 Emitting TypeScript project inclusion and output promotion

The prior audit found repeated promotion failures because requested spatial TypeScript sources were not included in the emitting TypeScript project. One source was added, exposing another missing project inclusion. The correct response is to reconcile the complete source set with its emitting project and authorization manifest before requesting promotion.

Do not issue one-file promotion requests for a logically related migration. Plan the complete source/project/output allowlist/inventory/test/doc write set, then promote once through the canonical issue ledger.

### 4.4 CI governance and mainline regression

A prior mainline run had 16 derivation shards pass while five failures remained in workflow/governance contract tests, including ready-queue, task-profile, coalescing, branch-lifecycle and Pages-preview expectations. Those failures were concentrated in workflow policy assertions, not the engineering-domain oracle suites; they still block a trustworthy green baseline and must not be dismissed.

The feature branch now describes a shared CI verification plan and source-to-test routing policy, semantic workflow checks, NUL-safe changed-path handling, draft/ready verification tiers and exact-head deployment gates. These need exact-head verification and runtime integration, not assumption.

The branch's documented test architecture should be evaluated by risk ownership and measured feedback latency, not by minimizing test-file or assertion count. Preserve independent physics oracles, learner-data integrity and real browser journeys.

### 4.5 Curriculum and knowledge depth are not yet validated coverage

The branch documents source-backed PRC MELE and CHED BSME requirements and initial MESL models. Its PR description reports initial canonical fact models for all ten MESL mathematical foundations and initial typed knowledge for Statics, Dynamics and Strength of Materials.

These are knowledge-layer milestones, not assessment-backed or validated curriculum coverage. Remaining work includes:
- Four remaining MESL course areas.
- Four professional-practice areas.
- Deeper examples, outcomes, misconceptions and independent oracles across existing knowledge.
- Deterministic assessment generation and validated learner journeys.
- Evidence-backed PRC/CHED requirement mapping and BSME Integrative/capstone coverage.

Use explicit states: **Unmapped → Candidate → Knowledge-backed → Assessment-backed → Validated**. A title, topic count or fact model cannot justify a higher state.

### 4.6 Learner evidence and persistence integrity

The prior audit identified shallow runtime validation in persisted assessment snapshots and a global structured-attempt cap. TypeScript types do not validate localStorage or other untrusted runtime data.

Validate persisted snapshots deeply at the boundary, version them where needed, preserve recoverable learner records, and distinguish ephemeral UI restoration from canonical learner evidence. Any retention cap must be explicit, justified and consistent with the local-data contract. Do not silently truncate canonical evidence.

### 4.7 Learning-policy claims must remain evidence-bounded

Issue #315 was closed as not planned with an explicit P0 feasibility/pilot gate, not as a claim that the underlying research questions are invalid. Its research and design work remains relevant through `docs/learning-design.md` and `docs/adaptive-learning-evidence.md`.

Issue #423's mastery/selection work does not establish calibrated competence. Treat mastery and selection values as heuristics unless validated against independent outcomes. Evaluate adaptation against a credible non-adaptive baseline and separately measure independent retrieval, delayed retention, method selection and transfer.

Issue #422 deliberately rejected bounded event-history compaction under the then-current schema. Do not truncate mastery/evidence history without an approved event identity, schema, synchronization and replay policy.

## 5. Historical work that must not be lost

The following closed issues were superseded by #875, but their useful assets must be explicitly re-intaken, proven already represented, or deferred with a reason. Do not wholesale cherry-pick divergent historical branches.

| Former issue | Audit finding | Required treatment |
|---|---|---|
| [#759](https://github.com/Afthen/bsme-reviewer/issues/759) | One changed path absent from the audited PR diff: algebra MCQ set `src/mcq/mathematics/algebra/set.json`. | Verify the original question content is retained, migrated or intentionally superseded. |
| [#833](https://github.com/Afthen/bsme-reviewer/issues/833) | Twenty changed paths absent: Cash Flow Equivalence, Measurement Uncertainty, unit changes and tests. | Reconcile content, independent oracles and tests individually. |
| [#834](https://github.com/Afthen/bsme-reviewer/issues/834) | Nine changed paths absent: Machining Parameters topic and independent problem tests. | Re-intake or document a deliberate replacement/deferment. |
| [#835](https://github.com/Afthen/bsme-reviewer/issues/835) | Thirteen changed paths absent: four Power Plant MCQ sets, Piping Hydraulics topic and tests. | Preserve useful content and verification evidence in the canonical model. |
| [#874](https://github.com/Afthen/bsme-reviewer/issues/874) | All five changed paths overlapped with the audited PR diff. | Verify semantic retention, not just path overlap. |

Other historical records require careful interpretation:
- [#315](https://github.com/Afthen/bsme-reviewer/issues/315): research/design deferred behind an explicit feasibility gate; do not silently erase the evidence.
- [#422](https://github.com/Afthen/bsme-reviewer/issues/422): intentional no-go on compaction under the then-current event schema; preserve its rationale.
- [#402](https://github.com/Afthen/bsme-reviewer/issues/402) and [#488](https://github.com/Afthen/bsme-reviewer/issues/488): closed with reasons, but historical bodies retain stale remaining-work language; reconcile against merged PRs before reopening.
- [#434](https://github.com/Afthen/bsme-reviewer/issues/434): absorbed into #725; previously gated physical constraints remain owner-gated unless their authority has since changed.
- [#423](https://github.com/Afthen/bsme-reviewer/issues/423): mastery selection heuristic; not calibrated competence.

For each superseded content asset, record exactly one disposition in the owning #875 ledger: **reimplemented with canonical path**, **intentionally superseded with rationale**, or **deferred with dependency and acceptance criteria**.

## 6. Development slowdowns and leverage points

The existing [Development throughput and verification design](development-throughput.md) is the detailed measured evidence record. It includes a full available Actions-history pagination snapshot, recent workflow amplification, representative suite costs, matrix runner-seconds, historical drift, and commit fragmentation. Its measurements are time-bounded and must not be presented as current without refresh.

Key established or strongly supported leverage points:

1. **Commit-to-CI amplification:** the measured branch window contained many workflow runs relative to source commits, including repeated task-graph/branch-lifecycle audits, ready-queue handoffs and generated-output synchronization. Reduce duplicate triggers and handoffs only where semantic coverage is preserved.
2. **Premature expensive validation:** a historical trigger regression made draft PRs run full matrix/audit work. The branch's draft targeted-regression + strict-TypeScript tier is a better feedback boundary; ready-tier acceptance remains mandatory.
3. **Hyperfragmented source/output promotion:** generated-output sync commits and repeated one-file promotions add review, queue and merge overhead. Plan complete write sets before editing and commit source, generated output, tests, project inclusion, authorization and docs together.
4. **Repeated setup and duplicated work:** measure setup, queue, test execution and tail latency separately. Do not assume fewer shards improve wall time; compare equivalent corpora.
5. **Workflow contract fragility:** tests that assert YAML text shape or outdated trigger lists become brittle. Parse structured formats with real parsers/compiler APIs and test observable policy semantics.
6. **Late discovery of dependency/project boundaries:** a missing emitting-project inclusion discovered during promotion is a planning failure. Build the complete dependency and compiler-project map before requesting output generation.
7. **Overlapping repository snapshots:** task-graph and branch-lifecycle audits may capture overlapping state. Measure API/runner cost before consolidating; do not weaken distinct checks without evidence.

Do not optimize for fewer tests, fewer files or smaller commits as vanity metrics. Optimize for shorter trustworthy feedback, fewer repeated failed attempts, high-signal diagnostics and coherent reviewable batches.

## 7. Product direction and acceptance sequence

The product direction is not a bank of disconnected MCQs or a generic adaptive quiz. It is a local-first, AI/ML/LLM-free engineering learning system whose evidence-backed domain model supports meaningful practice and defensible assessment.

Recommended execution sequence, subject to a fresh live-state check and issue dependency graph:

1. Reconcile current main, PR #879, issue #875, the canonical ledger and current checks. Do not trust this snapshot for live status.
2. Reconcile the feature-branch generated-output workflow with trusted main; verify request identity, replay no-op, early stale-SHA rejection, receipt integrity, exact-head CI and failure behavior on the trusted workflow path.
3. Resolve all emitting TypeScript project and output-authorization gaps as complete batches.
4. Restore a green mainline baseline and validate the feature branch's CI policy on exact head.
5. Re-intake assets from #759/#833/#834/#835 and reconcile every superseded issue's retained work.
6. Continue strict-TypeScript migration through complete dependency slices, including root orchestration and first-party scripts. Keep generated JavaScript reproducible.
7. Strengthen runtime validation and persistence/recovery of learner evidence.
8. Expand source-backed knowledge, curriculum requirement mapping and assessment-backed/validated coverage.
9. Deepen cross-subject premise generation and representative conceptual, scenario, proportionality, numerical and structured multi-step journeys.
10. Run the complete ready-tier acceptance suite on the exact PR head: domain regression, independent oracles, TypeScript, generated-output parity, Chromium journeys, persistence/reload, UI/accessibility, performance and statement corpus.
11. Integrate with the default branch using the repository's approved PR process; verify merged-main checks and the deployed Pages artifact against the exact merged source.
12. Close #875 only after delivery and deployment verification.

This is a sequencing recommendation, not a substitute for the live issue dependency graph. Continue recursively through in-scope work exposed by implementation; do not stop after updating this document.

## 8. Verification boundaries and known limitations

The audit combined repository documentation, structural inventory, selected source/workflow inspection, issue/PR history and Actions evidence. It was not a line-by-line review of every repository file and did not execute a local build, browser session or test suite. GitHub Actions logs are evidence only for the exact commit/run they identify. Deployment and branch-protection claims require direct verification.

The audit's mainline workflow findings and failures are historical snapshots. The feature branch has since documented and implemented additional CI and generated-output protections; those branch changes must not be conflated with trusted-main adoption or release verification.

Before acting, agents must refresh:
- #875 and its canonical status/failure ledger;
- #879 state, head/base SHAs, mergeability, review threads and exact-head checks;
- main and feature branch heads and their compare;
- current workflow definitions on both main and feature branch;
- generated-output request schema, receipts and recent workflow runs;
- current TypeScript migration inventory and compiler project membership;
- status/disposition of superseded issues and their retained assets.

## 9. Primary references

- [Permanent repository operating contract](../AGENTS.md)
- [Universal rules snapshot — read-only](../CORE_RULES.md)
- [Product overview](../README.md)
- [Unified architecture issue #875](https://github.com/Afthen/bsme-reviewer/issues/875)
- [Sole implementation PR #879](https://github.com/Afthen/bsme-reviewer/pull/879)
- [Development throughput evidence](development-throughput.md)
- [Learning Design](learning-design.md)
- [Adaptive Learning Evidence and Decision Record](adaptive-learning-evidence.md)
- [Curriculum and licensure coverage](curriculum-coverage.md)
- [Agent workspace contract](agent-workspace.md)
- [Agent responsibility matrix](agentic-responsibility-matrix.md)
