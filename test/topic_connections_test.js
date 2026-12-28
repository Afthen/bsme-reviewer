import test from "node:test";
import assert from "node:assert/strict";
import { generateSelectedProblem } from "../src/core/problem_selection.js";
import { loadAllTopics } from "../src/topics/index.js";
import { springParallelTopic } from "../src/topics/machine_design/springs/systems/parallel/index.js";
import {
  CrossSubjectGenerationError,
  isCrossSubjectTopic,
  normalizeCrossSubjectTopic,
  buildTopicKnowledgeDiscoveryIndex,
  discoverCrossSubjectConnections,
  generateCrossSubjectProblem
} from "../src/core/topic_connections.js";

function topic(id, subject, varsDb, equations, system = {}, sampledParameters = Object.keys(system)) {
  return {
    id,
    title: id.replaceAll("_", " "),
    subject,
    varsDb,
    equations,
    solverRelations: equations,
    createSystem: ({ sys }) => ({ ...system, sys, _sampledParameters: new Set(sampledParameters), _u: Object.fromEntries(
      Object.entries(varsDb).map(([key, meta]) => [key, meta.unit])
    ) })
  };
}

const relation = (id, nodes) => ({
  id,
  name: id,
  nodes,
  solverCapable: true
});

test("discovers cross-subject links from canonical variables without a topic-pair registry", () => {
  const machineDesign = topic("shaft_power", "Machine Design", {
    power: { name: "Transmitted power", dimension: "Power", unit: "kW" },
    speed: { name: "Rotational speed", dimension: "AngularVelocity", unit: "rpm" }
  }, [relation("shaft_power_relation", ["power", "speed", "torque"])]);
  const powerplant = topic("plant_drive", "Powerplant Design", {
    power: { name: "Power input", dimension: "Power", unit: "kW" },
    efficiency: { name: "Drive efficiency", dimension: "Dimensionless", unit: "ratio" }
  }, [relation("drive_output_relation", ["power", "efficiency", "output_power"])]);

  const result = discoverCrossSubjectConnections([powerplant, machineDesign]);
  assert.equal(result.length, 1);
  assert.deepEqual(result[0].topicIds, ["plant_drive", "shaft_power"]);
  assert.deepEqual(result[0].sharedVariables.map(item => item.key), ["power"]);
  assert.deepEqual(result[0].sharedVariables[0].relationIdsByTopic, {
    plant_drive: ["drive_output_relation"],
    shaft_power: ["shaft_power_relation"]
  });
});

test("rejects matching display aliases when canonical variable identities differ", () => {
  const a = topic("a", "Machine Design", {
    transmittedPower: { name: "Power", aliases: ["P"], dimension: "Power", unit: "kW" }
  }, [relation("a_relation", ["transmittedPower", "torque"])]);
  const b = topic("b", "Powerplant Design", {
    plantPower: { name: "Power", aliases: ["P"], dimension: "Power", unit: "kW" }
  }, [relation("b_relation", ["plantPower", "heat"])]);
  assert.deepEqual(discoverCrossSubjectConnections([a, b]), []);
});

test("rejects dimensionally incompatible reused canonical keys", () => {
  const a = topic("a", "Machine Design", {
    load: { dimension: "Force", unit: "N" }
  }, [relation("a_relation", ["load", "length"])]);
  const b = topic("b", "HVAC", {
    load: { dimension: "Pressure", unit: "kPa" }
  }, [relation("b_relation", ["load", "area"])]);
  assert.deepEqual(discoverCrossSubjectConnections([a, b]), []);
});

test("rejects same-subject and non-solver relation overlaps", () => {
  const a = topic("a", "Machine Design", {
    power: { dimension: "Power", unit: "kW" }
  }, [relation("a_relation", ["power", "torque"])]);
  const sameSubject = topic("b", "Machine Design", {
    power: { dimension: "Power", unit: "kW" }
  }, [relation("b_relation", ["power", "speed"])]);
  const notSolver = topic("c", "HVAC", {
    power: { dimension: "Power", unit: "kW" }
  }, [{ ...relation("c_relation", ["power", "heat"]), solverCapable: false }]);
  assert.deepEqual(discoverCrossSubjectConnections([a, sameSubject]), []);
  assert.deepEqual(discoverCrossSubjectConnections([a, notSolver]), []);
});

