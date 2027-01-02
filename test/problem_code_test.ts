import test from "node:test";
import assert from "node:assert/strict";
import {
  encodeProblemCode,
  decodeProblemCode,
  parseProblemCodeFromUrl,
  GENERATOR_VERSION
} from "@core/problem/problem_code.js";

test("encode/decode round trip", () => {
  const code = { topicId: "powerplant_design_diesel_cycle", seed: "1a2b3c4d", unitSystem: "SI" as const, version: "v8" };
  const s = encodeProblemCode(code);
  assert.equal(s, "powerplant_design_diesel_cycle:1a2b3c4d:SI:v8");
  assert.deepEqual(decodeProblemCode(s), code);
});

test("decode rejects bad input", () => {
  assert.equal(decodeProblemCode("a:b:c"), null);
  assert.equal(decodeProblemCode("a:b:XX:v8"), null);
  assert.equal(decodeProblemCode("a:b:SI:v"), null);
  assert.equal(decodeProblemCode(""), null);
});

test("parse from url", () => {
  const c = parseProblemCodeFromUrl("?problem=powerplant_design_diesel_cycle:1a2b3c4d:SI:v8");
  assert.ok(c);
  assert.equal(c!.topicId, "powerplant_design_diesel_cycle");
  assert.equal(parseProblemCodeFromUrl(""), null);
});

test("generator version exported", () => {
  assert.equal(GENERATOR_VERSION, "v8");
});