import { createSpatialCompositionFromComponents } from "../../../../core/spatial/spatial_component_factory.js";
import type {
  SpatialAnnotationInput,
  SpatialComponentInput,
  SpatialConnectionInput,
  SpatialRelationshipInput,
  SpatialTranslation
} from "../../../../core/spatial/spatial_component_factory.js";
import { createDeclaredSchematicSpatialView } from "../../../../core/spatial/spatial_schematic_view.js";
import type { ProjectedTopicSystem } from "../../../../core/knowledge/topic_system_projection.js";

const FRAME = Object.freeze({
  dimension: 2,
  coordinateSystem: "cartesian",
  unit: "process-layout",
  handedness: "right"
});

type PortDirection = "in" | "out" | "inout";

interface ComponentPort {
  readonly id: string;
  readonly typeId: string;
  readonly direction: PortDirection;
  readonly cardinality: Readonly<{ min: number; max: number }>;
  readonly attachment: Readonly<{ entityId: string; feature: string }>;
}

const port = (id: string, typeId: string, direction: PortDirection): ComponentPort => ({
  id,
  typeId,
  direction,
  cardinality: { min: 1, max: 1 },
  attachment: { entityId: "body", feature: "process-connection" }
});

const point = (id: string, kind: string, x: number, y: number, ports: readonly ComponentPort[] = []): SpatialComponentInput => ({
  id,
  kind,
  geometry: { kind: "point", position: { x: 0, y: 0 } },
  translation: { x, y, unit: FRAME.unit },
  visualClass: "spatial-diagram-anchor",
  showLabel: false,
  ports
});

const shape = (id: string, kind: string, geometry: Readonly<Record<string, unknown>>, visualClass: string, translation: SpatialTranslation = { x: 0, y: 0, unit: FRAME.unit }, ports: readonly ComponentPort[] = []): SpatialComponentInput => ({
  id,
  kind,
  geometry,
  visualClass,
  translation,
  showLabel: false,
  ports
});

const components: readonly SpatialComponentInput[] = [
  point("wind-in-1", "wind-stream-inlet", 0, -5.5, [
    port("wind-out", "wind.mass-flow", "out")
  ]),
  point("wind-in-2", "wind-stream-inlet", 0, -4.5, [
    port("wind-out", "wind.mass-flow", "out")
  ]),
  point("wind-in-3", "wind-stream-inlet", 0, -3.5, [
    port("wind-out", "wind.mass-flow", "out")
  ]),
  shape("rotor", "wind-rotor", {
    kind: "circle",
    center: { x: 0, y: 0 },
    radius: 2.5
  }, "spatial-rotor-disc", { x: 3.4, y: -4.5, unit: FRAME.unit }, [
    port("wind-in-1", "wind.mass-flow", "in"),
    port("wind-in-2", "wind.mass-flow", "in"),
    port("wind-in-3", "wind.mass-flow", "in"),
    port("shaft-out", "mechanical.shaft-power", "out")
  ]),
  shape("blade-top", "rotor-blade", {
    kind: "line",
    from: { x: 0, y: 0 },
    to: { x: 0, y: -2.5 }
  }, "spatial-shaft", { x: 3.4, y: -4.5, unit: FRAME.unit }),
  shape("blade-left", "rotor-blade", {
    kind: "line",
    from: { x: 0, y: 0 },
    to: { x: -2.165, y: 1.25 }
  }, "spatial-shaft", { x: 3.4, y: -4.5, unit: FRAME.unit }),
  shape("blade-right", "rotor-blade", {
    kind: "line",
    from: { x: 0, y: 0 },
    to: { x: 2.165, y: 1.25 }
  }, "spatial-shaft", { x: 3.4, y: -4.5, unit: FRAME.unit }),
  shape("nacelle", "drivetrain-nacelle", {
    kind: "rectangle",
    x: 0,
    y: 0,
    width: 3.2,
    height: 1
  }, "spatial-equipment", { x: 6, y: -5, unit: FRAME.unit }, [
    port("shaft-in", "mechanical.shaft-power", "in"),
    port("shaft-out", "mechanical.shaft-power", "out")
  ]),
  shape("tower", "tower-support", {
    kind: "line",
    from: { x: 7.6, y: -4 },
    to: { x: 7.6, y: -0.5 }
  }, "spatial-stack"),
  shape("tower-base", "tower-foundation", {
    kind: "line",
    from: { x: 6.7, y: -0.5 },
    to: { x: 8.5, y: -0.5 }
  }, "spatial-stack"),
  shape("generator", "electrical-generator", {
    kind: "rectangle",
    x: 0,
    y: 0,
    width: 2,
    height: 1
  }, "spatial-equipment", { x: 10.5, y: -5, unit: FRAME.unit }, [
    port("mechanical-in", "mechanical.shaft-power", "in"),
    port("electrical-out", "electrical.power", "out")
  ]),
  point("grid", "electrical-grid", 16.5, -4.5, [
    port("electrical-in", "electrical.power", "in")
  ])
];

