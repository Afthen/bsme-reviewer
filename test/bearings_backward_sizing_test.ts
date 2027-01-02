import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("bearings_backward_sizing registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "bearings_backward_sizing");
  assert.ok(entry, "bearings_backward_sizing in manifest");
  const topic = await loadTopic("bearings_backward_sizing");
  assert.ok(topic, "bearings_backward_sizing loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "bearings_backward_sizing system");
});
