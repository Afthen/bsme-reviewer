# Learning Check Design Doc

**Status:** Normative measurement contract. It defines the honest measure of whether BSME Reviewer helps a learner learn engineering. It adds no implementation requirements, no learner data collection, and no AI/ML/LLM features.

**Scope:** The honest measure is delayed independent retrieval: after a predeclared delay, the learner solves a fresh equivalent problem with no hints, scaffolds, worked steps, or answer disclosure. This document follows [Learning Design](learning-design.md) sections P0 (outcomes and measurement) and P7 (staged empirical validation) and [Adaptive Learning Evidence and Decision Record](adaptive-learning-evidence.md). It makes no efficacy claim. Passing software tests is not evidence of learning.

## 1. The honest measure

**LC-MEAS-001 — Primary measure: delayed independent retrieval.** The honest measure is whether the learner can solve an unfamiliar engineering problem independently after a delay. The learner receives a fresh equivalent problem they have not practiced during the delay window and solves it with no help. Help includes hints, scaffolds, worked examples, answer reveal, and worked steps.

**LC-MEAS-002 — Numerator and denominator.** Numerator: delayed attempts solved independently and correctly. Denominator: eligible delayed attempts. Exclude assisted, revealed, skipped, abandoned, and out-of-domain items from the numerator. Report both counts.

**LC-MEAS-003 — Separate from immediate practice.** Immediate correctness right after practice or after help is not delayed retrieval. Report immediate performance and delayed retention in separate cells. Never combine them into one learning score.

**LC-MEAS-004 — No population claim from a pilot.** A single-learner feasibility pilot is a feasibility result. It does not establish efficacy for a student population.

## 2. Supporting measures (reported separately)

**LC-IND-001 — Independent solution within a session.** Measure whether the learner completes the required reasoning and solution before any hint, scaffold, or answer disclosure. Assisted performance must not be reported as independent performance.

**LC-SEL-001 — Method and target selection.** Measure correct governing-equation and output-variable selection separately from algebra and numerical execution. Equation recognition alone does not equal independent numerical problem solving.

**LC-TRN-001 — Transfer.** Measure performance on unfamiliar surface forms, changed givens, altered contexts, and mixed-topic problems. Report transfer separately from repetition of familiar forms. Equivalent-but-non-identical forms reduce answer memorization; record form identity and context assumptions.

**LC-ERR-001 — Error recurrence.** Track recurrence by supported diagnostic class and canonical concept or context, with confidence and provenance. Do not claim a stable misconception from one ambiguous answer.

## 3. What must not count as learning evidence

**LC-NOT-001 — Negative list.** Generation, passive viewing, refresh, restore, untouched skip, abandonment, answer or solution reveal, and duplicate replay create no successful independent retrieval event. Completion is a workflow state, not automatically a learning event.

**LC-NOT-002 — No engagement proxies.** Streaks, session duration, time-on-app, number of generated problems, and activity volume are not learning outcomes. Never present them as proof of learning.

**LC-NOT-003 — No assisted promotion.** A correct response after a hint, scaffold, or revealed step retains its assistance classification. It may be useful instructional evidence, but it is excluded from the independent-retrieval numerator.

**LC-NOT-004 — No engine self-grading.** The solver or generator being evaluated must not be the sole correctness oracle for its own learning assessment. Use independent engineering ground truth where available.

## 4. Event semantics and measurement contract

**LC-EVENT-001 — Define events first.** Any measurement feature must define the semantics and producer of each event before treating it as evidence. Event classes include attempted retrieval, correct, incorrect, partial, hint requested, scaffold disclosed, answer revealed, abandoned, skipped, restored, and completed.

**LC-EVENT-002 — Independent versus assisted.** Every persisted attempt carries its assistance classification: independent, hinted, scaffolded, revealed, inferred, or unknown. A contract that defines a different measure must state it explicitly.

**LC-EVENT-003 — Partial is not binary.** Partial credit, equivalent-but-invalid answers, and ordinary incorrect answers retain distinct classifications where the assessor supports them. Do not silently promote partial performance to correct or collapse it into generic incorrect.

**LC-EVENT-004 — Auditable metric definition.** Every reported metric states numerator, denominator, eligible event set, canonical item identity, time window, exclusions, and known limitations. Immediate accuracy, delayed recall, independent solving, method selection, and transfer are separate measures.

