import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['sheet_metal_bending', 'sheet_metal_blanking', 'sheet_metal_terms'];

test("sheet_metal topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("sheet_metal topics create finite SI and US systems", async () => {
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

test("sheet metal bending and blanking follow independent arithmetic", async () => {
  const t1 = await loadTopic("sheet_metal_bending");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.BA - (Math.PI / 180) * s1.theta * (s1.R + s1.K * s1.t)) < 0.5);
  const t2 = await loadTopic("sheet_metal_blanking");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.F - s2.tau * s2.L * s2.t) < 20);
});
