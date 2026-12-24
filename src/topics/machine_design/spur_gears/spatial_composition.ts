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
import type {
  SpatialCompositionInput,
  SpatialDefinition,
  SpatialResolvedComposition,
  SpatialResolvedInstance,
  SpatialQuantity
} from "../../../core/spatial_composition.js";
import {
  createPhysicalPreservationStrategy,
  resolveSpatialLayout
} from "../../../core/spatial_layout.js";
import type { SpatialLayoutStrategy, SpatialProjection } from "../../../core/spatial_layout.js";

type SpurGearSystem = Readonly<Record<string, unknown>> & {
  readonly sys: string;
  readonly _u?: Readonly<Record<string, string>>;
};
type SpurGearPitchOracle = Readonly<{
  T1: number; T2: number; d1: number; d2: number;
  r1: number; r2: number; centerDistance: number; unit: "mm";
}>;
type SpatialPoint = Readonly<{ x: number; y: number }>;
type GearParameterSet = Readonly<{
  toothCount: number;
  pitchDiameter: SpatialQuantity;
}>;
type SpurGearResolvedInstance = SpatialResolvedInstance & {
  readonly parameters: Readonly<Record<string, unknown>>;
};

const FRAME = Object.freeze({
  dimension: 2 as const,
  coordinateSystem: "cartesian" as const,
  unit: "mm",
  handedness: "right" as const
});
const close = (actual: number, expected: number): boolean =>
  Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1e-8, Math.abs(expected) * 1e-10);

function numericValue(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(path + " must be a finite number.");
  }
  return value;
}

function requirePositive(value: number, path: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(path + " must be positive and finite.");
}

function normalizeLength(value: unknown, unit: unknown, path: string): number {
  const numeric = numericValue(value, path);
  requirePositive(numeric, path);
  if (typeof unit !== "string" || !unit.trim()) throw new TypeError(path + " requires a declared length unit.");
  const normalized = convertUnitValue(numeric, unit, "mm", DIMENSIONS.LENGTH);
  requirePositive(normalized, path + " (normalized)");
  return normalized;
}

/**
 * Independent tooth-count oracle. It does not use the diagram adapter's
 * D_P1/D_P2/C values as expected values.
 */
export function deriveSpurGearPitchOracle(system: SpurGearSystem): SpurGearPitchOracle {
  if (!system || typeof system !== "object") throw new TypeError("A spur-gear system is required.");
  if (!["SI", "US", "MIXED"].includes(system.sys)) {
    throw new RangeError("Spur-gear system must declare SI, US, or MIXED display-unit mode.");
  }
  const T1 = numericValue(system.T_1, "T_1"), T2 = numericValue(system.T_2, "T_2");
  if (!Number.isInteger(T1) || T1 <= 0 || !Number.isInteger(T2) || T2 <= 0) {
    throw new RangeError("Spur-gear tooth counts must be positive integers.");
  }
  const module = normalizeLength(system.m, system._u?.m ?? "mm", "module");
  const diametralPitch = numericValue(system.P_d, "P_d");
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
  const expected = { d1, d2, centerDistance };
  for (const key of ["d1", "d2", "centerDistance"] as const) {
    if (!close(observed[key], expected[key])) {
      throw new RangeError("Spur-gear source state violates the independent " + key + " tooth-count relation.");
    }
  }
  const r1 = d1 / 2, r2 = d2 / 2;
  if (!close(centerDistance, r1 + r2)) {
    throw new RangeError("External pitch mesh requires center distance equal to the sum of pitch radii.");
  }
  return Object.freeze({ T1, T2, d1, d2, r1, r2, centerDistance, unit: "mm" });
}

function gearDefinition(): SpatialDefinition {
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
        id: "shaft", typeId: "mechanical.rotational-shaft", direction: "inout",
        cardinality: { min: 0, max: 1 }, attachment: { entityId: "shaft-axis", feature: "axis" }
      },
      {
        id: "mesh", typeId: "mechanical.external-pitch-mesh", direction: "inout",
        cardinality: { min: 1, max: 1 }, attachment: { entityId: "pitch-circle", feature: "pitch-circle" }
      }
    ]
  };
}

