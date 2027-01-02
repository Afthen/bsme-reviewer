import test from "node:test";
import assert from "node:assert/strict";
import {
  encodeProblemCode,
  decodeProblemCode,
  parseProblemCodeFromUrl,
  extractProblemCode,
  GENERATOR_VERSION
} from "@core/problem/problem_code.js";
import { replayProblemFromCode } from "@core/problem/problem_replay.js";
import { createAssessmentRuntime } from "@core/assessment/assessment_runtime.js";
import { loadTopic } from "@topics/index.js";

async function generatedCode(topicId: string, seed: string, mastery = 0): Promise<{ code: string; original: Record<string, unknown> }> {
  const topic = await loadTopic(topicId);
  assert.ok(topic);
  const runtime = createAssessmentRuntime({
    topics: [topic],
    getMastery: () => mastery,
    getTopicMastery: () => () => 0.5
  });
  const result = runtime.engine.generate(runtime.knowledge, {
    count: 1,
    kinds: ["word-problem"],
    difficulty: ["intermediate"],
    seed,
    maxCompositionDepth: 2,
    maxCandidateEvaluations: 10
  });
  const original = result.artifacts[0]?.problem;
  assert.ok(original?.problemCode, "generated problem should carry a code");
  return { code: original.problemCode, original: original as unknown as Record<string, unknown> };
}

function problemDigest(problem: Record<string, unknown>): string {
  const system = problem.system as { sys?: string; _u?: Record<string, string>; [key: string]: unknown };
  const solution = problem.solution as Array<{ targetVar: string; eqId?: string; expectedVal?: number; isFaded?: boolean }>;
  const givens = problem.givens as string[];
  return JSON.stringify({
    statement: problem.statement,
    givens,
    distractors: problem.distractors,
    sys: system.sys,
    values: givens.map(key => [key, system[key], system._u?.[key]]),
    solution: solution.map(step => [step.targetVar, step.eqId, step.expectedVal, step.isFaded])
  });
}

test("encode/decode round trip", () => {
  const code = { topicId: "powerplant_design_diesel_cycle", seed: "1a2b3c4d", unitSystem: "SI" as const, version: "v8" };
  const s = encodeProblemCode(code);
  assert.equal(s, "powerplant_design_diesel_cycle:1a2b3c4d:SI:v8");
  assert.deepEqual(decodeProblemCode(s), code);
  assert.equal(decodeProblemCode("a:b:US:v8")?.unitSystem, "US");
  assert.equal(decodeProblemCode("a:b:MIXED:v8")?.unitSystem, "MIXED");
  assert.equal(decodeProblemCode("a:b:English:v8")?.unitSystem, "English");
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
  const fromLink = extractProblemCode("https://afthen.github.io/bsme-reviewer/?problem=hvac_air_properties:1a2b3c4d:US:v8");
  assert.equal(fromLink?.topicId, "hvac_air_properties");
  assert.equal(extractProblemCode("hvac_air_properties:1a2b3c4d:US:v8")?.unitSystem, "US");
});

test("generator version exported", () => {
  assert.equal(GENERATOR_VERSION, "v8");
});

test("replay rebuilds the exact problem with values, units, steps and fading", async () => {
  const { code, original } = await generatedCode("powerplant_design_diesel_cycle", "replay-test-1", 0.95);
  const replayed = await replayProblemFromCode(code, async id => await loadTopic(id));
  assert.equal(problemDigest(replayed.problem as unknown as Record<string, unknown>), problemDigest(original));
  assert.equal(replayed.problem.problemCode, code);
});

test("replay uses only the code, selected topic loader and writes no storage", async () => {
  const { code, original } = await generatedCode("hvac_air_properties", "replay-test-2");
  const calls: string[] = [];
  const writes: Array<[string, unknown]> = [];
  const storage = {
    getItem(key: string) { writes.push(["get", key]); return null; },
    setItem(key: string, value: string) { writes.push(["set", key, value]); },
    removeItem(key: string) { writes.push(["remove", key]); },
    clear() { writes.push(["clear"]); },
    key(index: number) { return String(index); },
    length: 0
  };
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  try {
    const replayed = await replayProblemFromCode(code, async id => {
      calls.push(id);
      return await loadTopic(id);
    });
    assert.deepEqual(calls, [String(original.topicId)]);
    assert.deepEqual(writes, []);
    assert.equal(problemDigest(replayed.problem as unknown as Record<string, unknown>), problemDigest(original));
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});
