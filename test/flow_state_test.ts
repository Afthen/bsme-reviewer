import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FLOW_MASTERY_CRITERION,
  FLOW_POLICY_VERSION,
  FLOW_REVIEW_INTERVAL_DAYS,
  FLOW_RULES,
  FLOW_SHORT_SESSION_QUESTION_COUNT,
  FLOW_TARGET_SUCCESS_RATE,
  FLOW_SKIP_LIMIT_NOTICE,
  FLOW_SKIP_NOTICE,
  FLOW_SKIP_STREAK_LIMIT,
  LEARNING_UX_FLOWS,
  WRONG_ANSWER_ACTIONS,
  buildMasteryTracking,
  buildSkipFlow,
  buildSpacedReviewQueue,
  buildWrongAnswerFlow,
  countConsecutiveSkips,
  computeLearnerFlowState,
  evaluateSuccessRate,
  getFlowRule,
  recommendChallengeForMastery,
  recommendFlowChallenge,
  recommendSessionShape,
  reviewIntervalDays,
  reviewStageForMastery,
  type FlowRuleId
} from "@core/study/flow_state.js";
import {
  DEFAULT_STUDY_MCQ_SETTINGS,
  DEFAULT_STUDY_SESSION_SETTINGS
} from "@core/study/study_preferences.js";

const expectedRuleIds: readonly FlowRuleId[] = [
  "challenge-matched-to-mastery",
  "target-success-rate",
  "short-sessions-clear-next-action",
  "no-dead-ends",
  "skip-no-credit",
  "spaced-review",
  "mastery-tracking"
];

test("flow rules cite evidence docs and map to documented learner flows", () => {
  const evidenceDoc = readFileSync("docs/learning-ux-evidence.md", "utf8");
  const flowsDoc = readFileSync("docs/learning-ux-flows.md", "utf8");
  const decisionDoc = readFileSync("docs/flow-state-decisions.md", "utf8");
  assert.equal(FLOW_POLICY_VERSION, "flow-state-policy-2026-12-30-r4");
  assert.equal(FLOW_MASTERY_CRITERION, 0.8);
  assert.deepEqual(FLOW_RULES.map(rule => rule.id), expectedRuleIds);
  assert.deepEqual(LEARNING_UX_FLOWS, [
    "First view",
    "Session start",
    "During a problem",
    "Wrong answer",
    "Skip",
    "Review later",
    "Mastery",
    "Atlas and spatial views",
    "Phone",
    "Keyboard and screen reader"
  ]);

  for (const rule of FLOW_RULES) {
    assert.ok(rule.title.length > 0, `${rule.id} must have a title`);
    assert.ok(rule.summary.length > 0, `${rule.id} must have a summary`);
    assert.ok(rule.flows.length > 0, `${rule.id} must map to at least one learner flow`);
    assert.ok(rule.screens.length > 0, `${rule.id} must map to at least one learner screen`);
    assert.ok(
      rule.evidenceStatus === "cited" ||
      rule.evidenceStatus === "cited-with-plain-default" ||
      rule.evidenceStatus === "plain-default",
      `${rule.id} must declare an explicit evidence status`
    );
    if (rule.evidenceStatus === "plain-default") {
      assert.equal(rule.evidenceIds.length, 0, `${rule.id} cannot claim evidence when marked plain-default`);
      assert.ok(rule.plainDefaultNotes.length > 0, `${rule.id} must say the rule is a plain default`);
    } else {
      assert.ok(rule.evidenceIds.length > 0, `${rule.id} must cite evidence ids`);
      assert.equal(rule.citations.length, rule.evidenceIds.length, `${rule.id} citations must match evidence ids`);
    }
    if (rule.evidenceStatus === "cited-with-plain-default") {
      assert.ok(rule.plainDefaultNotes.length > 0, `${rule.id} must disclose its plain-default parts`);
    }
    for (const evidenceId of rule.evidenceIds) {
      assert.ok(evidenceDoc.includes(`| ${evidenceId} |`), `${rule.id} cites missing evidence ${evidenceId}`);
    }
    for (const flow of rule.flows) {
      assert.ok((LEARNING_UX_FLOWS as readonly string[]).includes(flow), `${rule.id} uses unknown flow ${flow}`);
      assert.ok(flowsDoc.includes(`## ${flow}`), `${rule.id} maps to undocumented flow ${flow}`);
    }
    assert.ok(decisionDoc.includes(rule.id), `decision doc must list ${rule.id}`);
  }

  assert.ok(
    evidenceDoc.includes('| MCQ Review |'),
    'evidence-to-screen table lists MCQ Review'
  );

  for (const field of [
    "Target outcome",
    "Learner/context assumptions",
    "Evidence and limitations",
    "Baseline comparison",
    "Policy version",
    "Evaluation plan"
  ]) {
    assert.ok(decisionDoc.includes(field), `decision doc must record ${field}`);
  }
  assert.ok(decisionDoc.includes(FLOW_POLICY_VERSION));
  assert.ok(decisionDoc.includes("mastery-policy-2026-12-30-r2"));
  assert.match(decisionDoc, /plain default/i);
  assert.throws(() => getFlowRule("missing" as FlowRuleId), RangeError);
});

