/**
 * Pure Study-session planning, scheduling, state transitions, and persistence.
 *
 * Activity engines remain separate. This module materializes a stable queue
 * and coordinates lifecycle state without importing UI or mastery engines.
 */

export const STUDY_SESSION_VERSION = 1;
export const STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT = 3;
export const STUDY_SESSION_STORAGE_KEY = "bsme.studySession.v1";

import { STUDY_ACTIVITY_TYPES } from "./study_types.js";
import type {
  StudyActivityType,
  StudyLaunchMode,
  StudyMcqQuestionRef,
  StudyRecipeEntry,
  NormalizedStudyRecipeEntry,
  StudyStrategy
} from "./study_types.js";

export interface StudyPlanOptions {
  sessionId?: string;
  topicIds?: string[];
  mcqBankIds?: string[];
  recipe?: string | readonly StudyRecipeEntry[];
  rounds?: number;
  questionQuota?: number | null;
  selectedActivityTypes?: StudyActivityType[] | null;
  eligibleActivityTypes?: StudyActivityType[] | null;
  mcqQuestions?: StudyMcqQuestionRef[];
  testTimeLimitSeconds?: number;
  launchMode?: StudyLaunchMode;
  strategy?: StudyStrategy;
  seed?: string | number;
  minimumEquationSteps?: number;
  options?: Record<string, unknown>;
}

export interface StudyPlan {
  version: number;
  sessionId: string;
  scope: { topicIds: string[]; mcqBankIds: string[] };
  recipeId: string;
  selectedActivityTypes: StudyActivityType[];
  eligibleActivityTypes: StudyActivityType[];
  recipe: NormalizedStudyRecipeEntry[];
  rounds: number;
  questionQuota?: number;
  realizableQuestionQuota?: number;
  mcqQuestions?: StudyMcqQuestionRef[];
  testTimeLimitSeconds: number;
  launchMode: StudyLaunchMode;
  strategy: StudyStrategy;
  seed: string;
  generationProfile: { minimumSteps: number; disableFading: true };
  options: Record<string, unknown>;
}

export interface StudyQueueItem {
  activityId: string;
  type: StudyActivityType;
  round: number;
  recipeIndex: number;
  topicId: string | null;
  bankId: string | null;
  questionId?: string | null;
  blockSize: number | null;
  questionCount?: number;
  bundleId: string | null;
  bundleRole: string | null;
  sequenceGroup: string | null;
}

export type StudyActivityOutcomeStatus = "completed" | "skipped" | "abandoned";

export interface StudyActivityOutcome {
  activityId: string;
  type: StudyActivityType;
  status: StudyActivityOutcomeStatus;
  completedAt: number;
  [key: string]: unknown;
}

export interface StudyActivityResult {
  activityId: string;
  type: StudyActivityType;
  status: StudyActivityOutcomeStatus;
  completedAt?: number;
  [key: string]: unknown;
}

export interface StudyActivityGroup {
  id: string;
  items: StudyQueueItem[];
  firstIndex: number;
}

export interface StudySessionState {
  version: number;
  plan: StudyPlan;
  queue: StudyQueueItem[];
  cursor: number;
  currentActivityState: unknown | null;
  presentedActivityId: string | null;
  preparationFailures: Record<string, number>;
  outcomes: StudyActivityOutcome[];
  status: "active" | "paused" | "ended";
  endReason: "completed" | "finished-early" | "test-timeout" | null;
  testDeadlineAt: number | null;
  timedOutActivityId: string | null;
  createdAt: number;
  updatedAt: number;
  pausedAt: number | null;
  endedAt: number | null;
}

export type StudyTransitionResult =
  | { success: true; state: StudySessionState; duplicate?: boolean }
  | { success: false; reason: string; state?: StudySessionState; error?: unknown };

export type StudyRestoreResult =
  | { success: true; state: StudySessionState }
  | { success: false; reason: "invalid_session" };

export type StudyStorageResult =
  | { success: true }
  | { success: false; reason: "invalid_session" | "no_session" | "storage_write_failed" | "storage_read_failed" | "storage_clear_failed"; error?: unknown };

interface StudyStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}


export { STUDY_ACTIVITY_TYPES };

export const STUDY_RECIPES = Object.freeze({
  "balanced-mix": Object.freeze([
    Object.freeze({ type: "problem" }),
    Object.freeze({ type: "equation-selection" }),
    Object.freeze({ type: "unit-conversion" }),
    Object.freeze({ type: "mcq", blockSize: 5 })
  ]),
  "recall-choose-apply": Object.freeze([
    Object.freeze({ type: "mcq", blockSize: 5, sequenceGroup: "lesson" }),
    Object.freeze({ type: "equation-selection", bundle: "scenario", bundleRole: "choose", sequenceGroup: "lesson" }),
    Object.freeze({ type: "problem", bundle: "scenario", bundleRole: "apply", sequenceGroup: "lesson" })
  ]),
  "problem-focus": Object.freeze([{ type: "problem" }]),
  "mcq-focus": Object.freeze([{ type: "mcq", blockSize: 5 }]),
  "equation-selection": Object.freeze([{ type: "equation-selection" }]),
  "unit-conversion": Object.freeze([{ type: "unit-conversion" }])
} as const) as Readonly<Record<string, readonly StudyRecipeEntry[]>>;

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every(id => typeof id === "string" && id.trim().length > 0);
}

function isActivityTypeList(value: unknown): value is StudyActivityType[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every(type => STUDY_ACTIVITY_TYPES.includes(type)) &&
    new Set(value).size === value.length;
}

