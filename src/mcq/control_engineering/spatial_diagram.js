/**
 * Control Engineering MCQ diagram domain adapter.
 *
 * Each bank-local JSON file is the authoritative recursive composition.
 * This adapter validates the composition, derives a schematic projection from
 * resolved instances and typed connections, then delegates placement to the
 * shared declared-geometry strategy. It never reads or emits authored SVG.
 */
import { createSpatialComposition, resolveSpatialComposition } from "../../core/spatial/spatial_composition.js";
import { createDeclaredSchematicStrategy, resolveSpatialLayout } from "../../core/spatial/spatial_layout.js";
import { getSpatialGeometryBounds, transformSpatialGeometry } from "../../core/spatial/spatial_geometry.js";
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
function fail(path, message) {
    const error = new TypeError(`Invalid Control Engineering spatial diagram at ${path}: ${message}`);
    error.code = "invalid-control-engineering-spatial-diagram";
    error.path = path;
    throw error;
}
function freeze(value) {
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
});
function validateSource(source) {
    if (!isObject(source) || typeof source.file !== "string" || !source.file.trim() ||
        !Array.isArray(source.pages) || !source.pages.length ||
        source.pages.some((page) => typeof page !== "number" || !Number.isSafeInteger(page) || page < 1) ||
        !Array.isArray(source.questionIds) || !source.questionIds.length ||
        source.questionIds.some((id) => typeof id !== "number" || !Number.isSafeInteger(id))) {
        fail("source", "source file, PDF pages, and referencing question IDs are required");
    }
}
function isRoutePoint(value) {
    return isObject(value) &&
        typeof value.x === "number" && Number.isFinite(value.x) &&
        typeof value.y === "number" && Number.isFinite(value.y);
}
export function createControlEngineeringDiagramView(model, { description } = {}) {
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
    const diagram = model;
    const composition = createSpatialComposition(diagram.composition);
    const resolved = resolveSpatialComposition(composition);
    const definitions = new Map(composition.definitions.map(definition => [definition.id, definition]));
    const root = definitions.get(composition.root.definitionId);
    if (!root)
        fail("composition.root", "root definition does not resolve");
    const resolvedChildren = resolved.instances.filter(instance => instance.path.length > 1);
    const nodes = resolvedChildren.map(instance => {
        const instanceId = instance.path.slice(1).join("/");
        const definition = definitions.get(instance.definitionId);
        const body = definition?.entities?.find(entity => entity.id === "body");
        const label = instance.parameters.label;
        if (!body || typeof label !== "string" || !label.trim()) {
            fail(`composition.instances.${instanceId}`, "each component needs a body entity and a bound accessible label");
        }
        const geometry = transformSpatialGeometry(body.data?.geometry, instance.matrix, `components.${instanceId}.geometry`);
        const bounds = getSpatialGeometryBounds(geometry, `components.${instanceId}.bounds`);
        return { id: instanceId, label, geometry, bounds };
    }).sort((left, right) => left.id.localeCompare(right.id));
    const relationships = new Map((root.relationships ?? []).map(relationship => [relationship.id, relationship]));
    const connections = [...(root.connections ?? [])].sort((left, right) => left.id.localeCompare(right.id));
    const rootEntities = root.entities ?? [];
    const edges = connections.map(connection => {
        const relationship = relationships.get(connection.id);
        const data = relationship?.data;
        const routeValue = data?.route;
        if (!relationship || !data || !Array.isArray(routeValue) || routeValue.length < 2 ||
            !routeValue.every(isRoutePoint)) {
            fail(`connections.${connection.id}`, "each typed connection requires a matching relationship with an explicit finite route");
        }
        const route = routeValue;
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
        .map(entity => entity.data.annotation);
    const projection = freeze({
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
    const edgeLabels = Object.fromEntries([...relationships.values()]
        .filter(relationship => typeof relationship.data?.label === "string" && relationship.data.label.trim())
        .map(relationship => [relationship.id, relationship.data.label]));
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
