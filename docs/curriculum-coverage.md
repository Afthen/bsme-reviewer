# Curriculum and licensure coverage evidence

This document defines the external requirements against which the discovered engineering knowledge and generated assessment system is evaluated. It is deliberately **not** a manually maintained topic registry or a claim that every listed competency is already covered.

## Authoritative sources

1. **PRC Board of Mechanical Engineering, Resolution No. 57, s. 2013 — MELE Tables of Specifications (TOS).** Official PDF: <https://www.prc.gov.ph/sites/default/files/TOS%20mechanical%20eng%20Reso%2057%20s%202013.pdf>. The current PRC Mechanical Engineering board page lists Resolution No. 57 s. 2013 and its Tables of Specifications: <https://www.prc.gov.ph/Pages/PRBv4/MechanicalEngineering.htm>. PRC's December 3, 2024 FOI response explicitly confirmed this remains the ongoing TOS, and its January 7, 2025 response again directed requesters to the official PDF: <https://www.foi.gov.ph/agencies/prc/table-of-specifications-for-mele/>. Reconfirm applicability before future exam-cycle updates. The PRC's official 24 September 2013 adoption announcement also links a rendered copy of the ten-page PDF: <https://www.prc.gov.ph/uploaded/documents/Board%20of%20Mechanical%20Engineering-SB1.pdf>. Rendered page 10 supports normalized Mathematics row-level cognitive allocations; rendered Power Plant pages 6–9 expose unresolved aggregate discrepancies recorded in `docs/prc-mele-tos-structure.json`. Keep Power Plant row-level allocations unasserted until the source is clarified.
2. **CHED Memorandum Order No. 97, s. 2017 — Policies, Standards and Guidelines for the BSME Program.** Official CHED-hosted PDF: <https://legacy.ched.gov.ph/wp-content/uploads/2018/08/CMO-97-s.-2017-BS-Mechanical-Engineering-program.pdf>. Article IV, Section 6.2 defines twelve minimum BSME program outcomes; Article IV, Sections 7–8 provide sample performance indicators and assessment/evaluation guidance; Article V, Sections 10–11 define the sample curriculum. HEIs may use a different curriculum route if they demonstrate attainment of the required outcomes.

## MELE: official examination structure

The PRC TOS has three examination subjects, each with 100 questions:

| Subject | Examination weight | TOS item count | Difficulty distribution |
|---|---:|---:|---|
| Machine Design, Materials and Shop Practice | 30% | 100 | 63 easy, 19 moderate, 18 difficult |
| Power Plant Engineering | 35% | 100 | 54 easy, 36 moderate, 10 difficult |
| Mathematics, Engineering Economics and Basic Engineering Sciences | 35% | 100 | 50 easy, 31 moderate, 19 difficult |

The six cognitive columns in the PRC TOS distinguish knowledge, comprehension/understanding, application, analysis, synthesis and evaluation. These are not interchangeable with difficulty labels; both distributions must be represented independently when generating assessments.

### Machine Design, Materials and Shop Practice (30%)

- Kinematics: displacement, velocity and acceleration analysis; mechanism analysis; cam mechanisms and gear trains (12 items).
- Machine Design (81 items): simple stress analysis; materials and properties; tolerances and allowances; variable loads and stress concentration; columns and central loads; combined stresses; ball/roller and journal/plane-surface bearings; flexible transmission (flat belts, V-belts and chains); screw fastening and rivets; springs; shafts; keys and couplings; spur, helical, bevel and worm gears; brakes and clutches; welding; thin cylinders; steel tubes; flat plates; flywheels; punch presses; pipes and fittings; engineering drawing practices.
- Shop machinery (3 items).
- Shop practice (4 items).

### Power Plant Engineering (35%)

- Power plant elements (11 items): fuels and combustion; variable-load problems; thermodynamics; internal-combustion engines; heat transfer.
- Power plant design (24 items): diesel, gas-turbine, combined-cycle, steam, hydro-electric, geothermal, nuclear and non-conventional energy plants; piping and insulation; instrumentation and control.
- Industrial plant engineering (13 items): feasibility studies; industrial safety and accident prevention; heat-transfer modes and laws; fluid-machinery principles and operation; industrial lubrication; environmental engineering and pollution control.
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

Source reconciliation is explicit:

