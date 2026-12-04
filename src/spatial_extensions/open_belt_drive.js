/**
 * Independent extensibility example: open-belt pulley pitch geometry.
 * This module is domain-owned; shared composition/layout/renderer code has no
 * belt-drive dispatch or knowledge of this domain.
 */
import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition
} from "../../core/spatial_composition.js";
import {
  createPhysicalPreservationStrategy,
  resolveSpatialLayout
} from "../../core/spatial_layout.js";

const FRAME = Object.freeze({ dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" });
const finitePositive = (value, path) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(path + " must be positive and finite.");
  }
};
const close = (a, b) => Number.isFinite(a) && Math.abs(a - b) <= Math.max(1e-8, Math.abs(b) * 1e-10);

/** Independent open-belt approximation from pitch diameters and center distance. */
export function deriveOpenBeltOracle(input) {
  finitePositive(input?.driverPitchDiameter, "driverPitchDiameter");
  finitePositive(input?.drivenPitchDiameter, "drivenPitchDiameter");
  finitePositive(input?.centerDistance, "centerDistance");
  const r1 = input.driverPitchDiameter / 2;
  const r2 = input.drivenPitchDiameter / 2;
  if (input.centerDistance <= Math.abs(r1 - r2)) {
    throw new RangeError("Open-belt center distance must exceed the absolute pitch-radius difference.");
  }
  const ratio = input.driverPitchDiameter / input.drivenPitchDiameter;
  const beltLength = 2 * input.centerDistance +
    Math.PI / 2 * (input.driverPitchDiameter + input.drivenPitchDiameter) +
    (input.driverPitchDiameter - input.drivenPitchDiameter) ** 2 / (4 * input.centerDistance);
  finitePositive(beltLength, "derived beltLength");
  return Object.freeze({ r1, r2, centerDistance: input.centerDistance, speedRatio: ratio, approximatePitchLength: beltLength });
}

function pulleyDefinition() {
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
      { id: "shaft", typeId: "mechanical.rotational-shaft", direction: "inout",
        cardinality: { min: 0, max: 1 }, attachment: { entityId: "shaft-axis", feature: "axis" } },
      { id: "belt-contact", typeId: "mechanical.flexible-belt-contact", direction: "inout",
        cardinality: { min: 1, max: 1 }, attachment: { entityId: "pitch-circle", feature: "pitch-circle" } }
    ]
  };
}

function assemblyDefinition(oracle) {
  return {
    id: "open-belt-drive",
    domain: { id: "mechanical.open-belt-drive", representation: "physical-geometry" },
    frame: FRAME,
    entities: [
      { id: "driver-anchor", kind: "component-instance-anchor", data: { instanceId: "driver" } },
      { id: "driven-anchor", kind: "component-instance-anchor", data: { instanceId: "driven" } }
    ],
    relationships: [{
      id: "belt-transmission", kind: "mechanical.open-belt-transmission",
      from: { entityId: "driver-anchor" }, to: { entityId: "driven-anchor" },
      data: { centerDistance: { value: oracle.centerDistance, unit: "mm" } }
    }],
    instances: [
      { id: "driver", definitionId: "pulley",
        parameters: { pitchDiameter: { literal: { value: oracle.r1 * 2, unit: "mm" } } },
        transform: { translation: { x: 0, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" } },
      { id: "driven", definitionId: "pulley",
        parameters: { pitchDiameter: { literal: { value: oracle.r2 * 2, unit: "mm" } } },
        transform: { translation: { x: oracle.centerDistance, y: 0, unit: "mm" }, rotationRadians: 0, scale: 1, reflection: "none" } }
    ],
    connections: [{
      id: "belt-loop",
      from: { instanceId: "driver", portId: "belt-contact" },
      to: { instanceId: "driven", portId: "belt-contact" }
    }]
  };
}

export function validateOpenBeltComposition(composition, oracle) {
  validateSpatialComposition(composition);
  if (!oracle || !Number.isFinite(oracle.centerDistance)) throw new TypeError("Independent belt-drive oracle required.");
  const pulley = composition.definitions.find(definition => definition.id === "pulley");
  const assembly = composition.definitions.find(definition => definition.id === "open-belt-drive");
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
  if (driver.transform.scale !== 1 || driven.transform.scale !== 1 ||
      driver.transform.reflection !== "none" || driven.transform.reflection !== "none" ||
      !close(driven.transform.translation.x - driver.transform.translation.x, oracle.centerDistance) ||
      !close(driven.transform.translation.y, driver.transform.translation.y)) {
    throw new RangeError("Pulley poses violate the physical center-distance invariant.");
  }
  return true;
}

export function createOpenBeltSpatialView(input) {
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
  const radius = (instance, expected) => {
    const diameter = instance.parameters.pitchDiameter;
    if (diameter?.unit !== "mm" || !close(diameter.value / 2, expected)) {
      throw new RangeError("Resolved pulley pitch diameter does not match the independent oracle.");
    }
    return diameter.value / 2;
  };
  const r1 = radius(driver, oracle.r1), r2 = radius(driven, oracle.r2);
  const center1 = { x: driver.matrix[4], y: driver.matrix[5] };
  const center2 = { x: driven.matrix[4], y: driven.matrix[5] };
  const separation = Math.hypot(center2.x - center1.x, center2.y - center1.y);
  if (!close(separation, oracle.centerDistance)) throw new RangeError("Resolved pulley centers violate the oracle.");
  const circle = (id, center, r) => ({
    id, geometry: { kind: "circle", center, radius: r, unit: "mm" },
    bounds: { x: center.x-r, y: center.y-r, width: 2*r, height: 2*r }
  });
  const projection = {
    schemaVersion: 1, id: "open-belt-drive-pitch-projection",
    validation: { status: "valid", validatorId: "mechanical.open-belt-drive.pitch-geometry", version: "1" },
    representation: { id: "mechanical.open-belt-drive", semanticClass: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
    nodes: [circle("driver-pulley", center1, r1), circle("driven-pulley", center2, r2)],
    edges: [{ id: "belt-centerline", from: "driver-pulley", to: "driven-pulley", relation: "belt-transmission" }],
    annotations: [
      { id: "center-distance", kind: "dimension", from: center1, to: center2,
        offset: -Math.max(r1, r2) * 1.2, label: "C" },
      { id: "belt-length", kind: "label", text: "Approx. pitch length: " + oracle.approximatePitchLength.toFixed(2) + " mm",
        position: { x: (center1.x + center2.x)/2, y: -Math.max(r1,r2)*1.6 }, anchor: "middle" }
    ],
    caption: "Open-belt pitch-pulley geometry. The belt wrap path and contact angles are omitted; the centerline is a relationship marker, not the belt path."
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createPhysicalPreservationStrategy()],
    requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
  });
  return Object.freeze({ composition, resolvedComposition, projection, layout, oracle });
}
