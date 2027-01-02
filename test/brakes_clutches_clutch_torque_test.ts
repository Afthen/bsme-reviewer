import { test } from "node:test";
import assert from "node:assert/strict";
import { TOPIC_MANIFEST, loadTopic } from "@topics/index.js";

test("brakes_clutches_clutch_torque registers and loads", async () => {
  const entry = TOPIC_MANIFEST.find(e => e.id === "brakes_clutches_clutch_torque");
  assert.ok(entry, "brakes_clutches_clutch_torque in manifest");
  const topic = await loadTopic("brakes_clutches_clutch_torque");
  assert.ok(topic, "brakes_clutches_clutch_torque loads");
  const sys = topic.createSystem({});
  assert.ok(sys, "brakes_clutches_clutch_torque system");
});