- Annex II places Technopreneurship under Allied Courses, while Article V, Section 11.1 places Technopreneurship 101 under Basic Engineering Sciences. The catalog follows Section 11.1 and retains the Annex II source group on the mapping row.
- Annex II separates Control Engineering Laboratory, while Section 11.1 lists one Control Engineering course with lecture and laboratory units. The lab row maps to a laboratory component of that course, not an invented extra course.
- Annex II lists Mechanical Engineering Electives 1 and 2, while Section 11.1 lists one 4-unit ME Electives slot. The two rows map to separate components of that single slot.
- The two ME Elective rows contain a printed `L` mark for outcome l, although the Annex II legend defines only I/E/D. The raw mark is preserved as an unresolved source anomaly; it is not normalized to I.

The machine-readable crosswalk is in `catalog.programOutcomes.courseMappings`; source discrepancies are in `catalog.programOutcomes.sourceDiscrepancies`.

The separate `curriculumToLicensure` mapping contains 68 rows; 42 carry catalog competency IDs, 26 do not, and 21 unique IDs are represented. Five catalog competency entries have no course mapping, and four rows contain ambiguous multi-group/multi-competency associations. These catalog IDs are not yet fully reconciled to official TOS subtopic/item identifiers. The 133-row content crosswalk now contains nine reviewed direct topic-to-competency-to-TOS-subtopic links: eight narrowly scoped Machine Design links (two spring models to 2.11, shaft keys to the key portion of 2.13, stepped-shaft torsional rigidity to 2.12, three gear models to 2.15–2.17, and thin-walled cylindrical vessels to 2.21) and one Power Plant Design link (`powerplant_design_brayton_ideal` to 2.2 Gas Turbine Power Plant). The other 106 PRC-group-linked rows remain group-only; 18 rows are supplemental. Each direct link is limited to its named subtopic and does not establish full competency coverage, assessment validity, or learner attainment. All course IDs and outcome IDs are stable domain identities; the raw CHED labels and group names preserve source traceability.


The Annex II map is a curriculum-design crosswalk, **not** proof of knowledge coverage, valid assessment, or learner attainment. Section 7 supplies sample performance indicators and Section 8 describes program assessment/evaluation; those require separate source-to-product mapping. Do not infer that a course title, an I/E/D curriculum link, or the existence of a quiz demonstrates attainment of a program outcome.

The sample curriculum has 172 credit units: 122 technical and 50 non-technical. Its technical components include mathematics (12), natural/physical sciences (8), basic engineering sciences (19), allied courses (9), fundamental mechanical-engineering courses (50), professional mechanical-engineering courses (20), and ME electives (4) in the itemized Section 11.1 sample. The capstone design experience may be Power Plant Design **or** Industrial Plant Design. These are BSME program/curriculum requirements, not extra MELE examination subjects.

## MESL and BSME Integrative scope

- **BSME Integrative:** evaluate through cross-domain design and decision tasks tied to the CHED program outcomes and the institution's chosen capstone context. Do not treat this as a fourth PRC MELE examination subject.
- **MESL:** the owner-supplied scope is now explicitly recorded as a local study curriculum: 10 mathematical foundations, 7 course entries, and 4 professional-practice areas. Its detailed initial module outlines and objective assessment patterns are authored in `src/curriculum/catalog.json`. This is not an official CHED curriculum group or PRC examination subject. Do not infer completeness beyond the owner-supplied scope or conflate it with the PRC MELE TOS.
- **BSME Integrative:** remains a separate later authoring layer. Its capstone/design and program-outcome evidence will be developed after the MESL curriculum is completed; it is not included in the current MESL completion claim.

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

