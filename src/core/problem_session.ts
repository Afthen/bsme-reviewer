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

type DataRecord = Record<string, unknown>;

interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

interface MeasurementProblem extends DataRecord {
    _measurementProblemId?: string;
}

interface MeasurementStep extends DataRecord {
    stepIdx?: number | string;
}

interface ProblemSessionProblem extends DataRecord {
    topicId: string;
    statement: string;
    solution: unknown[];
    equations: unknown[];
    solverRelations: unknown[];
    system: DataRecord;
    solutionSteps?: unknown[];
    _measurementProblemId?: string;
}

interface LoadedProblemSession {
    topicId: string;
    problem: DataRecord;
}

interface TopicReference {
    id: string;
}

export function ensureProblemMeasurementId(problem: MeasurementProblem): string {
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

export function createProblemMeasurementEventId(
    problem: MeasurementProblem,
    step: MeasurementStep,
    stepIndex: number,
    source: string,
    fingerprint?: unknown
): string {
    if (!step || typeof source !== "string" || !source.trim()) {
        throw new TypeError("A step and measurement source are required.");
    }
    const problemId = ensureProblemMeasurementId(problem);
    const identity = measurementFingerprintToken(JSON.stringify([source, fingerprint ?? source]));
    return `${problemId}:step:${step.stepIdx ?? stepIndex}:${identity}`;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
    if (storage) return storage;
    try {
        return typeof localStorage === "undefined" ? null : localStorage;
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
    if (value && (value as DataRecord)[SET_TAG] === "Set" && Array.isArray((value as DataRecord).values)) {
        return new Set((value as DataRecord).values as unknown[]);
    }
    return value;
}

function migrateProblemSession(session: DataRecord | null | undefined): DataRecord | null | undefined {
    if (session?.version !== LEGACY_SESSION_VERSION) return session;
    const problem = session.problem as DataRecord | null | undefined;
    if (!problem || typeof problem !== "object" || Array.isArray(problem)) return session;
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

function isValidProblemSession(session: DataRecord | null | undefined): session is DataRecord & {
    version: number;
    topicId: string;
    problem: DataRecord;
} {
    const problem = session?.problem as DataRecord | null | undefined;
    return !!(session?.version === SESSION_VERSION &&
        typeof session.topicId === "string" &&
        session.topicId.length > 0 &&
        problem &&
        problem.topicId === session.topicId &&
        typeof problem.statement === "string" &&
        Array.isArray(problem.solution) &&
        Array.isArray(problem.equations) &&
        Array.isArray(problem.solverRelations) &&
        problem.system &&
        typeof problem.system === "object");
}

export function saveProblemSession(
    topicId: string,
    problem: ProblemSessionProblem,
    storage?: StorageLike | null,
    storageKey = PROBLEM_SESSION_STORAGE_KEY
): boolean {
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

export function loadProblemSession(
    storage?: StorageLike | null,
    storageKey = PROBLEM_SESSION_STORAGE_KEY
): LoadedProblemSession | null {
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

export function restoreProblemSession(
    topics: readonly TopicReference[] | null | undefined,
    selectedTopicIds: readonly string[] | null | undefined,
    storage?: StorageLike | null,
    storageKey = PROBLEM_SESSION_STORAGE_KEY
): { topic: TopicReference; problem: DataRecord } | null {
    const session = loadProblemSession(storage, storageKey);
    if (!session || !Array.isArray(selectedTopicIds) || !selectedTopicIds.includes(session.topicId)) {
        return null;
    }
    const topic = Array.isArray(topics) ? topics.find(item => item?.id === session.topicId) : null;
    return topic ? { topic, problem: session.problem } : null;
}

export function clearProblemSession(
    storage?: StorageLike | null,
    storageKey = PROBLEM_SESSION_STORAGE_KEY
): boolean {
    const target = resolveStorage(storage);
    if (!target || typeof storageKey !== "string" || !storageKey.trim()) return false;
    try {
        target.removeItem(storageKey);
        return true;
    } catch {
        return false;
    }
}
