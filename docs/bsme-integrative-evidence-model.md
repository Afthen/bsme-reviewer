# BSME Integrative: outcome-task-evidence model and cross-domain task families

This document is a **plan and traceability model** for the BSME Integrative subject. It records what is known from canonical sources, what can be reused, and what remains an owner/institution input. It writes **no content**, adds **no knowledge models**, and makes **no claim of outcome attainment**.

## 1. Status and provenance

- **Subject:** BSME Integrative (owner-supplied, institution-specific). It is **not** a fourth PRC MELE examination subject and **not** a CHED curriculum group. See `docs/curriculum-coverage.md`, section "MESL and BSME Integrative scope".
- **First implementation slice:** MESL (`mesl-bsme-integrative` scope in `src/curriculum/catalog.json`: 10 mathematical foundations, 7 course entries, 4 professional-practice areas). MESL is **not** the complete Integrative syllabus.
- **Canonical sources:** CHED CMO No. 97, s. 2017 (program outcomes a–l, Annex II course-to-outcome map); PRC MELE TOS (separate track, deferred under #992); owner-supplied MESL scope.
- **Owner inputs still required (not invented here):** institution-specific capstone context (Power Plant Design **or** Industrial Plant Design, or an institution-specific variant), authentic task scenarios, team structure, grading ownership, and the exact subject boundary/artifacts. These are recorded as requirements in §7; no scenario is authored.

## 2. Outcome set (reused, not redefined)

The Integrative outcome set is exactly the twelve CHED BSME program outcomes already registered in `catalog.programOutcomes` with stable IDs `ched-bsme-po-a` through `ched-bsme-po-l`. This document **does not create new outcome identities**.

| ID | Outcome (abbreviated) | Annex II D-link? |
|---|---|---|
| ched-bsme-po-a | Mathematics and science application | yes |
| ched-bsme-po-b | Experiment design and data interpretation | yes (1) |
| ched-bsme-po-c | Constrained system/component/process design | yes (6) |
| ched-bsme-po-d | Multidisciplinary/multicultural teamwork | yes (1) |
| ched-bsme-po-e | Complex ME problem solving | yes (5) |
| ched-bsme-po-f | Professional and ethical responsibility | yes (1) |
| ched-bsme-po-g | Effective communication | yes (2) |
| ched-bsme-po-h | Global/economic/environmental/societal impact | yes (2) |
| ched-bsme-po-i | Lifelong learning | **none** |
| ched-bsme-po-j | Contemporary issues | **none** |
| ched-bsme-po-k | Engineering techniques, skills, and tools | yes (1) |
| ched-bsme-po-l | Engineering/management, leadership, project management | **none** (2 unresolved `L` marks) |

Counts are Annex II mapping-row links, not assessments or demonstrated competence. Outcomes **i, j, l** have no Demonstrating (D) link in the sample curriculum map; outcome **l** also retains two unresolved source `L` marks. These are curriculum-map gaps, not proof of missing ability, and they identify outcomes for which an Integrative task portfolio may need explicit, institution-approved evidence design.

`ME Project Study 1` is mapped Enabling and `ME Project Study 2` Demonstrating for outcomes a, b, c, d, f, g, k. These are source-backed contexts that **may inform** Integrative design; they are not assumed identical to the institution's Integrative Subject or capstone.

## 3. Five-layer traceability model

Each Integrative claim traces through five layers. No layer is skipped; no identity is duplicated.

1. **Outcome** — a CHED program outcome ID (`ched-bsme-po-*`). Source of authority: CHED CMO No. 97, s. 2017.
2. **Task family** — a cross-domain task type defined in §5 (e.g. `design-decision`, `analysis-verification`). A task family is a *category*, not a specific scenario.
3. **Knowledge** — canonical typed identifiers: MESL module/topic IDs, canonical engineering-knowledge graph IDs, and any CHED course-outcome IDs (`ched-bsme-*-clo-*`). Provenance (source, edition, clause) is preserved.
4. **Assessment path** — how the task is exercised: MCQ via the shared assessment engine, structured multi-step problem, design artifact review, or a documented human-reviewed rubric. Each path names its oracle (numerical independent oracle, or explicit rubric + human review).
5. **Evidence record** — what is stored: submission artifact, score, independent/assisted flag, timestamp, revision history, and the limits of what it establishes.

Coverage state for any outcome→task→knowledge link is one of: `unmapped`, `candidate`, `knowledge-backed`, `assessment-backed`, `validated`. These states are **never** upgraded by a title match, a question count, or task completion alone. Learner evidence remains a separate state (`not-validated` until seeded journeys and independent invariants verify it).

## 4. Evidence semantics

- **Individual vs. team.** A task declares whether evidence is individual, team, or both. Team evidence records individual contribution markers; aggregate team completion does not establish individual competence.
- **Assisted vs. independent.** Every evidence record carries an assisted/independent flag. Assisted work (hints, worked examples, retrieval support) is recorded separately and is not counted as independent evidence.
- **Observed vs. inferred.** Directly observed artifacts (calculations, designs, decisions with stated assumptions) are recorded as observed. Competence claims are inferred only through the defined rubric/oracle and are always scoped to what the task can establish.
- **Limits.** A single task, score, or artifact does **not** demonstrate program-outcome attainment. Completion of an Integrative task is not evidence of competence. No aggregate score is treated as a competence measure without an explicit, versioned rubric.
- **Revision and feedback.** Evidence records retain revision history and feedback. A revised submission supersedes but does not erase the prior record; both remain recoverable.
- **No AI/ML.** All adaptation and grading remain deterministic, explicit, auditable, and local-first. No LLM-generated lesson text, scenario, or grade.
- **Privacy.** Learner progress and evidence stay local to the browser. No real learner data, imported banks, or profiles are committed.

## 5. Cross-domain task families (framework only)

These are **categories** of tasks, not authored scenarios. Each family states its learning objectives, expected artifacts, evaluation method, and evidence limits. Specific scenarios require the owner inputs in §7.

### 5.1 Design decision
- **Objectives:** constrained system/component/process design (outcome c), complex problem solving (e), techniques/tools (k).
- **Artifacts:** design brief, constraints list, alternatives considered, selected design with justification, calculation set, verification check.
- **Evaluation:** numerical claims via independent engineering oracle; qualitative criteria via explicit rubric + human review.
- **Limits:** does not establish manufacturing feasibility or real-world performance without validated test data.

### 5.2 Analysis and verification
- **Objectives:** mathematics/science application (a), experiment design/data interpretation (b).
- **Artifacts:** analysis write-up, governing equations with assumptions, computed results with units, sensitivity/limit check.
- **Evaluation:** independent numerical oracle; dimensional/quantity-kind admission.
- **Limits:** does not establish that the model matches physical reality beyond stated assumptions.

### 5.3 Trade-off and decision under constraints
- **Objectives:** economic/environmental/societal impact (h), complex problem solving (e).
- **Artifacts:** alternatives matrix, criteria and weights, sensitivity of the decision to changed assumptions, recommendation with limits.
- **Evaluation:** explicit rubric; human review for weighting judgments.
- **Limits:** weights and criteria are judgment calls; not objectively established.

### 5.4 Communication and documentation
- **Objectives:** effective communication (g), professional/ethical responsibility (f).
- **Artifacts:** technical report, drawings/specification excerpt, assumptions and limitations statement.
- **Evaluation:** rubric for clarity, completeness, traceability; human review.
- **Limits:** communication quality is rubric-scored, not an oracle result.

### 5.5 Teamwork and project management
- **Objectives:** teamwork (d), leadership/project management (l).
- **Artifacts:** role assignment, schedule, contribution markers, review/revision log.
- **Evaluation:** rubric + individual contribution evidence; human review.
- **Limits:** team completion does not establish individual competence; outcome l has no D-link in the sample map and needs institution-approved evidence design.

### 5.6 Ethics and professional practice
- **Objectives:** professional/ethical responsibility (f), contemporary issues (j).
- **Artifacts:** decision memo citing applicable obligation/code clause, identified conflict, resolution with limits.
- **Evaluation:** clause-level claims gated on verified authoritative text + human review (see professional-practice source register in `docs/curriculum-coverage.md`).
- **Limits:** no clause-level question or claim is validated until exact authoritative text, edition, and amendment status are recorded. Proprietary code text is never reproduced; cite clause identifiers only.

### 5.7 Lifelong learning and reflection
- **Objectives:** lifelong learning (i).
- **Artifacts:** reflection entry, identified gap, next step, evidence of follow-up.
- **Evaluation:** rubric; self-reported evidence is supporting only, not competence proof.
- **Limits:** i has no D-link in the sample map; evidence is self-reported and supporting only.

## 6. Reuse of existing architecture

- Reuse the canonical typed engineering-knowledge and assessment architecture (#875); Generated Problems and MCQ Review remain response/assessment modes, not separate engineering truth sources.
- Cross-domain composition must depend on selected domain relations; decorative multi-subject prose does not count. Preserve admissible solution sets, units/quantity kinds, assumptions, constraints, provenance, and independent verification.
- No parallel Integrative question engine; no manually maintained all-pairs subject matrix; no unbounded free-form grading; no unsupported competence scores.
- Learner journey reuse: orientation, task selection, staged work, feedback, revision, reflection, truthful evidence summaries, persistence/recovery, accessibility/responsive behavior (existing contracts).

## 7. Owner inputs required (not invented)

The following are **required** before authoring specific Integrative content. They are recorded here as requirements; no answer is invented.

1. **Institution-specific capstone context:** Power Plant Design, Industrial Plant Design, or an institution-specific variant; expected artifacts and grading ownership.
2. **Authentic task scenarios:** domain contexts, data, and constraints the institution considers representative (not generic textbook problems).
3. **Team structure:** team size, role definitions, individual contribution measurement method.
4. **Subject boundary:** exact list of outcomes/competencies the institution assigns to its Integrative Subject versus other courses.
5. **Assessment ownership:** who reviews qualitative rubrics (faculty, board, industry mentor) and at what points.
6. **Legal/ethics/code source verification:** authoritative texts, editions, amendment status for RA 8495, the Code of Ethics, RA 386, and the Mechanical Engineering Code before any clause-level claim.

Until these are confirmed, task families remain framework categories and no scenario is authored. MESL remains the first implementation slice, not a substitute for this specification.

## 8. What this does not establish

- No outcome attainment is claimed. All twelve outcomes remain `coverageStatus: unmapped` at the evidence layer.
- No new knowledge models, assessment items, or learner journeys are added by this document.
- No change to MESL authoring status, CHED mappings, or PRC MELE preparation (#992 remains deferred).
- No claim that the framework is complete; it is the traceability model and task-family skeleton, pending owner inputs and implementation.

## Cross-links

- `docs/curriculum-coverage.md` — CHED outcomes, Annex II map, MESL/Integrative scope, evidence rules.
- `docs/mesl-integration-pilot.md` — MESL cantilever lesson pilot (math slice).
- `docs/engineering-knowledge-discovery.md` — typed knowledge, discovery, composition foundations.
- Issue tracking the BSME Integrative product outcome: #991 (closed, superseded by PR #995). This document is the evidence-model increment on that track.
EOF