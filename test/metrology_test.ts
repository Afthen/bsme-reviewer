import test from "node:test";
import assert from "node:assert/strict";
import { loadTopic } from "@topics/index.js";

const IDS = ['metrology_fits', 'metrology_gauges', 'metrology_reading'];

test("metrology topics register as manufacturing leaves", async () => {
  for (const id of IDS) {
    const topic = await loadTopic(id);
    assert.ok(topic, "topic should load: " + id);
    assert.equal(topic.category, "Manufacturing");
    assert.ok(Array.isArray(topic.solverRelations));
  }
});

test("metrology topics create finite SI and US systems", async () => {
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

test("metrology fits and micrometer reading follow independent arithmetic", async () => {
  const t1 = await loadTopic("metrology_fits");
  const s1 = t1.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s1.hole_tol - (s1.hole_max - s1.hole_min)) < 0.5);
  assert.ok(Math.abs(s1.allowance - (s1.hole_min - s1.shaft_max)) < 0.5);
  const t2 = await loadTopic("metrology_reading");
  const s2 = t2.createSystem({ sys: "SI" });
  assert.ok(Math.abs(s2.reading - (s2.sleeve + s2.thimble * 0.01)) < 0.5);
});