test("challenge matched to mastery follows explicit ladder and success-rate adjustment", () => {
  const cases = [
    [0, 1, "foundation"],
    [0.4, 2, "guided"],
    [0.7, 3, "independent"],
    [0.8, 4, "advanced"],
    [0.93, 5, "expert"],
    [1, 7, "transfer"]
  ] as const;
  let priorHops = 0;
  for (const [mastery, expectedHops, expectedBand] of cases) {
    const recommendation = recommendChallengeForMastery(mastery);
    assert.equal(recommendation.hops, expectedHops);
    assert.equal(recommendation.band, expectedBand);
    assert.ok(recommendation.label.length > 0);
    assert.ok(recommendation.guidance.length > 0);
    assert.ok(recommendation.hops >= priorHops, "challenge hops must not decrease as mastery rises");
    priorHops = recommendation.hops;
  }
  assert.equal(recommendChallengeForMastery(Number.NaN).band, "foundation");
  assert.equal(recommendChallengeForMastery(-1).band, "foundation");

  const tooHard = recommendFlowChallenge(0.4, 2, 10);
  assert.equal(tooHard.adjustment, "add-scaffold");
  assert.match(tooHard.guidance, /support/i);
  const tooEasy = recommendFlowChallenge(0.4, 10, 10);
  assert.equal(tooEasy.adjustment, "increase-challenge");
  assert.match(tooEasy.guidance, /move up/i);
  const onTarget = recommendFlowChallenge(0.4, 8, 10);
  assert.equal(onTarget.adjustment, "keep-challenge");
  assert.match(onTarget.guidance, /Guided challenge/);
  assert.ok(getFlowRule("challenge-matched-to-mastery").evidenceIds.length > 0);
});

test("target success rate around 80 percent is an explicit plain default", () => {
  assert.equal(FLOW_TARGET_SUCCESS_RATE, 0.8);
  const rule = getFlowRule("target-success-rate");
  assert.equal(rule.evidenceStatus, "plain-default");
  assert.match(rule.plainDefaultNotes.join(" "), /no direct citation/i);

  const unknown = evaluateSuccessRate(undefined, 0);
  assert.equal(unknown.status, "insufficient-evidence");
  assert.equal(unknown.rate, null);
  assert.equal(unknown.action, "collect-evidence");
  assert.equal(unknown.plainDefault, true);

  const onTarget = evaluateSuccessRate(8, 10);
  assert.equal(onTarget.status, "on-target");
  assert.equal(onTarget.action, "keep-challenge");
  assert.equal(onTarget.rate, 0.8);
  assert.equal(evaluateSuccessRate(7, 10).status, "on-target");
  assert.equal(evaluateSuccessRate(9, 10).status, "on-target");

  const tooHard = evaluateSuccessRate(6, 10);
  assert.equal(tooHard.status, "too-hard");
  assert.equal(tooHard.action, "add-scaffold");
  assert.match(tooHard.guidance, /below/i);

  const tooEasy = evaluateSuccessRate(10, 10);
  assert.equal(tooEasy.status, "too-easy");
  assert.equal(tooEasy.action, "increase-challenge");
  assert.match(tooEasy.guidance, /above/i);

  assert.equal(evaluateSuccessRate(20, 10).rate, 1);
  assert.equal(evaluateSuccessRate(-1, -1).status, "insufficient-evidence");
});

