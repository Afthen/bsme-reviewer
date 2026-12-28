import test from "node:test";
import assert from "node:assert/strict";

import { TOPIC_MANIFEST, loadAllTopics, loadTopic } from "../src/topics/index.js";

test("every registered topic satisfies the runtime topic-bundle core contract", async () => {
  const topics = await loadAllTopics();
  assert.equal(topics.length, TOPIC_MANIFEST.length);

  const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
  assert.equal(manifestById.size, TOPIC_MANIFEST.length);

  for (const topic of topics) {
    const manifest = manifestById.get(topic.id);
    assert.ok(manifest, "loaded topic must have a generated manifest entry: " + topic.id);
    assert.equal(topic.title, manifest.title, topic.id + " title must match its generated manifest");
    assert.equal(topic.subject, manifest.subject, topic.id + " subject must match its generated manifest");
    assert.ok(topic.varsDb && typeof topic.varsDb === "object" && !Array.isArray(topic.varsDb),
      topic.id + " varsDb must be a metadata record");
    assert.equal(typeof topic.createSystem, "function", topic.id + " must expose a system factory");
    assert.ok(Array.isArray(topic.equations), topic.id + " must expose canonical equations");
    assert.ok(Array.isArray(topic.solverRelations), topic.id + " must expose derived solver relations");
    assert.ok(topic.equationAdmissions && typeof topic.equationAdmissions === "object",
      topic.id + " must expose equation admission results");
    assert.ok(Array.isArray(topic.solverExclusions), topic.id + " must expose solver exclusions");
    assert.ok(Object.isFrozen(topic), topic.id + " loaded registry projection must be immutable");
    assert.ok(Object.isFrozen(topic.equations), topic.id + " canonical equation collection must be immutable");
  }
});

test("domain-owned instantiation and count-range capabilities retain their authored shapes", async () => {
  const topic = await loadTopic("springs_parallel");
  assert.ok(topic);
  assert.deepEqual(topic.countRange, [2, 4]);
  assert.equal(typeof topic.instantiate, "function");
});

test("topic registry returns null for unknown identifiers", async () => {
  assert.equal(await loadTopic("not-a-registered-topic"), null);
});
