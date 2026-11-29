/**
 * src/mastery/engine.js
 * Mastery Engine: Decay curves, attempt history, and graph ancestry propagation.
 * isCommonEq is the single source of the eq_base_* prefix convention.
 */

import { tokenizeExpr } from "../cas/ast.js";
import {
  phi, fib, snapToFibonacci, MAX_HISTORY,
  MASTERY_PRIOR_MEAN, MASTERY_PRIOR_STRENGTH
} from "./constants.js";
import {
  getTopicTick,
  incrementTopicTick,
  readMasteryStore,
  writeMasteryStore,
  serializeMasteryPayload,
  parseMasteryPayload,
  migrateMasteryClockModel
} from "./storage.js";

let masteryState = {};

/**
 * Returns the hierarchical ancestor path for a topic:
 * [topic.id, topic.category, topic.subject]
 */
export function getTopicAncestors(topic) {
  if (!topic) return [];
  const t = typeof topic === "string" ? { id: topic } : topic;
  const categoryPath = Array.isArray(t.categoryPath) && t.categoryPath.length
    ? t.categoryPath
    : (t.category ? [t.category] : []);
  const list = [t.id, ...categoryPath.slice().reverse(), t.subject]
    .filter(k => typeof k === "string" && k.trim().length > 0);
  return [...new Set(list)];
}

/** Single source of the shared-material prefix convention. */
export function isCommonEq(eq) {
  return !!eq && typeof eq.id === "string" && eq.id.startsWith("eq_base_");
}

export function loadMastery() {
  migrateMasteryClockModel();
  masteryState = readMasteryStore();
  return masteryState;
}

export function saveMastery() {
  writeMasteryStore(masteryState);
}

export function exportMasteryJSON() {
  return serializeMasteryPayload(masteryState);
}

export function importMasteryJSON(jsonStr) {
  const res = parseMasteryPayload(jsonStr);
  if (res.success) {
    masteryState = res.newState;
    saveMastery();
    return { success: true };
  }
  return res;
}

function equationTokenCount(equation) {
  const source = equation?.baseFormula || equation?.canonicalTex || "";
  return tokenizeExpr(source).length;
}

export function calculateTopicLambda(topic) {
  if (!topic || !Array.isArray(topic.equations || topic.relations) || (topic.equations || topic.relations).length === 0) {
    return phi(-7);
  }

  const equations = (topic.equations || topic.relations).filter(equation => equation.mastery !== false);
  const commonRels = equations.filter(isCommonEq);
  const uniqueRels = equations.filter(equation => !isCommonEq(equation));

  const tokensCommon = commonRels.reduce((acc, equation) => acc + equationTokenCount(equation), 0);
  const tokensUnique = uniqueRels.reduce((acc, equation) => acc + equationTokenCount(equation), 0);

  const halfLife = (tokensUnique / Math.E) + (tokensCommon / (Math.E * phi(1)));
  const safeHalfLife = Math.max(fib(8), halfLife);

  return Math.LN2 / safeHalfLife;
}

/**
 * Returns calibrated, direct evidence for one mastery key.
 * Topic/category/subject labels are organizational metadata, not evidence that
 * an unattempted equation has been learned. Equivalent formula variants share
 * evidence only when their explicit masteryId resolves to the same key.
 */
export function getMasteryDetails(eq, topic = null) {
  const key = typeof eq === "string" ? eq : (eq?.masteryId || eq?.id);
  if (!key) {
    return {
      key: null, hasAttempts: false, attempts: 0, successes: 0, failures: 0,
      confidence: 0, observedMastery: null, score: 0
    };
  }

  const h = masteryState[key];
  const history = h && Array.isArray(h.attempts) ? h.attempts : [];
  if (history.length === 0) {
    return {
      key, hasAttempts: false, attempts: 0, successes: 0, failures: 0,
      confidence: 0, observedMastery: null, score: 0
    };
  }

  const tokens = typeof eq === "object" ? equationTokenCount(eq) : 0;
  const windowSize = snapToFibonacci(Math.max(1, tokens / Math.E));
  const recent = history.slice(-windowSize);

  // Weight only observed attempts. Missing history is uncertainty, not failure.
  let weightSum = 0;
  let successWeight = 0;
  for (let i = 0; i < recent.length; i++) {
    const weight = phi(-(recent.length - 1 - i));
    weightSum += weight;
    if (recent[i]) successWeight += weight;
  }

  const observedMastery = weightSum > 0 ? successWeight / weightSum : MASTERY_PRIOR_MEAN;
  const confidence = history.length / (history.length + MASTERY_PRIOR_STRENGTH);
  const baseMastery = MASTERY_PRIOR_MEAN + confidence * (observedMastery - MASTERY_PRIOR_MEAN);

  const isCommon = key.startsWith("eq_base_");
  const topicId = typeof topic === "string" ? topic : topic?.id;
  const scopeKey = isCommon ? "common" : (topicId || "common");
  const currentTick = getTopicTick(scopeKey);
  const lastTick = typeof h.lastTick === "number" ? h.lastTick : currentTick;
  const deltaTicks = Math.max(0, currentTick - lastTick);
  const lambdaTopic = topic && typeof topic === "object" ? calculateTopicLambda(topic) : phi(-7);
  const decayMultiplier = Math.exp(-lambdaTopic * deltaTicks);
  const successes = history.filter(Boolean).length;

  return {
    key,
    hasAttempts: true,
    attempts: history.length,
    successes,
    failures: history.length - successes,
    recentAttempts: recent.length,
    confidence,
    observedMastery,
    decayMultiplier,
    score: baseMastery * decayMultiplier
  };
}

