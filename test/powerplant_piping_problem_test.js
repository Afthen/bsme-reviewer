import test from "node:test";
import assert from "node:assert/strict";
import { pipingHydraulicsTopic } from "../src/topics/powerplant_design/piping/piping_hydraulics/index.js";
import { checkStep, collectSteps, restate, withSeededRandom } from "./matrix_helpers.js";
import { loadTopics } from "../src/topics/index.js";
test("power-plant piping problems preserve independent hydraulic ground truth", () => {
    const s = pipingHydraulicsTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    const A = Math.PI * s.D ** 2 / 4, V = s.Q / A, Re = s.rho * V * s.D / s.mu;
    const f = 0.25 / Math.log10(s.roughness / (3.7 * s.D) + 5.74 / Re ** 0.9) ** 2;
    const major = f * (s.L / s.D) * V ** 2 / (2 * s.g), minor = s.K_total * V ** 2 / (2 * s.g);
    const H = major + minor, P = s.rho * s.g * s.Q * H / s.eta_p;
    assert.ok(Math.abs(s.A - A) < 1e-12);
    assert.ok(Math.abs(s.V - V) < 1e-12);
    assert.ok(Math.abs(s.Re - Re) < 1e-8);
    assert.ok(Math.abs(s.f_D - f) < 1e-12);
    assert.ok(Math.abs(s.h_f - major) < 1e-10);
    assert.ok(Math.abs(s.h_m - minor) < 1e-10);
    assert.ok(Math.abs(s.H_total - H) < 1e-10);
    assert.ok(Math.abs(s.P_pump - P) < 1e-8);
    assert.ok(s.Re > 4000);
    assert.equal(s._u.P_pump, "W");
});
test("power-plant piping problems project the same physical case into customary units", () => {
    const si = pipingHydraulicsTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    const us = pipingHydraulicsTopic.createSystem({ sys: "US", rng: () => 0.5 });
    assert.equal(us._u.D, "ft");
    assert.equal(us._u.Q, "ft^3/s");
    assert.equal(us._u.P_pump, "hp");
    assert.ok(Math.abs(us.H_total / si.H_total - 3.280839895013123) < 1e-8);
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
test("piping mixed-unit velocity and Reynolds derivations preserve dimensional correctness", async () => {
    await assertMixedUnitDerivation("powerplant_design_piping_hydraulics", "SI", "eq_pp_pipe_velocity", "V", {
        V: "m/min", Q: "gpm", A: "mm^2"
    });
    await assertMixedUnitDerivation("powerplant_design_piping_hydraulics", "SI", "eq_pp_pipe_reynolds", "Re", {
        Re: "dimless", rho: "lb_m/ft^3", V: "m/min", D: "in", mu: "cP"
    });
});
test("US pump-power derivation converts coherent foot-pound force per second to horsepower", async () => {
    await assertMixedUnitDerivation("powerplant_design_piping_hydraulics", "US", "eq_pp_pipe_pump_power", "P_pump", {
        P_pump: "hp", rho: "kg/m^3", g: "m/s^2", Q: "L/h", H_total: "m", eta_p: "dimless"
    });
});
