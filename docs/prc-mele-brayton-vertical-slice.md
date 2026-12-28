# Representative vertical slice: PRC Power Plant Design / Ideal Brayton Cycle

## Trace

1. **Official TOS relation:** the content is linked by composite identity to PRC Power Plant Engineering — Power Plant Design — TOS group 2.0, subtopic 2.2, *Gas Turbine Power Plant*. This is a reviewed topic-to-subtopic relation, not a claim that the full competency is covered.
2. **Catalog classification:** `powerplant_design_brayton_ideal` has primary course `power-plant-design-renewable-energy`, secondary course `thermodynamics-2`, and only the Power Plant PRC group. The secondary course leaves a separate course-mediated candidate for Power Plant Elements / Thermodynamics 1.3. It no longer appears as Mathematics Thermodynamics content merely because the course mapping crosses groups.
3. **Runtime registry:** `src/topics/index.js` registers the ID and `loadTopic` resolves the active topic.
4. **Topic implementation:** `index.js` composes `schema.js`, `relations.js`, `system.js`, and `spatial_composition.js`. The schema declares pressure, temperature, mass-flow, specific-work, heat, efficiency, and power dimensions. The relation graph defines pressure, isentropic temperature, work, heat, efficiency, and power equations with SI/US variants.
5. **Spatial representation:** the topic exposes a shared conceptual gas-turbine process schematic with air inlet, compressor, combustor, fuel inlet, turbine, exhaust, common shaft, and net-power output. Its caption explicitly excludes interpretation as a T–s diagram or P&ID.
6. **Verification:** `test/powerplant_design_topics_test.js` checks ideal/actual Brayton state inequalities and first-law closure. `test/prc_mele_brayton_vertical_slice_test.js` adds an independent closed-form analytical oracle and checks the catalog-to-TOS reference.

## Official TOS mapping and remaining candidate

| PRC group-scoped competency | Official TOS row | Relation status |
|---|---|---|
| Power Plant Engineering — Power Plant Design | 2.0 Power Plant Design / 2.2 Gas Turbine Power Plant | Reviewed direct topic-to-subtopic link |
| Power Plant Engineering — Thermodynamics | 1.0 Power Plant Elements / 1.3 Thermodynamics | Course-mediated candidate only, via secondary course |
| Mathematics — Thermodynamics | 7.0 Thermodynamics | Not linked to this topic; the course-level cross-group match is reported separately |

The direct reference uses `{ prcGroupId, competencyId }`; the bare competency ID `thermodynamics` is not sufficient to identify a PRC competency. The candidate relation to Power Plant Thermodynamics remains unvalidated and is not merged with the reviewed Power Plant Design subtopic link.

## Assessment and evidence boundary

- The Ideal Brayton generated-problem topic is active and has a closed-form analytical oracle in `test/prc_mele_brayton_vertical_slice_test.js`.
- Related gas-turbine/thermodynamics MCQ banks exist, but none is directly linked to this topic or the Power Plant Design TOS subtopic. They remain course-mediated candidates, not direct assessment coverage.
- The topic-to-subtopic relation does not establish complete coverage of the ten Power Plant Design subtopics.
- Learner evidence remains `not-traced`. The topic and oracle tests do not trace learner attempts into longitudinal competency evidence.

## Independent analytical oracle

For the ideal air-standard cycle, let \(\tau=r_p^{(\gamma-1)/\gamma}\). Independently calculate:

- \(T_2=T_1\tau\) and \(T_4=T_3/\tau\).
- \(\eta_{th}=1-1/\tau\).
- \(q_{in}=c_p(T_3-T_2)\), \(w_{net}=\eta_{th}q_{in}\), and \(q_{out}=q_{in}-w_{net}\).
- \(\dot W_{net}=\dot m\,w_{net}\).

The regression declares a fixed input fixture independently of the returned system object (100 kPa, pressure ratio 8, 300 K inlet, 1400 K turbine inlet, gamma 1.4, cp 1.005 kJ/(kg*ΔK), and 4 kg/s). It independently computes all SI outputs, checks both efficiency identities and first-law closure using q_out = cp(T_4 - T_1), then checks every US output against the canonical unit registry. The test is a fixed-fixture analytical regression, not an external textbook benchmark; unit-conversion correctness remains covered by the unit-registry test suite.

## Remaining boundary

- Only TOS subtopic 2.2 is directly linked; the broader Power Plant Design competency remains partially mapped.
- Power Plant Thermodynamics row 1.3 remains a course-mediated candidate, not a reviewed direct link.
- The Mathematics Thermodynamics course association remains a flagged cross-group candidate and does not classify this Power Plant topic as Mathematics content.
- No direct MCQ bank or learner-evidence trace is established.
- The official Power Plant TOS difficulty/cognitive inconsistency remains unresolved.

**Conclusion:** the Brayton topic has a valid runtime, typed schema/relation boundary, deterministic SI/US system, conceptual spatial composition, first-law invariants, and an independent analytical oracle. One direct topic-to-TOS-subtopic relation is now recorded; full competency coverage, assessment-backed coverage, and learner evidence remain unestablished.
