import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("rivets_bearing registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "rivets_bearing");
  assert.ok(entry, "rivets_bearing in manifest");
  const topic = await loadTopic("rivets_bearing");
  assert.ok(topic, "rivets_bearing loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "rivets_bearing system");
});
