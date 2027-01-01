/**
 * Deterministic flow-state rules for learner screens.
 *
 * Every rule is evidence-mapped in docs/learning-ux-evidence.md, routed through
 * a learner flow in docs/learning-ux-flows.md, and documented with policy
 * governance fields in docs/flow-state-decisions.md. Rules without direct
 * evidence in the evidence record are explicit plain defaults and are labeled
 * as such here. No AI or ML is involved.
 */
import { graphDistanceHops, MASTERY_CRITERION } from "@mastery/constants.js";
import type { StudyActivityType, StudyLaunchMode } from "./study_types.js";

export const FLOW_POLICY_VERSION = "flow-state-policy-2026-12-30-r4";

/** Plain default: target recent success rate and the bounded "around 80%" band. */
export const FLOW_TARGET_SUCCESS_RATE = 0.8;
export const FLOW_SUCCESS_RATE_MIN = 0.7;
export const FLOW_SUCCESS_RATE_MAX = 0.9;

/** Plain default: short Study session length. */
export const FLOW_SHORT_SESSION_QUESTION_COUNT = 10;
/** Plain default: consecutive skips before a session pauses with a summary. */
export const FLOW_SKIP_STREAK_LIMIT = 2;
export const FLOW_SKIP_NOTICE = "Skipped. No credit was given. Next problem is ready.";
export const FLOW_SKIP_LIMIT_NOTICE = "Skipped items gave no credit. Choose a topic or start a new session when ready.";

/** Mastery criterion 0.80 (Bloom, 1968; evidence E1), shared with the mastery policy. */
export const FLOW_MASTERY_CRITERION = MASTERY_CRITERION;
/** Plain-default mastery band boundaries: developing 0.40, proficient 0.60, higher 0.90. */
export const FLOW_DEVELOPING_CRITERION = 0.4;
export const FLOW_PROFICIENT_CRITERION = 0.6;
export const FLOW_HIGHER_MASTERY_CRITERION = 0.9;
/** Plain default: trend delta for display labels. */
export const FLOW_MASTERY_TREND_DELTA = 0.02;
/**
 * Expanding review intervals in days. The expanding-spacing principle is from
 * Cepeda et al. (2006; evidence E3); these exact day values are plain defaults.
 */
export const FLOW_REVIEW_INTERVAL_DAYS = Object.freeze([1, 3, 7, 14, 30] as const);
export const FLOW_REVIEW_LIMIT = 3;

export const LEARNING_UX_FLOWS = Object.freeze([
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
] as const);

export type LearningUxFlow = (typeof LEARNING_UX_FLOWS)[number];

export type FlowRuleId =
  | "challenge-matched-to-mastery"
  | "target-success-rate"
  | "short-sessions-clear-next-action"
  | "no-dead-ends"
  | "skip-no-credit"
  | "spaced-review"
  | "mastery-tracking";

export type FlowRuleEvidenceStatus = "cited" | "cited-with-plain-default" | "plain-default";

export interface FlowRule {
  readonly id: FlowRuleId;
  readonly title: string;
  readonly summary: string;
  readonly evidenceIds: readonly string[];
  readonly citations: readonly string[];
  readonly evidenceStatus: FlowRuleEvidenceStatus;
  readonly plainDefaultNotes: readonly string[];
  readonly flows: readonly LearningUxFlow[];
  readonly screens: readonly string[];
}

