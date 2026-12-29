/**
 * Domain-owned open-belt pitch-geometry extension.
 * Shared composition, layout and rendering layers remain unaware of belt-drive rules.
 */
import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition,
  type SpatialCompositionInput,
  type SpatialDefinition,
  type SpatialFrame,
  type SpatialResolvedComposition,
  type SpatialResolvedInstance
} from "../core/spatial/spatial_composition.js";
import {
  createPhysicalPreservationStrategy,
  resolveSpatialLayout,
  type SpatialProjection,
  type SpatialProjectionNode,
  type SpatialLayoutResult
} from "../core/spatial/spatial_layout.js";

export interface OpenBeltOracleInput {
  readonly driverPitchDiameter: number;
  readonly drivenPitchDiameter: number;
  readonly centerDistance: number;
}

export interface OpenBeltOracle {
  readonly r1: number;
  readonly r2: number;
  readonly centerDistance: number;
  readonly speedRatio: number;
  readonly approximatePitchLength: number;
}

export interface OpenBeltSpatialView {
  readonly composition: SpatialCompositionInput;
  readonly resolvedComposition: SpatialResolvedComposition;
  readonly projection: SpatialProjection;
  readonly layout: Readonly<SpatialLayoutResult>;
  readonly oracle: OpenBeltOracle;
}

interface Point2D { readonly x: number; readonly y: number }
interface BeltTransform {
  readonly translation: Readonly<{ x: number; y: number; unit: string }>;
  readonly rotationRadians: number;
  readonly scale: number;
  readonly reflection: "none" | "x" | "y";
}
interface BeltInstance {
  readonly id: string;
  readonly definitionId: string;
  readonly transform?: Readonly<Record<string, unknown>>;
}
interface BeltAssembly extends SpatialDefinition {
  readonly instances?: readonly BeltInstance[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function finitePositive(value: unknown, path: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(path + " must be positive and finite.");
  }
}

function close(a: number, b: number): boolean {
  return Number.isFinite(a) && Math.abs(a - b) <= Math.max(1e-8, Math.abs(b) * 1e-10);
}

function readBeltTransform(value: unknown, path: string): BeltTransform {
  if (!isRecord(value) || !isRecord(value.translation)) {
    throw new TypeError(path + " requires a validated pulley transform.");
  }
  const translation = value.translation;
  const x = translation.x;
  const y = translation.y;
  const unit = translation.unit;
  const rotationRadians = value.rotationRadians;
  const scale = value.scale;
  const reflection = value.reflection;
  if (typeof x !== "number" || !Number.isFinite(x) ||
      typeof y !== "number" || !Number.isFinite(y) || unit !== "mm" ||
      typeof rotationRadians !== "number" || !Number.isFinite(rotationRadians) ||
      typeof scale !== "number" || !Number.isFinite(scale) ||
      (reflection !== "none" && reflection !== "x" && reflection !== "y")) {
    throw new TypeError(path + " contains an invalid pulley transform.");
  }
  return { translation: { x, y, unit }, rotationRadians, scale, reflection };
}

const FRAME: SpatialFrame = Object.freeze({
  dimension: 2,
  coordinateSystem: "cartesian",
  unit: "mm",
  handedness: "right"
});

export function deriveOpenBeltOracle(input: OpenBeltOracleInput): OpenBeltOracle {
  const driverPitchDiameter: unknown = input?.driverPitchDiameter;
  const drivenPitchDiameter: unknown = input?.drivenPitchDiameter;
  const centerDistance: unknown = input?.centerDistance;
  finitePositive(driverPitchDiameter, "driverPitchDiameter");
  finitePositive(drivenPitchDiameter, "drivenPitchDiameter");
  finitePositive(centerDistance, "centerDistance");
  const r1 = driverPitchDiameter / 2;
  const r2 = drivenPitchDiameter / 2;
  if (centerDistance <= Math.abs(r1 - r2)) {
    throw new RangeError("Open-belt center distance must exceed the absolute pitch-radius difference.");
  }
  const ratio = driverPitchDiameter / drivenPitchDiameter;
  const beltLength = 2 * centerDistance +
    Math.PI / 2 * (driverPitchDiameter + drivenPitchDiameter) +
    (driverPitchDiameter - drivenPitchDiameter) ** 2 / (4 * centerDistance);
  finitePositive(beltLength, "derived beltLength");
  return Object.freeze({
    r1,
    r2,
    centerDistance,
    speedRatio: ratio,
    approximatePitchLength: beltLength
  });
}

function pulleyDefinition(): SpatialDefinition {
  return {
    id: "pulley",
    domain: { id: "mechanical.open-belt-pulley", representation: "physical-geometry" },
    frame: FRAME,
    parameters: [{ id: "pitchDiameter", type: "quantity", unit: "mm", required: true }],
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
        id: "belt-contact",
        typeId: "mechanical.flexible-belt-contact",
        direction: "inout",
        cardinality: { min: 1, max: 1 },
        attachment: { entityId: "pitch-circle", feature: "pitch-circle" }
      }
    ]
  };
}