test("allows compatible convertible units for discovery while retaining canonical evidence", () => {
  const a = topic("a", "Machine Design", {
    pressure: { dimension: "Pressure", unit: "kPa" }
  }, [relation("a_relation", ["pressure", "force"])]);
  const b = topic("b", "HVAC", {
    pressure: { dimension: "Pressure", unit: "Pa" }
  }, [relation("b_relation", ["pressure", "temperature"])]);
  const result = discoverCrossSubjectConnections([a, b]);
  assert.equal(result.length, 1);
  assert.equal(result[0].sharedVariables[0].key, "pressure");
});

test("cross-subject generation fails closed when no relation-backed connection exists", () => {
  const a = topic("a", "Machine Design", {
    force: { dimension: "Force", unit: "N" }
  }, [relation("a_relation", ["force", "length"])]);
  const b = topic("b", "HVAC", {
    temperature: { dimension: "Temperature", unit: "K" }
  }, [relation("b_relation", ["temperature", "pressure"])]);
  assert.throws(
    () => generateCrossSubjectProblem([a, b]),
    error => error instanceof CrossSubjectGenerationError &&
      error.code === "CROSS_SUBJECT_GENERATION_UNAVAILABLE"
  );
});


test("generates one solved problem whose selected path crosses both subject relation graphs", () => {
  const drive = topic("drive", "Machine Design", {
    power: { name: "Transmitted power", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    torque: { name: "Input torque", dimension: "Torque", unit: "N*m", engineeringQuantityKind: "torque", goalEligibility: "never", snap: false },
    speed: { name: "Rotational speed", dimension: "AngularVelocity", unit: "rad/s", goalEligibility: "never", snap: false }
  }, [{
    id: "drive_relation",
    name: "Drive power relation",
    canonicalTex: "P = T n",
    baseFormula: "power = torque * speed",
    nodes: ["power", "torque", "speed"],
    solverCapable: true
  }], { power: 6, torque: 3, speed: 2 }, ["torque", "speed"]);
  const plant = topic("plant", "Powerplant Design", {
    power: { name: "Power supplied to plant", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    efficiency: { name: "Plant efficiency", dimension: "Dimensionless", unit: "ratio", engineeringQuantityKind: "efficiency", goalEligibility: "never", snap: false },
    outputPower: { name: "Useful output", dimension: "Power", unit: "W", engineeringQuantityKind: "power", snap: false }
  }, [{
    id: "plant_relation",
    name: "Plant output relation",
    canonicalTex: "P_o = P_i eta",
    baseFormula: "outputPower = power * efficiency",
    nodes: ["outputPower", "power", "efficiency"],
    solverCapable: true
  }], { power: 6, efficiency: 0.5, outputPower: 3 }, ["efficiency"]);

  const selection = generateSelectedProblem(
    [drive, plant],
    () => 0,
    () => () => 0.5,
    [],
    () => 0,
    [],
    {
      crossSubjectChance: 1,
      mode: "SI",
      generationProfile: { minimumSteps: 1, disableFading: true },
      statementSeed: "cross-subject-deterministic"
    }
  );
  const problem = selection.problem;
  assert.equal(selection.generationMode, "cross-subject", selection.crossSubjectFallbackReason);
  assert.equal(problem.crossSubject, true);
  assert.deepEqual(problem.sourceTopicIds, ["drive", "plant"]);
  assert.ok(problem.derivationEvidence.some(evidence =>
    evidence.sourceTopicIds.includes("drive") &&
    evidence.sourceTopicIds.includes("plant") &&
    evidence.sourceRelationIds.length >= 2
  ), "CAS elimination must retain both source models and their relation provenance");
  assert.ok(problem.derivationEvidence.some(evidence =>
    evidence.boundaryRelationIds.length > 0
  ), "the selected derivation must retain its explicit boundary evidence");
  assert.match(problem.statement, /Transmitted power \/ Power supplied to plant/);
  assert.match(problem.statement, /Machine Design: Drive power relation/);
  assert.match(problem.statement, /Powerplant Design: Plant output relation/);
  assert.match(problem.statement, /to determine Useful output/);

  // The adapter rejects the presence of an instancing capability, even when
  // the domain-owned range value is falsey; it must never invoke or reinterpret it.
  const rangedDrive = { ...drive, countRange: 0 };
  assert.throws(
    () => generateCrossSubjectProblem([rangedDrive, plant]),
    error => error instanceof CrossSubjectGenerationError &&
      error.reasons.some(reason => reason.includes("instanced topic families are rejected"))
  );
});


test("discovers relation-backed connections across the registered topic inventory", async () => {
  const topics = await loadAllTopics();
  const connections = discoverCrossSubjectConnections(topics);
  assert.ok(topics.length > 1, "the registered curriculum must expose multiple topic families");
  assert.ok(connections.length > 0, "the live topic inventory must contain discoverable cross-subject links");
  assert.ok(connections.every(connection =>
    new Set(connection.subjects).size >= 2 &&
    connection.sharedVariables.length > 0 &&
    connection.sharedVariables.every(variable =>
      Object.keys(variable.relationIdsByTopic).length >= 2
    )
  ));
});


test("topic pipeline exposes N-topic discovery structures without pair registries", () => {
  const shaft = topic("shaft_pattern", "Machine Design", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" },
    torque: { name: "Torque", symbol: "T", unit: "N*m", dimension: "Torque" },
    speed: { name: "Angular speed", symbol: "omega", unit: "rad/s", dimension: "AngularVelocity" }
  }, [{ ...relation("shaft-law", ["power", "torque", "speed"]), baseFormula: "power = torque * speed" }]);
  const diesel = topic("diesel_pattern", "Powerplant", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" },
    flow: { name: "Mass flow", symbol: "m_dot", unit: "kg/s", dimension: "MassFlow" },
    enthalpy: { name: "Specific enthalpy", symbol: "h", unit: "J/kg", dimension: "SpecificEnergy" }
  }, [{ ...relation("diesel-law", ["power", "flow", "enthalpy"]), baseFormula: "power = flow * enthalpy" }]);
  const electric = topic("electric_pattern", "Electrical", {
    power: { name: "Power", symbol: "P", unit: "W", dimension: "Power" },
    voltage: { name: "Voltage", symbol: "V", unit: "V", dimension: "Voltage" },
    current: { name: "Current", symbol: "I", unit: "A", dimension: "Current" }
  }, [{ ...relation("electric-law", ["power", "voltage", "current"]), baseFormula: "power = voltage * current" }]);

  const index = buildTopicKnowledgeDiscoveryIndex([shaft, diesel, electric]);
  assert.equal(index.theory.models.length, 3);
  assert.ok(index.discovery.structuralPatterns.some(pattern => pattern.modelIds.length === 3));
});