test("short sessions and clear next actions use the default length and never leave an empty prompt", () => {
  const short = recommendSessionShape(10);
  assert.equal(short.isShortSession, true);
  assert.equal(short.questionCount, 10);
  assert.equal(short.recommendedQuestionCount, FLOW_SHORT_SESSION_QUESTION_COUNT);
  assert.match(short.guidance, /Short session/);
  const long = recommendSessionShape(25);
  assert.equal(long.isShortSession, false);
  assert.match(long.guidance, /10 questions/);
  assert.match(long.plainDefaultNote, /no direct citation/i);
  assert.equal(recommendSessionShape(undefined).questionCount, 10);
  assert.equal(recommendSessionShape(1).isShortSession, true);
  assert.equal(DEFAULT_STUDY_SESSION_SETTINGS.questionCount, FLOW_SHORT_SESSION_QUESTION_COUNT);
  assert.equal(DEFAULT_STUDY_MCQ_SETTINGS.questionCount, FLOW_SHORT_SESSION_QUESTION_COUNT);

  const noActivities = computeLearnerFlowState({ selectedActivityTypes: [] });
  assert.equal(noActivities.nextAction.kind, "choose-activities");
  assert.ok(noActivities.nextAction.label.length > 0);
  assert.ok(noActivities.nextAction.detail.length > 0);
  assert.equal(noActivities.nextAction.target, "activity-selector");

  const missingTopic = computeLearnerFlowState({
    selectedActivityTypes: ["problem"],
    topicCount: 0,
    mcqBankCount: 1,
    mcqQuestionCountMax: 5
  });
  assert.equal(missingTopic.nextAction.kind, "select-scope");
  assert.match(missingTopic.nextAction.label, /topic/i);

  const missingBank = computeLearnerFlowState({
    selectedActivityTypes: ["mcq"],
    mcqBankCount: 0,
    mcqQuestionCountMax: 0
  });
  assert.equal(missingBank.nextAction.kind, "select-scope");
  assert.match(missingBank.nextAction.label, /question bank/i);

  const emptyBank = computeLearnerFlowState({
    selectedActivityTypes: ["mcq"],
    mcqBankCount: 1,
    mcqQuestionCountMax: 0
  });
  assert.equal(emptyBank.nextAction.kind, "select-scope");
  assert.match(emptyBank.nextAction.detail, /no available questions/i);

  const ready = computeLearnerFlowState({
    selectedActivityTypes: ["problem"],
    topicCount: 1,
    sessionSettings: { questionCount: 10 }
  });
  assert.equal(ready.nextAction.kind, "start-short-session");
  assert.match(ready.nextAction.detail, /Short session/);
  assert.match(ready.nextAction.detail, /80%/);
  assert.equal(ready.sessionShape.isShortSession, true);

  const weak = computeLearnerFlowState({
    selectedActivityTypes: ["problem"],
    topicCount: 1,
    topicMastery: [{ id: "t1", title: "Shafts", mastery: 0.3, hasEvidence: true, attempts: 2 }]
  });
  assert.equal(weak.nextAction.kind, "practice-weak-topic");
  assert.match(weak.nextAction.label, /Shafts/);

  const due = computeLearnerFlowState({
    selectedActivityTypes: ["problem"],
    topicCount: 1,
    reviewItems: [{ id: "r1", title: "Torsion", mastery: 0.4, hasAttempts: true }]
  });
  assert.equal(due.nextAction.kind, "review-due");
  assert.match(due.nextAction.label, /Review: Torsion/);
  assert.match(due.nextAction.detail, /80% mastery criterion/);

  const mastered = computeLearnerFlowState({
    selectedActivityTypes: ["problem"],
    topicCount: 1,
    topicMastery: [{ id: "t1", title: "Shafts", mastery: 0.9, hasEvidence: true, attempts: 4 }]
  });
  assert.equal(mastered.nextAction.kind, "refresh-mastery");

  const activitySets: readonly (readonly ("problem" | "mcq" | "equation-selection" | "unit-conversion")[])[] = [
    [],
    ["problem"],
    ["mcq"],
    ["equation-selection"],
    ["unit-conversion"],
    ["problem", "mcq"],
    ["problem", "equation-selection", "unit-conversion", "mcq"]
  ];
  for (const selectedActivityTypes of activitySets) {
    for (const topicCount of [0, 1]) {
      for (const mcqBankCount of [0, 1]) {
        for (const mcqQuestionCountMax of [0, 5]) {
          const state = computeLearnerFlowState({
            selectedActivityTypes,
            topicCount,
            mcqBankCount,
            mcqQuestionCountMax,
            launchMode: "study"
          });
          assert.ok(state.nextAction.label.length > 0);
          assert.ok(state.nextAction.detail.length > 0);
          assert.ok(["activity-selector", "curriculum", "start", "problem"].includes(state.nextAction.target));
        }
      }
    }
  }
  assert.ok(getFlowRule("short-sessions-clear-next-action").flows.includes("First view"));
});