**LC-EVENT-005 — Assessed versus unassessed.** Show "never assessed / no observations" distinctly from observed low performance or zero mastery. Missing observations are reported, not hidden.

**LC-EVENT-006 — Local-first portability.** Measurement stays compatible with the browser-only, local-first product. Record only data necessary for the defined outcome. Retain portable, interpretable event provenance. Nothing is uploaded.

## 5. Assessment design

**LC-FORM-001 — Equivalent but non-identical forms.** Baseline and follow-up assessments preserve the governing concept, solution depth, and approximate numerical difficulty while changing physical values, givens, and surface context. Generate and validate each form independently. Do not reuse an answer or numeric instance as a transfer item.

**LC-FORM-002 — Representative scope.** Sample Machine Design, HVAC/Air Conditioning, and Powerplant material. Use existing activity types: formula retrieval, numerical problems, equation identification, unit conversion, and MCQ. Keep activity types separately attributable.

**LC-FORM-003 — Predeclare delay windows.** Define baseline, immediate post-practice, delayed retention, and transfer assessments before collecting results. Select delay windows in advance (for example, 24 hours and 7 days). Record actual elapsed time and intervening practice exposure.

**LC-FORM-004 — Fresh items for delayed tests.** Do not describe a practiced item as an unpracticed retention test. Use new equivalent forms for delayed and transfer assessments.

## 6. Reporting

**LC-REPORT-001 — Raw denominators and uncertainty.** Report raw denominators and 95% Wilson intervals for proportions. Show small samples, missing observations, and attrition rather than suppressing them. Avoid false precision and unsupported causal language.

**LC-REPORT-002 — Four outcomes reported separately.** Immediate performance, delayed recall, independent solving, and transfer are four separate outcomes. Do not blend formula, unit-conversion, MCQ, and conceptual evidence into one score or posterior.

**LC-REPORT-003 — Learner-facing interpretation.** Show what evidence supports a recommendation and what new evidence would demonstrate improvement. A learner must distinguish an observed result from an inference or a policy suggestion. Metric meaning must not depend on color alone.

## 7. Evaluation protocol before any efficacy claim

**LC-EVAL-001 — Feasibility before efficacy.** Start with a single-learner feasibility pilot using representative BSME topics and a predeclared schedule. Do not generalize the result.

**LC-EVAL-002 — Predeclare measurements and comparison.** Predeclare the primary outcome (for example, delayed independent retrieval or transfer), baseline, forms, conditions, timing, and comparison. Where feasible, compare conditions such as blocked versus interleaved practice or scheduled versus self-selected review. Change one major mechanism at a time where feasible.

**LC-EVAL-003 — Failure criteria.** Declare failure criteria in advance: no improvement in the primary outcome, harm to prerequisite coverage or transfer, increased false diagnoses, unacceptable burden, or compromised accessibility or correctness.

**LC-EVAL-004 — Decision log.** Keep a decision log connecting policy changes to observed outcomes. Revise, narrow, or retire any policy that measured outcomes do not justify.

## 8. Non-goals and rejected shortcuts

- A higher mastery percentage or more completed activities is not proof of durable learning.
- Do not count generation, refresh, restore, skip, passive viewing, or answer reveal as successful independent retrieval.
- Do not infer learning from engagement volume or completion.
- Do not declare a universal scheduler interval, coefficient, or fading threshold without comparative evidence.
- Do not infer physical identity from equal dimensions, similar notation, common strings, or graph similarity.
- Do not fold the independent spatial platform workstream into this learning check.

## 9. Traceability

| Source | Canonical sections / IDs | Preserved scope |
|---|---|---|
| Learning Design, P0 outcomes and measurement | learning-design.md §3; LD-OUT, LD-EVID | Outcome definitions, event semantics, baseline protocol, uncertainty |
| Learning Design, P7 staged empirical validation | learning-design.md §12; LD-VAL | Pilot, predeclared delays, equivalent forms, cautious comparisons, decision log |
| Adaptive Learning Evidence and Decision Record | adaptive-learning-evidence.md §5 | Evaluation protocol, baseline comparison, predeclared outcomes, failure criteria |
| Learning Design, P11 analytics | learning-design.md §11; LD-ANA | Assessed versus unassessed, uncertainty visibility, no engagement proxies, portability |