function hashSeed(value: unknown): number {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed: unknown): () => number {
  let state = hashSeed(seed);
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStudySeededRandom(seed: unknown): () => number {
  return createRandom(seed);
}

function deepFreeze<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

function normalizeRecipe(recipe: string | readonly StudyRecipeEntry[]): NormalizedStudyRecipeEntry[] {
  const source = typeof recipe === "string" ? STUDY_RECIPES[recipe] : recipe;
  if (!Array.isArray(source) || source.length === 0) {
    throw new TypeError("A Study recipe must contain at least one activity.");
  }
  const normalized = source.map((entry, index) => {
    if (!entry || !STUDY_ACTIVITY_TYPES.includes(entry.type)) {
      throw new TypeError(`Unsupported Study activity at recipe index ${index}.`);
    }
    if (entry.bundle && !["problem", "equation-selection"].includes(entry.type)) {
      throw new TypeError("Only problem and equation-selection activities can share a scenario bundle.");
    }
    const topicId = typeof entry.topicId === "string" && entry.topicId.trim()
      ? entry.topicId.trim()
      : null;
    const bankId = typeof entry.bankId === "string" && entry.bankId.trim()
      ? entry.bankId.trim()
      : null;
    if (entry.topicId !== undefined && entry.topicId !== null && !topicId) {
      throw new TypeError("Recipe topicId must be a non-empty string when supplied.");
    }
    if (entry.bankId !== undefined && entry.bankId !== null && !bankId) {
      throw new TypeError("Recipe bankId must be a non-empty string when supplied.");
    }
    if (topicId && !["problem", "equation-selection"].includes(entry.type)) {
      throw new TypeError("Only problem and equation-selection activities may pin a topicId.");
    }
    if (bankId && entry.type !== "mcq") {
      throw new TypeError("Only MCQ activities may pin a bankId.");
    }
    return {
      type: entry.type,
      ...(topicId ? { topicId } : {}),
      ...(bankId ? { bankId } : {}),
      blockSize: entry.type === "mcq"
        ? Math.max(1, Math.trunc(Number(entry.blockSize) || 5))
        : null,
      bundle: typeof entry.bundle === "string" && entry.bundle ? entry.bundle : null,
      bundleRole: typeof entry.bundleRole === "string" && entry.bundleRole ? entry.bundleRole : null,
      sequenceGroup: typeof entry.sequenceGroup === "string" && entry.sequenceGroup
        ? entry.sequenceGroup
        : null
    };
  });
  const closedGroups = new Set();
  let priorGroup = null;
  for (const entry of normalized) {
    const group = entry.sequenceGroup
      ? `sequence:${entry.sequenceGroup}`
      : (entry.bundle ? `bundle:${entry.bundle}` : null);
    if (group !== priorGroup) {
      if (priorGroup) closedGroups.add(priorGroup);
      if (group && closedGroups.has(group)) {
        throw new TypeError("Linked recipe groups must be contiguous to preserve their declared order.");
      }
      priorGroup = group;
    }
  }
  return normalized;
}

function recipeGroupKey(entry: NormalizedStudyRecipeEntry, index: number): string {
  return entry.sequenceGroup
    ? `sequence:${entry.sequenceGroup}`
    : (entry.bundle ? `bundle:${entry.bundle}` : `activity:${index}`);
}

function isNormalizedRecipe(recipe: unknown): recipe is NormalizedStudyRecipeEntry[] {
  if (!Array.isArray(recipe) || recipe.length === 0) return false;
  const closedGroups = new Set();
  let priorGroup = null;

  for (const [index, entry] of recipe.entries()) {
    if (!entry || !STUDY_ACTIVITY_TYPES.includes(entry.type)) return false;
    if (entry.topicId !== undefined &&
        (typeof entry.topicId !== "string" || !entry.topicId.trim() ||
          !["problem", "equation-selection"].includes(entry.type))) return false;
    if (entry.bankId !== undefined &&
        (typeof entry.bankId !== "string" || !entry.bankId.trim() || entry.type !== "mcq")) return false;
    if (entry.type === "mcq") {
      if (!Number.isSafeInteger(entry.blockSize) || entry.blockSize < 1 || entry.bundle !== null) return false;
    } else if (entry.blockSize !== null) {
      return false;
    }

    for (const value of [entry.bundle, entry.bundleRole, entry.sequenceGroup]) {
      if (value !== null && (typeof value !== "string" || !value.trim())) return false;
    }
    if (entry.bundleRole !== null && entry.bundle === null) return false;
    if (entry.bundle !== null && !["problem", "equation-selection"].includes(entry.type)) return false;

    const group = entry.sequenceGroup
      ? `sequence:${entry.sequenceGroup}`
      : (entry.bundle ? `bundle:${entry.bundle}` : null);
    if (group !== priorGroup) {
      if (priorGroup) closedGroups.add(priorGroup);
      if (group && closedGroups.has(group)) return false;
      priorGroup = group;
    }
  }
  return true;
}

export function createStudyPlan({
  sessionId,
  topicIds = [],
  mcqBankIds = [],
  recipe = "balanced-mix",
  rounds = 1,
  questionQuota = null,
  selectedActivityTypes = null,
  eligibleActivityTypes = null,
  mcqQuestions = [],
  testTimeLimitSeconds = 0,
  launchMode = "study",
  strategy = "fixed",
  seed = sessionId,
  minimumEquationSteps = 2,
  options = {}
}: StudyPlanOptions = {}): StudyPlan {
  if (typeof sessionId !== "string" || !sessionId.trim()) {
    throw new TypeError("Study plan requires a stable sessionId.");
  }
  if (!isIdList(topicIds) || !isIdList(mcqBankIds)) {
    throw new TypeError("Study scope IDs must be arrays of non-empty strings.");
  }
  if (!Number.isSafeInteger(rounds) || rounds < 1) {
    throw new RangeError("Study rounds must be a positive integer.");
  }
  if (questionQuota !== null && (!Number.isSafeInteger(questionQuota) || questionQuota < 1 || questionQuota > 10000)) {
    throw new RangeError("Study question quota must be an integer from 1 through 10000.");
  }
  if (!Array.isArray(mcqQuestions) || mcqQuestions.some(ref =>
    !ref || typeof ref.bankId !== "string" || !ref.bankId.trim() ||
    typeof ref.questionId !== "string" || !ref.questionId.trim() ||
    !mcqBankIds.includes(ref.bankId)
  )) {
    throw new TypeError("MCQ question references must use selected bank IDs and non-empty question IDs.");
  }
  const mcqQuestionKeys = mcqQuestions.map(ref => ref.bankId + "::" + ref.questionId);
  if (new Set(mcqQuestionKeys).size !== mcqQuestionKeys.length) {
    throw new TypeError("MCQ question references must be unique within their bank-scoped identity.");
  }
  if (!["study", "test"].includes(launchMode)) {
    throw new TypeError("Study session launchMode must be study or test.");
  }
  if (!Number.isSafeInteger(testTimeLimitSeconds) || testTimeLimitSeconds < 0 || testTimeLimitSeconds > 359999) {
    throw new RangeError("Test session time limit must be an integer from 0 through 359999 seconds.");
  }
  if (launchMode === "study" && testTimeLimitSeconds !== 0) {
    throw new TypeError("Study sessions cannot have a Test time limit.");
  }
  if (!["fixed", "adaptive"].includes(strategy)) {
    throw new TypeError("Study strategy must be fixed or adaptive.");
  }
  if (!Number.isSafeInteger(minimumEquationSteps) || minimumEquationSteps < 1) {
    throw new RangeError("minimumEquationSteps must be a positive integer.");
  }

  const normalizedRecipe = normalizeRecipe(recipe);
  const recipeActivityTypes = [...new Set(normalizedRecipe.map(entry => entry.type))];
  const selectedTypes = selectedActivityTypes === null ? recipeActivityTypes : selectedActivityTypes;
  const eligibleTypes = eligibleActivityTypes === null ? recipeActivityTypes : eligibleActivityTypes;
  if (!isActivityTypeList(selectedTypes) || !isActivityTypeList(eligibleTypes) ||
      eligibleTypes.length !== recipeActivityTypes.length ||
      eligibleTypes.some((type, index) => type !== recipeActivityTypes[index]) ||
      eligibleTypes.some(type => !selectedTypes.includes(type))) {
    throw new TypeError("Study plan selected and eligible activity types must be valid, ordered, and consistent with the recipe.");
  }
  if (launchMode === "test" && eligibleTypes.some(type => !["problem", "mcq"].includes(type))) {
    throw new TypeError("Test sessions may only include Problem Generation and MCQ Review activities.");
  }
  if (normalizedRecipe.some(entry => entry.topicId && !topicIds.includes(entry.topicId))) {
    throw new TypeError("A recipe topicId must belong to the selected topic scope.");
  }
  if (normalizedRecipe.some(entry => ["problem", "equation-selection"].includes(entry.type)) && topicIds.length === 0) {
    throw new TypeError("Problem and equation-selection activities require at least one selected topic.");
  }
  if (normalizedRecipe.some(entry => entry.type === "mcq") && mcqBankIds.length === 0) {
    throw new TypeError("MCQ activities require at least one selected bank.");
  }

  return deepFreeze({
    version: STUDY_SESSION_VERSION,
    sessionId: sessionId.trim(),
    scope: {
      topicIds: [...new Set(topicIds)],
      mcqBankIds: [...new Set(mcqBankIds)]
    },
    recipeId: typeof recipe === "string" ? recipe : "custom",
    selectedActivityTypes: [...selectedTypes],
    eligibleActivityTypes: [...eligibleTypes],
    recipe: normalizedRecipe,
    rounds: questionQuota === null ? rounds : 1,
    ...(questionQuota === null ? {} : {
      questionQuota,
      realizableQuestionQuota: normalizedRecipe.every(entry => entry.type === "mcq")
        ? Math.min(questionQuota, mcqQuestions.length)
        : questionQuota,
      mcqQuestions: mcqQuestions.map(ref => ({ bankId: ref.bankId, questionId: ref.questionId }))
    }),
    testTimeLimitSeconds,
    launchMode,
    strategy,
    seed: String(seed ?? sessionId),
    generationProfile: { minimumSteps: minimumEquationSteps, disableFading: true },
    options: { ...options }
  });
}

function weightedPriority(random: () => number, masteryScore: number | undefined): number {
  const score = typeof masteryScore === "number" && Number.isFinite(masteryScore)
    ? Math.max(0, Math.min(1, masteryScore))
    : 0.5;
  const weight = Math.max(Number.EPSILON, 1 - score);
  return -Math.log(Math.max(Number.MIN_VALUE, random())) / weight;
}

function reorderGroups(groups: StudyActivityGroup[], masteryScores: Record<string, number>, seed: string): StudyActivityGroup[] {
  const random = createRandom(seed);
  return groups
    .map((group, index) => {
      const score = group.items.reduce((sum, item) => {
        const value = masteryScores?.[item.type];
        return sum + (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5);
      }, 0) / group.items.length;
      return { group, index, priority: weightedPriority(random, score) };
    })
    .sort((a, b) => a.priority - b.priority || a.index - b.index)
    .map(entry => entry.group);
}

export function validateStudyPlan(plan: unknown): plan is StudyPlan {
  if (!isRecord(plan)) return false;
  const candidate = plan as unknown as StudyPlan;
  const generationProfile = candidate?.generationProfile;
  const expectedRealizableQuota = candidate?.questionQuota === undefined
    ? null
    : candidate.recipe?.every(entry => entry.type === "mcq")
      ? Math.min(candidate.questionQuota, candidate.mcqQuestions?.length ?? 0)
      : candidate.questionQuota;
  const realizableQuota = candidate?.realizableQuestionQuota ?? expectedRealizableQuota ?? 0;
  const recipeActivityTypes = Array.isArray(candidate?.recipe)
    ? [...new Set(candidate.recipe.map(entry => entry.type))]
    : [];
  const selectedTypes = candidate?.selectedActivityTypes ?? recipeActivityTypes;
  const eligibleTypes = candidate?.eligibleActivityTypes ?? recipeActivityTypes;
  const effectiveLaunchMode = candidate?.launchMode ?? (candidate?.testTimeLimitSeconds > 0 ? "test" : "study");
  return Boolean(
    plan && candidate.version === STUDY_SESSION_VERSION &&
    isActivityTypeList(selectedTypes) && isActivityTypeList(eligibleTypes) &&
    eligibleTypes.length === recipeActivityTypes.length &&
    eligibleTypes.every((type, index) => type === recipeActivityTypes[index]) &&
    eligibleTypes.every(type => selectedTypes.includes(type)) &&
    (effectiveLaunchMode !== "test" || eligibleTypes.every(type => ["problem", "mcq"].includes(type))) &&
    typeof candidate.sessionId === "string" && candidate.sessionId.trim().length > 0 &&
    candidate.scope && isIdList(candidate.scope.topicIds) && isIdList(candidate.scope.mcqBankIds) &&
    isNormalizedRecipe(candidate.recipe) &&
    candidate.recipe.every(entry => !entry.topicId || candidate.scope.topicIds.includes(entry.topicId)) &&
    candidate.recipe.every(entry => !entry.bankId || (entry.type === "mcq" && candidate.scope.mcqBankIds.includes(entry.bankId))) &&
    (candidate.recipe.every(entry => !["problem", "equation-selection"].includes(entry.type)) || candidate.scope.topicIds.length > 0) &&
    (candidate.recipe.every(entry => entry.type !== "mcq") || candidate.scope.mcqBankIds.length > 0) &&
    Number.isSafeInteger(candidate.rounds) && candidate.rounds > 0 &&
    (candidate.questionQuota === undefined || (
      Number.isSafeInteger(candidate.questionQuota) && candidate.questionQuota > 0 && candidate.questionQuota <= 10000 &&
      Number.isSafeInteger(realizableQuota) &&
      realizableQuota >= 0 &&
      realizableQuota <= candidate.questionQuota &&
      realizableQuota === expectedRealizableQuota &&
      candidate.rounds === 1 && Array.isArray(candidate.mcqQuestions) &&
      candidate.mcqQuestions.every(ref => ref && typeof ref.bankId === "string" &&
        candidate.scope.mcqBankIds.includes(ref.bankId) && typeof ref.questionId === "string" && ref.questionId.trim()) &&
      new Set(candidate.mcqQuestions.map(ref => ref.bankId + "::" + ref.questionId)).size === candidate.mcqQuestions.length
    )) &&
    Number.isSafeInteger(candidate.testTimeLimitSeconds ?? 0) && (candidate.testTimeLimitSeconds ?? 0) >= 0 && (candidate.testTimeLimitSeconds ?? 0) <= 359999 &&
    ["study", "test"].includes(candidate.launchMode ?? (candidate.testTimeLimitSeconds > 0 ? "test" : "study")) &&
    ((candidate.launchMode ?? (candidate.testTimeLimitSeconds > 0 ? "test" : "study")) === "test" || (candidate.testTimeLimitSeconds ?? 0) === 0) &&
    ["fixed", "adaptive"].includes(candidate.strategy) &&
    typeof candidate.seed === "string" &&
    generationProfile && Number.isSafeInteger(generationProfile.minimumSteps) &&
    generationProfile.minimumSteps >= 1 && generationProfile.disableFading === true
  );
}

function expectedRealizableQuotaForPlan(plan: StudyPlan): number | null {
  if (plan.questionQuota === undefined) return null;
  return plan.recipe.every(entry => entry.type === "mcq")
    ? Math.min(plan.questionQuota, plan.mcqQuestions?.length ?? 0)
    : plan.questionQuota;
}

function materializeQuestionQuotaQueue(plan: StudyPlan): StudyQueueItem[] {
  interface QuotaGroup {
    key: string;
    entries: Array<{ entry: NormalizedStudyRecipeEntry; recipeIndex: number }>;
  }
  const groups: QuotaGroup[] = [];
  for (let index = 0; index < plan.recipe.length; index++) {
    const entry = plan.recipe[index];
    if (!entry) continue;
    const key = recipeGroupKey(entry, index);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, entries: [] };
      groups.push(group);
    }
    group.entries.push({ entry, recipeIndex: index });
  }

  const random = createRandom(plan.seed);
  const bundleTopics = new Map<string, string>();
  const questionsByBank = new Map<string, StudyMcqQuestionRef[]>();
  const mcqQuestions = plan.mcqQuestions ?? [];
  for (const ref of mcqQuestions) {
    if (!questionsByBank.has(ref.bankId)) questionsByBank.set(ref.bankId, []);
    questionsByBank.get(ref.bankId)?.push(ref);
  }
  const bankCursors = new Map<string, number>();
  const consumed = new Set<string>();
  const queue: StudyQueueItem[] = [];
  let pooledCursor = 0;
  let pass = 0;
  const nextMcq = (entry: NormalizedStudyRecipeEntry): StudyMcqQuestionRef | null => {
    if (entry.bankId) {
      const refs = questionsByBank.get(entry.bankId) ?? [];
      let cursor = bankCursors.get(entry.bankId) ?? 0;
      while (cursor < refs.length) {
        const ref = refs[cursor++];
        if (!ref) continue;
        const key = ref.bankId + "::" + ref.questionId;
        if (consumed.has(key)) continue;
        bankCursors.set(entry.bankId, cursor);
        consumed.add(key);
        return ref;
      }
      bankCursors.set(entry.bankId, cursor);
      return null;
    }
    while (pooledCursor < mcqQuestions.length) {
      const ref = mcqQuestions[pooledCursor++];
      if (!ref) continue;
      const key = ref.bankId + "::" + ref.questionId;
      if (consumed.has(key)) continue;
      consumed.add(key);
      return ref;
    }
    return null;
  };

  const targetQuota = plan.realizableQuestionQuota ?? expectedRealizableQuotaForPlan(plan) ?? 0;
  while (queue.length < targetQuota) {
    let progressed = false;
    for (const group of groups) {
      if (queue.length >= targetQuota) break;
      let groupProgressed = false;
      for (const { entry, recipeIndex } of group.entries) {
        if (queue.length >= targetQuota) break;
        let mcqRef: StudyMcqQuestionRef | null = null;
        if (entry.type === "mcq") {
          mcqRef = nextMcq(entry);
          if (!mcqRef) continue;
        }
        const questionNumber: number = queue.length + 1;
        let topicId: string | null = null;
        let bankId: string | null = null;
        let questionId: string | null = null;
        let bundleId: string | null = null;
        if (entry.type === "problem" || entry.type === "equation-selection") {
          if (entry.bundle) {
            bundleId = plan.sessionId + ":quota-pass:" + (pass + 1) + ":bundle:" + entry.bundle;
            if (!bundleTopics.has(bundleId)) {
              const selectedTopic = plan.scope.topicIds[Math.floor(random() * plan.scope.topicIds.length)];
              if (selectedTopic) bundleTopics.set(bundleId, selectedTopic);
            }
            topicId = bundleTopics.get(bundleId) ?? null;
          } else {
            topicId = entry.topicId || plan.scope.topicIds[Math.floor(random() * plan.scope.topicIds.length)] || null;
          }
        } else if (entry.type === "mcq" && mcqRef) {
          bankId = mcqRef.bankId;
          questionId = mcqRef.questionId;
        }
        queue.push({
          activityId: plan.sessionId + ":q" + questionNumber + ":a" + (recipeIndex + 1),
          type: entry.type,
          round: 1,
          recipeIndex,
          topicId,
          bankId,
          questionId,
          blockSize: entry.type === "mcq" ? 1 : null,
          questionCount: 1,
          bundleId,
          bundleRole: entry.bundleRole,
          sequenceGroup: entry.sequenceGroup
        });
        groupProgressed = true;
      }
      progressed ||= groupProgressed;
    }
    if (!progressed) break;
    pass++;
    if (pass > targetQuota + plan.recipe.length) throw new Error("Study question allocation exceeded its bounded pass count.");
  }
  return deepFreeze(queue);
}

