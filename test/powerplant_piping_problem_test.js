import test from "node:test";
import assert from "node:assert/strict";
import { pipingHydraulicsTopic } from "../src/topics/powerplant_design/piping/piping_hydraulics/index.js";
import { checkStep, collectSteps, restate, withSeededRandom } from "./matrix_helpers.js";
import { loadTopics } from "../src/topics/index.js";
test("power-plant piping problems preserve an independent fixed-input hydraulic oracle",()=>{
 // Independent fixture from the midpoint RNG draw, not values read back from
 // the system under test. The governing forms are Darcy-Weisbach and the
 // Swamee-Jain turbulent Darcy-friction approximation.
 const D=0.2,L=325,Q=0.05,K_total=6,eta_p=0.75;
 const rho=998.2,mu=0.001002,roughness=0.000045,g=9.80665;
 const s=pipingHydraulicsTopic.createSystem({sys:"SI",rng:()=>0.5});
 assert.equal(s.D,D);assert.equal(s.L,L);assert.equal(s.Q,Q);
 assert.equal(s.K_total,K_total);assert.equal(s.eta_p,eta_p);
 assert.equal(s.rho,rho);assert.equal(s.mu,mu);
 assert.equal(s.roughness,roughness);assert.equal(s.g,g);
 const A=Math.PI*D**2/4,V=Q/A,Re=rho*V*D/mu;
 const f_D=0.25/Math.log10(roughness/(3.7*D)+5.74/Re**0.9)**2;
 const major=f_D*(L/D)*V**2/(2*g),minor=K_total*V**2/(2*g);
 const H=major+minor,P=rho*g*Q*H/eta_p;
 assert.ok(Math.abs(s.A-A)<1e-12);assert.ok(Math.abs(s.V-V)<1e-12);
 assert.ok(Math.abs(s.Re-Re)<1e-8);assert.ok(Math.abs(s.f_D-f_D)<1e-12);
 assert.ok(Math.abs(s.h_f-major)<1e-10);assert.ok(Math.abs(s.h_m-minor)<1e-10);
 assert.ok(Math.abs(s.H_total-H)<1e-10);assert.ok(Math.abs(s.P_pump-P)<1e-8);
 assert.ok(Re>4000);assert.equal(s._u.P_pump,"W");
});
test("power-plant piping problems project the same physical case into customary units",()=>{
 const si=pipingHydraulicsTopic.createSystem({sys:"SI",rng:()=>0.5});
 const us=pipingHydraulicsTopic.createSystem({sys:"US",rng:()=>0.5});
 assert.equal(us._u.D,"ft");assert.equal(us._u.Q,"ft^3/s");assert.equal(us._u.P_pump,"hp");
 assert.ok(Math.abs(us.H_total/si.H_total-3.280839895013123)<1e-8);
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
    validateLatexFn: () => {}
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
