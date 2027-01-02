import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("worm_gears_lead_angle registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "worm_gears_lead_angle");
  assert.ok(entry, "worm_gears_lead_angle in manifest");
  const topic = await loadTopic("worm_gears_lead_angle");
  assert.ok(topic, "worm_gears_lead_angle loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "worm_gears_lead_angle system");
});
