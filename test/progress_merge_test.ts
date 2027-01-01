import test from "node:test";
import assert from "node:assert/strict";
import {
  mergeProgressRecords,
  mergeStudyData,
  unionStudyData,
  validateProgressRecords
} from "@mastery/progress_merge.js";

test("newest record wins per item", () => {
  const older = { updatedAt: 10 };
  const newer = { updatedAt: 20 };
  const result = mergeProgressRecords(
    { a: older },
    { a: newer }
  );
  assert.equal(result.success, true);
  assert.deepEqual(result.value, { a: newer });
});

test("items present on only one side are retained", () => {
  const result = mergeProgressRecords(
    { a: { updatedAt: 10 } },
    { b: { updatedAt: 5 } }
  );
  assert.equal(result.success, true);
  assert.deepEqual(Object.keys(result.value!).sort(), ["a", "b"]);
});

test("ties keep the existing record stable", () => {
  const left = { updatedAt: 10, side: "left" };
  const right = { updatedAt: 10, side: "right" };
  const leftFirst = mergeProgressRecords({ a: left }, { a: right });
  const rightFirst = mergeProgressRecords({ a: right }, { a: left });
  assert.equal(leftFirst.success, true);
  assert.equal(rightFirst.success, true);
  assert.equal(leftFirst.value!["a"]!.side, "left");
  assert.equal(rightFirst.value!["a"]!.side, "right");
});

test("same record incoming twice does not count twice (idempotent)", () => {
  const record = { updatedAt: 10 };
  const first = mergeProgressRecords({}, { a: record });
  const second = mergeProgressRecords(first.value!, { a: record });
  assert.equal(first.success, true);
  assert.equal(second.success, true);
  assert.deepEqual(second.value, first.value);
});

test("merge is commutative in result keys", () => {
  const a = { updatedAt: 1, v: "a" };
  const b = { updatedAt: 2, v: "b" };
  const r1 = mergeProgressRecords({ x: a }, { y: b });
  const r2 = mergeProgressRecords({ y: b }, { x: a });
  assert.deepEqual(r1.value, r2.value);
});

test("older incoming does not overwrite newer existing", () => {
  const result = mergeProgressRecords(
    { a: { updatedAt: 20 } },
    { a: { updatedAt: 10 } }
  );
  assert.equal(result.value!["a"]!.updatedAt, 20);
});

test("invalid input fails closed", () => {
  const result = mergeProgressRecords({ a: { updatedAt: "bad" } as unknown as { updatedAt: number } }, {});
  assert.equal(result.success, false);
});

test("aliases resolve to the same function", () => {
  assert.equal(mergeStudyData, mergeProgressRecords);
  assert.equal(unionStudyData, mergeProgressRecords);
});

test("validateProgressRecords accepts valid maps", () => {
  assert.equal(validateProgressRecords({ a: { updatedAt: 1 } }), true);
  assert.equal(validateProgressRecords({ a: { updatedAt: -1 } }), false);
  assert.equal(validateProgressRecords(null), false);
});