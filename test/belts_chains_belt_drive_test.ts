import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("belts_chains_belt_drive registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "belts_chains_belt_drive");
  assert.ok(entry, "belts_chains_belt_drive in manifest");
  const topic = await loadTopic("belts_chains_belt_drive");
  assert.ok(topic, "belts_chains_belt_drive loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "belts_chains_belt_drive system");
});
