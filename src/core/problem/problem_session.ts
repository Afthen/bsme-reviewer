import type {
    GeneratedProblem,
    ProblemMeasurementTarget,
    ProblemSession,
    ProblemStorageLike,
    PersistedProblem,
    ProblemStep,
    ProblemTopic
} from "./problem_types.js";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
  * Persist and restore the active generated engineering problem.
  * The problem graph is plain data except for Set-valued fields used by
  * scientific-notation and prerequisite-feedback tracking.
  */

export const PROBLEM_SESSION_STORAGE_KEY = "bsme.currentProblemSession";
export const STUDY_PROBLEM_SESSION_STORAGE_KEY = "bsme.studyProblemSession";
const LEGACY_SESSION_VERSION = 2;
const SESSION_VERSION = 3;
const SET_TAG = "__bsmeProblemSessionType";

export function ensureProblemMeasurementId(problem: ProblemMeasurementTarget | null | undefined): string {
    if (!problem || typeof problem !== "object") {
        throw new TypeError("A problem object is required for measurement identity.");
    }
    if (!problem._measurementProblemId) {
        const random = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
        problem._measurementProblemId = `problem-${random}`;
    }
    return problem._measurementProblemId;
}

function measurementFingerprintToken(value: unknown): string {
    const text = String(value ?? "");
    const mask = 0xffffffffffffffffn;
    let hash = 0xcbf29ce484222325n;
    for (let index = 0; index < text.length; index++) {
        hash ^= BigInt(text.charCodeAt(index));
        hash = (hash * 0x100000001b3n) & mask;
    }
    return `${hash.toString(36)}-${text.length.toString(36)}`;
}

export function createProblemMeasurementEventId(problem: ProblemMeasurementTarget, step: ProblemStep, stepIndex: number, source: string, fingerprint?: unknown): string {
    if (!step || typeof source !== "string" || !source.trim()) {
        throw new TypeError("A step and measurement source are required.");
    }
    const problemId = ensureProblemMeasurementId(problem);
    const identity = measurementFingerprintToken(JSON.stringify([source, fingerprint ?? source]));
    return `${problemId}:step:${step.stepIdx ?? stepIndex}:${identity}`;
}

function resolveStorage(storage: ProblemStorageLike | null | undefined): ProblemStorageLike | null {
    if (storage) return storage;
    try {
        return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
    } catch {
        return null;
    }
}

function sessionReplacer(key: string, value: unknown): unknown {
    if (key === "openedBy") return undefined;
    if (value instanceof Set) {
        return { [SET_TAG]: "Set", values: [...value] };
    }
    return value;
}

function sessionReviver(_key: string, value: unknown): unknown {
    if (isRecord(value) && value[SET_TAG] === "Set" && Array.isArray(value.values)) {
        return new Set(value.values);
    }
    return value;
}

function migrateProblemSession(session: unknown): unknown {
    if (!isRecord(session) || session.version !== LEGACY_SESSION_VERSION) return session;
    const problem = session.problem;
    if (!isRecord(problem)) return session;
    if (Object.prototype.hasOwnProperty.call(problem, "spatialModel")) {
        if (Object.prototype.hasOwnProperty.call(problem, "spatialView")) return session;
        problem.spatialView = problem.spatialModel
            ? { kind: "legacy-model", model: problem.spatialModel }
            : null;
        delete problem.spatialModel;
    } else if (!Object.prototype.hasOwnProperty.call(problem, "spatialView")) {
        problem.spatialView = null;
    }
    session.version = SESSION_VERSION;
    return session;
}

function isValidProblemSession(session: unknown): session is ProblemSession {
    if (!isRecord(session)) return false;
    const problem = session.problem;
    return session.version === SESSION_VERSION &&
        typeof session.topicId === "string" &&
        session.topicId.length > 0 &&
        isRecord(problem) &&
        problem.topicId === session.topicId &&
        typeof problem.statement === "string" &&
        Array.isArray(problem.solution) &&
        Array.isArray(problem.equations) &&
        Array.isArray(problem.solverRelations) &&
        isRecord(problem.system);
}

export function saveProblemSession(topicId: string, problem: GeneratedProblem, storage?: ProblemStorageLike | null, storageKey = PROBLEM_SESSION_STORAGE_KEY): boolean {
    const target = resolveStorage(storage);
    if (!target || typeof storageKey !== "string" || !storageKey.trim() ||
            typeof topicId !== "string" || !topicId || !problem || problem.topicId !== topicId) {
        return false;
    }

    try {
        target.setItem(storageKey, JSON.stringify({
            version: SESSION_VERSION,
            topicId,
            problem
        }, sessionReplacer));
        return true;
    } catch {
        return false;
    }
}

export function loadProblemSession(storage: ProblemStorageLike | null | undefined, storageKey = PROBLEM_SESSION_STORAGE_KEY): { topicId: string; problem: PersistedProblem } | null {
    const target = resolveStorage(storage);
    if (!target || typeof storageKey !== "string" || !storageKey.trim()) return null;

    try {
        const raw = target.getItem(storageKey);
        if (!raw) return null;
        const session = migrateProblemSession(JSON.parse(raw, sessionReviver));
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

export function restoreProblemSession(topics: readonly ProblemTopic[], selectedTopicIds: readonly string[], storage: ProblemStorageLike | null | undefined, storageKey = PROBLEM_SESSION_STORAGE_KEY): { topic: ProblemTopic; problem: PersistedProblem } | null {
    const session = loadProblemSession(storage, storageKey);
    if (!session || !Array.isArray(selectedTopicIds)) return null;

    const topic = Array.isArray(topics) ? topics.find(item => item?.id === session.topicId) : null;
    if (topic && selectedTopicIds.includes(session.topicId)) {
        return { topic, problem: session.problem };
    }

    // A cross-subject problem is restorable only while every source topic
    // remains selected. Its complete equation/schema snapshot is already
    // persisted in the problem, so a lightweight presentation topic is enough.
    const sourceTopicIds = Array.isArray(session.problem.sourceTopicIds)
        ? session.problem.sourceTopicIds.filter((id): id is string => typeof id === "string")
        : [];
    if (session.problem.crossSubject !== true || sourceTopicIds.length < 2 ||
        !sourceTopicIds.every(id => selectedTopicIds.includes(id))) {
        return null;
    }
    const sourceTopicTitles = Array.isArray(session.problem.sourceTopicTitles)
        ? session.problem.sourceTopicTitles.filter((title): title is string => typeof title === "string")
        : sourceTopicIds;
    return {
        topic: {
            id: session.topicId,
            title: sourceTopicTitles.join(" + "),
            subject: "Cross-subject engineering"
        } as ProblemTopic,
        problem: session.problem
    };
}

export function clearProblemSession(storage: ProblemStorageLike | null | undefined, storageKey = PROBLEM_SESSION_STORAGE_KEY): boolean {
    const target = resolveStorage(storage);
    if (!target || typeof storageKey !== "string" || !storageKey.trim()) return false;
    try {
        target.removeItem(storageKey);
        return true;
    } catch {
        return false;
    }
}
