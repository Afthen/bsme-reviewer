import test from "node:test";
import assert from "node:assert/strict";
import {
  CrossSubjectGenerationError,
  discoverCrossSubjectConnections,
  generateCrossSubjectProblem
} from "../src/core/topic_connections.js";

function topic(id, subject, varsDb, equations, system = {}) {
  return {
    id,
    title: id.replaceAll("_", " "),
    subject,
    varsDb,
    equations,
    solverRelations: equations,
    createSystem: ({ sys }) => ({ ...system, sys, _u: Object.fromEntries(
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
