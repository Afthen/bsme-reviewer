# Adaptive Learning Evidence and Decision Record

**Purpose:** Preserve the research-informed design rationale that can otherwise be lost during repeated agent iterations. This is a durable decision aid, not a claim that any one algorithm is universally effective.

**Decision baseline:** BSME Reviewer is an intentionally AI/ML/LLM-free engineering learning product. Its learner experience may be personalized through deterministic, explicit rules and validated learner evidence. The product boundary is owner-approved; individual adaptation policies remain revisable.

## 1. How to read this record

Every proposal must distinguish:

- **Invariant:** correctness or integrity condition that cannot be traded away (engineering validity, honest evidence, privacy, deterministic grading contracts).
- **Product constraint:** a deliberate owner decision, currently including no AI/ML/LLM features.
- **Architecture:** a current design choice that may be replaced when a better complete design preserves invariants.
- **Pedagogical principle:** a research-supported direction whose effectiveness depends on implementation and context.
- **Policy hypothesis:** a concrete rule, threshold, schedule, or weighting requiring local evaluation.

A research result supports only the intervention, population, outcome, and conditions actually studied. Do not infer that “personalization works” means any adaptive rule works, that “interleaving works” means round-robin works, or that a tutor predicting answers accurately measures durable mastery.

## 2. Evidence-informed design conclusions

### 2.1 Deterministic tutoring is viable; adaptivity itself is not a magic ingredient

