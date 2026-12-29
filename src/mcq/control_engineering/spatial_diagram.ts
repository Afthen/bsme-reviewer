/**
 * Control Engineering MCQ diagram domain adapter.
 *
 * Each bank-local JSON file is the authoritative recursive composition.
 * This adapter validates the composition, derives a schematic projection from
 * resolved instances and typed connections, then delegates placement to the
 * shared declared-geometry strategy. It never reads or emits authored SVG.
 */
import {
  createSpatialComposition,
  resolveSpatialComposition,
  type SpatialCompositionInput,
  type SpatialDefinition,
  type SpatialRelationship
} from "../../core/spatial/spatial_composition.js";
import {
  createDeclaredSchematicStrategy,
  resolveSpatialLayout,
  type SpatialProjection,
  type SpatialProjectionEdge,
  type SpatialProjectionNode,
  type SpatialLayoutResult
} from "../../core/spatial/spatial_layout.js";
import {
  getSpatialGeometryBounds,
  transformSpatialGeometry,
  type SpatialGeometry,
  type SpatialBounds
} from "../../core/spatial/spatial_geometry.js";

export interface ControlEngineeringDiagramSource {
  readonly file: string;
  readonly pages: readonly number[];
  readonly questionIds: readonly number[];
}

export interface ControlEngineeringDiagramModel {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly caption?: string;
  readonly source: ControlEngineeringDiagramSource;
  readonly composition: SpatialCompositionInput;
}

export interface ControlEngineeringDiagramView {
  readonly projection: SpatialProjection;
  readonly layout: Readonly<SpatialLayoutResult>;
  readonly title: string;
  readonly description: string;
  readonly caption: string;
  readonly nodeLabels: Readonly<Record<string, string>>;
  readonly edgeLabels: Readonly<Record<string, string>>;
  readonly source: ControlEngineeringDiagramSource;
}

export interface ControlEngineeringDiagramOptions {
  readonly description?: string;
}

interface DiagramValidationError extends TypeError {
  code: "invalid-control-engineering-spatial-diagram";
  path: string;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function fail(path: string, message: string): never {
  const error = new TypeError(`Invalid Control Engineering spatial diagram at ${path}: ${message}`) as DiagramValidationError;
  error.code = "invalid-control-engineering-spatial-diagram";
  error.path = path;
  throw error;
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(entry => freeze(entry));
    Object.freeze(value);
  }
  return value;
}

const FRAME = Object.freeze({
  dimension: 2,
  coordinateSystem: "cartesian",
  unit: "diagram-unit",
  handedness: "right"
} as const);

function validateSource(source: unknown): asserts source is ControlEngineeringDiagramSource {
  if (!isObject(source) || typeof source.file !== "string" || !source.file.trim() ||
      !Array.isArray(source.pages) || !source.pages.length ||
      source.pages.some((page: unknown) => typeof page !== "number" || !Number.isSafeInteger(page) || page < 1) ||
      !Array.isArray(source.questionIds) || !source.questionIds.length ||
      source.questionIds.some((id: unknown) => typeof id !== "number" || !Number.isSafeInteger(id))) {
    fail("source", "source file, PDF pages, and referencing question IDs are required");
  }
}

function isRoutePoint(value: unknown): value is Readonly<{ x: number; y: number }> {
  return isObject(value) &&
    typeof value.x === "number" && Number.isFinite(value.x) &&
    typeof value.y === "number" && Number.isFinite(value.y);
}