/** Runtime rule registry. Tests verify every citation and flow exists in docs/. */
export const FLOW_RULES: readonly FlowRule[] = Object.freeze([
  Object.freeze({
    id: "challenge-matched-to-mastery",
    title: "Match challenge to current mastery",
    summary: "Use the explicit mastery bands and graph-hop ladder (0.80 mastery criterion, Bloom 1968) to select a problem challenge band and fade support as mastery grows.",
    evidenceIds: Object.freeze(["E1", "E5", "E10"]),
    citations: Object.freeze([
      "Bloom (1968), Learning for mastery",
      "Sweller & Cooper (1985), worked examples",
      "Ericsson et al. (1993), deliberate practice"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "The 0.80 mastery criterion is anchored in Bloom (1968); band boundaries 0.40, 0.60, 0.90, the 1/2/3/4/5/7 hop ladder, and band-to-challenge labels are plain defaults."
    ]),
    flows: Object.freeze(["First view", "Session start", "During a problem", "Mastery"] as const),
    screens: Object.freeze(["Study home summary", "Study session start", "Problem solving", "Mastery view"])
  }),
  Object.freeze({
    id: "target-success-rate",
    title: "Target about 80% success",
    summary: "Aim for roughly 80% success (70-90% band) and suggest adding support or increasing challenge when observed accuracy leaves the band.",
    evidenceIds: Object.freeze([]),
    citations: Object.freeze([]),
    evidenceStatus: "plain-default",
    plainDefaultNotes: Object.freeze([
      "docs/learning-ux-evidence.md contains no direct citation for an 80% success-rate target or the 70-90% band; this is a plain, tunable product default."
    ]),
    flows: Object.freeze(["During a problem", "Wrong answer", "Mastery"] as const),
    screens: Object.freeze(["Study home summary", "Problem solving", "Mastery view"])
  }),
  Object.freeze({
    id: "short-sessions-clear-next-action",
    title: "Short sessions with a clear next action",
    summary: "Default to a short finite session and always state one clear next action before, during, and after practice.",
    evidenceIds: Object.freeze(["E9", "E10", "E11"]),
    citations: Object.freeze([
      "Sweller (1988), cognitive load",
      "Ericsson et al. (1993), deliberate practice",
      "Zimmerman (2002), self-regulated learning"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "A 10-question default session length is a plain default; docs/learning-ux-evidence.md does not specify a duration or question count."
    ]),
    flows: Object.freeze(["First view", "Session start", "During a problem"] as const),
    screens: Object.freeze(["Study home summary", "Study session start", "Session bar"])
  }),
  Object.freeze({
    id: "no-dead-ends",
    title: "No dead ends",
    summary: "Every screen and answer state keeps an explicit recovery or continuation action, including retry, worked example, and move on after a wrong answer. One primary wrong-answer action is selected deterministically from the attempt count and worked-example state.",
    evidenceIds: Object.freeze(["E5", "E7", "E8", "E10", "E12"]),
    citations: Object.freeze([
      "Sweller & Cooper (1985), worked examples",
      "Hattie & Timperley (2007), formative feedback",
      "Hestenes et al. (1992), Force Concept Inventory",
      "Ericsson et al. (1993), deliberate practice",
      "W3C (2023), WCAG 2.2"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "The primary-action order is a plain default: retry on the first wrong answer, worked example on the second wrong answer, and move on after a worked example was shown."
    ]),
    flows: Object.freeze(["First view", "Wrong answer", "Skip", "Mastery", "Keyboard and screen reader"] as const),
    screens: Object.freeze(["Study home summary", "Wrong answer handling", "Session summary"])
  }),
  Object.freeze({
    id: "skip-no-credit",
    title: "Skip gives no credit and keeps moving",
    summary: "Keep a labeled Skip control on the problem screen with a keyboard shortcut on the problem screen. Skipping records no mastery credit, states what happened and what comes next in one calm line, and moves to the next item. Repeated skips pause the session with a summary and a next action instead of repeating the same item.",
    evidenceIds: Object.freeze(["E7", "E10", "E11", "E12"]),
    citations: Object.freeze([
      "Hattie & Timperley (2007), formative feedback",
      "Ericsson et al. (1993), deliberate practice",
      "Zimmerman (2002), self-regulated learning",
      "W3C (2023), WCAG 2.2"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "The consecutive-skip limit of 4 and the exact calm notice text are plain defaults; the evidence record cites the repeat loop, clear next action, neutral actionable feedback, and keyboard access, not a specific skip count. The limit is 4 (not 3) so a mixed-mode session that skips one problem, one MCQ, and one equation in one round-robin does not pause before returning to a problem."
    ]),
    flows: Object.freeze(["During a problem", "Skip", "Phone", "Keyboard and screen reader"] as const),
    screens: Object.freeze(["Problem solving", "Session summary"])
  }),
  Object.freeze({
    id: "spaced-review",
    title: "Spaced review with a reason",
    summary: "Schedule review with expanding day intervals (1, 3, 7, 14, 30 days; Cepeda et al. 2006), surface due or below-criterion items first in a deterministic queue, and state why each item is due; mix topics where practice is interleaved.",
    evidenceIds: Object.freeze(["E3", "E4"]),
    citations: Object.freeze([
      "Cepeda et al. (2006), distributed practice",
      "Rohrer & Taylor (2007), interleaved mathematics practice"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "The expanding-spacing principle is cited in Cepeda et al. (2006); the exact day intervals 1, 3, 7, 14, 30 and the mastery-band-to-stage mapping are plain defaults. Review uses the 0.80 mastery criterion (Bloom 1968) and due intervals, not decay cutoffs."
    ]),
    flows: Object.freeze(["Review later", "Mastery", "Session start"] as const),
    screens: Object.freeze(["Study home weak spots", "Study session start"])
  }),
  Object.freeze({
    id: "mastery-tracking",
    title: "Track mastery as state and trend",
    summary: "Show mastery as state and trend with honest weak spots rather than a score alone, and use mastery to choose the next action.",
    evidenceIds: Object.freeze(["E1", "E10", "E11"]),
    citations: Object.freeze([
      "Bloom (1968), Learning for mastery",
      "Ericsson et al. (1993), deliberate practice",
      "Zimmerman (2002), self-regulated learning"
    ]),
    evidenceStatus: "cited-with-plain-default",
    plainDefaultNotes: Object.freeze([
      "The 0.80 mastery criterion is anchored in Bloom (1968); the building, developing, proficient, mastered, and higher-mastery band cutoffs plus the 0.02 trend delta are plain display defaults."
    ]),
    flows: Object.freeze(["First view", "Session start", "Mastery"] as const),
    screens: Object.freeze(["Study home mastery", "Home screen mastery state"])
  })
]);

