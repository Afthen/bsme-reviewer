import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

import { TOPIC_MANIFEST, loadAllTopics, loadTopic } from "../src/topics/index.js";

const ROOT = process.cwd();
const inventory = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/topic-bundle-inventory.json"), "utf8"));
const typedTopicIds = new Set(inventory.bundles
  .filter(entry => entry.entrypointContract &&
    entry.entrypointContract.status !== "javascript-only")
  .map(entry => entry.id));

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
    if (typedTopicIds.has(topic.id)) {
      assert.equal(typeof topic.noun, "string", topic.id + " typed descriptor must expose its learner-facing noun");
      assert.ok(topic.noun.trim().length > 0, topic.id + " noun must be non-empty");
    }
    if (topic.noun !== undefined) assert.ok(typeof topic.noun === "string" && topic.noun.trim().length > 0);
    if (topic.modelClassification !== undefined) {
      assert.ok(["idealized-teaching-model", "synthetic-teaching-model", "theoretical-model",
        "empirical-correlation-model", "validated-empirical-model"].includes(topic.modelClassification));
    }
    if (topic.empiricalValidation !== undefined) assert.equal(typeof topic.empiricalValidation, "boolean");
    for (const key of ["modelAssumptions", "sources"]) {
      if (topic[key] !== undefined) assert.ok(Array.isArray(topic[key]) && topic[key].every(item =>
        typeof item === "string" && item.trim().length > 0));
    }
    if (topic.applicationReference !== undefined) {
      assert.ok(topic.applicationReference && typeof topic.applicationReference === "object" &&
        !Array.isArray(topic.applicationReference));
    }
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

test("typed registry inventory accounts for all 29 descriptor-owned entrypoints", () => {
  assert.equal(typedTopicIds.size, 29);
});

test("domain-owned instantiation, count-range, and application-reference capabilities retain their authored shapes", async () => {
  const topic = await loadTopic("springs_parallel");
  assert.ok(topic);
  assert.deepEqual(topic.countRange, [2, 4]);
  assert.equal(typeof topic.instantiate, "function");
  const shaftTopic = await loadTopic("shafting_rigidity_torsion");
  assert.ok(shaftTopic?.applicationReference);
  assert.ok(typeof shaftTopic.applicationReference === "object" && !Array.isArray(shaftTopic.applicationReference));
});

test("topic registry returns null for unknown identifiers", async () => {
  assert.equal(await loadTopic("not-a-registered-topic"), null);
});
