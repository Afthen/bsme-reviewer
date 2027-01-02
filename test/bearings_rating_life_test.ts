import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("bearings_rating_life registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "bearings_rating_life");
  assert.ok(entry, "bearings_rating_life in manifest");
  const topic = await loadTopic("bearings_rating_life");
  assert.ok(topic, "bearings_rating_life loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "bearings_rating_life system");
});