export function materializeStudyQueue(plan: StudyPlan, { masteryScores = {} }: { masteryScores?: Record<string, number> } = {}): StudyQueueItem[] {
  if (!validateStudyPlan(plan)) {
    throw new TypeError("Unsupported Study plan.");
  }
  if (plan.questionQuota !== undefined) return materializeQuestionQuotaQueue(plan);
  const random = createRandom(plan.seed);
  const queue: StudyQueueItem[] = [];
  for (let round = 0; round < plan.rounds; round++) {
    const bundleTopics = new Map<string, string>();
    const groups: StudyActivityGroup[] = [];
    const groupById = new Map<string, StudyActivityGroup>();

    plan.recipe.forEach((entry, index) => {
      const groupKey = recipeGroupKey(entry, index);
      let group = groupById.get(groupKey);
      if (!group) {
        group = { id: groupKey, items: [], firstIndex: index };
        groupById.set(groupKey, group);
        groups.push(group);
      }

      let topicId = null;
      let bankId = null;
      let bundleId = null;
      if (entry.type === "problem" || entry.type === "equation-selection") {
        if (entry.bundle) {
          bundleId = `${plan.sessionId}:round:${round + 1}:bundle:${entry.bundle}`;
          if (!bundleTopics.has(bundleId)) {
            const selectedTopic = plan.scope.topicIds[Math.floor(random() * plan.scope.topicIds.length)];
            if (selectedTopic) bundleTopics.set(bundleId, selectedTopic);
          }
          topicId = bundleTopics.get(bundleId) ?? null;
        } else {
          topicId = entry.topicId || plan.scope.topicIds[Math.floor(random() * plan.scope.topicIds.length)] || null;
        }
      } else if (entry.type === "mcq") {
        // MCQ is one pooled activity over the complete selected bank scope.
        bankId = null;
      }

      group.items.push({
        activityId: `${plan.sessionId}:r${round + 1}:a${index + 1}`,
        type: entry.type,
        round: round + 1,
        recipeIndex: index,
        topicId,
        bankId,
        blockSize: entry.blockSize,
        bundleId,
        bundleRole: entry.bundleRole,
        sequenceGroup: entry.sequenceGroup
      });
    });

    const orderedGroups = plan.strategy === "adaptive"
      ? reorderGroups(groups, masteryScores, `${plan.seed}:round:${round + 1}`)
      : groups;
    for (const group of orderedGroups) queue.push(...group.items);
  }

  return deepFreeze(queue);
}

