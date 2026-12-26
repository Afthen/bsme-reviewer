# Learning Design Specification

**Status:** Normative product specification; implementation and empirical claims remain subject to the evidence rules below.  
**Scope:** Learning outcomes, retrieval, diagnosis, scaffolding, interleaving, conceptual understanding, cross-domain knowledge, notation literacy, learner analytics, validation, and learning-critical usability.

This document is the canonical home for stable pedagogical product requirements. It consolidates the requirements and source workstreams recorded in issue [#315](https://github.com/Afthen/bsme-reviewer/issues/315), including P0–P7, X, Y, Z, cross-cutting governance, and the source-level notation/accessibility audit. Issue #315 is retained as historical intake and provenance; current execution scope, dependencies, decisions, blockers, and acceptance evidence belong in the relevant live GitHub issues and PRs.

## 1. Authority and document boundaries

The repository has deliberately separate authority layers. A document may link to another authority but must not silently redefine it.

| Layer | Authoritative home | Owns | Does not own |
|---|---|---|---|
| Universal agent rules | [CORE_RULES.md](../CORE_RULES.md) | Universal authority, safety, correspondence, approval, and execution invariants | Product pedagogy or repository-specific implementation |
| Repository agent workflow | [AGENTS.md](../AGENTS.md) | Repository workflow, boot order, verification, delivery, local conventions | Product behavior or universal rules |
| Product overview | [README.md](../README.md) | Product identity, architecture orientation, product-wide invariants, links | Detailed learning-design requirements |
| Pedagogical product contract | This document | What learning outcomes the product should support, evidence semantics, learning interaction requirements, notation literacy, and validation principles | Current implementation details owned by subsystem specs; live task status |
| Subsystem implementation contracts | Owning files under `docs/`, especially [Mastery](mastery.md) and [Architecture](architecture.md) | Current data models, subsystem boundaries, persistence, algorithm and interface contracts | The full pedagogical rationale or live roadmap |
| Live execution and decisions | The relevant GitHub issues and PRs | Bounded task scope, dependencies, decisions, blockers, current status, acceptance evidence, review and delivery | Stable product specification |

**LD-GOV-001 — One authority per fact.** Requirements in this document are normative unless explicitly labeled as a hypothesis or recommendation. Existing implementation contracts remain authoritative for the exact behavior they already define. If this document and a subsystem contract appear to conflict, do not resolve the conflict by silently copying one rule into the other: record the discrepancy in the owning task, determine whether the product requirement or implementation contract is stale, and update the correct authority.

**LD-GOV-002 — Keep plans out of product specifications.** This document describes durable product requirements. It must not become a live implementation roadmap, PR checklist, issue hierarchy, or status dashboard. GitHub issues are the sole planning authority under CORE_RULES M-05. Create or reuse one issue for each bounded outcome when durable coordination, dependencies, ownership, or evidence warrant it; link dependencies explicitly and create structural parent/child relationships only when they materially improve ownership or execution. There is no required `[MASTER PLAN]` root, special title, label, or recursively nested issue hierarchy.

**LD-GOV-003 — Separate agent, product, and execution rules.** Universal agent conduct belongs in CORE_RULES; repository agent workflow belongs in AGENTS; product behavior belongs in README and the owning `docs/` contract; task-specific plans and evidence belong in GitHub issues/PRs. Do not move product requirements into agent instructions merely because agents implement them.

**LD-GOV-004 — Preserve provenance.** Every requirement has a stable identifier. Changes to its meaning require a deliberate edit to this file and a traceable implementation/decision record. Issue #315 retains original workstream comments, audit notes, and screenshot evidence as provenance.

## 2. Epistemic status and normative language

Classify each statement by what kind of authority it has; these categories must not be conflated:

1. **Hard product/domain invariants** — correctness and integrity constraints that learning features must never violate (engineering validity, honest evidence, assessment integrity, provenance, privacy/security).
2. **Owner-approved product constraints** — deliberate product boundaries, currently including no AI/ML/LLM features and local-first learner data. These are binding product decisions, not universal claims about pedagogy.
3. **Architectural and implementation decisions** — current technical choices and contracts. They govern compatibility while current, but may be deliberately replaced when a better complete design preserves the invariants and product constraints.
4. **Learning principles and observable product contracts** — evidence-informed instructional directions and behavior a learner or test can observe. Principles guide design; contracts specify what the product currently promises. Neither by itself proves efficacy.
5. **Experimental hypotheses** — tunable policies and claims (for example intervals, selection weights, fading thresholds, sequencing, and difficulty rules) that require evaluation; they are not permanent truths.

The words **MUST**, **MUST NOT**, **SHOULD**, and **MAY** express normative force within the relevant authority class. A MUST attached to an invariant or current product contract is an acceptance constraint; it does not turn an empirical hypothesis into a scientific fact. A SHOULD may be departed from with a documented rationale. Hypotheses must not be promoted to MUST-level product facts merely because an implementation uses them.

**LD-GOV-005 — Distinguish requirement from evidence.** A product can implement a learning feature without proving that the feature improves learning. Feature completion, engagement, immediate accuracy, and visual polish are not efficacy evidence.

**LD-GOV-006 — Label uncertainty.** Observations, inferences, hypotheses, and validated findings must remain distinguishable in stored evidence, analytics, documentation, and user-facing claims.

## 2.1 Evidence-informed policy governance

This specification defines product outcomes and integrity contracts; it does not make every current instructional policy immutable. Before designing or changing adaptation, agents and contributors MUST consult [Adaptive Learning Evidence and Decision Record](adaptive-learning-evidence.md), which records the current research synthesis, AI-free product boundary, deterministic personalization pattern, and explicit decisions about existing heuristics.

The evidence hierarchy is:
1. Engineering/domain correctness, truthful evidence, privacy/security, and assessment integrity are hard invariants.
2. The no-AI/ML/LLM direction and local-first learner-data boundary are current owner-approved product constraints, not claims about universal pedagogy.
3. Architecture and current algorithms are revisable implementation decisions.
4. Retrieval, spacing, interleaving, scaffolding, feedback, and personalization are evidence-informed principles whose effects depend on context and implementation.
5. Intervals, weights, thresholds, sequencing, difficulty rules, and fading schedules are hypotheses until evaluated.

No implementation choice becomes a learning-science fact through repetition. In particular, round-robin activity selection is not automatically interleaving; a mastery score or next-answer prediction is not automatically demonstrated competence; and dynamic difficulty adjustment alone is not proof of effective personalization.

A material policy proposal MUST name the target outcome, learner/context assumptions, evidence and limitations, baseline comparison, policy version, and evaluation plan. Prefer simple, deterministic, explainable policies; evaluate independent performance, delayed retention, method selection, and transfer separately. Update this specification when the durable product contract changes, and update the evidence record when research interpretation changes.

## 3. North-star outcomes and measurement contract (P0)

The product's north-star outcome is that a learner can independently solve unfamiliar engineering problems, retain knowledge over time, select valid governing principles, and explain why a solution is physically and mathematically appropriate.

### 3.1 Outcome dimensions

**LD-OUT-001 — Delayed retrieval.** Measure successful retrieval by canonical learning item after predeclared delay windows, not only immediately after exposure or practice.

**LD-OUT-002 — Independent solution.** Measure whether the learner can complete the required reasoning and solution before hints, worked steps, or answer disclosure. Assisted performance must not be reported as independent performance.

**LD-OUT-003 — Method and target selection.** Measure correct governing-equation, target-variable, and output selection separately from downstream algebra and numerical execution.

**LD-OUT-004 — Transfer.** Assess unfamiliar surface forms, changed givens, altered contexts, and mixed-topic problems. Transfer must be reported separately from repetition of familiar forms.

**LD-OUT-005 — Error recurrence.** Track recurrence by supported diagnostic class and canonical concept/context, with confidence and provenance. Do not claim a stable misconception from one ambiguous answer.

**LD-OUT-006 — Support dependence.** Measure scaffold/hint dependence and time-to-independent-solution only when the event stream can distinguish support exposure from independent work.

**LD-OUT-007 — Coverage and uncertainty.** Report assessed coverage, unassessed coverage, sample size, missing observations, form, delay, context, and uncertainty. A single learner pilot is a feasibility result, not evidence of population efficacy.

### 3.2 Event semantics

**LD-EVID-001 — Define events before analytics.** Any measurement or scheduling feature MUST define the semantics and producer of each event before treating it as evidence. Relevant event classes include attempted retrieval, correct, incorrect, partial, hint requested, scaffold disclosed, answer revealed, abandoned, skipped, restored, and completed.

**LD-EVID-002 — Exposure is not retrieval.** Passive viewing, problem generation, refresh, restore, untouched skip, and answer/solution exposure MUST NOT count as successful independent retrieval. Completion is a workflow state, not automatically a learning event.

**LD-EVID-003 — Independent and assisted evidence are distinct.** A correct response after a hint, scaffold, or revealed step must retain its assistance classification. It may be useful instructional evidence, but it is excluded from an independent-retrieval numerator unless a validated contract explicitly defines a different measure.

**LD-EVID-004 — Partial is not binary.** Partial credit, equivalent-but-invalid answers, and ordinary incorrect answers must retain distinct classifications when the assessor can support them. Partial performance must not be silently promoted to correct or collapsed into generic incorrect if the distinction is available.

**LD-EVID-005 — Metric definitions are auditable.** Every reported metric MUST specify numerator, denominator, eligible event set, canonical identity, time window, exclusions, and known limitations. Immediate accuracy, delayed recall, independent solving, method selection, and transfer are separate measures.

**LD-EVID-006 — Comparable forms.** Baseline and follow-up assessments SHOULD use equivalent but non-identical forms to reduce answer memorization. Record form identity and difficulty/context assumptions.

**LD-EVID-007 — Representative scope.** A baseline protocol SHOULD sample representative Machine Design, HVAC/Air Conditioning, and Powerplant material, using relevant existing activity types: formula retrieval, numerical problems, equation identification, unit conversion, and MCQ. These activity types remain separately attributable.

**LD-EVID-008 — Privacy-conscious local-first measurement.** Measurement design MUST remain compatible with the browser-only/local-first product unless a separate approved product decision changes that architecture. Record only data necessary for the defined outcome and retain portable, interpretable event provenance.

## 4. Retrieval scheduling (P1)

The learner should be able to answer: “What should I review now, and why?” A review queue may coordinate activities, but must not erase the distinct evidence models of the activities it presents.

**LD-RET-001 — Canonical review identities.** Formula retrieval is keyed by canonical equation identity; unit-conversion retrieval by physical dimension plus quantity kind; MCQ retrieval by question identity or a defensible bank/question grouping. Topic labels are curriculum taxonomy, not substitutes for learning-item identity.

**LD-RET-002 — Independent scheduling ledgers.** Formula, unit-conversion, and MCQ scheduling evidence and policies remain separate. A shared due-list is orchestration/presentation only; it MUST NOT create a blended mastery posterior or imply cross-domain equivalence.

**LD-RET-003 — Evidence inputs.** A scheduler may use last genuine retrieval, outcome classification, elapsed time, recent success/failure sequence, defensible difficulty/effort signals, and independent-versus-assisted status. Inputs that are not reliably observed must not be fabricated.

**LD-RET-004 — Actionable prioritization.** Scheduling SHOULD balance due/at-risk items with new material and curriculum coverage. Every recommendation MUST have an understandable reason, such as overdue retrieval, recent failure, repeated supported error, or weak independent recall.

**LD-RET-005 — Explicit event effects.** Correct, incorrect, partial, hinted, scaffolded, revealed, skipped, abandoned, restored, and duplicate events must have explicit policy treatment. No event may be treated as equivalent merely for implementation convenience.

**LD-RET-006 — Determinism.** For a fixed event history, policy version, and clock input, schedule output MUST be reproducible. Time is an injected input in tests; tests must not depend on uncontrolled wall-clock timing.

**LD-RET-007 — Portable history.** Scheduling must remain local-first and compatible with versioned mastery import/export. Event merge semantics, source identity, idempotency, and conflict behavior must be defined before cross-device scheduling depends on merged history.

**LD-RET-008 — Outcome validation.** Scheduler policies must be evaluated against delayed-recall outcomes. No interval, coefficient, or algorithm may be described as optimal without suitable comparative evidence.

**LD-RET-009 — No false review.** Generation, viewing, refresh, restore, untouched skip, and duplicate replay create no new successful retrieval event.

## 5. Diagnostic model and feedback (P2)

The purpose of diagnosis is to give the learner a useful next action without claiming more than the response establishes or leaking the answer.

**LD-DIAG-001 — Supported error taxonomy.** Where observable, distinguish:
- wrong governing principle/equation;
- wrong target/output variable or invalid equation path;
- missing prerequisite or misunderstood dependency;
- algebraic rearrangement or sign error;
- incorrect substitution or wrong known quantity;
- unit, dimension, or quantity-kind inconsistency;
- conversion-factor or unit-frame error;
- arithmetic, rounding, or precision error;
- physical-domain, model-assumption, or feasibility error;
- interpretation, direction, sign, or reasonableness error;
- incomplete response, hint dependence, or answer reveal.

**LD-DIAG-002 — Observed versus inferred.** Persisted diagnosis must identify whether it is directly emitted by an authoritative assessor or inferred from a pattern. Inference must carry provenance, confidence, and supporting observations. If the answer does not establish a cause, classify it as unknown rather than inventing a misconception.

**LD-DIAG-003 — Reuse authoritative semantics.** Diagnostic classification SHOULD reuse authoritative equation identification, solver, unit engine, and answer-step diagnostics. A second heuristic evaluator must not silently contradict the engine whose result is being explained.

**LD-DIAG-004 — Preserve partial outcomes.** Equivalent-unit but invalid-frame answers, wrong-variable-role outcomes, partial numeric results, and other supported partial classes remain distinguishable from fully correct and unsupported incorrect responses.

**LD-DIAG-005 — Remediate without leakage.** Feedback SHOULD identify the next useful concept or action without revealing hidden physical values, the intended next equation, the correct output variable, or a complete solution before the learner commits.

**LD-DIAG-006 — Recurrence is contextual.** Recurring patterns are grouped by canonical concept and relevant context, not merely similar strings or topic labels. Repeated evidence must be deduplicated and attributable.

**LD-DIAG-007 — Unknown fallback.** When no supported diagnosis exists, the product still provides cautious, useful feedback (for example, retry/check units/revisit the relevant step) while explicitly avoiding an unsupported causal claim.

**LD-DIAG-008 — Diagnostic validation.** Each diagnostic class requires observable detection criteria, positive and negative examples, unknown fallbacks, and tests for false positives. False-positive diagnosis is itself a quality metric.

## 6. Worked examples, scaffolding, and fading (P3)

Support should help a novice understand a solution while progressively returning the reasoning burden to the learner. Support level is not mastery evidence by itself.

**LD-SCAF-001 — Explicit support continuum.** The instructional continuum is:
1. fully worked example with reasoning;
2. worked example with selected steps omitted;
3. partially completed derivation with one required decision;
4. governing-equation/output selection without the derivation;
5. independent multi-step solution;
6. transfer problem with changed context or combined principles.

An implementation may use fewer visible stages if the learner's support transition remains explicit and testable.

**LD-SCAF-002 — Evidence-based fading.** Reduce support based on repeated demonstrated performance and stable independence, not time spent, generation count, one lucky answer, or passive exposure.

**LD-SCAF-003 — Recovery.** Restore appropriate support after meaningful failure or unstable recall without punishing deliberate explanation review. Promotion and demotion criteria must be explicit, bounded, and testable.

**LD-SCAF-004 — Assistance classification.** Assisted answers remain assisted; opening a worked solution or revealing an answer is not independent retrieval. Session-only solution-step disclosure must not be silently converted into durable mastery evidence.

**LD-SCAF-005 — Graduated hints.** Where hints exist, their levels SHOULD progress from conceptual cue, prerequisite reminder, governing relation, algebraic cue, unit cue, to full answer reveal. Each disclosure level must have explicit event semantics.

**LD-SCAF-006 — Step disclosure is not answer reveal.** Expanding/collapsing a derivation or inspecting a non-answer explanation must not accidentally reveal the final answer. Full answer reveal is an explicit action and is recorded distinctly.

**LD-SCAF-007 — Knowledge isolation.** Hints, derivations, tools, and learner-facing explanations may use givens and demonstrated answers only. They must not read hidden ground truth or expose the next intended equation/answer before learner commitment.

**LD-SCAF-008 — Scope of support.** Specify whether support state is activity-local, item-local, or shared across activities. Cross-activity transfer of fading state requires an explicit evidence and identity contract.

**LD-SCAF-009 — Fading acceptance.** Tests must cover promotion, demotion, partial performance, interrupted sessions, refresh/recovery, import/merge, keyboard access, and the distinction between assisted and independent outcomes.

## 7. Interleaving and mixed-topic method selection (P4)

Engineering assessments often require the learner to identify which principle applies without being told the chapter or formula family. Variety alone is not interleaving.

**LD-INT-001 — Explicit curriculum scope.** Mixed practice samples from an explicitly selected curriculum scope while preserving each topic's generator, physical constraints, assumptions, and mastery identity.

**LD-INT-002 — Method selection before solution.** Where appropriate, the learner must identify the governing topic/principle or method before being shown the solution path. The interface must not reveal the chapter/formula family in advance.

**LD-INT-003 — Valid combinations only.** Interleave near-neighbor concepts only where their distinction is well-defined and assessable. Preserve prerequisites, feasible generation domains, and model assumptions; never create an invalid physical combination merely to increase variety.

**LD-INT-004 — Recognition is not application.** Equation identification is one decision task; it does not replace full numerical application and independent solution.

**LD-INT-005 — Contrast sets.** Distinguish purposeful contrast sets (with a documented reason for pairing confusable principles) from random variety. Record the rationale where a pair is intentionally contrasted.

**LD-INT-006 — Reproducibility and evaluation.** Seeded sampling must be reproducible. Evaluation must distinguish blocked versus interleaved practice, method-selection accuracy, numerical application, and unfamiliar transfer. Do not infer transfer from topic variety alone.

## 8. Conceptual and physical understanding (P5)

A learner can execute algebra while misunderstanding the physical system, assumptions, signs, trends, or limiting behavior. Conceptual assessment should target meaningful engineering relationships, not trivia.

**LD-CON-001 — Derive prompts from domain invariants.** Identify high-value conceptual invariants in existing engineering topic contracts before inventing generic question frameworks.

**LD-CON-002 — Conceptual dimensions.** Suitable prompts may assess:
- physical meaning of variables and terms;
- why a governing relation applies and its assumptions;
- direction/sign and qualitative trend;
- proportionality and sensitivity to changed inputs or losses;
- limiting cases, order of magnitude, and reasonableness;
- conservation, mass/energy balances, and feasible regions;
- interpretation of diagrams, state plots, and process topology.

**LD-CON-003 — Predict before calculating.** Use prediction-before-calculation when it tests a meaningful physical expectation and does not disclose the target result.

**LD-CON-004 — Deterministic response contract.** Do not request or grade free-form written rationales, essays, or arbitrary prose. Assess reasoning through structured choices, constrained numerical fields, explicit assumptions/constraints, governing-equation selection, and individually verifiable intermediate decisions. Every response field must have a deterministic grading rule and, where numerical, an independent oracle and explicit tolerance.

**LD-CON-005 — Attribution boundaries.** Conceptual evidence is attributed only to the concept actually tested. It does not automatically update formula mastery, unit mastery, or MCQ mastery.

**LD-CON-006 — Independent rationale.** Correctness rationales must be source-backed or independently validated. Distractors should represent plausible misconceptions, not arbitrary wrong statements.

**LD-CON-007 — Separate evidence.** Conceptual outcomes remain separate from numeric and MCQ outcomes unless a validated mapping explicitly supports a relationship. Transfer tasks may ask learners to select or record a structured prediction before calculating; do not require free-form explanation.

## 9. Cross-domain engineering knowledge and emergent connections (X)

This is a long-horizon knowledge architecture capability. It must enrich domain learning without flattening independent topic models or claiming equivalence where only similarity exists.

**LD-XDOM-001 — Preserve local domain graphs.** Keep each topic's canonical equation inventory, variable schema, physical assumptions, constraints, and ground-truth generator locally owned. Add cross-domain relationships as a separate typed graph/projection; do not merge topic DAGs into one undifferentiated graph.

**LD-XDOM-002 — Typed relationships.** Cross-domain edges must identify the kind of relationship they assert (for example, shared mathematical structure, analogous physical role, dependency, transformation, limiting-case relation, or genuine semantic identity). A generic “related” edge is insufficient when the distinction affects reasoning.

**LD-XDOM-003 — No pairwise-link explosion.** Prefer discoverable relationships derived from canonical structure, shared typed semantics, and explicit domain knowledge over manually authored links for every topic pair. Emergent discovery creates candidates, not automatically validated facts.

**LD-XDOM-004 — Epistemic status and provenance.** Each relationship must carry provenance and a status such as candidate, reviewed, validated, disputed, or rejected, plus the evidence/rationale needed to explain it. Similarity scores or embeddings may rank candidates but cannot establish physical identity.

**LD-XDOM-005 — Explainability.** A learner-facing connection must explain why two concepts are connected, what is shared, what differs, and where the analogy stops. Preserve assumptions, operating regimes, reference states, and quantity kinds.

**LD-XDOM-006 — Identity guardrail.** Mathematical similarity, equal dimensions, similar symbols, shared words, or common solution patterns do not prove physical equivalence. Do not collapse canonical identities to make the graph easier to traverse.

**LD-XDOM-007 — Learner-directed traversal.** Cross-domain navigation should support movement from a known concept to a genuinely related concept and explain the connection without replacing the learner's current domain context or silently changing the task's governing model.

**LD-XDOM-008 — Validation.** Test relationship discovery against positive, negative, ambiguous, and false-analogy cases across Mechanical Design, HVAC, and Powerplant. An expert-reviewable explanation and an explicit rejection path are required before a candidate relationship is treated as validated.

## 10. Variable identity, notation, terminology, and aliases (Y)

Notation is part of engineering literacy. Internal identity, preferred display, and source/context notation are distinct layers. Alias normalization must never be used as a shortcut for merging concepts.

### 10.1 Identity model

**LD-NOT-001 — Stable canonical identity.** Every variable has a stable semantic identity independent of its name, symbol, unit string, or display label. Equation ASTs, solver relations, evidence, and cross-domain links use canonical schema keys.

**LD-NOT-002 — Full physical meaning.** Identity must capture more than dimension: quantity kind; extensive/specific or mass basis; stream/location; component; direction/sign; datum/reference; phase/state; and operating regime where relevant.

**LD-NOT-003 — Three presentation layers.**
- Canonical identity/schema key: stable internal anchor, not an implementation identifier printed to learners.
- Preferred name and symbol: deliberate default for source-neutral authored/generated material.
- Contextual notation and terminology: source-, textbook-, standard-, topic-, or activity-specific forms with declared scope and equivalence.

**LD-NOT-004 — Structured variants.** Name variants and symbol variants are distinct structured data. Each variant records relation kind, context/scope, source or convention, preferred status where applicable, locale, and notes. Legacy mixed alias arrays are migration input, not the target semantic model.

**LD-NOT-005 — Typed relation semantics.** Distinguish exact synonym, broader/narrower term, colloquial term, deprecated term, source-specific term, related-but-not-equivalent concept, equivalent notation within a declared context, alternate convention, historical notation, and ambiguous notation. Related concepts are not aliases.

### 10.2 Resolution and rendering

**LD-NOT-006 — Context-aware resolution.** Resolution returns an explicit state such as resolved, ambiguous, unknown, or invalid/out-of-scope. It must use active topic/equation/source context. Ambiguous tokens never silently resolve by insertion order or global familiarity.

**LD-NOT-007 — Parsing is not presentation.** Natural-language name aliases are not automatically algebraic tokens. Formula parsing, canonical variable resolution, unit evaluation, and learner-facing display are separate concerns. Only proven symbol equivalence in declared context may normalize to a canonical key.

**LD-NOT-008 — Preserve authentic notation.** If a problem is adapted from an identifiable textbook, standard, or other source, preserve its notation where permitted. Source-neutral generation uses the owning topic/equation's preferred name and symbol consistently.

**LD-NOT-009 — Consistent problem convention.** Given/required lists, equations, diagrams, worked steps, hints, and explanations use the selected problem convention. If notation changes across a derivation, show the mapping at the transition. Never silently substitute a symbol in a way that appears to change the physical quantity.

**LD-NOT-010 — Teach mapping progressively.** Identify a contextual symbol with its physical quantity at first meaningful use where helpful. Keep statements readable; put extended source/convention detail and related-term distinctions in nearby explanations/tooltips rather than dumping all aliases into every problem.

**LD-NOT-011 — Expose ambiguity and false friends.** Overloaded symbols must be qualified or disambiguated. Near-synonyms and false friends must explain the distinction; do not infer identity from equal dimensions, similar strings, common letters, or semantic similarity.

**LD-NOT-012 — Cross-domain alignment.** Exact synonyms and scoped notation variants may help discover candidate links. Related-but-not-equivalent terms create typed concept relationships, not identity merges. Ambiguous symbols alone never create global graph edges.

### 10.3 Migration and acceptance

**LD-NOT-013 — Inventory before migration.** Inventory schema fields and every consumer of legacy `aliases`, `nameAliases`, and `symbolAliases`; classify each consumer as parsing, algebra, unit evaluation, display, search, tooltip, authoring, or indexing.

**LD-NOT-014 — Collision audit.** Produce a deterministic report of duplicate/ambiguous aliases within active schemas and across topic families. Compare all existing arrays for omissions, duplicates, contradictions, category leakage, and inconsistent primary labels.

**LD-NOT-015 — Representative migration first.** Define the structured identity/variant contract before broad data migration. Preserve source evidence; do not bulk-promote unverified strings to verified equivalence. Validate a representative vertical slice spanning HVAC, Machine Design, and Powerplant, including exact synonym, source-specific notation, ambiguous symbol, and related-but-not-equivalent concept.

**LD-NOT-016 — Canonical solver boundary.** Solver and AST remain keyed by canonical identities. Replace heuristic lookup with context-aware resolution; update display/tooltips to use explicit preferred fields and grouped variants, not arbitrary first-entry fallback.

**LD-NOT-017 — Adversarial coverage.** Tests cover alias collisions, scope, ambiguous tokens, parsing/rendering separation, migration, source notation preservation, false friends, overloaded symbols, same-dimension distinct quantities, and cross-domain homonyms.

**LD-NOT-018 — Known false-friend hazards.** The audit identified examples requiring explicit review, not automatic equivalence: F/P/W notation conflicts across Machine Design schemas; HVAC Pv/Pw/e overlaps; humidity ratio versus specific humidity; relative humidity versus degree of saturation; eccentricity versus vapor pressure; deflection versus coordinate notation; and context-specific P_i forms. These examples are prompts for source-backed review, not a complete or timeless inventory.

## 11. Learner-facing analytics and progress (P6)

Analytics should help the learner decide what to do next and understand what the evidence actually demonstrates.

**LD-ANA-001 — Evidence-centered presentation.** Present evidence coverage, independent retrieval, delayed recall, recurring error classes, scaffold dependence, and transfer. Do not substitute one opaque percentage for distinct outcomes.

**LD-ANA-002 — Assessed versus unassessed.** Show assessed and unassessed coverage explicitly. “Not assessed/no observations” is distinct from observed low performance or 0% mastery in labels, colors, accessible names, exports, and parent aggregation.

**LD-ANA-003 — Preserve ledgers.** Maintain material-weighted formula aggregation and separate MCQ/unit-conversion ledgers. Any parent projection must preserve the evidence semantics and denominator of its children.

**LD-ANA-004 — Explain recommendations.** State what evidence supports a recommendation and what new evidence would demonstrate improvement. A learner must be able to distinguish an observed result from an inference or a policy suggestion.

**LD-ANA-005 — Uncertainty visibility.** Sparse evidence, small samples, missing attempts, and uncertain classifications must be visible. Avoid false precision and unsupported causal language.

**LD-ANA-006 — Portable history.** Raw event/history export must use a versioned schema with stable identity, provenance, source attribution, and deterministic/idempotent merge semantics.

**LD-ANA-007 — No engagement proxies.** Streaks, session duration, time-on-app, number of generated problems, and activity volume are not learning outcomes unless a separately validated research question justifies their use as explanatory variables. Never present them as proof of learning.

**LD-ANA-008 — Accessible interpretation.** Metric meaning must not depend on color alone. Touch, pointer, and keyboard interaction must preserve the same evidence and interaction semantics.

## 12. Staged empirical validation (P7)

Learning policies are evaluated against learning outcomes, not aesthetic elegance or intuition.

**LD-VAL-001 — Feasibility before efficacy.** Start with a single-learner feasibility pilot using representative BSME topics and a predeclared schedule. Do not generalize the result to a student population.

**LD-VAL-002 — Predeclare measurements.** Define baseline, immediate post-practice, delayed retention, and transfer assessments before collecting the relevant results. Select delay windows in advance.

**LD-VAL-003 — Equivalent forms.** Use equivalent but non-identical forms; record form, coverage, estimated difficulty, learner familiarity, and administration context.

**LD-VAL-004 — Compare conditions cautiously.** Where feasible, compare blocked/interleaved practice, full worked examples/fading, and scheduled/self-selected review. An uncontrolled pilot does not establish causality.

**LD-VAL-005 — Context and missingness.** Record adherence, missing attempts, device/context, prior familiarity, and form differences. Report uncertainty and limitations.

**LD-VAL-006 — Change control.** Where practical, revise one major mechanism at a time and keep a decision log connecting policy changes to observed outcomes.

**LD-VAL-007 — Retain only supported policies.** Keep a policy when measured outcomes justify it and engineering correctness, accessibility, and learner trust remain intact. Otherwise revise, narrow, or retire it.

**LD-VAL-008 — Population research.** Broader student studies require appropriate consent and privacy-conscious handling. Do not imply a representative cohort from a personal feasibility pilot.

## 13. Usability, accessibility, and technical visual communication (Z)

Usability and technical fidelity are part of whether a learner can interpret and operate the product. They are not evidence of learning gain and do not justify a broad redesign without a specific defect.

**LD-UX-001 — Responsive shell geometry.** Header controls remain contained in the header and do not overlap the first content region at 320px, 390px, intermediate/tablet, and desktop widths. Verify light and dark themes on critical surfaces with geometry assertions.

**LD-UX-002 — Diagram semantics and legibility.** Diagram labels remain associated with their intended blocks and distinct from connectors, nodes, and neighboring labels. Preserve signal-flow topology, physical meaning, and mathematical relationships. Test collision geometry, not merely CSS presence or page overflow.

**LD-UX-003 — Modal keyboard behavior.** A modal drawer contains Tab/Shift+Tab focus, makes background content inert, closes on Escape, and restores focus to the invoking control. Verify semantics and actual keyboard behavior.

**LD-UX-004 — Representative visual matrix.** Verify affected critical surfaces at narrow mobile (including 320px), 390px, intermediate/tablet, and desktop, with both themes where applicable. Include exam and summary diagram states where those differ.

**LD-UX-005 — Functional preservation.** Visual/accessibility changes must preserve engine behavior, evidence, scoring, answer-leakage constraints, mathematical meaning, and technical diagram fidelity.

**LD-UX-006 — Interaction coverage.** Automated checks must cover meaningful geometry, semantic roles, focus order, keyboard behavior, and actual state transitions. Fixture-only DOM tests or screenshots alone are not acceptance.

The screenshot uploads and detailed historical source observations remain attached to issue [#315](https://github.com/Afthen/bsme-reviewer/issues/315), particularly comment [7456646177](https://github.com/Afthen/bsme-reviewer/issues/315#issuecomment-7456646177). Do not copy expiring/private image URLs into this durable specification.

## 14. Cross-cutting engineering and learning invariants

These constraints apply to every learning workstream and take precedence over optimization convenience.

- **LD-GOV-007 — Independent engines.** Generated-problem formula evidence, unit-conversion evidence, MCQ evidence, and any future conceptual evidence retain explicit ownership and typed semantics. A shared review queue is orchestration, not a blended evidence store.
- **LD-GOV-008 — Canonical identity.** Formula evidence belongs to equation identities; topic/category labels are taxonomy. Unit evidence belongs to physical dimension plus quantity kind. MCQ evidence belongs to question/bank identity.
- **LD-GOV-009 — Independent ground truth.** The solver/generator being evaluated must not be the sole correctness oracle for its own learning assessment.
- **LD-GOV-010 — No answer leakage.** Prompts, hints, diagrams, derivations, and analytics must not disclose hidden physical values or the intended next equation/output before learner commitment.
- **LD-GOV-011 — No fake evidence.** Viewing, generating, refreshing, restoring, skipping, or opening a solution does not count as independent retrieval.
- **LD-GOV-012 — Provenance and uncertainty.** Diagnoses, conceptual states, mastery claims, graph relationships, and recommendations retain observed/inferred status, source, and uncertainty.
- **LD-GOV-013 — Hypothesis-controlled parameters.** Scheduler intervals, weights, fading thresholds, and other coefficients are versioned hypotheses with rationale and evaluation. There is no universal coefficient by default.
- **LD-GOV-014 — Local-first portability.** Preserve browser-only/local-first architecture unless separately approved. Imports and merges are deterministic, idempotent, versioned, and non-destructive.
- **LD-GOV-015 — Accessibility is acceptance.** Mobile usability, keyboard access, semantics, and technical visual fidelity are release concerns; visual polish is not evidence of learning gain.
- **LD-GOV-016 — Engineering correctness is a hard gate.** No learning optimization may weaken physical domains, dimensional/quantity-kind semantics, equation validity, solution correctness, or source traceability.
- **LD-GOV-017 — Do not infer learning from engagement.** More sessions, activity, generated questions, or completion cannot substitute for independent delayed retrieval and transfer.

## 15. Dependency guidance and implementation sequencing

The following is a dependency recommendation, not a mandated number of PRs and not authorization to implement every workstream as one candidate:

1. Measurement/event foundation (P0).
2. Diagnostic evidence foundation (P2), using existing authoritative assessor semantics.
3. One-domain review scheduling (P1), only after reliable event history exists; prove due selection and idempotency before extending across domains.
4. Scaffold fading (P3), tied to independent-versus-assisted evidence.
5. Interleaving and method selection (P4), after valid curriculum sampling and method-selection measurement.
6. Conceptual assessment (P5), authored from domain invariants with independent evaluation.
7. Analytics and empirical validation (P6/P7), reporting the separate outcomes and uncertainty.
8. Cross-domain graph (X), notation/identity foundation (Y), and usability/accessibility (Z) may form independent candidates when dependencies and evidence permit. Y's semantic identity contract is a prerequisite for safe cross-domain alignment; Z remains cross-cutting acceptance.

This order may change when a source audit finds an existing capability, a dependency, or a more urgent correctness issue. Use the live issue graph to coordinate bounded outcomes; do not create a mandatory master-plan root or artificial issue hierarchy. Keep independent outcomes in separate issue/PR pairs when they can be implemented and verified independently, and do not fold the independent spatial candidate #267 into this initiative.

## 16. Traceability to source workstreams

| Source | Canonical sections / IDs | Preserved scope |
|---|---|---|
| P0 — outcomes and baseline | §3; LD-OUT, LD-EVID | Outcome definitions, event semantics, baseline protocol, uncertainty |
| P1 — spaced retrieval | §4; LD-RET | Canonical review units, independent ledgers, scheduler inputs, deterministic policy, validation |
| P2 — diagnosis and feedback | §5; LD-DIAG | Error taxonomy, observed/inferred, partials, remediation, unknown fallback, false-positive testing |
| P3 — scaffolding | §6; LD-SCAF | Worked-example continuum, evidence-based fading, recovery, hints, answer disclosure, knowledge isolation |
| P4 — interleaving | §7; LD-INT | Scope, method selection, valid combinations, contrast sets, reproducibility, transfer |
| P5 — conceptual understanding | §8; LD-CON | Physical meaning, assumptions, trends, sensitivity, limiting cases, diagrams, independent evaluation |
| P6 — analytics | §11; LD-ANA | Evidence coverage, separate ledgers, not-assessed state, uncertainty, portability, no engagement proxies |
| P7 — validation | §12; LD-VAL | Pilot, predeclared delays, equivalent forms, cautious comparisons, context, decision log |
| X — cross-domain knowledge | §9; LD-XDOM | Local graphs, typed relationships, emergent candidates, provenance, explainability, false-analogy guardrails |
| Y — notation and aliases | §10; LD-NOT | Canonical identity, structured variants, contextual resolution, source notation, migration, collision tests |
| Z — usability/accessibility | §13; LD-UX | Mobile shell, diagrams, modal keyboard behavior, responsive/theme matrix, functional preservation |
| Governance | §§1–2, 14–15; LD-GOV | Authority boundaries, independent engines, ground truth, leakage, evidence, hypotheses, local-first, correctness |
| Detailed source audit | §10.3 and §13; LD-NOT-018, LD-UX; issue #315 comment 7456646177 | Historical code-path findings, notation collisions, screenshots, audit provenance |

## 17. Historical audit evidence and re-audit rule

Issue #315 preserves source audits performed against historical baselines:
- Notation audit baseline: `bef494e104b8fad2b2b92b44840ed0a02aee149d` (2026-12-06).
- Visual/accessibility audit baseline: `b52f4adebd1a6fa831722484d0ba925c66007d22`.

These are historical observations, not assertions about current `main`. Before implementing any affected workstream, re-fetch current `main`, inspect the current owning specification, source call paths, and tests, then verify whether each finding remains true. In particular, the notation audit reported overlapping `name`, `symbol`, `nameAliases`, `symbolAliases`, and legacy `aliases` consumers; incomplete resolver/tooltip coverage; first-entry display fallbacks; and context-sensitive symbol collisions. Those findings must be revalidated rather than copied into a new implementation as assumed current defects.

The visual audit documented mobile header/theme-control overlap, diagram-label collisions, and modal drawer keyboard requirements. Screenshot evidence stays with #315; re-audit current rendered behavior before implementation.

## 18. Explicit non-goals and rejected shortcuts

- A higher mastery percentage or more completed activities is not proof of durable learning.
- Do not blend formula, unit-conversion, MCQ, and conceptual evidence into one score or posterior.
- Do not count generation, refresh, restore, skip, passive viewing, or answer reveal as successful independent retrieval.
- Equation recognition and MCQ accuracy do not equal independent numerical problem-solving.
- Do not declare a universal scheduler or fading coefficient without evidence.
- Do not use streaks, time-on-app, or engagement volume as learning effectiveness.
- Do not infer physical identity from equal dimensions, similar notation, common strings, or graph/embedding similarity.
- Do not globally normalize overloaded engineering symbols or treat natural-language aliases as algebraic identifiers.
- Do not silently select the first alias match or replace authentic source notation without explanation.
- Do not create invalid physical combinations for interleaving or use the solver under test as its own sole oracle.
- Do not fold the independent spatial platform workstream into this learning initiative.

## 19. Change and implementation protocol

When a feature changes a requirement in this document:
1. Identify the stable requirement IDs affected.
2. Inspect the current product and subsystem contracts; re-audit historical findings.
3. Form a bounded candidate with one M-05 root before implementation.
4. Link the candidate and child issues to the relevant requirement IDs.
5. Update this document only when the durable product requirement changes; keep progress and evidence in issues/PRs.
6. Verify both positive behavior and prohibited/invalid states, including adversarial and recovery cases.
7. Re-read the final document and inspect the exact diff before integration.

A requirement is not complete merely because its prose exists. Implementation acceptance requires observable tests and, where relevant, delayed/transfer evidence under the relevant candidate plan.
