import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("worm_gears_ratio registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "worm_gears_ratio");
  assert.ok(entry, "worm_gears_ratio in manifest");
  const topic = await loadTopic("worm_gears_ratio");
  assert.ok(topic, "worm_gears_ratio loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "worm_gears_ratio system");
});
