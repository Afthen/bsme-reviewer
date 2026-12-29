import { createSpatialComposition, resolveSpatialComposition } from "@core/spatial/spatial_composition.js";
import { createHierarchicalDagStrategy, resolveSpatialLayout } from "@core/spatial/spatial_layout.js";
const FRAME = Object.freeze({
    dimension: 2,
    coordinateSystem: "cartesian",
    unit: "process-layout",
    handedness: "right"
});
const ID = (value) => typeof value === "string" && value.trim().length > 0;
const finite = (value) => typeof value === "number" && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;
const deepFreeze = (value) => {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        Object.values(value).forEach(item => deepFreeze(item));
        Object.freeze(value);
    }
    return value;
};
const identityTransform = () => ({
    translation: { x: 0, y: 0, unit: FRAME.unit },
    rotationRadians: 0,
    scale: 1,
    reflection: "none"
});
function fail(code, path, message) {
    const error = new TypeError(`${message} (at ${path})`);
    error.name = "SpatialProcessViewError";
    error.code = code;
    error.path = path;
    throw error;
}
function normalizeNodes(input) {
    if (!Array.isArray(input) || input.length === 0) {
        fail("invalid-nodes", "nodes", "At least one semantic process component is required");
    }
    const ids = new Set();
    const nodes = input.map((node, index) => {
        const path = `nodes[${index}]`;
        if (!node || typeof node !== "object" || Array.isArray(node))
            fail("invalid-node", path, "Component must be an object");
        if (!ID(node.id) || ids.has(node.id))
            fail("duplicate-node-id", `${path}.id`, "Component IDs must be unique and non-empty");
        ids.add(node.id);
        if (!ID(node.label))
            fail("invalid-node-label", `${path}.label`, "Component label must be non-empty text");
        if (!node.size || !positive(node.size.width) || !positive(node.size.height)) {
            fail("invalid-node-size", `${path}.size`, "Component width and height must be positive and finite");
        }
        const order = node.order ?? 0;
        if (!finite(order))
            fail("invalid-node-order", `${path}.order`, "Component order must be finite");
        if (!Array.isArray(node.ports))
            fail("invalid-node-ports", `${path}.ports`, "Component ports must be declared explicitly");
        const portIds = new Set();
        const declaredPorts = node.ports;
        const ports = declaredPorts.map((port, portIndex) => {
            const portPath = `${path}.ports[${portIndex}]`;
            if (!port || typeof port !== "object" || !ID(port.id) || portIds.has(port.id)) {
                fail("invalid-port-id", `${portPath}.id`, "Port IDs must be unique and non-empty");
            }
            portIds.add(port.id);
            if (!ID(port.typeId) || !["in", "out", "inout"].includes(port.direction)) {
                fail("invalid-port", portPath, "Ports require a semantic type and an explicit direction");
            }
            return { id: port.id, typeId: port.typeId, direction: port.direction };
        }).sort((a, b) => a.id.localeCompare(b.id));
        return {
            id: node.id,
            label: node.label,
            kind: ID(node.kind) ? node.kind : "process-component",
            size: { width: node.size.width, height: node.size.height },
            order,
            ports
        };
    }).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    return nodes;
}
function normalizeEdges(input, nodes) {
    if (!Array.isArray(input))
        fail("invalid-edges", "edges", "Connections must be an array");
    const byId = new Map(nodes.map(node => [node.id, node]));
    const ids = new Set();
    return input.map((edge, index) => {
        const path = `edges[${index}]`;
        if (!edge || typeof edge !== "object" || !ID(edge.id) || ids.has(edge.id)) {
            fail("duplicate-edge-id", `${path}.id`, "Connection IDs must be unique and non-empty");
        }
        ids.add(edge.id);
        for (const end of ["from", "to"]) {
            const endpoint = edge[end];
            if (!endpoint || !ID(endpoint.instanceId) || !ID(endpoint.portId)) {
                fail("invalid-edge-endpoint", `${path}.${end}`, "Connection endpoints require component and port IDs");
            }
            const node = byId.get(endpoint.instanceId);
            if (!node || !node.ports.some(port => port.id === endpoint.portId)) {
                fail("unresolved-edge-endpoint", `${path}.${end}`, "Connection endpoint must resolve to a declared component port");
            }
        }
        if (edge.from.instanceId === edge.to.instanceId) {
            fail("self-edge", path, "A process connection cannot connect a component to itself");
        }
        return {
            id: edge.id,
            from: { instanceId: edge.from.instanceId, portId: edge.from.portId },
            to: { instanceId: edge.to.instanceId, portId: edge.to.portId }
        };
    }).sort((a, b) => a.id.localeCompare(b.id));
}
/**
 * Create a reusable, typed composition and derive its schematic projection.
 *
 * The caller must validate domain balances/constraints independently before
 * calling this function and pass that validator's explicit successful record.
 */
