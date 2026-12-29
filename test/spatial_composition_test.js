import test from "node:test";
import assert from "node:assert/strict";
import { SpatialCompositionError, createSpatialComposition, validateSpatialComposition, resolveSpatialComposition } from "../src/core/spatial/spatial_composition.js";
const frame = () => ({
    dimension: 2,
    coordinateSystem: "cartesian",
    unit: "m",
    handedness: "right"
});
function leafDefinition(id, direction) {
    return {
        id,
        domain: { id: "signal-flow", representation: "abstract-graph" },
        frame: frame(),
        parameters: [{ id: "gain", type: "number" }],
        entities: [
            { id: "node-a", kind: "junction" },
            { id: "node-b", kind: "junction" }
        ],
        ports: [
            {
                id: "input",
                typeId: "signal.scalar",
                direction: "in",
                cardinality: { min: 0, max: 1 },
                attachment: { entityId: "node-a", feature: "terminal" }
            },
            {
                id: "output",
                typeId: "signal.scalar",
                direction: "out",
                cardinality: { min: 0, max: 1 },
                attachment: { entityId: "node-b", feature: "terminal" }
            }
        ],
        constraints: [{
                id: "local-link",
                kind: "domain-specific.link",
                references: [{ entityId: "node-a" }, { entityId: "node-b" }]
            }],
        relationships: [
            { id: "forward", kind: "feedback-edge", from: { entityId: "node-a" }, to: { entityId: "node-b" } },
            { id: "return", kind: "feedback-edge", from: { entityId: "node-b" }, to: { entityId: "node-a" } }
        ]
    };
}
function moduleDefinition() {
    return {
        id: "module",
        domain: { id: "signal-flow", representation: "abstract-graph" },
        frame: frame(),
        parameters: [{ id: "gain", type: "number" }],
        entities: [{ id: "module-boundary", kind: "interface-boundary" }],
        ports: [
            {
                id: "input",
                typeId: "signal.scalar",
                direction: "in",
                cardinality: { min: 0, max: 1 },
                attachment: { entityId: "module-boundary", feature: "input-terminal" }
            },
            {
                id: "output",
                typeId: "signal.scalar",
                direction: "out",
                cardinality: { min: 0, max: 1 },
                attachment: { entityId: "module-boundary", feature: "output-terminal" }
            }
        ],
        instances: [
            {
                id: "source",
                definitionId: "source",
                parameters: { gain: { parameter: "gain" } },
                transform: { translation: { x: 1, y: 0, unit: "m" } }
            },
            {
                id: "sink",
                definitionId: "sink",
                parameters: { gain: { parameter: "gain" } },
                transform: { translation: { x: 0, y: 1, unit: "m" } }
            }
        ],
        connections: [{
                id: "internal-signal",
                from: { instanceId: "source", portId: "output" },
                to: { instanceId: "sink", portId: "input" }
            }],
        exposes: [
            { id: "expose-input", portId: "input", instanceId: "source", childPortId: "input" },
            { id: "expose-output", portId: "output", instanceId: "sink", childPortId: "output" }
        ]
    };
}
function fixture() {
    return {
        schemaVersion: 1,
        id: "feedback-network",
        definitions: [
            leafDefinition("source"),
            leafDefinition("sink"),
            moduleDefinition(),
            {
                id: "assembly",
                domain: { id: "signal-flow", representation: "abstract-graph" },
                frame: frame(),
                instances: [
                    {
                        id: "module-a",
                        definitionId: "module",
                        parameters: { gain: { literal: 2 } },
                        transform: {
                            translation: { x: 10, y: 0, unit: "m" },
                            rotationRadians: Math.PI / 2,
                            scale: 2
                        }
                    },
                    {
                        id: "module-b",
                        definitionId: "module",
                        parameters: { gain: { literal: 3 } },
                        transform: { translation: { x: -4, y: 0, unit: "m" } }
                    }
                ],
                connections: [{
                        id: "assembly-link",
                        from: { instanceId: "module-a", portId: "output" },
                        to: { instanceId: "module-b", portId: "input" }
                    }]
            }
        ],
        root: { id: "root", definitionId: "assembly", parameters: {} }
    };
}
function expectCode(action, code) {
    assert.throws(action, error => {
        assert.ok(error instanceof SpatialCompositionError);
        assert.equal(error.code, code);
        assert.ok(error.path);
        return true;
    });
}
test("validates reusable definitions composed through two nested instance levels", () => {
    const model = fixture();
    assert.equal(validateSpatialComposition(model), true);
});
test("resolves nested transforms and parameter bindings deterministically", () => {
    const model = fixture();
    const first = resolveSpatialComposition(model);
    const second = resolveSpatialComposition(model);
    assert.deepEqual(first, second);
    const sourceA = first.instances.find(instance => instance.path.join("/") === "root/module-a/source");
    const sourceB = first.instances.find(instance => instance.path.join("/") === "root/module-b/source");
    assert.equal(sourceA.parameters.gain, 2);
    assert.equal(sourceB.parameters.gain, 3);
    assert.ok(Math.abs(sourceA.matrix[0]) < 1e-12);
    assert.ok(Math.abs(sourceA.matrix[1] - 2) < 1e-12);
    assert.ok(Math.abs(sourceA.matrix[2] + 2) < 1e-12);
    assert.ok(Math.abs(sourceA.matrix[3]) < 1e-12);
    assert.ok(Math.abs(sourceA.matrix[4] - 10) < 1e-12);
    assert.ok(Math.abs(sourceA.matrix[5] - 2) < 1e-12);
});
test("supports one definition reused with different parameters and transforms", () => {
    const resolved = resolveSpatialComposition(fixture());
    const moduleA = resolved.instances.find(instance => instance.path.join("/") === "root/module-a");
    const moduleB = resolved.instances.find(instance => instance.path.join("/") === "root/module-b");
    assert.equal(moduleA.parameters.gain, 2);
    assert.equal(moduleB.parameters.gain, 3);
    assert.notDeepEqual(moduleA.matrix, moduleB.matrix);
});
test("accepts cyclic domain relationships without treating them as recursive containment", () => {
    assert.equal(validateSpatialComposition(fixture()), true);
});
test("rejects recursive containment while retaining the full definition path", () => {
    const model = fixture();
    const a = { id: "a", domain: { id: "test", representation: "abstract-graph" }, frame: frame(),
        instances: [{ id: "to-b", definitionId: "b" }] };
    const b = { id: "b", domain: { id: "test", representation: "abstract-graph" }, frame: frame(),
        instances: [{ id: "to-a", definitionId: "a" }] };
    model.definitions = [a, b];
    model.root = { id: "root", definitionId: "a", parameters: {} };
    expectCode(() => validateSpatialComposition(model), "containment-cycle");
});
test("rejects incompatible semantic port types", () => {
    const model = fixture();
    model.definitions.find(definition => definition.id === "sink").ports[0].typeId = "signal.temperature";
    expectCode(() => validateSpatialComposition(model), "incompatible-connection");
});
test("rejects incompatible port direction", () => {
    const model = fixture();
    const module = model.definitions.find(definition => definition.id === "module");
    module.connections[0].from.portId = "input";
    expectCode(() => validateSpatialComposition(model), "incompatible-connection");
});
test("enforces connection cardinality at the owning composition boundary", () => {
    const model = fixture();
    const assembly = model.definitions.find(definition => definition.id === "assembly");
    assembly.instances.push({
        id: "module-c",
        definitionId: "module",
        parameters: { gain: { literal: 4 } }
    });
    assembly.connections.push({
        id: "second-use-of-module-a-output",
        from: { instanceId: "module-a", portId: "output" },
        to: { instanceId: "module-c", portId: "input" }
    });
    expectCode(() => validateSpatialComposition(model), "cardinality-violation");
});
test("rejects missing references and duplicate local identities", () => {
    const missing = fixture();
    missing.definitions.find(definition => definition.id === "module").connections[0].to.portId = "missing";
    expectCode(() => validateSpatialComposition(missing), "unresolved-port");
    const duplicate = fixture();
    duplicate.definitions.find(definition => definition.id === "module").instances.push({
        id: "source",
        definitionId: "sink",
        parameters: { gain: { parameter: "gain" } }
    });
    expectCode(() => validateSpatialComposition(duplicate), "duplicate-id");
});
test("rejects malformed and unresolved parameter bindings", () => {
    const missing = fixture();
    missing.definitions.find(definition => definition.id === "module").instances[0].parameters.gain = {
        parameter: "absent"
    };
    expectCode(() => validateSpatialComposition(missing), "unresolved-parameter");
    const malformed = fixture();
    malformed.definitions.find(definition => definition.id === "module").instances[0].parameters.gain = {
        literal: 1,
        parameter: "gain"
    };
    expectCode(() => validateSpatialComposition(malformed), "invalid-binding");
});
test("rejects coordinate-unit mismatches and invalid transforms", () => {
    const unitMismatch = fixture();
    unitMismatch.definitions.find(definition => definition.id === "source").frame.unit = "mm";
    expectCode(() => validateSpatialComposition(unitMismatch), "frame-unit-mismatch");
    const zeroScale = fixture();
    zeroScale.definitions.find(definition => definition.id === "assembly").instances[0].transform.scale = 0;
    expectCode(() => validateSpatialComposition(zeroScale), "invalid-scale");
});
test("requires explicit reflection when nested frame handedness changes", () => {
    const model = fixture();
    model.definitions.find(definition => definition.id === "source").frame.handedness = "left";
    expectCode(() => validateSpatialComposition(model), "handedness-mismatch");
    model.definitions.find(definition => definition.id === "module").instances[0].transform.reflection = "x";
    assert.equal(validateSpatialComposition(model), true);
});
test("validation is pure and created snapshots are canonical and immutable", () => {
    const model = fixture();
    const before = structuredClone(model);
    assert.equal(validateSpatialComposition(model), true);
    assert.deepEqual(model, before);
    const snapshot = createSpatialComposition(model);
    assert.ok(Object.isFrozen(snapshot));
    assert.ok(Object.isFrozen(snapshot.definitions[0]));
    assert.deepEqual(snapshot.definitions.map(definition => definition.id), [...snapshot.definitions.map(definition => definition.id)].sort());
});
test("rejects cyclic non-JSON payloads and non-finite values", () => {
    const cyclic = fixture();
    cyclic.definitions[0].entities[0].data = {};
    cyclic.definitions[0].entities[0].data.self = cyclic.definitions[0].entities[0].data;
    expectCode(() => createSpatialComposition(cyclic), "cyclic-data");
    const nonFinite = fixture();
    nonFinite.definitions.find(definition => definition.id === "assembly").instances[0].transform.rotationRadians = Infinity;
    expectCode(() => validateSpatialComposition(nonFinite), "invalid-rotation");
});
test("keeps domain representations and domain-defined parameter types open", () => {
    const model = fixture();
    const assembly = model.definitions.find(definition => definition.id === "assembly");
    assembly.domain.representation = "thermodynamic.plot/enthalpy-entropy";
    assembly.parameters = [{ id: "projection", type: "plot.projection" }];
    model.root.parameters = { projection: { horizontalAxis: "h", verticalAxis: "s" } };
    assert.equal(validateSpatialComposition(model), true);
});
test("deep recursive containment resolves iteratively with stable full instance paths", () => {
    const depth = 48;
    const definitions = Array.from({ length: depth }, (_, index) => ({
        id: `level-${String(index).padStart(2, "0")}`,
        domain: { id: "stress.recursive-chain", representation: "abstract-graph" },
        frame: frame(),
        instances: index === depth - 1 ? [] : [{
                id: `child-${String(index + 1).padStart(2, "0")}`,
                definitionId: `level-${String(index + 1).padStart(2, "0")}`,
                transform: { translation: { x: 1, y: 0, unit: "m" } }
            }]
    }));
    const model = {
        schemaVersion: 1,
        id: "deep-containment-chain",
        definitions,
        root: { id: "root", definitionId: "level-00", parameters: {} }
    };
    assert.equal(validateSpatialComposition(model), true);
    const resolved = resolveSpatialComposition(model);
    assert.equal(resolved.instances.length, depth);
    const leaf = resolved.instances.find(instance => instance.definitionId === `level-${String(depth - 1).padStart(2, "0")}`);
    assert.equal(leaf.path.length, depth);
    assert.equal(leaf.matrix[4], depth - 1);
});
test("broad reusable fan-out is deterministic under definition and instance reordering", () => {
    const fanOut = 512;
    const leaf = {
        id: "leaf",
        domain: { id: "stress.fan-out", representation: "abstract-graph" },
        frame: frame(),
        entities: [{ id: "anchor", kind: "junction" }]
    };
    const assembly = {
        id: "assembly",
        domain: { id: "stress.fan-out", representation: "abstract-graph" },
        frame: frame(),
        instances: Array.from({ length: fanOut }, (_, index) => ({
            id: `leaf-${String(index).padStart(4, "0")}`,
            definitionId: "leaf",
            transform: { translation: { x: index, y: 0, unit: "m" } }
        }))
    };
    const model = {
        schemaVersion: 1,
        id: "broad-reusable-fan-out",
        definitions: [leaf, assembly],
        root: { id: "root", definitionId: "assembly", parameters: {} }
    };
    const reordered = structuredClone(model);
    reordered.definitions.reverse();
    reordered.definitions.find(definition => definition.id === "assembly").instances.reverse();
    const first = resolveSpatialComposition(model);
    const second = resolveSpatialComposition(reordered);
    assert.equal(first.instances.length, fanOut + 1);
    assert.deepEqual(first, second);
    assert.equal(first.instances.at(-1).path.length, 2);
});
test("public-port exposure rejects a child port with changed direction", () => {
    const model = fixture();
    const module = model.definitions.find(definition => definition.id === "module");
    module.exposes[0].childPortId = "output";
    expectCode(() => validateSpatialComposition(model), "incompatible-exposure");
});