test("no-dead-ends keeps retry, worked example, and skip/next available after a wrong answer", () => {
  const flow = buildWrongAnswerFlow("Check the units before retrying.");
  assert.equal(flow.feedback, "Check the units before retrying.");
  assert.equal(flow.actions, WRONG_ANSWER_ACTIONS);
  assert.deepEqual(flow.actions.map(action => action.kind), ["retry", "worked-example", "skip-next"]);
  assert.ok(flow.nextAction.label.length > 0);
  assert.equal(flow.nextAction.kind, "retry");
  assert.ok(flow.actions.some(action => action.kind === "skip-next"));
  assert.equal(buildWrongAnswerFlow().feedback.length > 0, true);
  assert.equal(buildWrongAnswerFlow("   ").feedback.length > 0, true);
  assert.equal(buildWrongAnswerFlow("Check the units.", { wrongAttemptCount: 1 }).nextAction.kind, "retry");
  assert.equal(buildWrongAnswerFlow("Check the units.", { wrongAttemptCount: 2 }).nextAction.kind, "worked-example");
  assert.equal(buildWrongAnswerFlow("Check the units.", {
    wrongAttemptCount: 1,
    workedExampleFrequency: "every-wrong-answer"
  }).nextAction.kind, "worked-example");
  assert.equal(buildWrongAnswerFlow("Check the units.", {
    wrongAttemptCount: 1,
    workedExampleFrequency: "repeated-wrong-answer"
  }).nextAction.kind, "retry");
  assert.equal(buildWrongAnswerFlow("Check the units.", {
    wrongAttemptCount: 2,
    workedExampleShown: true
  }).nextAction.kind, "skip-next");
  assert.equal(buildWrongAnswerFlow("Check the units.", { wrongAttemptCount: Number.NaN }).nextAction.kind, "retry");
  for (const context of [{}, { wrongAttemptCount: 2 }, { workedExampleShown: true }]) {
    const selected = buildWrongAnswerFlow("Check the units.", context);
    assert.equal(selected.actions.filter(action => action.kind === selected.nextAction.kind).length, 1);
    assert.ok(selected.actions.includes(selected.nextAction));
  }
  const rule = getFlowRule("no-dead-ends");
  assert.equal(rule.evidenceStatus, "cited-with-plain-default");
  assert.ok(rule.evidenceIds.includes("E5"));
  assert.ok(rule.evidenceIds.includes("E7"));
  assert.ok(rule.evidenceIds.includes("E8"));
  assert.ok(rule.evidenceIds.includes("E10"));
  assert.ok(rule.evidenceIds.includes("E12"));
  assert.ok(rule.flows.includes("Wrong answer"));
  assert.ok(rule.flows.includes("Skip"));
});

