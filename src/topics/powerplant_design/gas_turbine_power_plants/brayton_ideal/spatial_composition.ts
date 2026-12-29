import { createSpatialCompositionFromComponents } from "../../../../core/spatial/spatial_component_factory.js";
import type {
  SpatialAnnotationInput,
  SpatialComponentInput,
  SpatialConnectionInput,
  SpatialRelationshipInput
} from "../../../../core/spatial/spatial_component_factory.js";
import { createDeclaredSchematicSpatialView } from "../../../../core/spatial/spatial_schematic_view.js";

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

const equipment = (id: string, kind: string, x: number, y: number, width: number, height: number, ports: readonly ComponentPort[]): SpatialComponentInput => ({
  id,
  kind,
  geometry: { kind: "rectangle", x: 0, y: 0, width, height },
  translation: { x, y, unit: FRAME.unit },
  visualClass: "spatial-equipment",
  showLabel: false,
  ports
});

const components: readonly SpatialComponentInput[] = [
  point("air-source", "air-inlet", 0, -2, [
    port("air-out", "fluid.air-mass-flow", "out")
  ]),
  equipment("compressor", "compressor", 1, -3, 2, 2, [
    port("air-in", "fluid.air-mass-flow", "in"),
    port("air-out", "fluid.compressed-air-mass-flow", "out"),
    port("shaft-in", "mechanical.shaft-power", "in")
  ]),
  equipment("combustor", "combustor", 4, -3, 2, 2, [
    port("air-in", "fluid.compressed-air-mass-flow", "in"),
    port("fuel-in", "fuel.mass-flow", "in"),
    port("gas-out", "combustion-gas.mass-flow", "out")
  ]),
  point("fuel-source", "fuel-inlet", 5, -4, [
    port("fuel-out", "fuel.mass-flow", "out")
  ]),
  equipment("turbine", "gas-turbine", 7, -3, 2, 2, [
    port("gas-in", "combustion-gas.mass-flow", "in"),
    port("exhaust-out", "exhaust-gas.mass-flow", "out"),
    port("shaft-out", "mechanical.shaft-power", "out"),
    port("net-power-out", "mechanical.shaft-power", "out")
  ]),
  point("exhaust-sink", "exhaust-outlet", 10, -2, [
    port("exhaust-in", "exhaust-gas.mass-flow", "in")
  ]),
  point("net-power-sink", "net-shaft-power-output", 8, -4, [
    port("power-in", "mechanical.shaft-power", "in")
  ])
];

const connections: readonly SpatialConnectionInput[] = [
  { id: "air-to-compressor", from: { instanceId: "air-source", portId: "air-out" }, to: { instanceId: "compressor", portId: "air-in" } },
  { id: "compressor-to-combustor", from: { instanceId: "compressor", portId: "air-out" }, to: { instanceId: "combustor", portId: "air-in" } },
  { id: "fuel-to-combustor", from: { instanceId: "fuel-source", portId: "fuel-out" }, to: { instanceId: "combustor", portId: "fuel-in" } },
  { id: "combustor-to-turbine", from: { instanceId: "combustor", portId: "gas-out" }, to: { instanceId: "turbine", portId: "gas-in" } },
  { id: "turbine-to-exhaust", from: { instanceId: "turbine", portId: "exhaust-out" }, to: { instanceId: "exhaust-sink", portId: "exhaust-in" } },
  { id: "turbine-to-compressor-shaft", from: { instanceId: "turbine", portId: "shaft-out" }, to: { instanceId: "compressor", portId: "shaft-in" } },
  { id: "turbine-to-net-power", from: { instanceId: "turbine", portId: "net-power-out" }, to: { instanceId: "net-power-sink", portId: "power-in" } }
];

const route = (...points: ReadonlyArray<readonly [number, number]>) => points.map(([x, y]) => ({ x, y }));
const relationships: readonly SpatialRelationshipInput[] = [
  { id: "air-flow", kind: "mass-flow", from: "air-source", to: "compressor", data: { directed: true, visualClass: "spatial-flow-air", route: route([0, -2], [1, -2]) } },
  { id: "compressed-air-flow", kind: "compressed-air-flow", from: "compressor", to: "combustor", data: { directed: true, visualClass: "spatial-flow-air", route: route([3, -2], [4, -2]) } },
  { id: "fuel-flow", kind: "fuel-flow", from: "fuel-source", to: "combustor", data: { directed: true, visualClass: "spatial-flow-fuel", route: route([5, -4], [5, -3]) } },
  { id: "combustion-gas-flow", kind: "combustion-gas-flow", from: "combustor", to: "turbine", data: { directed: true, visualClass: "spatial-flow-gas", route: route([6, -2], [7, -2]) } },
  { id: "exhaust-flow", kind: "exhaust-flow", from: "turbine", to: "exhaust-sink", data: { directed: true, visualClass: "spatial-flow-gas", route: route([9, -2], [10, -2]) } },
  { id: "common-shaft", kind: "mechanical-shaft-coupling", from: "compressor", to: "turbine", data: { directed: false, visualClass: "spatial-shaft", route: route([2, -1], [2, -0.4], [8, -0.4], [8, -1]) } },
  { id: "net-shaft-power", kind: "net-shaft-power-output", from: "turbine", to: "net-power-sink", data: { directed: true, visualClass: "spatial-flow-power", route: route([8, -3], [8, -4]) } }
];

const annotations: readonly SpatialAnnotationInput[] = [
  { id: "air-label", kind: "label", text: "Air", position: { x: 0, y: -2.25 }, anchor: "start" },
  { id: "compressor-label", kind: "label", text: "Compressor", position: { x: 2, y: -0.2 }, anchor: "middle" },
  { id: "combustor-label", kind: "label", text: "Combustor", position: { x: 5, y: -0.2 }, anchor: "middle" },
  { id: "turbine-label", kind: "label", text: "Turbine", position: { x: 8, y: -0.2 }, anchor: "middle" },
  { id: "fuel-label", kind: "label", text: "Fuel", position: { x: 5, y: -4.3 }, anchor: "middle" },
  { id: "exhaust-label", kind: "label", text: "Exhaust", position: { x: 10, y: -2.25 }, anchor: "start" },
  { id: "net-power-label", kind: "label", text: "Net power", position: { x: 8, y: -4.3 }, anchor: "middle" }
];

const composition = createSpatialCompositionFromComponents({
  id: "brayton-gas-turbine-process-composition",
  domainId: "powerplant.brayton-process",
  frame: FRAME,
  representation: "schematic-topology",
  components,
  connections,
  relationships,
  annotations
});

/**
 * Ideal and actual Brayton topics share one topology adapter. Their distinct
 * thermodynamic systems remain authoritative for state and performance values.
 */
export function createBraytonRecursiveSpatialView() {
  return createDeclaredSchematicSpatialView({
    id: "brayton-gas-turbine-process",
    title: "Gas-turbine plant process schematic",
    description: "Air passes through the compressor and combustor to the turbine; fuel enters the combustor, turbine exhaust leaves the plant, and the common shaft drives the compressor while exporting net power.",
    caption: "Conceptual gas-turbine process schematic. Component geometry and stream routing are illustrative; this is not a T–s diagram, P&ID, or scale plant layout.",
    composition,
    representationId: "powerplant.brayton-process",
    validationId: "powerplant.brayton.cycle-topology"
  });
}
