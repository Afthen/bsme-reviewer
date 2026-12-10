/**
 * Independent formula, physical-domain, generation, and hierarchy regressions
 * across Machine Design topics.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "../src/topics/index.js";
import { validateTopic } from "./validator.js";
import { generateProblem } from "../src/core/problem_gen.js";
import { validatePhysicalState, validateTopicConstraints } from "../src/core/physical_constraints.js";
import { evaluatePhysicalAST, convertUnitValue } from "../src/cas/units/index.js";
import { parseMathAST } from "../src/cas/ast.js";
import { withSeededRandom } from "./matrix_helpers.js";
import { lookupLewisFormFactor, minimumFullDepthPinionTeeth } from "../src/topics/machine_design/common/gear_form_factors.js";


const TOPIC_PATHS = {
  bevel_gears: [],
  keys_shaft_keys: ["Keys"],
  threaded_bolted_joints_preload: ["Threaded Members", "Bolted Joints"],
  threaded_power_screws_square: ["Threaded Members", "Power Screws"],
  springs_cantilever_leaf: ["Springs"],
  springs_helical_coil: ["Springs"],
  springs_period_frequency: ["Springs"],
  springs_parallel: ["Springs", "Systems"],
  springs_series: ["Springs", "Systems"]
};

function close(actual, expected, label, rel = 1e-9) {
  assert.ok(Number.isFinite(actual), label + " must be finite");
  assert.ok(Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * rel,
    label + ": expected " + expected + ", received " + actual);
}

test("Mechanical Keys, Threaded Members, and Springs use folder-derived recursive paths", () => {
  for (const [id, expectedPath] of Object.entries(TOPIC_PATHS)) {
    const entry = TOPIC_MANIFEST.find(item => item.id === id);
    assert.ok(entry, "Missing generated manifest entry " + id);
    assert.equal(entry.subject, "Machine Design");
    assert.deepEqual(entry.categoryPath, expectedPath, id + " taxonomy");
    assert.equal(entry.category, expectedPath[0] ?? null);
  }
});

test("New topic schemas, SI/US ground truth, and relation graphs validate", async () => {
  for (const id of [
    "bevel_gears",
    "keys_shaft_keys",
    "threaded_power_screws_square",
    "threaded_bolted_joints_preload",
    "springs_cantilever_leaf"
  ]) {
    const topic = await loadTopic(id);
    assert.ok(topic, "Topic must load: " + id);
    const report = validateTopic(topic);
    assert.deepEqual(report.errors, [], id + " validation errors");
    for (const sys of ["SI", "US"]) {
      const state = topic.createSystem({ sys });
      for (const [key, meta] of Object.entries(topic.varsDb)) {
        if (meta.isAbstract) continue;
        assert.ok(Number.isFinite(state[key]), id + "[" + sys + "]." + key + " must be numeric");
        assert.ok(state._u[key], id + "[" + sys + "]._u." + key + " must be declared");
      }
    }
  }
});

test("Shaft-key shear, bearing, and torque capacities match independent arithmetic", async () => {
  const topic = await loadTopic("keys_shaft_keys");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const forceLengthScale = sys === "SI" ? 1000 : 1;
    close(s.F_t, (2 * s.T * forceLengthScale) / s.d_s, sys + " tangential load");
    close(s.tau_k, s.F_t / (s.b * s.L_k), sys + " key shear stress");
    close(s.sigma_c, (2 * s.F_t) / (s.h * s.L_k), sys + " key bearing stress");
    close(s.tau_allow, s.S_sy / s.n_d, sys + " allowable shear stress");
    close(s.sigma_allow, s.S_y / s.n_d, sys + " allowable bearing stress");
    close(
      s.T_shear,
      sys === "SI"
        ? (s.tau_allow * s.b * s.L_k * s.d_s) / 2 / 1000
        : (s.tau_allow * s.b * s.L_k * s.d_s) / 2,
      sys + " shear torque capacity"
    );
    close(
      s.T_crush,
      sys === "SI"
        ? (s.sigma_allow * s.h * s.L_k * s.d_s) / 4 / 1000
        : (s.sigma_allow * s.h * s.L_k * s.d_s) / 4,
      sys + " bearing torque capacity"
    );
    close(s.L_shear, s.F_t / (s.tau_allow * s.b), sys + " required shear length");
    close(s.L_crush, (2 * s.F_t) / (s.sigma_allow * s.h), sys + " required bearing length");
  }
});

test("Square-thread power screw raising/lowering, efficiency, and self-locking are consistent", async () => {
  const topic = await loadTopic("threaded_power_screws_square");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const dScale = sys === "SI" ? 1000 : 1;
    close(s.phi_f, Math.atan(s.mu) * 180 / Math.PI, sys + " friction angle");
    close(s.alpha_raise, s.lambda + s.phi_f, sys + " raising resultant angle");
    close(s.alpha_lower, s.phi_f - s.lambda, sys + " lowering resultant angle");
    close(
      s.T_raise,
      (s.W * (s.d_m / dScale) / 2) * Math.tan(s.alpha_raise * Math.PI / 180),
      sys + " raising torque"
    );
    close(
      s.T_lower,
      (s.W * (s.d_m / dScale) / 2) * Math.tan(s.alpha_lower * Math.PI / 180),
      sys + " lowering torque"
    );
    close(
      s.eta,
      (s.W * (s.lead / dScale)) / (2 * Math.PI * s.T_raise),
      sys + " screw efficiency"
    );
    close(s.m_lock, s.mu - Math.tan(s.lambda * Math.PI / 180), sys + " self-locking margin");
    assert.ok(s.m_lock > 0, sys + " illustrative screw must be self-locking");
    assert.ok(s.T_lower > 0, sys + " lowering torque must be positive for self-locking case");
  }
});

test("Preloaded bolted joint load sharing, separation, and proof checks are consistent", async () => {
  const topic = await loadTopic("threaded_bolted_joints_preload");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    close(s.C, s.k_b / (s.k_b + s.k_m), sys + " joint stiffness constant");
    close(s.F_b, s.F_i + s.C * s.P, sys + " bolt load");
    close(s.F_m, s.F_i - (1 - s.C) * s.P, sys + " remaining clamp load");
    close(s.P_sep, s.F_i / (1 - s.C), sys + " separation load");
    close(s.F_p, s.S_p * s.A_t, sys + " proof load");
    close(s.sigma_b, s.F_b / s.A_t, sys + " bolt tensile stress");
    close(s.n_p, s.F_p / s.F_b, sys + " proof factor");
    close(s.n_sep, s.P_sep / s.P, sys + " separation factor");
    assert.ok(s.F_m > 0, sys + " illustrative joint remains clamped");
    assert.ok(s.F_b < s.F_p, sys + " illustrative bolt remains below proof load");
  }
});

test("Leaf springs add beam section mechanics without disturbing the lecture baseline", async () => {
  const topic = await loadTopic("springs_cantilever_leaf");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const momentScale = sys === "SI" ? 1000 : 1;
    close(s.M, (s.F * s.L) / momentScale, sys + " root bending moment");
    close(s.I, (s.n_leaves * s.b * s.t ** 3) / 12, sys + " second moment of area");
    close(s.Z, s.I / (s.t / 2), sys + " section modulus");
    close(s.S, (s.M * momentScale) / s.Z, sys + " bending stress from section modulus");
    close(
      s.SPE,
      sys === "SI" ? (0.5 * s.F * s.delta) / 1000 : 0.5 * s.F * s.delta,
      sys + " spring strain energy"
    );
    close(s.k, s.F / s.delta, sys + " lecture spring rate");
  }
  const relationIds = new Set(topic.solverRelations.map(relation => relation.id));
  for (const id of [
    "eq_base_spring_rate",
    "eq_base_spring_energy_f_delta",
    "eq_cantilever_leaf_moment",
    "eq_cantilever_leaf_second_moment",
    "eq_cantilever_leaf_section_modulus",
    "eq_cantilever_leaf_stress_from_section"
  ]) assert.ok(relationIds.has(id), "Leaf spring relation missing: " + id);
  assert.equal(relationIds.has("eq_cantilever_leaf_rate"), false,
    "Leaf spring should reuse the shared spring-rate law rather than duplicate it");
});

test("Helical coil graph retains the core design coverage and systems remain variadic", async () => {
  const helical = await loadTopic("springs_helical_coil");
  const helicalIds = new Set(helical.solverRelations.map(relation => relation.id));
  for (const id of [
    "eq_spring_index",
    "eq_spring_wahl_factor",
    "eq_spring_bergstrasser",
    "eq_spring_stress_dm",
    "eq_spring_deflection_dm",
    "eq_spring_fl_solid",
    "eq_base_spring_energy_f_delta"
  ]) assert.ok(helicalIds.has(id), "Helical-coil core relation missing: " + id);

  for (const [id, instantiateKey, expectedDirection] of [
    ["springs_series", "eq_spring_series_stiffness", "series"],
    ["springs_parallel", "eq_spring_parallel_stiffness", "parallel"]
  ]) {
    const topic = await loadTopic(id);
    assert.ok(topic.instantiate, id + " must retain its variadic instantiation API");
    for (const count of [2, 3, 4]) {
      const variant = topic.instantiate(count);
      const relations = new Map(variant.equations.map(relation => [relation.id, relation]));
      assert.ok(relations.has(instantiateKey), id + " " + expectedDirection + " relation at n=" + count);
      const system = variant.createSystem({ sys: "SI" });
      assert.equal(system.sys, "SI");
      for (const key of Object.keys(variant.varsDb)) {
        if (variant.varsDb[key].isAbstract) continue;
        assert.ok(Number.isFinite(system[key]), id + "[" + count + "]." + key + " must be numeric");
        assert.ok(system._u[key], id + "[" + count + "]._u." + key + " must be declared");
      }
    }
  }
});


test("Straight bevel gear geometry, force components, and cone schematic satisfy independent checks", async () => {
  const topic = await loadTopic("bevel_gears");
  assert.ok(topic, "Bevel gear topic must be registered");
  const { createBevelGearSpatialView } = await import("../src/topics/machine_design/bevel_gears/diagram.js");
  for (const sys of ["SI", "US"]) {
    const s = withSeededRandom(8675309, () => topic.createSystem({ sys }));
    const angle1 = s.delta1 * Math.PI / 180;
    const angle2 = s.delta2 * Math.PI / 180;
    close(s.VR, s.T_2 / s.T_1, sys + " teeth ratio");
    close(s.delta1, Math.atan(s.T_1 / s.T_2) * 180 / Math.PI, sys + " pinion cone angle");
    close(s.delta2, 90 - s.delta1, sys + " gear cone angle");
    close(s.delta1 + s.delta2, 90, sys + " shaft-angle closure");
    close(s.D_P1, sys === "SI" ? s.m * s.T_1 : s.T_1 / s.P_d, sys + " pinion pitch diameter");
    close(s.D_P2, sys === "SI" ? s.m * s.T_2 : s.T_2 / s.P_d, sys + " gear pitch diameter");
    close(s.R, s.D_P1 / (2 * Math.sin(angle1)), sys + " cone distance from pinion");
    close(s.R, s.D_P2 / (2 * Math.sin(angle2)), sys + " cone distance from gear");
    const meanPinion = s.D_P1 - s.b * Math.sin(angle1);
    const meanGear = s.D_P2 - s.b * Math.sin(angle2);
    close(s.D_m1, sys === "SI" ? convertUnitValue(meanPinion, "mm", "m") : meanPinion, sys + " mean pinion diameter");
    close(s.D_m2, sys === "SI" ? convertUnitValue(meanGear, "mm", "m") : meanGear, sys + " mean gear diameter");
    assert.equal(s._u.D_m1, sys === "SI" ? "m" : "in", sys + " torque-compatible mean pinion diameter unit");
    close(s.W_t, 2 * s.M_t / s.D_m1, sys + " tangential load");
    close(s.W_r, s.W_t * Math.tan(s.phi * Math.PI / 180) * Math.cos(angle1), sys + " radial load");
    close(s.W_a, s.W_t * Math.tan(s.phi * Math.PI / 180) * Math.sin(angle1), sys + " axial thrust");
    assert.ok(s.b <= s.R / 3, sys + " face width must remain within the cone-distance guideline");
    const maxModuleWidth = sys === "SI" ? 8 * s.m : convertUnitValue(8 * s.m, "mm", "in");
    assert.ok(s.b <= maxModuleWidth, sys + " face width must remain within the module guideline");
    const view = createBevelGearSpatialView(s);
    assert.equal(view.projection.id, "straight-bevel-gear-pitch-cones-projection");
    assert.ok(view.projection.nodes.some(node => node.id === "face-width"));
  }
});

test("Straight bevel gear equations reproduce an independent fixed right-angle design oracle", async () => {
  const topic = await loadTopic("bevel_gears");
  const state = {
    sys: "SI",
    T_1: 20, T_2: 60, m: 3, Sigma: 90, phi: 20, M_t: 100,
    _u: {
      T_1: "teeth", T_2: "teeth", m: "mm", Sigma: "deg", phi: "deg",
      M_t: "N*m", delta1: "deg", delta2: "deg",
      D_P1: "mm", D_P2: "mm", R: "mm", b: "mm",
      D_m1: "m", D_m2: "m", W_t: "N", W_r: "N", W_a: "N"
    }
  };
  const evaluate = (id, target) => {
    const relation = topic.equations.find(item => item.id === id);
    assert.ok(relation, "missing bevel relation " + id);
    const rhs = relation.baseFormula.slice(relation.baseFormula.indexOf("=") + 1).trim();
    const result = evaluatePhysicalAST(
      parseMathAST(rhs), state, target, topic.varsDb, relation.requiredUnits
    );
    assert.ok(Number.isFinite(result.value), id + " must evaluate finitely");
    state[target] = result.value;
    return result.value;
  };

  close(evaluate("eq_bevel_pitch_angle_1", "delta1"), 18.43494882292201, "independent pinion cone angle");
  close(evaluate("eq_bevel_pitch_angle_2", "delta2"), 71.56505117707799, "independent gear cone angle");
  close(evaluate("eq_bevel_pitch_diameter_1", "D_P1"), 60, "independent pinion outer pitch diameter");
  close(evaluate("eq_bevel_pitch_diameter_2", "D_P2"), 180, "independent gear outer pitch diameter");
  close(evaluate("eq_bevel_cone_distance_1", "R"), 94.86832980505137, "independent outer cone distance");
  state.b = Math.min(state.R / 4, 8 * state.m);
  close(state.b, 23.717082451262844, "project conservative face-width bound");
  state._u.D_m1 = "m";
  state._u.D_m2 = "m";
  close(evaluate("eq_bevel_mean_diameter_1", "D_m1"), 0.0525, "independent mean pinion pitch diameter");
  close(evaluate("eq_bevel_mean_diameter_2", "D_m2"), 0.1575, "independent mean gear pitch diameter");

  // Independent torque balance: W_t = 2 M_t / D_m1.
  state.W_t = 2 * state.M_t / state.D_m1;
  close(state.W_t, 3809.5238095238096, "independent tangential tooth load");
  close(evaluate("eq_bevel_tangential_load", "M_t"), 100, "torque reconstructed from tangential load");
  close(evaluate("eq_bevel_radial_load", "W_r"), 1315.399932327158, "independent radial tooth load");
  close(evaluate("eq_bevel_axial_load", "W_a"), 438.46664410905265, "independent axial thrust");
});

test("Straight bevel gear oracle preserves the same physical design in US units", async () => {
  const topic = await loadTopic("bevel_gears");
  const state = {
    sys: "US",
    T_1: 20, T_2: 60,
    P_d: convertUnitValue(1 / 3, "teeth/mm", "teeth/in"),
    Sigma: 90, phi: 20,
    M_t: convertUnitValue(100, "N*m", "lb-in"),
    _u: {
      T_1: "teeth", T_2: "teeth", P_d: "teeth/in",
      Sigma: "deg", phi: "deg", M_t: "lb-in",
      delta1: "deg", delta2: "deg", D_P1: "in", D_P2: "in",
      R: "in", b: "in", D_m1: "in", D_m2: "in",
      W_t: "lb", W_r: "lb", W_a: "lb"
    }
  };
  const evaluate = (id, target) => {
    const relation = topic.equations.find(item => item.id === id);
    assert.ok(relation, "missing bevel relation " + id);
    const active = relation.variants?.US || relation;
    const rhs = active.baseFormula.slice(active.baseFormula.indexOf("=") + 1).trim();
    const result = evaluatePhysicalAST(
      parseMathAST(rhs), state, target, topic.varsDb, active.requiredUnits || relation.requiredUnits
    );
    assert.ok(Number.isFinite(result.value), id + " US must evaluate finitely");
    state[target] = result.value;
    return result.value;
  };

  close(evaluate("eq_bevel_pitch_angle_1", "delta1"), 18.43494882292201, "US pinion cone angle");
  close(evaluate("eq_bevel_pitch_angle_2", "delta2"), 71.56505117707799, "US gear cone angle");
  close(convertUnitValue(evaluate("eq_bevel_pitch_diameter_1", "D_P1"), "in", "mm"), 60, "US pinion diameter in SI");
  close(convertUnitValue(evaluate("eq_bevel_pitch_diameter_2", "D_P2"), "in", "mm"), 180, "US gear diameter in SI");
  close(convertUnitValue(evaluate("eq_bevel_cone_distance_1", "R"), "in", "mm"), 94.86832980505137, "US cone distance in SI");
  state.b = Math.min(state.R / 4, convertUnitValue(24, "mm", "in"));
  close(convertUnitValue(state.b, "in", "mm"), 23.717082451262844, "US conservative face-width bound in SI");
  close(convertUnitValue(evaluate("eq_bevel_mean_diameter_1", "D_m1"), "in", "m"), 0.0525, "US mean pinion diameter in SI");
  close(convertUnitValue(evaluate("eq_bevel_mean_diameter_2", "D_m2"), "in", "m"), 0.1575, "US mean gear diameter in SI");

  state.W_t = 2 * state.M_t / state.D_m1;
  close(convertUnitValue(state.W_t, "lb", "N"), 3809.5238095238096, "US tangential load in SI");
  close(convertUnitValue(evaluate("eq_bevel_tangential_load", "M_t"), "lb-in", "N*m"), 100, "US torque reconstruction in SI");
  close(convertUnitValue(evaluate("eq_bevel_radial_load", "W_r"), "lb", "N"), 1315.399932327158, "US radial load in SI");
  close(convertUnitValue(evaluate("eq_bevel_axial_load", "W_a"), "lb", "N"), 438.46664410905265, "US axial thrust in SI");
});

test("Every Machine Design topic generates physically valid, equation-consistent SI, US, and mixed problems", async () => {
  const machineDesign = TOPIC_MANIFEST.filter(entry => entry.subject === "Machine Design");
  assert.ok(machineDesign.length > 0, "Machine Design must expose registered leaf topics");

  for (const entry of machineDesign) {
    const topic = await loadTopic(entry.id);
    assert.ok(topic, `Missing Machine Design topic ${entry.id}`);

    for (const mode of ["SI", "US", "MIXED"]) {
      for (const seed of [31415, 27182]) {
        const problem = withSeededRandom(seed, () =>
          generateProblem(topic, () => 0.5, { mode })
        );
        const label = `${entry.id} ${mode} seed=${seed}`;

        assert.ok(problem.solution.length > 0, `${label} must produce a solvable problem`);
        assert.ok(problem.givens.length > 0, `${label} must expose givens`);
        validatePhysicalState(problem.system, problem.varsDb, problem.givens);
        validateTopicConstraints(problem.system, topic, problem.varsDb);

        const produced = new Set(problem.solution.map(step => step.targetVar));
        for (const given of problem.givens) {
          assert.ok(!produced.has(given), `${label}: given ${given} is also a derived answer`);
          assert.ok(Number.isFinite(problem.system[given]), `${label}: given ${given} must be finite`);
        }

        for (const step of problem.solution) {
          const { value } = evaluatePhysicalAST(
            parseMathAST(step.rhsExpr),
            problem.system,
            step.targetVar,
            problem.varsDb,
            step.requiredUnits
          );
          const relativeError = Math.abs(value - step.expectedVal) / (Math.abs(step.expectedVal) || 1);
          assert.ok(
            Number.isFinite(value) && relativeError <= 1e-3,
            `${label}: ${step.targetVar} equation mismatch; expected ${step.expectedVal}, got ${value}`
          );
          assert.equal(
            problem.system[step.targetVar],
            step.expectedVal,
            `${label}: solved ${step.targetVar} must match independent ground truth`
          );
        }
      }
    }
  }
});


test("Spur and helical Buckingham dynamic-load factors use force-per-length units", async () => {
  for (const [id, expectedUnits] of [
    ["spur_gears", { SI: "N/mm", US: "lb_f/in" }],
    ["helical_gears", { SI: "N/mm", US: "lb_f/in" }]
  ]) {
    const topic = await loadTopic(id);
    assert.equal(topic.varsDb.C_d.dimension, "Spring Rate / Stiffness");
    assert.equal(topic.varsDb.C_d.unit, "N/mm");

    for (const sys of ["SI", "US"]) {
      const s = topic.createSystem({ sys });
      assert.equal(s._u.C_d, expectedUnits[sys], id + " " + sys + " deformation-factor unit");
      const psi = sys === "SI" || id === "helical_gears"
        ? s.psi
        : null;
      const angle = id === "helical_gears"
        ? (psi * Math.PI) / 180
        : null;
      const k = sys === "SI" ? 21 : 0.05;
      const b = s.b;
      const factor = b * s.C_d * (id === "helical_gears" ? Math.cos(angle) ** 2 : 1);
      const numerator = k * s.V_m * (s.W_t + factor) *
        (id === "helical_gears" ? Math.cos(angle) : 1);
      const denominator = k * s.V_m + Math.sqrt(s.W_t + factor);
      const expected = s.W_t + numerator / denominator;
      close(s.F_D, expected, id + " " + sys + " Buckingham dynamic load");
    }
  }
});


test("Lewis form factors use pressure angle and helical formative teeth", async () => {
  // Reference values from the 14.5° / 20° Lewis tables.
  close(lookupLewisFormFactor(14.5, 16), 0.255, "14.5° Lewis Y at 16 teeth");
  close(lookupLewisFormFactor(14.5, 20), 0.283, "14.5° Lewis Y at 20 teeth");
  close(lookupLewisFormFactor(20, 16), 0.295, "20° Lewis Y at 16 teeth");
  close(lookupLewisFormFactor(20, 20), 0.320, "20° Lewis Y at 20 teeth");
  assert.equal(minimumFullDepthPinionTeeth(20), 18);
  assert.equal(minimumFullDepthPinionTeeth(14.5), 32);

  // Interpolation is an explicit approximation between finite source rows.
  // The source's separate RACK row is not continuous with the last finite-N
  // value; preserve that distinction rather than smoothing it away.
  close(lookupLewisFormFactor(14.5, 21), 0.2875, "14.5° midpoint interpolation 20–22");
  close(lookupLewisFormFactor(20, 21), 0.325, "20° midpoint interpolation 20–22");
  close(lookupLewisFormFactor(14.5, 300), 0.382, "14.5° finite 300-tooth source row");
  close(lookupLewisFormFactor(20, 300), 0.471, "20° finite 300-tooth source row");
  close(lookupLewisFormFactor(14.5, 300.001), 0.390, "14.5° separate rack-limit row");
  close(lookupLewisFormFactor(20, 300.001), 0.484, "20° separate rack-limit row");
  assert.throws(() => lookupLewisFormFactor(25, 20), RangeError);
  assert.throws(() => lookupLewisFormFactor(20, 15), RangeError);
  assert.throws(() => minimumFullDepthPinionTeeth(0), RangeError);
  assert.throws(() => minimumFullDepthPinionTeeth(90), RangeError);

  for (const [id, pressureAngleKey] of [
    ["spur_gears", "phi"],
    ["helical_gears", "phi_n"]
  ]) {
    const topic = await loadTopic(id);
    for (const seed of Array.from({ length: 48 }, (_, index) => 1000 + index)) {
      const system = withSeededRandom(seed, () => topic.createSystem({ sys: "SI" }));
      const formativeTeeth = id === "helical_gears" ? system.T_v : system.T_1;
      assert.ok(
        formativeTeeth >= minimumFullDepthPinionTeeth(system[pressureAngleKey]),
        `${id} seed=${seed} must avoid standard full-depth pinion undercut`
      );
      close(
        system.Y,
        lookupLewisFormFactor(system[pressureAngleKey], formativeTeeth),
        `${id} seed=${seed} Lewis factor`
      );
    }
  }
});


test("Static failure theories independently reproduce the selected fourth-quadrant criteria", async () => {
  const topic = await loadTopic("stress_static_failure");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const tauMax = (s.sigma_1 - s.sigma_2) / 2;
    const sigmaVm = Math.sqrt(s.sigma_1 ** 2 - s.sigma_1 * s.sigma_2 + s.sigma_2 ** 2);
    const sigmaSV = s.nu * s.sigma_1 - s.sigma_2;
    const sigmaBH = Math.sqrt(
      s.sigma_1 ** 2 - 2 * s.nu * s.sigma_1 * s.sigma_2 + s.sigma_2 ** 2
    );
    close(s.tau_max, tauMax, sys + " Tresca maximum shear");
    close(s.n_MSS, s.S_y / (2 * tauMax), sys + " Tresca safety factor");
    close(s.sigma_vm, sigmaVm, sys + " plane-stress von Mises equivalent");
    close(s.n_DE, s.S_y / sigmaVm, sys + " von Mises safety factor");
    close(s.sigma_SV, sigmaSV, sys + " governing absolute principal-strain equivalent");
    close(s.sigma_BH, sigmaBH, sys + " Beltrami-Haigh equivalent stress");
    close(s.n_BH, s.S_y / sigmaBH, sys + " Beltrami-Haigh safety factor");
    close(s.n_MPS, s.S_ut / s.sigma_1, sys + " Rankine tensile safety factor");
    close(s.n_CM, 1 / (s.sigma_1 / s.S_ut - s.sigma_2 / s.S_uc), sys + " Coulomb-Mohr safety factor");
    close(s.n_MM, 1 / (s.sigma_1 / s.S_ut - (s.sigma_1 + s.sigma_2) / s.S_uc), sys + " modified-Mohr second branch");
    close(s.A_req, (sys === "SI" ? convertUnitValue(s.F, "kN", "N") : s.F) / s.sigma_allow,
      sys + " required area");
  }
});

test("Fatigue criteria independently reproduce Marin, Basquin, and mean-stress safety factors", async () => {
  const topic = await loadTopic("stress_fatigue");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const Kf = 1 + s.q * (s.K_t - 1);
    const sigmaA = Kf * s.sigma_a0;
    const sigmaM = Kf * s.sigma_m0;
    const SePrime = 0.5 * s.S_ut;
    const Se = s.k_a * s.k_b * s.k_c * s.k_d * s.k_e * s.k_f_misc * SePrime;
    const basquinA = (s.f_fat * s.S_ut) ** 2 / Se;
    const basquinB = -Math.log((s.f_fat * s.S_ut) / Se) / (3 * Math.log(10));
    const gerberA = sigmaA / Se;
    const gerberB = (sigmaM / s.S_ut) ** 2;
    const gerberN = (-gerberA + Math.sqrt(gerberA ** 2 + 4 * gerberB)) / (2 * gerberB);

    close(s.K_f, Kf, sys + " fatigue notch factor");
    close(s.sigma_a, sigmaA, sys + " local alternating stress");
    close(s.sigma_m, sigmaM, sys + " local mean stress");
    close(s.S_ep, SePrime, sys + " uncorrected endurance limit");
    close(s.S_e, Se, sys + " Marin endurance limit");
    close(s.a_f, basquinA, sys + " Basquin coefficient");
    close(s.b_f, basquinB, sys + " Basquin exponent");
    close(s.S_f, basquinA * s.N_c ** basquinB, sys + " finite-life fatigue strength");
    close(s.n_G, 1 / (sigmaA / Se + sigmaM / s.S_ut), sys + " Goodman factor");
    close(s.n_S, 1 / (sigmaA / Se + sigmaM / s.S_y), sys + " Soderberg factor");
    close(s.n_AE, 1 / Math.hypot(sigmaA / Se, sigmaM / s.S_y), sys + " ASME elliptic factor");
    close(s.n_Gb, gerberN, sys + " Gerber factor");
    close(s.n_y, s.S_y / (sigmaA + sigmaM), sys + " Langer first-cycle yield factor");
  }
});

test("Mohr-circle transformation independently reproduces 2D and 3D stress invariants", async () => {
  const topic = await loadTopic("stress_transformation_mohr");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const average = (s.sigma_x + s.sigma_y) / 2;
    const halfDifference = (s.sigma_x - s.sigma_y) / 2;
    const radius = Math.hypot(halfDifference, s.tau_xy);
    const theta2 = convertUnitValue(2 * s.theta, "°", "rad");
    const sigma1 = average + radius;
    const sigma2 = average - radius;
    const vm3d = Math.sqrt(
      ((sigma1 - sigma2) ** 2 + (sigma2 - s.sigma_3) ** 2 + (s.sigma_3 - sigma1) ** 2) / 2
    );
    close(s.sigma_avg, average, sys + " Mohr center");
    close(s.sigma_diff, halfDifference, sys + " Mohr half-difference");
    close(s.R_c, radius, sys + " Mohr radius");
    close(s.sigma_1, sigma1, sys + " major principal stress");
    close(s.sigma_2, sigma2, sys + " minor principal stress");
    close(s.tau_max_in, radius, sys + " maximum in-plane shear");
    close(s.sigma_xp, average + halfDifference * Math.cos(theta2) + s.tau_xy * Math.sin(theta2),
      sys + " transformed normal stress");
    close(s.sigma_yp, average - halfDifference * Math.cos(theta2) - s.tau_xy * Math.sin(theta2),
      sys + " transformed orthogonal normal stress");
    close(s.tau_xyp, -halfDifference * Math.sin(theta2) + s.tau_xy * Math.cos(theta2),
      sys + " transformed shear stress");
    close(s.sigma_m3d, (sigma1 + sigma2 + s.sigma_3) / 3, sys + " 3D hydrostatic mean");
    close(s.sigma_vm3d, vm3d, sys + " 3D von Mises stress");
    const E = sys === "SI" ? convertUnitValue(s.E, "GPa", "MPa") : s.E;
    close(s.eps_1, (sigma1 - s.nu * (sigma2 + s.sigma_3)) / E, sys + " 3D principal strain");
  }
});

test("Combined axial, bending, and torsion stresses independently reproduce section mechanics", async () => {
  const topic = await loadTopic("stress_combined_loading");
  for (const sys of ["SI", "US"]) {
    const s = topic.createSystem({ sys });
    const d = s.d;
    const A = Math.PI * d ** 2 / 4;
    const c = d / 2;
    const I = Math.PI * d ** 4 / 64;
    const Z = I / c;
    const J = Math.PI * d ** 4 / 32;
    const Zp = Math.PI * d ** 3 / 16;
    const P = sys === "SI" ? convertUnitValue(s.P, "kN", "N") : s.P;
    const V = sys === "SI" ? convertUnitValue(s.V, "kN", "N") : s.V;
    const M = sys === "SI" ? convertUnitValue(s.M, "N-m", "N-mm") : s.M;
    const T = sys === "SI" ? convertUnitValue(s.T, "N-m", "N-mm") : s.T;
    const toDisplayedStress = value => sys === "SI" ? value : convertUnitValue(value, "psi", "ksi");
    const sigmaA = P / A;
    const sigmaB = toDisplayedStress(M / Z);
    const sigmaX = sigmaA + sigmaB;
    const tauT = toDisplayedStress(T / Zp);
    const tauV = (4 * V) / (3 * A);
    const tauMax = Math.hypot(sigmaX / 2, tauT);
    const sigmaVm = Math.hypot(sigmaX, Math.sqrt(3) * tauT);
    close(s.A, A, sys + " circular area");
    close(s.I, I, sys + " area moment");
    close(s.J, J, sys + " polar moment");
    close(s.Z, Z, sys + " section modulus");
    close(s.Z_p, Zp, sys + " polar section modulus");
    close(s.sigma_a, sigmaA, sys + " direct axial stress");
    close(s.sigma_b, sigmaB, sys + " bending stress");
    close(s.sigma_x, sigmaX, sys + " superposed normal stress");
    close(s.tau_t, tauT, sys + " torsional shear");
    close(s.tau_v, tauV, sys + " transverse shear");
    close(s.tau_max, tauMax, sys + " maximum in-plane shear");
    close(s.sigma_vm, sigmaVm, sys + " von Mises stress");
    close(s.n_DE, s.S_y / sigmaVm, sys + " distortion-energy safety factor");
    close(s.n_MSS, s.S_y / (2 * tauMax), sys + " Tresca safety factor");
  }
});

test("Straight bevel gear generator survives broad deterministic SI/US sampling and rejects impossible cones", async () => {
  const topic = await loadTopic("bevel_gears");
  const { createBevelGearSpatialView } = await import("../src/topics/machine_design/bevel_gears/diagram.js");
  for (const sys of ["SI", "US"]) {
    for (let seed = 1; seed <= 64; seed++) {
      const s = withSeededRandom(seed * 7919, () => topic.createSystem({ sys }));
      const d1 = s.delta1 * Math.PI / 180;
      const d2 = s.delta2 * Math.PI / 180;
      assert.ok(Number.isInteger(s.T_1) && Number.isInteger(s.T_2), sys + " tooth counts are integers");
      assert.ok(s.T_1 >= 18 && s.T_2 > s.T_1, sys + " pinion/gear tooth domain");
      assert.ok(s.D_m1 > 0 && s.D_m2 > 0, sys + " mean pitch diameters remain positive");
      assert.ok(s.W_t > 0 && s.W_r > 0 && s.W_a > 0, sys + " force components remain positive");
      close(s.D_P2 / s.D_P1, s.T_2 / s.T_1, sys + " pitch diameter/tooth ratio");
      close(s.n_1 / s.n_2, s.VR, sys + " speed ratio");
      close(s.Sigma, 90, sys + " shaft angle");
      close(s.delta1 + s.delta2, s.Sigma, sys + " pitch cone closure");
      close(s.R, s.D_P1 / (2 * Math.sin(d1)), sys + " pinion cone distance");
      close(s.R, s.D_P2 / (2 * Math.sin(d2)), sys + " gear cone distance");
      assert.ok(s.b <= s.R / 3, sys + " cone-distance face-width limit");
      const maxFaceWidth = sys === "SI" ? 8 * s.m : convertUnitValue(8 * s.m, "mm", "in");
      assert.ok(s.b <= maxFaceWidth, sys + " module face-width limit");
      close(Math.hypot(s.W_r, s.W_a), s.W_t * Math.tan(s.phi * Math.PI / 180),
        sys + " radial/axial force resultant");
    }
  }

  const valid = withSeededRandom(8675309, () => topic.createSystem({ sys: "SI" }));
  assert.throws(() => createBevelGearSpatialView({ ...valid, b: valid.R / 2 }), /face width/i);
  assert.throws(() => createBevelGearSpatialView({ ...valid, R: valid.R * 1.01 }), /cone distance/i);
  assert.throws(() => createBevelGearSpatialView({ ...valid, delta2: valid.delta2 + 1 }), /right-angle/i);
  assert.throws(() => topic.createSystem({ sys: "MIXED" }), /support SI and US/i);
});
