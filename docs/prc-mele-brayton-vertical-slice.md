# Representative vertical slice: PRC Thermodynamics / Ideal Brayton Cycle

## Trace

1. **PRC/curriculum candidate:** the catalog contains a `thermodynamics` competency in both Mathematics and Power Plant Engineering. The course mappings `thermodynamics-1` and `thermodynamics-2` explicitly list both PRC groups and the same competency ID.
2. **Content crosswalk:** `powerplant_design_brayton_ideal` is a generated topic with primary course `thermodynamics-2` and both PRC group IDs. It is therefore a course-mediated candidate for both group-scoped Thermodynamics entries, not a direct competency mapping.
3. **Runtime registry:** `src/topics/index.js` registers the ID and `loadTopic` resolves the active topic.
4. **Topic implementation:** `index.js` composes `schema.js`, `relations.js`, `system.js`, and `spatial_composition.js`. The schema declares pressure, temperature, mass-flow, specific-work, heat, efficiency, and power dimensions. The relation graph defines pressure, isentropic temperature, work, heat, efficiency, and power equations with SI/US variants.
5. **Spatial representation:** the topic exposes a shared conceptual gas-turbine process schematic with air inlet, compressor, combustor, fuel inlet, turbine, exhaust, common shaft, and net-power output. Its caption explicitly excludes interpretation as a T–s diagram or P&ID.
6. **Existing verification:** `test/powerplant_design_topics_test.js` checks ideal/actual Brayton state inequalities and first-law closure. Those are useful invariants, but they do not independently verify an exact numerical result. The new regression below adds a closed-form analytical oracle.

## Official TOS row candidates (not validated)

| PRC group-scoped competency | Candidate official TOS rows | Status |
|---|---|---|
| Power Plant Engineering — Thermodynamics | 1.3 Thermodynamics; 2.2 Gas Turbine Power Plant | Course-mediated candidate only |
| Mathematics — Thermodynamics | 7.0 Thermodynamics | Group-level candidate only; child rows are cognitive task descriptors, not cycle-specific subtopics |

The same `thermodynamics` competency ID is reused across two PRC groups. All joins must retain `{prcGroupId, competencyId}`. The candidate link comes through `thermodynamics-2` and broad group IDs; it is not a direct competency-specific content crosswalk.

## Assessment and evidence boundary

- The Ideal Brayton generated-problem topic is active and has a closed-form analytical oracle in `test/prc_mele_brayton_vertical_slice_test.js`.
- The catalog has related thermodynamics/gas-turbine MCQ banks, but none is directly linked to `thermodynamics-2`, the Ideal Brayton topic, or a competency-specific TOS row. They remain related bank candidates, not direct coverage.
- The vertical-slice tests validate the topic and oracle; they do not trace learner attempts into longitudinal competency evidence. Learner evidence remains `not-traced`.

## Independent analytical oracle

For the ideal air-standard cycle, let \(\tau=r_p^{(\gamma-1)/\gamma}\). Independently calculate:

- \(T_2=T_1\tau\) and \(T_4=T_3/\tau\).
- \(\eta_{th}=1-1/\tau\).
- \(q_{in}=c_p(T_3-T_2)\), \(w_{net}=\eta_{th}q_{in}\), and \(q_{out}=q_{in}-w_{net}\).
- \(\dot W_{net}=\dot m\,w_{net}\).

The new regression compares these values against the topic system in SI, then verifies dimensionless invariants and absolute-temperature conversion in US. This is an independent analytical oracle, not an external textbook benchmark.

## Remaining boundary

- The same topic is a candidate for two group-scoped Thermodynamics entries because the catalog explicitly cross-lists both courses/groups. This is not proof of detailed TOS subtopic coverage twice.
- The competency ID `thermodynamics` is reused across groups; joins must use `{prcGroupId, competencyId}`.
- The official Power Plant TOS difficulty/cognitive inconsistency remains unresolved.

**Conclusion:** the Brayton topic has a valid runtime, typed schema/relation boundary, deterministic SI/US system, conceptual spatial composition, first-law invariants, and an independent analytical oracle. Its PRC relationship remains course-mediated candidate evidence pending detailed TOS reconciliation.
