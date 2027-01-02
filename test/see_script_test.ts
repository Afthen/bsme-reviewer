import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { buildDemoSeed, DEMO_DEVICE_ID, DEMO_SCREENS, filterVisibleTapTargets, findControlProblems, formatSeeDump } from "../scripts/see_seed.js";
import {
  STORAGE_KEY_MASTERY_DEVICE,
  STORAGE_KEY_MASTERY_REPLICAS,
  STORAGE_KEY_MASTERY_VECTOR,
  STORAGE_KEY_MCQ_REPLICAS,
  validateMasteryReplicas,
  validateMcqReplicas
} from "@mastery/storage.js";
import { SELECTED_MCQS_KEY, SELECTED_TOPICS_KEY } from "@core/study/selection_storage.js";
import { LESSON_SEEN_STORAGE_KEY } from "@core/study/lesson_storage.js";
import { STUDY_SESSION_SETTINGS_STORAGE_KEY } from "@core/study/study_preferences.js";
import { MCQ_MANIFEST } from "@mcq/index.js";
import { TOPIC_EQUATION_MANIFEST, TOPIC_MANIFEST } from "@topics/index.js";
import { MELE_TOPIC_SUBJECTS } from "@curriculum/mesl/mele_topic_subject_map.js";

const FIXED_NOW = Date.UTC(2027, 0, 1, 12, 0, 0);

function readJson(seed: Record<string, string>, key: string): unknown {
  const raw = seed[key];
  assert.equal(typeof raw, "string", `seed must set ${key}`);
  return JSON.parse(raw as string) as unknown;
}

function masteryKeyFor(equation: Readonly<Record<string, unknown>>): string | null {
  if (equation.mastery === false) return null;
  const masteryId = equation.masteryId;
  if (typeof masteryId === "string" && masteryId) return masteryId;
  const id = equation.id;
  return typeof id === "string" && id ? id : null;
}

test("see command is registered and backed by a TypeScript script", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(typeof pkg.scripts.see, "string");
  assert.ok(existsSync(new URL("../scripts/see.ts", import.meta.url)));
  assert.ok(existsSync(new URL("../scripts/see_seed.ts", import.meta.url)));
});

test("see command covers the documented screens and seeds a throwaway context", () => {
  assert.deepEqual([...DEMO_SCREENS], ["home", "study", "curriculum", "topic", "problem", "mcq", "session-end", "lessons", "atlas", "mastery", "mock-exam", "data"]);
  const source = readFileSync(new URL("../scripts/see.ts", import.meta.url), "utf8");
  assert.match(source, /buildDemoSeed/);
  assert.match(source, /context\.addInitScript/);
  assert.doesNotMatch(source, /launchPersistentContext/);
  for (const screen of DEMO_SCREENS) {
    assert.ok(source.includes(`"${screen}"`), `see script must handle the ${screen} screen`);
  }
});

test("see targets cover every screen the app navigation offers", () => {
  const offeredScreens = ["home", "study", "curriculum", "topic", "problem", "mcq", "session-end", "lessons", "atlas", "mastery", "mock-exam", "data"] as const;
  for (const screen of offeredScreens) {
    assert.ok(DEMO_SCREENS.includes(screen), `see target is missing for navigation-offered screen ${screen}`);
  }
});

