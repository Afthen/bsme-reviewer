import test from "node:test";
import assert from "node:assert/strict";
import { convertUnitValue } from "../src/cas/units/index.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
import { createSpatialCompositionFromComponents } from "../src/core/spatial/spatial_component_factory.js";
import { createDeclaredSchematicSpatialView } from "../src/core/spatial/spatial_schematic_view.js";
import { createGroundTruthSystem } from "../src/topics/machine_design/spur_gears/system.js";
import { createThickWalledCylindersSystem } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js";
import { createThickWalledCylinderRecursiveSpatialView, deriveThickCylinderOracle, validateThickCylinderComposition } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/spatial_composition.js";
import { createSpurGearRecursiveSpatialView, deriveSpurGearPitchOracle, validateSpurGearComposition } from "../src/topics/machine_design/spur_gears/spatial_composition.js";
import { createOpenFeedwaterSystem } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/system.js";
import { createOpenFeedwaterRecursiveSpatialView, deriveOpenFeedwaterMixingOracle, validateOpenFeedwaterComposition } from "../src/topics/powerplant_design/steam_power_plants/feedwater_heaters/open_feedwater_heater/spatial_composition.js";
function near(actual, expected, tolerance = Math.max(1e-8, Math.abs(expected) * 1e-10)) {
    assert.ok(Number.isFinite(actual));
    assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected} ± ${tolerance}`);
}
function testGearView(system) {
    const view = createSpurGearRecursiveSpatialView(system);
    const assembly = view.composition.definitions.find(item => item.id === "gear-pair");
    const gearDefinition = view.composition.definitions.find(item => item.id === "gear");
    assert.equal(gearDefinition.parameters.length, 2);
    assert.equal(assembly.instances.length, 2);
    assert.ok(assembly.instances.every(instance => instance.definitionId === "gear"));
    const pinion = assembly.instances.find(instance => instance.id === "pinion");
    const gear = assembly.instances.find(instance => instance.id === "gear");
    assert.notDeepEqual(pinion.parameters, gear.parameters);
    assert.equal(validateSpurGearComposition(view.composition, view.oracle), true);
    const resolvedPinion = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/pinion");
    const resolvedGear = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/gear");
    near(resolvedPinion.parameters.pitchDiameter.value, view.oracle.d1);
    near(resolvedGear.parameters.pitchDiameter.value, view.oracle.d2);
    near(resolvedGear.matrix[4], view.oracle.centerDistance);
    near(resolvedGear.matrix[5], 0);
    const pinionCircle = view.projection.nodes.find(item => item.id === "pinion").geometry;
    const gearCircle = view.projection.nodes.find(item => item.id === "gear").geometry;
    const pitchPointNode = view.projection.nodes.find(item => item.id === "pitch-point");
    const pitchPoint = pitchPointNode.geometry.position;
    assert.equal(pitchPointNode.label, "P");
    near(Math.hypot(gearCircle.center.x - pinionCircle.center.x, gearCircle.center.y - pinionCircle.center.y), view.oracle.r1 + view.oracle.r2);
    near(Math.hypot(pitchPoint.x - pinionCircle.center.x, pitchPoint.y - pinionCircle.center.y), view.oracle.r1);
    near(Math.hypot(gearCircle.center.x - pitchPoint.x, gearCircle.center.y - pitchPoint.y), view.oracle.r2);
    assert.deepEqual(view.layout.placements.map(item => item.geometry), view.projection.nodes.map(item => item.geometry));
    assert.deepEqual(view.layout.edges, view.projection.edges);
    assert.equal(Object.isFrozen(view.projection.nodes[0].geometry), true);
    return view;
}
test("SI spur-gear composition reuses one definition and independently preserves pitch geometry", () => {
    const system = createGroundTruthSystem({ sys: "SI" });
    const view = testGearView(system);
    near(view.oracle.d1, system.T_1 * system.m);
    near(view.oracle.d2, system.T_2 * system.m);
    near(view.oracle.centerDistance, system.m * (system.T_1 + system.T_2) / 2);
    assert.deepEqual(view.projection.annotations.map(annotation => annotation.label), ["C"]);
});
test("US spur-gear composition independently derives diameters from diametral pitch", () => {
    const system = createGroundTruthSystem({ sys: "US" });
    const view = testGearView(system);
    near(view.oracle.d1, convertUnitValue(system.T_1 / system.P_d, "in", "mm", DIMENSIONS.LENGTH));
    near(view.oracle.d2, convertUnitValue(system.T_2 / system.P_d, "in", "mm", DIMENSIONS.LENGTH));
    near(view.oracle.centerDistance, convertUnitValue((system.T_1 + system.T_2) / (2 * system.P_d), "in", "mm", DIMENSIONS.LENGTH));
});
test("spur-gear projection normalizes mixed display length units at the domain boundary", () => {
    const system = structuredClone(createGroundTruthSystem({ sys: "SI" }));
    system.D_P1 = convertUnitValue(system.D_P1, "mm", "in", DIMENSIONS.LENGTH);
    system.D_P2 = convertUnitValue(system.D_P2, "mm", "cm", DIMENSIONS.LENGTH);
    system.C = convertUnitValue(system.C, "mm", "in", DIMENSIONS.LENGTH);
    system._u.D_P1 = "in";
    system._u.D_P2 = "cm";
    system._u.C = "in";
    const view = testGearView(system);
    near(view.oracle.d1, system.T_1 * system.m);
    near(view.oracle.d2, system.T_2 * system.m);
});
test("spur-gear domain validator rejects non-unit physical scale and displaced gear centers", () => {
    const view = createSpurGearRecursiveSpatialView(createGroundTruthSystem({ sys: "SI" }));
    const scaled = structuredClone(view.composition);
    scaled.definitions.find(item => item.id === "gear-pair")
        .instances.find(item => item.id === "gear").transform.scale = 1.01;
    assert.throws(() => validateSpurGearComposition(scaled, view.oracle), /unit scale|rigid pitch-mesh/);
    const displaced = structuredClone(view.composition);
    displaced.definitions.find(item => item.id === "gear-pair")
        .instances.find(item => item.id === "gear").transform.translation.x += 1;
    assert.throws(() => validateSpurGearComposition(displaced, view.oracle), /rigid pitch-mesh/);
});
test("US spur-gear oracle rejects an undeclared diametral-pitch unit", () => {
    const system = structuredClone(createGroundTruthSystem({ sys: "US" }));
    system._u.P_d = "teeth/mm";
    assert.throws(() => deriveSpurGearPitchOracle(system), /canonical teeth\/in unit/);
});
test("spur-gear independent oracle rejects a mismatched source center distance", () => {
    const system = structuredClone(createGroundTruthSystem({ sys: "SI" }));
    system.C += 1;
    assert.throws(() => deriveSpurGearPitchOracle(system), /independent centerDistance|sum of pitch radii/);
});
function testFeedwaterView(system, configuration = {}) {
    const view = createOpenFeedwaterRecursiveSpatialView(system, { configuration });
    assert.equal(validateOpenFeedwaterComposition(view.composition), true);
    const root = view.composition.definitions.find(item => item.id === "open-heater-plant");
    const heater = view.composition.definitions.find(item => item.id === "open-heater-subsystem");
    const mixer = view.composition.definitions.find(item => item.id === "direct-contact-mixer");
    assert.equal(root.instances.length, 3);
    assert.equal(heater.instances.length, 2);
    assert.equal(heater.exposes.length, 2);
    assert.equal(mixer.ports.length, 3);
    assert.ok(view.resolvedComposition.instances.some(item => item.path.join("/") === "root/heater/mixer"));
    const feedwater = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/heater/feedwater");
    near(feedwater.parameters.massFlow.value, view.oracle.mFw);
    near(feedwater.parameters.specificEnthalpy.value, view.oracle.hFw);
    assert.deepEqual(view.layout.edges, view.projection.edges);
    assert.equal(view.layout.routes.length, 3);
    near(view.oracle.massResidual, 0);
    near(view.oracle.energyResidual, 0, 1e-7);
    return view;
}
test("thick-cylinder composition reuses one boundary definition and independently preserves concentric radii in SI and US", () => {
    for (const sys of ["SI", "US"]) {
        const system = createThickWalledCylindersSystem({ sys });
        const view = createThickWalledCylinderRecursiveSpatialView(system);
        const section = view.composition.definitions.find(item => item.id === "cylinder-section");
        const boundary = view.composition.definitions.find(item => item.id === "circular-boundary");
        assert.equal(section.instances.length, 2);
        assert.equal(section.instances[0].definitionId, "circular-boundary");
        assert.equal(section.instances[1].definitionId, "circular-boundary");
        assert.equal(boundary.parameters[0].unit, "mm");
        assert.equal(validateThickCylinderComposition(view.composition, view.oracle), true);
        const bore = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/bore");
        const outer = view.resolvedComposition.instances.find(item => item.path.join("/") === "root/outer-wall");
        near(bore.parameters.radius.value, view.oracle.ri);
        near(outer.parameters.radius.value, view.oracle.ro);
        near(bore.matrix[4], outer.matrix[4]);
        near(bore.matrix[5], outer.matrix[5]);
        const circles = view.projection.nodes.map(node => node.geometry);
        assert.equal(circles.length, 2);
        near(circles[0].center.x, circles[1].center.x);
        near(circles[0].center.y, circles[1].center.y);
        near(circles[0].radius, view.oracle.ri);
        near(circles[1].radius, view.oracle.ro);
        near(view.oracle.thickness, view.oracle.ro - view.oracle.ri);
        assert.equal(view.layout.placements.length, 2);
        assert.equal(view.projection.annotations[0].label, "t");
    }
});
test("thick-cylinder composition rejects a displaced boundary and inconsistent wall thickness", () => {
    const system = createThickWalledCylindersSystem({ sys: "SI" });
    const view = createThickWalledCylinderRecursiveSpatialView(system);
    const displaced = structuredClone(view.composition);
    displaced.definitions.find(item => item.id === "cylinder-section")
        .instances.find(item => item.id === "outer-wall").transform.translation.x = 1;
    assert.throws(() => validateThickCylinderComposition(displaced, view.oracle), /shared physical axis/);
    assert.throws(() => deriveThickCylinderOracle({ ...system, t: system.t + 1 }), /D_i = 2r_i, D_o = 2r_o, and t = r_o - r_i/);
});
test("SI open feedwater heater uses nested typed ports and independent mass-energy balances", () => {
    const system = createOpenFeedwaterSystem({ sys: "SI" });
    const view = testFeedwaterView(system);
    near(view.oracle.mOut, view.oracle.mFw + view.oracle.mBleed);
    near(view.oracle.hOut, (view.oracle.mFw * view.oracle.hFw + view.oracle.mBleed * view.oracle.hBleed) / view.oracle.mOut);
    assert.deepEqual(view.layout.edges.map(edge => [edge.from, edge.to]), [["feedwater", "mixer"], ["extraction", "mixer"], ["mixer", "outlet"]]);
});
test("US open feedwater heater normalizes flow and enthalpy before composition", () => {
    const system = createOpenFeedwaterSystem({ sys: "US" });
    const view = testFeedwaterView(system);
    near(view.oracle.mFw, convertUnitValue(system.m_fw, system._u.m_fw, "kg/s", DIMENSIONS.MASS_FLOW));
    near(view.oracle.hBleed, convertUnitValue(system.h_bleed, system._u.h_bleed, "kJ/kg", DIMENSIONS.SPECIFIC_ENERGY));
});
test("schematic layout changes cannot change feedwater topology or thermodynamic balances", () => {
    const system = createOpenFeedwaterSystem({ sys: "SI" });
    const compact = testFeedwaterView(system);
    const spacious = testFeedwaterView(system, { gapX: 180, gapY: 100 });
    assert.notDeepEqual(compact.layout.placements, spacious.layout.placements);
    assert.deepEqual(compact.projection.edges, spacious.projection.edges);
    assert.deepEqual(compact.layout.edges, spacious.layout.edges);
    assert.deepEqual(compact.oracle, spacious.oracle);
});
test("open-heater source state rejects independently inconsistent outlet enthalpy", () => {
    const system = structuredClone(createOpenFeedwaterSystem({ sys: "SI" }));
    system.h_out += 1;
    assert.throws(() => deriveOpenFeedwaterMixingOracle(system), /independent adiabatic mixing energy balance/);
});
test("open-heater composition rejects a missing exposed mixer interface", () => {
    const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
    const malformed = structuredClone(view.composition);
    malformed.definitions.find(item => item.id === "open-heater-subsystem").exposes.pop();
    assert.throws(() => validateOpenFeedwaterComposition(malformed));
});
test("open-heater composition rejects a port that no longer declares mass-flow semantics", () => {
    const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
    const malformed = structuredClone(view.composition);
    malformed.definitions.find(item => item.id === "direct-contact-mixer")
        .ports.find(item => item.id === "steam-in").typeId = "generic.connection";
    assert.throws(() => validateOpenFeedwaterComposition(malformed));
});
test("open-heater composition rejects a missing process-boundary connection", () => {
    const view = createOpenFeedwaterRecursiveSpatialView(createOpenFeedwaterSystem({ sys: "SI" }));
    const malformed = structuredClone(view.composition);
    malformed.definitions.find(item => item.id === "open-heater-plant").connections.pop();
    assert.throws(() => validateOpenFeedwaterComposition(malformed));
});
test("declared schematic composition preserves routed relationships, direction, and reusable geometry", () => {
    const routes = {
        forward: [{ x: 2, y: 0.5 }, { x: 3, y: 0.5 }, { x: 4, y: 0.5 }],
        feedback: [{ x: 5, y: 1 }, { x: 5, y: 2 }, { x: 1, y: 2 }, { x: 1, y: 1 }]
    };
    const composition = createSpatialCompositionFromComponents({
        id: "declared-schematic-regression",
        domainId: "test.declared-schematic",
        representation: "schematic-topology",
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "schematic-layout", handedness: "right" },
        components: [
            { id: "source", kind: "source-component", geometry: { kind: "rectangle", x: 0, y: 0, width: 2, height: 1 } },
            { id: "target", kind: "target-component", geometry: { kind: "rectangle", x: 4, y: 0, width: 2, height: 1 } }
        ],
        relationships: [
            { id: "forward", kind: "directed-flow", from: "source", to: "target", data: { directed: true, route: routes.forward, visualClass: "spatial-flow-wind spatial-mechanical-transfer" } },
            { id: "feedback", kind: "undirected-coupling", from: "target", to: "source", data: { directed: false, route: routes.feedback, visualClass: "spatial-shaft" } }
        ]
    });
    const view = createDeclaredSchematicSpatialView({
        id: "declared-schematic-regression",
        title: "Declared schematic regression",
        description: "Two reusable components connected by declared directed and undirected routes.",
        composition
    });
    assert.equal(view.projection.representation.semanticClass, "schematic-topology");
    assert.equal(view.projection.frame.yDirection, "down");
    assert.deepEqual(view.projection.edges.map(edge => edge.id).sort(), ["feedback", "forward"]);
    const edges = new Map(view.projection.edges.map(edge => [edge.id, edge]));
    assert.equal(edges.get("forward").directed, true);
    assert.equal(edges.get("forward").visualClass, "spatial-flow-wind spatial-mechanical-transfer");
    assert.deepEqual(edges.get("forward").route, routes.forward);
    assert.equal(edges.get("feedback").directed, false);
    assert.equal(view.layout.strategy.id, "spatial.schematic.preserve-declared-geometry");
    assert.equal(view.layout.routes.length, 2);
    assert.deepEqual(view.layout.routes.find(route => route.id === "feedback").points, routes.feedback);
});
test("declared schematic composition rejects relationships without complete finite routes", () => {
    const composition = createSpatialCompositionFromComponents({
        id: "invalid-declared-schematic",
        domainId: "test.invalid-schematic",
        representation: "schematic-topology",
        frame: { dimension: 2, coordinateSystem: "cartesian", unit: "schematic-layout", handedness: "right" },
        components: [
            { id: "a", geometry: { kind: "rectangle", x: 0, y: 0, width: 2, height: 1 } },
            { id: "b", geometry: { kind: "rectangle", x: 4, y: 0, width: 2, height: 1 } }
        ],
        relationships: [{ id: "missing-route", kind: "flow", from: "a", to: "b" }]
    });
    assert.throws(() => createDeclaredSchematicSpatialView({
        id: "invalid-declared-schematic",
        title: "Invalid declared schematic",
        description: "A route is deliberately omitted.",
        composition
    }), /route points/);
});
