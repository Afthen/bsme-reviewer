/**
 * Persist and restore the active generated engineering problem.
 * The problem graph is plain data except for Set-valued fields used by
 * scientific-notation and prerequisite-feedback tracking.
 */

export const PROBLEM_SESSION_STORAGE_KEY = "bsme.currentProblemSession";
const SESSION_VERSION = 2;
const SET_TAG = "__bsmeProblemSessionType";

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function sessionReplacer(key, value) {
  if (key === "openedBy") return undefined;
  if (value instanceof Set) {
    return { [SET_TAG]: "Set", values: [...value] };
  }
  return value;
}

function sessionReviver(_key, value) {
  if (value && value[SET_TAG] === "Set" && Array.isArray(value.values)) {
    return new Set(value.values);
  }
  return value;
}

function isValidProblemSession(session) {
  const problem = session?.problem;
  return session?.version === SESSION_VERSION &&
    typeof session.topicId === "string" &&
    session.topicId.length > 0 &&
    problem &&
    problem.topicId === session.topicId &&
    typeof problem.statement === "string" &&
    Array.isArray(problem.solution) &&
    Array.isArray(problem.equations) &&
    Array.isArray(problem.solverRelations) &&
    problem.system &&
    typeof problem.system === "object";
}

export function saveProblemSession(topicId, problem, storage) {
  const target = resolveStorage(storage);
  if (!target || typeof topicId !== "string" || !topicId || !problem || problem.topicId !== topicId) {
    return false;
  }

  try {
    target.setItem(PROBLEM_SESSION_STORAGE_KEY, JSON.stringify({
      version: SESSION_VERSION,
      topicId,
      problem
    }, sessionReplacer));
    return true;
  } catch {
    return false;
  }
}

export function loadProblemSession(storage) {
  const target = resolveStorage(storage);
  if (!target) return null;

  try {
    const raw = target.getItem(PROBLEM_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw, sessionReviver);
    if (!isValidProblemSession(session)) return null;

    // These fields alias the same solution array in freshly generated problems.
    // Restore that identity after JSON has materialized the two properties.
    if (Array.isArray(session.problem.solutionSteps)) {
      session.problem.solutionSteps = session.problem.solution;
    }
    return { topicId: session.topicId, problem: session.problem };
  } catch {
    return null;
  }
}

export function restoreProblemSession(topics, selectedTopicIds, storage) {
  const session = loadProblemSession(storage);
  if (!session || !Array.isArray(selectedTopicIds) || !selectedTopicIds.includes(session.topicId)) {
    return null;
  }
  const topic = Array.isArray(topics) ? topics.find(item => item?.id === session.topicId) : null;
  return topic ? { topic, problem: session.problem } : null;
}

export function clearProblemSession(storage) {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.removeItem(PROBLEM_SESSION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