The original unified-question architecture was delivered through [issue #875](https://github.com/Afthen/bsme-reviewer/issues/875) and [PR #879](https://github.com/Afthen/bsme-reviewer/pull/879); both are historical and closed. The preliminary source-backed architecture assessment was delivered through [issue #950](https://github.com/Afthen/bsme-reviewer/issues/950) / [PR #951](https://github.com/Afthen/bsme-reviewer/pull/951), now closed and merged. The detailed evidence follow-up remains open at [issue #954](https://github.com/Afthen/bsme-reviewer/issues/954) / [draft PR #973](https://github.com/Afthen/bsme-reviewer/pull/973). The preliminary assessment and path inventory are not evidence that the competency map is complete. Keep explicit `unmapped` and `not-validated` states until each TOS competency has source-backed knowledge, independent assessment/oracle evidence, and a valid learner-evidence path.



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

The dot-product and cross-product models cite OpenStax, *University Physics Volume 1*, §2.4, and use force·displacement (work) and position×force (moment) examples with SI-consistent components. They support direct numerical assessment through the shared engine and existing Study/Test workflow. The MESL Statics `force-equilibrium` module links the two stable knowledge-topic IDs and exposes a learner-facing practice action. This establishes assessment mapping, not learner attainment: learner evidence remains `not-validated`, and CLO 1 end-to-end `coverageStatus` remains `unmapped` until valid learner-evidence semantics and outcome-level evidence are established. New MCQ answer events now retain Study/Exam mode, in-app assistance before answer commitment, retrieval timing, assessment-integrity status, and scoring basis. The current UI records no in-app hint before commitment, unclassified retrieval timing, unvalidated assessment integrity, and authored-key scoring; historical events without provenance remain unknown. This improves traceability but does not establish external independence, delayed recall, a validated assessment, or learner competence. The `assessment-backed` label therefore describes an available content/grading path only; it must not be interpreted as an independently validated assessment result or learner competence.

The mass-moment models `mesl-dynamics-rotational-equation` and `mesl-dynamics-rotational-kinetic-energy` are recorded as related out-of-course knowledge only. They are not counted as Statics coverage. Similarly, shafting belt-drive torque/tension equations are not counted as belt-friction knowledge.

### MESL-first authoring status

The first authored MESL outline contains:
- Foundations: Algebra; Advanced Algebra; Plane Trigonometry; Spherical Trigonometry; Plane and Solid Geometry; Statistics and Probability; Analytic Geometry; Differential Calculus; Integral Calculus; Differential Equations.
- Course entries: Advanced Mathematics; Statics of Rigid Bodies; Dynamics of Rigid Bodies; Strength of Materials; Engineering Economics; Contracts Laws and Ethics; BSME Code.
- Professional practice: Philippine Mechanical Engineering Act of 1998 (RA 8495); Code of Ethics for Mechanical Engineers; Obligations and Contracts; Mechanical Engineering Code of the Philippines.

Each outline has topic modules, observable learning outcomes, and objective assessment patterns. These are curriculum authoring records, not claims that generated question coverage is already validated. The professional-practice references distinguish enacted statutes, a PRC-hosted ethics document, and the 2012 Mechanical Engineering Code; clause-level code questions remain gated on the actual source text and edition.


### MESL canonical knowledge progress — Algebra and Advanced Algebra

The first two mathematical foundations now have an initial typed fact layer in `src/curriculum/mesl/algebra.ts`:

- **Algebra:** additive composition, ratios/division, linear functions, quadratic equations, percentages/fractions, and linear-equation solving.
- **Advanced Algebra:** laws of exponents, exponential growth/decay, the quadratic discriminant, and both real-root branches of the quadratic formula.
- The models contain **33 scoped quantity occurrences, 11 parsed relations, and 11 machine-readable constraints**. Reused symbols are scoped to independent models rather than merged by name.
- The ratio and percentage laws are solver-admitted monomial relations. The assessment regression verifies a deterministic conceptual MCQ generated from the sourced ratio relation.
- OpenStax *Algebra and Trigonometry 2e* is attached as study provenance. This is initial fact/assessment coverage, not complete chapter/outcome coverage; further equation families, examples, misconceptions, independent numerical oracles, and learner journeys remain to be authored and validated.

### MESL plane and spherical trigonometry knowledge status

The typed fact layer now also covers the Plane Trigonometry and Spherical Trigonometry foundations:

- Plane trigonometry: right-triangle sine/cosine/tangent ratios, the fundamental Pythagorean identity, and the plane laws of sines and cosines.
- Spherical trigonometry: spherical laws of sines and cosines, plus spherical excess.
- The models distinguish side lengths in metres, plane angles in radians, spherical angular distances in radians, and dimensionless trigonometric ratios. Domain constraints and assumptions are explicit.
- The plane models cite OpenStax *Precalculus 2e*; spherical models cite Todhunter's public-domain *Spherical Trigonometry*.
- These are **knowledge-backed**, not yet assessment-backed: the current shared assessment strategy does not yet generate trigonometric relation questions. Do not count them as validated question coverage until deterministic assessment/oracle strategies and learner journeys exist.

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

Differential Calculus now has 14 scoped canonical models covering the constant, power, constant-multiple, sum, difference, product, quotient, and chain rules; sine, cosine, exponential, and logarithmic derivatives; and velocity/acceleration as time derivatives.

- The module contains **41 quantity occurrences, 14 parsed relations, and 2 machine-readable domain constraints**. Provenance links to OpenStax *Calculus Volume 1*, especially §§3.3, 3.5, 3.6, and 3.9.
- Kinematics preserves dimensions: position differential in m, time differential in s, velocity in m/s, and acceleration in m/s².
- Strict build/output inventory and regression checks cover parsing, unit semantics, constraints, provenance, and discovery diagnostics.
- This is foundational rule coverage, not complete limit theory, implicit differentiation, higher derivatives, related rates, linearization, curve analysis, optimization, or numerical-oracle coverage.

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