test("demo seed uses the app storage format and gives every screen real content", async () => {
  const seed = await buildDemoSeed({ now: FIXED_NOW });

  // Mastery replicas: valid app schema on the seeded device.
  assert.equal(seed[STORAGE_KEY_MASTERY_DEVICE], DEMO_DEVICE_ID);
  const workVector = readJson(seed, STORAGE_KEY_MASTERY_VECTOR);
  assert.ok(workVector && typeof workVector === "object" && !Array.isArray(workVector));
  const replicas: unknown = readJson(seed, STORAGE_KEY_MASTERY_REPLICAS);
  assert.ok(validateMasteryReplicas(replicas), "mastery replicas must pass the app validator");
  const shard = replicas[DEMO_DEVICE_ID];
  assert.ok(shard, "mastery replicas must contain the seeded device shard");
  const records = shard.records;
  const keys = Object.keys(records);
  assert.ok(keys.length > 0, "mastery replicas must contain attempt records");

  // Selected topics: real topics from all three MELE subjects with mixed mastery.
  const topicIds: unknown = readJson(seed, SELECTED_TOPICS_KEY);
  assert.ok(Array.isArray(topicIds) && topicIds.length > 0);
  const knownTopicIds = new Set(TOPIC_MANIFEST.map(entry => entry.id));
  const subjects = new Set<string>();
  for (const topicId of topicIds as unknown[]) {
    assert.equal(typeof topicId, "string");
    assert.ok(knownTopicIds.has(topicId as string), `unknown selected topic ${String(topicId)}`);
    const subject = MELE_TOPIC_SUBJECTS[topicId as string];
    assert.ok(subject, `selected topic ${String(topicId)} must map to a MELE subject`);
    subjects.add(subject);
  }
  assert.equal(subjects.size, 3, "selected topics must span all three MELE subjects");

  const ratioForTopic = (topicId: string): number => {
    const topic = TOPIC_EQUATION_MANIFEST.find(entry => entry.id === topicId);
    const equations = (topic?.equations ?? []).filter(equation => masteryKeyFor(equation) !== null);
    assert.ok(equations.length > 0, `topic ${topicId} must have mastery equations`);
    let sum = 0;
    for (const equation of equations) {
      const record = records[masteryKeyFor(equation) as string];
      if (!record) continue;
      sum += record.successes / (record.successes + record.failures);
    }
    return sum / equations.length;
  };
  const topicMasteries = (topicIds as unknown[]).map(topicId => ratioForTopic(topicId as string));
  assert.ok(topicMasteries.filter(value => value >= 0.8).length >= 2, "seed must include mastered topics");
  assert.ok(topicMasteries.filter(value => value < 0.6).length >= 1, "seed must include weak topics");
  assert.ok(topicMasteries.some(value => value > 0 && value < 0.8), "seed must include in-progress topics");

  // Reviewable attempts: records carry timestamps for spaced review.
  assert.ok(keys.every(key => typeof records[key]?.lastReviewedAt === "number"));

  // MCQ exam attempts: valid app schema and real bank membership.
  const mcqReplicas: unknown = readJson(seed, STORAGE_KEY_MCQ_REPLICAS);
  assert.ok(validateMcqReplicas(mcqReplicas), "MCQ replicas must pass the app validator");
  const mcqShard = mcqReplicas[DEMO_DEVICE_ID];
  assert.ok(mcqShard && Object.keys(mcqShard.questions).length > 0, "MCQ replicas must contain attempt records");
  assert.ok(Object.keys(mcqShard.questions).every(key => key.includes("::")));
  const selectedMcqIds: unknown = readJson(seed, SELECTED_MCQS_KEY);
  assert.ok(Array.isArray(selectedMcqIds) && selectedMcqIds.length > 0);
  const knownMcqIds = new Set(MCQ_MANIFEST.map(entry => entry.id));
  for (const mcqId of selectedMcqIds as unknown[]) {
    assert.equal(typeof mcqId, "string");
    assert.ok(knownMcqIds.has(mcqId as string), `unknown selected MCQ bank ${String(mcqId)}`);
  }

  // Study preferences and seen lessons use the app keys and shapes.
  const settings: unknown = readJson(seed, STUDY_SESSION_SETTINGS_STORAGE_KEY);
  assert.ok(settings && typeof settings === "object" && !Array.isArray(settings));
  const lessonSeen: unknown = readJson(seed, LESSON_SEEN_STORAGE_KEY);
  assert.ok(lessonSeen && typeof lessonSeen === "object" && !Array.isArray(lessonSeen));
  for (const topicId of topicIds as string[]) {
    assert.ok(Object.hasOwn(lessonSeen, topicId), `lesson seen must include ${topicId}`);
  }

  // Every seeded value is a string, as localStorage requires.
  assert.ok(Object.values(seed).every(value => typeof value === "string"));
});


test("see tap-target filter leaves hidden controls out", () => {
  const visible = filterVisibleTapTargets([
    { hidden: true, display: "block", visibility: "visible", width: 44, height: 44 },
    { hidden: false, display: "none", visibility: "visible", width: 44, height: 44 },
    { hidden: false, display: "block", visibility: "hidden", width: 44, height: 44 },
    { hidden: false, display: "block", visibility: "visible", width: 0, height: 44 },
    { hidden: false, display: "block", visibility: "visible", width: 44, height: 44 }
  ]);
  assert.equal(visible.length, 1);
});


test("control problem check reports clean, duplicate, and inert controls", () => {
  const clean = findControlProblems([
    { label: "Save", enabled: true, hasHandler: true, navigationTarget: null, clickable: true },
    { label: "Cancel", enabled: true, hasHandler: true, navigationTarget: null, clickable: true }
  ]);
  assert.deepEqual(clean, []);

  const duplicate = findControlProblems([
    { label: "Save", enabled: true, hasHandler: true, navigationTarget: null, clickable: true },
    { label: "Save", enabled: true, hasHandler: true, navigationTarget: null, clickable: true }
  ]);
  assert.deepEqual(duplicate, [{ kind: "duplicate", label: "Save" }]);

  const inert = findControlProblems([
    { label: "Help", enabled: true, hasHandler: false, navigationTarget: null, clickable: true }
  ]);
  assert.deepEqual(inert, [{ kind: "inert", label: "Help" }]);
});

test("see dump format groups entries by region in reading order", () => {
  const dump = formatSeeDump([
    { region: "main", role: "heading", name: "Title", bbox: { x: 10, y: 20, width: 100, height: 30 }, fontSize: 24, headingLevel: 1, disabled: false, inert: false, href: null },
    { region: "header", role: "link", name: "Home", bbox: { x: 5, y: 5, width: 40, height: 20 }, fontSize: 14, headingLevel: null, disabled: false, inert: false, href: "/" }
  ]);
  assert.match(dump, /^## header/m);
  assert.match(dump, /## main/);
  assert.ok(dump.indexOf("## header") < dump.indexOf("## main"));
  assert.match(dump, /heading h1 "Title"/);
  assert.match(dump, /link "Home"/);
});