export function createStudySessionState(plan: StudyPlan, queue: readonly StudyQueueItem[] = materializeStudyQueue(plan), now = Date.now()): StudySessionState {
  if (!Array.isArray(queue) || queue.length === 0) {
    throw new TypeError("A Study session requires a non-empty materialized queue.");
  }
  const frozenQueue = deepFreeze(queue.map(item => ({ ...item })));
  return {
    version: STUDY_SESSION_VERSION,
    plan,
    queue: frozenQueue,
    cursor: 0,
    currentActivityState: null,
    presentedActivityId: null,
    preparationFailures: {},
    outcomes: [],
    status: "active",
    endReason: null,
    testDeadlineAt: plan.testTimeLimitSeconds > 0 ? now + plan.testTimeLimitSeconds * 1000 : null,
    timedOutActivityId: null,
    createdAt: now,
    updatedAt: now,
    pausedAt: null,
    endedAt: null
  };
}

export function getCurrentStudyActivity(state: StudySessionState): StudyQueueItem | null {
  if (!state || state.status !== "active") return null;
  return state.queue[state.cursor] || null;
}

export function recordStudyPreparationFailure(state: StudySessionState, activityId: string, now = Date.now()): StudyTransitionResult {
  if (!state || state.status !== "active") return { success: false, reason: "session_not_active", state };
  const current = state.queue[state.cursor];
  if (!current || current.activityId !== activityId) return { success: false, reason: "activity_not_current", state };
  if (state.presentedActivityId === activityId) return { success: false, reason: "activity_already_presented", state };
  const failures = state.preparationFailures || {};
  const count = Number(failures[activityId]) || 0;
  if (count >= STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT) {
    return { success: false, reason: "retry_limit_reached", state };
  }
  return {
    success: true,
    state: {
      ...state,
      preparationFailures: { ...failures, [activityId]: count + 1 },
      updatedAt: now
    }
  };
}