/**
 * Numeric mastery contract used by problem generation and the graph solver.
 * The displayed score is confidence-adjusted; unseen records remain 0 for
 * adaptive problem selection but are presented as "not yet assessed" in the UI.
 */
export function getDecayedMastery(eq, topic = null, options = {}) {
  const details = getMasteryDetails(eq, topic);
  return options?.details ? details : details.score;
}

/**
 * Advances the topic and shared decay clocks once, on the first real learner
 * interaction with this generated problem. Merely generating, restoring, or
 * skipping a problem is not evidence of elapsed practice.
 */
export function advanceProblemClock(problem, topicId = null) {
  if (!problem || typeof problem !== "object" || problem._masteryClockAdvanced === true) {
    return false;
  }

  const topicKey = typeof topicId === "string" ? topicId : topicId?.id;
  const scopeKey = topicKey || problem.topicId || "common";
  if (scopeKey !== "common") incrementTopicTick(scopeKey);
  incrementTopicTick("common");
  problem._masteryClockAdvanced = true;
  return true;
}

function recordSingleKey(key, success, scopeKey) {
  const currentTick = getTopicTick(scopeKey);
  if (!masteryState[key]) {
    masteryState[key] = { attempts: [], lastTick: currentTick };
  }
  masteryState[key].attempts.push(!!success);
  if (masteryState[key].attempts.length > MAX_HISTORY) {
    masteryState[key].attempts.shift();
  }
  masteryState[key].lastTick = currentTick;
}

/**
 * Records direct evidence for one formula/concept key. Topic hierarchy is
 * summarized separately; prerequisite transfer is handled only by the
 * explicit reinforceAncestors/penalizeAncestors solution-graph functions.
 */
export function recordAttempt(target, success, topicId = null) {
  const key = typeof target === "string" ? target : (target?.masteryId || target?.eqId || target?.id);
  if (!key) return;

  const isCommon = key.startsWith("eq_base_");
  const topicKey = typeof topicId === "string" ? topicId : topicId?.id;
  const scopeKey = isCommon ? "common" : (topicKey || "common");

  // One answer updates only the formula/concept actually exercised. Shared
  // topic summaries are calculated from evidence; they are never synthetic records.
  recordSingleKey(key, success, scopeKey);
  saveMastery();
}

export function penalizeAncestors(ancestorEqIds = [], topicId = null) {
  const topicObj = typeof topicId === "string" ? { id: topicId } : topicId;
  ancestorEqIds.forEach(eqId => {
    const isCommon = isCommonEq({ id: eqId });
    const scopeKey = isCommon ? "common" : (topicObj?.id || "common");
    const currentTick = getTopicTick(scopeKey);

    if (!masteryState[eqId]) {
      masteryState[eqId] = { attempts: [], lastTick: currentTick };
    }

    // Dampened ancestral penalty: failure on child DAG node reduces confidence
    masteryState[eqId].attempts.push(false);
    if (masteryState[eqId].attempts.length > MAX_HISTORY) {
      masteryState[eqId].attempts.shift();
    }
    masteryState[eqId].lastTick = currentTick;

  });
  saveMastery();
}

export function reinforceAncestors(ancestorEqIds = [], topicId = null) {
  const topicObj = typeof topicId === "string" ? { id: topicId } : topicId;
  ancestorEqIds.forEach(eqId => {
    const isCommon = isCommonEq({ id: eqId });
    const scopeKey = isCommon ? "common" : (topicObj?.id || "common");
    const currentTick = getTopicTick(scopeKey);

    if (masteryState[eqId]) {
      masteryState[eqId].lastTick = currentTick;
      // Successful synthesis through a child node reinforces prerequisite retention
      masteryState[eqId].attempts.push(true);
      if (masteryState[eqId].attempts.length > MAX_HISTORY) {
        masteryState[eqId].attempts.shift();
      }
    }
  });
  saveMastery();
}
