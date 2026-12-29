/**
 * Recursive physical composition and projection for a Lamé thick-cylinder
 * radial section. The canonical topic system remains the source of all values.
 */
import { convertUnitValue } from "../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../core/physics/dimensions.js";
import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition
} from "../../../../core/spatial/spatial_composition.js";
import type {
  SpatialAffineMatrix,
  SpatialCompositionInput,
  SpatialDefinition,
  SpatialPort,
  SpatialResolvedInstance
} from "../../../../core/spatial/spatial_composition.js";
import {
  createPhysicalPreservationStrategy,
  resolveSpatialLayout
} from "../../../../core/spatial/spatial_layout.js";
import type { SpatialProjection } from "../../../../core/spatial/spatial_layout.js";
import type { ProjectedTopicSystem } from "../../../../core/knowledge/topic_system_projection.js";

export interface ThickCylinderOracle {
  readonly ri: number;
  readonly ro: number;
  readonly thickness: number;
  readonly unit: "mm";
}

const FRAME = Object.freeze({ dimension: 2 as const, coordinateSystem: "cartesian" as const, unit: "mm", handedness: "right" as const });
const close = (actual: number, expected: number): boolean =>
  Number.isFinite(actual) && Math.abs(actual - expected) <= Math.max(1e-8, Math.abs(expected) * 1e-10);

function positive(value: unknown, path: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new RangeError(`${path} must be positive and finite.`);
}

