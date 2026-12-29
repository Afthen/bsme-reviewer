import test from "node:test";
import assert from "node:assert/strict";
import { resolveTopicCategoryPath } from "../scripts/build/topic_taxonomy.js";

test("explicit topic taxonomy is resolved from metadata alone", () => {
  const topic = Object.freeze({
    id: "bevel_gears",
    categoryPath: Object.freeze(["Machine Design", "Power Transmission", "Gears"])
  });
  assert.deepEqual(
    resolveTopicCategoryPath(topic),
    ["Machine Design", "Power Transmission", "Gears"]
  );
});

test("legacy one-level category remains a supported taxonomy source", () => {
  assert.deepEqual(
    resolveTopicCategoryPath({ id: "legacy_topic", category: "Thermodynamics" }),
    ["Thermodynamics"]
  );
});

test("topics without category metadata remain at the subject root", () => {
  assert.deepEqual(resolveTopicCategoryPath({ id: "root_topic" }), []);
});

test("malformed categoryPath values are rejected", () => {
  assert.throws(
    () => resolveTopicCategoryPath({ id: "bad_path", categoryPath: "Gears" }),
    /categoryPath must be an array/
  );
  assert.throws(
    () => resolveTopicCategoryPath({ id: "empty_segment", categoryPath: ["Gears", " "] }),
    /invalid categoryPath/
  );
});

test("legacy category must agree with the first explicit categoryPath segment", () => {
  assert.throws(
    () => resolveTopicCategoryPath({
      id: "mismatched_legacy_category",
      category: "Power Transmission",
      categoryPath: ["Machine Design", "Gears"]
    }),
    /category must equal categoryPath\[0\]/
  );
});
