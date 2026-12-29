/**
 * Recursive schematic composition and projection for an idealized
 * direct-contact open feedwater heater.
 */
import { convertUnitValue } from "../../../../../cas/units/index.js";
import { DIMENSIONS } from "../../../../../core/physics/dimensions.js";
import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition
} from "../../../../../core/spatial/spatial_composition.js";
import type {
  SpatialCompositionInput,
  SpatialConnection,
  SpatialDefinition,
  SpatialExposure,
  SpatialInstance,
  SpatialPort,
  SpatialResolvedInstance
} from "../../../../../core/spatial/spatial_composition.js";
import {
  createHierarchicalDagStrategy,
  resolveSpatialLayout
} from "../../../../../core/spatial/spatial_layout.js";
import type { SpatialProjection } from "../../../../../core/spatial/spatial_layout.js";
import type { ProjectedTopicSystem } from "../../../../../core/knowledge/topic_system_projection.js";

const FRAME = Object.freeze({
  dimension: 2 as const,
  coordinateSystem: "cartesian" as const,
  unit: "process-layout",
  handedness: "right" as const
});
const PORT_TYPE = "fluid.mass-flow";

function finite(value: unknown, path: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${path} must be finite.`);
}

function normalize(value: unknown, fromUnit: unknown, toUnit: string, dimension: string, path: string): number {
  finite(value, path);
  if (typeof fromUnit !== "string" || !fromUnit.trim()) throw new TypeError(`${path} requires a declared unit.`);
  const result = convertUnitValue(value, fromUnit, toUnit, dimension);
  finite(result, `${path} (normalized)`);
  return result;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

function port(id: string, direction: SpatialPort["direction"], entityId: string): SpatialPort {
  return {
    id,
    typeId: PORT_TYPE,
    direction,
    cardinality: { min: 1, max: 1 },
    attachment: { entityId, feature: "stream-connection" }
  };
}

function streamParameters() {
  return [
    { id: "massFlow", type: "quantity", unit: "kg/s", required: true },
    { id: "specificEnthalpy", type: "quantity", unit: "kJ/kg", required: true }
  ];
}

function streamBindings(massFlow: number, specificEnthalpy: number) {
  return {
    massFlow: { literal: { value: massFlow, unit: "kg/s" } },
    specificEnthalpy: { literal: { value: specificEnthalpy, unit: "kJ/kg" } }
  };
}

function sourceStreamDefinition(): SpatialDefinition {
  return {
    id: "stream-source",
    domain: { id: "thermodynamic.fluid-stream", representation: "process-flow" },
    frame: FRAME,
    parameters: streamParameters(),
    entities: [{ id: "stream-end", kind: "stream-endpoint" }],
    ports: [port("out", "out", "stream-end")]
  };
}

function sinkStreamDefinition(): SpatialDefinition {
  return {
    id: "stream-sink",
    domain: { id: "thermodynamic.fluid-stream", representation: "process-flow" },
    frame: FRAME,
    parameters: streamParameters(),
    entities: [{ id: "stream-end", kind: "stream-endpoint" }],
    ports: [port("in", "in", "stream-end")]
  };
}

function mixerDefinition(): SpatialDefinition {
  return {
    id: "direct-contact-mixer",
    domain: { id: "powerplant.direct-contact-mixer", representation: "process-flow" },
    frame: FRAME,
    entities: [{ id: "mixing-volume", kind: "control-volume" }],
    ports: [
      port("feedwater-in", "in", "mixing-volume"),
      port("steam-in", "in", "mixing-volume"),
      port("mixed-out", "out", "mixing-volume")
    ]
  };
}

function heaterSubsystemDefinition(feedwaterMassFlow: number, feedwaterEnthalpy: number): SpatialDefinition {
  return {
    id: "open-heater-subsystem",
    domain: { id: "powerplant.open-feedwater-heater", representation: "process-flow" },
    frame: FRAME,
    entities: [{ id: "heater-boundary", kind: "subsystem-interface" }],
    ports: [
      port("steam-in", "in", "heater-boundary"),
      port("mixed-out", "out", "heater-boundary")
    ],
    instances: [
      {
        id: "feedwater",
        definitionId: "stream-source",
        parameters: streamBindings(feedwaterMassFlow, feedwaterEnthalpy),
        transform: { translation: { x: 0, y: 0, unit: FRAME.unit }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "mixer",
        definitionId: "direct-contact-mixer",
        parameters: {},
        transform: { translation: { x: 0, y: 0, unit: FRAME.unit }, rotationRadians: 0, scale: 1, reflection: "none" }
      }
    ],
    connections: [{
      id: "feedwater-to-mixer",
      from: { instanceId: "feedwater", portId: "out" },
      to: { instanceId: "mixer", portId: "feedwater-in" }
    }],
    exposes: [
      { id: "expose-steam-in", portId: "steam-in", instanceId: "mixer", childPortId: "steam-in" },
      { id: "expose-mixed-out", portId: "mixed-out", instanceId: "mixer", childPortId: "mixed-out" }
    ]
  };
}

function plantDefinition(bleedMassFlow: number, bleedEnthalpy: number, outletMassFlow: number, outletEnthalpy: number): SpatialDefinition {
  return {
    id: "open-heater-plant",
    domain: { id: "powerplant.open-feedwater-heater-system", representation: "process-flow" },
    frame: FRAME,
    entities: [{ id: "plant-boundary", kind: "system-boundary" }],
    instances: [
      {
        id: "heater",
        definitionId: "open-heater-subsystem",
        parameters: {},
        transform: { translation: { x: 0, y: 0, unit: FRAME.unit }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "extraction",
        definitionId: "stream-source",
        parameters: streamBindings(bleedMassFlow, bleedEnthalpy),
        transform: { translation: { x: 0, y: 0, unit: FRAME.unit }, rotationRadians: 0, scale: 1, reflection: "none" }
      },
      {
        id: "outlet",
        definitionId: "stream-sink",
        parameters: streamBindings(outletMassFlow, outletEnthalpy),
        transform: { translation: { x: 0, y: 0, unit: FRAME.unit }, rotationRadians: 0, scale: 1, reflection: "none" }
      }
    ],
    connections: [
      {
        id: "extraction-to-heater",
        from: { instanceId: "extraction", portId: "out" },
        to: { instanceId: "heater", portId: "steam-in" }
      },
      {
        id: "heater-to-outlet",
        from: { instanceId: "heater", portId: "mixed-out" },
        to: { instanceId: "outlet", portId: "in" }
      }
    ]
  };
}

/** Verify the domain-specific nested topology in addition to generic contracts. */
export function validateOpenFeedwaterComposition(input: SpatialCompositionInput): true {
  validateSpatialComposition(input);
  const root = input.definitions.find(definition => definition.id === "open-heater-plant");
  const heater = input.definitions.find(definition => definition.id === "open-heater-subsystem");
  const mixer = input.definitions.find(definition => definition.id === "direct-contact-mixer");
  const source = input.definitions.find(definition => definition.id === "stream-source");
  const sink = input.definitions.find(definition => definition.id === "stream-sink");
  if (!root || !heater || !mixer || !source || !sink) throw new TypeError("The open-heater composition is missing a required nested definition.");
  const exactPort = (definition: SpatialDefinition, id: string, direction: SpatialPort["direction"]): boolean => {
    const item = definition.ports!.find(candidate => candidate.id === id);
    return item?.typeId === PORT_TYPE && item.direction === direction && item.cardinality.min === 1 && item.cardinality.max === 1;
  };
  if (!exactPort(source, "out", "out") || !exactPort(sink, "in", "in") ||
      !exactPort(heater, "steam-in", "in") || !exactPort(heater, "mixed-out", "out") ||
      !exactPort(mixer, "feedwater-in", "in") || !exactPort(mixer, "steam-in", "in") || !exactPort(mixer, "mixed-out", "out")) {
    throw new TypeError("Every stream and mixer interface must use the typed mass-flow contract with one connection cardinality.");
  }
  const rootIds = new Set(root.instances!.map(instance => instance.id));
  if (rootIds.size !== 3 || !["heater", "extraction", "outlet"].every(id => rootIds.has(id))) {
    throw new TypeError("The open-heater root requires heater, extraction, and outlet instances.");
  }
  const heaterIds = new Set(heater.instances!.map(instance => instance.id));
  if (heaterIds.size !== 2 || !heaterIds.has("feedwater") || !heaterIds.has("mixer")) {
    throw new TypeError("The heater subsystem requires a feedwater source and nested mixer.");
  }
  const instanceById = (instances: readonly SpatialInstance[]): Map<string, SpatialInstance> =>
    new Map(instances.map((instance): [string, SpatialInstance] => [instance.id, instance]));
  const rootInstances = instanceById(root.instances!);
  const heaterInstances = instanceById(heater.instances!);
  if (rootInstances.get("heater")?.definitionId !== "open-heater-subsystem" ||
      rootInstances.get("extraction")?.definitionId !== "stream-source" ||
      rootInstances.get("outlet")?.definitionId !== "stream-sink" ||
      heaterInstances.get("feedwater")?.definitionId !== "stream-source" ||
      heaterInstances.get("mixer")?.definitionId !== "direct-contact-mixer") {
    throw new TypeError("The open-heater nested instance definitions do not match the declared stream/mixer roles.");
  }
  const rootConnections = new Map(root.connections!.map((connection): [string, SpatialConnection] => [connection.id, connection]));
  if (rootConnections.size !== 2 ||
      rootConnections.get("extraction-to-heater")?.from.instanceId !== "extraction" ||
      rootConnections.get("extraction-to-heater")?.from.portId !== "out" ||
      rootConnections.get("extraction-to-heater")?.to.instanceId !== "heater" ||
      rootConnections.get("extraction-to-heater")?.to.portId !== "steam-in" ||
      rootConnections.get("heater-to-outlet")?.from.instanceId !== "heater" ||
      rootConnections.get("heater-to-outlet")?.from.portId !== "mixed-out" ||
      rootConnections.get("heater-to-outlet")?.to.instanceId !== "outlet" ||
      rootConnections.get("heater-to-outlet")?.to.portId !== "in") {
    throw new TypeError("The process boundary requires the extraction inlet and mixed outlet connections in the correct direction.");
  }
  const internalConnections = new Map(heater.connections!.map((connection): [string, SpatialConnection] => [connection.id, connection]));
  if (internalConnections.size !== 1 ||
      internalConnections.get("feedwater-to-mixer")?.from.instanceId !== "feedwater" ||
      internalConnections.get("feedwater-to-mixer")?.from.portId !== "out" ||
      internalConnections.get("feedwater-to-mixer")?.to.instanceId !== "mixer" ||
      internalConnections.get("feedwater-to-mixer")?.to.portId !== "feedwater-in") {
    throw new TypeError("The heater subsystem requires one correctly directed internal feedwater-to-mixer connection.");
  }
  const exposed = new Map(heater.exposes!.map((item): [string, SpatialExposure] => [item.portId, item]));
  if (exposed.size !== 2 ||
      exposed.get("steam-in")?.instanceId !== "mixer" || exposed.get("steam-in")?.childPortId !== "steam-in" ||
      exposed.get("mixed-out")?.instanceId !== "mixer" || exposed.get("mixed-out")?.childPortId !== "mixed-out") {
    throw new TypeError("The mixer steam inlet and mixed outlet must be exposed through the heater boundary without port substitution.");
  }
  if (mixer.ports!.length !== 3 ||
      !mixer.ports!.some(item => item.id === "feedwater-in" && item.direction === "in") ||
      !mixer.ports!.some(item => item.id === "steam-in" && item.direction === "in") ||
      !mixer.ports!.some(item => item.id === "mixed-out" && item.direction === "out")) {
    throw new TypeError("The mixer requires two inlet ports and one mixed outlet.");
  }
  return true;
}

/**
 * Recompute the ideal steady adiabatic mixing balance from the inlet values.
 * The supplied system's derived m_out and h_out are checks, not the oracle.
 */
export function deriveOpenFeedwaterMixingOracle(system: ProjectedTopicSystem) {
  if (!system || typeof system !== "object") throw new TypeError("An open-feedwater-heater system is required.");
  const massUnit = system._u?.m_fw;
  const enthalpyUnit = system._u?.h_fw_in;
  const mFw = normalize(system.m_fw, massUnit, "kg/s", DIMENSIONS.MASS_FLOW, "m_fw");
  const mBleed = normalize(system.m_bleed, system._u?.m_bleed, "kg/s", DIMENSIONS.MASS_FLOW, "m_bleed");
  const hFw = normalize(system.h_fw_in, enthalpyUnit, "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY, "h_fw_in");
  const hBleed = normalize(system.h_bleed, system._u?.h_bleed, "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY, "h_bleed");
  if (mFw <= 0 || mBleed <= 0) throw new RangeError("Both open-heater inlet mass flow rates must be positive.");
  const mOut = mFw + mBleed;
  const hOut = (mFw * hFw + mBleed * hBleed) / mOut;
  const observedMOut = normalize(system.m_out, system._u?.m_out, "kg/s", DIMENSIONS.MASS_FLOW, "m_out");
  const observedHOut = normalize(system.h_out, system._u?.h_out, "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY, "h_out");
  const tolerance = (value: number): number => Math.max(1e-10, Math.abs(value) * 1e-10);
  if (Math.abs(observedMOut - mOut) > tolerance(mOut)) {
    throw new RangeError("Open-heater source state violates the independent mass balance.");
  }
  if (Math.abs(observedHOut - hOut) > tolerance(hOut)) {
    throw new RangeError("Open-heater source state violates the independent adiabatic mixing energy balance.");
  }
  return Object.freeze({
    mFw, mBleed, mOut, hFw, hBleed, hOut,
    massResidual: mOut - mFw - mBleed,
    energyResidual: mOut * hOut - mFw * hFw - mBleed * hBleed,
    massUnit: "kg/s",
    enthalpyUnit: "kJ/kg"
  });
}

function isQuantity(value: unknown): value is { readonly value: number; readonly unit: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return "value" in value && "unit" in value &&
    typeof value.value === "number" && typeof value.unit === "string";
}

/**
 * Build an opt-in nested composition and schematic DAG layout. Layout changes
 * cannot alter the source connections or independent mixing balance.
 */
export function createOpenFeedwaterRecursiveSpatialView(
  system: ProjectedTopicSystem,
  { configuration = {} }: { configuration?: Readonly<Record<string, unknown>> | undefined } = {}
) {
  const oracle = deriveOpenFeedwaterMixingOracle(system);
  const composition = createSpatialComposition({
    schemaVersion: 1,
    id: "open-feedwater-heater",
    definitions: [
      sourceStreamDefinition(),
      sinkStreamDefinition(),
      mixerDefinition(),
      heaterSubsystemDefinition(oracle.mFw, oracle.hFw),
      plantDefinition(oracle.mBleed, oracle.hBleed, oracle.mOut, oracle.hOut)
    ],
    root: { id: "root", definitionId: "open-heater-plant", parameters: {} }
  });
  validateOpenFeedwaterComposition(composition);
  const resolvedComposition = resolveSpatialComposition(composition);
  const requiredPaths = [
    "root/heater",
    "root/heater/feedwater",
    "root/heater/mixer",
    "root/extraction",
    "root/outlet"
  ];
  const resolvedByPath = new Map(resolvedComposition.instances.map((instance): [string, SpatialResolvedInstance] => [instance.path.join("/"), instance]));
  for (const path of requiredPaths) {
    if (!resolvedByPath.has(path)) {
      throw new TypeError(`Resolved open-heater composition is missing instance [${path}].`);
    }
  }
  const expectedParameters: readonly (readonly [string, number, number])[] = [
    ["root/heater/feedwater", oracle.mFw, oracle.hFw],
    ["root/extraction", oracle.mBleed, oracle.hBleed],
    ["root/outlet", oracle.mOut, oracle.hOut]
  ];
  for (const [path, massFlow, enthalpy] of expectedParameters) {
    const parameters = resolvedByPath.get(path)!.parameters;
    const mass = parameters.massFlow;
    const heat = parameters.specificEnthalpy;
    if (!isQuantity(mass) || !isQuantity(heat) ||
        mass.unit !== "kg/s" || heat.unit !== "kJ/kg" ||
        mass.value !== massFlow || heat.value !== enthalpy) {
      throw new RangeError(`Resolved stream parameters do not match the independent source-state oracle at [${path}].`);
    }
  }

  const projection: SpatialProjection = {
    schemaVersion: 1,
    id: "open-feedwater-heater-flow",
    validation: { status: "valid", validatorId: "powerplant.open-feedwater-heater.adiabatic-mixing", version: "1" },
    representation: { id: "process.direct-contact-feedwater-heater", semanticClass: "schematic-topology" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "process-layout", yDirection: "down" },
    nodes: [
      { id: "feedwater", size: { width: 100, height: 44 } },
      { id: "extraction", size: { width: 100, height: 44 } },
      { id: "mixer", size: { width: 110, height: 60 } },
      { id: "outlet", size: { width: 96, height: 44 } }
    ],
    edges: [
      { id: "feedwater-to-mixer", from: "feedwater", to: "mixer", directed: true },
      { id: "extraction-to-mixer", from: "extraction", to: "mixer", directed: true },
      { id: "mixer-to-outlet", from: "mixer", to: "outlet", directed: true }
    ]
  };
  const layout = resolveSpatialLayout(projection, {
    strategies: [createHierarchicalDagStrategy()],
    requiredFeatures: ["directed-acyclic-graph", "orthogonal-routing", "routes-every-edge"],
    configuration
  });
  return deepFreeze({ composition, resolvedComposition, projection, layout, oracle });
}