test("skip records no credit, states a calm next line, and pauses after repeated skips", () => {
  assert.equal(FLOW_SKIP_STREAK_LIMIT, 2);
  assert.equal(countConsecutiveSkips([{ status: "completed" }, { status: "skipped" }, { status: "skipped" }]), 2);
  assert.equal(countConsecutiveSkips([{ status: "skipped" }, { status: "completed" }]), 0);
  assert.equal(countConsecutiveSkips([]), 0);
  assert.equal(countConsecutiveSkips(undefined), 0);
  const first = buildSkipFlow({ consecutiveSkips: 1 });
  assert.equal(first.notice, FLOW_SKIP_NOTICE);
  assert.match(first.notice, /no credit/i);
  assert.match(first.notice, /next problem is ready/i);
  assert.doesNotMatch(first.notice, /penalty|fail|punish|lose|lost/i);
  assert.equal(first.limitReached, false);
  const limit = buildSkipFlow({ consecutiveSkips: 2 });
  assert.equal(limit.notice, FLOW_SKIP_LIMIT_NOTICE);
  assert.equal(limit.limitReached, true);
  assert.equal(buildSkipFlow({ consecutiveSkips: Number.NaN }).consecutiveSkips, 0);
  const rule = getFlowRule("skip-no-credit");
  assert.equal(rule.evidenceStatus, "cited-with-plain-default");
  for (const evidenceId of ["E7", "E10", "E11", "E12"]) {
    assert.ok(rule.evidenceIds.includes(evidenceId));
  }
  for (const flow of ["During a problem", "Skip", "Phone", "Keyboard and screen reader"]) {
    assert.ok(rule.flows.includes(flow as never));
  }
  assert.match(rule.plainDefaultNotes.join(" "), /plain default/i);
  assert.ok(getFlowRule("no-dead-ends").flows.includes("Skip"));
});

