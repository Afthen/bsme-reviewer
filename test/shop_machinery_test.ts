import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['shop_machinery_tools', 'shop_machinery_capacity', 'shop_machinery_terms'];

test("shop_machinery topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("shop_machinery topics create finite SI and US systems", async () => {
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

test("shop machinery cutting speed and press margin follow independent arithmetic", async () => {
  const t1 = await loadTopic("shop_machinery_capacity");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.v - (Math.PI * s1.D * s1.n) / 1000) < 0.5);
  assert.ok(Math.abs(s1.margin - (s1.tonnage - s1.F_blank)) < 0.5);
});