function assemblyDefinition(oracle: OpenBeltOracle): SpatialDefinition {
  return {
    id: "open-belt-drive",
    domain: { id: "mechanical.open-belt-drive", representation: "physical-geometry" },
    frame: FRAME,
    entities: [
      { id: "driver-anchor", kind: "component-instance-anchor", data: { instanceId: "driver" } },
      { id: "driven-anchor", kind: "component-instance-anchor", data: { instanceId: "driven" } }
    ],
    relationships: [{
      id: "belt-transmission",
      kind: "mechanical.open-belt-transmission",
      from: { entityId: "driver-anchor" },
      to: { entityId: "driven-anchor" },
      data: { centerDistance: { value: oracle.centerDistance, unit: "mm" } }
    }],
    instances: [
      {
        id: "driver",
        definitionId: "pulley",
        parameters: { pitchDiameter: { literal: { value: oracle.r1 * 2, unit: "mm" } } },
        transform: {
          translation: { x: 0, y: 0, unit: "mm" },
          rotationRadians: 0,
          scale: 1,
          reflection: "none"
        }
      },
      {
        id: "driven",
        definitionId: "pulley",
        parameters: { pitchDiameter: { literal: { value: oracle.r2 * 2, unit: "mm" } } },
        transform: {
          translation: { x: oracle.centerDistance, y: 0, unit: "mm" },
          rotationRadians: 0,
          scale: 1,
          reflection: "none"
        }
      }
    ],
    connections: [{
      id: "belt-loop",
      from: { instanceId: "driver", portId: "belt-contact" },
      to: { instanceId: "driven", portId: "belt-contact" }
    }]
  };
}

export function validateOpenBeltComposition(composition: SpatialCompositionInput, oracle: OpenBeltOracle): true {
  validateSpatialComposition(composition);
  if (!oracle || !Number.isFinite(oracle.centerDistance)) {
    throw new TypeError("Independent belt-drive oracle required.");
  }
  const pulley = composition.definitions.find(definition => definition.id === "pulley");
  const assembly = composition.definitions.find(definition => definition.id === "open-belt-drive") as BeltAssembly | undefined;
  if (!pulley || pulley.domain?.id !== "mechanical.open-belt-pulley" ||
      pulley.ports?.find(port => port.id === "belt-contact")?.typeId !== "mechanical.flexible-belt-contact" ||
      !assembly || assembly.instances?.length !== 2 || assembly.connections?.length !== 1) {
    throw new TypeError("Open belt drive requires two reusable pulleys joined by one typed belt connection.");
  }
  const instances = assembly.instances;
  const driver = instances.find(instance => instance.id === "driver");
  const driven = instances.find(instance => instance.id === "driven");
  if (!driver || !driven || driver.definitionId !== "pulley" || driven.definitionId !== "pulley") {
    throw new TypeError("Both belt-drive components must reuse the pulley definition.");
  }
  const driverTransform = readBeltTransform(driver.transform, "instances.driver.transform");
  const drivenTransform = readBeltTransform(driven.transform, "instances.driven.transform");
  if (driverTransform.scale !== 1 || drivenTransform.scale !== 1 ||
      driverTransform.reflection !== "none" || drivenTransform.reflection !== "none" ||
      !close(drivenTransform.translation.x - driverTransform.translation.x, oracle.centerDistance) ||
      !close(drivenTransform.translation.y, driverTransform.translation.y)) {
    throw new RangeError("Pulley poses violate the physical center-distance invariant.");
  }
  return true;
}

