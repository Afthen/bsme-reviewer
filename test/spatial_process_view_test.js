import test from "node:test";
import assert from "node:assert/strict";
import { createPhysicalSpatialView } from "../src/core/spatial_physical_view.js";
import { createSpatialCompositionFromComponents } from "../src/core/spatial_component_factory.js";
import { createProcessFlowSpatialView } from "../src/core/spatial_process_view.js";

const validation = { status: "valid", validatorId: "test.mass-energy-closure", version: "1" };
const components = [
  { id: "fuel", label: "Fuel", kind: "stream", order: 10, size: { width: 100, height: 44 }, ports: [{ id: "out", typeId: "fuel.mass-flow", direction: "out" }] },
  { id: "boiler", label: "Boiler", kind: "equipment", order: 20, size: { width: 130, height: 72 }, ports: [
    { id: "fuel-in", typeId: "fuel.mass-flow", direction: "in" },
    { id: "steam-out", typeId: "steam.mass-flow", direction: "out" }
  ] },
  { id: "steam", label: "Steam output", kind: "stream", order: 30, size: { width: 110, height: 44 }, ports: [{ id: "in", typeId: "steam.mass-flow", direction: "in" }] }
];
const connections = [
  { id: "fuel-to-boiler", from: { instanceId: "fuel", portId: "out" }, to: { instanceId: "boiler", portId: "fuel-in" } },
  { id: "boiler-to-steam", from: { instanceId: "boiler", portId: "steam-out" }, to: { instanceId: "steam", portId: "in" } }
];
const make = (nodes = components, edges = connections) => createProcessFlowSpatialView({
  id: "test-boiler-process",
  representationId: "process.boiler",
  validation,
  title: "Boiler process flow",
  description: "Fuel enters a boiler and leaves as steam.",
  nodes,
  edges
});

test("process view derives its projection and deterministic layout from a typed recursive composition", () => {
  const first = make();
  const second = make([...components].reverse(), [...connections].reverse());
  assert.ok(Object.isFrozen(first.composition));
  assert.ok(Object.isFrozen(first.layout));
  assert.deepEqual(first.projection, second.projection);
  assert.deepEqual(first.layout, second.layout);
  assert.deepEqual(first.projection.nodes.map(node => node.id), ["fuel", "boiler", "steam"]);
  assert.deepEqual(first.projection.edges.map(edge => [edge.from, edge.to]), [["boiler", "steam"], ["fuel", "boiler"]]);
  assert.deepEqual(first.resolvedComposition.instances.filter(item => item.path.length === 2).map(item => item.path.join("/")), ["root/boiler", "root/fuel", "root/steam"]);
  assert.equal(first.layout.routes.length, 2);
  assert.equal(first.layout.placements.length, 3);
  assert.equal(first.projection.nodes[1].size.width, 130);
});

test("process view rejects invalid domain records and unresolved or incompatible ports", () => {
  assert.throws(() => createProcessFlowSpatialView({
    id: "invalid", representationId: "process.invalid",
    validation: { ...validation, status: "unvalidated" },
    title: "Invalid", description: "Invalid", nodes: components, edges: connections
  }), error => error.code === "unvalidated-domain");
  assert.throws(() => make(components, [{
    id: "missing",
    from: { instanceId: "fuel", portId: "missing" },
    to: { instanceId: "boiler", portId: "fuel-in" }
  }]), error => error.code === "unresolved-edge-endpoint");
  assert.throws(() => make(components, [{
    id: "wrong-direction",
    from: { instanceId: "boiler", portId: "fuel-in" },
    to: { instanceId: "fuel", portId: "out" }
  }]), error => error.code === "incompatible-connection");
});

test("process view rejects cycles instead of presenting an arbitrary hierarchy", () => {
  const cyclic = [
    ...connections,
    { id: "steam-return", from: { instanceId: "steam", portId: "out" }, to: { instanceId: "fuel", portId: "in" } }
  ];
  const cyclicComponents = components.map(node => node.id === "fuel"
    ? { ...node, ports: [...node.ports, { id: "in", typeId: "steam.mass-flow", direction: "in" }] }
    : node.id === "steam"
      ? { ...node, ports: [...node.ports, { id: "out", typeId: "steam.mass-flow", direction: "out" }] }
      : node);
  assert.throws(() => make(cyclicComponents, cyclic), error => error.code === "unsupported-cycle");
});


test("physical spatial view projects recursive component geometry through the shared physical renderer contract", () => {
  const composition = createSpatialCompositionFromComponents({
    id: "test-recursive-physical-view",
    domainId: "test.physical-components",
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" },
    components: [
      { id: "shaft", kind: "shaft", showLabel: false, geometry: { kind: "line", from: { x: 0, y: 0 }, to: { x: 40, y: 0 } } },
      { id: "bearing", kind: "bearing", showLabel: false, geometry: { kind: "circle", center: { x: 0, y: 0 }, radius: 4 } },
      { id: "gear", kind: "gear", label: "Pitch gear", geometry: { kind: "polygon", points: [{ x: 30, y: -8 }, { x: 40, y: 0 }, { x: 30, y: 8 }] } }
    ],
    relationships: [{ id: "shaft-support", kind: "supported-by", from: "shaft", to: "bearing" }],
    annotations: [{ id: "origin-label", kind: "label", text: "A", position: { x: 0, y: -10 }, anchor: "middle" }]
  });
  const view = createPhysicalSpatialView({
    id: "test-recursive-physical-view",
    title: "Recursive component geometry",
    description: "A recursive composition projected into renderer-neutral geometry.",
    composition
  });
  assert.ok(Object.isFrozen(view.composition));
  assert.ok(Object.isFrozen(view.projection));
  assert.ok(Object.isFrozen(view.layout));
  assert.equal(view.projection.nodes.length, 3);
  assert.ok(view.projection.nodes.every(node => node.geometry && node.bounds));
  assert.ok(view.layout.placements.length > 0);
  assert.equal(view.projection.representation.semanticClass, "physical-geometry");
  assert.ok(view.projection.nodes.some(node => node.geometry.kind === "circle"));
  assert.ok(view.projection.nodes.some(node => node.geometry.kind === "polygon"));
  assert.equal(view.projection.annotations[0].text, "A");
});
