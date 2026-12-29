import test from "node:test";
import assert from "node:assert/strict";
import { measurementUncertaintyTopic } from "../src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/index.js";
test("measurement-analysis problems use an independent sample-standard-deviation oracle", () => {
    const s = measurementUncertaintyTopic.createSystem({ sys: "SI", rng: () => 0.5 });
    const mean = (s.x1 + s.x2 + s.x3) / 3, deviation = Math.sqrt(((s.x1 - mean) ** 2 + (s.x2 - mean) ** 2 + (s.x3 - mean) ** 2) / 2);
    assert.ok(Math.abs(s.x_mean - mean) < 1e-12);
    assert.ok(Math.abs(s.s - deviation) < 1e-12);
    assert.ok(Math.abs(s.U - s.k * deviation) < 1e-12);
    assert.ok(Math.abs(s.bias - (mean - s.x_ref)) < 1e-12);
    assert.ok(Math.abs(s.pct_bias - 100 * s.bias / s.x_ref) < 1e-12);
    assert.ok(Math.abs(s.CV - deviation / mean) < 1e-12);
});
test("measurement-analysis problems project length quantities into customary units", () => {
    const s = measurementUncertaintyTopic.createSystem({ sys: "US", rng: () => 0.5 });
    assert.equal(s._u.x1, "in");
    assert.equal(s._u.U, "in");
    assert.equal(s._u.pct_bias, "%");
});
