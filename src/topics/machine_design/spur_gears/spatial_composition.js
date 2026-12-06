/**
 * Recursive physical composition and projection for an external spur-gear
 * pitch mesh. The topic system remains the source of all engineering values.
 */
import { convertUnitValue } from "../../../cas/units/index.js";
import { DIMENSIONS } from "../../../core/dimensions.js";
import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition
} from "../../../core/spatial_composition.js";
import {
  createPhysicalPreservationStrategy,
  resolveSpatialLayout
} from "../../../core/spatial_layout.js";

const FRAME = Object.freeze({ dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" });
const close = (actual, expected) =>
  Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1e-8, Math.abs(expected) * 1e-10);

function requirePositive(value, path) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${path} must be positive and finite.`);
}

function normalizeLength(value, unit, path) {
  requirePositive(value, path);
  if (typeof unit !== "string" || !unit.trim()) throw new TypeError(`${path} requires a declared length unit.`);
  const normalized = convertUnitValue(value, unit, "mm", DIMENSIONS.LENGTH);
  requirePositive(normalized, `${path} (normalized)`);
  return normalized;
}

/**
 * Independent tooth-count oracle. It does not use the diagram adapter's
 * D_P1/D_P2/C values as expected values.
 */
export function deriveSpurGearPitchOracle(system) {
  if (!system || typeof system !== "object") throw new TypeError("A spur-gear system is required.");
  if (!["SI", "US", "MIXED"].includes(system.sys)) {
    throw new RangeError("Spur-gear system must declare SI, US, or MIXED display-unit mode.");
  }
  const T1 = system.T_1, T2 = system.T_2;
  if (!Number.isInteger(T1) || T1 <= 0 || !Number.isInteger(T2) || T2 <= 0) {
    throw new RangeError("Spur-gear tooth counts must be positive integers.");
  }

  // The unit sampler may produce a mixed display-unit state. Derive the
  // geometry through both canonical module and diametral-pitch relations so
  // the oracle does not infer physical meaning from the display-mode label.
  const module = normalizeLength(system.m, system._u?.m ?? "mm", "module");
  const diametralPitch = system.P_d;
  if (system._u?.P_d !== "teeth/in") {
    throw new TypeError("Spur-gear diametral pitch must declare the canonical teeth/in unit.");
  }
  requirePositive(diametralPitch, "diametral pitch");
  const d1 = T1 * module;
  const d2 = T2 * module;
  const centerDistance = module * (T1 + T2) / 2;
  const pitchDiameter1 = normalizeLength(T1 / diametralPitch, "in", "pinion pitch diameter from diametral pitch");
  const pitchDiameter2 = normalizeLength(T2 / diametralPitch, "in", "gear pitch diameter from diametral pitch");
  const pitchCenterDistance = normalizeLength((T1 + T2) / (2 * diametralPitch), "in", "center distance from diametral pitch");
  if (!close(d1, pitchDiameter1) || !close(d2, pitchDiameter2) || !close(centerDistance, pitchCenterDistance)) {
    throw new RangeError("Spur-gear module and diametral-pitch relations disagree in the source state.");
  }

  const observed = {
    d1: normalizeLength(system.D_P1, system._u?.D_P1, "system.D_P1"),
    d2: normalizeLength(system.D_P2, system._u?.D_P2, "system.D_P2"),
    centerDistance: normalizeLength(system.C, system._u?.C, "system.C")
  };
  for (const key of ["d1", "d2", "centerDistance"]) {
    if (!close(observed[key], { d1, d2, centerDistance }[key])) {
      throw new RangeError(`Spur-gear source state violates the independent ${key} tooth-count relation.`);
    }
  }
  const r1 = d1 / 2, r2 = d2 / 2;
  if (!close(centerDistance, r1 + r2)) {
    throw new RangeError("External pitch mesh requires center distance equal to the sum of pitch radii.");
  }
  return Object.freeze({ T1, T2, d1, d2, r1, r2, centerDistance, unit: "mm" });
}

function gearDefinition() {
  return {
    id: "gear",
    domain: { id: "mechanical.spur-gear", representation: "physical-geometry" },
    frame: FRAME,
    parameters: [
      { id: "toothCount", type: "number", required: true },
      { id: "pitchDiameter", type: "quantity", unit: "mm", required: true }
    ],
    entities: [
      { id: "shaft-axis", kind: "axis", data: { origin: { x: 0, y: 0 }, direction: { x: 1, y: 0 } } },
      { id: "pitch-circle", kind: "circle", data: { center: { x: 0, y: 0 }, radiusParameter: "pitchDiameter" } }
    ],
    ports: [
      {
        id: "shaft",
        typeId: "mechanical.rotational-shaft",
        direction: "inout",
        cardinality: { min: 0, max: 1 },
        attachment: { entityId: "shaft-axis", feature: "axis" }
      },
      {
        id: "mesh",
        typeId: "mechanical.external-pitch-mesh",
        direction: "inout",
        cardinality: { min: 1, max: 1 },
        attachment: { entityId: "pitch-circle", feature: "pitch-circle" }
      }
    ]
  };
}

function gearPairDefinition(oracle) {
  return {
    id: "gear-pair",
    domain: { id: "mechanical.spur-gear-assembly", representation: "physical-geometry" },
    frame: FRAME,
    entities: [
      { id: "pinion-anchor", kind: "component-instance-anchor", data: { instanceId: "pinion" } },
      { id: "gear-anchor", kind: "component-instance-anchor", data: { instanceId: "gear" } }
    ],
    relationships: [{
      id: "external-mesh",
      kind: "mechanical.external-pitch-mesh",
      from: { entityId: "pinion-anchor" },
      to: { entityId: "gear-anchor" },
      data: { centerDistance: { value: oracle.centerDistance, unit: "mm" } }
    }],
    instances: [
      {
        id: "pinion",
        definitionId: "gear",
        parameters: {
          toothCount: { literal: oracle.T1 },
          pitchDiameter: { literal: { value: oracle.d1, unit: "mm" } }
        },
        transform: { translation: { x: 0, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "gear",
        definitionId: "gear",
        parameters: {
          toothCount: { literal: oracle.T2 },
          pitchDiameter: { literal: { value: oracle.d2, unit: "mm" } }
        },
        transform: { translation: { x: oracle.centerDistance, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" }
      }
    ],
    connections: [{
      id: "external-mesh",
      from: { instanceId: "pinion", portId: "mesh" },
      to: { instanceId: "gear", portId: "mesh" }
    }]
  };
}

/** Domain-specific guard: physical gear pitch geometry cannot be scaled, reflected, or repositioned arbitrarily. */
export function validateSpurGearComposition(input, oracle) {
  validateSpatialComposition(input);
  if (!oracle || !Number.isFinite(oracle.centerDistance)) {
    throw new TypeError("The independent gear-pitch oracle is required to validate physical composition.");
  }
  const assembly = input.definitions.find(definition => definition.id === "gear-pair");
  if (!assembly || assembly.domain?.representation !== "physical-geometry" || assembly.frame?.unit !== "mm" ||
      assembly.instances.length !== 2) {
    throw new TypeError("A physical spur-gear pitch mesh requires one mm-frame assembly and exactly two gear instances.");
  }
  const gearDefinition = input.definitions.find(definition => definition.id === "gear");
  const meshPort = gearDefinition?.ports.find(item => item.id === "mesh");
  const shaftPort = gearDefinition?.ports.find(item => item.id === "shaft");
  const toothCountParameter = gearDefinition?.parameters.find(item => item.id === "toothCount");
  const pitchDiameterParameter = gearDefinition?.parameters.find(item => item.id === "pitchDiameter");
  if (gearDefinition?.domain?.representation !== "physical-geometry" || gearDefinition.frame?.unit !== "mm" ||
      toothCountParameter?.type !== "number" || pitchDiameterParameter?.type !== "quantity" || pitchDiameterParameter.unit !== "mm" ||
      shaftPort?.typeId !== "mechanical.rotational-shaft" || shaftPort.direction !== "inout" ||
      meshPort?.typeId !== "mechanical.external-pitch-mesh" || meshPort.direction !== "inout" ||
      meshPort.cardinality.min !== 1 || meshPort.cardinality.max !== 1) {
    throw new TypeError("The reusable gear definition must expose one typed physical pitch-mesh port in the mm frame.");
  }
  if (assembly.relationships.length !== 1 || assembly.relationships[0].id !== "external-mesh" ||
      assembly.relationships[0].kind !== "mechanical.external-pitch-mesh" ||
      assembly.relationships[0].from.entityId !== "pinion-anchor" ||
      assembly.relationships[0].to.entityId !== "gear-anchor" ||
      assembly.relationships[0].data?.centerDistance?.unit !== "mm" ||
      !close(assembly.relationships[0].data?.centerDistance?.value, oracle.centerDistance)) {
    throw new TypeError("The assembly must declare the independently verified external-mesh relationship.");
  }
  const instances = new Map(assembly.instances.map(instance => [instance.id, instance]));
  for (const [instanceId, toothCount, pitchDiameter, x] of [
    ["pinion", oracle.T1, oracle.d1, 0],
    ["gear", oracle.T2, oracle.d2, oracle.centerDistance]
  ]) {
    const instance = instances.get(instanceId);
    if (!instance || instance.definitionId !== "gear") throw new TypeError(`Missing reusable gear instance [${instanceId}].`);
    const parameters = instance.parameters ?? {};
    if (parameters.toothCount?.literal !== toothCount ||
        parameters.pitchDiameter?.literal?.unit !== "mm" ||
        !close(parameters.pitchDiameter?.literal?.value, pitchDiameter)) {
      throw new RangeError(`Gear instance [${instanceId}] does not carry its independently derived parameters.`);
    }
    const transform = instance.transform ?? {};
    const translation = transform.translation ?? { x: 0, y: 0, unit: "mm" };
    if ((transform.scale ?? 1) !== 1 || (transform.reflection ?? "none") !== "none" ||
        (transform.rotationRadians ?? 0) !== 0 || translation.unit !== "mm" ||
        !close(translation.x, x) || !close(translation.y, 0)) {
      throw new RangeError(`Physical gear instance [${instanceId}] violates the rigid pitch-mesh placement contract.`);
    }
  }
  if (assembly.connections.length !== 1 ||
      assembly.connections[0].from.instanceId !== "pinion" ||
      assembly.connections[0].from.portId !== "mesh" ||
      assembly.connections[0].to.instanceId !== "gear" ||
      assembly.connections[0].to.portId !== "mesh") {
    throw new TypeError("The gear pair requires one explicit pinion-to-gear mesh-port connection.");
  }
  return true;
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function applyPoint(matrix, point) {
  const [a, b, c, d, e, f] = matrix;
  return { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
}

/**
 * Build an opt-in recursive composition, physical projection, and preservation
 * layout. This is not yet wired into the production problem renderer.
 */
export function createSpurGearRecursiveSpatialView(system) {
  const oracle = deriveSpurGearPitchOracle(system);
  const composition = createSpatialComposition({
    schemaVersion: 1,
    id: "spur-gear-pitch-mesh",
    definitions: [gearDefinition(), gearPairDefinition(oracle)],
    root: { id: "root", definitionId: "gear-pair", parameters: {} }
  });
  validateSpurGearComposition(composition, oracle);
  const resolvedComposition = resolveSpatialComposition(composition);
  const pinion = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/pinion");
  const gear = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/gear");
  if (!pinion || !gear) throw new TypeError("Resolved gear instances are incomplete.");

  const pinionDiameter = pinion.parameters.pitchDiameter;
  const gearDiameter = gear.parameters.pitchDiameter;
  if (pinionDiameter?.unit !== "mm" || gearDiameter?.unit !== "mm" ||
      !close(pinionDiameter.value, oracle.d1) || !close(gearDiameter.value, oracle.d2) ||
      pinion.parameters.toothCount !== oracle.T1 || gear.parameters.toothCount !== oracle.T2) {
    throw new RangeError("Resolved reusable gear parameters do not match the independent tooth-count oracle.");
  }
  const r1 = pinionDiameter.value / 2;
  const r2 = gearDiameter.value / 2;
  const center1 = applyPoint(pinion.matrix, { x: 0, y: 0 });
  const center2 = applyPoint(gear.matrix, { x: 0, y: 0 });
  const pitchPoint = { x: center1.x + r1, y: center1.y };
  const separation = Math.hypot(center2.x - center1.x, center2.y - center1.y);
  const pitchToGear = Math.hypot(center2.x - pitchPoint.x, center2.y - pitchPoint.y);
  if (!close(separation, oracle.centerDistance) || !close(pitchToGear, r2)) {
    throw new RangeError("Resolved component transforms violate external pitch-circle tangency.");
  }

  const circleNode = (id, center, radius) => ({
    id,
    geometry: { kind: "circle", center, radius, unit: "mm" },
    bounds: { x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius }
  });
  const projection = {
    schemaVersion: 1,
    id: "spur-gear-pitch-projection",
    validation: { status: "valid", validatorId: "machine-design.spur-gear.pitch-mesh", version: "1" },
    representation: { id: "mechanical.external-pitch-mesh", semanticClass: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
    nodes: [
      circleNode("pinion", center1, r1),
      circleNode("gear", center2, r2),
      {
        id: "pitch-point",
        label: "P",
        geometry: { kind: "point", position: pitchPoint, unit: "mm" },
        bounds: { x: pitchPoint.x, y: pitchPoint.y, width: 0, height: 0 }
      }
    ],
    edges: [{ id: "external-mesh", from: "pinion", to: "gear", relation: "external-tangent" }],
    annotations: [{
      id: "center-distance",
      kind: "dimension",
      from: center1,
      to: center2,
      offset: -Math.max(r1, r2) * 1.25,
      label: "C"
    }]
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createPhysicalPreservationStrategy()],
    requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
  });
  return deepFreeze({ composition, resolvedComposition, projection, layout, oracle });
}
