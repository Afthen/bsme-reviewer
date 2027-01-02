import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("brakes_clutches_heat registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "brakes_clutches_heat");
  assert.ok(entry, "brakes_clutches_heat in manifest");
  const topic = await loadTopic("brakes_clutches_heat");
  assert.ok(topic, "brakes_clutches_heat loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "brakes_clutches_heat system");
});