export function createProcessFlowSpatialView({ id, representationId, validation, title, description, caption = "", nodes: nodeInput, edges: edgeInput, configuration = {} }) {
    if (!ID(id) || !ID(representationId))
        fail("invalid-identity", "id", "Stable view and representation IDs are required");
    if (!validation || validation.status !== "valid" || !ID(validation.validatorId) || !ID(validation.version)) {
        fail("unvalidated-domain", "validation", "A successful domain-validator record is required");
    }
    if (!ID(title) || !ID(description) || typeof caption !== "string") {
        fail("invalid-description", "title", "View title and description are required; caption must be text");
    }
    const nodes = normalizeNodes(nodeInput);
    const edges = normalizeEdges(edgeInput, nodes);
    const definitions = nodes.map(node => ({
        id: `process-component-${node.id}`,
        domain: { id: `process-component.${node.kind}`, representation: representationId },
        frame: FRAME,
        parameters: [
            { id: "label", type: "string", required: true },
            { id: "width", type: "number", required: true },
            { id: "height", type: "number", required: true },
            { id: "order", type: "number", required: true }
        ],
        entities: [{
                id: "component",
                kind: node.kind,
                data: { presentation: { role: node.kind, source: "declared-domain-component" } }
            }],
        ports: node.ports.map(port => ({
            ...port,
            cardinality: { min: 0, max: 1 },
            attachment: { entityId: "component", feature: "process-connection" }
        }))
    }));
    const rootDefinitionId = `process-system-${id}`;
    const rootDefinition = {
        id: rootDefinitionId,
        domain: { id: `process-system.${id}`, representation: representationId },
        frame: FRAME,
        parameters: [],
        entities: [],
        ports: [],
        instances: nodes.map(node => ({
            id: node.id,
            definitionId: `process-component-${node.id}`,
            parameters: {
                label: { literal: node.label },
                width: { literal: node.size.width },
                height: { literal: node.size.height },
                order: { literal: node.order }
            },
            transform: identityTransform()
        })),
        connections: edges,
        exposes: []
    };
    const composition = createSpatialComposition({
        schemaVersion: 1,
        id,
        definitions: [...definitions, rootDefinition],
        root: { id: "root", definitionId: rootDefinitionId, parameters: {} }
    });
    const resolvedComposition = resolveSpatialComposition(composition);
    const resolvedNodes = resolvedComposition.instances
        .filter(instance => instance.path.length === 2)
        .map(instance => {
        const instanceId = instance.path[1];
        const label = instance.parameters.label;
        const order = instance.parameters.order;
        const width = instance.parameters.width;
        const height = instance.parameters.height;
        const definition = definitions.find(item => item.id === instance.definitionId);
        const kind = definition?.entities?.[0]?.kind;
        if (!ID(instanceId) || !ID(label) || !finite(order) || !positive(width) || !positive(height) || !ID(kind)) {
            fail("invalid-resolved-component", instance.path.join("/"), "Resolved process component did not preserve its typed presentation parameters");
        }
        return { id: instanceId, label, order, size: { width, height }, kind };
    })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id));
    const root = composition.definitions.find(definition => definition.id === rootDefinitionId);
    if (!root)
        fail("missing-root-definition", rootDefinitionId, "Resolved process composition lost its root definition");
    const projection = {
        schemaVersion: 1,
        id: `${id}-projection`,
        validation: {
            status: "valid",
            validatorId: validation.validatorId,
            version: validation.version
        },
        representation: { id: representationId, semanticClass: "schematic-topology" },
        frame: { ...FRAME, yDirection: "down" },
        nodes: resolvedNodes,
        edges: (root.connections ?? []).map(connection => ({
            id: connection.id,
            from: connection.from.instanceId,
            to: connection.to.instanceId,
            directed: true
        }))
    };
    const layout = resolveSpatialLayout(projection, {
        strategies: [createHierarchicalDagStrategy()],
        requiredFeatures: [
            "directed-acyclic-graph",
            "orthogonal-routing",
            "non-overlap",
            "deterministic-order",
            "routes-every-edge"
        ],
        configuration
    });
    return deepFreeze({
        composition,
        resolvedComposition,
        projection,
        layout,
        title,
        description,
        caption
    });
}