export function createControlEngineeringDiagramView(
  model: unknown,
  { description }: ControlEngineeringDiagramOptions = {}
): ControlEngineeringDiagramView {
  if (!isObject(model) || model.schemaVersion !== 1 || typeof model.id !== "string" ||
      !model.id.trim() || typeof model.title !== "string" || !model.title.trim() ||
      typeof model.description !== "string" || !model.description.trim() ||
      !isObject(model.composition)) {
    fail("model", "schema version, identity, title, description, and recursive composition are required");
  }
  validateSource(model.source);
  if (model.caption !== undefined && typeof model.caption !== "string") {
    fail("caption", "diagram caption must be a string when provided");
  }

  const diagram = model as unknown as ControlEngineeringDiagramModel;
  const composition = createSpatialComposition(diagram.composition);
  const resolved = resolveSpatialComposition(composition);
  const definitions = new Map<string, SpatialDefinition>(composition.definitions.map(definition => [definition.id, definition]));
  const root = definitions.get(composition.root.definitionId);
  if (!root) fail("composition.root", "root definition does not resolve");

  const resolvedChildren = resolved.instances.filter(instance => instance.path.length > 1);
  const nodes: SpatialProjectionNode[] = resolvedChildren.map(instance => {
    const instanceId = instance.path.slice(1).join("/");
    const definition = definitions.get(instance.definitionId);
    const body = definition?.entities?.find(entity => entity.id === "body");
    const label = instance.parameters.label;
    if (!body || typeof label !== "string" || !label.trim()) {
      fail(`composition.instances.${instanceId}`, "each component needs a body entity and a bound accessible label");
    }
    const geometry: SpatialGeometry = transformSpatialGeometry(
      body.data?.geometry,
      instance.matrix,
      `components.${instanceId}.geometry`
    );
    const bounds: SpatialBounds = getSpatialGeometryBounds(geometry, `components.${instanceId}.bounds`);
    return { id: instanceId, label, geometry, bounds };
  }).sort((left, right) => left.id.localeCompare(right.id));

  const relationships = new Map<string, SpatialRelationship>(
    (root.relationships ?? []).map(relationship => [relationship.id, relationship])
  );
  const connections = [...(root.connections ?? [])].sort((left, right) => left.id.localeCompare(right.id));
  const rootEntities = root.entities ?? [];
  const edges: SpatialProjectionEdge[] = connections.map(connection => {
    const relationship = relationships.get(connection.id);
    const data = relationship?.data;
    const routeValue = data?.route;
    if (!relationship || !data || !Array.isArray(routeValue) || routeValue.length < 2 ||
        !routeValue.every(isRoutePoint)) {
      fail(`connections.${connection.id}`, "each typed connection requires a matching relationship with an explicit finite route");
    }
    const route = routeValue as ReadonlyArray<Readonly<{ x: number; y: number }>>;
    const fromAnchor = rootEntities.find(entity => entity.id === relationship.from.entityId);
    const toAnchor = rootEntities.find(entity => entity.id === relationship.to.entityId);
    if (fromAnchor?.data?.instanceId !== connection.from.instanceId ||
        toAnchor?.data?.instanceId !== connection.to.instanceId) {
      fail(`relationships.${connection.id}`, "relationship endpoints must identify the same connected component instances");
    }
    return {
      id: connection.id,
      from: connection.from.instanceId,
      to: connection.to.instanceId,
      directed: true,
      relation: relationship.kind,
      route
    };
  });

  const annotations = rootEntities
    .filter(entity => entity.data?.annotation !== undefined)
    .map(entity => entity.data!.annotation);
  const projection: SpatialProjection = freeze({
    schemaVersion: 1,
    id: `${diagram.id}-projection`,
    validation: {
      status: "valid",
      validatorId: "control-engineering.mcq-recursive-diagram",
      version: "1"
    },
    representation: {
      id: "control-engineering.schematic",
      semanticClass: "schematic-topology"
    },
    frame: { ...FRAME, yDirection: "down" },
    nodes,
    edges,
    annotations
  });
  const layout = resolveSpatialLayout(projection, {
    strategies: [createDeclaredSchematicStrategy()],
    requiredFeatures: [
      "preserve-declared-geometry",
      "preserve-declared-routes",
      "routes-every-edge",
      "cyclic-topology",
      "deterministic-order"
    ]
  });

  const edgeLabels: Record<string, string> = Object.fromEntries(
    [...relationships.values()]
      .filter(relationship => typeof relationship.data?.label === "string" && relationship.data.label.trim())
      .map(relationship => [relationship.id, relationship.data!.label as string])
  );
  return freeze({
    projection,
    layout,
    title: diagram.title,
    description: typeof description === "string" && description.trim() ? description : diagram.description,
    caption: diagram.caption ?? "",
    nodeLabels: Object.fromEntries(nodes.map(node => [node.id, node.label ?? ""])),
    edgeLabels,
    source: diagram.source
  });
}