const connections: readonly SpatialConnectionInput[] = [
  { id: "wind-stream-1-to-rotor", from: { instanceId: "wind-in-1", portId: "wind-out" }, to: { instanceId: "rotor", portId: "wind-in-1" } },
  { id: "wind-stream-2-to-rotor", from: { instanceId: "wind-in-2", portId: "wind-out" }, to: { instanceId: "rotor", portId: "wind-in-2" } },
  { id: "wind-stream-3-to-rotor", from: { instanceId: "wind-in-3", portId: "wind-out" }, to: { instanceId: "rotor", portId: "wind-in-3" } },
  { id: "rotor-to-drivetrain", from: { instanceId: "rotor", portId: "shaft-out" }, to: { instanceId: "nacelle", portId: "shaft-in" } },
  { id: "drivetrain-to-generator", from: { instanceId: "nacelle", portId: "shaft-out" }, to: { instanceId: "generator", portId: "mechanical-in" } },
  { id: "generator-to-grid", from: { instanceId: "generator", portId: "electrical-out" }, to: { instanceId: "grid", portId: "electrical-in" } }
];

const route = (...points: ReadonlyArray<readonly [number, number]>) => points.map(([x, y]) => ({ x, y }));
const relationships: readonly SpatialRelationshipInput[] = [
  { id: "wind-flow-upper", kind: "wind-mass-flow", from: "wind-in-1", to: "rotor", data: { directed: true, visualClass: "spatial-flow-wind", route: route([0, -5.5], [1.109, -5.5]) } },
  { id: "wind-flow-center", kind: "wind-mass-flow", from: "wind-in-2", to: "rotor", data: { directed: true, visualClass: "spatial-flow-wind", route: route([0, -4.5], [0.9, -4.5]) } },
  { id: "wind-flow-lower", kind: "wind-mass-flow", from: "wind-in-3", to: "rotor", data: { directed: true, visualClass: "spatial-flow-wind", route: route([0, -3.5], [1.109, -3.5]) } },
  { id: "rotor-low-speed-shaft", kind: "low-speed-mechanical-shaft", from: "rotor", to: "nacelle", data: { directed: false, visualClass: "spatial-shaft spatial-rotor-drive-shaft", route: route([3.4, -4.5], [6, -4.5]) } },
  { id: "mechanical-transfer", kind: "mechanical-power-transfer", from: "nacelle", to: "generator", data: { directed: true, visualClass: "spatial-flow-power spatial-mechanical-transfer", route: route([9.2, -4.5], [10.5, -4.5]) } },
  { id: "electrical-export", kind: "electrical-power-export", from: "generator", to: "grid", data: { directed: true, visualClass: "spatial-flow-power spatial-electrical-export", route: route([12.5, -4.5], [16.5, -4.5]) } }
];

const annotations: readonly SpatialAnnotationInput[] = [
  { id: "wind-name", kind: "label", text: "Wind", position: { x: 0, y: -6.3 }, anchor: "start" },
  { id: "rotor-name", kind: "label", text: "Rotor", position: { x: 3.4, y: -7.35 }, anchor: "middle" },
  { id: "nacelle-name", kind: "label", text: "Drivetrain", position: { x: 7.6, y: -5.65 }, anchor: "middle" },
  { id: "generator-name", kind: "label", text: "Generator", position: { x: 11.5, y: -5.65 }, anchor: "middle" },
  { id: "grid-name", kind: "label", text: "Grid", position: { x: 16.5, y: -3.7 }, anchor: "end" }
];

const composition = createSpatialCompositionFromComponents({
  id: "wind-turbine-energy-conversion-composition",
  domainId: "powerplant.wind-energy-conversion",
  frame: FRAME,
  representation: "schematic-topology",
  components,
  connections,
  relationships,
  annotations
});

function sourceQuantity(system: ProjectedTopicSystem, key: string, { positive = false }: { positive?: boolean | undefined } = {}): string {
  const value = system?.[key];
  const unit = system?._u?.[key];
  if (typeof value !== "number" || !Number.isFinite(value) || (positive && value <= 0) || typeof unit !== "string" || !unit.trim()) {
    throw new TypeError("Wind spatial view requires a finite " + key + " value and its declared display unit.");
  }
  return `${Number(value.toPrecision(5))} ${unit}`;
}

/**
 * The glyphs are deliberately schematic. Only generated system quantities
 * enter the caption; rotor and equipment proportions never encode dimensions.
 */
export function createWindPowerRecursiveSpatialView(system: ProjectedTopicSystem) {
  if (!system || typeof system !== "object") {
    throw new TypeError("Wind spatial view requires the canonical generated wind system.");
  }
  const windSpeed = sourceQuantity(system, "V_wind");
  const rotorDiameter = sourceQuantity(system, "D_rotor", { positive: true });
  const electricalOutput = sourceQuantity(system, "P_output");
  const operatingFactor = system.f_operating;
  if (typeof operatingFactor !== "number" || !Number.isFinite(operatingFactor) || operatingFactor < 0 || operatingFactor > 1) {
    throw new RangeError("Wind spatial view requires an operating factor in [0, 1].");
  }

  return createDeclaredSchematicSpatialView({
    id: "wind-turbine-energy-conversion",
    title: "Wind turbine energy-conversion schematic",
    description: "Three parallel wind streams enter distinct points on the rotor. The rotor connects across a visible low-speed shaft to the nacelle drivetrain; a separate mechanical transfer drives the generator, which exports electrical power to the grid.",
    caption: `Conceptual wind-energy conversion topology. Generated state: V_wind = ${windSpeed}; D_rotor = ${rotorDiameter}; P_output = ${electricalOutput}. Equipment glyph proportions are schematic and not to scale.`,
    composition,
    representationId: "powerplant.wind-energy-conversion",
    validationId: "powerplant.wind-energy-conversion.topology"
  });
}
