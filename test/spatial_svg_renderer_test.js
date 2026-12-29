import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHierarchicalDagStrategy, createPhysicalPreservationStrategy, createStatePlotPreservationStrategy, resolveSpatialLayout, validateSpatialLayoutResult, validateSpatialProjection } from "../src/core/spatial/spatial_layout.js";
import { createSpatialCompositionFromComponents } from "../src/core/spatial/spatial_component_factory.js";
import { createDeclaredSchematicSpatialView } from "../src/core/spatial/spatial_schematic_view.js";
import { createSpatialSvgRenderPlan, renderSpatialSvg } from "../src/ui/spatial/spatial_svg_renderer.js";
function physicalView(annotations = []) {
    const projection = {
        schemaVersion: 1,
        id: "gear-pitch-pair",
        validation: { status: "valid", validatorId: "test.gear", version: "1" },
        representation: { id: "test.gear-pitch", semanticClass: "physical-geometry" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
        nodes: [
            { id: "pinion", geometry: { kind: "circle", center: { x: 0, y: 0 }, radius: 5, unit: "mm" }, bounds: { x: -5, y: -5, width: 10, height: 10 } },
            { id: "gear", geometry: { kind: "circle", center: { x: 10, y: 0 }, radius: 5, unit: "mm" }, bounds: { x: 5, y: -5, width: 10, height: 10 } },
            { id: "pitch-point", geometry: { kind: "point", position: { x: 5, y: 0 }, unit: "mm" }, bounds: { x: 5, y: 0, width: 0, height: 0 } }
        ],
        edges: [{ id: "mesh", from: "pinion", to: "gear", relation: "external-tangent" }],
        annotations
    };
    const layout = resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] });
    return { projection, layout };
}
function schematicView() {
    const projection = {
        schemaVersion: 1,
        id: "open-heater",
        validation: { status: "valid", validatorId: "test.heater", version: "1" },
        representation: { id: "test.direct-mixer", semanticClass: "schematic-topology" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "process-layout", yDirection: "down" },
        nodes: [
            { id: "feedwater", size: { width: 100, height: 44 } },
            { id: "extraction", size: { width: 100, height: 44 } },
            { id: "mixer", size: { width: 110, height: 60 } },
            { id: "outlet", size: { width: 96, height: 44 } }
        ],
        edges: [
            { id: "feedwater-mixer", from: "feedwater", to: "mixer", directed: true },
            { id: "extraction-mixer", from: "extraction", to: "mixer", directed: true },
            { id: "mixer-outlet", from: "mixer", to: "outlet", directed: true }
        ]
    };
    const layout = resolveSpatialLayout(projection, {
        strategies: [createHierarchicalDagStrategy()],
        requiredFeatures: ["directed-acyclic-graph", "orthogonal-routing", "routes-every-edge"]
    });
    return { projection, layout };
}
function renderInput(view, extra = {}) {
    return {
        ...view,
        title: "Engineering diagram",
        description: "A validated spatial projection rendered as SVG.",
        ...extra
    };
}
class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.attributes = new Map();
        this.children = [];
        this.dataset = {};
        this.style = {};
        this.className = "";
        this.textContent = "";
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    append(...children) { this.children.push(...children); }
    querySelectorAll(tagName) {
        const found = [];
        const visit = node => {
            for (const child of node.children) {
                if (child.tagName === tagName)
                    found.push(child);
                visit(child);
            }
        };
        visit(this);
        return found;
    }
}
const fakeDocument = {
    createElement: tag => new FakeElement(tag),
    createElementNS: (_namespace, tag) => new FakeElement(tag)
};
test("public projection and layout validators accept matching validated data", () => {
    const view = physicalView();
    assert.equal(validateSpatialProjection(view.projection), true);
    assert.equal(validateSpatialLayoutResult(view.layout, view.projection), true);
    const schematic = schematicView();
    assert.equal(validateSpatialLayoutResult(schematic.layout, schematic.projection, {
        requiredFeatures: ["routes-every-edge"]
    }), true);
});
test("physical render plan preserves circle dimensions and uses a uniform aspect-preserving viewBox", () => {
    const view = physicalView();
    const before = structuredClone(view);
    const plan = createSpatialSvgRenderPlan(renderInput(view, {
        nodeLabels: { pinion: "Pinion", gear: "Gear", "pitch-point": "Pitch point" }
    }));
    assert.equal(plan.nodes.filter(node => node.geometry.kind === "circle").length, 2);
    const pinion = plan.nodes.find(node => node.id === "pinion").geometry;
    assert.equal(pinion.kind, "circle");
    assert.equal(pinion.cx, 0);
    assert.ok(Math.abs(pinion.cy) < 1e-12);
    assert.equal(pinion.r, 5);
    assert.ok(plan.viewBox.width > plan.viewBox.height);
    assert.deepEqual(view, before);
    assert.equal(plan.yDirection, "up");
    assert.ok(plan.nodes.find(node => node.id === "pinion").label.y < pinion.cy, "physical circle labels sit above the centerline rather than crossing it");
    assert.ok(plan.nodes.find(node => node.id === "gear").label.y < plan.nodes.find(node => node.id === "gear").geometry.cy);
    assert.equal(plan.edges.length, 1);
    assert.equal(plan.diagnostics.length, 0);
});
test("schematic render plan draws one routed edge for every source relationship", () => {
    const view = schematicView();
    const plan = createSpatialSvgRenderPlan(renderInput(view, {
        nodeLabels: { feedwater: "Feedwater", extraction: "Extraction steam", mixer: "Mixer", outlet: "Mixed outlet" }
    }));
    assert.equal(plan.nodes.filter(node => node.geometry.kind === "rectangle").length, 4);
    assert.equal(plan.edges.length, 3);
    assert.ok(plan.edges.every(edge => edge.points.length >= 2));
    assert.equal(plan.yDirection, "down");
    assert.deepEqual(plan.edges.map(edge => edge.id), view.projection.edges.map(edge => edge.id));
});
test("renderer rejects projection/layout identity mismatch and incomplete schematic routes", () => {
    const physical = physicalView();
    assert.throws(() => createSpatialSvgRenderPlan(renderInput(physical, { layout: { ...physical.layout, projectionId: "other" } })), error => error.code === "invalid-layout-result");
    const schematic = schematicView();
    const incomplete = { ...schematic.layout, routes: schematic.layout.routes.slice(1) };
    assert.throws(() => createSpatialSvgRenderPlan(renderInput({ ...schematic, layout: incomplete })), error => error.code === "incomplete-routes");
});
test("renderer rejects unsupported geometry and undeclared coordinate orientation", () => {
    const view = physicalView();
    const unsupported = {
        ...view.projection,
        nodes: view.projection.nodes.map(node => node.id === "pinion"
            ? { ...node, geometry: { kind: "unknown-shape" } }
            : node)
    };
    const unsupportedLayout = resolveSpatialLayout(unsupported, { strategies: [createPhysicalPreservationStrategy()] });
    assert.throws(() => createSpatialSvgRenderPlan(renderInput({ projection: unsupported, layout: unsupportedLayout })), error => error.code === "unsupported-geometry");
    const noDirection = { ...view.projection, frame: { ...view.projection.frame } };
    delete noDirection.frame.yDirection;
    const layout = resolveSpatialLayout(noDirection, { strategies: [createPhysicalPreservationStrategy()] });
    assert.throws(() => createSpatialSvgRenderPlan(renderInput({ projection: noDirection, layout })), error => error.code === "unsupported-axis-direction");
});
test("renderer reports label collisions without hiding or mutating annotations", () => {
    const annotations = [
        { id: "label-a", kind: "label", text: "Reference A", position: { x: 5, y: 2 } },
        { id: "label-b", kind: "label", text: "Reference B", position: { x: 5, y: 2 } }
    ];
    const view = physicalView(annotations);
    const plan = createSpatialSvgRenderPlan(renderInput(view));
    assert.ok(plan.diagnostics.some(item => item.code === "label-overlap"));
    assert.equal(plan.annotations.filter(item => item.kind === "label").length, 2);
    assert.deepEqual(view.projection.annotations, annotations);
});
test("renderer supports explicit leader and dimension annotations", () => {
    const annotations = [
        { id: "leader-label", kind: "label", text: "Pitch datum", position: { x: 7, y: 7 }, leaderFrom: { x: 5, y: 0 } },
        { id: "center-distance", kind: "dimension", from: { x: 0, y: -7 }, to: { x: 10, y: -7 }, offset: -2, label: "10 mm" }
    ];
    const plan = createSpatialSvgRenderPlan(renderInput(physicalView(annotations)));
    assert.ok(plan.annotations.some(item => item.kind === "leader"));
    assert.ok(plan.annotations.some(item => item.kind === "dimension"));
    assert.ok(plan.diagnostics.every(item => item.severity === "warning"));
});
test("DOM renderer uses text nodes, stable IDs, accessible metadata, and responsive SVG sizing", () => {
    const view = physicalView();
    const malicious = "<img src=x onerror=alert(1)>";
    const input = renderInput(view, { nodeLabels: { pinion: malicious } });
    const first = renderSpatialSvg(input, { document: fakeDocument });
    const second = renderSpatialSvg(input, { document: fakeDocument });
    const firstSvg = first.children[0];
    const title = firstSvg.querySelectorAll("title")[0];
    const label = firstSvg.querySelectorAll("text").find(node => node.textContent === malicious);
    assert.equal(title.textContent, input.title);
    assert.equal(label.textContent, malicious);
    assert.equal(label.getAttribute("data-spatial-label"), "node-pinion");
    assert.equal(firstSvg.getAttribute("role"), "img");
    assert.equal(firstSvg.getAttribute("preserveAspectRatio"), "xMidYMid meet");
    assert.equal(firstSvg.getAttribute("width"), "100%");
    assert.equal(firstSvg.style.width, "100%");
    assert.equal(firstSvg.querySelectorAll("circle")[0].getAttribute("stroke"), "#0969da");
    assert.equal(firstSvg.querySelectorAll("circle")[0].getAttribute("fill"), "none");
    assert.equal(firstSvg.querySelectorAll("text")[0].getAttribute("font-family"), "system-ui, sans-serif");
    assert.equal(firstSvg.querySelectorAll("text")[0].getAttribute("paint-order"), "stroke");
    assert.equal(firstSvg.querySelectorAll("polyline")[0].getAttribute("stroke"), "#57606a");
    assert.equal(firstSvg.querySelectorAll("polyline")[0].getAttribute("stroke-linejoin"), "round");
    assert.equal(firstSvg.querySelectorAll("marker")[0].querySelectorAll("path")[0].getAttribute("fill"), "#57606a");
    assert.notEqual(firstSvg.querySelectorAll("marker")[0].getAttribute("id"), second.children[0].querySelectorAll("marker")[0].getAttribute("id"));
    assert.equal(first.querySelectorAll("figcaption").length, 0);
});
test("caption is exposed as a figure caption and renderer has no legacy/domain imports", async () => {
    const view = physicalView();
    const figure = renderSpatialSvg(renderInput(view, { caption: "Pitch-circle geometry only." }), { document: fakeDocument });
    assert.equal(figure.querySelectorAll("figcaption")[0].textContent, "Pitch-circle geometry only.");
    const source = await readFile(new URL("../src/ui/spatial/spatial_svg_renderer.js", import.meta.url), "utf8");
    assert.doesNotMatch(source, /from\s+["'][^"']*(?:spatial_model|topics\/|solver)/);
});
test("renderer SVG presentation is self-contained without external stylesheet rules", () => {
    const physical = renderSpatialSvg(renderInput(physicalView()), { document: fakeDocument }).children[0];
    const circles = physical.querySelectorAll("circle");
    assert.ok(circles.every(circle => circle.getAttribute("stroke") && circle.getAttribute("fill") !== null));
    const labels = physical.querySelectorAll("text");
    assert.ok(labels.every(label => label.getAttribute("font-family") && label.getAttribute("fill")));
    const schematic = renderSpatialSvg(renderInput(schematicView()), { document: fakeDocument }).children[0];
    const nodes = schematic.querySelectorAll("rect");
    assert.ok(nodes.every(node => node.getAttribute("fill") && node.getAttribute("stroke")));
    const edges = schematic.querySelectorAll("polyline");
    assert.ok(edges.every(edge => edge.getAttribute("stroke") && edge.getAttribute("stroke-width")));
});
test("renderer declares a portable presentation-attribute style contract for vector export", () => {
    const svg = renderSpatialSvg(renderInput(physicalView()), { document: fakeDocument }).children[0];
    assert.equal(svg.getAttribute("data-spatial-style-contract"), "presentation-attributes");
});
test("renderer emits polygon, polyline, line, and arrow geometry without domain-specific dispatch", () => {
    const projection = {
        schemaVersion: 1,
        id: "bevel-shaft-geometry",
        validation: { status: "valid", validatorId: "test.physical-primitives", version: "1" },
        representation: { id: "test.physical-primitives", semanticClass: "physical-geometry" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", yDirection: "up" },
        nodes: [
            {
                id: "cone",
                geometry: { kind: "polygon", points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 5 }] },
                bounds: { x: 0, y: 0, width: 10, height: 5 }
            },
            {
                id: "shaft",
                showLabel: false,
                geometry: { kind: "line", from: { x: 0, y: 10 }, to: { x: 10, y: 10 } },
                bounds: { x: 0, y: 10, width: 10, height: 0 }
            },
            {
                id: "load",
                showLabel: false,
                geometry: { kind: "arrow", from: { x: 5, y: 10 }, to: { x: 5, y: 15 } },
                bounds: { x: 5, y: 10, width: 0, height: 5 }
            },
            {
                id: "outline",
                showLabel: false,
                geometry: { kind: "polyline", points: [{ x: 0, y: 20 }, { x: 10, y: 25 }, { x: 20, y: 20 }] },
                bounds: { x: 0, y: 20, width: 20, height: 5 }
            }
        ],
        edges: [],
        annotations: []
    };
    const layout = resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] });
    const input = renderInput({ projection, layout }, { nodeLabels: { cone: "Pitch cone" } });
    const plan = createSpatialSvgRenderPlan(input);
    assert.deepEqual(plan.nodes.map(node => node.geometry.kind), ["polygon", "line", "arrow", "polyline"]);
    assert.equal(plan.nodes.filter(node => node.label).length, 1);
    const svg = renderSpatialSvg(input, { document: fakeDocument }).children[0];
    assert.equal(svg.querySelectorAll("polygon").length, 1);
    assert.equal(svg.querySelectorAll("polyline").length, 1);
    assert.equal(svg.querySelectorAll("line").length, 2);
    assert.equal(svg.querySelectorAll("marker").length, 1);
    assert.ok(svg.querySelectorAll("line").some(line => line.getAttribute("marker-end")));
    assert.equal(svg.querySelectorAll("text").length, 1);
    assert.equal(svg.querySelectorAll("polygon")[0].getAttribute("data-spatial-node"), "cone");
});
test("renderer preserves validated semantic visual classes on generic state-plot geometry", () => {
    const projection = {
        schemaVersion: 1,
        id: "diesel-role-render",
        validation: { status: "valid", validatorId: "test.state-plot", version: "1" },
        representation: { id: "test.diesel-tv", semanticClass: "state-plot" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "normalized-T-v-plot", yDirection: "up" },
        nodes: [{
                id: "compression",
                visualClass: "spatial-cycle-compression",
                showLabel: false,
                geometry: { kind: "polyline", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
                bounds: { x: 0, y: 0, width: 1, height: 1 }
            }],
        edges: [],
        annotations: []
    };
    const layout = resolveSpatialLayout(projection, { strategies: [createStatePlotPreservationStrategy()] });
    const input = renderInput({ projection, layout });
    const svg = renderSpatialSvg(input, { document: fakeDocument }).children[0];
    const curve = svg.querySelectorAll("polyline")[0];
    assert.ok(curve.getAttribute("class").split(" ").includes("spatial-cycle-compression"));
});
test("renderer applies one explicit label size to every label without changing geometry", () => {
    const view = schematicView();
    const before = structuredClone(view);
    const input = renderInput(view, {
        nodeLabels: { feedwater: "Feedwater", extraction: "Extraction steam", mixer: "Mixer", outlet: "Mixed outlet" },
        edgeLabels: { "feedwater-extraction": "Steam", "extraction-mixer": "Flow", "mixer-outlet": "Outlet" },
        labelFontSizeRatio: 0.028
    });
    const plan = createSpatialSvgRenderPlan(input);
    const sizes = [
        ...plan.nodes.map(node => node.label?.fontSize),
        ...plan.edges.map(edge => edge.label?.fontSize),
        ...plan.annotations.map(annotation => annotation.label?.fontSize)
    ].filter(Number.isFinite);
    assert.ok(sizes.length >= 4);
    assert.equal(new Set(sizes).size, 1);
    assert.ok(plan.viewBox.width > view.layout.bounds.maxX - view.layout.bounds.minX);
    assert.deepEqual(view, before);
});
test("renderer rejects an invalid explicit label-size ratio", () => {
    const view = schematicView();
    assert.throws(() => createSpatialSvgRenderPlan(renderInput(view, { labelFontSizeRatio: 0.2 })), error => error.code === "invalid-label-font-size");
});
test("declared schematic render plan preserves per-edge visual classes and direction", () => {
    const composition = createSpatialCompositionFromComponents({
        id: "edge-style-regression",
        domainId: "test.edge-style",
        representation: "schematic-topology",
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "schematic-layout", handedness: "right" },
        components: [
            { id: "a", geometry: { kind: "rectangle", x: 0, y: 0, width: 2, height: 1 } },
            { id: "b", geometry: { kind: "rectangle", x: 4, y: 0, width: 2, height: 1 } }
        ],
        relationships: [
            { id: "flow", kind: "flow", from: "a", to: "b", data: { directed: true, route: [{ x: 2, y: 0.5 }, { x: 4, y: 0.5 }], visualClass: "spatial-flow-wind spatial-mechanical-transfer" } },
            { id: "shaft", kind: "shaft", from: "a", to: "b", data: { directed: false, route: [{ x: 2, y: 0.8 }, { x: 4, y: 0.8 }], visualClass: "spatial-shaft" } }
        ]
    });
    const view = createDeclaredSchematicSpatialView({
        id: "edge-style-regression",
        title: "Edge style regression",
        description: "Declared edge classes and direction are retained.",
        composition
    });
    const plan = createSpatialSvgRenderPlan({
        projection: view.projection,
        layout: view.layout,
        title: view.title,
        description: view.description,
        caption: view.caption
    });
    const edges = new Map(plan.edges.map(edge => [edge.id, edge]));
    assert.equal(edges.get("flow").directed, true);
    assert.equal(edges.get("flow").visualClass, "spatial-flow-wind spatial-mechanical-transfer");
    assert.equal(edges.get("shaft").directed, false);
    assert.equal(edges.get("shaft").visualClass, "spatial-shaft");
});
test("normalized state-plot strokes and arrow markers remain screen-sized", () => {
    const projection = {
        schemaVersion: 1,
        id: "normalized-state-plot-presentation",
        validation: { status: "valid", validatorId: "test.normalized-state-plot", version: "1" },
        representation: { id: "test.normalized-state-plot", semanticClass: "state-plot" },
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "normalized-state-plot", yDirection: "up" },
        nodes: [
            {
                id: "curve",
                showLabel: false,
                geometry: { kind: "polyline", points: [{ x: 0, y: 0 }, { x: 1, y: 0.5 }] },
                bounds: { x: 0, y: 0, width: 1, height: 0.5 }
            },
            {
                id: "direction",
                showLabel: false,
                geometry: { kind: "arrow", from: { x: 0, y: 0 }, to: { x: 1, y: 0 } },
                bounds: { x: 0, y: 0, width: 1, height: 0 }
            },
            {
                id: "state",
                showLabel: false,
                geometry: { kind: "circle", center: { x: 0.5, y: 0.5 }, radius: 0.01 },
                bounds: { x: 0.49, y: 0.49, width: 0.02, height: 0.02 }
            }
        ],
        edges: [],
        annotations: [{ id: "axis-label", kind: "label", text: "T (K)", position: { x: 0, y: 1 } }]
    };
    const layout = resolveSpatialLayout(projection, { strategies: [createStatePlotPreservationStrategy()] });
    const input = renderInput({ projection, layout });
    const plan = createSpatialSvgRenderPlan(input);
    const svg = renderSpatialSvg(input, { document: fakeDocument }).children[0];
    const stroked = [
        ...svg.querySelectorAll("polyline"),
        ...svg.querySelectorAll("line"),
        ...svg.querySelectorAll("circle"),
        ...svg.querySelectorAll("text")
    ];
    assert.ok(stroked.length >= 4);
    assert.ok(stroked.every(element => element.getAttribute("vector-effect") === "non-scaling-stroke"));
    const marker = svg.querySelectorAll("marker")[0];
    assert.equal(marker.getAttribute("markerUnits"), "userSpaceOnUse");
    assert.equal(Number(marker.getAttribute("markerWidth")), plan.viewBox.width * 0.02);
    assert.equal(Number(marker.getAttribute("markerHeight")), plan.viewBox.width * 0.02);
    assert.ok(Number(marker.getAttribute("markerWidth")) < 0.1, "a normalized plot must not expand its arrowhead marker to multiple plot units");
});
