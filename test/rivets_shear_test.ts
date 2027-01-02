import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("rivets_shear registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "rivets_shear");
  assert.ok(entry, "rivets_shear in manifest");
  const topic = await loadTopic("rivets_shear");
  assert.ok(topic, "rivets_shear loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "rivets_shear system");
});
