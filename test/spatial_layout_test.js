import test from "node:test";
import assert from "node:assert/strict";
import { createSpatialCompositionFromComponents } from "../src/core/spatial/spatial_component_factory.js";
import { createPhysicalSpatialView } from "../src/core/spatial/spatial_physical_view.js";
import { createDeclaredSchematicSpatialView } from "../src/core/spatial/spatial_schematic_view.js";
import { createStatePlotSpatialView } from "../src/core/spatial/spatial_state_plot_view.js";
import { isValidSpatialVisualClass } from "../src/core/spatial/spatial_visual_class.js";
import { SpatialLayoutError, createDeclaredSchematicStrategy, createHierarchicalDagStrategy, createPhysicalPreservationStrategy, createStatePlotPreservationStrategy, resolveSpatialLayout } from "../src/core/spatial/spatial_layout.js";
function physicalProjection() {
    return {
        schemaVersion: 1,
        id: "gear-pitch-view",
        validation: { status: "valid", validatorId: "machine-design.spur-gear", version: "1" },
        representation: { id: "mechanical.pitch-mesh", semanticClass: "physical-geometry" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm" },
        nodes: [
            {
                id: "pinion",
                geometry: { kind: "circle", center: { x: 10, y: 20 }, radius: 12 },
                bounds: { x: -2, y: 8, width: 24, height: 24 }
            },
            {
                id: "gear",
                geometry: { kind: "circle", center: { x: 46, y: 20 }, radius: 24 },
                bounds: { x: 22, y: -4, width: 48, height: 48 }
            }
        ],
        edges: [{ id: "external-mesh", from: "pinion", to: "gear", relation: "external-tangent" }]
    };
}
function schematicProjection() {
    return {
        schemaVersion: 1,
        id: "open-fwh-flow",
        validation: { status: "valid", validatorId: "powerplant.open-fwh", version: "1" },
        representation: { id: "process.direct-contact-flow", semanticClass: "schematic-topology" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "process-layout" },
        nodes: [
            { id: "outlet", size: { width: 90, height: 40 } },
            { id: "mixer", size: { width: 110, height: 60 } },
            { id: "feedwater", size: { width: 100, height: 44 } },
            { id: "extraction", size: { width: 100, height: 44 } }
        ],
        edges: [
            { id: "fw-in", from: "feedwater", to: "mixer", directed: true },
            { id: "steam-in", from: "extraction", to: "mixer", directed: true },
            { id: "mixed-out", from: "mixer", to: "outlet", directed: true }
        ]
    };
}
function expectCode(action, code) {
    assert.throws(action, error => {
        assert.ok(error instanceof SpatialLayoutError);
        assert.equal(error.code, code);
        assert.ok(error.path);
        return true;
    });
}
test("state-plot strategy preserves declared cycle geometry and accepts closed process paths", () => {
    const projection = {
        schemaVersion: 1,
        id: "diesel-state-plot",
        validation: { status: "valid", validatorId: "thermodynamics.diesel-cycle", version: "1" },
        representation: { id: "thermodynamics.diesel-cycle.T-v", semanticClass: "state-plot" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "normalized-T-v-plot", yDirection: "up" },
        nodes: [
            { id: "compression", geometry: { kind: "polyline", points: [{ x: 1.16, y: 0.4 }, { x: 0.2, y: 0.8 }] }, bounds: { x: 0.2, y: 0.4, width: 0.96, height: 0.4 } },
            { id: "heat-addition", geometry: { kind: "line", from: { x: 0.2, y: 0.8 }, to: { x: 0.6, y: 1 } }, bounds: { x: 0.2, y: 0.8, width: 0.4, height: 0.2 } },
            { id: "expansion", geometry: { kind: "polyline", points: [{ x: 0.6, y: 1 }, { x: 1.16, y: 0.5 }] }, bounds: { x: 0.6, y: 0.5, width: 0.56, height: 0.5 } },
            { id: "heat-rejection", geometry: { kind: "line", from: { x: 1.16, y: 0.5 }, to: { x: 1.16, y: 0.4 } }, bounds: { x: 1.16, y: 0.4, width: 0, height: 0.1 } }
        ],
        edges: [],
        annotations: []
    };
    const layout = resolveSpatialLayout(projection, {
        strategies: [createStatePlotPreservationStrategy()],
        requiredFeatures: ["preserve-declared-geometry", "preserve-cyclic-paths"]
    });
    assert.equal(layout.strategy.id, "spatial.state-plot.preserve-declared-geometry");
    assert.deepEqual(layout.placements.map(item => item.geometry), projection.nodes.map(item => item.geometry));
    assert.equal(layout.placements.length, 4);
    assert.deepEqual(layout.routes, []);
});
test("physical preservation strategy retains domain geometry and metric bounds exactly", () => {
    const projection = physicalProjection();
    const layout = resolveSpatialLayout(projection, {
        strategies: [createPhysicalPreservationStrategy()],
        requiredFeatures: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
    });
    assert.equal(layout.strategy.id, "spatial.physical.preserve-geometry");
    assert.deepEqual(layout.placements.map(item => item.geometry), projection.nodes.map(item => item.geometry));
    assert.deepEqual(layout.placements.map(item => item.bounds), projection.nodes.map(item => item.bounds));
    assert.deepEqual(layout.bounds, { minX: -2, minY: -4, maxX: 70, maxY: 44 });
    assert.deepEqual(layout.edges, projection.edges);
    assert.deepEqual(layout.routes, []);
});
test("hierarchical DAG strategy preserves nodes and edges while producing deterministic layered placements", () => {
    const projection = schematicProjection();
    const strategy = createHierarchicalDagStrategy();
    const first = resolveSpatialLayout(projection, { strategies: [strategy] });
    const second = resolveSpatialLayout(projection, { strategies: [strategy] });
    assert.deepEqual(first, second);
    assert.deepEqual(first.placements.map(item => item.id), ["extraction", "feedwater", "mixer", "outlet"]);
    const placed = new Map(first.placements.map(item => [item.id, item.bounds]));
    assert.ok(placed.get("feedwater").x < placed.get("mixer").x);
    assert.ok(placed.get("extraction").x < placed.get("mixer").x);
    assert.ok(placed.get("mixer").x < placed.get("outlet").x);
    assert.deepEqual(first.edges, projection.edges);
    assert.equal(first.routes.length, projection.edges.length);
    assert.deepEqual(first.routes.map(route => route.id), ["fw-in", "steam-in", "mixed-out"]);
    assert.ok(first.routes.every(route => route.points.length === 4));
    assert.ok(first.placements.every((item, index, all) => all.slice(index + 1).every(other => item.bounds.x + item.bounds.width <= other.bounds.x ||
        other.bounds.x + other.bounds.width <= item.bounds.x ||
        item.bounds.y + item.bounds.height <= other.bounds.y ||
        other.bounds.y + other.bounds.height <= item.bounds.y)));
});
test("layout output is invariant to source node array order", () => {
    const projection = schematicProjection();
    const reversed = { ...projection, nodes: [...projection.nodes].reverse() };
    const strategy = createHierarchicalDagStrategy();
    assert.deepEqual(resolveSpatialLayout(projection, { strategies: [strategy] }), resolveSpatialLayout(reversed, { strategies: [strategy] }));
});
test("the same strategy boundary selects distinct physical and schematic families by semantic capability", () => {
    const strategies = [createPhysicalPreservationStrategy(), createHierarchicalDagStrategy()];
    const physical = resolveSpatialLayout(physicalProjection(), { strategies });
    const schematic = resolveSpatialLayout(schematicProjection(), { strategies });
    assert.equal(physical.strategy.id, "spatial.physical.preserve-geometry");
    assert.equal(schematic.strategy.id, "spatial.schematic.hierarchical-dag");
});
test("rejects a projection not marked valid by its domain validator", () => {
    const projection = physicalProjection();
    projection.validation.status = "unresolved";
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] }), "unvalidated-projection");
});
test("rejects missing physical geometry instead of inventing coordinates", () => {
    const projection = physicalProjection();
    delete projection.nodes[0].geometry;
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] }), "missing-physical-geometry");
});
test("rejects missing physical bounds instead of deriving scale from presentation", () => {
    const projection = physicalProjection();
    delete projection.nodes[0].bounds;
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] }), "missing-physical-bounds");
});
test("rejects cyclic directed graphs as unsupported by the DAG strategy", () => {
    const projection = schematicProjection();
    projection.edges.push({ id: "cycle", from: "outlet", to: "feedwater", directed: true });
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createHierarchicalDagStrategy()] }), "unsupported-cycle");
});
test("rejects undirected edges when a directed DAG strategy is selected", () => {
    const projection = schematicProjection();
    projection.edges[0].directed = false;
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createHierarchicalDagStrategy()] }), "unsupported-edge");
});
test("rejects missing capability matches and does not fall back silently", () => {
    expectCode(() => resolveSpatialLayout(schematicProjection(), {
        strategies: [createPhysicalPreservationStrategy()]
    }), "unsupported-strategy");
});
test("rejects ambiguous strategy selection unless the caller identifies one", () => {
    const first = createHierarchicalDagStrategy();
    const second = { ...createHierarchicalDagStrategy(), id: "custom.same-capabilities" };
    expectCode(() => resolveSpatialLayout(schematicProjection(), { strategies: [first, second] }), "ambiguous-strategy");
    const selected = resolveSpatialLayout(schematicProjection(), {
        strategies: [first, second],
        strategyId: second.id
    });
    assert.equal(selected.strategy.id, second.id);
});
test("requires strategies to explicitly declare the layout operation", () => {
    const base = createHierarchicalDagStrategy();
    const strategy = { ...base, capabilities: { ...base.capabilities, operations: ["project"] } };
    expectCode(() => resolveSpatialLayout(schematicProjection(), { strategies: [strategy] }), "invalid-capabilities");
});
test("rejects duplicate strategy identifiers and duplicate projection identities", () => {
    const strategy = createHierarchicalDagStrategy();
    expectCode(() => resolveSpatialLayout(schematicProjection(), { strategies: [strategy, strategy] }), "duplicate-strategy");
    const projection = schematicProjection();
    projection.nodes.push({ ...projection.nodes[0] });
    expectCode(() => resolveSpatialLayout(projection, { strategies: [strategy] }), "duplicate-id");
});
test("rejects unresolved edges, non-finite values, and invalid spacing", () => {
    const unresolved = schematicProjection();
    unresolved.edges[0].to = "missing";
    expectCode(() => resolveSpatialLayout(unresolved, { strategies: [createHierarchicalDagStrategy()] }), "unresolved-node");
    const nonFinite = schematicProjection();
    nonFinite.nodes[0].size.width = Infinity;
    expectCode(() => resolveSpatialLayout(nonFinite, { strategies: [createHierarchicalDagStrategy()] }), "non-finite-value");
    expectCode(() => resolveSpatialLayout(schematicProjection(), {
        strategies: [createHierarchicalDagStrategy()],
        configuration: { gapX: 0 }
    }), "invalid-positive-value");
});
test("strategy receives immutable input and caller data remains unchanged", () => {
    const projection = schematicProjection();
    const before = structuredClone(projection);
    const strategy = {
        ...createHierarchicalDagStrategy(),
        id: "test.mutating-strategy",
        resolve({ projection: input, configuration }) {
            assert.equal(Object.isFrozen(input), true);
            assert.equal(Object.isFrozen(input.nodes), true);
            assert.equal(Object.isFrozen(configuration), true);
            assert.throws(() => { input.nodes[0].id = "mutated"; }, TypeError);
            return createHierarchicalDagStrategy().resolve({ projection: input, configuration });
        }
    };
    resolveSpatialLayout(projection, { strategies: [strategy] });
    assert.deepEqual(projection, before);
});
test("rejects a strategy result that omits nodes or routes", () => {
    const projection = schematicProjection();
    const strategy = {
        ...createHierarchicalDagStrategy(),
        id: "test.incomplete-strategy",
        resolve() {
            return {
                schemaVersion: 1,
                projectionId: projection.id,
                placements: [],
                edges: projection.edges,
                routes: [],
                bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
                diagnostics: []
            };
        }
    };
    expectCode(() => resolveSpatialLayout(projection, { strategies: [strategy] }), "incomplete-layout");
});
test("rejects a strategy that changes or drops semantic edges", () => {
    const projection = schematicProjection();
    const strategy = {
        ...createHierarchicalDagStrategy(),
        id: "test.topology-mutating-strategy",
        resolve({ projection: input, configuration }) {
            const result = createHierarchicalDagStrategy().resolve({ projection: input, configuration });
            result.edges.pop();
            return result;
        }
    };
    expectCode(() => resolveSpatialLayout(projection, { strategies: [strategy] }), "topology-changed");
});
test("declared schematic strategy preserves cyclic feedback topology, node geometry, and explicit routes", () => {
    const projection = {
        schemaVersion: 1,
        id: "control-feedback-loop",
        validation: { status: "valid", validatorId: "control-engineering.feedback", version: "1" },
        representation: { id: "control.feedback-loop", semanticClass: "schematic-topology" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "diagram-unit" },
        nodes: [
            { id: "summing", geometry: { kind: "circle", center: { x: 100, y: 100 }, radius: 20 }, bounds: { x: 80, y: 80, width: 40, height: 40 } },
            { id: "plant", geometry: { kind: "rectangle", x: 220, y: 80, width: 100, height: 40 }, bounds: { x: 220, y: 80, width: 100, height: 40 } },
            { id: "sensor", geometry: { kind: "rectangle", x: 220, y: 220, width: 100, height: 40 }, bounds: { x: 220, y: 220, width: 100, height: 40 } }
        ],
        edges: [
            { id: "forward-a", from: "summing", to: "plant", directed: true, route: [{ x: 120, y: 100 }, { x: 170, y: 100 }, { x: 220, y: 100 }] },
            { id: "forward-b", from: "plant", to: "sensor", directed: true, route: [{ x: 270, y: 120 }, { x: 270, y: 220 }] },
            { id: "feedback", from: "sensor", to: "summing", directed: true, route: [{ x: 220, y: 240 }, { x: 100, y: 240 }, { x: 100, y: 120 }] }
        ]
    };
    const strategy = createDeclaredSchematicStrategy();
    const layout = resolveSpatialLayout(projection, {
        strategies: [strategy],
        requiredFeatures: ["cyclic-topology", "routes-every-edge"]
    });
    assert.equal(layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
    assert.deepEqual(layout.placements.map(item => item.geometry), projection.nodes.map(item => item.geometry));
    assert.deepEqual(layout.routes.map(route => route.points), projection.edges.map(edge => edge.route));
    assert.equal(layout.routes.length, 3);
    assert.deepEqual(layout.edges, projection.edges);
    assert.deepEqual(resolveSpatialLayout(projection, { strategies: [strategy] }), layout);
});
test("declared schematic strategy rejects missing routes instead of silently laying out cyclic edges", () => {
    const projection = {
        schemaVersion: 1,
        id: "missing-feedback-route",
        validation: { status: "valid", validatorId: "control-engineering.feedback", version: "1" },
        representation: { id: "control.feedback-loop", semanticClass: "schematic-topology" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "diagram-unit" },
        nodes: [
            { id: "a", geometry: { kind: "rectangle", x: 0, y: 0, width: 20, height: 20 }, bounds: { x: 0, y: 0, width: 20, height: 20 } },
            { id: "b", geometry: { kind: "rectangle", x: 80, y: 0, width: 20, height: 20 }, bounds: { x: 80, y: 0, width: 20, height: 20 } }
        ],
        edges: [{ id: "a-b", from: "a", to: "b", directed: true }]
    };
    expectCode(() => resolveSpatialLayout(projection, { strategies: [createDeclaredSchematicStrategy()] }), "missing-schematic-route");
});
test("physical, schematic and state-plot view adapters select their declared preservation strategies", () => {
    const composition = representation => createSpatialCompositionFromComponents({
        id: "spatial-adapter-test",
        domainId: "test.spatial-adapter",
        representation,
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" },
        components: [{
                id: "body",
                kind: "test-body",
                geometry: { kind: "rectangle", x: 0, y: 0, width: 20, height: 10 }
            }]
    });
    const common = { id: "adapter-test", title: "Adapter test", description: "A deterministic spatial adapter test." };
    const physical = createPhysicalSpatialView({
        ...common, composition: composition("physical-geometry")
    });
    const schematic = createDeclaredSchematicSpatialView({
        ...common, composition: composition("schematic-topology")
    });
    const statePlot = createStatePlotSpatialView({
        ...common, composition: composition("state-plot")
    });
    assert.equal(physical.projection.validation.validatorId, "spatial.physical.recursive-composition");
    assert.equal(physical.layout.strategy.id, "spatial.physical.preserve-geometry");
    assert.equal(schematic.projection.frame.yDirection, "down");
    assert.equal(schematic.layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
    assert.equal(statePlot.layout.strategy.id, "spatial.state-plot.preserve-declared-geometry");
});
test("spatial visual class validation accepts safe tokens and rejects malformed classes", () => {
    assert.equal(isValidSpatialVisualClass("node"), true);
    assert.equal(isValidSpatialVisualClass("node node-selected"), true);
    assert.equal(isValidSpatialVisualClass("node\tstate-2"), true);
    assert.equal(isValidSpatialVisualClass("Node"), false);
    assert.equal(isValidSpatialVisualClass("node selected!"), false);
    assert.equal(isValidSpatialVisualClass(" node"), false);
    assert.equal(isValidSpatialVisualClass("node "), false);
    assert.equal(isValidSpatialVisualClass(""), false);
    assert.equal(isValidSpatialVisualClass(null), false);
});
test("spatial component factory rejects invalid visual class tokens", () => {
    assert.throws(() => createSpatialCompositionFromComponents({
        id: "invalid-visual-class",
        domainId: "test.visual-class",
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm" },
        components: [{
                id: "body",
                kind: "test-body",
                geometry: { kind: "rectangle", x: 0, y: 0, width: 10, height: 10 },
                visualClass: "Invalid!"
            }]
    }), /visualClass must be one safe CSS class token/);
});
