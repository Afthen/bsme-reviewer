# Representative vertical slice: PRC Stress Analysis / Strength of Materials

## Trace

1. **PRC/curriculum candidate:** the catalog has `stress-analysis` under Machine Design and `strength-of-materials` under Mathematics. The course mapping `mechanics-deformable-bodies` links both competencies and both PRC groups.
2. **Content crosswalk:** ten generated topic IDs are associated with both broad PRC groups. The crosswalk has no competency-specific IDs, so these are course-mediated candidates, not validated competency coverage.
3. **Runtime registry:** `src/topics/index.js` exposes `loadTopic`; each content ID resolves to a topic module under `src/topics/machine_design/stress/`.
4. **Topic implementation:** each module composes a schema, typed relation definitions, and an SI/US numerical system. Shared stress schema/relation helpers live under `src/topics/machine_design/common/`.
5. **Verification:** `test/mechanical_topics_test.js` loads these topics, validates their relation/schema contracts, and includes SI/US fixed-fixture and source-backed reference cases. Examples include Beer & Johnston, *Mechanics of Materials*, Problem 2.53 for axial/thermal compatibility and Shigley, *Mechanical Engineering Design*, Example 6-2 for fatigue. Static-failure and Mohr-transformation checks now derive expected values from independent fixed inputs rather than from the returned system state; these are analytical fixtures, not external textbook benchmarks.

## Candidate topic set

| Content ID | Topic module |
|---|---|
| `stress_axial_members` | `src/topics/machine_design/stress/axial_members/` |
| `stress_beam_bending_shear` | `src/topics/machine_design/stress/beam_bending_shear/` |
| `stress_combined_loading` | `src/topics/machine_design/stress/combined_loading/` |
| `stress_concentration` | `src/topics/machine_design/stress/concentration/` |
| `stress_fatigue` | `src/topics/machine_design/stress/fatigue/` |
| `stress_shear_and_bearing` | `src/topics/machine_design/stress/shear_and_bearing/` |
| `stress_static_failure` | `src/topics/machine_design/stress/static_failure/` |
| `stress_thermal_stress` | `src/topics/machine_design/stress/thermal_stress/` |
| `stress_torsion` | `src/topics/machine_design/stress/torsion/` |
| `stress_transformation_mohr` | `src/topics/machine_design/stress/transformation_mohr/` |

## Official TOS row candidates (not validated)

The normalized source rows now allow a more precise *candidate* crosswalk. These links remain course-mediated; they do not upgrade either competency to knowledge-backed or assessment-backed.

| Topic | Machine Design row candidates | Mathematics Strength of Materials row candidates |
|---|---|---|
| `stress_axial_members` | 2.1 Simple Stresses; 2.5 Columns and Central Loads | 6.1 Stress and Strain; 6.3 Tensile and Compressive Stresses |
| `stress_beam_bending_shear` | 2.1 Simple Stresses; 2.6 Combined Stresses | 6.2 Torsion and Bending; 6.4 Combine Stresses |
| `stress_combined_loading` | 2.6 Combined Stresses | 6.4 Combine Stresses |
| `stress_concentration` | 2.4 Variable Loads & Stress Concentration | No explicit Mathematics subtopic |
| `stress_fatigue` | 2.4 Variable Loads & Stress Concentration | No explicit Mathematics subtopic |
| `stress_shear_and_bearing` | 2.1 Simple Stresses | 6.1 Stress and Strain; 6.3 Tensile and Compressive Stresses |
| `stress_static_failure` | 2.6 Combined Stresses | 6.4 Combine Stresses |
| `stress_thermal_stress` | 2.1 Simple Stresses; 2.2 Materials and their Properties | 6.1 Stress and Strain; 6.3 Tensile and Compressive Stresses |
| `stress_torsion` | 2.1 Simple Stresses; 2.12 Shafts | 6.2 Torsion and Bending |
| `stress_transformation_mohr` | 2.6 Combined Stresses | 6.4 Combine Stresses |

These are semantic hypotheses. In particular, the TOS does not name thermal stress, fatigue, stress concentration in the Mathematics subject, or Mohr's circle. The direct-shear/bearing topic is **not** mapped to rows 2.7/2.8, which concern bearing equipment. The same ten topic IDs appear under two group-scoped competencies because the course map cross-lists them; they are not double-counted as two validated content sets.

## Assessment and evidence boundary

- Ten generated-problem topic systems are active and are loaded by `test/mechanical_topics_test.js`; selected independent textbook/reference cases exist, including Beer & Johnston Problem 2.53 and Shigley Example 6-2.
- The catalog has **no MCQ bank** crosswalked to the Machine Design PRC group or to the `mechanics-deformable-bodies` course.
- The current trace tests validate topic loading, schemas, relations, SI/US states, and selected oracles. They do not demonstrate complete method-selection assessment or trace generated-problem outcomes into longitudinal learner evidence.
- Therefore the generated-problem path is a functioning assessment candidate, but the PRC competency remains `course-mediated-candidate-ambiguous`, and learner evidence remains `not-traced`.

## What is actually established

- All ten IDs are present in the generated topic registry and have `index.js`, `schema.js`, `relations.js`, and `system.js` source modules.
- The existing mechanical-topic regression suite explicitly loads all ten IDs.
- The test suite checks SI and US states, declared variable units, relation validation, and independent fixed-fixture or source-backed reference values across the ten-topic slice. The fixed analytical fixtures for static failure and Mohr transformation are deliberately distinguished from external textbook examples.
- The `axial_members` system uses SI/US-specific numerical calculations; its schema declares dimensional metadata and the relation module compiles the equations into the topic relation graph.

## What remains unresolved

- `mechanics-deformable-bodies` maps to both `stress-analysis` and `strength-of-materials` across two PRC groups. The same ten topics are therefore candidates for both competencies; this is not independent evidence of coverage twice.
- The official detailed TOS subtopic/item rows have not yet been reconciled to these ten topic IDs.
- `contentCrosswalk` still has zero direct competency links. The candidate relationship is mediated by course IDs and group IDs.
- The parallel `src/curriculum/mesl/courses/strength_of_materials.js` course knowledge catalog is not yet explicitly linked to these ten generated topic modules.
- The learner-evidence persistence path from assessment result to longitudinal competency evidence remains untraced.

**Conclusion:** this is a functioning, tested topic-generation slice with independent numerical checks. It is not yet a validated PRC competency-to-assessment-to-learner-evidence trace.