test("spaced review uses expanding day intervals and ranks due items deterministically with a stated reason", () => {
  assert.deepEqual(FLOW_REVIEW_INTERVAL_DAYS, [1, 3, 7, 14, 30]);
  assert.equal(reviewIntervalDays(0), 1);
  assert.equal(reviewIntervalDays(1), 3);
  assert.equal(reviewIntervalDays(2), 7);
  assert.equal(reviewIntervalDays(3), 14);
  assert.equal(reviewIntervalDays(4), 30);
  assert.equal(reviewIntervalDays(99), 30);
  assert.equal(reviewIntervalDays(-1), 1);
  assert.equal(reviewStageForMastery(0.3), 0);
  assert.equal(reviewStageForMastery(0.5), 1);
  assert.equal(reviewStageForMastery(0.7), 2);
  assert.equal(reviewStageForMastery(0.85), 3);
  assert.equal(reviewStageForMastery(0.95), 4);

  const items = [
    { id: "a", title: "Fresh", mastery: 0.9, daysSinceLastReview: 3, hasAttempts: true },
    { id: "b", title: "Weak", mastery: 0.5, hasAttempts: true },
    { id: "c", title: "Due interval", mastery: 0.85, daysSinceLastReview: 14, hasAttempts: true },
    { id: "d", title: "Both", mastery: 0.4, daysSinceLastReview: 5, hasAttempts: true },
    { id: "e", title: "Unseen", mastery: 0.1, hasAttempts: false },
    { id: "f", title: "No attempt flag", mastery: 0.1 },
    { id: "g", title: "Higher mastery due", mastery: 1, daysSinceLastReview: 30, hasAttempts: true }
  ];
  const queue = buildSpacedReviewQueue(items, 2);
  assert.equal(queue.totalDue, 4);
  assert.equal(queue.limit, 2);
  assert.deepEqual(queue.items.map(item => item.id), ["d", "c"]);
  assert.equal(queue.items[0]?.reason, "due-and-below-mastery-criterion");
  assert.equal(queue.items[0]?.intervalDays, 3);
  assert.equal(queue.items[1]?.reason, "due-by-interval");
  assert.equal(queue.items[1]?.intervalDays, 14);
  assert.ok(queue.items.every(item => item.dueReason.length > 0));
  assert.match(queue.summary, /4 spaced review items due/);
  assert.match(queue.summary, /Both/);

  const all = buildSpacedReviewQueue(items, 10);
  assert.deepEqual(all.items.map(item => item.id), ["d", "c", "g", "b"]);
  assert.equal(all.items[3]?.reason, "below-mastery-criterion");
  assert.equal(all.items[3]?.intervalDays, 3);
  assert.equal(all.items[3]?.daysSinceLastReview, null);
  assert.match(all.items[2]?.dueReason ?? "", /due for review after 30 days/);
  assert.match(all.items[3]?.dueReason ?? "", /below the 80% mastery criterion/);

  const ties = buildSpacedReviewQueue([
    { id: "z", title: "Z", mastery: 0.5, hasAttempts: true },
    { id: "y", title: "Y", mastery: 0.5, hasAttempts: true }
  ]);
  assert.deepEqual(ties.items.map(item => item.id), ["y", "z"]);

  const none = buildSpacedReviewQueue([], 3);
  assert.equal(none.totalDue, 0);
  assert.equal(none.items.length, 0);
  assert.match(none.summary, /No spaced review/);
  const rule = getFlowRule("spaced-review");
  assert.ok(rule.evidenceIds.includes("E3"));
  assert.ok(rule.evidenceIds.includes("E4"));
  assert.ok(rule.flows.includes("Review later"));
  assert.match(rule.plainDefaultNotes.join(" "), /plain defaults/i);
  assert.match(rule.plainDefaultNotes.join(" "), /Cepeda/);
});

test("spaced review advances through several stages and day counts", () => {
  const items = [
    { id: "s0", title: "Stage0", mastery: 0.3, hasAttempts: true, reviewStage: 0, daysSinceLastReview: 1 },
    { id: "s1", title: "Stage1", mastery: 0.5, hasAttempts: true, reviewStage: 1, daysSinceLastReview: 3 },
    { id: "s2", title: "Stage2", mastery: 0.7, hasAttempts: true, reviewStage: 2, daysSinceLastReview: 7 },
    { id: "s3", title: "Stage3", mastery: 0.85, hasAttempts: true, reviewStage: 3, daysSinceLastReview: 14 },
    { id: "s4", title: "Stage4", mastery: 0.95, hasAttempts: true, reviewStage: 4, daysSinceLastReview: 30 }
  ];
  const queue = buildSpacedReviewQueue(items, 10);
  assert.equal(queue.items.length, 5);
  for (const item of queue.items) {
    assert.ok(item.intervalDays > 0);
  }
});

