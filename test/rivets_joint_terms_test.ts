import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("rivets_joint_terms registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "rivets_joint_terms");
  assert.ok(entry, "rivets_joint_terms in manifest");
  const topic = await loadTopic("rivets_joint_terms");
  assert.ok(topic, "rivets_joint_terms loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "rivets_joint_terms system");
});
