import test from "node:test";
import assert from "node:assert/strict";
import { projectTopicSystem } from "../src/core/knowledge/topic_system_projection.js";
import { convertUnitValue } from "../src/cas/units/index.js";
const variables = {
    length: {
        name: "Length",
        nameAliases: ["L"],
        aliases: ["x"],
        unit: "m",
        dimension: "length"
    }
};
const values = { length: 2 };
test("SI topic projection preserves canonical values and metadata", () => {
    assert.deepEqual(projectTopicSystem(variables, values, "SI"), {
        sys: "SI",
        length: 2,
        _names: { length: "L" },
        _u: { length: "m" }
    });
});
test("US topic projection converts only the representation boundary", () => {
    const projected = projectTopicSystem(variables, values, "US", { length: "ft" });
    assert.equal(projected.length, convertUnitValue(2, "m", "ft", "length"));
    assert.equal(projected.sys, "US");
    assert.deepEqual(projected._names, { length: "L" });
    assert.deepEqual(projected._u, { length: "ft" });
});
test("topic projection rejects missing ground-truth variables", () => {
    assert.throws(() => projectTopicSystem(variables, {}, "SI"), /Topic ground truth is missing variable \[length\]/);
});
test("topic projection rejects unsupported systems", () => {
    assert.throws(() => projectTopicSystem(variables, values, "metric"), /Unsupported topic system "metric"/);
});
