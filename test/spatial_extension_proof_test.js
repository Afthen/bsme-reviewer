import test from "node:test";
import assert from "node:assert/strict";
import { createOpenBeltSpatialView, deriveOpenBeltOracle, validateOpenBeltComposition } from "../src/spatial_extensions/open_belt_drive.js";
import { createSpatialSvgRenderPlan } from "../src/ui/spatial/spatial_svg_renderer.js";
test("new open-belt domain extends composition, physical strategy, and renderer without central dispatch", () => {
    const view = createOpenBeltSpatialView({ driverPitchDiameter: 120, drivenPitchDiameter: 240, centerDistance: 500 });
    const assembly = view.composition.definitions.find(d => d.id === "open-belt-drive");
    assert.equal(assembly.instances.length, 2);
    assert.ok(assembly.instances.every(i => i.definitionId === "pulley"));
    assert.equal(view.projection.representation.id, "mechanical.open-belt-drive");
    assert.equal(view.layout.strategy.id, "spatial.physical.preserve-geometry");
    assert.equal(view.projection.nodes.length, 2);
    assert.equal(view.projection.edges.length, 1);
    assert.ok(view.oracle.approximatePitchLength > 1000);
    const plan = createSpatialSvgRenderPlan({
        projection: view.projection,
        layout: view.layout,
        title: "Open-belt drive",
        description: "Two pitch pulleys with a center-distance relationship.",
        caption: view.projection.caption
    });
    assert.equal(plan.nodes.length, 2);
    assert.equal(plan.edges.length, 1);
    assert.ok(plan.annotations.some(item => item.id === "belt-length"));
});
test("open-belt domain oracle rejects infeasible center distance and malformed dimensions", () => {
    assert.throws(() => deriveOpenBeltOracle({ driverPitchDiameter: 200, drivenPitchDiameter: 100, centerDistance: 40 }), /center distance/);
    assert.throws(() => deriveOpenBeltOracle({ driverPitchDiameter: 0, drivenPitchDiameter: 100, centerDistance: 500 }), /positive and finite/);
    assert.throws(() => deriveOpenBeltOracle({ driverPitchDiameter: 100, drivenPitchDiameter: 100, centerDistance: Infinity }), /positive and finite/);
});
test("open-belt domain validator rejects physically altered instance transforms", () => {
    const view = createOpenBeltSpatialView({ driverPitchDiameter: 120, drivenPitchDiameter: 240, centerDistance: 500 });
    const altered = structuredClone(view.composition);
    altered.definitions.find(d => d.id === "open-belt-drive").instances.find(i => i.id === "driven").transform.scale = 1.2;
    assert.throws(() => validateOpenBeltComposition(altered, view.oracle), /physical center-distance invariant/);
});
