# Repository closure and discussion follow-through audit

**Audit date:** 2026-12-28  
**Application/source snapshot:** `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f` (`main`, 2026-12-28). Main includes the trusted README checkpoint and the merged local-KaTeX correction from PR #976. The KaTeX change passed exact PR-head acceptance and exact-main post-merge acceptance on this SHA: BSME Reviewer Tests [#52223668754](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668754), UI Quality [#52223668701](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668701), Browser Performance Baseline [#52223668642](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668642), Spatial Diagram Visual Verification [#52223668862](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668862), agent task graph [#52223668751](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668751), and branch lifecycle [#52223668682](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668682). The Pages workflow [#52224097597](https://github.com/Afthen/bsme-reviewer/actions/runs/52224097597) completed validation only; build and deploy were skipped, so no production release is claimed.  
**Purpose:** distinguish delivered outcomes from design decisions, deferred work, duplicate/superseded pull requests, and genuinely premature closures.

This is a targeted audit of the closed issues, unmerged closed PRs, and discussion threads that are linked from the repository's current steering documents or materially affect product correctness. It is not a claim that every historical issue comment or every discussion page has been exhaustively enumerated. The GitHub Discussions index failed to load during this audit; the pinned discussion and the referenced repository-wide audit discussion were reviewed individually.

## 1. Premature or scope-inaccurate closures

