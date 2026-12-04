import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createHierarchicalDagStrategy,
  createPhysicalPreservationStrategy,
  resolveSpatialLayout,
  validateSpatialLayoutResult,
  validateSpatialProjection
} from "../src/core/spatial_layout.js";
import {
  createSpatialSvgRenderPlan,
  renderSpatialSvg
} from "../src/ui/spatial_svg_renderer.js";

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
        if (child.tagName === tagName) found.push(child);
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
  assert.ok(plan.nodes.find(node => node.id === "pinion").label.y < pinion.cy,
    "physical circle labels sit above the centerline rather than crossing it");
  assert.ok(plan.nodes.find(node => node.id === "gear").label.y < plan.nodes.find(node => node.id === "gear").geometry.cy);
  assert.equal(plan.edges.length, 1);
  assert.ok(plan.nodes.find(node => node.id === "pinion").label.fontSize >= 0.5,
    "physical projection labels retain a readable world-relative minimum");
  assert.equal(plan.diagnostics.length, 0);
});

test("physical point labels use a trailing anchor to avoid covering nearby component labels", () => {
  const base = physicalView();
  const projection = structuredClone(base.projection);
  projection.nodes = projection.nodes.map(node => {
    if (node.id === "pinion") return {
      ...node,
      geometry: { kind: "circle", center: { x: 0, y: 0 }, radius: 57.5, unit: "mm" },
      bounds: { x: -57.5, y: -57.5, width: 115, height: 115 }
    };
    if (node.id === "gear") return {
      ...node,
      geometry: { kind: "circle", center: { x: 149.5, y: 0 }, radius: 92, unit: "mm" },
      bounds: { x: 57.5, y: -92, width: 184, height: 184 }
    };
    return {
      ...node,
      geometry: { kind: "point", position: { x: 57.5, y: 0 }, unit: "mm" },
      bounds: { x: 57.5, y: 0, width: 0, height: 0 }
    };
  });
  const layout = resolveSpatialLayout(projection, { strategies: [createPhysicalPreservationStrategy()] });
  const plan = createSpatialSvgRenderPlan(renderInput({ projection, layout }, {
    nodeLabels: { pinion: "Pinion", gear: "Gear", "pitch-point": "Pitch point" }
  }));
  assert.equal(plan.nodes.find(node => node.id === "pitch-point").label.anchor, "start");
  assert.equal(plan.diagnostics.length, 0, "the pitch-point label must clear adjacent gear labels");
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

test("renderer expands the SVG viewport to include dimension annotations outside model bounds", () => {
  const view = physicalView([{
    id: "long-center-distance",
    kind: "dimension",
    from: { x: 0, y: 0 },
    to: { x: 10, y: 0 },
    offset: -50,
    label: "C"
  }]);
  const plan = createSpatialSvgRenderPlan(renderInput(view));
  const dimension = plan.annotations.find(annotation => annotation.id === "long-center-distance");
  assert.ok(dimension, "the dimension annotation remains in the render plan");
  assert.ok(plan.viewBox.y + plan.viewBox.height > dimension.da.y);
  assert.equal(plan.diagnostics.length, 0, "valid off-model annotations must be included, not diagnosed as clipped");
});

test("renderer rejects projection/layout identity mismatch and incomplete schematic routes", () => {
  const physical = physicalView();
  assert.throws(
    () => createSpatialSvgRenderPlan(renderInput(physical, { layout: { ...physical.layout, projectionId: "other" } })),
    error => error.code === "invalid-layout-result"
  );
  const schematic = schematicView();
  const incomplete = { ...schematic.layout, routes: schematic.layout.routes.slice(1) };
  assert.throws(
    () => createSpatialSvgRenderPlan(renderInput({ ...schematic, layout: incomplete })),
    error => error.code === "incomplete-routes"
  );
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
  assert.throws(
    () => createSpatialSvgRenderPlan(renderInput({ projection: unsupported, layout: unsupportedLayout })),
    error => error.code === "unsupported-geometry"
  );
  const noDirection = { ...view.projection, frame: { ...view.projection.frame } };
  delete noDirection.frame.yDirection;
  const layout = resolveSpatialLayout(noDirection, { strategies: [createPhysicalPreservationStrategy()] });
  assert.throws(
    () => createSpatialSvgRenderPlan(renderInput({ projection: noDirection, layout })),
    error => error.code === "unsupported-axis-direction"
  );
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
  assert.equal(firstSvg.querySelectorAll("marker")[0].getAttribute("id"), second.children[0].querySelectorAll("marker")[0].getAttribute("id"));
  assert.equal(first.querySelectorAll("figcaption").length, 0);
});

test("caption is exposed as a figure caption and renderer has no legacy/domain imports", async () => {
  const view = physicalView();
  const figure = renderSpatialSvg(renderInput(view, { caption: "Pitch-circle geometry only." }), { document: fakeDocument });
  assert.equal(figure.querySelectorAll("figcaption")[0].textContent, "Pitch-circle geometry only.");
  const source = await readFile(new URL("../src/ui/spatial_svg_renderer.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /from\s+["'][^"']*(?:spatial_model|topics\/|solver)/);
});