test("generates a connected three-subject problem with namespaced occurrences and explicit boundaries", () => {
  const machine = topic("machine", "Machine Design", {
    power: { name: "Drive power", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    torque: { name: "Torque", dimension: "Torque", unit: "N*m", engineeringQuantityKind: "torque", goalEligibility: "never", snap: false },
    speed: { name: "Speed", dimension: "AngularVelocity", unit: "rad/s", goalEligibility: "never", snap: false }
  }, [{
    id: "drive_law",
    name: "Drive power",
    baseFormula: "power = torque * speed",
    nodes: ["power", "torque", "speed"],
    solverCapable: true
  }], { power: 6, torque: 3, speed: 2 }, ["torque", "speed"]);
  const thermal = topic("thermal", "HVAC", {
    power: { name: "Thermal input rate", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    heat: { name: "Heat transfer", dimension: "Energy", unit: "J", engineeringQuantityKind: "thermal-energy", goalEligibility: "never", snap: false },
    time: { name: "Duration", dimension: "Time", unit: "s", goalEligibility: "never", snap: false }
  }, [{
    id: "heat_law",
    name: "Heat transfer",
    baseFormula: "heat = power * time",
    nodes: ["heat", "power", "time"],
    solverCapable: true
  }], { power: 6, heat: 30, time: 5 }, ["time"]);
  const plant = topic("plant", "Powerplant Design", {
    heat: { name: "Heat input", dimension: "Energy", unit: "J", engineeringQuantityKind: "thermal-energy", goalEligibility: "never", snap: false },
    efficiency: { name: "Efficiency", dimension: "Dimensionless", unit: "ratio", engineeringQuantityKind: "efficiency", goalEligibility: "never", snap: false },
    energy: { name: "Useful energy", dimension: "Energy", unit: "J", engineeringQuantityKind: "energy", snap: false }
  }, [{
    id: "energy_law",
    name: "Useful energy",
    baseFormula: "energy = heat * efficiency",
    nodes: ["energy", "heat", "efficiency"],
    solverCapable: true
  }], { heat: 30, efficiency: 0.5, energy: 15 }, ["efficiency"]);

  const discovered = discoverCrossSubjectConnections([machine, thermal, plant]);
  assert.equal(discovered.length, 1);
  assert.deepEqual(discovered[0].topicIds, ["machine", "plant", "thermal"]);
  assert.deepEqual(discovered[0].sharedVariables.map(item => item.key), ["heat", "power"]);

  const result = generateCrossSubjectProblem(
    [machine, thermal, plant],
    () => 0,
    {
      mode: "SI",
      generationProfile: { minimumSteps: 1, disableFading: true },
      statementSeed: "three-subject-boundary-proof"
    }
  );
  assert.equal(result.crossSubject, true);
  assert.equal(result.sourceTopicIds.length, 3);
  assert.deepEqual(result.sourceTopicIds, ["machine", "plant", "thermal"]);
  assert.ok(result.compositionId.length > 0);
  assert.ok(result.boundaryAssumptionIds.length >= 2);
  assert.ok(result.solverIsolationCount >= result.boundaryAssumptionIds.length);
  assert.ok(result.derivationEvidence.length > 0, "the generated problem must retain CAS derivation evidence");
  assert.ok(result.derivationEvidence.some(evidence =>
    ["machine", "thermal", "plant"].every(topicId => evidence.sourceTopicIds.includes(topicId))
  ), "the selected CAS derivation must span all three source topic models");
  assert.match(result.statement, /Machine Design/);
  assert.match(result.statement, /HVAC/);
  assert.match(result.statement, /Powerplant Design/);
  assert.match(result.statement, /Heat input \/ Heat transfer/);
  assert.match(result.statement, /Drive power \/ Thermal input rate/);
  assert.match(result.statement, /Machine Design: Drive power/);
  assert.match(result.statement, /HVAC: Heat transfer/);
  assert.match(result.statement, /Powerplant Design: Useful energy/);
  assert.match(result.statement, /to determine Useful energy/);
});


test("problem generation can consume proof-carrying CAS eliminations", () => {
  const drive = topic("drive", "Machine Design", {
    power: { name: "Drive power", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    torque: { name: "Torque", dimension: "Torque", unit: "N*m", goalEligibility: "never", snap: false },
    speed: { name: "Angular speed", dimension: "Angular velocity", unit: "rad/s", goalEligibility: "never", snap: false }
  }, [{
    id: "drive_law",
    name: "Drive power",
    baseFormula: "power = torque * speed",
    nodes: ["power", "torque", "speed"],
    solverCapable: true
  }], { power: 6, torque: 3, speed: 2 }, ["torque", "speed"]);
  const plant = topic("plant", "Powerplant Design", {
    power: { name: "Plant input power", dimension: "Power", unit: "W", engineeringQuantityKind: "power", goalEligibility: "never", snap: false },
    efficiency: { name: "Efficiency", dimension: "Dimensionless", unit: "ratio", engineeringQuantityKind: "efficiency", goalEligibility: "never", snap: false },
    output: { name: "Useful output", dimension: "Power", unit: "W", goalEligibility: "always", snap: false }
  }, [{
    id: "plant_law",
    name: "Useful output",
    baseFormula: "output = power * efficiency",
    nodes: ["output", "power", "efficiency"],
    solverCapable: true
  }], { power: 6, efficiency: 0.5, output: 3 }, ["efficiency"]);

  const result = generateCrossSubjectProblem(
    [drive, plant],
    () => 0,
    {
      mode: "SI",
      generationProfile: { minimumSteps: 1, disableFading: true },
      statementSeed: "cas-derived-problem-path"
    }
  );
  assert.equal(result.crossSubject, true);
  assert.ok(result.derivationEvidence.length > 0);
  assert.ok(result.derivationEvidence.some(item =>
    item.sourceTopicIds.length === 2 &&
    item.sourceRelationIds.length === 2 &&
    item.boundaryRelationIds.length === 1 &&
    item.eliminatedQuantityIds.length === 2 &&
    item.assumptionIds.length > 0
  ));
  assert.deepEqual(new Set(result.sourceTopicIds), new Set(["drive", "plant"]));
  assert.match(result.statement, /Machine Design: Drive power/);
  assert.match(result.statement, /Powerplant Design: Useful output/);
  assert.match(result.statement, /to determine Useful output/);
});


test("cross-subject topic contract accepts recursively grouped canonical equation entries", () => {
  const grouped = topic("grouped", "Machine Design", {
    power: { name: "Drive power", dimension: "Power", unit: "kW", engineeringQuantityKind: "power" }
  }, [[relation("grouped_relation", ["power", "torque"])]]);
  const peer = topic("peer", "Powerplant Design", {
    power: { name: "Plant input power", dimension: "Power", unit: "kW", engineeringQuantityKind: "power" }
  }, [relation("peer_relation", ["power", "efficiency"])]);

  assert.equal(isCrossSubjectTopic(grouped), true);
  const normalized = normalizeCrossSubjectTopic(grouped);
  assert.ok(normalized);
  assert.equal(normalized.equations.length, 1);
  assert.equal(discoverCrossSubjectConnections([normalized, peer]).length, 1);
  assert.equal(normalizeCrossSubjectTopic({
    ...grouped,
    equations: [[{ name: "missing canonical identity" }]]
  }), null);
});

test("cross-subject topic projection preserves opaque domain-owned instantiation capabilities", () => {
  const normalized = normalizeCrossSubjectTopic(springParallelTopic);
  assert.ok(normalized);
  assert.deepEqual(normalized.countRange, [2, 4]);
  assert.equal(typeof normalized.instantiate, "function");
  assert.equal(isCrossSubjectTopic({ ...springParallelTopic, instantiate: 3 }), false);
});

test("cross-subject composition fails closed on constraints it cannot normalize", () => {
  const a = topic("constraint-a", "Machine Design", {
    power: { name: "Drive power", dimension: "Power", unit: "kW", engineeringQuantityKind: "power" },
    torque: { name: "Torque", dimension: "Torque", unit: "N*m", engineeringQuantityKind: "torque" }
  }, [relation("constraint_a_relation", ["power", "torque"])]);
  const b = topic("constraint-b", "Powerplant Design", {
    power: { name: "Plant power", dimension: "Power", unit: "kW", engineeringQuantityKind: "power" },
    efficiency: { name: "Efficiency", dimension: "Dimensionless", unit: "ratio", engineeringQuantityKind: "efficiency" }
  }, [relation("constraint_b_relation", ["power", "efficiency"])]);
  a.constraints = [{ kind: "opaque-legacy-constraint" }];

  assert.throws(
    () => generateCrossSubjectProblem([a, b]),
    error => error instanceof CrossSubjectGenerationError &&
      error.reasons.some(reason => reason.includes("unsupported or malformed physical constraint"))
  );
});


test("cross-subject discovery uses registered dimensions rather than authored dimension labels", () => {
  const machine = topic("machine-power", "Machine Design", {
    power: { name: "Power", dimension: "Power", unit: "kW", engineeringQuantityKind: "power" }
  }, [relation("machine-power-law", ["power"])]);
  const plant = topic("plant-power", "Powerplant Design", {
    power: { name: "Power", dimension: "Rate of energy transfer", unit: "W", engineeringQuantityKind: "power" }
  }, [relation("plant-power-law", ["power"])]);
  assert.equal(discoverCrossSubjectConnections([machine, plant]).length, 1);
});

test("cross-subject discovery rejects same-dimension false friends with different engineering quantity kinds", () => {
  const torque = topic("torque-topic", "Machine Design", {
    moment: { name: "Torque", dimension: "Torque", unit: "N*m", engineeringQuantityKind: "torque" }
  }, [relation("torque-law", ["moment"])]);
  const energy = topic("energy-topic", "Powerplant Design", {
    moment: { name: "Energy", dimension: "Energy", unit: "J", engineeringQuantityKind: "energy" }
  }, [relation("energy-law", ["moment"])]);
  assert.equal(discoverCrossSubjectConnections([torque, energy]).length, 0);
});
