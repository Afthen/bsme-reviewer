import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['heat_treatment_hardness', 'heat_treatment_carbon', 'heat_treatment_terms'];

test("heat_treatment topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("heat_treatment topics create finite SI and US systems", async () => {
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

test("heat treatment hardness and carbon limit follow independent arithmetic", async () => {
  const t1 = await loadTopic("heat_treatment_hardness");
  const s1 = t1.createSystem({ sys: "SI" });
  const hb = 2 * s1.F / (Math.PI * s1.D * (s1.D - Math.sqrt(s1.D * s1.D - s1.d * s1.d)));
  assert.ok(Math.abs(s1.HB - hb) < 0.5);
  const t2 = await loadTopic("heat_treatment_carbon");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.limit - 0.60) < 0.5);
});
