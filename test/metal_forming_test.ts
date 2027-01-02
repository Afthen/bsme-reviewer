import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['metal_forming_rolling', 'metal_forming_forging', 'metal_forming_extrusion'];

test("metal_forming topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("metal_forming topics create finite SI and US systems", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    for (const sys of ["SI", "US"]) {
      const state = topic.createSystem({ sys });
      assert.equal(state.sys, sys);
      for (const [key, meta] of Object.entries(topic.varsDb)) {
        if (meta.isAbstract) continue;
        assert.ok(Number.isFinite(state[key]), id + "[" + sys + "]." + key + " must be numeric");
      }
    }
  }
});

test("metal forming rolling, forging and extrusion follow independent arithmetic", async () => {
  const t1 = await loadTopic("metal_forming_rolling");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.r - (s1.t0 - s1.tf) / s1.t0 * 100) < 0.5);
  assert.ok(Math.abs(s1.eps - Math.log(s1.t0 / s1.tf)) < 0.5);
  const t2 = await loadTopic("metal_forming_forging");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.F - s2.sigma_f * s2.A) < 0.5);
  const t3 = await loadTopic("metal_forming_extrusion");
  const s3 = t3.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s3.R - s3.A0 / s3.Af) < 0.5);
  assert.ok(Math.abs(s3.F - s3.A0 * s3.k * Math.log(s3.R)) < 200);
});
