import test from "node:test";
import assert from "node:assert/strict";
import { machiningParametersTopic } from "../src/topics/manufacturing/machining/machining_parameters/index.js";
import { checkStep, collectSteps, restate, withSeededRandom } from "./matrix_helpers.js";
import { loadTopics } from "../src/topics/index.js";
test("machining problems preserve independent time, volume and removal-rate oracles", () => {
    const s = machiningParametersTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    const time = s.L_cut / s.v_f, rate = s.v_f * s.d_cut * s.w_cut, volume = s.L_cut * s.d_cut * s.w_cut;
    assert.ok(Math.abs(s.t_m - time) < 1e-10);
    assert.ok(Math.abs(s.MRR - rate) < 1e-12);
    assert.ok(Math.abs(s.V_removed - volume) < 1e-12);
    assert.ok(Math.abs(s.MRR * s.t_m - s.V_removed) < 1e-12);
});
test("machining problems project all length and volume quantities consistently to US units", () => {
    const s = machiningParametersTopic.createSystem({ sys: "US", rng: () => 0.5 });
    assert.equal(s._u.L_cut, "ft");
    assert.equal(s._u.v_f, "ft/s");
    assert.equal(s._u.MRR, "ft^3/s");
    assert.ok(s.t_m > 0 && s.V_removed > 0 && s.MRR > 0);
});
async function assertMixedUnitDerivation(topicId, sys, relationId, targetVar, unitsByToken, seed = 1) {
    const [topic] = await loadTopics([topicId]);
    assert.ok(topic, `Missing loaded topic ${topicId}.`);
    const state = withSeededRandom(seed, () => topic.createSystem({ sys }));
    const step = collectSteps(topic, sys, state, { targetVars: [targetVar] })
        .find(item => item.id === relationId && item.targetVar === targetVar);
    assert.ok(step, `Missing ${relationId} -> ${targetVar} for ${topicId}.`);
    const mixedState = restate(state, step.nodes, unitsByToken, topic.varsDb, sys);
    const result = checkStep({
        step: { ...step, expectedVal: mixedState[targetVar] },
        S: mixedState,
        varsDb: topic.varsDb,
        relations: topic.solverRelations,
        where: `${topicId} ${relationId} -> ${targetVar}`,
        topicTag: topicId,
        validateLatexFn: () => { }
    });
    assert.deepEqual(result.failures, [], `Mixed-unit derivation failed: ${JSON.stringify(result.failures)}`);
}
test("machining mixed-unit removal-rate and removed-volume derivations preserve dimensional correctness", async () => {
    await assertMixedUnitDerivation("manufacturing_machining_parameters", "SI", "eq_mfg_material_removal_rate", "MRR", {
        MRR: "L/h", v_f: "ft/min", d_cut: "in", w_cut: "cm"
    });
    await assertMixedUnitDerivation("manufacturing_machining_parameters", "SI", "eq_mfg_removed_volume", "V_removed", {
        V_removed: "mL", L_cut: "mm", d_cut: "cm", w_cut: "mm"
    });
});
