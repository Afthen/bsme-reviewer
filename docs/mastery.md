# Mastery and Problem Selection

Mastery evidence belongs to canonical equation identities, not to category or subject labels.

## Evidence and aggregation

- Formula evidence belongs to canonical equation/mastery identities.
- The recursive topic taxonomy organizes formulas and aggregates their material-weighted mastery; it does not fabricate evidence for unassessed formulas.
- Shared formula identities have one global evidence posterior.
- Their material is apportioned across owning topic references so aggregation does not double-count them.

## Measurement and diagnostic evidence

The formula replica record is the sole owner of both mastery sufficient statistics and their source-attributed measurement counters. Measurement metadata is an aggregate projection inside that record, not a second event store. Legacy records without measurement metadata remain valid and report empty measurement counters.

### Event identity and attempt boundaries

- A generated-problem numerical submission is eligible only after the existing parser and assessor accept the input for grading. Blank input is an answer reveal, not a numerical submission; an unparseable input creates no attempt.
- A problem instance receives a stable local identifier. A step event identity is derived from that identifier, the stable step identity, the source, and a deterministic compact fingerprint of the submitted input. The fingerprint is an identity token, not a cryptographic privacy mechanism; raw answers are not copied into mastery event IDs.
- Before writing formula evidence, the problem snapshot stores a pending event containing its identity, canonical formula targets, outcome, source, and supported diagnostic facts. The snapshot is synchronously persisted before evidence writes. The event is cleared from the snapshot only after every target write has been attempted. A pending prerequisite-inference marker is persisted with a correct direct answer so restore can finish inferred credits if interruption occurs between the direct event and those derived credits.
- Formula replica records deduplicate the event ID per canonical formula identity. If a browser interruption occurs partway through a multi-formula event, replay applies only the missing target writes. Re-submitting an identical answer for the same step reuses the same event identity; a different answer receives a different identity.
- Formula evidence and its work coordinate are written to separate localStorage keys. The replica record's per-device `lastWorkVector` is authoritative for recovery: loading reconciles the stored work vector upward from all replica records before computing total work. This repairs the known crash window after a replica write but before the work-vector write. It is a replay/reconciliation guarantee, not a claim that localStorage provides a multi-key transaction.
- Equation-selection choices retain their existing deterministic activity/equation/output/outcome identity and are deduplicated by the same formula replica mechanism.

### Source and outcome semantics

Each formula record carries bounded integer counters by source:

| Source | Counted outcomes | Independent numerical-retrieval numerator? |
|---|---|---|
| Direct numerical submission | Correct, incorrect, partial | Correct only |
| Answer reveal | Revealed | Never |
| Inferred prerequisite | Correct, incorrect | Never |
| Equation selection | Correct, incorrect | Never |

For direct numerical submissions, attempts equal correct + incorrect + partial. Partial outcomes remain visible as a separate class and continue to use the existing half-weight failure evidence; they are not silently converted to correct or ordinary incorrect outcomes. Answer reveals remain ordinary failure evidence for the existing mastery score, but their measurement source is separate. Inferred prerequisite credit and equation-selection evidence likewise retain their existing mastery weighting while remaining excluded from the independent numerical-retrieval numerator.

Generation, passive viewing, refresh, restore, untouched skip, abandonment, and duplicate replay create no new measurement event. There is no distinct hint-request producer in the current application; no hinted event is fabricated. A future hint feature must add an explicit source before hint exposure can be classified.

### Diagnostic provenance

Only classifications emitted by current authoritative assessors are persisted:

- Wrong-variable role: another required variable, a given, or a DAG-connected variable.
- Equivalent-unit result: the submitted value is recognized as equivalent under a compatible unit scale.
- Equation-selection reason: the assessor's existing categorical reason, such as unknown equation, invalid prefix, already-used equation, ineligible relation, invalid output variable, already-known output, missing prerequisites, non-isolatable relation, or irrelevant target.
- Unknown: an ordinary incorrect numerical answer for which no supported cause is available.

No diagnosis is inferred from numerical distance. Sign, algebra, substitution, arithmetic, rounding, physical-model, and conceptual causes remain unknown unless a future independent assessor explicitly establishes them. No raw answer, expected value, or hidden ground truth is stored in measurement metadata.

### Baseline protocol (specification, not an efficacy claim)

A future baseline should use a stratified set of representative topic leaves from Machine Design, HVAC/Air Conditioning, and Powerplant Design. Include both short and multi-step solution paths, a range of formula complexities, and the applicable SI, US, and mixed-unit contexts. Report the sampled topics and canonical formula identities rather than treating a subject label as a homogeneous population.

For each sampled target, prepare at least two equivalent but non-identical forms: preserve the governing concept, solution depth, and approximate numerical difficulty while changing the physical values, givens, and surface context. Generate and validate each form independently; do not reuse an answer or numeric instance as a transfer item.

Report four outcomes separately:

1. **Immediate performance:** first direct numerical submission per target before reveal or inferred credit; report correct, incorrect, and partial counts.
2. **Delayed recall:** repeat an equivalent target after a prespecified 24-hour window (±4 hours) and a 7-day window (±1 day). Record intervening practice exposure; do not describe a practiced item as an unpracticed retention test.
3. **Independent solving:** use a fresh problem with no answer reveal and no inferred prerequisite credit. Count only direct numerical submissions in the independent numerator; report equation-selection results separately.
4. **Transfer:** use non-identical forms with changed values and context. Distinguish near transfer within the same canonical formula family from broader transfer to a different topic or representation. Do not equate recognition of an equation with successful numerical transfer.

For every reported cell, include the number of learners, attempts, unique targets, topic/formula coverage, delay window, unit context, prior/intervening practice, missing observations, and the assessment conditions. Report raw denominators and 95% Wilson intervals for proportions; show small samples and attrition rather than suppressing them. Compare like-for-like groups and do not infer causation from uncontrolled pre/post differences.

This candidate implements local aggregate evidence only. It does not collect learner identities, raw answers, timestamps, or cohort data, and it does not upload measurement data. Any empirical study requires a separately approved collection design, informed participation, data minimization, and an explicit retention/deletion policy. Passing software tests does not establish durable learning, retention, transfer, or efficacy.

## Endpoint-normalized selection mastery

The Bayesian posterior and the selection mastery index are separate quantities:

- `score` / `posteriorMean` remains the symmetric-prior Beta posterior mean. It describes the evidence posterior and may be 0.5 when no retained evidence exists.
- `selectionMastery` is the endpoint-normalized score used for weakness weighting, problem selection, cognitive fading, and the curriculum mastery percentage.
- Let `E = successes + failures`, `p = successes/E` when `E > 0`, `A` be the historical attempt count, `C` be the formula's intrinsic complexity/prior strength, and `d` be the existing material-work retention multiplier. Attempt coverage is `r = clamp(A/C, 0, 1)`. Selection mastery is `M_s = r * p * d` when evidence is retained, otherwise `M_s = 0`. Selection weakness is `W_s = 1 - M_s`. The complexity-scaled coverage threshold is a transparent selection heuristic: more structurally complex formulas require proportionally more attempts before reaching the exact mastered endpoint, so one correct attempt cannot immediately eliminate a complex item from practice. It is not a calibrated competence estimate.
- This makes unseen material exactly 0% mastery / maximum weakness, allows fully correct evidence to reach exactly 100% once historical attempts reach the complexity-scaled coverage threshold, and reduces mastery continuously as the existing material-work retention multiplier decays. No nonzero weakness floor is added after 100% mastery.
- The existing `partial: true` attempt flag is a half-weight incorrect observation (0.5 failure evidence) and still advances one full practice-work attempt. It is not a fractional-correctness score; the current evidence contract has no fractional-success input. A future partial-credit model must add an explicit score/evidence field rather than reinterpret this flag.
- The transform is an explicit selection policy, not a calibrated probability of competence or a claim of learning efficacy. The posterior remains available separately for statistical summaries and uncertainty.

### Evidence-state semantics

Do not collapse historical attempts and currently retained evidence:

| State | Predicate | Learner-facing label |
|---|---|---|
| Never assessed | `hasAttempts === false` | `—` / “Not assessed” |
| Previously assessed, evidence decayed | `hasAttempts === true && hasEvidence === false` | “Evidence decayed” / “Reassess” |
| Evidence retained | `hasEvidence === true` | Selection mastery percentage |

Parent summaries preserve all three counts independently. Their selection percentage is the material-weighted mean of descendant selection mastery, where never-assessed and fully decayed identities contribute zero. If a subtree contains both decayed and never-assessed material, its label exposes both counts rather than calling the entire subtree unassessed. Posterior aggregation remains separate and identity-aware.

## Selection and scaffolding

- Problem selection uses mastery and formula complexity to prioritize weak material.
- Cognitive fading changes scaffolding as mastery grows.
- Prerequisite transfer follows explicit ancestors in the solution graph.

## What counts as practice

Mastery exposure advances through learner activity, not elapsed wall-clock time. Generating, refreshing, restoring, or skipping an untouched problem must not create practice evidence.

Equation identification is a separate evidence source for canonical formulas: successful and failed equation-path choices, plus work exposure, use the approved `phi(-2)` weight relative to direct numerical problem solving (weight 1). This lets recognition practice inform formula mastery without equating it to full numerical problem-solving evidence.

Unit-conversion practice has its own ledger keyed by physical dimension and quantity kind. It records idempotent, source-attributed success/failure events and derives a neutral-prior Beta estimate `(successes + 1) / (attempts + 2)`. It does not advance formula work exposure or alter formula evidence.

Learners can also flag a specific non-canonical conversion factor from a displayed derivation. A flag is scoped to its equation, target, target unit, system mode, and full unit frame. Flagging does not create a wrong answer, attempt, or mastery event. Explicit unflags are retained as mergeable tombstones. Flags are carried by the portable mastery payload independently of formula and unit-conversion mastery.

