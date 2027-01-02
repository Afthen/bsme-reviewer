# Curriculum and licensure coverage evidence

This document defines the external requirements against which the discovered engineering knowledge and generated assessment system is evaluated. It is deliberately **not** a manually maintained topic registry or a claim that every listed competency is already covered.

## Authoritative sources

1. **PRC Board of Mechanical Engineering, Resolution No. 57, s. 2013 — MELE Tables of Specifications (TOS).** Official PDF: <https://www.prc.gov.ph/uploaded/documents/Board%20of%20Mechanical%20Engineering-SB1.pdf>. The PRC's Mechanical Engineering board page lists Resolution No. 57 s. 2013 and the Tables of Specifications. The PRC also confirmed in its December 3, 2024 FOI response that this remains the ongoing TOS for MELE: <https://www.foi.gov.ph/agencies/prc/table-of-specifications-for-mele/>.
2. **CHED Memorandum Order No. 97, s. 2017 — Policies, Standards and Guidelines for the BSME Program.** Official CHED-hosted PDF: <https://legacy.ched.gov.ph/wp-content/uploads/2018/08/CMO-97-s.-2017-BS-Mechanical-Engineering-program.pdf>. Article IV, Section 6.2 defines twelve minimum BSME program outcomes; Article IV, Sections 7–8 provide sample performance indicators and assessment/evaluation guidance; Article V, Sections 10–11 define the sample curriculum. HEIs may use a different curriculum route if they demonstrate attainment of the required outcomes.

## MELE: official examination structure

The PRC TOS has three examination subjects, each with 100 questions:

| Subject | Examination weight | TOS item count | Difficulty distribution |
|---|---:|---:|---|
| Machine Design, Materials and Shop Practice | 30% | 100 | 63 easy, 19 moderate, 18 difficult |
| Power Plant Engineering | 35% | 100 | 54 easy, 36 moderate, 10 difficult |
| Mathematics, Engineering Economics and Basic Engineering Sciences | 35% | 100 | 50 easy, 31 moderate, 19 difficult |

The PRC TOS tables show six classification columns (knowledge, comprehension, application, analysis, synthesis, evaluation) under a 'Level of Difficulty' heading, alongside a separate subject-level Easy/Moderate/Difficult summary. The Resolution narrative also describes difficulty using cognitive labels. Preserve both the raw six-column allocations and the published difficulty summary as source facts; do not assume they are independent or derive one from the other without reconciling the official table.

## Current MELE preparation inventory and evidence gaps

The following inventory is derived from the canonical `catalog.contentCrosswalk` at main commit `0ea6cb090a266e9eb4dd4a63f71b1480cd2f43c4`. Counts describe catalog entries and PRC-group associations only; they are **not** counts of individual questions, validated competencies, or learner readiness.

| Content inventory | Count / PRC association | Interpretation |
|---|---:|---|
| Generated-problem topic entries | 103 total | Canonical crosswalk entries; one topic may associate with more than one PRC group. |
| Generated-problem topics mapped to Machine Design, Materials and Shop Practice | 62 | Topic classification only; not item-level assessment coverage. |
| Generated-problem topics mapped to Mathematics, Engineering Economics and Basic Engineering Sciences | 20 | Topic classification only. |
| Generated-problem topics mapped to Power Plant Engineering | 38 | Topic classification only. |
| MCQ-bank entries | 67 total | Includes MELE, supplemental foundation, and external Civil Service Exam banks. |
| MCQ-bank associations to Power Plant Engineering | 41 | Includes the three Control Engineering banks currently crosswalked to this PRC group; that classification itself requires competency-level review. |
| MCQ-bank associations to Mathematics, Engineering Economics and Basic Engineering Sciences | 17 | Bank-level associations, not proof that the group's full TOS is assessed. |
| MCQ-bank associations to Machine Design, Materials and Shop Practice | **0** | The catalog currently has no MCQ-bank association for the 30%-weighted Machine Design group. |

The 67 MCQ-bank entries comprise 46 PIPE-CNS banks, three Control Engineering banks, eight supplemental Algebra/Advanced Algebra banks, and ten Civil Service Exam banks. Supplemental foundations and Civil Service Exam content must not be counted as MELE coverage. A bank's presence or a broad title does not establish that its questions directly assess a PRC competency.

### Manufacturing and shop practice generated topic coverage

Twenty-one repository topics now map the Manufacturing and Industrial Processes (MEENG425) and Shop Practice and Shop Machinery blocks to the `prc-machine-design-materials-shop-practice` group:

- Welding: `welding_heat_input`, `welding_electrode`, `welding_terms`.
- Casting: `casting_shrinkage`, `casting_solidification`, `casting_terms`.
- Metal forming: `metal_forming_rolling`, `metal_forming_forging`, `metal_forming_extrusion`.
- Sheet metal: `sheet_metal_bending`, `sheet_metal_blanking`, `sheet_metal_terms`.
- Metrology: `metrology_fits`, `metrology_gauges`, `metrology_reading`.
- Heat treatment: `heat_treatment_hardness`, `heat_treatment_carbon`, `heat_treatment_terms`.
- Shop machinery: `shop_machinery_tools`, `shop_machinery_capacity`, `shop_machinery_terms`.

These entries use typed SI relations with US projection. Empirical unit-converting formulas (weld metal mass, forging force, extrusion force, blanking force, cutting speed) carry requiredUnits; exact formulas do not. Public table values such as shrink allowance, K factor, and die clearance are cited in code comments. These entries are topic classification and knowledge-backed formulas, not item-level assessment coverage or validated learner evidence.

### Refrigeration engineering generated topic coverage

Fifteen repository topics now map the Refrigeration Engineering and Applications block (10 TOS items) to the `refrigeration-systems` course and `prc-power-plant-engineering` group:

- Cycles: `refrigeration_cycles_cop`, `refrigeration_cycles_capacity`, `refrigeration_cycles_actual`.
- Carnot limits: `refrigeration_carnot_cop`, `refrigeration_carnot_limits`, `refrigeration_carnot_temps`.
- Cooling load: `refrigeration_cooling_load_chill`, `refrigeration_cooling_load_storage`, `refrigeration_cooling_load_ice`.
- Refrigerants: `refrigeration_refrigerants_properties`, `refrigeration_refrigerants_safety`, `refrigeration_refrigerants_tables`.
- Equipment: `refrigeration_equipment_condensers`, `refrigeration_equipment_evaporators`, `refrigeration_equipment_controls`.

The cycle and load topics use typed SI relations with US projection, including 1 refrigeration ton = 3.517 kW and water cp = 4.186 kJ/(kg*K). The R-134a property and saturation-table topics use the public FluidProps saturation table (CoolProp 8.0.0; Tillner-Roth & Baehr 1994), row -10 °C for properties and rows -10 °C and 40 °C for the pressure-temperature lookup. The safety topic records the ASHRAE 34 groups R-134a A1 and R-717 B2L and the IPCC AR4 GWP100 values R-134a 1,430 and R-717 0; its generated relation covers CO2-equivalent charge only. These entries are topic classification and knowledge-backed formulas, not item-level assessment coverage or validated learner evidence. Definition and explanation prompts remain a content-authoring gap; the generated relations currently exercise numerical solve items and relation-derived conceptual variations.