function readPitchRadius(instance: SpatialResolvedInstance, expected: number): number {
  const diameter = instance.parameters.pitchDiameter;
  if (!isRecord(diameter) || diameter.unit !== "mm" ||
      typeof diameter.value !== "number" || !Number.isFinite(diameter.value) ||
      !close(diameter.value / 2, expected)) {
    throw new RangeError("Resolved pulley pitch diameter does not match the independent oracle.");
  }
  return diameter.value / 2;
}

function circleNode(id: string, center: Point2D, radius: number): SpatialProjectionNode {
  return {
    id,
    geometry: { kind: "circle", center, radius, unit: "mm" },
    bounds: { x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius }
  };
}

export function createOpenBeltSpatialView(input: OpenBeltOracleInput): OpenBeltSpatialView {
  const oracle = deriveOpenBeltOracle(input);
  const composition = createSpatialComposition({
    schemaVersion: 1,
    id: "open-belt-drive",
    definitions: [pulleyDefinition(), assemblyDefinition(oracle)],
    root: { id: "root", definitionId: "open-belt-drive", parameters: {} }
  });
  validateOpenBeltComposition(composition, oracle);
  const resolvedComposition = resolveSpatialComposition(composition);
  const driver = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/driver");
  const driven = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/driven");
  if (!driver || !driven) throw new TypeError("Resolved pulley instances are incomplete.");

  const r1 = readPitchRadius(driver, oracle.r1);
  const r2 = readPitchRadius(driven, oracle.r2);
  const center1: Point2D = { x: driver.matrix[4], y: driver.matrix[5] };
  const center2: Point2D = { x: driven.matrix[4], y: driven.matrix[5] };
  const separation = Math.hypot(center2.x - center1.x, center2.y - center1.y);
  if (!close(separation, oracle.centerDistance)) throw new RangeError("Resolved pulley centers violate the oracle.");

  const projection: SpatialProjection = {
    schemaVersion: 1,
    id: "open-belt-drive-pitch-projection",
    validation: {
      status: "valid",
      validatorId: "mechanical.open-belt-drive.pitch-geometry",
      version: "1"
    },
    representation: { id: "mechanical.open-belt-drive", semanticClass: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
    nodes: [circleNode("driver-pulley", center1, r1), circleNode("driven-pulley", center2, r2)],
    edges: [{
      id: "belt-centerline",
      from: "driver-pulley",
      to: "driven-pulley",
      relation: "belt-transmission"
    }],
    annotations: [
      {
        id: "center-distance",
        kind: "dimension",
        from: center1,
        to: center2,
        offset: -Math.max(r1, r2) * 1.2,
        label: "C"
      },
      {
        id: "belt-length",
        kind: "label",
        text: "Approx. pitch length: " + oracle.approximatePitchLength.toFixed(2) + " mm",
        position: { x: (center1.x + center2.x) / 2, y: -Math.max(r1, r2) * 1.6 },
        anchor: "middle"
      }
    ],
    caption: "Open-belt pitch-pulley geometry. The belt wrap path and contact angles are omitted; the centerline is a relationship marker, not the belt path."
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createPhysicalPreservationStrategy()],
    requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
  });
  return Object.freeze({ composition, resolvedComposition, projection, layout, oracle });
}