function lengthMm(value: unknown, unit: unknown, path: string): number {
  positive(value, path);
  if (typeof unit !== "string" || !unit.trim()) throw new TypeError(`${path} requires a declared length unit.`);
  const normalized = convertUnitValue(value, unit, "mm", DIMENSIONS.LENGTH);
  positive(normalized, `${path} (normalized)`);
  return normalized;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isQuantity(value: unknown): value is { readonly value: number; readonly unit: string } {
  return isRecord(value) && typeof value.value === "number" && typeof value.unit === "string";
}

/** Independently recompute the radial-section geometry from the topic state. */
export function deriveThickCylinderOracle(system: ProjectedTopicSystem): Readonly<ThickCylinderOracle> {
  if (!system || !["SI", "US", "MIXED"].includes(system.sys)) {
    throw new TypeError("A thick-cylinder SI, US, or MIXED topic system is required.");
  }
  const ri = lengthMm(system.r_i, system._u?.r_i, "system.r_i");
  const ro = lengthMm(system.r_o, system._u?.r_o, "system.r_o");
  const thickness = lengthMm(system.t, system._u?.t, "system.t");
  const innerDiameter = lengthMm(system.D_i, system._u?.D_i, "system.D_i");
  const outerDiameter = lengthMm(system.D_o, system._u?.D_o, "system.D_o");
  if (ro <= ri || !close(innerDiameter, 2 * ri) || !close(outerDiameter, 2 * ro) ||
      !close(thickness, ro - ri)) {
    throw new RangeError("Lamé radial geometry must satisfy D_i = 2r_i, D_o = 2r_o, and t = r_o - r_i.");
  }
  return Object.freeze({ ri, ro, thickness, unit: "mm" });
}

function circularBoundaryDefinition(): SpatialDefinition {
  return {
    id: "circular-boundary",
    domain: { id: "mechanical.cylindrical-boundary", representation: "physical-geometry" },
    frame: FRAME,
    parameters: [{ id: "radius", type: "quantity", unit: "mm", required: true }],
    entities: [
      { id: "axis", kind: "axis", data: { origin: { x: 0, y: 0 }, direction: { x: 1, y: 0 } } },
      { id: "circumference", kind: "circle", data: { center: { x: 0, y: 0 }, radiusParameter: "radius" } }
    ],
    ports: [{
      id: "surface",
      typeId: "mechanical.cylindrical-surface",
      direction: "inout",
      cardinality: { min: 0, max: 1 },
      attachment: { entityId: "circumference", feature: "radial-boundary" }
    }]
  };
}

function cylinderSectionDefinition(oracle: Readonly<ThickCylinderOracle>): SpatialDefinition {
  return {
    id: "cylinder-section",
    domain: { id: "mechanical.thick-cylinder", representation: "physical-geometry" },
    frame: FRAME,
    entities: [
      { id: "bore-anchor", kind: "component-instance-anchor", data: { instanceId: "bore" } },
      { id: "outer-wall-anchor", kind: "component-instance-anchor", data: { instanceId: "outer-wall" } }
    ],
    relationships: [{
      id: "concentric-shell",
      kind: "mechanical.concentric-shell",
      from: { entityId: "bore-anchor" },
      to: { entityId: "outer-wall-anchor" },
      data: {
        innerRadius: { value: oracle.ri, unit: "mm" },
        outerRadius: { value: oracle.ro, unit: "mm" },
        wallThickness: { value: oracle.thickness, unit: "mm" }
      }
    }],
    instances: [
      {
        id: "bore",
        definitionId: "circular-boundary",
        parameters: { radius: { literal: { value: oracle.ri, unit: "mm" } } },
        transform: { translation: { x: 0, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "outer-wall",
        definitionId: "circular-boundary",
        parameters: { radius: { literal: { value: oracle.ro, unit: "mm" } } },
        transform: { translation: { x: 0, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" }
      }
    ],
    connections: []
  };
}

/** Domain guard for the reusable concentric-boundary composition. */
export function validateThickCylinderComposition(input: SpatialCompositionInput, oracle: Readonly<ThickCylinderOracle>): true {
  validateSpatialComposition(input);
  if (!oracle || ![oracle.ri, oracle.ro, oracle.thickness].every(Number.isFinite) ||
      oracle.ri <= 0 || oracle.ro <= oracle.ri || !close(oracle.thickness, oracle.ro - oracle.ri)) {
    throw new TypeError("The independently derived positive Lamé radial-section oracle is required.");
  }
  if (input.root?.definitionId !== "cylinder-section") {
    throw new TypeError("The radial section must use the cylinder-section root definition.");
  }
  const boundary = input.definitions.find(definition => definition.id === "circular-boundary");
  const section = input.definitions.find(definition => definition.id === "cylinder-section");
  const radius = boundary?.parameters?.find(parameter => parameter.id === "radius");
  const surface = boundary?.ports?.find((port: SpatialPort) => port.id === "surface");
  if (boundary?.domain?.representation !== "physical-geometry" || boundary.frame?.unit !== "mm" ||
      radius?.type !== "quantity" || radius.unit !== "mm" ||
      surface?.typeId !== "mechanical.cylindrical-surface" || surface.direction !== "inout" ||
      surface.cardinality.min !== 0 || surface.cardinality.max !== 1) {
    throw new TypeError("The reusable circular-boundary definition must expose one typed mm radial-surface interface.");
  }
  if (section?.domain?.representation !== "physical-geometry" || section.frame?.unit !== "mm" ||
      section.instances?.length !== 2 || section.relationships?.length !== 1 ||
      section.relationships[0]!.kind !== "mechanical.concentric-shell" ||
      section.relationships[0]!.from.entityId !== "bore-anchor" ||
      section.relationships[0]!.to.entityId !== "outer-wall-anchor") {
    throw new TypeError("A thick-cylinder section requires two reusable boundaries and one concentric-shell relationship.");
  }
  const relationship = section.relationships[0]!;
  const relationshipData = relationship.data;
  for (const [key, expected] of [["innerRadius", oracle.ri], ["outerRadius", oracle.ro], ["wallThickness", oracle.thickness]] as const) {
    const rawEntry = isRecord(relationshipData) ? relationshipData[key] : undefined;
    const entry = isQuantity(rawEntry) ? rawEntry : undefined;
    if (entry?.unit !== "mm" || entry === undefined || !close(entry.value, expected)) {
      throw new RangeError(`The concentric-shell relationship has an invalid ${key}.`);
    }
  }
  const instances = new Map((section.instances ?? []).map(instance => [instance.id, instance]));
  for (const [id, expected] of [["bore", oracle.ri], ["outer-wall", oracle.ro]] as const) {
    const instance = instances.get(id);
    const parameter = instance?.parameters?.radius?.literal;
    const transform = instance?.transform ?? {};
    const translation = transform.translation ?? { x: 0, y: 0, unit: "mm" };
    const quantity = isQuantity(parameter) ? parameter : undefined;
    if (instance?.definitionId !== "circular-boundary" || quantity?.unit !== "mm" ||
        quantity === undefined || !close(quantity.value, expected)) {
      throw new RangeError(`Boundary instance [${id}] does not carry its independently derived radius.`);
    }
    if ((transform.scale ?? 1) !== 1 || (transform.reflection ?? "none") !== "none" ||
        (transform.rotationRadians ?? 0) !== 0 || translation.unit !== "mm" ||
        !close(translation.x, 0) || !close(translation.y, 0)) {
      throw new RangeError(`Concentric boundary instance [${id}] must retain the shared physical axis and unit scale.`);
    }
  }
  return true;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

function applyPoint(matrix: SpatialAffineMatrix, point: Readonly<{ x: number; y: number }>): { x: number; y: number } {
  const a = matrix[0], b = matrix[1], c = matrix[2], d = matrix[3], e = matrix[4], f = matrix[5];
  return { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
}

function circleNode(id: string, radius: number, label: string, center: Readonly<{ x: number; y: number }>): SpatialProjection["nodes"][number] {
  return {
    id, label,
    geometry: { kind: "circle", center, radius, unit: "mm" },
    bounds: { x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius }
  };
}

/** Build a validated recursive physical projection and preservation layout. */
export function createThickWalledCylinderRecursiveSpatialView(system: ProjectedTopicSystem) {
  const oracle = deriveThickCylinderOracle(system);
  const composition = createSpatialComposition({
    schemaVersion: 1,
    id: "thick-cylinder-radial-section",
    definitions: [circularBoundaryDefinition(), cylinderSectionDefinition(oracle)],
    root: { id: "root", definitionId: "cylinder-section", parameters: {} }
  });
  validateThickCylinderComposition(composition, oracle);
  const resolvedComposition = resolveSpatialComposition(composition);
  const bore: SpatialResolvedInstance | undefined = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/bore");
  const outer: SpatialResolvedInstance | undefined = resolvedComposition.instances.find(instance => instance.path.join("/") === "root/outer-wall");
  if (!bore || !outer) throw new TypeError("Resolved concentric cylinder boundaries are incomplete.");
  const boreRadius = isQuantity(bore.parameters.radius) ? bore.parameters.radius : undefined;
  const outerRadius = isQuantity(outer.parameters.radius) ? outer.parameters.radius : undefined;
  if (boreRadius?.unit !== "mm" || outerRadius?.unit !== "mm" ||
      !close(boreRadius.value, oracle.ri) || !close(outerRadius.value, oracle.ro)) {
    throw new RangeError("Resolved reusable boundary parameters do not match the independent Lamé oracle.");
  }
  const center = applyPoint(bore.matrix, { x: 0, y: 0 });
  const outerCenter = applyPoint(outer.matrix, { x: 0, y: 0 });
  if (!close(center.x, outerCenter.x) || !close(center.y, outerCenter.y)) {
    throw new RangeError("The inner and outer cylinder boundaries must remain concentric.");
  }
  const projection: SpatialProjection = {
    schemaVersion: 1,
    id: "thick-cylinder-radial-section",
    validation: { status: "valid", validatorId: "machine-design.thick-cylinder.concentric-section", version: "1" },
    representation: { id: "mechanical.thick-cylinder-radial-section", semanticClass: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
    nodes: [
      circleNode("inner-bore", boreRadius.value, "Bore", center),
      circleNode("outer-wall", outerRadius.value, "Wall", center)
    ],
    edges: [],
    annotations: [{
      id: "wall-thickness",
      kind: "dimension",
      from: { x: center.x + oracle.ri, y: center.y },
      to: { x: center.x + oracle.ro, y: center.y },
      offset: -Math.max(8, oracle.thickness * 0.15),
      label: "t"
    }]
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createPhysicalPreservationStrategy()],
    requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
  });
  return deepFreeze({ composition, resolvedComposition, projection, layout, oracle });
}