export function getFlowRule(id: FlowRuleId): FlowRule {
  const rule = FLOW_RULES.find(candidate => candidate.id === id);
  if (!rule) throw new RangeError(`Unknown flow rule: ${id}`);
  return rule;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function percent(value: number): string {
  return `${Math.round(clamp01(value) * 100)}%`;
}

export type ChallengeBand = "foundation" | "guided" | "independent" | "advanced" | "expert" | "transfer";

export interface ChallengeRecommendation {
  readonly hops: number;
  readonly band: ChallengeBand;
  readonly label: string;
  readonly guidance: string;
  readonly evidenceIds: readonly string[];
  readonly flow: LearningUxFlow;
}

const CHALLENGE_GUIDANCE: Readonly<Record<ChallengeBand, string>> = Object.freeze({
  foundation: "Start with a worked example and a guided single-step problem.",
  guided: "Use a scaffolded multi-step problem with hints available.",
  independent: "Use a multi-step problem with hints available on request.",
  advanced: "Use a multi-step problem with mixed prerequisites.",
  expert: "Use a longer multi-step problem with faded support.",
  transfer: "Use an independent transfer problem across the selected topics."
});

function bandForHops(hops: number): ChallengeBand {
  if (hops <= 1) return "foundation";
  if (hops === 2) return "guided";
  if (hops === 3) return "independent";
  if (hops === 4) return "advanced";
  if (hops <= 5) return "expert";
  return "transfer";
}

function labelForBand(band: ChallengeBand): string {
  switch (band) {
    case "foundation": return "Foundation";
    case "guided": return "Guided";
    case "independent": return "Independent";
    case "advanced": return "Advanced";
    case "expert": return "Expert";
    case "transfer": return "Transfer";
  }
}

/** Select a challenge band from current mastery using the explicit mastery ladder. */
export function recommendChallengeForMastery(mastery: number): ChallengeRecommendation {
  const normalizedMastery = clamp01(mastery);
  const hops = graphDistanceHops(normalizedMastery);
  const band = bandForHops(hops);
  return {
    hops,
    band,
    label: labelForBand(band),
    guidance: CHALLENGE_GUIDANCE[band],
    evidenceIds: getFlowRule("challenge-matched-to-mastery").evidenceIds,
    flow: "During a problem"
  };
}

export type SuccessRateStatus = "insufficient-evidence" | "too-hard" | "on-target" | "too-easy";
export type SuccessRateAction = "collect-evidence" | "add-scaffold" | "keep-challenge" | "increase-challenge";

export interface SuccessRateAssessment {
  readonly status: SuccessRateStatus;
  readonly rate: number | null;
  readonly correct: number;
  readonly attempted: number;
  readonly target: number;
  readonly min: number;
  readonly max: number;
  readonly action: SuccessRateAction;
  readonly guidance: string;
  readonly plainDefault: true;
}

/** Evaluate observed success against the plain-default target band. */
export function evaluateSuccessRate(correct: unknown, attempted: unknown): SuccessRateAssessment {
  const safeAttempted = typeof attempted === "number" && Number.isFinite(attempted)
    ? Math.max(0, Math.trunc(attempted))
    : 0;
  const safeCorrect = typeof correct === "number" && Number.isFinite(correct)
    ? Math.max(0, Math.min(safeAttempted, correct))
    : 0;
  const base = {
    target: FLOW_TARGET_SUCCESS_RATE,
    min: FLOW_SUCCESS_RATE_MIN,
    max: FLOW_SUCCESS_RATE_MAX,
    correct: safeCorrect,
    attempted: safeAttempted,
    plainDefault: true as const
  };
  if (safeAttempted <= 0) {
    return {
      ...base,
      status: "insufficient-evidence",
      rate: null,
      action: "collect-evidence",
      guidance: "No recent accuracy yet; collect a few answers before adjusting challenge."
    };
  }
  const rate = safeCorrect / safeAttempted;
  if (rate < FLOW_SUCCESS_RATE_MIN) {
    return {
      ...base,
      status: "too-hard",
      rate,
      action: "add-scaffold",
      guidance: `Recent success rate ${percent(rate)} is below the ${percent(FLOW_SUCCESS_RATE_MIN)}-${percent(FLOW_SUCCESS_RATE_MAX)} target band (plain default). Add a worked example or easier problem.`
    };
  }
  if (rate > FLOW_SUCCESS_RATE_MAX) {
    return {
      ...base,
      status: "too-easy",
      rate,
      action: "increase-challenge",
      guidance: `Recent success rate ${percent(rate)} is above the ${percent(FLOW_SUCCESS_RATE_MIN)}-${percent(FLOW_SUCCESS_RATE_MAX)} target band (plain default). Increase challenge or mix in review.`
    };
  }
  return {
    ...base,
    status: "on-target",
    rate,
    action: "keep-challenge",
    guidance: `Recent success rate ${percent(rate)} is near the ${percent(FLOW_TARGET_SUCCESS_RATE)} target (plain default). Keep the current challenge.`
  };
}

export interface FlowChallengeRecommendation {
  readonly base: ChallengeRecommendation;
  readonly success: SuccessRateAssessment;
  readonly adjustment: SuccessRateAction;
  readonly guidance: string;
}

/** Combine mastery-matched challenge with the observed success-rate rule. */
export function recommendFlowChallenge(
  mastery: number,
  correct: unknown,
  attempted: unknown
): FlowChallengeRecommendation {
  const base = recommendChallengeForMastery(mastery);
  const success = evaluateSuccessRate(correct, attempted);
  if (success.status === "too-hard") {
    return {
      base,
      success,
      adjustment: "add-scaffold",
      guidance: `${base.label} challenge with more support: ${base.guidance} ${success.guidance}`
    };
  }
  if (success.status === "too-easy") {
    return {
      base,
      success,
      adjustment: "increase-challenge",
      guidance: `${base.label} challenge; move up when ready: ${success.guidance}`
    };
  }
  return {
    base,
    success,
    adjustment: success.action,
    guidance: `${base.label} challenge. ${success.guidance}`
  };
}

export interface SessionShape {
  readonly questionCount: number;
  readonly recommendedQuestionCount: number;
  readonly isShortSession: boolean;
  readonly guidance: string;
  readonly plainDefaultNote: string;
}

/** Recommend a short finite session while honoring the learner's configured count. */
export function recommendSessionShape(questionCount: unknown): SessionShape {
  const configured = typeof questionCount === "number" && Number.isFinite(questionCount)
    ? Math.max(1, Math.min(10000, Math.trunc(questionCount)))
    : FLOW_SHORT_SESSION_QUESTION_COUNT;
  const isShortSession = configured <= FLOW_SHORT_SESSION_QUESTION_COUNT;
  const plainDefaultNote = `A short session defaults to ${FLOW_SHORT_SESSION_QUESTION_COUNT} questions; this length is a plain default with no direct citation in docs/learning-ux-evidence.md.`;
  return {
    questionCount: configured,
    recommendedQuestionCount: FLOW_SHORT_SESSION_QUESTION_COUNT,
    isShortSession,
    guidance: isShortSession
      ? `Short session: ${configured} ${configured === 1 ? "question" : "questions"} with one clear next action at a time.`
      : `Session has ${configured} questions; the short-session default is ${FLOW_SHORT_SESSION_QUESTION_COUNT} questions (plain default).`,
    plainDefaultNote
  };
}

export interface FlowTopicMasteryInput {
  readonly id: string;
  readonly title: string;
  readonly mastery: number;
  readonly previousMastery?: number;
  readonly hasEvidence?: boolean;
  readonly attempts?: number;
}

export type FlowMasteryState = "not-assessed" | "building" | "developing" | "proficient" | "mastered" | "higher";
export type FlowMasteryTrend = "improving" | "stable" | "declining" | "unknown";

export interface FlowMasteryEntry {
  readonly id: string;
  readonly title: string;
  readonly mastery: number;
  readonly state: FlowMasteryState;
  readonly label: string;
  readonly trend: FlowMasteryTrend;
  readonly hasEvidence: boolean;
}

export interface MasteryTracking {
  readonly entries: readonly FlowMasteryEntry[];
  readonly averageMastery: number;
  readonly assessedCount: number;
  readonly masteredCount: number;
  readonly weakSpots: readonly string[];
  readonly summary: string;
}

const MASTERY_STATE_LABELS: Readonly<Record<FlowMasteryState, string>> = Object.freeze({
  "not-assessed": "Not assessed",
  building: "Building",
  developing: "Developing",
  proficient: "Proficient",
  mastered: "Mastered",
  higher: "Higher mastery"
});

/** Plain-default bands: building 0.00-0.39, developing 0.40-0.59, proficient 0.60-0.79, mastered 0.80-0.89, higher 0.90+. */
function masteryStateFor(mastery: number, hasEvidence: boolean): FlowMasteryState {
  if (!hasEvidence) return "not-assessed";
  if (mastery >= FLOW_HIGHER_MASTERY_CRITERION) return "higher";
  if (mastery >= FLOW_MASTERY_CRITERION) return "mastered";
  if (mastery >= FLOW_PROFICIENT_CRITERION) return "proficient";
  if (mastery >= FLOW_DEVELOPING_CRITERION) return "developing";
  return "building";
}

function masteryTrendFor(mastery: number, previousMastery: number | undefined): FlowMasteryTrend {
  if (typeof previousMastery !== "number" || !Number.isFinite(previousMastery)) return "unknown";
  const delta = mastery - clamp01(previousMastery);
  if (delta > FLOW_MASTERY_TREND_DELTA) return "improving";
  if (delta < -FLOW_MASTERY_TREND_DELTA) return "declining";
  return "stable";
}

/** Track mastery as state, trend, weak spots, and an honest summary. */
export function buildMasteryTracking(topics: readonly FlowTopicMasteryInput[] = []): MasteryTracking {
  const entries: FlowMasteryEntry[] = [];
  const seen = new Set<string>();
  for (const topic of Array.isArray(topics) ? topics : []) {
    if (!topic || typeof topic.id !== "string" || !topic.id || seen.has(topic.id)) continue;
    seen.add(topic.id);
    const mastery = clamp01(topic.mastery);
    const attempts = typeof topic.attempts === "number" && Number.isFinite(topic.attempts)
      ? Math.max(0, Math.trunc(topic.attempts))
      : 0;
    const hasEvidence = topic.hasEvidence ?? (mastery > 0 || attempts > 0);
    const state = masteryStateFor(mastery, hasEvidence);
    const title = typeof topic.title === "string" && topic.title ? topic.title : topic.id;
    const trend = hasEvidence ? masteryTrendFor(mastery, topic.previousMastery) : "unknown";
    entries.push({
      id: topic.id,
      title,
      mastery,
      state,
      label: MASTERY_STATE_LABELS[state],
      trend,
      hasEvidence
    });
  }
  const assessed = entries.filter(entry => entry.state !== "not-assessed");
  const averageMastery = assessed.length > 0
    ? assessed.reduce((sum, entry) => sum + entry.mastery, 0) / assessed.length
    : 0;
  const masteredCount = entries.filter(entry => entry.mastery >= FLOW_MASTERY_CRITERION).length;
  const weakSpots = assessed
    .filter(entry => entry.mastery < FLOW_MASTERY_CRITERION)
    .slice()
    .sort((left, right) => left.mastery - right.mastery || left.id.localeCompare(right.id))
    .map(entry => `${entry.title}: ${percent(entry.mastery)} mastery (${entry.label})`);
  const summary = entries.length === 0
    ? "Mastery tracking: no selected topics."
    : `Mastery tracking: ${assessed.length}/${entries.length} topics assessed; ${masteredCount} mastered; average ${percent(averageMastery)}.`;
  return { entries, averageMastery, assessedCount: assessed.length, masteredCount, weakSpots, summary };
}

export interface FlowReviewItemInput {
  readonly id: string;
  readonly title: string;
  readonly topicId?: string;
  readonly mastery: number;
  readonly hasAttempts?: boolean;
  readonly hasEvidence?: boolean;
  readonly daysSinceLastReview?: number | undefined;
  readonly reviewStage?: number | undefined;
}

export type FlowReviewReason = "due-by-interval" | "below-mastery-criterion" | "due-and-below-mastery-criterion";

export interface FlowReviewQueueEntry {
  readonly id: string;
  readonly title: string;
  readonly topicId?: string;
  readonly mastery: number;
  readonly intervalDays: number;
  readonly daysSinceLastReview: number | null;
  readonly reason: FlowReviewReason;
  readonly dueReason: string;
  readonly priority: number;
}

export interface SpacedReviewQueue {
  readonly items: readonly FlowReviewQueueEntry[];
  readonly totalDue: number;
  readonly limit: number;
  readonly summary: string;
}

/** Plain default: map each mastery band to one review stage (1/3/7/14/30 days). */
export function reviewStageForMastery(mastery: number): number {
  const normalized = clamp01(mastery);
  if (normalized < FLOW_DEVELOPING_CRITERION) return 0;
  if (normalized < FLOW_PROFICIENT_CRITERION) return 1;
  if (normalized < FLOW_MASTERY_CRITERION) return 2;
  if (normalized < FLOW_HIGHER_MASTERY_CRITERION) return 3;
  return 4;
}

/** Return the plain-default review interval in days for a review stage. */
export function reviewIntervalDays(stage: number): number {
  const index = typeof stage === "number" && Number.isFinite(stage)
    ? Math.max(0, Math.min(FLOW_REVIEW_INTERVAL_DAYS.length - 1, Math.trunc(stage)))
    : 0;
  return FLOW_REVIEW_INTERVAL_DAYS[index] as number;
}

/** Build a deterministic due-first spaced review queue with an explicit reason per item. */
export function buildSpacedReviewQueue(
  items: readonly FlowReviewItemInput[] = [],
  limit: number = FLOW_REVIEW_LIMIT
): SpacedReviewQueue {
  const safeLimit = typeof limit === "number" && Number.isFinite(limit)
    ? Math.max(1, Math.trunc(limit))
    : FLOW_REVIEW_LIMIT;
  const due: FlowReviewQueueEntry[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item.id !== "string" || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    if (item.hasAttempts !== true) continue;
    const mastery = clamp01(item.mastery);
    const stage = typeof item.reviewStage === "number" && Number.isFinite(item.reviewStage)
      ? Math.max(0, Math.trunc(item.reviewStage))
      : reviewStageForMastery(mastery);
    const intervalDays = reviewIntervalDays(stage);
    const daysSinceLastReview = typeof item.daysSinceLastReview === "number" &&
      Number.isFinite(item.daysSinceLastReview) && item.daysSinceLastReview >= 0
      ? item.daysSinceLastReview
      : null;
    const belowCriterion = mastery < FLOW_MASTERY_CRITERION;
    const dueByInterval = daysSinceLastReview !== null && daysSinceLastReview >= intervalDays;
    if (!belowCriterion && !dueByInterval) continue;
    const reason: FlowReviewReason = belowCriterion && dueByInterval
      ? "due-and-below-mastery-criterion"
      : dueByInterval ? "due-by-interval" : "below-mastery-criterion";
    const dueReason = reason === "due-and-below-mastery-criterion"
      ? `Item is due for review after ${intervalDays} days and mastery is below the ${percent(FLOW_MASTERY_CRITERION)} mastery criterion.`
      : reason === "due-by-interval"
        ? `Item is due for review after ${intervalDays} days.`
        : `Mastery is below the ${percent(FLOW_MASTERY_CRITERION)} mastery criterion; review at the ${intervalDays}-day interval.`;
    const masteryPriority = 1 - mastery;
    const intervalPriority = 1 / intervalDays;
    const elapsedPriority = daysSinceLastReview !== null ? Math.min(daysSinceLastReview / intervalDays, 5) : 0;
    const title = typeof item.title === "string" && item.title ? item.title : item.id;
    due.push({
      id: item.id,
      title,
      ...(typeof item.topicId === "string" && item.topicId ? { topicId: item.topicId } : {}),
      mastery,
      intervalDays,
      daysSinceLastReview,
      reason,
      dueReason,
      priority: masteryPriority + intervalPriority + elapsedPriority
    });
  }
  due.sort((left, right) => right.priority - left.priority || left.id.localeCompare(right.id));
  const selected = due.slice(0, safeLimit);
  const summary = due.length === 0
    ? "No spaced review items due."
    : `${due.length} spaced review ${due.length === 1 ? "item" : "items"} due; start with ${selected[0]?.title ?? "the first item"}.`;
  return { items: selected, totalDue: due.length, limit: safeLimit, summary };
}

export type FlowNextActionKind =
  | "choose-activities"
  | "select-scope"
  | "review-due"
  | "practice-weak-topic"
  | "refresh-mastery"
  | "start-short-session"
  | "retry"
  | "worked-example"
  | "skip-next";

export type FlowNextActionTarget = "activity-selector" | "curriculum" | "start" | "problem";

export interface FlowNextAction {
  readonly kind: FlowNextActionKind;
  readonly label: string;
  readonly detail: string;
  readonly target: FlowNextActionTarget;
}

/** Wrong-answer options also satisfy the no-dead-ends rule. */
export const WRONG_ANSWER_ACTIONS: readonly FlowNextAction[] = Object.freeze([
  Object.freeze({
    kind: "retry",
    label: "Retry problem",
    detail: "Use the feedback to correct the approach and submit the same problem again.",
    target: "problem"
  }),
  Object.freeze({
    kind: "worked-example",
    label: "Show a worked example",
    detail: "Review the principle and steps, then retry or move on.",
    target: "problem"
  }),
  Object.freeze({
    kind: "skip-next",
    label: "Move on to next problem",
    detail: "Move on without mastery credit for this attempt.",
    target: "problem"
  })
]);

export interface WrongAnswerContext {
  readonly wrongAttemptCount?: number;
  readonly workedExampleShown?: boolean;
  readonly workedExampleFrequency?: "repeated-wrong-answer" | "every-wrong-answer";
}

export interface WrongAnswerFlow {
  readonly feedback: string;
  readonly nextAction: FlowNextAction;
  readonly actions: readonly FlowNextAction[];
}

/** Plain-default primary order: retry, then worked example, then move on after support. */
export function selectWrongAnswerPrimaryAction(context: WrongAnswerContext = {}): FlowNextAction {
  const attempts = typeof context.wrongAttemptCount === "number" && Number.isFinite(context.wrongAttemptCount)
    ? Math.max(0, Math.trunc(context.wrongAttemptCount))
    : 0;
  if (context.workedExampleShown === true) return WRONG_ANSWER_ACTIONS[2] as FlowNextAction;
  if (context.workedExampleFrequency === "every-wrong-answer") {
    if (attempts >= 1) return WRONG_ANSWER_ACTIONS[1] as FlowNextAction;
  } else if (attempts >= 2) {
    return WRONG_ANSWER_ACTIONS[1] as FlowNextAction;
  }
  return WRONG_ANSWER_ACTIONS[0] as FlowNextAction;
}

/** Return an actionable wrong-answer flow with explicit recovery options and one primary action. */
export function buildWrongAnswerFlow(
  principleHint?: string,
  context: WrongAnswerContext = {}
): WrongAnswerFlow {
  const hint = typeof principleHint === "string" && principleHint.trim()
    ? principleHint.trim()
    : "Check the governing principle and units, then choose a next action.";
  return {
    feedback: hint,
    nextAction: selectWrongAnswerPrimaryAction(context),
    actions: WRONG_ANSWER_ACTIONS
  };
}

export interface SkipFlow {
  readonly notice: string;
  readonly consecutiveSkips: number;
  readonly limit: number;
  readonly limitReached: boolean;
}

/** Count the trailing run of skipped outcomes without treating other outcomes as skips. */
export function countConsecutiveSkips(
  outcomes: readonly { readonly status?: unknown }[] | undefined
): number {
  if (!Array.isArray(outcomes)) return 0;
  let count = 0;
  for (let index = outcomes.length - 1; index >= 0; index--) {
    if (outcomes[index]?.status !== "skipped") break;
    count += 1;
  }
  return count;
}

/** Return the neutral post-skip notice and whether the repeated-skip guard fired. */
export function buildSkipFlow(context: { readonly consecutiveSkips?: number } = {}): SkipFlow {
  const consecutiveSkips = typeof context.consecutiveSkips === "number" && Number.isFinite(context.consecutiveSkips)
    ? Math.max(0, Math.trunc(context.consecutiveSkips))
    : 0;
  const limitReached = consecutiveSkips >= FLOW_SKIP_STREAK_LIMIT;
  return {
    notice: limitReached ? FLOW_SKIP_LIMIT_NOTICE : FLOW_SKIP_NOTICE,
    consecutiveSkips,
    limit: FLOW_SKIP_STREAK_LIMIT,
    limitReached
  };
}

function hasActivityScope(
  type: StudyActivityType,
  topicCount: number,
  mcqBankCount: number,
  mcqQuestionCountMax: number
): boolean {
  switch (type) {
    case "problem":
    case "equation-selection":
      return topicCount > 0;
    case "mcq":
      return mcqBankCount > 0 && mcqQuestionCountMax > 0;
    case "unit-conversion":
      return true;
  }
}

export interface LearnerFlowInput {
  readonly selectedActivityTypes?: readonly StudyActivityType[];
  readonly topicCount?: number;
  readonly mcqBankCount?: number;
  readonly mcqQuestionCountMax?: number;
  readonly sessionSettings?: { readonly questionCount: number };
  readonly launchMode?: StudyLaunchMode;
  readonly topicMastery?: readonly FlowTopicMasteryInput[];
  readonly reviewItems?: readonly FlowReviewItemInput[];
  readonly recentCorrect?: number;
  readonly recentAttempted?: number;
}

export interface LearnerFlowState {
  readonly policyVersion: string;
  readonly challenge: FlowChallengeRecommendation;
  readonly successRate: SuccessRateAssessment;
  readonly sessionShape: SessionShape;
  readonly review: SpacedReviewQueue;
  readonly mastery: MasteryTracking;
  readonly nextAction: FlowNextAction;
  readonly rules: readonly FlowRule[];
}

function eligibleActivitiesForFlow(input: LearnerFlowInput): StudyActivityType[] {
  const selected = Array.isArray(input.selectedActivityTypes) ? input.selectedActivityTypes : [];
  const topicCount = Math.max(0, Math.trunc(Number(input.topicCount) || 0));
  const mcqBankCount = Math.max(0, Math.trunc(Number(input.mcqBankCount) || 0));
  const mcqQuestionCountMax = Math.max(0, Math.trunc(Number(input.mcqQuestionCountMax) || 0));
  const launchMode = input.launchMode ?? "study";
  return selected.filter(type => {
    if (launchMode === "test" && type !== "problem" && type !== "mcq") return false;
    return hasActivityScope(type, topicCount, mcqBankCount, mcqQuestionCountMax);
  });
}

function resolveNextAction(
  input: LearnerFlowInput,
  mastery: MasteryTracking,
  review: SpacedReviewQueue,
  sessionShape: SessionShape
): FlowNextAction {
  const selected = Array.isArray(input.selectedActivityTypes) ? input.selectedActivityTypes : [];
  const launchMode = input.launchMode ?? "study";
  const available = selected.filter(type => launchMode !== "test" || type === "problem" || type === "mcq");
  if (available.length === 0) {
    return {
      kind: "choose-activities",
      label: "Choose at least one activity",
      detail: launchMode === "test"
        ? "Test mode uses Problem solving or MCQ Review; choose one or both, then start."
        : "Select what to practice, then start a short session.",
      target: "activity-selector"
    };
  }
  const eligible = eligibleActivitiesForFlow(input);
  if (eligible.length === 0) {
    const topicCount = Math.max(0, Math.trunc(Number(input.topicCount) || 0));
    const mcqBankCount = Math.max(0, Math.trunc(Number(input.mcqBankCount) || 0));
    const mcqQuestionCountMax = Math.max(0, Math.trunc(Number(input.mcqQuestionCountMax) || 0));
    const needsTopics = available.some(type => type === "problem" || type === "equation-selection") && topicCount <= 0;
    const needsBanks = available.some(type => type === "mcq") &&
      (mcqBankCount <= 0 || mcqQuestionCountMax <= 0);
    const detail = needsTopics && needsBanks
      ? "Select at least one curriculum topic and a question bank with available questions to unlock this session."
      : needsTopics
        ? "Select at least one curriculum topic to unlock the selected activity."
        : needsBanks
          ? (mcqBankCount > 0
            ? "The selected question banks contain no available questions; select a bank with questions."
            : "Select a question bank with available questions to unlock MCQ Review.")
          : "Choose an activity with an available scope before starting.";
    return {
      kind: "select-scope",
      label: needsTopics && needsBanks
        ? "Select a topic and question bank"
        : needsTopics
          ? "Select a curriculum topic"
          : "Select an available question bank",
      detail,
      target: "curriculum"
    };
  }
  const firstDue = review.items[0];
  if (firstDue) {
    return {
      kind: "review-due",
      label: `Review: ${firstDue.title}`,
      detail: `${firstDue.dueReason} Start with this spaced review item.`,
      target: "start"
    };
  }
  const weakest = mastery.entries
    .filter(entry => entry.state !== "not-assessed" && entry.mastery < FLOW_MASTERY_CRITERION)
    .slice()
    .sort((left, right) => left.mastery - right.mastery || left.id.localeCompare(right.id))[0];
  if (weakest) {
    return {
      kind: "practice-weak-topic",
      label: `Practice ${weakest.title}`,
      detail: `Current mastery is ${percent(weakest.mastery)} (${weakest.label}); use a ${recommendChallengeForMastery(weakest.mastery).label.toLowerCase()} challenge in a short session.`,
      target: "start"
    };
  }
  if (mastery.assessedCount > 0 && mastery.masteredCount === mastery.assessedCount) {
    return {
      kind: "refresh-mastery",
      label: "Keep mastery fresh with mixed review",
      detail: "All assessed topics are mastered; use spaced review or a short mixed session to check retention.",
      target: "start"
    };
  }
  const challenge = recommendChallengeForMastery(mastery.averageMastery);
  return {
    kind: "start-short-session",
    label: "Start a short study session",
    detail: `Use a ${challenge.label.toLowerCase()} challenge; ${sessionShape.guidance} Target about ${percent(FLOW_TARGET_SUCCESS_RATE)} success (plain default).`,
    target: "start"
  };
}

/** Compute the complete deterministic flow state for the Study home/session surfaces. */
export function computeLearnerFlowState(input: LearnerFlowInput = {}): LearnerFlowState {
  const mastery = buildMasteryTracking(input.topicMastery ?? []);
  const review = buildSpacedReviewQueue(input.reviewItems ?? [], FLOW_REVIEW_LIMIT);
  const successRate = evaluateSuccessRate(input.recentCorrect, input.recentAttempted);
  const challenge = recommendFlowChallenge(mastery.averageMastery, input.recentCorrect, input.recentAttempted);
  const sessionShape = recommendSessionShape(input.sessionSettings?.questionCount);
  const nextAction = resolveNextAction(input, mastery, review, sessionShape);
  return {
    policyVersion: FLOW_POLICY_VERSION,
    challenge,
    successRate,
    sessionShape,
    review,
    mastery,
    nextAction,
    rules: FLOW_RULES
  };
}
