import test from "node:test";
import assert from "node:assert/strict";
import { thickWalledCylindersTopic } from "../src/topics/machine_design/pressure_vessels/thick_walled_cylinders/index.js";
import { thinWalledCylindersTopic } from "../src/topics/machine_design/pressure_vessels/thin_walled_cylinders/index.js";
import { thinWalledSpheresTopic } from "../src/topics/machine_design/pressure_vessels/thin_walled_spheres/index.js";
import { asmeShellsAndHeadsTopic } from "../src/topics/machine_design/pressure_vessels/asme_shells_and_heads/index.js";
test("pressure-vessel topic modules expose stable canonical IDs, relations, constraints, and systems", () => {
    const topics = [thickWalledCylindersTopic, thinWalledCylindersTopic, thinWalledSpheresTopic, asmeShellsAndHeadsTopic];
    assert.deepEqual(topics.map(topic => topic.id), [
        "pv_thick_walled_cylinders",
        "pv_thin_walled_cylinders",
        "pv_thin_walled_spheres",
        "pv_asme_shells_and_heads"
    ]);
    assert.ok(topics.every(topic => Object.isFrozen(topic) && topic.equations.length >= 8));
    assert.ok(topics.every(topic => Object.keys(topic.varsDb).length >= 10));
    assert.ok(topics.every(topic => topic.createSystem({ sys: "SI" }).sys === "SI"));
    assert.ok(thinWalledCylindersTopic.constraints.some(item => item.left === "t" && item.rightVariable === "r_i"));
    assert.ok(thinWalledSpheresTopic.constraints.some(item => item.left === "t" && item.rightVariable === "r_i"));
    assert.ok(thickWalledCylindersTopic.constraints.length > 0);
});
