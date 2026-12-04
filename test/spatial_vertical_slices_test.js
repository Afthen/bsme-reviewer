import test from "node:test";
import assert from "node:assert/strict";
import { convertUnitValue } from "../src/cas/units/index.js";
import { DIMENSIONS } from "../src/core/dimensions.js";
import { snapProblemGivens } from "../src/core/problem_gen.js";
import { COMBUSTION_VARS_DB } from "../src/topics/powerplant_design/fuel_and_combustion/combustion/schema.js";
import { createGroundTruthSystem } from "../src/topics/machine_design/spur_gears/system.js";
import { createThickWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js";
import {
  createThickWalledCylinderRecursiveSpatialView,
  deriveThickCylinderOracle,
  validateThickCylinderComposition
} from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/spatial_composition.js";
import {
  createSpurGearRecursiveSpatialView,
  deriveSpurGearPitchOracle,
  validateSpurGearComposition
} from "../src/topics/machine_design/spur_gears/spatial_composition.js";
import { createOpenFeedwaterSystem } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/system.js";
import { createCombustionSystem } from "../src/topics/powerplant_design/fuel_and_combustion/combustion/system.js";
import {
  createCombustionRecursiveSpatialView,
  deriveCombustionProcessOracle
} from "../src/topics/powerplant_design/fuel_and_combustion/combustion/spatial_composition.js";
import {
  createOpenFeedwaterRecursiveSpatialView,
  deriveOpenFeedwaterMixingOracle,
  validateOpenFeedwaterComposition
} from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/spatial_composition.js";

function near(actual, expected, tolerance = Math.max(1e-8, Math.abs(expected) * 1e-10)) {
  assert.ok(Number.isFinite(actual));
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected} ± ${tolerance}`);
}

function testGearView(system) {
  const view = createSpurGearRecursiveSpatialView(system);
  const assembly = view.composition.definitions.find(item => item.id === "gear-pair");
  const gearDefinition = view.composition.definitions.find(item => item.id === "gear");
  assert.equal(gearDefinition.parameters.length, 2);
  assert.equal(assembly.instances.length, 2);
  assert.ok(assembly.instances.every(instance => instance.definitionId === "gear"));
  const pinion = assembly.instances.find(instance => instance.id === "pinion");
  const gear = assembly.instances.find(instance => instance.id === "gear");
  assert.notDeepEqual(pinion.parameters, gear.parameters);
  assert.equal(validateSpurGearComposition(view.composition, view.oracle), true);

  const resolvedPinion = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/pinion");
  const resolvedGear = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/gear");
  near(resolvedPinion.parameters.pitchDiameter.value, view.oracle.d1);
  near(resolvedGear.parameters.pitchDiameter.value, view.oracle.d2);
  near(resolvedGear.matrix[4], view.oracle.centerDistance);
  near(resolvedGear.matrix[5], 0);

  const pinionCircle = view.projection.nodes.find(item => item.id === "pinion").geometry;
  const gearCircle = view.projection.nodes.find(item => item.id === "gear").geometry;
  const pitchPoint = view.projection.nodes.find(item => item.id === "pitch-point").geometry.position;
  near(Math.hypot(gearCircle.center.x - pinionCircle.center.x, gearCircle.center.y - pinionCircle.center.y),
    view.oracle.r1 + view.oracle.r2);
  near(Math.hypot(pitchPoint.x - pinionCircle.center.x, pitchPoint.y - pinionCircle.center.y), view.oracle.r1);
  near(Math.hypot(gearCircle.center.x - pitchPoint.x, gearCircle.center.y - pitchPoint.y), view.oracle.r2);
  assert.deepEqual(view.layout.placements.map(item => item.geometry), view.projection.nodes.map(item => item.geometry));
  assert.deepEqual(view.layout.edges, view.projection.edges);
  assert.equal(Object.isFrozen(view.projection.nodes[0].geometry), true);
  return view;
}

test("SI spur-gear composition reuses one definition and independently preserves pitch geometry", () => {
  const system = createGroundTruthSystem({ sys: "SI" });
  const view = testGearView(system);
  near(view.oracle.d1, system.T_1 * system.m);
  near(view.oracle.d2, system.T_2 * system.m);
  near(view.oracle.centerDistance, system.m * (system.T_1 + system.T_2) / 2);
  assert.deepEqual(view.projection.annotations.map(annotation => annotation.label), ["C"]);
});

test("US spur-gear composition independently derives diameters from diametral pitch", () => {
  const system = createGroundTruthSystem({ sys: "US" });
  const view = testGearView(system);
  near(view.oracle.d1, convertUnitValue(system.T_1 / system.P_d, "in", "mm", DIMENSIONS.LENGTH));
  near(view.oracle.d2, convertUnitValue(system.T_2 / system.P_d, "in", "mm", DIMENSIONS.LENGTH));
  near(view.oracle.centerDistance,
    convertUnitValue((system.T_1 + system.T_2) / (2 * system.P_d), "in", "mm", DIMENSIONS.LENGTH));
});

test("spur-gear projection normalizes mixed display length units at the domain boundary", () => {
  const system = structuredClone(createGroundTruthSystem({ sys: "SI" }));
  system.D_P1 = convertUnitValue(system.D_P1, "mm", "in", DIMENSIONS.LENGTH);
  system.D_P2 = convertUnitValue(system.D_P2, "mm", "cm", DIMENSIONS.LENGTH);
  system.C = convertUnitValue(system.C, "mm", "in", DIMENSIONS.LENGTH);
  system._u.D_P1 = "in";
  system._u.D_P2 = "cm";
  system._u.C = "in";
  const view = testGearView(system);
  near(view.oracle.d1, system.T_1 * system.m);
  near(view.oracle.d2, system.T_2 * system.m);
});

test("spur-gear domain validator rejects non-unit physical scale and displaced gear centers", () => {
  const view = createSpurGearRecursiveSpatialView(createGroundTruthSystem({ sys: "SI" }));
  const scaled = structuredClone(view.composition);
  scaled.definitions.find(item => item.id === "gear-pair")
    .instances.find(item => item.id === "gear").transform.scale = 1.01;
  assert.throws(() => validateSpurGearComposition(scaled, view.oracle), /unit scale|rigid pitch-mesh/);

  const displaced = structuredClone(view.composition);
  displaced.definitions.find(item => item.id === "gear-pair")
    .instances.find(item => item.id === "gear").transform.translation.x += 1;
  assert.throws(() => validateSpurGearComposition(displaced, view.oracle), /rigid pitch-mesh/);
});

test("US spur-gear oracle rejects an undeclared diametral-pitch unit", () => {
  const system = structuredClone(createGroundTruthSystem({ sys: "US" }));
  system._u.P_d = "teeth/mm";
  assert.throws(() => deriveSpurGearPitchOracle(system), /canonical teeth\/in unit/);
});

test("spur-gear independent oracle rejects a mismatched source center distance", () => {
  const system = structuredClone(createGroundTruthSystem({ sys: "SI" }));
  system.C += 1;
  assert.throws(() => deriveSpurGearPitchOracle(system), /independent centerDistance|sum of pitch radii/);
});

function testFeedwaterView(system, configuration = {}) {
  const view = createOpenFeedwaterRecursiveSpatialView(system, { configuration });
  assert.equal(validateOpenFeedwaterComposition(view.composition), true);
  const root = view.composition.definitions.find(item => item.id === "open-heater-plant");
  const heater = view.composition.definitions.find(item => item.id === "open-heater-subsystem");
  const mixer = view.composition.definitions.find(item => item.id === "direct-contact-mixer");
  assert.equal(root.instances.length, 3);
  assert.equal(heater.instances.length, 2);
  assert.equal(heater.exposes.length, 2);
  assert.equal(mixer.ports.length, 3);
  assert.ok(view.resolvedComposition.instances.some(item => item.path.join("/") === "root/heater/mixer"));
  const feedwater = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/heater/feedwater");
  near(feedwater.parameters.massFlow.value, view.oracle.mFw);
  near(feedwater.parameters.specificEnthalpy.value, view.oracle.hFw);
  assert.deepEqual(view.layout.edges, view.projection.edges);
  assert.equal(view.layout.routes.length, 3);
  near(view.oracle.massResidual, 0);
  near(view.oracle.energyResidual, 0, 1e-7);
  return view;
}

test("thick-cylinder composition reuses one boundary definition and independently preserves concentric radii in SI and US", () => {
  for (const sys of ["SI", "US"]) {
    const system = createThickWalledCylindersSystem({ sys });
    const view = createThickWalledCylinderRecursiveSpatialView(system);
    const section = view.composition.definitions.find(item => item.id === "cylinder-section");
    const boundary = view.composition.definitions.find(item => item.id === "circular-boundary");
    assert.equal(section.instances.length, 2);
    assert.equal(section.instances[0].definitionId, "circular-boundary");
    assert.equal(section.instances[1].definitionId, "circular-boundary");
    assert.equal(boundary.parameters[0].unit, "mm");
    assert.equal(validateThickCylinderComposition(view.composition, view.oracle), true);
    const bore = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/bore");
    const outer = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/outer-wall");
    near(bore.parameters.radius.value, view.oracle.ri);
    near(outer.parameters.radius.value, view.oracle.ro);
    near(bore.matrix[4], outer.matrix[4]);
    near(bore.matrix[5], outer.matrix[5]);
    const circles = view.projection.nodes.map(node => node.geometry);
    assert.equal(circles.length, 2);
    near(circles[0].center.x, circles[1].center.x);
    near(circles[0].center.y, circles[1].center.y);
    near(circles[0].radius, view.oracle.ri);
    near(circles[1].radius, view.oracle.ro);
    near(view.oracle.thickness, view.oracle.ro - view.oracle.ri);
    assert.equal(view.layout.placements.length, 2);
    assert.equal(view.projection.annotations[0].label, "t");
  }
});

test("thick-cylinder composition rejects a displaced boundary and inconsistent wall thickness", () => {
  const system = createThickWalledCylindersSystem({ sys: "SI" });
  const view = createThickWalledCylinderRecursiveSpatialView(system);
  const displaced = structuredClone(view.composition);
  displaced.definitions.find(item => item.id === "cylinder-section")
    .instances.find(item => item.id === "outer-wall").transform.translation.x = 1;
  assert.throws(() => validateThickCylinderComposition(displaced, view.oracle), /shared physical axis/);
  assert.throws(() => deriveThickCylinderOracle({ ...system, t: system.t + 1 }),
    /D_i = 2r_i, D_o = 2r_o, and t = r_o - r_i/);
});

test("SI open feedwater heater uses nested typed ports and independent mass-energy balances", () => {
  const system = createOpenFeedwaterSystem({ sys: "SI" });
  const view = testFeedwaterView(system);
  near(view.oracle.mOut, view.oracle.mFw + view.oracle.mBleed);
  near(view.oracle.hOut,
    (view.oracle.mFw * view.oracle.hFw + view.oracle.mBleed * view.oracle.hBleed) / view.oracle.mOut);
  assert.deepEqual(
    view.layout.edges.map(edge => [edge.from, edge.to]),
    [["feedwater", "mixer"], ["extraction", "mixer"], ["mixer", "outlet"]]
  );
});

test("US open feedwater heater normalizes flow and enthalpy before composition", () => {
  const system = createOpenFeedwaterSystem({ sys: "US" });
  const view = testFeedwaterView(system);
  near(view.oracle.mFw, convertUnitValue(system.m_fw, system._u.m_fw, "kg/s", DIMENSIONS.MASS_FLOW));
  near(view.oracle.hBleed,
    convertUnitValue(system.h_bleed, system._u.h_bleed, "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY));
});

test("schematic layout changes cannot change feedwater topology or thermodynamic balances", () => {
  const system = createOpenFeedwaterSystem({ sys: "SI" });
  const compact = testFeedwaterView(system);
  const spacious = testFeedwaterView(system, { gapX: 180, gapY: 100 });
  assert.notDeepEqual(compact.layout.placements, spacious.layout.placements);
  assert.deepEqual(compact.projection.edges, spacious.projection.edges);
  assert.deepEqual(compact.layout.edges, spacious.layout.edges);
  assert.deepEqual(compact.oracle, spacious.oracle);
});

test("open-heater source state rejects independently inconsistent outlet enthalpy", () => {
  const system = structuredClone(createOpenFeedwaterSystem({ sys: "SI" }));
  system.h_out += 1;
  assert.throws(() => deriveOpenFeedwaterMixingOracle(system), /independent adiabatic mixing energy balance/);
});

test("open-heater composition rejects a missing exposed mixer interface", () => {
  const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
  const malformed = structuredClone(view.composition);
  malformed.definitions.find(item => item.id === "open-heater-subsystem").exposes.pop();
  assert.throws(() => validateOpenFeedwaterComposition(malformed));
});

test("open-heater composition rejects a port that no longer declares mass-flow semantics", () => {
  const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
  const malformed = structuredClone(view.composition);
  malformed.definitions.find(item => item.id === "direct-contact-mixer")
    .ports.find(item => item.id === "steam-in").typeId = "generic.connection";
  assert.throws(() => validateOpenFeedwaterComposition(malformed));
});

test("open-heater composition rejects a missing process-boundary connection", () => {
  const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
  const malformed = structuredClone(view.composition);
  malformed.definitions.find(item => item.id === "open-heater-plant").connections.pop();
  assert.throws(() => validateOpenFeedwaterComposition(malformed));
});


test("SI and US combustion process views preserve the independent C-H-O-S balance and wet-basis product composition", () => {
  for (const sys of ["SI", "US"]) {
    const system = createCombustionSystem({ sys });
    const oracle = deriveCombustionProcessOracle(system);
    const view = createCombustionRecursiveSpatialView(system);

    near(oracle.nO2St, oracle.nFuel * oracle.oxygenDemand);
    near(oracle.nO2Act, system.lambda * oracle.nO2St);
    near(oracle.nN2Act, system.r_N2_O2 * oracle.nO2Act);
    near(oracle.mFuel + oracle.mAir, oracle.productMass);
    near(Object.values(oracle.wetFractions).reduce((sum, value) => sum + value, 0), 1);
    assert.deepEqual(oracle.wetProductSpecies, ["CO2", "H2O", "SO2", "N2", "O2"]);
    assert.equal(view.projection.nodes.length, 4);
    assert.equal(view.projection.edges.length, 3);
    assert.equal(view.layout.routes.length, 3);
    assert.deepEqual(view.layout.edges, view.projection.edges);
    assert.equal(view.title, "Fuel combustion and wet flue-gas process");
    assert.match(view.caption, /Schematic topology only/);
    assert.notEqual(system.y_O2_dry, system.y_O2_wet);
    if (sys === "US") assert.equal(system._u.n_O2_act, "lbmol/s");
  }
});

test("combustion process oracle rejects inconsistent oxygen supply, wet fractions, and negative excess oxygen", () => {
  const system = createCombustionSystem({ sys: "SI" });
  assert.throws(
    () => deriveCombustionProcessOracle({ ...system, n_O2_act: system.n_O2_act * 1.01 }),
    /actual oxygen supply/
  );
  assert.throws(
    () => deriveCombustionProcessOracle({ ...system, y_H2O_wet: system.y_H2O_wet + 0.1 }),
    /wet product mole-fraction closure/
  );
  assert.throws(
    () => createCombustionRecursiveSpatialView({ ...system, n_O2_ex: -1 }),
    /non-negative excess oxygen/
  );
});


test("combustion conservation variables preserve exact sampled state during given neatification", () => {
  assert.ok(Object.values(COMBUSTION_VARS_DB).every(meta => meta.snap === false));
  for (const key of ["x_C", "x_H", "x_O", "x_S", "O2_demand_factor"]) {
    assert.equal(COMBUSTION_VARS_DB[key].goalEligibility, "never");
  }
  const state = { coupled: 0.17321, _u: { coupled: "dimless" } };
  const varsDb = {
    coupled: { dimension: DIMENSIONS.DIMENSIONLESS, unit: "dimless", snap: false }
  };
  assert.equal(snapProblemGivens(state, ["coupled"], varsDb).coupled, state.coupled);
});