The portable mastery payload remains version 7. Version-4 through version-7 payloads remain importable: version 5 has no unit-conversion ledger, version 6 adds that ledger, and versions before 7 import with an empty factor-flag set. MCQ event provenance is an optional additive field within the existing replica records; it does not change event identities, the localStorage key, the export version, or rewrite historical events. The payload is a progress-transfer format, not a full application backup; see [Local Data and Privacy](local-data-and-privacy.md) for its complete include/exclude inventory and compatibility boundary.

Keep MCQ question-bank mastery separate from formula mastery and unit-conversion mastery. The Study session summary must not average these unlike domains. See [Multiple-Choice Review](multiple-choice.md).

### MCQ evidence persistence

The MCQ replica event log is authoritative; the flat question-mastery store is a derived projection. Appending an answer may update only that question's projection when its stored replica-revision checkpoint still matches the authoritative replica set. Any replica import/write or flat-projection write invalidates that checkpoint, so the next MCQ append rebuilds the complete projection before establishing a new checkpoint.

New MCQ answer events carry optional attempt provenance:
- `mode` distinguishes `study` from `exam`.
- `inAppAssistance` records assistance delivered by this application before answer commitment. The current UI emits `none`; no hint/scaffold producer exists, and post-answer feedback is not retroactively classified as assistance.
- `retrievalTiming` is `unclassified` until a predeclared immediate/delayed retrieval protocol exists.
- `assessmentIntegrity` is always `unvalidated` in the current product; an Exam-mode attempt is not thereby a validated assessment.
- `scoringBasis` is `authored-key`: the stored outcome means the response matched the current question-bank key, not that an independent ground-truth oracle or learner competence was established.

Historical events without provenance remain unknown. They are not backfilled or promoted to independent attempts. The flattened MCQ projection intentionally omits provenance and remains a review-history projection, not an evidence source for competence, delayed recall, or assessment validity.

Formula mastery saves persist formula evidence and work vectors only. They must not rewrite MCQ replicas or their flat projection: MCQ state changes through MCQ answer appends and explicit mastery imports, each of which owns its corresponding MCQ persistence operation.


## Mastery hierarchy display

The shared curriculum uses a student-facing mastery row for generated-topic leaves. MCQ-bank leaves and pure-MCQ parent branches show only the number of questions with recorded activity history; they never display an aggregate MCQ mastery percentage or progress bar. Mixed parents do not average MCQ question evidence with formula evidence. This is a view projection only and does not merge or mutate the independent ledgers.


The mastery sidebar uses a recursive, material-weighted descendant percentage for each subject, category, and topic. Each canonical formula identity contributes its material weight to the denominator; its endpoint-normalized selection mastery contributes to the numerator, while never-assessed and fully decayed identities contribute zero. Coverage separately distinguishes retained evidence, historical-but-decayed attempts, and never-assessed material. The Bayesian posterior remains a separate statistic. This is a display/selection projection only: it does not modify stored evidence or claim calibrated learning.


Partial-credit attempts remain in the ordinary attempt count and are tracked separately by a cumulative partial-attempt count. Their failure evidence is weighted at one half, while the normal practice-work exposure clock still advances. This classification survives mastery export/import.


When a correct answer opens its own solution step automatically, that current step remains open. Previously auto-opened steps close; manually opened steps remain open regardless of their solved state.

## Persistence concurrency and transaction boundary

The current formula, MCQ, and unit-conversion mastery ledgers remain separate localStorage-backed authorities. Their event identities, merge algebras, and replay rules are intentionally distinct. A formula problem's pending measurement identity is persisted in its problem-session snapshot before formula evidence is replayed; this is an idempotent recovery protocol, not a cross-key transaction. Formula saves, MCQ appends, unit-conversion appends/flags, and version-4 through version-7 imports still cross multiple localStorage keys and do not provide cross-tab serialization or multi-ledger atomicity.

The source-backed writer map, failure matrix, design comparison, and provisional IndexedDB transaction target are documented in [ADR: mastery persistence integrity](adr/mastery-persistence-integrity.md). The ADR is design-only. No new storage authority, schema migration, reset, compaction, deletion, or learner-data rewrite is authorized by it. Preserve exact event identities and all supported export versions until a separately authorized, versioned cutover/rollback policy exists.


## Learner-facing aggregate display boundary

The internal endpoint-normalized selection-priority index may continue to assign zero contribution to never-assessed and fully decayed identities for deterministic prioritization. That internal index is not a learner-facing competence or progress measure. In aggregate curriculum displays, show a mastery estimate and mastery bar only when every item has retained evidence. If any item is unassessed or decayed, show retained-evidence coverage and the explicit counts without an aggregate percentage or mastery bar. This keeps the internal selection policy separate from the learner's interpretation of evidence.


## MCQ presentation boundary

The curriculum tree's MCQ `seen` projection counts questions with any recorded activity history (presentation and/or answer attempt). It is not a pure exposure count or an attempt-level assessment denominator. The UI labels it Encountered and does not render it as mastery or progress. Any future MCQ aggregate estimate requires an explicit, tested attempt-level denominator and must preserve independent/assisted and outcome distinctions.
