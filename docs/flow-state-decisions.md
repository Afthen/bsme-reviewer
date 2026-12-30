# Flow-state decisions and explicit mastery policy

**Policy versions:** `FLOW_POLICY_VERSION = "flow-state-policy-2026-12-30"` and `MASTERY_POLICY_VERSION = "mastery-policy-2026-12-30"`.  
**Scope:** learner flow rules in [`src/core/study/flow_state.ts`](../src/core/study/flow_state.ts) and explicit named mastery policy rules in [`src/mastery/constants.ts`](../src/mastery/constants.ts). This record follows [Learning Design](learning-design.md) §2.1 and [Learning UX evidence](learning-ux-evidence.md); it adds no AI/ML features and keeps learner data local-first.

## Policy governance fields

- **Target outcome:** Learners get a clear, finite next action matched to their current mastery, with about 80% success, spaced review, honest mastery state, and no dead-end screens. Measurement separates independent solving, delayed retention, method selection, and transfer (`LD-OUT-001`–`LD-OUT-007`).
- **Learner/context assumptions:** Learners use the browser-only Study workspace with existing activities (Problem solving, MCQ Review, Equation Identification, Unit Conversion), have local mastery evidence, and can change topic scope and session length. No claim is made that these rules improve outcomes in this app without evaluation.
- **Evidence and limitations:** The general principles come from the citations recorded in [Learning UX evidence](learning-ux-evidence.md). The evidence record explicitly notes mixed or thin evidence for spacing intervals, interleaving for novices, worked-example overuse, and domain-specific distractors. It contains no direct citation for an 80% success-rate target, a 10-question session length, review decay thresholds, or mastery display cutoffs; those are labeled plain defaults. Exact mastery challenge bands reuse the explicit mastery policy ladder and remain unvalidated policy hypotheses.
- **Baseline comparison:** Baseline is the prior release behavior: the Study home showed a static next-action sentence, empty mastery/progress/weak-spot data, a 25-question session default, and no explicit spaced-review summary. The mastery numeric policy is intentionally preserved value-for-value; only the magic constructors were replaced by explicit named constants/rules. Evaluation should compare against this baseline (and against the learner's prior session length) rather than assume improvement from feature presence.
- **Policy version:** `flow-state-policy-2026-12-30` and `mastery-policy-2026-12-30`. Any rule, cutoff, numeric value, or default change must bump the relevant version and update this record.
- **Evaluation plan:** (1) Deterministic unit tests in `test/flow_state_test.ts` verify every rule, evidence/flow mapping, and decision-doc field; mastery regression tests verify exact numeric preservation. (2) Predeclare comparison metrics before learner evaluation: independent solution success before support, delayed retention after a stated delay, method-selection accuracy, transfer performance, session completion, and review return rate. (3) Keep assisted and independent evidence separate per `LD-EVID-003`, use local event provenance per `LD-EVID-008`, and do not promote any default to an evidence claim until comparative data exists. (4) Make every threshold explainable and reversible through its named constant and policy version.

## Flow rules, citations, and mappings

| Rule ID | Rule | Research citation in `docs/learning-ux-evidence.md` | Mapped screen / flow in `docs/learning-ux-flows.md` | Plain-default disclosure |
|---|---|---|---|---|
| `challenge-matched-to-mastery` | Match challenge band to current mastery using the explicit mastery graph-distance ladder; fade support as mastery grows. | E1 Bloom (1968), *Learning for mastery*; E5 Sweller & Cooper (1985), worked examples; E10 Ericsson, Krampe, & Tesch-Römer (1993), deliberate practice. | Screens: Study home summary, Study session start, Problem solving, Mastery view. Flows: First view, Session start, During a problem, Mastery. | Exact mastery cutoffs reuse the unvalidated mastery policy bands; general principle is cited. |
| `target-success-rate` | Target about 80% success (70–90% band); suggest more support below or more challenge above. | **Plain default — no direct citation in `docs/learning-ux-evidence.md`.** | Screens: Study home summary, Problem solving, Mastery view. Flows: During a problem, Wrong answer, Mastery. | 80% target and 70–90% band are plain, tunable defaults. |
| `short-sessions-clear-next-action` | Default to a short finite session and always state one clear next action. | E9 Sweller (1988), cognitive load; E10 Ericsson et al. (1993), deliberate practice; E11 Zimmerman (2002), self-regulated learning. | Screens: Study home summary, Study session start, Session bar. Flows: First view, Session start, During a problem. | 10-question default length is a plain default; no citation specifies a duration or count. |
| `no-dead-ends` | Every state keeps an explicit recovery or continuation action, including retry, worked example, and skip/next after a wrong answer. | E7 Hattie & Timperley (2007), formative feedback; E10 Ericsson et al. (1993), deliberate practice; E12 W3C (2023), WCAG 2.2. | Screens: Study home summary, Wrong answer handling, Session summary. Flows: First view, Wrong answer, Skip, Mastery, Keyboard and screen reader. | None. |
| `spaced-review` | Surface decayed or weak attempted items first with a stated due reason in deterministic order. | E3 Cepeda et al. (2006), distributed practice; E4 Rohrer & Taylor (2007), interleaved mathematics practice. | Screens: Study home weak spots, Study session start. Flows: Review later, Mastery, Session start. | Review mastery (0.60) and decay (0.95) cutoffs are plain policy thresholds; no numeric cutoffs are cited. |
| `mastery-tracking` | Show mastery as state and trend plus honest weak spots rather than a score alone. | E1 Bloom (1968), *Learning for mastery*; E10 Ericsson et al. (1993), deliberate practice; E11 Zimmerman (2002), self-regulated learning. | Screens: Study home mastery, Home screen mastery state. Flows: First view, Session start, Mastery. | Mastered (0.75), developing (0.40), building cutoffs and trend delta (0.02) are plain display defaults; no numeric thresholds are cited. |

## Explicit mastery policy rule mapping

The numeric mastery policy is unchanged from the prior release; `phi`/`fib` constructors were replaced with named, versioned policy values:

- `COGNITIVE_FADING_THRESHOLD` = `0.7639320225002103` replaces the golden-ratio fading cutoff.
- `GRAPH_DISTANCE_BANDS` and `GRAPH_DISTANCE_MAX_HOPS` encode the explicit mastery-to-hop ladder (`1, 2, 3, 5, 5, 8`, default `21`).
- `EQUATION_SELECTION_WEIGHT` = `0.3819660112501051` replaces the prior golden-ratio-derived evidence/work weight.
- `MCQ_RECENCY_WINDOW` = `5`, `MCQ_RECENCY_WEIGHT_DECAY` = `0.6180339887498948`, and `MCQ_WEAK_MASTERY_THRESHOLD` = `0.6180339887498948` define the MCQ rules explicitly.
- `NUMERIC_TOLERANCE_RELATIVE_MULTIPLIER`, `NUMERIC_TOLERANCE_ABSOLUTE_FLOOR`, wrong-variable partial-credit weights, and `EQUIVALENT_UNIT_PARTIAL_CREDIT` define answer tolerance and partial credit explicitly.
- `DISTRACTOR_INCLUSION_PROBABILITY` = `0.14589803375031543`, `GRAPH_CANDIDATE_SET_CAP` = `21`, and `GRAPH_PATH_TRIALS` / `GRAPH_PATH_TRIALS_HIGH_MASTERY` (`3` / `5`) define problem-generation rules explicitly.
- `ANCESTOR_FADE_DECAY_PER_DEPTH` and `ancestorFadeWeight(depth)` define faded-ancestor transfer explicitly.
- `retentionDecayMultiplier(complexity, elapsedExposure) = Math.exp(-complexity * elapsedExposure)` names the retention rule; `Math.exp` remains untouched in genuine engineering, physical, color-science, CAS, and vendor code.

`MASTERY_POLICY_VERSION` must change whenever any of these named constants or rules changes.