The earlier standalone MCQ-bank proposals for Mathematics/Basic Sciences and Machine Design (#833/#834) were closed unmerged because their implementation boundary was superseded by the unified knowledge/assessment architecture (#875). They are migration sources, not delivered content. Reuse only question assets, provenance, tests, and independent oracles that pass review against the canonical typed contracts.

**Blueprint representation gap:** this document records the three 100-item subject blueprints, subject weights, competency item counts, and subject-level difficulty distributions. The TOS's six cognitive levels are also identified here, but the canonical catalog does not yet expose the complete competency-level item allocations and independent cognitive/difficulty distributions as a validated machine-readable assessment blueprint. Do not generate a representative full examination from bank counts or arbitrary sampling until that contract is complete.

**Readiness evidence gap:** no catalog count or mock-exam total is a validated pass predictor. Before reporting readiness, the product must establish item validity, blueprint fidelity, sufficient evidence per competency/cognitive/difficulty stratum, deterministic scoring, and transparent uncertainty. Official exam duration and current examination logistics must be checked against current PRC sources before they are represented as official product settings.

### PRC source reconciliation: cognitive columns versus difficulty summary

The official PRC TOS PDF contains an internal discrepancy that must remain explicit:

| Subject | Six-column totals as printed (K, C, application, analysis, synthesis, evaluation) | Difficulty summary as printed (Easy, Moderate, Difficult) | Reconciliation |
|---|---:|---:|---|
| Machine Design, Materials and Shop Practice | 32, 31, 19, 18, 0, 0 | 63, 19, 18 | Matches the diagnostic grouping (K+C), application, (analysis+synthesis+evaluation). |
| Mathematics, Engineering Economics and Basic Engineering Sciences | 28, 22, 31, 19, 0, 0 | 50, 31, 19 | Matches using the same diagnostic grouping. |
| Power Plant Engineering | 13, 34, 35, 14, 1, 3 | 54, 36, 10 | Does not reconcile: the same grouping yields 47, 35, 18. |

The resolution narrative describes Easy as K (knowledge), Moderate as U/C (understanding/comprehension), and Difficult as A/S/E (analysis/synthesis/evaluation); the tables separately label the six columns as knowledge, comprehension, application, analysis, synthesis, and evaluation. The Power Plant subject totals therefore cannot be normalized confidently from the current source. Preserve the printed six-column allocations and the printed difficulty summary as separate raw source fields, without asserting that they are independent dimensions or deriving one from the other. Record the discrepancy and do not use either as a normalized quota until PRC clarification or a verified authoritative correction is obtained. This is not a license to silently choose the values that appear more plausible.

The TOS also prints a separate `Weight` column alongside `No. of Items`. The printed subject-level totals are 100 for Mathematics, 30 for Machine Design, and 35 for Power Plant. Preserve raw section and topic row weights separately from these printed subject totals; do not infer item counts from weights or assume a common normalization basis across all three subject tables.

The Machine Design table contains an additional source-weight inconsistency. Its section rows print Kinematics 2.38, Machine Design 25.00, Shop Machinery 0.96, and Shop Practice 0.96; these sum to **29.30**, not the printed 30.00 subject total. Its detailed topic rows print 0.96 for each of 1.1–1.3 and 2.1–2.27, plus 0.96 for 3.0 and 4.0; these sum to **30.72**. Preserve the section values, topic values, and printed subject total as separate source facts. Do not replace the printed 2.38 with the 2.88 child sum, inflate Shop Practice to force a 30.00 total, or normalize the 30.72 topic sum.

The source also prints `Journal and Plane-Surface Bearings` at both topic codes 2.8 and 2.14. Preserve both source rows and their distinct identifiers until PRC clarifies whether this is an intentional repetition or a source error; do not silently deduplicate them.

### Machine Design, Materials and Shop Practice (30%)

- Kinematics: displacement, velocity and acceleration analysis; mechanism analysis; cam mechanisms and gear trains (12 items).
- Machine Design (81 items): simple stress analysis; materials and properties; tolerances and allowances; variable loads and stress concentration; columns and central loads; combined stresses; ball/roller and journal/plane-surface bearings; flexible transmission (flat belts, V-belts and chains); screw fastening and rivets; springs; shafts; keys and couplings; spur, helical, bevel and worm gears; brakes and clutches; welding; thin cylinders; steel tubes; flat plates; flywheels; punch presses; pipes and fittings; engineering drawing practices.
- Shop machinery (3 items).
- Shop practice (4 items).

### Power Plant Engineering (35%)

- Power plant elements (11 items): fuels and combustion; variable-load problems; thermodynamics; internal-combustion engines; heat transfer.
- Power plant design (24 items): diesel, gas-turbine, combined-cycle, steam, hydro-electric, geothermal, nuclear and non-conventional energy plants; piping and insulation; instrumentation and control.
- Industrial plant engineering (13 items): feasibility studies; industrial safety and accident prevention; heat-transfer modes and laws; fluid-machinery principles and operation; industrial lubrication; environmental engineering and pollution control. Generated problem coverage now includes BOSH safety code limits in `plant_safety_law` (guardrail top rail, excavation setbacks and barricades, shoring depth, OSH training hours).
- Industrial plant design (24 items): dryers; fans and blowers; pumps; cooling towers and water-cooling equipment; gas compressors; chimney/smokestack and draft systems; heat-transfer equipment; conveyors/material handling; industrial instrumentation and control; machinery foundations; AC/DC machinery performance; industrial processes, manufacturing procedures and flow sheets.
- Refrigeration engineering and applications (10 items): refrigeration systems; cooling-load determination; ice plants/cold storage/skating rinks; plant and equipment selection/specification; instrumentation and controls.
- Air conditioning (18 items): psychrometric properties; air-conditioning processes; human comfort; air distribution and simple duct design; drying/heating/ventilation; cooling-load calculations; plant/component selection and specification; instrumentation and controls.

### Mathematics, Engineering Economics and Basic Engineering Sciences (35%)

- Mathematics (32 items): fundamental algebraic laws; polynomials; quadratic roots; exponents and radicals; logarithms; simultaneous linear equations; degrees/radians/plane angles; triangles and circular functions; trigonometric identities.
- Analytic geometry (12): mensuration; straight lines; planes and conic sections; distances and angles between geometric figures.
- Engineering economics, ME law and code of ethics (15): interest, annuities and depreciation; engineering accounting; alternative investments; replacement analysis; break-even analysis; Mechanical Engineering Law and Code; ethics; obligations and contracts.
- Chemistry (12): atoms/molecules; chemical changes and energy; chemical bonding; nuclear chemistry.
- Physics (10): waves; sound; heat; light; electricity and magnetism.
- Strength of materials (9): stress and strain; torsion and bending; tensile/compressive stresses; combined stresses.
- Thermodynamics (6).
- Fluid mechanics (4).

## BSME program outcomes and curriculum context

CHED CMO No. 97, s. 2017, Article IV, Section 6.2 defines twelve minimum BSME program outcomes. The canonical register is `catalog.programOutcomes`, with stable IDs `ched-bsme-po-a` through `ched-bsme-po-l` and exact source statements. Annex II supplies course-to-outcome curriculum intent; all twelve outcomes now have `courseMappingStatus: mapped` while their end-to-end `coverageStatus` remains `unmapped` until canonical knowledge, valid assessment, and learner evidence are separately established.

The twelve outcomes concern: (a) mathematics and science application; (b) experiment design and data interpretation; (c) constrained system/component/process design; (d) multidisciplinary and multicultural teamwork; (e) complex mechanical-engineering problem solving; (f) professional and ethical responsibility; (g) effective communication; (h) global, economic, environmental, and societal impact; (i) lifelong learning; (j) contemporary issues; (k) engineering techniques, skills, and modern tools; and (l) engineering/management principles, team leadership, and multidisciplinary project management.

### Annex II course-to-program-outcome curriculum map

The canonical register contains **65 Annex II source rows** covering all **67 CHED sample-course IDs** in the catalog. Grouped source rows (three GEC elective slots, four PE courses, and two NSTP courses) and split source components (two ME Elective rows and the Control Engineering Laboratory row) are represented explicitly. The non-CHED supplemental course is intentionally outside this map.

The source levels are preserved exactly:

- **I — Introductory:** the course introduces the outcome.
- **E — Enabling:** the course strengthens the outcome.
- **D — Demonstrating:** the course is designated to demonstrate the outcome.

These levels describe the curriculum map, not an assessment result or learner-evidence status. A `D` link does not make an outcome assessment-backed or validated. `programOutcomes.items[].courseMappingStatus` records the Annex II curriculum relationship; `coverageStatus` remains `unmapped` pending independent knowledge, assessment, and learner-evidence traceability.

#### Outcome progression profile in the current Annex II map

The following counts are Annex II **mapping-row links** by outcome and source level, computed from `catalog.programOutcomes.courseMappings`. They are not counts of unique courses, assessment items, or demonstrated learner competence.

| Outcome | Mapping-row links | I | E | D | Unresolved source marks |
|---|---:|---:|---:|---:|---:|
| a — Mathematics/science application | 39 | 12 | 22 | 5 | 0 |
| b — Experiment design and data interpretation | 10 | 5 | 4 | 1 | 0 |
| c — Constrained system/component/process design | 12 | 1 | 5 | 6 | 0 |
| d — Multidisciplinary/multicultural teamwork | 19 | 15 | 3 | 1 | 0 |
| e — Complex ME problem solving | 21 | 3 | 13 | 5 | 0 |
| f — Professional and ethical responsibility | 8 | 4 | 3 | 1 | 0 |
| g — Effective communication | 13 | 6 | 5 | 2 | 0 |
| h — Global/economic/environmental/societal impact | 12 | 7 | 3 | 2 | 0 |
| i — Lifelong learning | 8 | 8 | 0 | 0 | 0 |
| j — Contemporary issues | 14 | 10 | 4 | 0 | 0 |
| k — Engineering techniques, skills, and tools | 13 | 9 | 3 | 1 | 0 |
| l — Engineering/management, leadership, and project management | 5 | 2 | 1 | 0 | 2 |

Outcomes **i, j, and l have no Demonstrating (D) course-map link** in the current Annex II record; outcome l also retains two unresolved source `L` marks. This is a curriculum-map gap, not proof that graduates lack these abilities. It identifies areas where an Integrative subject/task portfolio may need explicit, institution-approved evidence design rather than assuming that course completion demonstrates attainment.

Annex II maps `ME Project Study 1` as Enabling and `ME Project Study 2` as Demonstrating for outcomes a, b, c, d, f, g, and k. These are source-backed project-study contexts that may inform Integrative design, but they are not assumed to be identical to the institution's BSME Integrative Subject or its capstone requirements.


Source reconciliation is explicit:

- Annex II places Technopreneurship under Allied Courses, while Article V, Section 11.1 places Technopreneurship 101 under Basic Engineering Sciences. The catalog follows Section 11.1 and retains the Annex II source group on the mapping row.
- Annex II separates Control Engineering Laboratory, while Section 11.1 lists one Control Engineering course with lecture and laboratory units. The lab row maps to a laboratory component of that course, not an invented extra course.
- Annex II lists Mechanical Engineering Electives 1 and 2, while Section 11.1 lists one 4-unit ME Electives slot. The two rows map to separate components of that single slot.
- The two ME Elective rows contain a printed `L` mark for outcome l, although the Annex II legend defines only I/E/D. The raw mark is preserved as an unresolved source anomaly; it is not normalized to I.

The machine-readable crosswalk is in `catalog.programOutcomes.courseMappings`; source discrepancies are in `catalog.programOutcomes.sourceDiscrepancies`. All course IDs and outcome IDs are stable domain identities; the raw CHED labels and group names preserve source traceability.


The Annex II map is a curriculum-design crosswalk, **not** proof of knowledge coverage, valid assessment, or learner attainment. Section 7 supplies sample performance indicators and Section 8 describes program assessment/evaluation; those require separate source-to-product mapping. Do not infer that a course title, an I/E/D curriculum link, or the existence of a quiz demonstrates attainment of a program outcome.

The sample curriculum has 172 credit units: 122 technical and 50 non-technical. Its technical components include mathematics (12), natural/physical sciences (8), basic engineering sciences (19), allied courses (9), fundamental mechanical-engineering courses (50), professional mechanical-engineering courses (20), and ME electives (4) in the itemized Section 11.1 sample. The capstone design experience may be Power Plant Design **or** Industrial Plant Design. These are BSME program/curriculum requirements, not extra MELE examination subjects.

## MESL and BSME Integrative scope

- **BSME Integrative:** a distinct owner-supplied subject experience centered on cross-domain engineering design, analysis, synthesis, and decision tasks tied to CHED program outcomes and the institution's chosen capstone context. It is not a fourth PRC MELE examination subject. Its development is not contingent on completing every MESL module first; it should reuse the canonical knowledge and assessment foundations while maintaining its own subject-level outcomes, task contexts, and evidence requirements.
- **MESL:** the owner-supplied scope is recorded as a local study curriculum: 10 mathematical foundations, 7 course entries, and 4 professional-practice areas. Its detailed initial module outlines and objective assessment patterns are authored in `src/curriculum/catalog.json`. This is not an official CHED curriculum group or PRC examination subject. Do not infer completeness beyond the owner-supplied scope or conflate it with the PRC MELE TOS.
- **Scope distinction:** the catalog currently records the 10 foundations, 7 course entries, and 4 professional-practice areas under the owner-supplied `mesl-bsme-integrative` grouping. That preserved input must not be silently treated as a complete Integrative syllabus, an official CHED taxonomy, or a substitute for institution-specific capstone requirements. Confirm the authoritative meaning and boundaries of MESL versus BSME Integrative before expanding either subject.
- **Evidence boundary:** a CHED Annex II course-to-outcome mapping, a multi-topic generated problem, or completion of an Integrative task does not by itself demonstrate program-outcome attainment. Integrative tasks require explicit outcome-to-task-to-knowledge-to-assessment/evidence traceability, independently verified engineering claims, and clear limits on what individual or team evidence establishes.
- **Traceability model:** the outcome-to-task-to-knowledge-to-assessment/evidence model, evidence semantics, and cross-domain task-family framework are defined in `docs/bsme-integrative-evidence-model.md`. Institution-specific capstone context and authentic task scenarios remain owner/institution inputs and are not invented there.

## Evidence and status rules

Coverage is evaluated from discovered, provenance-bearing knowledge and actual generated assessment evidence—not from folder names, the presence of a bank file, or a manually synchronized course/topic checklist.

For each external competency, the eventual audit must distinguish:

- **Unmapped:** no defensible canonical engineering-knowledge relation is established for the competency. A CHED Annex II I/E/D course-map link alone does not upgrade this status.
- **Candidate:** a lexical/structural candidate exists but has not passed engineering-semantic review.
- **Knowledge-backed:** typed quantities, relations, constraints/assumptions and source provenance support the competency.
- **Assessment-backed:** reproducible generated questions exercise the competency with a valid oracle and deterministic response evaluation.
- **Validated:** seeded learner journeys and independent physical/domain invariants verify the assessment and its evidence lifecycle.

A course/topic title match alone never upgrades a competency to knowledge-backed. A question-bank count alone never upgrades it to assessment-backed. Difficulty/cognitive-level coverage must be reported separately from subject/topic coverage. The audit must expose gaps rather than filling them with fabricated content.

## Current migration status

The repository already has dynamically discovered typed engineering-theory structures and cross-subject relation-backed composition. The assessment engine now projects conceptual, numerical, proportionality, word/scenario and multi-step questions from shared knowledge, with an objectively graded structured multi-step learner view. However, the repository-wide strict-TypeScript migration and the complete source-backed competency-to-discovered-knowledge audit are **not complete**. No overall MELE, MESL or BSME Integrative coverage percentage is claimed here.

The remaining work is owned by [architecture issue #875](https://github.com/Afthen/bsme-reviewer/issues/875) and its sole implementation PR [#879](https://github.com/Afthen/bsme-reviewer/pull/879).



### CHED Statics course-outcome traceability

CHED CMO No. 97, s. 2017, Annex III specifies five course outcomes for *Statics of Rigid Bodies*. The canonical BSME course record stores them as `courseLearningOutcomes` with stable IDs `ched-bsme-statics-clo-1` through `ched-bsme-statics-clo-5`.

| CHED course outcome | Existing MESL Statics knowledge | Explicit gap |
|---|---|---|
| Vector operations, including cross and dot products | Rectangular force components, planar resultants, force·displacement dot product, and position×force cross product | No remaining knowledge-model gap for the stated vector operations |
| Forces in 2D and 3D structures | Planar equilibrium, moments/couples, distributed loads, a simply supported beam, and a two-member truss joint | No 3D structural equilibrium or 3D vector resolution |
| Static, wedge, and belt friction | Limiting static and kinetic dry friction | No wedge or belt/capstan friction model |
| Centroids, center of mass, and center of gravity | Composite-area centroid and two-particle center of mass | No distinct center-of-gravity model or explicit uniform-gravity relationship |
| Area and mass moments of inertia | Rectangular second moment of area | No general/composite area moment; mass moment of inertia is represented in MESL Dynamics, not Statics |

These are reviewer-audited knowledge mappings, not CHED-provided mappings from individual course outcomes to MESL topic IDs. CLO 1 is `knowledge-backed` by the validated dot/cross models, and CLOs 2–5 remain partial with explicit gaps. Each record identifies the relevant MESL course/module/topic IDs and the missing concepts. CLO 1 is now `assessment-backed` by deterministic method-selection MCQs for dot versus cross product and numerical MCQs for force–displacement dot product and all three position–force cross-product components. These are generated through the shared assessment engine, use an independent physical-operation selection oracle plus independent vector-operation numerical oracles and SI-unit admission, and are launchable from the MESL force-equilibrium module through the existing Study/Test MCQ session. CLOs 2–5 remain `unmapped` at the assessment layer. The existing moment-of-force conceptual MCQ remains related but is not counted as direct assessment for those outcomes. Learner evidence remains `not-validated`, and end-to-end `coverageStatus` remains `unmapped`.

The dot-product and cross-product models cite OpenStax, *University Physics Volume 1*, §2.4, and use force·displacement (work) and position×force (moment) examples with SI-consistent components. They support direct numerical assessment through the shared engine and existing Study/Test workflow. The MESL Statics `force-equilibrium` module links the two stable knowledge-topic IDs and exposes a learner-facing practice action. This establishes assessment mapping, not learner attainment: learner evidence remains `not-validated`, and CLO 1 end-to-end `coverageStatus` remains `unmapped` until valid learner-evidence semantics and outcome-level evidence are established.

The mass-moment models `mesl-dynamics-rotational-equation` and `mesl-dynamics-rotational-kinetic-energy` are recorded as related out-of-course knowledge only. They are not counted as Statics coverage. Similarly, shafting belt-drive torque/tension equations are not counted as belt-friction knowledge.

### MESL-first authoring status

The first authored MESL outline contains:
- Foundations: Algebra; Advanced Algebra; Plane Trigonometry; Spherical Trigonometry; Plane and Solid Geometry; Statistics and Probability; Analytic Geometry; Differential Calculus; Integral Calculus; Differential Equations.
- Course entries: Advanced Mathematics; Statics of Rigid Bodies; Dynamics of Rigid Bodies; Strength of Materials; Engineering Economics; Contracts Laws and Ethics; BSME Code.
- Professional practice: Philippine Mechanical Engineering Act of 1998 (RA 8495); Code of Ethics for Mechanical Engineers; Obligations and Contracts; Mechanical Engineering Code of the Philippines.

Each outline has topic modules, observable learning outcomes, and objective assessment patterns. These are curriculum authoring records, not claims that generated question coverage is already validated. The professional-practice references distinguish enacted statutes, a PRC-hosted ethics document, and the 2012 Mechanical Engineering Code; clause-level code questions remain gated on the actual source text and edition.



**Current owner priority (2026-12-29):** BSME Integrative is the active product track, with MESL as the first focused implementation slice. MELE board-exam preparation is deferred under issue #992. This does not redefine MESL as the complete Integrative subject; the institution-specific subject boundary and capstone context remain to be confirmed.

**Current evidence gap:** the authored outline has 10 foundations, 7 course entries, and 4 professional-practice areas, comprising 42 catalog modules. The typed MESL source directory currently contains 13 modules exposing 158 topic/model identifiers across mathematical foundations, Advanced Mathematics, Statics, Dynamics, Strength of Materials, and Engineering Economics. A tested module-level candidate inventory links 29 of the 42 catalog modules to all 158 typed topic/model identifiers; 13 modules remain unmapped at the typed layer. A separate first-pass outcome inventory gives all 107 authored learning outcomes a candidate/unmapped disposition: 83 candidate links and 24 unmapped outcomes. These are provisional candidate links, not accepted coverage. Actual assessment paths, independent oracles, and learner evidence remain to be mapped and verified. The four professional-practice areas (RA 8495, professional ethics, obligations/contracts, and the Mechanical Engineering Code), plus the Contracts/Laws/Ethics and BSME Code course modules, have catalog outlines but no corresponding typed module in `src/curriculum/mesl/` at this snapshot. The Engineering Economics `time-value` module is unmapped in the native MESL course-module list, but it has a candidate topic-registry model, `engineering_economics_cash_flow_equivalence`, which is already ingested into the shared engineering-knowledge graph exactly once. Its source is TypeScript (`TopicDescriptor`), with future-worth, annual-equivalent, straight-line depreciation, book-value, and net-present-worth relations plus direct numerical regression checks. It uses PHP; the native MESL break-even/ROI models use USD. Preserve these currency contexts and never imply conversion or cross-currency equivalence. The remaining gap is the explicit outcome-to-model mapping and reconciliation of the two curriculum representations, not absence from the shared graph. Do not claim full MESL coverage from the presence of the outline or typed model counts.

**Next MESL implementation gate:** establish the requirement-level module-to-knowledge crosswalk with explicit uncovered/partial/knowledge-backed/assessment-backed/validated states, preserve source and edition provenance, and reject unsupported mappings. Then close high-impact gaps using the existing typed theory, assessment, and independent-oracle infrastructure.
### MESL canonical knowledge progress — Algebra and Advanced Algebra

The first two mathematical foundations now have an initial typed fact layer in `src/curriculum/mesl/algebra.ts`:

- **Algebra:** additive composition, ratios/division, linear functions, quadratic equations, percentages/fractions, and linear-equation solving.
- **Advanced Algebra:** laws of exponents, exponential growth/decay, the quadratic discriminant, and both real-root branches of the quadratic formula.
- Five additional typed models cover complex-number addition/subtraction, multiplication, conjugates and modulus, division, and cyclic powers of the imaginary unit. Real and imaginary components are explicitly dimensionless and carry OpenStax provenance.
- The complex-number models enter the canonical engineering-knowledge graph as separate model scopes; reused symbols are not merged across operations. Tests verify parsed relation structure, dimensionless quantity semantics, constraints, and sample numerical results.
- The ratio and percentage laws remain solver-admitted monomial relations. The assessment regression verifies a deterministic conceptual MCQ generated from the sourced ratio relation; complex-number learner assessment quality and independent numeric oracles remain to be established.
- OpenStax *Algebra and Trigonometry 2e* is attached as study provenance. This is initial fact/assessment coverage, not complete chapter/outcome coverage; further equation families, examples, misconceptions, independent numerical oracles, and learner journeys remain to be authored and validated.

### MESL plane and spherical trigonometry knowledge status

The typed fact layer now also covers the Plane Trigonometry and Spherical Trigonometry foundations:

- Plane trigonometry: right-triangle sine/cosine/tangent ratios, the fundamental Pythagorean identity, and the plane laws of sines and cosines.
- Spherical trigonometry: spherical laws of sines and cosines, plus spherical excess.
- The models distinguish side lengths in metres, plane angles in radians, spherical angular distances in radians, and dimensionless trigonometric ratios. Domain constraints and assumptions are explicit.
- The inclined-member extension recovers vertical and horizontal projections from a positive member length and a first-quadrant radian inclination. Tests check dimensional semantics, domain assumptions, and the independent geometric invariant that the squared orthogonal projections sum to the squared member length.
- The two inclined-member projection relations now generate deterministic numerical MCQs through the shared assessment engine and launch through the existing MESL Study/Test session path. A dedicated trigonometric oracle checks the sine/cosine projection values, unit admission, unique distractors, and premise constraints. This is bounded assessment-generation and learner-delivery coverage for these two relations only; the rest of the plane/spherical trigonometry models remain knowledge-backed, not assessment-backed. Browser journey/accessibility checks and learner-evidence semantics remain unverified.
- The plane models cite OpenStax *Precalculus 2e*; spherical models cite Todhunter's public-domain *Spherical Trigonometry*.

### MESL plane/solid geometry and analytic geometry knowledge status

The typed fact layer now covers the Plane and Solid Geometry and Analytic Geometry foundations:

- Plane/solid geometry: Pythagorean theorem, circle area, and volume relations for rectangular prisms, cylinders, cones, and spheres.
- Analytic geometry: Cartesian distance, slope, slope-intercept lines, and standard circle, parabola, ellipse, and hyperbola equations.
- The models retain length in metres, area in square metres, volume in cubic metres, and dimensionless slope as separate semantics. Domain assumptions and positive dimensions are explicit.
- Provenance: Euclid's *Elements*, OpenStax *Prealgebra 2e* section 9.6, and OpenStax *Precalculus 2e*.
- These models are knowledge-backed but not yet assessment-backed; deterministic geometry question generation and independent numerical oracles remain open.

### MESL Statics of Rigid Bodies knowledge status

The first Statics course batch adds 12 scoped canonical models covering force components/resultants, planar force and moment equilibrium, moments and couples, uniform distributed loads, simply supported beam reactions, composite-area centroid, center of mass, dry friction, a two-member truss joint, and rectangular-section second moments of area.

- The module contains **51 quantity occurrences, 21 parsed relations, and 13 machine-readable domain constraints**.
- OpenStax *University Physics Volume 1* §§12.1–12.2 and §6.2 support equilibrium and friction; Engineering LibreTexts supports composite centroids, center of mass, and second moment of area.
- SI semantics are retained across N, m, N·m, kg, m², and m⁴. The beam test independently checks a 1,000 N point load on a 4 m span at 1 m from support A, yielding 750 N and 250 N reactions.
- The moment-of-force relation is now **assessment-backed**: a seeded conceptual MCQ is generated through the shared assessment engine, anchored to the OpenStax relation and assumptions, and graded against one correct choice plus three distinct misconception-backed distractors. This does not upgrade the whole course to assessment-backed or validated; the remaining models are knowledge-backed pending their own reproducible question/oracle coverage. This is not full Statics coverage: general 3D equilibrium, arbitrary distributed loads, frames/machines, multi-member trusses, friction-cone regimes, parallel-axis composites, and validated learner journeys remain open.

### MESL Differential Equations knowledge status

Differential Equations now has 15 scoped canonical models covering separable and first-order linear forms, exponential growth/decay, Newton cooling, integrating factors, second-order homogeneous/nonhomogeneous equations, characteristic equations/discriminants/root relations, and undamped/damped/forced spring-mass models with distinct/repeated-root solution forms.

- The module contains **66 quantity occurrences, 15 parsed relations, and 10 machine-readable domain constraints**. Sources: OpenStax *Calculus Volume 2* §§4.3 and 4.5, and *Calculus Volume 3* §§7.1 and 7.2.
- Variables and coefficients are normalized dimensionless quantities; the module explicitly does not claim SI-ready ODEs. Dimensional physical models and independently validated solution oracles remain a separate next step.
- Strict build/output inventory and regression cover parsed relations, provenance, constraints, unit semantics, and discovery diagnostics.
- This is initial knowledge coverage, not complete coverage of higher-order systems, Laplace transforms, series solutions, numerical ODE solvers, or assessed engineering applications.

### MESL Integral Calculus knowledge status

Integral Calculus now has 17 scoped canonical models covering power and constant antiderivatives, constant-multiple and sum rules, both parts of the Fundamental Theorem of Calculus, definite-integral reversal/additivity/zero-width properties, average value, integration by parts, area between curves, volume by slicing and disks, variable-force work, arc length, and a linear-force trapezoidal rule.

- The module contains **45 quantity occurrences, 17 parsed relations, and 2 machine-readable domain constraints**. Primary sources are OpenStax *Calculus Volume 1* §§5.1–5.3 and *Calculus Volume 2* §§2.2 and 3.1.
- Physical dimensions are retained for area (m²), volume (m³), work (J), displacement (m), force (N), and integrated work (J).
- The trapezoidal rule is marked exact only for a force function varying linearly over the interval; an independent numeric check is included in regression.
- This is foundational fact coverage, not complete coverage of substitution, partial fractions, improper integrals, advanced techniques, error bounds, centroid/moment applications, or fully assessed numerical-oracle journeys.

### MESL Differential Calculus knowledge status

Differential Calculus now has 19 scoped canonical models covering the constant, power, constant-multiple, sum, difference, product, quotient, and chain rules; sine, cosine, exponential, and logarithmic derivatives; velocity/acceleration as time derivatives; the finite-difference quotient used in the limiting definition of a derivative; and first-/second-derivative sign analysis.

- The difference-quotient relation is deliberately **not solver-admitted** as a derivative formula: its finite-increment quotient is kept distinct from the derivative, which is defined as the limit as the increment approaches zero. The limit itself remains conceptual rather than encoded as a supported solver relation.
- The sign-analysis model records interval sign interpretation for monotonicity and concavity, the stationary-point condition, and the limitations of the second-derivative test (in particular, a zero second derivative is inconclusive). These assumptions are sourced to OpenStax *Calculus Volume 1*, §4.5.
- A bounded one-variable method model parameterizes a closed feasible interval, requires checking endpoints and interior critical candidates, and explicitly excludes unmodeled engineering constraints and Lagrange/KKT conditions.
- The fixed-perimeter rectangle example uses length (m), area (m²), and the area derivatives with respect to a dimensionless allocation parameter (m²). Its fixed expected-value regression checks a 12 m perimeter: 3 m by 3 m, 9 m² maximum area, zero first derivative at the optimum, and negative second derivative. The shared assessment engine also generates a numerical MCQ from this model. This is an objective mathematical example, not a complete mechanical design assessment.
- Kinematics preserves dimensions: position differential in m, time differential in s, velocity in m/s, and acceleration in m/s². Existing rate models remain owned by their related-rates module rather than being duplicated to force cross-module mappings.
- A separate volumetric-flow example types differential volume (m³), differential time (s), and instantaneous volumetric flow rate (m³/s). Its source relation is intentionally not solver-admitted; tests compare the derivative of a stated volume-time function against an independent analytic derivative and explicitly distinguish dV/dt from a finite-change quotient.
- Strict build/output inventory and regression checks cover parsing, unit semantics, constraints, provenance, and discovery diagnostics for these models.
- This is foundational rule/definition/sign-analysis and bounded one-variable optimization coverage. A fixed-perimeter rectangle example adds a unit-aware numerical optimization regression case; arbitrary engineering constraints, multivariable optimization, and broader numerical-oracle coverage remain incomplete.

### MESL Statistics and Probability knowledge status

The Statistics and Probability foundation now has 13 scoped canonical models covering arithmetic/weighted means, sample variance, standard deviation, complement and addition rules, conditional probability, independence, Bayes' theorem, z-scores, standard error, and simple linear regression.

- The models contain **41 quantity occurrences, 13 parsed relations, and 25 machine-readable domain constraints**, with OpenStax *Introductory Statistics 2e* provenance.
- The independence multiplication rule is solver-admitted and now generates a deterministic conceptual MCQ through the shared assessment engine. The regression checks this question path, as well as model ingestion, domains, provenance, and discovery diagnostics.
- Statistical observations are represented as normalized dimensionless values; measurement applications must preserve common compatible units across additive terms.
- This is initial fact and assessment coverage, not complete topic/outcome coverage or validated learner journeys.

### MESL mathematics study references

The MESL foundation outline now links to recommended learning resources at module level. These are **study references**, not CHED curriculum authorities, PRC examination requirements, or evidence that a module is fully authored.

- **Algebra and plane trigonometry:** OpenStax *Algebra and Trigonometry 2e* and *Precalculus 2e*.
- **Advanced algebra and analytic geometry:** OpenStax *Precalculus 2e*.
- **Spherical trigonometry:** I. Todhunter, *Spherical Trigonometry: For the Use of Colleges and Schools* (Project Gutenberg).
- **Plane geometry:** Euclid, *The First Six Books of the Elements* (Project Gutenberg).
- **Statistics and probability:** OpenStax *Introductory Statistics 2e*.
- **Differential and integral calculus:** OpenStax *Calculus*, Volumes 1–3.
- **Advanced mathematics:** MIT OpenCourseWare 18.06SC *Linear Algebra* and OpenStax *Calculus*, Volumes 2–3.

The curriculum explorer displays the references on the corresponding MESL modules. Reference coverage is provisional until chapters/sections are mapped to each outcome and the exercises are independently checked. The plane-and-solid-geometry foundation is explicitly marked **partial**: the current public-domain Euclid edition covers Books I–VI (plane geometry), and a dedicated source-verified solid-geometry text remains unassigned. Do not infer full solid-geometry coverage from the current links.

### MESL Dynamics knowledge status

The initial Dynamics batch adds 13 canonical models and 18 parsed relations covering constant-acceleration rectilinear motion, projectile motion, circular motion, Newton's second law, constant-force work, translational kinetic energy, the work-energy theorem, linear momentum, impulse-momentum, fixed-axis angular kinematics, rotational dynamics, rotational kinetic energy, and rolling without slipping.

- OpenStax *University Physics Volume 1* is mapped as a recommended study resource, not an official MESL/CHED requirement; the source covers Chapters 3–10.
- Linear momentum/impulse and angular acceleration have explicit shared dimension labels and unit semantics.
- Independent numerical checks cover constant-acceleration motion, force, kinetic energy, impulse, rotational dynamics/energy, and rolling.
- Remaining Dynamics coverage includes relative motion, general plane motion, standard-body mass moments of inertia, angular momentum conservation, restitution, variable forces/torques, vibration, and validated learner journeys.


### MESL Strength of Materials knowledge status

The initial Strength of Materials batch adds **13 canonical models and 14 parsed relations** covering average axial stress/strain, uniaxial Hooke's law, prismatic-bar axial deformation, free thermal strain, elastic shear, circular-shaft torsional stress and twist, elastic flexure, cantilever end-load deflection, thin-wall closed-end cylinder stresses, yield factor of safety, and Euler column buckling.

- Provenance is mapped to Engineering LibreTexts / Virginia Tech's *Strength of Materials* textbook, whose chapter sequence covers stress, strain, material properties, axial loading, torsion, beams, bending, thin-walled vessels, and columns.
- The equations carry explicit idealizations: linear elasticity, isotropy where invoked, prismatic geometry, thin-wall assumptions, small-deflection beam theory, and ideal Euler column conditions.
- Independent numerical oracles cover stress, strain, Hooke response, axial deformation, torsional stress/twist, bending stress/deflection, pressure-vessel hoop/longitudinal stress, yield safety factor, and Euler buckling.
- The average axial-stress relation is now **assessment-backed**: a seeded conceptual MCQ is generated through the shared assessment engine, carries the canonical relation and LibreTexts provenance, declares one correct choice, and grades three misconception-tagged distractors deterministically. This does not upgrade the whole course to assessment-backed or validated. The remaining models are knowledge-backed pending corresponding reproducible question/oracle coverage. This is not complete coverage: shear-force diagrams, general beam shear, indeterminate members, stress concentrations, Mohr-circle transformations, combined stress/failure criteria, fatigue, and validated learner journeys remain open.



### MESL Advanced Mathematics — initial canonical knowledge status

The Advanced Mathematics course now has **7 typed canonical models and 11 parsed relations** across its two modules: 2×2 determinants, Cramer's rule, triangular-matrix eigenvalues/eigenvectors, polynomial partial derivatives and equality of mixed partials, a constant-field rectangular double integral, and Laplace transforms of the unit step and a decaying exponential.

- Linear-algebra provenance maps to MIT OpenCourseWare 18.06SC; multivariable calculus maps to MIT OpenCourseWare 18.02 and OpenStax Calculus Volume 3; Laplace-transform provenance maps to MIT OpenCourseWare 18.03SC.
- Independent oracles cover determinant evaluation, Cramer's-rule solutions checked by substitution, characteristic-polynomial eigenvalues, partial derivatives, a rectangular double integral, and transform-pair evaluation.
- The Laplace transform of the unit step is now **assessment-backed** through a seeded conceptual MCQ generated by the shared engine, with MIT 18.03SC provenance, an explicitly solver-admitted relation, one correct option, and three misconception-backed distractors. The rest of this course layer remains **knowledge-backed**, not yet assessment-backed or validated. The initial models do not cover matrix rank/null spaces, general eigenvector/diagonalization cases, vector-field theorems, complex variables, Fourier-series coefficients, or a complete seeded learner journey. No assessment coverage is inferred from model or equation counts.



### MESL Engineering Economics knowledge status

The Engineering Economics course now has an initial source-backed canonical fact layer for two distinct decision models:

- **Break-even production analysis:** contribution margin per unit, break-even production volume, total revenue, total variable cost, total cost, and net profit. The model states its single-product, constant-price/cost, fixed-cost, and no-capacity-limit assumptions; the break-even threshold is continuous, so an operational whole-unit target must be rounded upward where needed.
- **Simple return on investment:** net gain divided by initial investment cost, expressed as a percentage for the stated evaluation period. This is deliberately not presented as IRR, MARR, NPV, or a discounted-cash-flow result.
- Provenance maps to Johnson County Community College / Engineering LibreTexts, *Engineering Economics*, Chapter 12 §§12.5–12.6 and end-of-chapter problem 3 (§12.8), CC BY-NC 4.0. The source's USD problem data independently check a 600-unit break-even threshold and an $80,000 profit at 800 units; the ROI example checks 5% for $50,000 net gain on a $1,000,000 investment. No currency conversion is implied.
- These two models are **knowledge-backed only**. They are not yet generated-assessment-backed or validated learner journeys. Cash-flow equivalence remains a separate existing model; depreciation, present-worth/annual-worth coverage, replacement analysis, rate-of-return methods, sensitivity, risk, and uncertainty are not claimed complete by this batch.



The candidate inventory is validated structurally by regression tests: typed topic identifiers are unique, every typed identifier is assigned to exactly one candidate module, and modules without typed MESL models remain explicitly unmapped. All 107 authored learning outcomes also have a candidate/unmapped disposition (83 candidate, 24 unmapped), keyed by module and source-outcome ordinal. Candidate links are constrained to the module-level inventory and separately identify legacy topic references. These checks do not establish that each candidate is the correct or sufficient match for an outcome; semantic review, actual assessment paths, independent checks, and learner evidence remain required.

### MESL mathematical-foundation outcome-mapping semantic review

The 83 candidate outcome links are provisional. A separate `semanticReview` record now distinguishes a candidate association from its actual fit to the authored outcome. This review status is not assessment coverage or learner attainment.

The first fifty outcomes reviewed against their typed models have explicit semantic-fit dispositions:

| Module / outcome | Semantic fit | Finding |
|---|---|---|
| Plane Trigonometry — convert angle units and resolve planar vectors | Partial | Right-triangle ratios do not provide angle-unit conversion or signed planar vector components. |
| Plane Trigonometry — solve oblique triangles and detect ambiguous cases | Partial | Law-of-sines/cosines relations exist, but SSA ambiguity branches and admissibility checks are absent. |
| Plane Trigonometry — select equivalence-preserving transformations | Partial | Only the fundamental sine-squared plus cosine-squared identity is modeled. |
| Plane Trigonometry — recover engineering dimensions | Partial | Current models cover positive projections of a straight planar member for acute first-quadrant inclination only. |
| Spherical Trigonometry — distinguish spherical from plane geometry | Partial | Spherical excess is modeled, but no explicit plane comparator/classification procedure exists. |
| Spherical Trigonometry — interpret angular and arc measures | Partial | Spherical excess uses interior angles; side-arc measurement and radius-based arc length are not modeled. |
| Spherical Trigonometry — choose a valid spherical relation | Partial | Two relations exist, but known-data selection, admissibility, and solution-branch handling are not modeled. |
| Spherical Trigonometry — justify planar approximation | Unsupported | No planar-approximation comparison, error metric, or acceptance tolerance exists. |


| Algebra — translate verbal conditions into algebraic expressions | Partial | Current models represent selected operations and ratios but do not encode verbal-to-symbolic translation. |
| Algebra — preserve equality and inequality under valid operations | Partial | Equality transformations are modeled; inequality sign-reversal and order-preservation rules are absent. |
| Algebra — solve and verify equations with domain restrictions | Partial | Selected linear/quadratic/radical forms exist, but systematic root verification and extraneous-root rejection are incomplete. |
| Algebra — rearrange engineering formulas | Partial | Only a restricted affine equation is mapped; general multi-variable formula rearrangement is absent. |
| Advanced Algebra — analyze function domains and behavior | Partial | The mapped function model is linear only. |
| Advanced Algebra — solve polynomial equations and check extraneous roots | Partial | The quadratic formula covers real quadratics, not higher-degree polynomials or systematic root verification. |
| Advanced Algebra — transform exponential and logarithmic forms | Partial | Exponent laws and an exponential model exist; logarithm definitions/laws and inverse transformations are absent. |
| Advanced Algebra — complex arithmetic and magnitude/phase | Partial | Component arithmetic, conjugate, and modulus exist; argument/phase and polar conversion are absent. |


| Plane and Solid Geometry — use right-triangle relations with explicit side roles | Partial | Only the Pythagorean relation is mapped; other right-triangle ratios are not included in this module's mapping. |
| Plane and Solid Geometry — calculate circle area with dimensional consistency | Sufficient (knowledge fit) | The typed circle-area relation has radius in m, area in m², and a positive-radius constraint. |
| Plane and Solid Geometry — select a solid-volume relation | Partial | Four volume formulas are present, but the shape-selection procedure and supported-shape boundary are not explicit. |
| Plane and Solid Geometry — preserve cubic units | Sufficient (knowledge fit) | The four represented solid-volume models type geometric inputs as lengths and outputs as m³. |
| Analytic Geometry — calculate coordinate distance and slope | Sufficient (knowledge fit) | Two-point Cartesian distance and slope relations are modeled, including the distinct-x condition for slope. |
| Analytic Geometry — interpret slope and intercept | Sufficient (knowledge fit) | The slope-intercept relation directly exposes slope and vertical intercept. |
| Analytic Geometry — identify standard conic forms | Partial | Circle, parabola, ellipse, and hyperbola forms exist, but orientation/rotation and 3D scope are incomplete. |
| Analytic Geometry — interpret conic parameters | Partial | Center/radius, focal parameter, and semi-axes exist only within the current restricted canonical forms. |


| Statistics — calculate descriptive statistics from normalized observations | Sufficient (knowledge fit) | Mean, weighted mean, sample variance, and standard deviation are directly modeled; upstream data normalization is assumed, not validated. |
| Statistics — interpret standardized values and sampling variability | Partial | Z-score and standard-error formulas exist, but sampling-distribution and uncertainty interpretation are absent. |
| Statistics — interpret simple-regression slope and intercept | Sufficient (knowledge fit) | Simple linear regression and its slope relation are modeled. |
| Probability — unions, complements, and intersections | Sufficient (knowledge fit) | Complement and general addition rules encode the required event relationships. |
| Probability — conditional probability versus independence | Sufficient (knowledge fit) | Conditional probability and the independence multiplication rule are separately modeled with assumptions. |
| Probability — Bayes' theorem | Sufficient (knowledge fit) | Bayes' relation is modeled with a nonzero evidence-probability condition. |


| Differential Calculus — explain derivative as a limiting instantaneous rate | Partial | The finite difference quotient is explicit and distinguished from the derivative, but the limit operator is only described in prose. |
| Differential Calculus — differentiate elementary functions | Sufficient (knowledge fit) | Constant, power, linearity, trigonometric, natural-exponential, and natural-logarithmic rules are represented with relevant assumptions. |
| Differential Calculus — apply product, quotient, and chain rules | Sufficient (knowledge fit) | All three rules are separate typed relations with differentiability and denominator conditions. |
| Differential Calculus — preserve physical derivative units | Partial | A dimensioned volumetric-flow derivative is modeled; general quantity-kind propagation and multiple physical examples are absent. |
| Differential Calculus — translate changing quantities into related-rate models | Partial | Position, velocity, and acceleration derivatives exist, but coupled implicit-constraint related-rate models do not. |
| Differential Calculus — analyze monotonicity, concavity, and local behavior | Partial | Sign semantics and test caveats are documented, but the sign-to-behavior criteria are not explicit checkable relations. |
| Differential Calculus — construct and solve constrained optimization models | Partial | A closed one-variable method and rectangle example exist; arbitrary engineering constraints and multivariable feasible sets are excluded. |
| Differential Calculus — interpret stationary points under physical/domain constraints | Partial | Endpoint and critical-candidate comparison is modeled, but the physical example is limited to a fixed-perimeter rectangle. |
| Integral Calculus — interpret definite integrals as signed/net accumulation | Partial | FTC and oriented-bound properties exist, but signed versus total accumulation and sign-changing examples are not explicit. |
| Integral Calculus — evaluate definite integrals with antiderivatives and FTC | Sufficient (knowledge fit) | Basic antiderivatives, linearity, and both FTC parts directly support the authored evaluation outcome. |
| Integral Calculus — apply integral properties and average values | Sufficient (knowledge fit) | Reversal, additivity, zero-width, and average-value relations are represented. |
| Integral Calculus — select integration techniques from integrand structure | Partial | Integration by parts is modeled, but method-selection criteria and other techniques are absent. |
| Integral Calculus — translate geometric/mechanical accumulation into integrals | Partial | Area, volumes, variable-force work, and arc length are represented; general integrand/bound construction and method selection are not. |
| Integral Calculus — apply numerical integration with approximation limits | Partial | The trapezoidal rule is exact for linear force variation; general error bounds and step-size criteria are absent. |
| Differential Equations — classify first-order ODEs by structure | Partial | Separable and linear forms are represented, but broader classification criteria and other structures are absent. |
| Differential Equations — solve separable and first-order linear equations | Partial | Forms and an integrating factor are present, but full separation/integration and general integrating-factor solution steps are not. |
| Differential Equations — interpret growth, decay, and thermal response | Sufficient (knowledge fit) | Normalized growth/decay and Newton-cooling models encode the stated coefficient and ambient-temperature assumptions. |
| Differential Equations — construct characteristic equations | Partial | The second-order homogeneous constant-coefficient case is modeled, not the broader constant-coefficient ODE family. |
| Differential Equations — select solution forms from characteristic roots | Partial | Distinct-real and repeated-real cases exist; complex-conjugate roots and selection logic are missing. |
| Differential Equations — interpret normalized vibration and damping/forcing terms | Sufficient (knowledge fit) | Undamped, damped, and forced normalized spring-mass equations explicitly distinguish the modeled terms. |

These findings are intentionally conservative. All 50 mathematical-foundation mappings remain `candidate`; semantic review does not promote them to accepted coverage. Together with the 33 course mappings reviewed below, all 83 candidate links now have explicit semantic-fit dispositions: 29 sufficient, 53 partial, and one unsupported. The next authoring work should close the recorded missing capabilities or narrow the corresponding outcome wording with owner approval. The remaining 24 authored outcomes are explicitly unmapped: eight in the Contracts/Laws/Ethics and BSME Code course entries, and sixteen across the four professional-practice areas.


### MESL course outcome-mapping semantic review — first tranche

All **33 candidate links** across Advanced Mathematics, Statics, Dynamics, Strength of Materials, and Engineering Economics have now been inspected against their referenced typed models. Candidate status is preserved; semantic sufficiency is not assessment coverage or learner attainment.

| Course / outcome | Semantic fit | Finding |
|---|---|---|
| Advanced Mathematics — interpret matrix representations of linear engineering systems | Partial | A 2×2 determinant is modeled, but not a general matrix/system representation. |
| Advanced Mathematics — solve nonsingular 2×2 systems and explain determinant condition | Sufficient (knowledge fit) | Determinant and Cramer's rule include the nonzero determinant condition. |
| Advanced Mathematics — determine eigenvalues and interpret coupled-system role | Partial | Only a 2×2 triangular matrix with distinct diagonal entries is represented; coupled-system interpretation is not. |
| Advanced Mathematics — compute partial derivatives | Partial | Both partials and mixed-partial equality are shown for one polynomial field only. |
| Advanced Mathematics — set up/evaluate a multiple integral | Partial | Only a constant field over a rectangle is modeled. |
| Advanced Mathematics — select/apply Laplace transform pairs | Partial | Only unit-step and decaying-exponential pairs are represented. |
| Advanced Mathematics — distinguish transform restrictions from algebraic manipulation | Partial | Convergence restrictions exist, but invalid algebraic manipulation is not explicitly distinguished. |
| Statics — resolve planar forces into signed components | Partial | Sine/cosine components exist, but quadrant/sign conventions are not explicitly verified. |
| Statics — construct complete free-body diagrams and support reactions | Partial | One simply supported beam case exists; no FBD or general support-reaction model exists. |
| Statics — apply force and moment equilibrium | Sufficient (knowledge fit) | Planar force and moment equilibrium relations use a consistent selected reference/sign convention. |
| Statics — reduce uniform distributed loads | Sufficient (knowledge fit) | Uniform resultant and midpoint location are modeled. |
| Statics — apply dot/cross products in a common Cartesian frame | Sufficient (knowledge fit) | Work dot product and right-handed position-force cross product have explicit SI semantics. |
| Statics — solve a determinate truss joint | Partial | The two-member model now includes known signed external load components and a non-collinear solvability condition; general multi-member joints remain unsupported. |
| Statics — distinguish static and kinetic friction | Sufficient (knowledge fit) | Limiting static friction and sliding kinetic friction are separately modeled. |
| Statics — calculate composite centroid and center of mass | Partial | Two-component one-coordinate models exist; full coordinate and signed-hole treatment are absent. |
| Statics — determine rectangular-section second moments | Sufficient (knowledge fit) | Both centroidal-axis formulas are represented with correct orientation assumptions. |
| Dynamics — choose coordinates and sign conventions | Partial | Some conventions are stated, but selecting and checking coordinate frames is not modeled. |
| Dynamics — relate position, velocity, and acceleration | Partial | Rectilinear and projectile position/velocity relations now exist under constant-acceleration assumptions; variable-acceleration kinematics remain absent. |
| Dynamics — distinguish tangential speed and centripetal acceleration | Sufficient (knowledge fit) | Uniform circular-motion relations explicitly distinguish speed and inward acceleration. |
| Dynamics — choose system boundary and apply Newton's second law | Partial | Net external force is modeled, but system-boundary selection/internal-external classification is not. |
| Dynamics — select force, energy, or impulse-momentum method | Partial | All three relation families exist; method-selection criteria are absent. |
| Dynamics — relate angular acceleration, torque, and inertia | Sufficient (knowledge fit) | Fixed-axis rotational dynamics relation is explicitly dimensioned. |
| Strength — distinguish applied load, internal resultant, stress, strain, and deformation | Partial | Stress/strain/deformation relations exist, but external-load-to-internal-resultant reasoning is absent. |
| Strength — apply linear-elastic constitutive relations | Sufficient (knowledge fit) | Normal and shear Hooke relations include linear-elastic assumptions. |
| Strength — calculate axial and thermal deformation | Partial | Axial deformation and free thermal length change are modeled; restrained thermal stress/deformation remains absent. |
| Strength — calculate circular-shaft torsional stress and twist | Sufficient (knowledge fit) | Both relations and elastic shaft assumptions are modeled. |
| Strength — apply flexure and cantilever deflection | Sufficient (knowledge fit) | Flexure and end-load cantilever relations include beam assumptions. |
| Strength — distinguish thin-wall hoop and longitudinal stress | Sufficient (knowledge fit) | Closed-end cylinder hoop and longitudinal stresses are separately modeled. |
| Strength — evaluate yield safety factor and Euler buckling | Sufficient (knowledge fit) | Both relations include stated idealizations and constraints. |
| Engineering Economics — place cash flows on a consistent timeline | Partial | The shared PHP topic has time-value relations but no explicit period-indexed cash-flow timeline/sign convention. |
| Engineering Economics — compute worth and depreciation | Sufficient (knowledge fit) | Future worth, annual capital recovery, straight-line depreciation, book value, and NPV are modeled under stated conventions. |
| Engineering Economics — compare alternatives on a consistent basis | Partial | Break-even and simple ROI are separate USD measures, not a common-basis alternative comparison. |
| Engineering Economics — evaluate decision sensitivity to changed assumptions | Partial | Selected inputs exist, but sensitivity/risk analysis and decision thresholds are absent; PHP and USD remain distinct. |

The truss finding exposed a concrete model defect, not just missing breadth. The current increment adds the external joint-load vector to both equilibrium components and an independent nonzero two-member solution check. The mapping remains partial because general multi-member joints are not represented. The 16 professional-practice outcomes remain explicitly unmapped; legal/code clause-level assessment is gated on verified authoritative text and human review.

### MESL professional-practice source authority register

`curriculum.meslCurriculum.sourceRegistry` is the canonical source register for the four professional-practice areas. Each practice area resolves a primary source and may cite related governing sources; the Contracts/Laws/Ethics and BSME Code course entries link to the corresponding practice areas rather than duplicating legal text. A sixth record, PRBME Resolution No. 08, s. 2021, is included as supplementary professional-progression context. Its Annex A describes PQF Level 7 Professional Mechanical Engineering outcomes; it is not an undergraduate BSME/MESL outcome set or the PRC MELE Table of Specifications.

- **RA 8495:** use the PRC-hosted Act together with its implementing rules. Verify subsequent amendments and Board/PRC issuances before creating current-law scenarios.
- **Code of Ethics:** the PRC-hosted ethics document is an official Board source, but its preamble cites Commonwealth Act No. 294. Its adoption/currentness must be reconciled with RA 8495 §9(h) and later Board action before being presented as the current code.
- **Obligations and Contracts:** RA 386 is the primary enacted text. Amendments, special statutes, and applicable jurisprudence must be reviewed before a clause is treated as a complete current rule.
- **Mechanical Engineering Code:** PRC's 2025 FOI response points to the 2012 PSME edition. This confirms the edition PRC directed the requester to, not that it is the latest or unamended edition. Authorized-copy access, errata, and superseding notices are not yet verified.
- **Professional progression:** PRBME Resolution No. 08, s. 2021 took effect on 2021-08-17 and publishes PQF Level 7 Professional Mechanical Engineering qualification outcomes. Use it only as a progression/context reference; do not downgrade Level 7 PME outcomes into undergraduate BSME/MESL requirements or conflate them with the MELE TOS. Currentness and subsequent Board action remain to be checked.

**Authoring gate:** no clause-level question, compliance decision, or legal/ethics claim is marked validated until the exact authoritative text, applicable edition, clause/rule, amendment status, and human review are recorded. Do not reproduce proprietary code text; cite clause identifiers and use only authorized source access.

### PRC MELE TOS — complete topic-row source inventory and reconciliation

The catalog now records **121 numbered topic rows** from the official PRC Resolution No. 57, s. 2013 Annex A-3: 43 Mathematics rows, 32 Machine Design rows, and 46 Power Plant rows. Each row preserves its source code/title, parent section, printed Weight value, item count, and six cognitive allocations. Each subject's topic-row item counts total 100. These are source blueprint rows, not counts of validated questions or demonstrated learner competence.

The source has material parent/topic/grand-total inconsistencies that must remain explicit:

- **Machine Design:** parent section weights print 2.38, 25.00, 0.96, and 0.96 (sum **29.30**) while the subject total prints **30.00**. The detailed topic rows sum **30.72**. The source prints “Journal and Plane-Surface Bearings” twice, at 2.8 and 2.14; both rows remain distinct.
- **Mathematics:** section weights and topic weights both total **100.00**. Parent-section and printed subject cognitive totals are 28/22/31/19/0/0, while detailed topic rows total 27/22/31/20/0/0. The discrepancy is localized to Analytic Geometry: its parent row prints K=3 and Analysis=3, while its four topic rows sum K=2 and Analysis=4.
- **Power Plant:** parent-section weights total **35.00**, but the 46 topic rows sum **34.96**. Parent-section cognitive totals are 13/34/36/13/1/2 (99 items); topic rows sum 13/34/37/12/1/3 (100); the printed grand-total row is 13/34/35/14/1/3 (100). Power Plant Design's parent row and topic rows differ by one Application and one Analysis item. Air Conditioning's parent row reports 18 items but its six cognitive columns sum to 17; its topic rows sum to 18 and contain two Evaluation items. The PDF also places 9.12 in the Weight cell on an outcome continuation row under 4.12, while the 4.0 parent section separately prints 9.12; this continuation cell is not counted as an additional topic weight.
- **Power Plant difficulty summary:** the published summary remains Easy 54 / Moderate 36 / Difficult 10. The diagnostic grouping of the printed six-column grand total (Easy=K+C; Moderate=Application; Difficult=Analysis+Synthesis+Evaluation) yields 47/35/18. This grouping is diagnostic only, not an asserted universal PRC conversion.

Source: [PRC Resolution No. 57, s. 2013 — official Annex A-3 TOS PDF](https://www.prc.gov.ph/sites/default/files/TOS%20mechanical%20eng%20Reso%2057%20s%202013.pdf), source page ranges Machine Design 3–4, Power Plant 5–8, Mathematics 9. The PRC Board page currently lists this resolution under MELE TOS; its 3 Dec 2024 FOI response described it as the ongoing TOS.

**Blueprint rule:** do not silently normalize parent/topic differences, deduplicate source titles, move cognitive counts between columns, or sample by a fabricated normalized weight. A fully faithful exam-form generator must retain the source layers and surface unresolved discrepancies until PRC clarification or an authoritative correction is obtained.