test("mastery tracking reports state, trend, weak spots, and an honest summary", () => {
  const tracking = buildMasteryTracking([
    { id: "unassessed", title: "Fluids", mastery: 0 },
    { id: "building", title: "Statics", mastery: 0.3, hasEvidence: true, attempts: 2 },
    { id: "developing", title: "Shafts", mastery: 0.5, previousMastery: 0.4, hasEvidence: true, attempts: 3 },
    { id: "mastered", title: "Bearings", mastery: 0.8, previousMastery: 0.79, hasEvidence: true, attempts: 4 },
    { id: "declining", title: "Gears", mastery: 0.5, previousMastery: 0.6, hasEvidence: true, attempts: 2 },
    { id: "proficient", title: "Seals", mastery: 0.7, hasEvidence: true, attempts: 3 },
    { id: "higher", title: "Linkages", mastery: 0.95, hasEvidence: true, attempts: 5 },
    { id: "building", title: "Duplicate", mastery: 1, hasEvidence: true }
  ]);
  assert.equal(tracking.entries.length, 7);
  assert.equal(tracking.assessedCount, 6);
  assert.equal(tracking.masteredCount, 2);
  assert.ok(Math.abs(tracking.averageMastery - ((0.3 + 0.5 + 0.8 + 0.5 + 0.7 + 0.95) / 6)) < 1e-12);
  assert.equal(tracking.entries[0]?.state, "not-assessed");
  assert.equal(tracking.entries[0]?.label, "Not assessed");
  assert.equal(tracking.entries[0]?.trend, "unknown");
  assert.equal(tracking.entries[1]?.state, "building");
  assert.equal(tracking.entries[2]?.state, "developing");
  assert.equal(tracking.entries[2]?.trend, "improving");
  assert.equal(tracking.entries[3]?.state, "mastered");
  assert.equal(tracking.entries[3]?.trend, "stable");
  assert.equal(tracking.entries[4]?.trend, "declining");
  assert.equal(tracking.entries[5]?.state, "proficient");
  assert.equal(tracking.entries[5]?.label, "Proficient");
  assert.equal(tracking.entries[6]?.state, "higher");
  assert.equal(tracking.entries[6]?.label, "Higher mastery");
  assert.deepEqual(tracking.weakSpots, [
    "Statics: 30% mastery (Building)",
    "Gears: 50% mastery (Developing)",
    "Shafts: 50% mastery (Developing)",
    "Seals: 70% mastery (Proficient)"
  ]);
  assert.match(tracking.summary, /6\/7 topics assessed/);
  assert.match(tracking.summary, /2 mastered/);
  assert.match(tracking.summary, /average 63%/);
  const empty = buildMasteryTracking([]);
  assert.equal(empty.entries.length, 0);
  assert.match(empty.summary, /no selected topics/i);
  const rule = getFlowRule("mastery-tracking");
  assert.ok(rule.evidenceIds.includes("E1"));
  assert.ok(rule.evidenceIds.includes("E11"));
  assert.ok(rule.flows.includes("Mastery"));
});

test("computeLearnerFlowState returns the complete versioned policy state", () => {
  const state = computeLearnerFlowState({
    selectedActivityTypes: ["problem", "mcq"],
    topicCount: 1,
    mcqBankCount: 1,
    mcqQuestionCountMax: 10,
    sessionSettings: { questionCount: 10 },
    topicMastery: [{ id: "t1", title: "Shafts", mastery: 0.5, hasEvidence: true, attempts: 3 }],
    reviewItems: [{ id: "r1", title: "Torsion", mastery: 0.5, hasAttempts: true }],
    recentCorrect: 8,
    recentAttempted: 10
  });
  assert.equal(state.policyVersion, FLOW_POLICY_VERSION);
  assert.equal(state.rules.length, expectedRuleIds.length);
  assert.equal(state.challenge.base.band, "guided");
  assert.equal(state.challenge.adjustment, "keep-challenge");
  assert.equal(state.successRate.status, "on-target");
  assert.equal(state.sessionShape.isShortSession, true);
  assert.equal(state.review.items[0]?.id, "r1");
  assert.equal(state.mastery.entries[0]?.state, "developing");
  assert.equal(state.nextAction.kind, "review-due");
});
