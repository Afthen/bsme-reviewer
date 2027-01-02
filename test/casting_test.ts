import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['casting_shrinkage', 'casting_solidification', 'casting_terms'];

test("casting topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("casting topics create finite SI and US systems", async () => {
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

test("casting shrinkage and solidification follow independent arithmetic", async () => {
  const t1 = await loadTopic("casting_shrinkage");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.L_p - s1.L_part * (1 + s1.s)) < 0.5);
  const t2 = await loadTopic("casting_solidification");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.ratio - (s2.r2 / s2.r1) ** 2) < 0.5);
});
