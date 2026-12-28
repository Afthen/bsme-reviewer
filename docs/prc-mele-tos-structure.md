# PRC MELE TOS structure and coverage inventory

Source: [PRC Board of Mechanical Engineering Table of Specifications, Board Resolution No. 57, s. 2013](https://www.prc.gov.ph/sites/default/files/TOS%20mechanical%20eng%20Reso%2057%20s%202013.pdf), listed on the [current PRC Mechanical Engineering Board page](https://www.prc.gov.ph/Pages/PRBv4/MechanicalEngineering.htm). PRC's December 3, 2024 FOI response explicitly confirmed it remained the ongoing TOS; a January 7, 2025 response again directed requesters to the official PDF. Reconfirm applicability before a future exam cycle.

## Structure reconciliation

| Exam section | Exam weight | Summary groupings in `docs/curriculum-coverage.md` | Catalog competency entries | Items |
|---|---:|---:|---:|---:|
| Machine Design, Materials and Shop Practice | 30% | 4 | 6 | 100 |
| Power Plant Engineering | 35% | 6 | 13 | 100 |
| Mathematics, Engineering Economics and Basic Economics | 35% | 8 | 8 | 100 |

The catalog declares 27 competency entries across the three exam groups (Machine Design 6, Power Plant 13, Mathematics 8). The human-readable curriculum summary organizes the same sections into 4, 6, and 8 broader groupings. These are different abstraction levels; the inventory does **not** claim they are one-to-one official TOS headings. The machine-readable inventory now transcribes the official group/subtopic rows and printed item counts; that structural transcription does not itself map catalog competencies to content.

## Section-level cognitive and difficulty totals

| Section | Knowledge | Comprehension | Application | Analysis | Synthesis | Evaluation | Easy | Moderate | Difficult | PDF page |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Machine Design, Materials and Shop Practice | 32 | 31 | 19 | 18 | 0 | 0 | 63 | 19 | 18 | 5 |
| Power Plant Engineering | 13 | 34 | 35 | 14 | 1 | 3 | 54 | 36 | 10 | 9 |
| Mathematics, Engineering Economics and Basic Economics | 28 | 22 | 31 | 19 | 0 | 0 | 50 | 31 | 19 | 10 |

**Important source inconsistency:** the Power Plant PDF footer reports Easy 54, Moderate 36, Difficult 10, while its cognitive-column totals are Knowledge 13, Comprehension 34, Application 35, Analysis 14, Synthesis 1, Evaluation 3. The header grouping would imply 47/35/18, not the printed 54/36/10. Machine Design and Mathematics reconcile; Power Plant does not. Preserve both printed distributions independently and seek authoritative clarification before using difficulty quotas.

Machine Design now also records all 30 item-bearing subtopic allocations plus the item-bearing 3.0 Shop Machinery and 4.0 Shop Practice group rows. Each row sums to its printed item count, and the row aggregates reproduce the official section totals (32/31/19/18/0/0).

Power Plant and Mathematics remain at section-total level. A fresh source check on 2026-12-28 confirmed that the current PRC Mechanical Engineering board page still links Resolution 57 s. 2013. The available raw-HTML extraction does not preserve blank cells consistently across Power Plant page-break rows (including 4.4, 4.9, 5.5, and later 6.x rows), shifting the weight, item-count, and cognitive columns. In Mathematics, several extracted row distributions exceed their printed item counts (for example, 1.4: 3 items versus 5 cognitive cells; 1.6: 2 versus 4). These are unresolved source-table/extraction inconsistencies, not permission to infer or normalize values. Keep both sections unnormalized until rendered page layout or PRC clarification verifies the exact cells and reconciles the row totals.

The section-level statement above is separate: Mathematics' *section totals* reconcile with its difficulty totals, but that does not establish that every Mathematics *subtopic row* reconciles.

## Weighting reconciliation

- Machine Design and Power Plant catalog competency entries have no `weightPercentWithinGroup` values.
- Mathematics catalog competency weights are `24/8/14/8/10/14/12/10`, while the human-readable TOS summary item counts are `32/12/15/12/10/9/6/4`. Both distributions sum to 100 but differ; catalog weights are not the official TOS item allocation.

## Current catalog crosswalk

- 66 generated-problem topic rows and 67 MCQ-bank rows (133 total).
- 115 rows link to a broad PRC examination group; 9 carry reviewed direct competency-to-TOS-subtopic references (a subset of those 115).
- 18 rows are supplemental: 8 foundation banks and 10 external Civil Service Examination banks.
- 68 course-to-licensure rows and 12 CHED program outcomes do not substitute for a competency-level assessment trace.

## Course-to-licensure mapping audit

The separate `curriculumToLicensure` catalog contains **68 rows**. **42** include catalog competency IDs, **26** do not, and the rows reference **21 unique catalog competency IDs**. Five catalog entries have no course mapping: `analytic-geometry`, `tolerances-allowances`, `variable-load-problems`, `internal-combustion-engines`, and `piping-insulation`. Four rows contain multiple PRC group IDs and/or multiple competency IDs, so their pairwise associations remain ambiguous.

These are catalog competency IDs, not official TOS subtopic IDs. Course-to-licensure mapping does not establish that a generated topic or MCQ bank covers that competency. The 133-row `contentCrosswalk` now has nine reviewed direct topic-to-competency-to-TOS-subtopic links: eight narrowly scoped Machine Design links (Springs 2.11; Shaft Keys 2.13; Shafts 2.12; Spur Gears 2.15; Helical Gears 2.16; Bevel Gears 2.17; thin-walled cylindrical vessels 2.21) and one Power Plant Design link (Gas Turbine Power Plant 2.2). The remaining 106 PRC-group-linked rows are group-only; 18 rows are supplemental. These topic-to-subtopic links do not establish full competency coverage, direct MCQ assessment validity, or learner evidence.

## Competency identity and ambiguous course mappings

The catalog has 27 competency entries but only 26 unique competency IDs. `thermodynamics` is reused in both the Mathematics and Power Plant exam groups. Four course mappings are ambiguous: `mechanics-deformable-bodies`, `thermodynamics-1`, `thermodynamics-2`, and `heat-transfer`.

Use the composite identity `{ prcGroupId, competencyId }`; a bare competency ID is insufficient for joins. The new direct content reference uses this composite key. `curriculumToLicensure` still stores bare competency IDs, so its downstream mapping schema still needs a controlled migration.

## Course-mediated content candidates (not validated coverage)

A reproducible join through `curriculumToLicensure` course IDs and `contentCrosswalk.primaryCourseId/secondaryCourseIds` finds 16 of 27 catalog competencies with candidate content associations (137 competency-to-content associations across 115 unique content rows).

| Exam group | Competencies with candidates | Course-mapped but no candidate content | No course mapping | Candidate associations | Unique content rows | Cross-group course matches |
|---|---:|---:|---:|---:|---:|---:|
| Mathematics, Engineering Economics and Basic Engineering Sciences | 5 | 2 | 1 | 31 | 31 | 10 |
| Machine Design, Materials and Shop Practice | 4 | 1 | 1 | 41 | 41 | 0 |
| Power Plant Engineering | 7 | 3 | 3 | 65 | 64 | 0 |
| **Total** | **16** | **6** | **5** | **137** | **115** | **10** |

**Course-mapped but no same-group content candidate:** Kinematics; Chemistry; Physics; Power Plant Elements; Industrial Plant Engineering; Project Feasibility Study.

**No course mapping:** Analytic Geometry; Tolerances and Allowances; Variable Load Problems; Internal Combustion Engines; Piping System and Insulation.

Ten additional course-matched rows cross PRC-group boundaries and are excluded from same-group candidates: eight are explicitly supplemental foundation algebra banks, and two are repository topics, `powerplant_design_brayton_ideal` and `powerplant_design_piping_hydraulics`. The latter remain cross-group candidates requiring review; the Brayton topic is directly classified only to the Power Plant group, while its Mathematics course association is not treated as Mathematics content. The algebra banks remain supplemental rather than MELE coverage.

Course-mediated candidate rows remain `not-validated`: course/title association does not prove that a topic's equations, assumptions, independent oracle, question, or evidence actually exercises the competency. Nine reviewed direct topic-to-TOS-subtopic links are recorded: eight Machine Design topic links and the Ideal Brayton / Power Plant Design row 2.2 link. Each is a bounded topic-to-subtopic association, not proof of full competency coverage, direct MCQ assessment validity, or learner evidence.

Machine-readable candidate details are in `courseMediatedCandidateCrosswalk` in the JSON inventory.

### Shared candidate rows and ambiguity

Five candidate-bearing competencies use ambiguous course mappings. Of 137 candidate associations, 22 content rows are each associated with two group-scoped competencies (22 duplicate associations):

- **10 stress rows** are shared between Mathematics `Strength of Materials` and Machine Design `Stress Analysis` through `mechanics-deformable-bodies`.
- **11 thermodynamics rows** are shared between Mathematics and Power Plant `Thermodynamics` through `thermodynamics-1` and `thermodynamics-2`.
- **One Brayton row** is a course-mediated candidate shared between Power Plant `Power Plant Design` and Power Plant `Thermodynamics` through the primary Power Plant Design course and secondary `thermodynamics-2` course. Its only reviewed direct TOS link is Power Plant Design / 2.2 Gas Turbine Power Plant.

These overlaps are not independent coverage evidence and must not be double-counted. Competency-to-subtopic mapping must resolve the shared course rows before any candidate becomes knowledge-backed or assessment-backed.

## CHED program-outcome evidence status

The catalog defines 12 program outcomes. All 12 currently have `coverageStatus: "unmapped"` even though all 12 have course-mapping status `mapped`. Annex II I/E/D marks describe intended curricular progression, not verified knowledge coverage, valid assessment, learner attainment, or outcome achievement.

## Normalized official group and subtopic rows

The machine-readable inventory includes `officialTosRows` for all three sections: four Machine Design groups with 30 subtopic rows, six Power Plant groups with 46 subtopic rows, and eight Mathematics groups with 44 subtopic rows. All printed subtopic item counts are transcribed, and child-row totals reconcile to each parent group; all three examination sections reconcile to 100 items. Mathematics values were manually checked against the official PDF's page 10 table. The intermediate `3.1` Basic Principles of Engineering Economics row is a heading without its own item count; its five numbered children carry the printed allocations.

Every group and subtopic carries its source PDF page. Parent groups spanning multiple pages carry `sourcePages`. `sourceRowLabel` preserves the printed row numbering; normalized `id` values are stable repository keys and are not substituted for the printed label. Repeated source labels (including the repeated Journal and Plane-Surface Bearings row) are preserved rather than deduplicated.

This is a transcription of the published TOS structure, not a competency-to-content mapping. It does not validate any topic, question bank, oracle, or learner evidence against those rows. Cognitive-column allocations are normalized at row level only for Machine Design, where every item-bearing row and the section aggregate reconcile. Power Plant and Mathematics remain explicitly unnormalized at row level.

## Guardrail

This is a structure inventory, not a coverage claim. No catalog competency is mapped to an official detailed TOS subtopic, canonical knowledge node, equation, independent numerical oracle, assessment form, or learner-evidence record until that relationship is validated. Earlier parser output for Mathematics item counts was not trusted; the current values are direct row-by-row transcriptions from the official PDF and are guarded by per-group sum tests. Machine Design cognitive allocations are independently guarded by per-row item-count sums and section-total reconciliation. Power Plant and Mathematics cognitive allocations remain section-only because row-level extraction has not passed cell-alignment and item-count reconciliation; no row-level completeness claim is made for either section.

Machine-readable source: [`prc-mele-tos-structure.json`](prc-mele-tos-structure.json).


## End-to-end PRC and CHED competency-to-knowledge-to-assessment matrix

The machine-readable inventory now contains a group-scoped matrix for all **27 PRC competencies** and an outcome-scoped matrix for all **12 CHED program outcomes**. These are explicit evidence maps, not coverage claims.

| Evidence stage | PRC MELE competencies | CHED BSME outcomes |
|---|---:|---:|
| Canonical rows | 27 | 12 |
| Course mapping recorded | 22 | 12 |
| Course-mediated content candidates | 16 | 9 |
| Reviewed direct topic-to-TOS links | 7 | 0 |
| Direct MCQ/assessment links | 0 | 0 |
| Competency/outcome-specific oracle paths inventoried | 4 | 0 |
| Persisted learner-evidence links | 0 | 0 |

**Interpretation rules**

- PRC identity is always the composite key `{ groupId, competencyId }`; the duplicate `thermodynamics` ID is not merged across examination groups.
- Course-mediated content IDs remain candidates. They do not prove that the content teaches, assesses, or validly measures the named competency.
- Eight reviewed direct links are recorded: seven narrowly scoped Machine Design topic-to-subtopic links (two spring models to 2.11, shaft keys to the key portion of 2.13, stepped-shaft torsional rigidity to 2.12, three gear models to 2.15–2.17, and thin-walled cylindrical vessels to 2.21), plus Ideal Brayton Cycle → Power Plant Engineering / Power Plant Design / TOS 2.2 Gas Turbine Power Plant. Each is a topic-to-subtopic link, not proof of full competency coverage, a direct MCQ-bank link, or learner evidence.
- Stress Analysis and Strength of Materials share ten candidate topic IDs through the ambiguous Mechanics of Deformable Bodies course. They are not counted as two validated coverage sets.
- CHED Annex II I/E/D marks are preserved as curriculum progression. The matrix separately lists course-associated topic and MCQ candidates, while all twelve outcome coverage statuses remain `unmapped`.
- Software oracle tests validate implementations; they are not learner assessments and do not establish learner competence. Learner-evidence status remains `not-traced` for all 27 PRC competencies and all 12 CHED outcomes.

See `competencyKnowledgeAssessmentMatrix`, `chedOutcomeEvidenceMatrix`, and `endToEndEvidenceMatrixSummary` in `docs/prc-mele-tos-structure.json` for the full group-scoped IDs, candidate content IDs, TOS row candidates, direct-link evidence, oracle paths, and explicit gaps.