function gearPairDefinition(oracle: SpurGearPitchOracle): SpatialDefinition {
  return {
    id: "gear-pair",
    domain: { id: "mechanical.spur-gear-assembly", representation: "physical-geometry" },
    frame: FRAME,
    entities: [
      { id: "pinion-anchor", kind: "component-instance-anchor", data: { instanceId: "pinion" } },
      { id: "gear-anchor", kind: "component-instance-anchor", data: { instanceId: "gear" } }
    ],
    relationships: [{
      id: "external-mesh", kind: "mechanical.external-pitch-mesh",
      from: { entityId: "pinion-anchor" }, to: { entityId: "gear-anchor" },
      data: { centerDistance: { value: oracle.centerDistance, unit: "mm" } }
    }],
    instances: [
      {
        id: "pinion", definitionId: "gear",
        parameters: {
          toothCount: { literal: oracle.T1 },
          pitchDiameter: { literal: { value: oracle.d1, unit: "mm" } }
        },
        transform: { translation: { x: 0, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "gear", definitionId: "gear",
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

function requireRecord(value: unknown, path: string): Readonly<Record<string, unknown>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(path + " must be an object.");
  }
  return value as Readonly<Record<string, unknown>>;
}

function requireQuantity(value: unknown, path: string): SpatialQuantity {
  const record = requireRecord(value, path);
  const amount = numericValue(record.value, path + ".value");
  if (typeof record.unit !== "string" || !record.unit.trim()) {
    throw new TypeError(path + ".unit must be a non-empty unit.");
  }
  return { value: amount, unit: record.unit };
}

function requirePoint(value: unknown, path: string): SpatialPoint {
  const record = requireRecord(value, path);
  return { x: numericValue(record.x, path + ".x"), y: numericValue(record.y, path + ".y") };
}

/** Domain-specific guard: physical gear pitch geometry cannot be scaled, reflected, or repositioned arbitrarily. */
export function validateSpurGearComposition(input: SpatialCompositionInput, oracle: SpurGearPitchOracle): true {
  validateSpatialComposition(input);
  if (!oracle || !Number.isFinite(oracle.centerDistance)) {
    throw new TypeError("The independent gear-pitch oracle is required to validate physical composition.");
  }
  const assembly = input.definitions.find(definition => definition.id === "gear-pair");
  if (!assembly || assembly.domain?.representation !== "physical-geometry" || assembly.frame?.unit !== "mm" ||
      assembly.instances?.length !== 2) {
    throw new TypeError("A physical spur-gear pitch mesh requires one mm-frame assembly and exactly two gear instances.");
  }
  const gear = input.definitions.find(definition => definition.id === "gear");
  const meshPort = gear?.ports?.find(item => item.id === "mesh");
  const shaftPort = gear?.ports?.find(item => item.id === "shaft");
  const toothCountParameter = gear?.parameters?.find(item => item.id === "toothCount");
  const pitchDiameterParameter = gear?.parameters?.find(item => item.id === "pitchDiameter");
  if (gear?.domain?.representation !== "physical-geometry" || gear.frame?.unit !== "mm" ||
      toothCountParameter?.type !== "number" || pitchDiameterParameter?.type !== "quantity" || pitchDiameterParameter.unit !== "mm" ||
      shaftPort?.typeId !== "mechanical.rotational-shaft" || shaftPort.direction !== "inout" ||
      meshPort?.typeId !== "mechanical.external-pitch-mesh" || meshPort.direction !== "inout" ||
      meshPort.cardinality.min !== 1 || meshPort.cardinality.max !== 1) {
    throw new TypeError("The reusable gear definition must expose one typed physical pitch-mesh port in the mm frame.");
  }
  const relationships = assembly.relationships ?? [];
  const relationship = relationships[0];
  if (relationships.length !== 1 || relationship?.id !== "external-mesh" ||
      relationship.kind !== "mechanical.external-pitch-mesh" ||
      relationship.from.entityId !== "pinion-anchor" || relationship.to.entityId !== "gear-anchor" ||
      requireQuantity(relationship.data?.centerDistance, "external mesh center distance").unit !== "mm" ||
      !close(requireQuantity(relationship.data?.centerDistance, "external mesh center distance").value, oracle.centerDistance)) {
    throw new TypeError("The assembly must declare the independently verified external-mesh relationship.");
  }
  const instances = new Map((assembly.instances ?? []).map(instance => [instance.id, instance]));
  const expectedInstances = [
    { id: "pinion", toothCount: oracle.T1, pitchDiameter: oracle.d1, x: 0 },
    { id: "gear", toothCount: oracle.T2, pitchDiameter: oracle.d2, x: oracle.centerDistance }
  ] as const;
  for (const expected of expectedInstances) {
    const instance = instances.get(expected.id);
    if (!instance || instance.definitionId !== "gear") {
      throw new TypeError("Missing reusable gear instance [" + expected.id + "].");
    }
    const parameters = instance.parameters ?? {};
    const pitchDiameter = requireQuantity(parameters.pitchDiameter?.literal, expected.id + ".pitchDiameter");
    if (parameters.toothCount?.literal !== expected.toothCount || pitchDiameter.unit !== "mm" ||
        !close(pitchDiameter.value, expected.pitchDiameter)) {
      throw new RangeError("Gear instance [" + expected.id + "] does not carry its independently derived parameters.");
    }
    const transform = requireRecord(instance.transform, expected.id + ".transform");
    const translation = requireRecord(transform.translation, expected.id + ".translation");
    if ((transform.scale ?? 1) !== 1 || (transform.reflection ?? "none") !== "none" ||
        (transform.rotationRadians ?? 0) !== 0 || translation.unit !== "mm" ||
        !close(numericValue(translation.x, expected.id + ".translation.x"), expected.x) ||
        !close(numericValue(translation.y, expected.id + ".translation.y"), 0)) {
      throw new RangeError("Physical gear instance [" + expected.id + "] violates the rigid pitch-mesh placement contract.");
    }
  }
  const connections = assembly.connections ?? [];
  const connection = connections[0];
  if (connections.length !== 1 || connection?.from.instanceId !== "pinion" ||
      connection.from.portId !== "mesh" || connection.to.instanceId !== "gear" ||
      connection.to.portId !== "mesh") {
    throw new TypeError("The gear pair requires one explicit pinion-to-gear mesh-port connection.");
  }
  return true;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function applyPoint(matrix: readonly [number, number, number, number, number, number], point: SpatialPoint): SpatialPoint {
  const [a, b, c, d, e, f] = matrix;
  return { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
}

function requireResolvedGear(instance: SpatialResolvedInstance | undefined, path: string): {
  readonly toothCount: number; readonly pitchDiameter: SpatialQuantity; readonly matrix: readonly [number, number, number, number, number, number];
} {
  if (!instance) throw new TypeError("Resolved gear instance [" + path + "] is missing.");
  const toothCount = numericValue(instance.parameters.toothCount, path + ".toothCount");
  const pitchDiameter = requireQuantity(instance.parameters.pitchDiameter, path + ".pitchDiameter");
  if (instance.matrix.length !== 6) throw new TypeError(path + " has an invalid affine matrix.");
  return { toothCount, pitchDiameter, matrix: instance.matrix };
}

/**
 * Build an opt-in recursive composition, physical projection, and preservation
 * layout. This is not yet wired into the production problem renderer.
 */
export function createSpurGearRecursiveSpatialView(system: SpurGearSystem): Readonly<{
  composition: SpatialCompositionInput;
  resolvedComposition: SpatialResolvedComposition;
  projection: SpatialProjection;
  layout: Readonly<{ strategy: SpatialLayoutStrategy; [key: string]: unknown }>;
  oracle: SpurGearPitchOracle;
}> {
  const oracle = deriveSpurGearPitchOracle(system);
  const composition = createSpatialComposition({
    schemaVersion: 1,
    id: "spur-gear-pitch-mesh",
    definitions: [gearDefinition(), gearPairDefinition(oracle)],
    root: { id: "root", definitionId: "gear-pair", parameters: {} }
  });
  validateSpurGearComposition(composition, oracle);
  const resolvedComposition = resolveSpatialComposition(composition);
  const pinionInstance = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/pinion");
  const gearInstance = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/gear");
  const pinion = requireResolvedGear(pinionInstance, "root/pinion");
  const gear = requireResolvedGear(gearInstance, "root/gear");
  if (pinion.pitchDiameter.unit !== "mm" || gear.pitchDiameter.unit !== "mm" ||
      !close(pinion.pitchDiameter.value, oracle.d1) || !close(gear.pitchDiameter.value, oracle.d2) ||
      pinion.toothCount !== oracle.T1 || gear.toothCount !== oracle.T2) {
    throw new RangeError("Resolved reusable gear parameters do not match the independent tooth-count oracle.");
  }
  const r1 = pinion.pitchDiameter.value / 2;
  const r2 = gear.pitchDiameter.value / 2;
  const center1 = applyPoint(pinion.matrix, { x: 0, y: 0 });
  const center2 = applyPoint(gear.matrix, { x: 0, y: 0 });
  const pitchPoint = { x: center1.x + r1, y: center1.y };
  const separation = Math.hypot(center2.x - center1.x, center2.y - center1.y);
  const pitchToGear = Math.hypot(center2.x - pitchPoint.x, center2.y - pitchPoint.y);
  if (!close(separation, oracle.centerDistance) || !close(pitchToGear, r2)) {
    throw new RangeError("Resolved component transforms violate external pitch-circle tangency.");
  }
  const circleNode = (id: string, center: SpatialPoint, radius: number) => ({
    id,
    geometry: { kind: "circle", center, radius, unit: "mm" },
    bounds: { x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius }
  });
  const projection: SpatialProjection = {
    schemaVersion: 1,
    id: "spur-gear-pitch-projection",
    validation: { status: "valid", validatorId: "machine-design.spur-gear.pitch-mesh", version: "1" },
    representation: { id: "mechanical.external-pitch-mesh", semanticClass: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
    nodes: [
      circleNode("pinion", center1, r1),
      circleNode("gear", center2, r2),
      {
        id: "pitch-point", label: "P",
        geometry: { kind: "point", position: pitchPoint, unit: "mm" },
        bounds: { x: pitchPoint.x, y: pitchPoint.y, width: 0, height: 0 }
      }
    ],
    edges: [{ id: "external-mesh", from: "pinion", to: "gear", relation: "external-tangent" }],
    annotations: [{
      id: "center-distance", kind: "dimension", from: center1, to: center2,
      offset: -Math.max(r1, r2) * 1.25, label: "C"
    }]
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createPhysicalPreservationStrategy()],
    requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
  });
  return deepFreeze({ composition, resolvedComposition, projection, layout, oracle });
}