export function markStudyActivityPresented(state: StudySessionState, activityId: string, now = Date.now()): StudyTransitionResult {
  if (!state || state.status !== "active") return { success: false, reason: "session_not_active", state };
  const current = state.queue[state.cursor];
  if (!current || current.activityId !== activityId) return { success: false, reason: "activity_not_current", state };
  if (state.presentedActivityId === activityId) return { success: true, state };
  const preparationFailures = { ...(state.preparationFailures || {}) };
  delete preparationFailures[activityId];
  return {
    success: true,
    state: { ...state, presentedActivityId: activityId, preparationFailures, updatedAt: now }
  };
}

export function checkpointStudyActivity(state: StudySessionState, snapshot: unknown, now = Date.now()): StudyTransitionResult {
  if (!state || state.status !== "active") {
    return { success: false, reason: "session_not_active", state };
  }
  const current = state.queue[state.cursor] || null;
  if (!current) return { success: false, reason: "queue_exhausted", state };
  if (state.plan.questionQuota !== undefined &&
      (!isRecord(snapshot) || snapshot.activityId !== current.activityId)) {
    return { success: false, reason: "activity_mismatch", state };
  }
  return {
    success: true,
    state: { ...state, currentActivityState: snapshot ?? null, updatedAt: now }
  };
}

