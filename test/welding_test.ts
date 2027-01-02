import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['welding_heat_input', 'welding_electrode', 'welding_terms'];

test("welding topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("welding topics create finite SI and US systems", async () => {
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

test("welding heat input and electrode mass follow independent arithmetic", async () => {
  const t1 = await loadTopic("welding_heat_input");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.H - s1.V * s1.I / s1.v) < 0.5);
  const t2 = await loadTopic("welding_electrode");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.m - s2.A * s2.L * s2.rho / 1000) < 0.5);
  assert.ok(Math.abs(s2.m_e - s2.m / s2.eta) < 0.5);
});