A college-level meta-analysis of intelligent tutoring systems found moderate positive learning effects overall (35 reports, 39 studies, 22 systems; reported effects around Hedges' g=0.32–0.37); these systems included different tutoring approaches, including production-rule cognitive tutors and constraint-based tutors. The results support the viability of structured, rule-based tutoring, but do not isolate adaptivity as the causal ingredient and do not establish that any specific BSME policy will work.

A 2026 randomized classroom experiment comparing adaptive and non-adaptive versions of an otherwise similar early-primary mathematics tutor (132 second-grade learners) found no significant difference in learning outcomes, cognitive load, or enjoyment. Its age/domain limit prevents direct generalization to university engineering, but it is a useful warning: dynamic difficulty adjustment alone is not evidence of improved learning.

**Design consequence:** personalize based on the learner's demonstrated needs and the learning objective, not because “adaptive” is inherently better. Compare proposed adaptation against a well-designed non-adaptive baseline.

### 2.2 Active problem solving matters

A meta-analysis of 225 undergraduate STEM studies found that active learning improved performance on examinations and concept inventories by about 0.47 standard deviations; traditional lecture students were more likely to fail. This supports learner activity that requires retrieval, decisions, problem solving, and feedback. It does not mean every screen must be a quiz or that more activity volume automatically improves learning.

**Design consequence:** prioritize meaningful learner decisions and independent problem solving over passive exposure, while retaining explanations and worked examples when they serve novice learning.

### 2.3 Retrieval and spacing are useful, but scheduling is contextual

A classroom distributed-practice meta-analysis (22 reports, 31 effect sizes, over 3,000 participants) reported a positive average effect (d=0.54) with very high heterogeneity (I²=92.13%). A study across nine introductory STEM courses found significant positive spaced-retrieval effects in some courses but not consistently across all courses.

**Design consequence:** support review after elapsed time and genuine retrieval, but do not hardcode a universal interval or claim an interval algorithm is optimal. Start with transparent, deterministic schedules and evaluate delayed recall by subject and item type. A calendar-time forgetting model is a distinct policy from work-exposure decay; do not mistake one for the other.

### 2.4 Interleaving means discrimination, not arbitrary variety

An undergraduate physics study (350 students across two lecture sections over eight weeks) found that interleaved homework improved performance on surprise tests compared with blocked practice (reported effects d=0.40 and d=0.91 across two stages), while later midterm differences were not significant. Learners may also perceive interleaving as harder or less effective.

**Design consequence:** create contrast sets of related but confusable principles when the goal is method selection. Respect prerequisites, physical feasibility, and topic context. Random alternation or round-robin across unrelated modes/topics is not automatically interleaving and may be merely scheduling variety.

### 2.5 Worked examples and scaffolding are valuable; fading rules are not settled

A meta-analysis of computer-based STEM scaffolding (144 experimental studies, 333 outcomes) reported a positive average effect (g=0.46). It found benefits across contexts but did not establish a single universally superior fading schedule.

**Design consequence:** provide useful worked examples and graduated support, then require independent performance. Fade support using repeated, relevant evidence and restore support when appropriate, but treat thresholds and transition rules as hypotheses. Do not infer mastery from opening/closing a scaffold or from exposure alone.

### 2.6 Personalization must be tied to a validated learner model

Personalization is not merely choosing a harder question after a correct answer. A useful deterministic learner model should preserve distinct dimensions such as:
- canonical concept/equation identity and prerequisite state;
- independent retrieval versus assisted response;
- method/equation/target selection;
- numerical execution and unit reasoning;
- error classes only when an authoritative assessor supports them;
- recent performance and calendar recency;
- scaffold dependence and recovery;
- delayed recall and transfer evidence;
- uncertainty, sample size, and evidence provenance.

Do not collapse these into one unqualified “mastery” number. Current BSME mastery/selection values are selection heuristics unless separately calibrated against independent outcomes. Next-answer prediction or fit to historical responses is not proof of retention or transfer.

## 3. Recommended deterministic personalization loop

Use this as a design pattern, not a mandatory implementation architecture:

1. **Represent the learning target.** Resolve the canonical knowledge identity, outcome, prerequisites, admissible assessment forms, and physical/context constraints.
2. **Read trustworthy learner evidence.** Use only persisted, attributable events. Separate independent, assisted, revealed, partial, inferred, and missing evidence.
3. **Estimate uncertainty honestly.** Sparse or contradictory history should result in uncertainty or a diagnostic probe, not false precision.
4. **Choose the next learning action.** Select among new instruction, worked example, guided attempt, independent retrieval, spaced review, deliberate contrast/interleaving, or transfer assessment.
5. **Explain the choice.** Give a concise reason such as overdue retrieval, repeated supported difficulty, prerequisite gap, or need to discriminate between two principles.
6. **Observe the response.** Record event semantics and outcome using deterministic, auditable grading and diagnostic contracts.
7. **Update evidence and policy state.** Apply versioned rules without rewriting historical events or merging unlike evidence.
8. **Validate outcomes.** Check immediate performance, independent retrieval, delayed retention, method selection, and transfer separately.

Adaptation may change activity selection, order, spacing, scaffolding, or item difficulty. It must not alter engineering truth, silently reveal answers, fabricate a diagnosis, or use engagement as a substitute for learning.

## 4. Decisions for current BSME heuristics

| Existing or proposed heuristic | Decision | Reason / required treatment |
|---|---|---|
| Round-robin across modes/topics/banks | **Not a pedagogical invariant** | Keep only as a transparent baseline or user-selected variety policy. It is not equivalent to evidence-based interleaving. |
| Fixed sequence for all learners | **Revisable** | May be a baseline; allow evidence-based deterministic adaptation when supported and evaluated. |
| Difficulty-only adaptation | **Insufficient alone** | Adapt task selection/support to the diagnosed learning objective, not merely correctness or difficulty. |
| One universal scaffold-fading threshold | **Hypothesis** | Version and evaluate; use repeated independent evidence, uncertainty, and recovery. |
| Work-exposure-only retention decay | **Current implementation policy, not learning-science law** | Calendar-time forgetting and delayed retrieval deserve explicit evaluation. Do not silently replace the current model; compare policies on delayed outcomes. |
| No calendar scheduling | **Revisable product capability** | Research supports testing spaced review; add only with trustworthy event history, deterministic due logic, local persistence, and delayed-recall validation. |
| Separate formula, unit, MCQ evidence ledgers | **Preserve semantic separation** | A shared review experience is possible, but unlike constructs must not be merged into one posterior or presented as equivalent competence without validated mappings. |
| Local-only learner data | **Owner-approved privacy/product constraint** | Not a universal pedagogy rule. Preserve unless the owner explicitly changes the product decision with privacy/security review. |
| No AI/ML/LLM feature | **Owner-approved product constraint** | Preserve. Rule-based deterministic adaptation is allowed; research on AI tutors is not authorization to add AI. |
| Beta posterior / selection mastery | **Measurement/selection model, not validated competence by default** | Keep names and UI claims calibrated to what the statistic actually measures. Validate against independent and delayed outcomes before stronger claims. |

## 5. Evaluation protocol before claiming efficacy

A proposed adaptation policy should be compared with a clear baseline and should predeclare:

- **Population/context:** learner level, subject, prerequisite coverage, prior knowledge, and delivery context.
- **Intervention:** exact deterministic policy version, parameters, candidate pool, and what differs from baseline.
- **Primary outcome:** select one primary learning outcome (e.g. delayed independent retrieval or transfer); do not choose after seeing results.
- **Secondary outcomes:** immediate accuracy, method selection, solution quality, scaffold dependence, learner effort/cognitive load where measurable, and accessibility.
- **Timing:** baseline, immediate post-practice, and predeclared delayed tests; record actual elapsed time.
- **Forms:** equivalent but non-identical items; prevent answer memorization and report item/form difficulty limitations.
- **Comparison:** blocked vs deliberately interleaved, fixed vs evidence-adaptive, or current vs proposed spacing; change one major mechanism at a time where feasible.
- **Analysis:** effect estimate, uncertainty interval, sample size, missingness, attrition, subgroup/context variation, and practical significance.
- **Failure criteria:** no improvement in the primary outcome, harm to prerequisite coverage or transfer, increased false diagnoses, unacceptable burden, or compromised accessibility/correctness.

A small pilot can establish feasibility and uncover failure modes. It does not establish general efficacy. Do not claim population-level effectiveness from a handful of learners or one topic.

## 6. Implementation guardrails

- Deterministic and reproducible for a fixed learner-event history, policy version, and injected clock.
- No AI/ML/LLM service, model inference, generative tutor, or model grading.
- No answer leakage or use of hidden ground truth in learner-facing support.
- No false evidence from generation, viewing, refresh, restore, skip, abandonment, or answer reveal.
- No diagnosis beyond the authoritative assessor's supported evidence.
- No blending formula, unit-conversion, MCQ, or conceptual evidence merely to simplify scheduling.
- No universal intervals, coefficients, thresholds, or difficulty rules without comparative validation.
- Local-first persistence and versioned, idempotent history remain the current product boundary.
- Persisted assessment evaluations are cached display data, not authority: on restore, recompute the evaluation from the canonical question and normalized saved submission. Reject malformed response containers and never trust a stored score.
- Keep policy versions and event definitions inspectable so an algorithm change does not silently reinterpret historical evidence.

## 7. Source references

1. Steenbergen-Hu, S., & Cooper, H. (2014). *A meta-analysis of the effectiveness of intelligent tutoring systems on college students’ academic learning.* Journal of Educational Psychology. https://doi.org/10.1037/a0034752
2. *Effectiveness of adaptive versus non-adaptive intelligent tutoring systems in early primary mathematics* (2026). Computers and Education: Open. https://doi.org/10.1016/j.caeo.2026.100420
3. Freeman, S., et al. (2014). *Active learning increases student performance in science, engineering, and mathematics.* PNAS. https://doi.org/10.1073/pnas.1319030111
4. Samani, J., & Pan, S. C. (2021). *Interleaved practice enhances memory and problem-solving ability in undergraduate physics.* npj Science of Learning. https://doi.org/10.1038/s41539-021-00110-x
5. Mawson, R. D., & Kang, S. H. K. (2025). Meta-analysis of classroom-based distributed practice. Behavioral Sciences. https://doi.org/10.3390/bs15060771
6. Bego, C. R., et al. (2024). Spaced retrieval practice in nine introductory STEM courses. International Journal of STEM Education. https://doi.org/10.1186/s40594-024-00468-5
7. Belland, B. R., et al. (2017). Meta-analysis of computer-based scaffolding in STEM education. Review of Educational Research. https://doi.org/10.3102/0034654316670999
8. Šarić-Grgić, I., et al. (2024). *Twenty-five years of Bayesian knowledge tracing: a systematic review.* User Modeling and User-Adapted Interaction. https://doi.org/10.1007/s11257-023-09389-4
9. Yuriev, A., et al. (2026). Systematic review of evidence-based learning strategies in STEM higher education. International Journal of STEM Education. https://doi.org/10.1186/s40594-026-00632-z

## 8. Limits and maintenance

This record synthesizes selected research; it is not a full systematic review or a guarantee that the reported interventions transfer unchanged to BSME Reviewer. Some evidence comes from undergraduate STEM, some from college ITS generally, and some from younger learners or broad classroom settings. Meta-analytic averages hide substantial variation.

When new research, local learner data, or a better measurement design changes a conclusion, update this record and the relevant requirement in [Learning Design](learning-design.md). Keep the source, date/version, scope, and reason for the change. Do not preserve a weak heuristic merely because it is already in code or because an old agent instruction called it mandatory.
