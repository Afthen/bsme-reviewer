import { createBoilerRecursiveSpatialView, deriveBoilerProcessOracle } from "../src/topics/powerplant_design/steam_power_plants/boiler/spatial_composition.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createProcessFlowSpatialView } from "../src/core/spatial/spatial_process_view.js";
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
const boilerSystem = Object.freeze({
    m_flow: 1,
    h_in: 100,
    h_out: 300,
    m_f: 0.0125,
    HV: 20000,
    Q_flow: 200,
    Q_f: 250,
    _u: {
        m_flow: "kg/s",
        h_in: "kJ/kg",
        h_out: "kJ/kg",
        m_f: "kg/s",
        HV: "kJ/kg",
        Q_flow: "kW",
        Q_f: "kW"
    }
});
test("boiler process oracle validates energy closure before producing the recursive process view", () => {
    const oracle = deriveBoilerProcessOracle(boilerSystem);
    assert.equal(oracle.heatToSteam, 200);
    assert.equal(oracle.fuelHeatInput, 250);
    assert.equal(oracle.efficiency, 0.8);
    const view = createBoilerRecursiveSpatialView(boilerSystem);
    assert.equal(view.oracle.efficiency, 0.8);
    assert.equal(view.projection.representation.semanticClass, "schematic-topology");
    assert.equal(view.projection.nodes.length, 4);
    assert.equal(view.projection.edges.length, 3);
    assert.equal(view.layout.routes.length, 3);
    assert.throws(() => deriveBoilerProcessOracle({ ...boilerSystem, Q_flow: 201 }), RangeError);
    assert.throws(() => deriveBoilerProcessOracle({ ...boilerSystem, _u: { ...boilerSystem._u, Q_f: "" } }), RangeError);
});
