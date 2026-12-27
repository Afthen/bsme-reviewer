# Representative vertical slice: PRC Stress Analysis / Strength of Materials

## Trace

1. **PRC/curriculum candidate:** the catalog has `stress-analysis` under Machine Design and `strength-of-materials` under Mathematics. The course mapping `mechanics-deformable-bodies` links both competencies and both PRC groups.
2. **Content crosswalk:** ten generated topic IDs are associated with both broad PRC groups. The crosswalk has no competency-specific IDs, so these are course-mediated candidates, not validated competency coverage.
3. **Runtime registry:** `src/topics/index.js` exposes `loadTopic`; each content ID resolves to a topic module under `src/topics/machine_design/stress/`.
4. **Topic implementation:** each module composes a schema, typed relation definitions, and an SI/US numerical system. Shared stress schema/relation helpers live under `src/topics/machine_design/common/`.
5. **Verification:** `test/mechanical_topics_test.js` loads these topics, validates their relation/schema contracts, and includes SI/US and independently calculated reference cases. Examples include Beer & Johnston, *Mechanics of Materials*, Problem 2.53 for axial/thermal compatibility and Shigley, *Mechanical Engineering Design*, Example 6-2 for fatigue.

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

## What is actually established

- All ten IDs are present in the generated topic registry and have `index.js`, `schema.js`, `relations.js`, and `system.js` source modules.
- The existing mechanical-topic regression suite explicitly loads all ten IDs.
- The test suite checks SI and US states, declared variable units, relation validation, and independent reference values for representative stress/thermal/fatigue calculations.
- The `axial_members` system uses SI/US-specific numerical calculations; its schema declares dimensional metadata and the relation module compiles the equations into the topic relation graph.

## What remains unresolved

- `mechanics-deformable-bodies` maps to both `stress-analysis` and `strength-of-materials` across two PRC groups. The same ten topics are therefore candidates for both competencies; this is not independent evidence of coverage twice.
- The official detailed TOS subtopic/item rows have not yet been reconciled to these ten topic IDs.
- `contentCrosswalk` still has zero direct competency links. The candidate relationship is mediated by course IDs and group IDs.
- The parallel `src/curriculum/mesl/courses/strength_of_materials.js` course knowledge catalog is not yet explicitly linked to these ten generated topic modules.
- The learner-evidence persistence path from assessment result to longitudinal competency evidence remains untraced.

**Conclusion:** this is a functioning, tested topic-generation slice with independent numerical checks. It is not yet a validated PRC competency-to-assessment-to-learner-evidence trace.
