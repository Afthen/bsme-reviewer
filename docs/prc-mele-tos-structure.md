# PRC MELE TOS structure and coverage inventory

Source: [PRC Board of Mechanical Engineering Table of Specifications, Board Resolution No. 57, s. 2013](https://www.prc.gov.ph/uploaded/documents/Board%20of%20Mechanical%20Engineering-SB1.pdf). The repository source note records a December 2024 PRC FOI confirmation; reconfirm applicability before a future exam cycle.

## Structure reconciliation

| Exam section | Exam weight | Summary groupings in `docs/curriculum-coverage.md` | Catalog competency entries | Items |
|---|---:|---:|---:|---:|
| Machine Design, Materials and Shop Practice | 30% | 4 | 6 | 100 |
| Power Plant Engineering | 35% | 6 | 13 | 100 |
| Mathematics, Engineering Economics and Basic Economics | 35% | 8 | 8 | 100 |

The catalog declares 27 competency entries across the three exam groups (Machine Design 6, Power Plant 13, Mathematics 8). The human-readable curriculum summary organizes the same sections into 4, 6, and 8 broader groupings. These are different abstraction levels; the inventory does **not** claim they are one-to-one official TOS headings. Detailed official subtopic/item rows still need row-level normalization.

## Section-level cognitive and difficulty totals

| Section | Knowledge | Comprehension | Application | Analysis | Synthesis | Evaluation | Easy | Moderate | Difficult | PDF page |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Machine Design, Materials and Shop Practice | 32 | 31 | 19 | 18 | 0 | 0 | 63 | 19 | 18 | 5 |
| Power Plant Engineering | 13 | 34 | 35 | 14 | 1 | 3 | 54 | 36 | 10 | 9 |
| Mathematics, Engineering Economics and Basic Economics | 28 | 22 | 31 | 19 | 0 | 0 | 50 | 31 | 19 | 10 |

**Important source inconsistency:** the Power Plant PDF footer reports Easy 54, Moderate 36, Difficult 10, while its cognitive-column totals are Knowledge 13, Comprehension 34, Application 35, Analysis 14, Synthesis 1, Evaluation 3. The header grouping would imply 47/35/18, not the printed 54/36/10. Machine Design and Mathematics reconcile; Power Plant does not. Preserve both printed distributions independently and seek authoritative clarification before using difficulty quotas.

Only section-total values are recorded here. Per-subtopic cognitive allocations are not yet normalized.

## Weighting reconciliation

- Machine Design and Power Plant catalog competency entries have no `weightPercentWithinGroup` values.
- Mathematics catalog competency weights are `24/8/14/8/10/14/12/10`, while the human-readable TOS summary item counts are `32/12/15/12/10/9/6/4`. Both distributions sum to 100 but differ; catalog weights are not the official TOS item allocation.

## Current catalog crosswalk

- 66 generated-problem topic rows and 67 MCQ-bank rows (133 total).
- 115 rows link to a broad PRC examination group; 0 link to a specific competency.
- 18 rows are supplemental: 8 foundation banks and 10 external Civil Service Examination banks.
- 68 course-to-licensure rows and 12 CHED program outcomes do not substitute for a competency-level assessment trace.

## Course-to-licensure mapping audit

The separate `curriculumToLicensure` catalog contains **68 rows**. **42** include catalog competency IDs, **26** do not, and the rows reference **21 unique catalog competency IDs**. Five catalog entries have no course mapping: `analytic-geometry`, `tolerances-allowances`, `variable-load-problems`, `internal-combustion-engines`, and `piping-insulation`. Four rows contain multiple PRC group IDs and/or multiple competency IDs, so their pairwise associations remain ambiguous.

These are catalog competency IDs, not verified official TOS subtopic IDs. Course-to-licensure mapping does not establish that a generated topic or MCQ bank covers that competency. The separate 133-row `contentCrosswalk` remains group-only (115 linked, 18 supplemental, zero competency-specific links).

## Competency identity and ambiguous course mappings

The catalog has 27 competency entries but only 26 unique competency IDs. `thermodynamics` is reused in both the Mathematics and Power Plant exam groups. Four course mappings are ambiguous: `mechanics-deformable-bodies`, `thermodynamics-1`, `thermodynamics-2`, and `heat-transfer`.

Use the composite identity `{ prcGroupId, competencyId }`; a bare competency ID is insufficient for joins. The candidate crosswalk uses this composite key, but the catalog schema and downstream course mappings still need a controlled migration.

## Course-mediated content candidates (not validated coverage)

A reproducible join through `curriculumToLicensure` course IDs and `contentCrosswalk.primaryCourseId/secondaryCourseIds` finds 16 of 27 catalog competencies with candidate content associations (137 competency-to-content associations across 115 unique content rows).

| Exam group | Competencies with candidates | Course-mapped but no candidate content | No course mapping | Candidate associations | Unique content rows | Cross-group course matches |
|---|---:|---:|---:|---:|---:|---:|
| Mathematics, Engineering Economics and Basic Engineering Sciences | 5 | 2 | 1 | 32 | 32 | 9 |
| Machine Design, Materials and Shop Practice | 4 | 1 | 1 | 41 | 41 | 0 |
| Power Plant Engineering | 7 | 3 | 3 | 64 | 64 | 0 |
| **Total** | **16** | **6** | **5** | **137** | **115** | **9** |

**Course-mapped but no same-group content candidate:** Kinematics; Chemistry; Physics; Power Plant Elements; Industrial Plant Engineering; Project Feasibility Study.

**No course mapping:** Analytic Geometry; Tolerances and Allowances; Variable Load Problems; Internal Combustion Engines; Piping System and Insulation.

Nine additional course-matched rows cross PRC-group boundaries and are excluded from same-group candidates: eight are explicitly supplemental foundation algebra banks, and one is `powerplant_design_piping_hydraulics`, a Power Plant topic associated through a Fluid Mechanics course. The latter requires review; the former remain supplemental rather than MELE coverage.

Candidate rows remain `not-validated`: course/title association does not prove that a topic's equations, assumptions, independent oracle, question, or evidence actually exercises the competency. Direct competency links in `contentCrosswalk` remain zero.

Machine-readable candidate details are in `courseMediatedCandidateCrosswalk` in the JSON inventory.

### Shared candidate rows and ambiguity

Five candidate-bearing competencies use ambiguous course mappings. Of 137 candidate associations, 22 content rows are each associated with two group-scoped competencies (22 duplicate associations):

- **10 stress rows** are shared between Mathematics `Strength of Materials` and Machine Design `Stress Analysis` through `mechanics-deformable-bodies`.
- **12 thermodynamics rows** are shared between Mathematics and Power Plant `Thermodynamics` through `thermodynamics-1` and `thermodynamics-2`.

These overlaps are not independent coverage evidence and must not be double-counted. Competency-to-subtopic mapping must resolve the shared course rows before any candidate becomes knowledge-backed or assessment-backed.

## CHED program-outcome evidence status

The catalog defines 12 program outcomes. All 12 currently have `coverageStatus: "unmapped"` even though all 12 have course-mapping status `mapped`. Annex II I/E/D marks describe intended curricular progression, not verified knowledge coverage, valid assessment, learner attainment, or outcome achievement.

## Normalized official group and subtopic rows

The machine-readable inventory now includes `officialTosRows` for all three sections: four Machine Design groups with 30 subtopic rows, six Power Plant groups with 46 subtopic rows, and eight Mathematics groups with 44 subtopic-title rows. Group item totals reconcile to 100 in each section. Printed subtopic item allocations are included for Machine Design and Power Plant and sum to their parent group totals. Mathematics subtopic titles are transcribed, but only group-level item totals are asserted because the per-row numeric extraction has not yet been independently normalized.

Every group and subtopic carries its source PDF page. Parent groups spanning multiple pages carry `sourcePages`. `sourceRowLabel` preserves the printed row numbering; normalized `id` values are stable repository keys and are not substituted for the printed label. Repeated source labels (including the repeated Journal and Plane-Surface Bearings row) are preserved rather than deduplicated.

This is a transcription of the published TOS structure, not a competency-to-content mapping. It does not validate any topic, question bank, oracle, or learner evidence against those rows. Cognitive-column allocations remain recorded only at section-total level.

## Guardrail

This is a structure inventory, not a coverage claim. No catalog competency is mapped to an official detailed TOS subtopic, canonical knowledge node, equation, independent numerical oracle, assessment form, or learner-evidence record until that relationship is validated. The PDF parser's per-subtopic numeric output was inconsistent and has intentionally been excluded rather than silently trusted.

Machine-readable source: [`prc-mele-tos-structure.json`](prc-mele-tos-structure.json).