export function pauseStudySession(state: StudySessionState, now = Date.now()): StudyTransitionResult {
  if (!state || state.status !== "active") return { success: false, reason: "session_not_active", state };
  return {
    success: true,
    state: { ...state, status: "paused", pausedAt: now, updatedAt: now }
  };
}

export function resumeStudySession(state: StudySessionState, now = Date.now()): StudyTransitionResult {
  if (!state || state.status !== "paused") return { success: false, reason: "session_not_paused", state };
  return {
    success: true,
    state: { ...state, status: "active", pausedAt: null, updatedAt: now }
  };
}

export function completeStudyActivity(state: StudySessionState, result: StudyActivityResult, now = Date.now()): StudyTransitionResult {
  if (!state || !result || !["completed", "skipped", "abandoned"].includes(result.status)) {
    return { success: false, reason: "invalid_result", state };
  }
  if (state.outcomes.some(outcome => outcome.activityId === result.activityId)) {
    return { success: true, duplicate: true, state };
  }
  if (state.status !== "active") {
    return { success: false, reason: "session_not_active", state };
  }
  const current = state.queue[state.cursor];
  if (!current) return { success: false, reason: "queue_exhausted", state };
  if (result.activityId !== current.activityId || result.type !== current.type) {
    return { success: false, reason: "activity_mismatch", state };
  }
  if (state.plan.questionQuota !== undefined && state.presentedActivityId !== current.activityId) {
    return { success: false, reason: "activity_not_presented", state };
  }

  const normalized = {
    ...result,
    activityId: current.activityId,
    type: current.type,
    completedAt: typeof result.completedAt === "number" && Number.isFinite(result.completedAt) ? result.completedAt : now
  };
  const cursor = state.cursor + 1;
  const finished = cursor >= state.queue.length;
  return {
    success: true,
    duplicate: false,
    state: {
      ...state,
      cursor,
      currentActivityState: null,
      presentedActivityId: null,
      outcomes: [...state.outcomes, normalized],
      status: finished ? "ended" : state.status,
      endReason: finished ? "completed" : state.endReason,
      endedAt: finished ? now : null,
      updatedAt: now
    }
  };
}