| Record | Closure problem | Reconciliation |
|---|---|---|
| [#415 — Browser performance assurance](https://github.com/Afthen/bsme-reviewer/issues/415) | Closed as completed after [PR #708](https://github.com/Afthen/bsme-reviewer/pull/708), although that PR explicitly did not deliver browser-storage measurements, accepted budgets, or a PR regression gate. The issue's own acceptance remained incomplete. | **Still unresolved; reopened.** [PR #972](https://github.com/Afthen/bsme-reviewer/pull/972) is closed/superseded; [PR #974](https://github.com/Afthen/bsme-reviewer/pull/974) is the current owning draft. Its exact-head BSME and TLA+/Lean checks pass, but the Browser Performance Baseline check is skipped and the branch is 23 commits ahead/3 behind current main. Historical browser-storage measurements were collected on prior head `7f700d2`, not the current PR head. The work is explicitly deferred behind #954; no accepted baseline or performance budgets exist. |
| [#442 — Cross-subject problem generation](https://github.com/Afthen/bsme-reviewer/issues/442) | The issue was closed on 2026-12-22 while its body still stated that post-merge Pages deployment and live learner-journey confirmation remained the final delivery gate. The later closure reconciliation explicitly acknowledges that closure was early relative to that deployment criterion. | **Historically premature, subsequently corrected.** The final N-topic discovery/composition implementation in PR #842 is present in main, and the public release manifest at `38de13e` is a descendant of its merge. The missing deployment evidence is now present, so do not reopen #442 solely for its old closure timing. Its broader discovery-first vision remains incomplete and is tracked by #954. |
| [#950 — Architecture assessment](https://github.com/Afthen/bsme-reviewer/issues/950) | The issue was closed as completed on 2026-12-27 even though its body still says it remains open until all exit criteria are evidenced and its exit checklist remains unchecked. The closure comment redefined the delivered scope as a preliminary assessment and transferred deeper work to #954, but the original issue body was not amended to make that scope change explicit. | **Scope mismatch / partial completion.** PR #951 delivered a preliminary report, not the full architecture audit. The follow-up [#954](https://github.com/Afthen/bsme-reviewer/issues/954) / [PR #973](https://github.com/Afthen/bsme-reviewer/pull/973) is the canonical continuation. Do not use #950's closed state as evidence that the source, curriculum, physical-oracle, learner-evidence, UI, or repository-structure audit is complete. |

The reviewed closure history therefore contains two clear premature closures (#415 and the earlier #442 delivery closure) plus one scope-inaccurate completion (#950). Only #415 remains an active correction; #442's missing release evidence was later supplied, and #950's unfinished audit is explicitly carried by #954.

## 2. Closed issues whose scope was deliberately limited

### Persistence and recovery: #413, #414, #422, #939

- [#422](https://github.com/Afthen/bsme-reviewer/issues/422) closed the measurement and design/no-go outcome, not a production compaction implementation. [PR #755](https://github.com/Afthen/bsme-reviewer/pull/755) delivered synthetic history-growth measurements; [PR #820](https://github.com/Afthen/bsme-reviewer/pull/820) recorded the replay-safe compaction decision. The implementation checklist remains intentionally unchecked because the current event-identity schema does not support a safe compaction/cutover claim.
- [#939](https://github.com/Afthen/bsme-reviewer/issues/939) closed a design-only persistence-integrity outcome. Its ADR recommends one local-first IndexedDB transaction boundary with domain-separated stores and identity/revision allocation inside the transaction, but explicitly requires an owner-approved old-tab cutover and rollback policy before implementation.
- [#413](https://github.com/Afthen/bsme-reviewer/issues/413) and [#414](https://github.com/Afthen/bsme-reviewer/issues/414) were closed as duplicates/consolidated records, not as implemented fixes.
- The current production mastery ledgers remain localStorage-backed. Cross-tab lost updates, first-open device-ID races, and sequential multi-ledger import writes remain unimplemented risks. The app must not be described as cross-tab safe or import-atomic.

The closure status is therefore accurate only when read as a design decision. The underlying product capability remains a high-priority gap and must be tracked separately from the closed design issues.

### Preliminary architecture assessment: #950

- [#950](https://github.com/Afthen/bsme-reviewer/issues/950) and [PR #951](https://github.com/Afthen/bsme-reviewer/pull/951) delivered a preliminary architecture assessment, but the issue's original exit checklist remains unchecked and its body still says it should remain open until all criteria are evidenced.
- The closure comment transferred the deeper source inventory, curriculum/TOS coverage, independent physical-oracle, learner-evidence lineage, and workflow-cost work to [#954](https://github.com/Afthen/bsme-reviewer/issues/954) and its owning draft [PR #973](https://github.com/Afthen/bsme-reviewer/pull/973).
- #950 is retained as a partial/scope-redefined deliverable, not as a completed full audit. The canonical remaining work is #954; do not duplicate it by reopening a second architecture stream.

### Not planned rather than completed

- [#895](https://github.com/Afthen/bsme-reviewer/issues/895) was closed as not planned. Its documentation-only PR #896 was not merged, and `docs/local-mimo-agent.md` is not present on main. This is not a delivered standalone local MiMo agent and should not be presented as one.
- [#754](https://github.com/Afthen/bsme-reviewer/issues/754) and [#783](https://github.com/Afthen/bsme-reviewer/issues/783) were closed as not planned/consolidated outcomes. Their associated generated-output parser and workflow safeguards were subsequently preserved in current main, including the NUL-delimited Git-status parser and its regression tests, and the trusted workflow-path guard. The closure does not imply that every original proposal was implemented.

## 3. Closed outcomes verified as delivered or superseded

| Closed record / unmerged PR | Follow-through evidence | Assessment |
|---|---|---|
| [#442](https://github.com/Afthen/bsme-reviewer/issues/442), [#843](https://github.com/Afthen/bsme-reviewer/issues/843), unmerged [PR #878](https://github.com/Afthen/bsme-reviewer/pull/878) and related branches | [PR #846](https://github.com/Afthen/bsme-reviewer/pull/846), [PR #842](https://github.com/Afthen/bsme-reviewer/pull/842), and [PR #853](https://github.com/Afthen/bsme-reviewer/pull/853) merged the typed N-topic discovery kernel, proof-carrying composition, and cross-subject generation foundation. The merge commit for #842 is an ancestor of the later release manifest recorded at `38de13e`. The issue's 2026-12-22 closure preceded the release evidence required by its own body; the later descendant release corrected that omission. | Historical premature closure, subsequently corrected; broader discovery-first architecture still has gaps tracked by #954. The pinned discussion is stale. |
| [#946](https://github.com/Afthen/bsme-reviewer/issues/946), unmerged [PR #945](https://github.com/Afthen/bsme-reviewer/pull/945) | [PR #947](https://github.com/Afthen/bsme-reviewer/pull/947) merged the learner-journey and Study-session lifecycle work. | Superseded branch; no premature closure established. |
| [#875](https://github.com/Afthen/bsme-reviewer/issues/875), unmerged [PR #877](https://github.com/Afthen/bsme-reviewer/pull/877) and [PR #878](https://github.com/Afthen/bsme-reviewer/pull/878) | [PR #879](https://github.com/Afthen/bsme-reviewer/pull/879) merged the unified engineering-knowledge and question-generation architecture. | Delivered; old branches are superseded. |
| [#910](https://github.com/Afthen/bsme-reviewer/issues/910) | [PR #911](https://github.com/Afthen/bsme-reviewer/pull/911) merged runtime validation of legacy MCQ records, constrained rendering, hostile fixtures, and browser regressions. | Security mitigation delivered; do not infer that every historical content path or external dependency risk is eliminated. |
| [#943](https://github.com/Afthen/bsme-reviewer/issues/943), [PR #944](https://github.com/Afthen/bsme-reviewer/pull/944) | Current `src/mastery/statistics.ts` validates every injected random draw and throws `RangeError` for non-finite or out-of-range values; tests assert fail-closed behavior. | Delivered. The README's old statement that invalid injected RNG values fall back to `Math.random()` is stale and must be corrected. |
| [#888](https://github.com/Afthen/bsme-reviewer/issues/888) | The generated-output promotion token was verified end-to-end and the issue was closed. | Delivered prerequisite; do not continue listing it as open. |
| Unmerged [PR #827](https://github.com/Afthen/bsme-reviewer/pull/827), [PR #785](https://github.com/Afthen/bsme-reviewer/pull/785), [PR #765](https://github.com/Afthen/bsme-reviewer/pull/765) | Current main contains the NUL-delimited path parser and regressions, the trusted workflow-path and heredoc safeguards, and explicit output-path validation. Related follow-up issues/PRs were completed or superseded. | Unmerged branches do not mean their fixes were lost; current code and tests carry the relevant behavior. |
| Unmerged duplicate PRs [#956](https://github.com/Afthen/bsme-reviewer/pull/956), [#961](https://github.com/Afthen/bsme-reviewer/pull/961), and [#971](https://github.com/Afthen/bsme-reviewer/pull/971) | Their work was consolidated into the canonical #954/#973, #962/#963, and #968/#970 streams respectively. | Duplicate/superseded; no separate implementation should be revived. |

## 4. Discussion follow-through

### Pinned [Discussion #854 — Discovery-first engineering knowledge architecture](https://github.com/Afthen/bsme-reviewer/discussions/854)

- The discussion currently has **zero replies** and still describes #442 as reopened, PR #842 as draft, and PR #846 as active/pending.
- Those statuses are historical. #846, #842, #853, #850, and #879 merged; #442 and #843 closed after their scoped implementation outcomes.
- Its architectural direction remains useful, but its status section is not a live implementation ledger.
- The broader gaps—generalized knowledge coverage, curriculum alignment, physical validation breadth, and learner-evidence lineage—remain tracked in #954/#973.

### [Discussion #905 — Repository-wide audit](https://github.com/Afthen/bsme-reviewer/discussions/905)

- The discussion currently has **zero replies** and is a dated audit snapshot at main SHA `d94a5e2`, not the current main state.
- It still lists #888 as open even though the generated-output token prerequisite was subsequently verified and closed.
- Its stored-MCQ-content security finding was followed through by #910/#911. Its deployment-validator findings were followed through by #902/#904 and later exact-head controller work.
- Its broader architecture, curriculum, learner-evidence, persistence, and product-completeness findings are not all closed; they are carried into the current #954/#973 audit and the separately owned #415/#974 deferred performance work.
- Do not treat the discussion's deployment or repository snapshot as current.

The Discussions index page returned a GitHub UI loading error during this audit. The pinned #854 and referenced #905 threads were reviewed individually; exhaustive enumeration of all repository discussions is therefore not established.

## 5. Current ownership and steering implications

At main `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`:

- Open implementation issue [#415](https://github.com/Afthen/bsme-reviewer/issues/415) has sole owning deferred draft PR [#974](https://github.com/Afthen/bsme-reviewer/pull/974).
- Open architecture audit issue [#954](https://github.com/Afthen/bsme-reviewer/issues/954) has sole owning draft PR [#973](https://github.com/Afthen/bsme-reviewer/pull/973).
- Open integrated assurance issue [#977](https://github.com/Afthen/bsme-reviewer/issues/977) has sole owning draft PR [#979](https://github.com/Afthen/bsme-reviewer/pull/979).
- Assessment evidence remains a first-order gap: Study and Exam MCQ attempts share one persisted event schema without mode, assistance/reveal, or integrity provenance. Question availability and immediate correctness do not establish independent competence, retention, or transfer.
- The assurance investigation #952/#953 is merged and closed.
- The repository's issue/PR bijection check passes for the current open work.

The README steering checkpoint must distinguish:
1. delivered product capabilities,
2. merged design-only decisions,
3. intentionally not-planned proposals,
4. genuinely incomplete product work,
5. confirmed premature closures that have been reopened.

Do not reopen every unmerged PR. Reopen only when the owning issue's accepted outcome was marked completed but is still absent. Keep superseded branches closed and preserve their evidence. Do not represent design decisions as production fixes, or available assessment as demonstrated learner competence.


## 6. Superseded MELE bank requests — do not confuse architecture replacement with coverage

The closed not-planned issues [#830](https://github.com/Afthen/bsme-reviewer/issues/830), [#831](https://github.com/Afthen/bsme-reviewer/issues/831), [#832](https://github.com/Afthen/bsme-reviewer/issues/832), and [#873](https://github.com/Afthen/bsme-reviewer/issues/873) were explicitly superseded by #875. Their standalone bank-by-bank implementation approach was rejected in favor of one unified typed knowledge/question architecture. The original authored content, validation/oracle work, provenance, and coverage analysis were designated as migration inputs rather than discarded work.

That supersession is architecturally coherent, but it does **not** mean the underlying MELE assessment outcomes were delivered. The current #954 evidence still shows:
- 27 catalog competency entries, with only 16 having course-mediated candidate content;
- 115 broad-group content links but zero competency-specific links in the 133-row content crosswalk;
- five competencies without course mappings, six course-mapped competencies without same-group candidate content, and 22 shared candidate rows that must not be double-counted;
- no normalized official detailed TOS subtopic/item map;
- no validated chain from each official competency through canonical knowledge, physical oracle, valid assessment, and learner evidence.

Therefore, do not reopen the old bank implementation PRs as if the legacy architecture should be restored. Keep the unmet curriculum and assessment outcomes open in #954, and require the unified architecture to absorb the valid original content and independently verified oracles. A not-planned closure is not evidence of competency coverage.

## 7. Documentation freshness findings

The trusted main-checkpoint controller integrated the README update at main SHA `9f6c9ed` on 2026-12-28. Its first post-write verification failed because UI Quality could not load external jsDelivr KaTeX assets in clean-checkout Chromium. PR #976 (issue #975) subsequently merged at `27db79ec3e3dca67dfa4d4c1f1be301939f34e3f`; it serves pinned KaTeX assets from same-origin Pages paths and removes that runtime CDN dependency. Exact-main BSME Tests [#52223668754](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668754), UI Quality [#52223668701](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668701), Browser Performance [#52223668642](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668642), Spatial Visual [#52223668862](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668862), agent task graph [#52223668751](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668751), and branch lifecycle [#52223668682](https://github.com/Afthen/bsme-reviewer/actions/runs/52223668682) all passed on the merge commit. Pages workflow [#52224097597](https://github.com/Afthen/bsme-reviewer/actions/runs/52224097597) completed validation only; build and deploy were skipped, so no production release is claimed. The README checkpoint still needs a trusted main-only refresh to record the 27db evidence; do not edit it directly on a feature branch.

Several subsystem documents carry historical snapshot metadata or stale operational tails:
- docs/repository-architecture-assessment.md is explicitly a preliminary report pinned to an older main SHA; the current follow-up report on this branch refreshes evidence to the audited main snapshot.
- docs/local-data-and-privacy.md identifies a Dec 27 source baseline and should be revalidated against current main before being treated as a current storage inventory.
- docs/typescript-migration.md now records the 27db main source inventory, separates runtime/generated/vendor/test/tooling counts, and labels PR #931/#879 acceptance records as historical. The current 1,320-line composition-root responsibility map remains an open #954/#973 architecture gap.

These are documentation-freshness defects, not proof that the underlying runtime behavior changed. Update a document only after rechecking its claims against current source and tests.


## 8. Agent-led CI/CD follow-through — #948/#949

[Issue #948](https://github.com/Afthen/bsme-reviewer/issues/948) and merged [PR #949](https://github.com/Afthen/bsme-reviewer/pull/949) delivered an orchestration contract and repaired the issue-body workspace request parser. They established the intended division: the external agent coordinates, plans, diagnoses, selects retries, reviews patches, and applies them through governed PRs; deterministic Actions/workspaces continue to execute independent tests, physical oracles, security checks, artifact verification, branch governance, and deployment.

The Level 1 workspace was subsequently adopted for bounded work: read-only and write-bearing request/artifact/patch round trips are recorded in [#52133956270](https://github.com/Afthen/bsme-reviewer/actions/runs/52133956270) and [#52135153796](https://github.com/Afthen/bsme-reviewer/actions/runs/52135153796). This is meaningful agentic orchestration, but it is not a replacement of most GitHub Actions workflows. The existing 19-workflow inventory, 8 registered task profiles, change-aware planner, specialized 16-shard matrix, and deterministic release gate remain active.

The merged #948/#949 outcome was scoped as an architecture contract and workspace transport repair, so its closure is not itself premature. The larger user-requested migration remains incomplete: no measured workflow-fanout baseline, duplicate runner-second analysis, cost/reliability comparison, or staged retirement of redundant orchestration has been demonstrated. The agentic-engineering document now records the merged learner-journey work, the later workspace round trips, and the current #973/#979 follow-through. No workflow-fanout cost baseline or measured consolidation has been demonstrated. Track any actual workflow consolidation as a separate, measured implementation outcome. Never remove deterministic verification merely to reduce workflow count.
