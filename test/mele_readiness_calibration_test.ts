import test from "node:test";
import assert from "node:assert/strict";
import { buildDemoSeed } from "../scripts/see_seed.js";
import { TOPIC_EQUATION_MANIFEST, TOPIC_MANIFEST } from "@topics/index.js";
import { MELE_TOPIC_SUBJECTS } from "@curriculum/mesl/mele_topic_subject_map.js";
import { computeMeleReadiness } from "@core/mastery/mele_readiness.js";
import { buildMeleExam } from "@core/mastery/mele_exam.js";
import {
  createMeleExamSession,
  answerMeleExamItem,
  submitMeleExam,
  startMeleExam
} from "@core/mastery/mele_exam_session.js";
import { scoreMeleExam } from "@core/mastery/mele_exam_report.js";
import { loadMeleExamBank } from "@core/mastery/mele_exam_bank.js";

const FIXED_NOW = Date.UTC(2027, 0, 1, 12, 0, 0);

function masteryKeyFor(equation: Readonly<Record<string, unknown>>): string | null {
  if (equation.mastery === false) return null;
  const masteryId = equation.masteryId;
  if (typeof masteryId === "string" && masteryId) return masteryId;
  const id = equation.id;
  return typeof id === "string" && id ? id : null;
}

test("session records predicted readiness at creation", () => {
  const form = buildMeleExam(
    {
      "prc-mathematics-economics-basic-sciences": [],
      "prc-machine-design-materials-shop-practice": [],
      "prc-power-plant-engineering": []
    },
    { totalItems: 0, seed: "x" }
  );
  const session = createMeleExamSession(form, 60, 0.42);
  assert.equal(session.predictedReadiness, 0.42);
});

test("startMeleExam records predicted readiness", () => {
  const form = buildMeleExam(
    {
      "prc-mathematics-economics-basic-sciences": [],
      "prc-machine-design-materials-shop-practice": [],
      "prc-power-plant-engineering": []
    },
    { totalItems: 0, seed: "x" }
  );
  const session = createMeleExamSession(form, 60);
  const started = startMeleExam(session, FIXED_NOW, 0.7);
  assert.equal(started.predictedReadiness, 0.7);
  assert.equal(started.status, "running");
});

test("scoreMeleExam reports comparison when prediction exists", () => {
  const bank = {
    "prc-mathematics-economics-basic-sciences": [
      { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 }
    ],
    "prc-machine-design-materials-shop-practice": [],
    "prc-power-plant-engineering": []
  };
  const form = buildMeleExam(bank, { totalItems: 1, seed: "s", weights: { "prc-mathematics-economics-basic-sciences": 100, "prc-machine-design-materials-shop-practice": 0, "prc-power-plant-engineering": 0 } });
  let session = createMeleExamSession(form, 60, 0.5);
  session = { ...session, status: "running" };
  session = answerMeleExamItem(session, form.items[0]!.id, 0);
  session = submitMeleExam(session);
  const report = scoreMeleExam(session);
  assert.equal(report.predictedReadiness, 0.5);
  assert.equal(typeof report.readinessDelta, "number");
  assert.equal(report.readinessDelta, report.weightedScore - 0.5);
});

test("scoreMeleExam omits comparison when no prediction", () => {
  const bank = {
    "prc-mathematics-economics-basic-sciences": [
      { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 }
    ],
    "prc-machine-design-materials-shop-practice": [],
    "prc-power-plant-engineering": []
  };
  const form = buildMeleExam(bank, { totalItems: 1, seed: "s", weights: { "prc-mathematics-economics-basic-sciences": 100, "prc-machine-design-materials-shop-practice": 0, "prc-power-plant-engineering": 0 } });
  let session = createMeleExamSession(form, 60);
  session = { ...session, status: "running" };
  session = answerMeleExamItem(session, form.items[0]!.id, 0);
  session = submitMeleExam(session);
  const report = scoreMeleExam(session);
  assert.equal(report.predictedReadiness, undefined);
  assert.equal(report.readinessDelta, undefined);
});

test("seeded demo case: readiness prediction is recorded and compared", async () => {
  const seed = await buildDemoSeed({ now: FIXED_NOW });
  const replicas = JSON.parse(seed["me_mastery_replicas_v5"]);
  const records = replicas["device-see-demo-01"].records;
  const topicIds = new Set(JSON.parse(seed["bsme.selectedTopicIds"]) as string[]);
  const topics = Object.keys(MELE_TOPIC_SUBJECTS).map(topicId => {
    const topic = TOPIC_EQUATION_MANIFEST.find(entry => entry.id === topicId);
    const equations = (topic?.equations ?? []).filter(equation => masteryKeyFor(equation) !== null);
    let sum = 0;
    let count = 0;
    let assessed = false;
    if (topicIds.has(topicId)) {
      for (const equation of equations) {
        const record = records[masteryKeyFor(equation) as string];
        if (!record) continue;
        sum += record.successes / (record.successes + record.failures);
        count += 1;
        assessed = true;
      }
    }
    return {
      id: topicId,
      title: TOPIC_MANIFEST.find(entry => entry.id === topicId)?.title ?? topicId,
      mastery: count > 0 ? sum / count : 0,
      hasEvidence: assessed
    };
  });
  const masteryByTopic = new Map(topics.map(topic => [topic.id, topic.mastery]));
  const predicted = computeMeleReadiness(topics).readiness;
  assert.ok(predicted > 0);

  const bank = await loadMeleExamBank();
  const form = buildMeleExam(bank, { totalItems: 10, seed: "mele-real-exam" });
  let session = createMeleExamSession(form, 30 * 60, predicted);
  session = { ...session, status: "running" };
  // Deterministic answer key tied to mastery bands: mastered topics (>=0.8) answered
  // correctly, weaker topics answered incorrectly.
  for (const item of form.items) {
    const mastery = item.topicId ? (masteryByTopic.get(item.topicId) ?? 0) : 0;
    const choice = mastery >= 0.8 ? item.correctIndex : (item.correctIndex + 1) % item.choices.length;
    session = answerMeleExamItem(session, item.id, choice);
  }
  session = submitMeleExam(session);
  const report = scoreMeleExam(session);
  assert.equal(report.predictedReadiness, predicted);
  assert.equal(typeof report.readinessDelta, "number");
  assert.ok(report.readinessDelta! <= 1 && report.readinessDelta! >= -1);
});