export function finishStudySession(state: StudySessionState, now = Date.now(), reason: "finished-early" | "test-timeout" = "finished-early"): StudyTransitionResult {
  if (!state || state.status === "ended") return { success: false, reason: "session_already_ended", state };
  if (!["finished-early", "test-timeout"].includes(reason)) return { success: false, reason: "invalid_end_reason", state };
  if (reason === "test-timeout" &&
      (typeof state.testDeadlineAt !== "number" || !Number.isFinite(state.testDeadlineAt) || now < state.testDeadlineAt)) {
    return { success: false, reason: "test_deadline_not_reached", state };
  }
  const current = state.queue[state.cursor] || null;
  return {
    success: true,
    state: {
      ...state,
      status: "ended",
      endReason: reason,
      timedOutActivityId: reason === "test-timeout" && state.presentedActivityId === current?.activityId
        ? current.activityId
        : null,
      endedAt: now,
      updatedAt: now
    }
  };
}

export function restoreStudySession(state: unknown): StudyRestoreResult {
  if (!validateStudySessionState(state)) return { success: false, reason: "invalid_session" };
  const legacyLaunchMode = state.plan.launchMode ??
    (state.plan.testTimeLimitSeconds > 0 ? "test" : "study");
  const migratedPlan = {
    ...state.plan,
    testTimeLimitSeconds: state.plan.testTimeLimitSeconds ?? 0,
    ...(state.plan.questionQuota === undefined ? {} : {
      realizableQuestionQuota: state.plan.realizableQuestionQuota ?? (
        state.plan.recipe.every(entry => entry.type === "mcq")
          ? Math.min(state.plan.questionQuota, state.plan.mcqQuestions?.length ?? 0)
          : state.plan.questionQuota
      )
    }),
    launchMode: legacyLaunchMode
  };
  const restored: StudySessionState = {
    ...state,
    preparationFailures: state.preparationFailures ?? {},
    plan: deepFreeze(migratedPlan),
    queue: deepFreeze(state.queue.map(item => ({ ...item }))),
    status: state.status === "ended" ? "ended" : "paused",
    endedAt: state.endedAt ?? null,
    pausedAt: state.status === "ended" ? state.pausedAt : (state.pausedAt ?? Date.now())
  };
  return { success: true, state: restored };
}

function validateMaterializedQueue(plan: StudyPlan, queue: unknown): queue is StudyQueueItem[] {
  if (plan.questionQuota !== undefined) {
    const expected = materializeQuestionQuotaQueue(plan);
    return JSON.stringify(queue) === JSON.stringify(expected);
  }
  const expectedLength = plan.recipe.length * plan.rounds;
  if (!Array.isArray(queue) || queue.length !== expectedLength) return false;
  const items = queue as StudyQueueItem[];

  const activityIds = new Set<string>();
  const recipeSlots = new Set<string>();
  const bundleTopics = new Map<string, string | null>();
  const groupMembers = new Map<string, number[]>();
  plan.recipe.forEach((entry, index) => {
    const key = recipeGroupKey(entry, index);
    const members = groupMembers.get(key) ?? [];
    members.push(index);
    groupMembers.set(key, members);
  });

  let activeBlockKey: string | null = null;
  let activeGroupKey: string | null = null;
  let activeBlockIndices: number[] = [];
  const closedBlocks = new Set();
  let lastRound = 0;
  const closeBlock = () => {
    if (activeBlockKey === null) return true;
    if (activeGroupKey === null) return false;
    const expectedIndices = groupMembers.get(activeGroupKey) ?? [];
    if (activeBlockIndices.length !== expectedIndices.length ||
        activeBlockIndices.some((value, index) => value !== expectedIndices[index])) return false;
    closedBlocks.add(activeBlockKey);
    return true;
  };

  for (const [position, item] of items.entries()) {
    if (!item || typeof item.activityId !== "string" || activityIds.has(item.activityId) ||
        !STUDY_ACTIVITY_TYPES.includes(item.type) ||
        !Number.isSafeInteger(item.round) || item.round < 1 || item.round > plan.rounds ||
        item.round < lastRound ||
        !Number.isSafeInteger(item.recipeIndex) || item.recipeIndex < 0 ||
        item.recipeIndex >= plan.recipe.length) return false;

    const recipeEntry = plan.recipe[item.recipeIndex];
    if (!recipeEntry) return false;
    if (recipeEntry.type !== item.type ||
        item.activityId !== `${plan.sessionId}:r${item.round}:a${item.recipeIndex + 1}` ||
        item.blockSize !== recipeEntry.blockSize ||
        item.bundleRole !== recipeEntry.bundleRole ||
        item.sequenceGroup !== recipeEntry.sequenceGroup) return false;

    const expectedBundleId = recipeEntry.bundle && ["problem", "equation-selection"].includes(item.type)
      ? `${plan.sessionId}:round:${item.round}:bundle:${recipeEntry.bundle}`
      : null;
    if (item.bundleId !== expectedBundleId) return false;

    if (plan.strategy === "fixed") {
      const expectedRound = Math.floor(position / plan.recipe.length) + 1;
      const expectedRecipeIndex = position % plan.recipe.length;
      if (item.round !== expectedRound || item.recipeIndex !== expectedRecipeIndex) return false;
    }

    const slot = `${item.round}:${item.recipeIndex}`;
    if (recipeSlots.has(slot)) return false;

    if (item.type === "mcq") {
      if ((item.bankId !== null && !plan.scope.mcqBankIds.includes(item.bankId)) ||
          item.topicId !== null) return false;
    } else if (item.type === "problem" || item.type === "equation-selection") {
      if (typeof item.topicId !== "string" || !plan.scope.topicIds.includes(item.topicId) || item.bankId !== null ||
          (recipeEntry.topicId && item.topicId !== recipeEntry.topicId)) return false;
    } else if (item.type === "unit-conversion") {
      if (item.topicId !== null || item.bankId !== null) return false;
    }

    if (item.bundleId) {
      if (bundleTopics.has(item.bundleId) && bundleTopics.get(item.bundleId) !== item.topicId) return false;
      bundleTopics.set(item.bundleId, item.topicId);
    }

    const groupKey = recipeGroupKey(recipeEntry, item.recipeIndex);
    const blockKey = `${item.round}:${groupKey}`;
    if (blockKey !== activeBlockKey) {
      if (!closeBlock() || closedBlocks.has(blockKey)) return false;
      activeBlockKey = blockKey;
      activeGroupKey = groupKey;
      activeBlockIndices = [];
    }
    activeBlockIndices.push(item.recipeIndex);

    if (item.round > lastRound) lastRound = item.round;
    activityIds.add(item.activityId);
    recipeSlots.add(slot);
  }

  return closeBlock() && recipeSlots.size === expectedLength;
}

