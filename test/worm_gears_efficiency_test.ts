import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("worm_gears_efficiency registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "worm_gears_efficiency");
  assert.ok(entry, "worm_gears_efficiency in manifest");
  const topic = await loadTopic("worm_gears_efficiency");
  assert.ok(topic, "worm_gears_efficiency loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "worm_gears_efficiency system");
});
