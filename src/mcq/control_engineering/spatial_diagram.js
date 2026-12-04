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
  resolveSpatialComposition
} from "../../core/spatial_composition.js";
import {
  createDeclaredSchematicStrategy,
  resolveSpatialLayout
} from "../../core/spatial_layout.js";

const FRAME = Object.freeze({
  dimension: 2,
  coordinateSystem: "cartesian",
  unit: "diagram-unit",
  handedness: "right"
});
const EPSILON = 1e-9;

function fail(path, message) {
  throw new TypeError(`Invalid Control Engineering diagram at ${path}: ${message}`);
}

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function transformPoint(matrix, point, path) {
  const [a, b, c, d, e, f] = matrix;
  const transformed = { x: a * point.x + c * point.y + e, y: b * point.x + d * point.y + f };
  if (!Number.isFinite(transformed.x) || !Number.isFinite(transformed.y)) {
    fail(path, "transformed coordinates must remain finite");
  }
  return transformed;
}

function projectGeometry(geometry, matrix, path) {
  if (!isObject(geometry)) fail(path, "component body requires a geometry object");
  const [a, b, c, d] = matrix;
  if (Math.abs(b) > EPSILON || Math.abs(c) > EPSILON || a <= 0 ||
      Math.abs(a - d) > EPSILON) {
    fail(path, "this schematic renderer currently requires axis-aligned, uniformly scaled component frames");
  }
  const scale = a;
  if (geometry.kind === "rectangle") {
    for (const key of ["x", "y", "width", "height"]) {
      if (!Number.isFinite(geometry[key])) fail(`${path}.${key}`, "rectangle geometry must be finite");
    }
    if (geometry.width <= 0 || geometry.height <= 0) fail(path, "rectangle dimensions must be positive");
    const origin = transformPoint(matrix, { x: geometry.x, y: geometry.y }, path);
    const width = geometry.width * scale;
    const height = geometry.height * scale;
    return {
      geometry: { kind: "rectangle", x: origin.x, y: origin.y, width, height },
      bounds: { x: origin.x, y: origin.y, width, height }
    };
  }
  if (geometry.kind === "circle") {
    if (!isObject(geometry.center) || !Number.isFinite(geometry.center.x) ||
        !Number.isFinite(geometry.center.y) || !Number.isFinite(geometry.radius) || geometry.radius <= 0) {
      fail(path, "circle geometry requires a finite center and positive radius");
    }
    const center = transformPoint(matrix, geometry.center, path);
    const radius = geometry.radius * scale;
    return {
      geometry: { kind: "circle", center, radius },
      bounds: { x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius }
    };
  }
  if (geometry.kind === "point") {
    if (!isObject(geometry.position) || !Number.isFinite(geometry.position.x) ||
        !Number.isFinite(geometry.position.y)) fail(path, "point geometry requires finite coordinates");
    const position = transformPoint(matrix, geometry.position, path);
    return {
      geometry: { kind: "point", position },
      bounds: { x: position.x, y: position.y, width: 0, height: 0 }
    };
  }
  fail(`${path}.kind`, `unsupported semantic geometry [${geometry.kind}]`);
}

function validateSource(source) {
  if (!isObject(source) || typeof source.file !== "string" || !source.file.trim() ||
      !Array.isArray(source.pages) || !source.pages.length ||
      source.pages.some(page => !Number.isSafeInteger(page) || page < 1) ||
      !Array.isArray(source.questionIds) || !source.questionIds.length ||
      source.questionIds.some(id => !Number.isSafeInteger(id))) {
    fail("source", "source file, PDF pages, and referencing question IDs are required");
  }
}

export function createControlEngineeringDiagramView(model, { description } = {}) {
  if (!isObject(model) || model.schemaVersion !== 1 || typeof model.id !== "string" ||
      !model.id.trim() || typeof model.title !== "string" || !model.title.trim() ||
      typeof model.description !== "string" || !model.description.trim() ||
      !isObject(model.composition)) {
    fail("model", "schema version, identity, title, description, and recursive composition are required");
  }
  validateSource(model.source);

  const composition = createSpatialComposition(model.composition);
  const resolved = resolveSpatialComposition(composition);
  const definitions = new Map(composition.definitions.map(definition => [definition.id, definition]));
  const root = definitions.get(composition.root.definitionId);
  if (!root) fail("composition.root", "root definition does not resolve");

  const resolvedChildren = resolved.instances.filter(instance => instance.path.length === 2);
  const nodes = resolvedChildren.map(instance => {
    const instanceId = instance.path[1];
    const definition = definitions.get(instance.definitionId);
    const body = definition?.entities?.find(entity => entity.id === "body");
    if (!body || typeof instance.parameters?.label !== "string" || !instance.parameters.label.trim()) {
      fail(`composition.instances.${instanceId}`, "each component needs a body entity and a bound accessible label");
    }
    const projected = projectGeometry(body.data?.geometry, instance.matrix, `components.${instanceId}.geometry`);
    return { id: instanceId, label: instance.parameters.label, ...projected };
  }).sort((left, right) => left.id.localeCompare(right.id));

  const relationships = new Map((root.relationships ?? []).map(relationship => [relationship.id, relationship]));
  const connections = [...(root.connections ?? [])].sort((left, right) => left.id.localeCompare(right.id));
  const edges = connections.map(connection => {
    const relationship = relationships.get(connection.id);
    if (!relationship || !isObject(relationship.data) || !Array.isArray(relationship.data.route) ||
        relationship.data.route.length < 2) {
      fail(`connections.${connection.id}`, "each typed connection requires a matching relationship with an explicit route");
    }
    const fromAnchor = root.entities.find(entity => entity.id === relationship.from.entityId);
    const toAnchor = root.entities.find(entity => entity.id === relationship.to.entityId);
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
      route: relationship.data.route
    };
  });

  const annotations = (root.entities ?? [])
    .filter(entity => entity.data?.annotation)
    .map(entity => entity.data.annotation);
  const projection = freeze({
    schemaVersion: 1,
    id: `${model.id}-projection`,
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

  const edgeLabels = Object.fromEntries(
    [...relationships.values()]
      .filter(relationship => typeof relationship.data?.label === "string" && relationship.data.label.trim())
      .map(relationship => [relationship.id, relationship.data.label])
  );
  return freeze({
    projection,
    layout,
    title: model.title,
    description: typeof description === "string" && description.trim() ? description : model.description,
    caption: model.caption ?? "",
    nodeLabels: Object.fromEntries(nodes.map(node => [node.id, node.label])),
    edgeLabels,
    source: model.source
  });
}