export function validateStudySessionState(state: unknown): state is StudySessionState {
  if (!isRecord(state)) return false;
  const candidate = state as unknown as StudySessionState;
  if (candidate.version !== STUDY_SESSION_VERSION ||
      !validateStudyPlan(candidate.plan) ||
      !validateMaterializedQueue(candidate.plan, candidate.queue) ||
      !Number.isSafeInteger(candidate.cursor) || candidate.cursor < 0 || candidate.cursor > candidate.queue.length ||
      !Array.isArray(candidate.outcomes) ||
      !["active", "paused", "ended"].includes(candidate.status) ||
      candidate.outcomes.length !== candidate.cursor) return false;

  if (candidate.status === "active" && candidate.cursor >= candidate.queue.length) return false;
  if (candidate.status === "ended" &&
      (candidate.endReason === null || !["completed", "finished-early", "test-timeout"].includes(candidate.endReason))) return false;
  if (candidate.status !== "ended" && candidate.endReason !== null) return false;
  if (!Number.isFinite(candidate.createdAt) || !Number.isFinite(candidate.updatedAt)) return false;
  if (candidate.pausedAt !== undefined && candidate.pausedAt !== null && !Number.isFinite(candidate.pausedAt)) return false;
  if (candidate.endedAt !== undefined && candidate.endedAt !== null && !Number.isFinite(candidate.endedAt)) return false;
  if (candidate.status === "active" && candidate.pausedAt != null) return false;
  if (candidate.status === "ended" && !Number.isFinite(candidate.endedAt)) return false;
  if (candidate.status !== "ended" && candidate.endedAt != null) return false;
  if (candidate.testDeadlineAt !== undefined && candidate.testDeadlineAt !== null && !Number.isFinite(candidate.testDeadlineAt)) return false;
  const launchMode = candidate.plan.launchMode ?? (candidate.plan.testTimeLimitSeconds > 0 ? "test" : "study");
  const expectedTestDeadline = launchMode === "test" && candidate.plan.testTimeLimitSeconds > 0
    ? candidate.createdAt + candidate.plan.testTimeLimitSeconds * 1000
    : null;
  if (expectedTestDeadline === null
    ? candidate.testDeadlineAt != null
    : candidate.testDeadlineAt !== expectedTestDeadline) return false;
  if (candidate.presentedActivityId !== undefined && candidate.presentedActivityId !== null &&
      candidate.presentedActivityId !== candidate.queue[candidate.cursor]?.activityId) return false;
  const preparationFailures = candidate.preparationFailures ?? {};
  if (!preparationFailures || typeof preparationFailures !== "object" || Array.isArray(preparationFailures) ||
      Object.entries(preparationFailures).some(([activityId, count]) =>
        !candidate.queue.some(item => item.activityId === activityId) ||
        !Number.isSafeInteger(count) || count < 1 || count > STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT
      )) return false;
  if (candidate.endReason === "test-timeout" &&
      (!Number.isFinite(candidate.testDeadlineAt) ||
        candidate.timedOutActivityId !== (candidate.presentedActivityId || null))) return false;
  if (candidate.endReason !== "test-timeout" && candidate.timedOutActivityId != null) return false;

  return candidate.outcomes.every((outcome, index) =>
    outcome && Number.isFinite(outcome.completedAt) &&
    outcome.activityId === candidate.queue[index]?.activityId &&
    outcome.type === candidate.queue[index]?.type &&
    ["completed", "skipped", "abandoned"].includes(outcome.status)
  );
}

export function saveStudySession(state: StudySessionState, storage: StudyStorage = globalThis.localStorage): StudyStorageResult {
  if (!validateStudySessionState(state)) {
    return { success: false, reason: "invalid_session" };
  }
  try {
    storage.setItem(STUDY_SESSION_STORAGE_KEY, JSON.stringify(state));
    return { success: true };
  } catch (error) {
    return { success: false, reason: "storage_write_failed", error };
  }
}

export function loadStudySession(storage: StudyStorage = globalThis.localStorage): StudyRestoreResult | StudyStorageResult {
  try {
    const raw = storage.getItem(STUDY_SESSION_STORAGE_KEY);
    if (!raw) return { success: false, reason: "no_session" };
    const parsed = JSON.parse(raw);
    return restoreStudySession(parsed);
  } catch (error) {
    return { success: false, reason: "storage_read_failed", error };
  }
}

export function clearStudySession(storage: StudyStorage = globalThis.localStorage): StudyStorageResult {
  try {
    storage.removeItem(STUDY_SESSION_STORAGE_KEY);
    return { success: true };
  } catch (error) {
    return { success: false, reason: "storage_clear_failed", error };
  }
}
