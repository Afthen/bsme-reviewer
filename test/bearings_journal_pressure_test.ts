import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("bearings_journal_pressure registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "bearings_journal_pressure");
  assert.ok(entry, "bearings_journal_pressure in manifest");
  const topic = await loadTopic("bearings_journal_pressure");
  assert.ok(topic, "bearings_journal_pressure loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "bearings_journal_pressure system");
});
