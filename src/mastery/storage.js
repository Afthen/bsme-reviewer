function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
/**
 * src/mastery/storage.js
 * Persistence for discounted Beta evidence and one cumulative material-work clock.
 * MCQ mastery remains an independent store.
 */
export const STORAGE_KEY_MASTERY = "me_mastery_evidence_v4";
export const STORAGE_KEY_MASTERY_WORK = "me_mastery_work_v4";
export const STORAGE_KEY_MASTERY_REPLICAS = "me_mastery_replicas_v5";
export const STORAGE_KEY_MASTERY_VECTOR = "me_mastery_work_vector_v5";
export const STORAGE_KEY_MASTERY_DEVICE = "me_mastery_device_v5";
export const STORAGE_KEY_MCQ_REPLICAS = "me_mcq_replicas_v5";
export const STORAGE_KEY_MCQ_MASTERY = "me_mcq_mastery";
export const STORAGE_KEY_MCQ_PROJECTION_SIGNATURE = "me_mcq_projection_signature_v1";
export const STORAGE_KEY_UNIT_CONVERSION_REPLICAS = "me_unit_conversion_replicas_v1";
export const STORAGE_KEY_UNIT_CONVERSION_MASTERY = "me_unit_conversion_mastery_v1";
export const STORAGE_KEY_UNIT_CONVERSION_FLAGS = "me_unit_conversion_flags_v1";
export const STORAGE_KEY_LEGACY_MASTERY = "me_mastery_global";
export const STORAGE_KEY_LEGACY_MASTERY_MIGRATION = "me_mastery_legacy_v4_migrated";
const memFallback = new Map();
function getStorage() {
    if (typeof localStorage !== "undefined")
        return localStorage;
    return {
        getItem: (key) => memFallback.get(key) ?? null,
        setItem: (key, value) => { memFallback.set(key, String(value)); },
        removeItem: (key) => { memFallback.delete(key); },
        clear: () => { memFallback.clear(); }
    };
}
function readObject(key) {
    const raw = getStorage().getItem(key);
    if (!raw)
        return {};
    try {
        const parsed = JSON.parse(raw);
        return isRecord(parsed) ? parsed : {};
    }
    catch {
        return {};
    }
}
export function readMcqMasteryStore() {
    return readObject(STORAGE_KEY_MCQ_MASTERY);
}
export function writeMcqMasteryStore(mcqMastery) {
    const storage = getStorage();
    storage.setItem(STORAGE_KEY_MCQ_MASTERY, JSON.stringify(mcqMastery || {}));
    storage.removeItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
}
export function getMasteryDeviceId() {
    const storage = getStorage();
    let id = storage.getItem(STORAGE_KEY_MASTERY_DEVICE);
    if (!id || !/^[a-z0-9-]{12,100}$/i.test(id)) {
        const random = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
        id = `device-${random}`;
        storage.setItem(STORAGE_KEY_MASTERY_DEVICE, id);
    }
    return id;
}
const INVALID_MASTERY_REPLICA_MESSAGE = "Saved formula mastery history failed integrity validation. The original local data has been preserved. New formula attempts and normal mastery import/export are paused. Do not clear site data; keep this browser profile intact for recovery.";
const INVALID_WORK_VECTOR_MESSAGE = "Saved mastery work-vector data failed integrity validation. The original local data has been preserved; the work vector is being reconstructed from authoritative mastery records and import/export is paused.";
const INVALID_UNIT_CONVERSION_REPLICA_MESSAGE = "Saved unit-conversion event history failed integrity validation. The original local data has been preserved. New unit-conversion attempts and normal mastery import/export are paused. Do not clear site data; keep this browser profile intact for recovery.";
export function readMasteryReplicaSnapshot() {
    const raw = getStorage().getItem(STORAGE_KEY_MASTERY_REPLICAS);
    if (raw === null)
        return { status: "absent", replicas: {} };
    try {
        const value = JSON.parse(raw);
        if (!validateMasteryReplicas(value))
            return { status: "invalid", reason: INVALID_MASTERY_REPLICA_MESSAGE };
        return { status: "valid", replicas: value };
    }
    catch {
        return { status: "invalid", reason: INVALID_MASTERY_REPLICA_MESSAGE };
    }
}
export function getMasteryReplicaStorageIssue() {
    const snapshot = readMasteryReplicaSnapshot();
    return snapshot.status === "invalid" ? snapshot.reason : null;
}
export function readMasteryReplicas() {
    const snapshot = readMasteryReplicaSnapshot();
    if (snapshot.status === "invalid")
        throw new TypeError(snapshot.reason);
    return snapshot.replicas;
}
export function writeMasteryReplicas(value) {
    if (!validateMasteryReplicas(value))
        throw new TypeError("Invalid formula mastery replica snapshot.");
    getStorage().setItem(STORAGE_KEY_MASTERY_REPLICAS, JSON.stringify(value || {}));
}
export function readMasteryWorkVectorSnapshot() {
    const raw = getStorage().getItem(STORAGE_KEY_MASTERY_VECTOR);
    if (raw === null)
        return { status: "absent", vector: {} };
    try {
        const value = JSON.parse(raw);
        if (!validateWorkVector(value))
            return { status: "invalid", reason: INVALID_WORK_VECTOR_MESSAGE };
        return { status: "valid", vector: value };
    }
    catch {
        return { status: "invalid", reason: INVALID_WORK_VECTOR_MESSAGE };
    }
}
export function getMasteryWorkVectorStorageIssue() {
    const snapshot = readMasteryWorkVectorSnapshot();
    return snapshot.status === "invalid" ? snapshot.reason : null;
}
export function readMasteryWorkVector() {
    const snapshot = readMasteryWorkVectorSnapshot();
    if (snapshot.status === "invalid")
        throw new TypeError(snapshot.reason);
    return snapshot.vector;
}
export function writeMasteryWorkVector(value) {
    if (!validateWorkVector(value))
        throw new TypeError("Invalid mastery work vector.");
    getStorage().setItem(STORAGE_KEY_MASTERY_VECTOR, JSON.stringify(value || {}));
}
const INVALID_MCQ_REPLICA_SNAPSHOT_MESSAGE = "Saved MCQ event history failed integrity validation. The original local data has been preserved. New MCQ attempts and normal mastery import/export are paused. Do not clear site data; keep this browser profile intact for recovery.";
export function readMcqMasteryReplicaSnapshot() {
    const raw = getStorage().getItem(STORAGE_KEY_MCQ_REPLICAS);
    if (raw === null)
        return { status: "absent", replicas: {} };
    try {
        const value = JSON.parse(raw);
        if (!validateMcqReplicas(value)) {
            return { status: "invalid", reason: INVALID_MCQ_REPLICA_SNAPSHOT_MESSAGE };
        }
        return { status: "valid", replicas: value };
    }
    catch {
        return { status: "invalid", reason: INVALID_MCQ_REPLICA_SNAPSHOT_MESSAGE };
    }
}
export function getMcqMasteryReplicaStorageIssue() {
    const snapshot = readMcqMasteryReplicaSnapshot();
    return snapshot.status === "invalid" ? snapshot.reason : null;
}
export function readMcqMasteryReplicas() {
    const snapshot = readMcqMasteryReplicaSnapshot();
    if (snapshot.status === "invalid")
        throw new TypeError(snapshot.reason);
    return snapshot.replicas;
}
export function writeMcqMasteryReplicas(value) {
    if (!validateMcqReplicas(value))
        throw new TypeError("Invalid MCQ mastery replica snapshot.");
    const storage = getStorage();
    storage.setItem(STORAGE_KEY_MCQ_REPLICAS, JSON.stringify(value || {}));
    storage.removeItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
}
export function readUnitConversionReplicaSnapshot() {
    const raw = getStorage().getItem(STORAGE_KEY_UNIT_CONVERSION_REPLICAS);
    if (raw === null)
        return { status: "absent", replicas: {} };
    try {
        const value = JSON.parse(raw);
        if (!validateUnitConversionReplicas(value)) {
            return { status: "invalid", reason: INVALID_UNIT_CONVERSION_REPLICA_MESSAGE };
        }
        return { status: "valid", replicas: value };
    }
    catch {
        return { status: "invalid", reason: INVALID_UNIT_CONVERSION_REPLICA_MESSAGE };
    }
}
export function getUnitConversionReplicaStorageIssue() {
    const snapshot = readUnitConversionReplicaSnapshot();
    return snapshot.status === "invalid" ? snapshot.reason : null;
}
export function readUnitConversionReplicas() {
    const snapshot = readUnitConversionReplicaSnapshot();
    if (snapshot.status === "invalid")
        throw new TypeError(snapshot.reason);
    return snapshot.replicas;
}
export function writeUnitConversionReplicas(value) {
    if (!validateUnitConversionReplicas(value))
        throw new TypeError("Invalid unit-conversion replica snapshot.");
    getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_REPLICAS, JSON.stringify(value || {}));
}
export function readUnitConversionMasteryStore() {
    return readObject(STORAGE_KEY_UNIT_CONVERSION_MASTERY);
}
export function writeUnitConversionMasteryStore(value) {
    getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_MASTERY, JSON.stringify(value || {}));
}
const EMPTY_UNIT_CONVERSION_FLAGS = Object.freeze({ version: 1, flags: Object.freeze({}) });
function validUnitConversionFlag(record, id = "") {
    if (!isRecord(record))
        return false;
    const context = record.context;
    if (!isRecord(context) || !isRecord(context.unitFrame))
        return false;
    return typeof record.id === "string" && record.id.length > 0 &&
        record.id === id &&
        typeof record.active === "boolean" &&
        typeof record.factorIndex === "number" && Number.isSafeInteger(record.factorIndex) && record.factorIndex >= 0 &&
        typeof record.factorValue === "number" && Number.isFinite(record.factorValue) && record.factorValue > 0 &&
        typeof record.updatedAt === "number" && Number.isFinite(record.updatedAt) && record.updatedAt >= 0 &&
        typeof record.deviceId === "string" && record.deviceId.length > 0 &&
        typeof context.equationId === "string" && context.equationId.length > 0 &&
        typeof context.targetVar === "string" && context.targetVar.length > 0 &&
        typeof context.targetUnit === "string" &&
        typeof context.systemMode === "string" && context.systemMode.length > 0 &&
        Object.values(context.unitFrame).every((unit) => typeof unit === "string");
}
export function validateUnitConversionFlags(value) {
    return isRecord(value) && value.version === 1 && isRecord(value.flags) &&
        Object.entries(value.flags).every(([id, record]) => validUnitConversionFlag(record, id));
}
export function readUnitConversionFlags() {
    const value = readObject(STORAGE_KEY_UNIT_CONVERSION_FLAGS);
    return validateUnitConversionFlags(value)
        ? value
        : { version: 1, flags: {} };
}
export function writeUnitConversionFlags(value) {
    if (!validateUnitConversionFlags(value))
        return false;
    getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_FLAGS, JSON.stringify(value));
    return true;
}
/** Append an explicit flag/unflag state without touching mastery or attempt records. */
export function setUnitConversionFactorFlag(flag, active = true) {
    if (!isRecord(flag) || typeof flag.id !== "string" || !flag.id ||
        typeof flag.factorIndex !== "number" || !Number.isSafeInteger(flag.factorIndex) || flag.factorIndex < 0 ||
        typeof flag.factorValue !== "number" || !Number.isFinite(flag.factorValue) || flag.factorValue === 0 ||
        !isRecord(flag.context) || !isRecord(flag.context.unitFrame))
        return false;
    const context = flag.context;
    const unitFrame = context.unitFrame;
    if (typeof context.equationId !== "string" || typeof context.targetVar !== "string" ||
        typeof context.targetUnit !== "string" || typeof context.systemMode !== "string" ||
        !isRecord(unitFrame) || !Object.values(unitFrame).every(unit => typeof unit === "string"))
        return false;
    const store = readUnitConversionFlags();
    const prior = store.flags[flag.id];
    const record = {
        id: flag.id,
        active: Boolean(active),
        factorIndex: flag.factorIndex,
        factorValue: flag.factorValue,
        context: {
            equationId: context.equationId,
            targetVar: context.targetVar,
            targetUnit: context.targetUnit,
            systemMode: context.systemMode,
            unitFrame: context.unitFrame
        },
        updatedAt: Math.max(Date.now(), (prior?.updatedAt ?? -1) + 1),
        deviceId: getMasteryDeviceId()
    };
    if (!validUnitConversionFlag(record, record.id))
        return false;
    store.flags[record.id] = record;
    return writeUnitConversionFlags(store);
}
export function getUnitConversionFactorFlags(context = null) {
    const flags = Object.values(readUnitConversionFlags().flags).filter(record => record.active);
    if (!context)
        return flags;
    return flags.filter(record => record.context.equationId === context.equationId &&
        record.context.targetVar === context.targetVar &&
        record.context.targetUnit === context.targetUnit &&
        record.context.systemMode === context.systemMode &&
        JSON.stringify(record.context.unitFrame) === JSON.stringify(context.unitFrame));
}
/** Merge flag states by their update time; a later explicit unflag is retained. */
export function mergeUnitConversionFlags(current = EMPTY_UNIT_CONVERSION_FLAGS, incoming = EMPTY_UNIT_CONVERSION_FLAGS) {
    if (!validateUnitConversionFlags(current) || !validateUnitConversionFlags(incoming)) {
        return { success: false, reason: "Invalid unit-conversion factor flag data" };
    }
    const flags = { ...current.flags };
    for (const [id, record] of Object.entries(incoming.flags)) {
        const prior = flags[id];
        if (!prior || record.updatedAt > prior.updatedAt ||
            (record.updatedAt === prior.updatedAt &&
                (record.deviceId.localeCompare(prior.deviceId) > 0 ||
                    (record.deviceId === prior.deviceId &&
                        JSON.stringify(record).localeCompare(JSON.stringify(prior)) > 0)))) {
            flags[id] = record;
        }
    }
    return { success: true, value: { version: 1, flags } };
}
function validCounter(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
const MEASUREMENT_COUNTERS = Object.freeze({
    "direct-numerical": ["attempts", "correct", "incorrect", "partial"],
    "answer-reveal": ["attempts", "revealed"],
    "inferred-prerequisite": ["attempts", "correct", "incorrect"],
    "equation-selection": ["attempts", "correct", "incorrect"]
});
function validMeasurementMetadata(value) {
    if (value === undefined)
        return false;
    if (!isRecord(value) || !isRecord(value.sources) || !isRecord(value.diagnostics))
        return false;
    for (const [source, counters] of Object.entries(MEASUREMENT_COUNTERS)) {
        const actual = value.sources[source];
        if (!isRecord(actual) ||
            Object.keys(actual).some(key => !counters.includes(key)) ||
            counters.some(key => typeof actual[key] !== "number" || !Number.isSafeInteger(actual[key]) || actual[key] < 0))
            return false;
        const attempts = actual.attempts;
        if (typeof attempts !== "number" || attempts !== counters.slice(1).reduce((sum, key) => sum + actual[key], 0))
            return false;
    }
    if (Object.keys(value.sources).some(source => !Object.hasOwn(MEASUREMENT_COUNTERS, source)))
        return false;
    const diagnosticPattern = /^(unknown|equivalent-unit|wrong-variable:(another-required|given|dag-connected)|equation-selection:(unknown_equation|invalid_prefix|equation_already_used|ineligible_relation|invalid_output_variable|output_already_known|prerequisites_not_known|not_isolatable|not_target_relevant|invalid_path|invalid_input|target_is_given|duplicate_or_missing_relation_id|duplicate_equation|redundant_equation|not_yet_applicable|target_unreachable|irrelevant_equation))$/;
    return Object.entries(value.diagnostics).every(([key, count]) => diagnosticPattern.test(key) && typeof count === "number" && Number.isSafeInteger(count) && count >= 0);
}
function validReplicaMap(value, validateShard) {
    return isRecord(value) && Object.entries(value).every(([id, shard]) => id.length > 0 && validateShard(shard, id));
}
export function validateMasteryReplicas(replicas) {
    return validReplicaMap(replicas, (shard) => {
        if (!isRecord(shard) || typeof shard.revision !== "number" ||
            !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.records))
            return false;
        return Object.values(shard.records).every(record => {
            if (!isRecord(record) || !validCounter(record.successes) || !validCounter(record.failures) ||
                !validCounter(record.attempts) || !validCounter(record.partialAttempts) ||
                !isRecord(record.lastWorkVector) || !Object.values(record.lastWorkVector).every(validCounter))
                return false;
            for (const key of ["equationSelectionAttempts", "equationSelectionSuccesses", "equationSelectionFailures"]) {
                const value = record[key];
                if (value !== undefined && (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0))
                    return false;
            }
            const processed = record.processedEventIds;
            if (processed !== undefined && (!Array.isArray(processed) ||
                !processed.every((id) => typeof id === "string" && id.length > 0) ||
                new Set(processed).size !== processed.length))
                return false;
            return record.measurement === undefined || validMeasurementMetadata(record.measurement);
        });
    });
}
export function validateMcqAttemptProvenance(value) {
    if (!isRecord(value))
        return false;
    const allowedKeys = new Set([
        "mode", "inAppAssistance", "retrievalTiming", "assessmentIntegrity", "scoringBasis"
    ]);
    if (Object.keys(value).some(key => !allowedKeys.has(key)))
        return false;
    return (value.mode === "study" || value.mode === "exam") &&
        (value.inAppAssistance === "none" || value.inAppAssistance === "hint" ||
            value.inAppAssistance === "scaffold" || value.inAppAssistance === "answer-reveal" ||
            value.inAppAssistance === "unknown") &&
        (value.retrievalTiming === "unclassified" || value.retrievalTiming === "immediate" ||
            value.retrievalTiming === "delayed") &&
        value.assessmentIntegrity === "unvalidated" &&
        value.scoringBasis === "authored-key";
}
function mcqProvenanceCompatible(prior, incoming) {
    if (!prior || !incoming)
        return true;
    return prior.mode === incoming.mode &&
        prior.inAppAssistance === incoming.inAppAssistance &&
        prior.retrievalTiming === incoming.retrievalTiming &&
        prior.assessmentIntegrity === incoming.assessmentIntegrity &&
        prior.scoringBasis === incoming.scoringBasis;
}
export function getMcqEventProvenance(event) {
    if (!event.provenance) {
        return {
            mode: "unknown",
            inAppAssistance: "unknown",
            retrievalTiming: "unknown",
            assessmentIntegrity: "unknown",
            scoringBasis: "unknown"
        };
    }
    return { ...event.provenance };
}
export function validateMcqReplicas(replicas) {
    const externalEvents = new Map();
    return validReplicaMap(replicas, (shard) => {
        if (!isRecord(shard) || typeof shard.revision !== "number" ||
            !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.questions))
            return false;
        return Object.entries(shard.questions).every(([questionKey, record]) => {
            if (!isRecord(record) || !Array.isArray(record.events))
                return false;
            const seenBase = record.seenBase ?? 0;
            return validCounter(seenBase) && record.events.every(event => {
                if (!isRecord(event) || typeof event.id !== "string" || event.id.length === 0 ||
                    typeof event.success !== "boolean" || !validCounter(event.timestamp))
                    return false;
                const provenance = event.provenance;
                if (provenance !== undefined && !validateMcqAttemptProvenance(provenance))
                    return false;
                if (event.externalEventId === undefined)
                    return true;
                const externalEventId = event.externalEventId;
                if (typeof externalEventId !== "string" || !externalEventId ||
                    externalEventId !== externalEventId.trim() || externalEventId.length > 512)
                    return false;
                const prior = externalEvents.get(externalEventId);
                if (prior && (prior.questionKey !== questionKey || prior.success !== event.success ||
                    !mcqProvenanceCompatible(prior.provenance, provenance)))
                    return false;
                const knownProvenance = prior?.provenance ?? provenance;
                externalEvents.set(externalEventId, {
                    questionKey,
                    success: event.success,
                    ...(knownProvenance ? { provenance: knownProvenance } : {})
                });
                return true;
            });
        });
    });
}
/** Merge source snapshots by revision, never by adding their aggregate counters. */
export function mergeReplicaSnapshots(current = {}, incoming = {}) {
    const merged = { ...current };
    for (const [deviceId, shard] of Object.entries(incoming)) {
        const prior = merged[deviceId];
        if (!prior || shard.revision > prior.revision) {
            merged[deviceId] = shard;
        }
        else if (shard.revision === prior.revision &&
            JSON.stringify(shard) !== JSON.stringify(prior)) {
            return { success: false, reason: `Conflicting snapshots for device ${deviceId}` };
        }
    }
    return { success: true, value: merged };
}
export function validateUnitConversionReplicas(replicas) {
    const externalIds = new Set();
    return validReplicaMap(replicas, (shard, shardId) => {
        if (!isRecord(shard) || typeof shard.revision !== "number" ||
            !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.skills))
            return false;
        const shardRevision = shard.revision;
        return Object.values(shard.skills).every(record => {
            if (!isRecord(record) || !Array.isArray(record.events))
                return false;
            return record.events.every(event => {
                if (!isRecord(event) || typeof event.id !== "string" || !event.id ||
                    event.deviceId !== shardId || typeof event.revision !== "number" ||
                    !Number.isSafeInteger(event.revision) || event.revision < 1 || event.revision > shardRevision ||
                    typeof event.success !== "boolean" || !validCounter(event.timestamp) ||
                    !validateWorkVector(event.causal) || typeof event.externalEventId !== "string" ||
                    !event.externalEventId || externalIds.has(event.externalEventId))
                    return false;
                externalIds.add(event.externalEventId);
                return true;
            });
        });
    });
}
export function flattenUnitConversionReplicas(replicas = {}) {
    if (!validateUnitConversionReplicas(replicas))
        return {};
    const bySkill = new Map();
    for (const shard of Object.values(replicas)) {
        for (const [skillId, record] of Object.entries(shard.skills || {})) {
            if (!bySkill.has(skillId))
                bySkill.set(skillId, new Map());
            const events = bySkill.get(skillId);
            if (!events)
                continue;
            for (const event of record.events || []) {
                const prior = events.get(event.id);
                if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
                    events.set(event.id, event);
                }
            }
        }
    }
    const result = {};
    for (const [skillId, eventMap] of bySkill) {
        const events = orderMcqEvents([...eventMap.values()]);
        const successes = events.filter(event => event.success).length;
        const failures = events.length - successes;
        result[skillId] = {
            attempts: events.length,
            successes,
            failures,
            mastery: (successes + 1) / (events.length + 2),
            lastAttemptAt: events.at(-1)?.timestamp ?? 0
        };
    }
    return result;
}
export function mergeUnitConversionReplicas(current = {}, incoming = {}) {
    if (!validateUnitConversionReplicas(current) || !validateUnitConversionReplicas(incoming)) {
        return { success: false, reason: "Invalid unit-conversion mastery replica snapshot" };
    }
    return mergeReplicaSnapshots(current, incoming);
}
export function appendUnitConversionMasteryAttempt(skillId, success, externalEventId) {
    if (typeof skillId !== "string" || !skillId.trim() || typeof success !== "boolean")
        return false;
    const replicas = readUnitConversionReplicas();
    if (!validateUnitConversionReplicas(replicas))
        return false;
    const eventKey = typeof externalEventId === "string" && externalEventId.trim()
        ? externalEventId
        : null;
    if (eventKey && Object.values(replicas).some(shard => Object.values(shard.skills || {}).some(record => record.events.some(event => event.externalEventId === eventKey))))
        return { success: true, duplicate: true };
    const deviceId = getMasteryDeviceId();
    const shard = replicas[deviceId] || { revision: 0, skills: {} };
    const record = shard.skills[skillId] || { events: [] };
    const revision = shard.revision + 1;
    const id = deviceId + ":" + revision;
    const event = {
        id,
        deviceId,
        revision,
        causal: Object.fromEntries(Object.entries(replicas).map(([sourceId, existing]) => [sourceId, existing.revision])),
        externalEventId: eventKey || id,
        success,
        timestamp: Date.now() + revision / 1e6
    };
    shard.skills[skillId] = { events: [...record.events, event] };
    shard.revision = revision;
    replicas[deviceId] = shard;
    writeUnitConversionReplicas(replicas);
    writeUnitConversionMasteryStore(flattenUnitConversionReplicas(replicas));
    return { success: true, duplicate: false, event };
}
export function mergeWorkVectors(current = {}, incoming = {}) {
    const merged = { ...current };
    for (const [deviceId, value] of Object.entries(incoming)) {
        if (!validCounter(value))
            return null;
        merged[deviceId] = Math.max(merged[deviceId] || 0, value);
    }
    return merged;
}
function eventKnowsOf(event, prior) {
    const revision = prior.revision;
    return typeof prior.deviceId === "string" && typeof revision === "number" &&
        Number.isSafeInteger(revision) &&
        Number(event.causal?.[prior.deviceId] || 0) >= revision;
}
function orderMcqEvents(events) {
    const outgoing = new Map(events.map(event => [event.id, []]));
    const indegree = new Map(events.map(event => [event.id, 0]));
    for (let i = 0; i < events.length; i++) {
        for (let j = i + 1; j < events.length; j++) {
            const a = events[i], b = events[j];
            if (!a || !b)
                continue;
            const aBeforeB = eventKnowsOf(b, a);
            const bBeforeA = eventKnowsOf(a, b);
            if (aBeforeB && !bBeforeA) {
                outgoing.get(a.id)?.push(b.id);
                indegree.set(b.id, (indegree.get(b.id) ?? 0) + 1);
            }
            else if (bBeforeA && !aBeforeB) {
                outgoing.get(b.id)?.push(a.id);
                indegree.set(a.id, (indegree.get(a.id) ?? 0) + 1);
            }
        }
    }
    const compareConcurrent = (a, b) => a.timestamp - b.timestamp || a.id.localeCompare(b.id);
    const byId = new Map(events.map(event => [event.id, event]));
    const ready = events.filter(event => indegree.get(event.id) === 0).sort(compareConcurrent);
    const ordered = [];
    while (ready.length) {
        const event = ready.shift();
        if (!event)
            continue;
        ordered.push(event);
        for (const nextId of outgoing.get(event.id) ?? []) {
            const nextDegree = (indegree.get(nextId) ?? 0) - 1;
            indegree.set(nextId, nextDegree);
            if (nextDegree === 0) {
                const nextEvent = byId.get(nextId);
                if (nextEvent)
                    ready.push(nextEvent);
                ready.sort(compareConcurrent);
            }
        }
    }
    return ordered.length === events.length ? ordered : [...events].sort(compareConcurrent);
}
function mcqReplicaRevisionSignature(replicas) {
    return JSON.stringify(Object.entries(replicas)
        .map(([deviceId, shard]) => [deviceId, Number(shard.revision) || 0])
        .sort(([a], [b]) => a.localeCompare(b)));
}
function flattenMcqQuestion(replicas, key) {
    let seenBase = 0;
    const eventsById = new Map();
    for (const shard of Object.values(replicas)) {
        const record = shard.questions?.[key];
        if (!record)
            continue;
        seenBase += Number(record.seenBase) || 0;
        for (const event of record.events || []) {
            const eventKey = event.externalEventId ? `external:${event.externalEventId}` : `id:${event.id}`;
            const prior = eventsById.get(eventKey);
            if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
                eventsById.set(eventKey, event);
            }
        }
    }
    const events = orderMcqEvents([...eventsById.values()]);
    return {
        attempts: events.slice(-10).map(event => event.success),
        seen: seenBase + events.length
    };
}
export function writeMcqMasterySnapshot(replicas = {}) {
    const snapshot = replicas && typeof replicas === "object" ? replicas : {};
    writeMcqMasteryReplicas(snapshot);
    const projection = flattenMcqReplicas(snapshot);
    writeMcqMasteryStore(projection);
    getStorage().setItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE, mcqReplicaRevisionSignature(snapshot));
    return projection;
}
export function flattenMcqReplicas(replicas = {}) {
    if (!validateMcqReplicas(replicas))
        throw new TypeError("Invalid MCQ mastery replica snapshot.");
    const byQuestion = new Map();
    for (const shard of Object.values(replicas)) {
        for (const [key, record] of Object.entries(shard.questions || {})) {
            if (!byQuestion.has(key))
                byQuestion.set(key, { seenBase: 0, events: new Map() });
            const target = byQuestion.get(key);
            if (!target)
                continue;
            target.seenBase += Number(record.seenBase) || 0;
            for (const event of record.events || []) {
                const eventKey = event.externalEventId ? `external:${event.externalEventId}` : `id:${event.id}`;
                const prior = target.events.get(eventKey);
                if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
                    target.events.set(eventKey, event);
                }
            }
        }
    }
    const result = {};
    for (const [key, record] of byQuestion) {
        const events = orderMcqEvents([...record.events.values()]);
        result[key] = {
            attempts: events.slice(-10).map(event => event.success),
            seen: record.seenBase + events.length
        };
    }
    return result;
}
export function migrateFlatMcqStore(store, sourceId = "legacy-mcq") {
    const questions = {};
    for (const [key, record] of Object.entries(store || {})) {
        const attempts = Array.isArray(record?.attempts)
            ? record.attempts.filter((value) => typeof value === "boolean")
            : [];
        if (!attempts.length && !(Number(record?.seen) > 0))
            continue;
        questions[key] = {
            seenBase: Math.max(0, (Number(record?.seen) || 0) - attempts.length),
            events: attempts.map((success, index) => ({
                id: `${sourceId}:${key}:${index}`,
                success,
                timestamp: index
            }))
        };
    }
    return { [sourceId]: { revision: 1, questions } };
}
export function appendMcqMasteryAttempt(setId, questionId, success, externalEventId, provenance) {
    const normalizedExternalEventId = externalEventId?.trim();
    if (externalEventId !== undefined && !normalizedExternalEventId)
        return false;
    if (provenance !== undefined && !validateMcqAttemptProvenance(provenance))
        return false;
    const snapshot = readMcqMasteryReplicaSnapshot();
    if (snapshot.status === "invalid")
        return false;
    let replicas = snapshot.replicas;
    if (Object.keys(replicas).length === 0) {
        replicas = migrateFlatMcqStore(readMcqMasteryStore());
    }
    const key = `${setId}::${questionId}`;
    if (normalizedExternalEventId) {
        for (const shard of Object.values(replicas)) {
            for (const [existingQuestionKey, record] of Object.entries(shard.questions || {})) {
                const existing = record.events.find(event => event.externalEventId === normalizedExternalEventId);
                if (!existing)
                    continue;
                return existingQuestionKey === key &&
                    existing.success === Boolean(success) &&
                    mcqProvenanceCompatible(existing.provenance, provenance);
            }
        }
    }
    const storage = getStorage();
    const previousSignature = storage.getItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
    const canUpdateProjectionIncrementally = previousSignature === mcqReplicaRevisionSignature(replicas);
    const deviceId = getMasteryDeviceId();
    const shard = replicas[deviceId] || { revision: 0, questions: {} };
    const record = shard.questions[key] || { seenBase: 0, events: [] };
    const causal = Object.fromEntries(Object.entries(replicas).map(([id, existing]) => [id, existing.revision]));
    const revision = shard.revision + 1;
    record.events = [...record.events, {
            id: `${deviceId}:${revision}`,
            deviceId,
            revision,
            causal,
            success: Boolean(success),
            timestamp: Date.now() + revision / 1e6,
            ...(normalizedExternalEventId ? { externalEventId: normalizedExternalEventId } : {}),
            ...(provenance ? { provenance } : {})
        }];
    shard.questions[key] = record;
    shard.revision = revision;
    replicas[deviceId] = shard;
    writeMcqMasteryReplicas(replicas);
    if (canUpdateProjectionIncrementally) {
        const projection = readMcqMasteryStore();
        projection[key] = flattenMcqQuestion(replicas, key);
        writeMcqMasteryStore(projection);
    }
    else {
        writeMcqMasteryStore(flattenMcqReplicas(replicas));
    }
    storage.setItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE, mcqReplicaRevisionSignature(replicas));
    return true;
}
function validateWorkVector(vector) {
    return isRecord(vector) && Object.values(vector).every(validCounter);
}
export function readMasteryStore() {
    return readObject(STORAGE_KEY_MASTERY);
}
export function writeMasteryStore(masteryState) {
    getStorage().setItem(STORAGE_KEY_MASTERY, JSON.stringify(masteryState || {}));
}
/**
 * Read the pre-v4 browser store without changing it. It remains available as
 * an archive after migration so a failed migration never destroys user data.
 */
export function readLegacyMasteryStore() {
    return readObject(STORAGE_KEY_LEGACY_MASTERY);
}
export function hasLegacyMasteryMigrationRun() {
    return getStorage().getItem(STORAGE_KEY_LEGACY_MASTERY_MIGRATION) === "1";
}
export function markLegacyMasteryMigrationRun() {
    getStorage().setItem(STORAGE_KEY_LEGACY_MASTERY_MIGRATION, "1");
}
export function readMasteryWorkClock() {
    const value = Number(getStorage().getItem(STORAGE_KEY_MASTERY_WORK));
    return Number.isFinite(value) && value >= 0 ? value : 0;
}
export function writeMasteryWorkClock(work) {
    const value = Number.isFinite(work) && work >= 0 ? work : 0;
    getStorage().setItem(STORAGE_KEY_MASTERY_WORK, String(value));
    return value;
}
/** Version 7 adds context-scoped, mergeable conversion-factor flags. */
export function serializeMasteryPayload(masteryState, masteryWork = 0, extras = {}) {
    const unitConversionReplicas = extras.unitConversionReplicas || readUnitConversionReplicas();
    const safeUnitConversionReplicas = validateUnitConversionReplicas(unitConversionReplicas)
        ? unitConversionReplicas
        : {};
    const unitConversionFlags = extras.unitConversionFlags || readUnitConversionFlags();
    const safeUnitConversionFlags = validateUnitConversionFlags(unitConversionFlags)
        ? unitConversionFlags
        : { version: 1, flags: {} };
    const mcqReplicas = extras.mcqReplicas ?? readMcqMasteryReplicas();
    if (!validateMcqReplicas(mcqReplicas)) {
        throw new TypeError("Invalid MCQ mastery replica snapshot.");
    }
    return JSON.stringify({
        version: 7,
        exportedAt: new Date().toISOString(),
        deviceId: extras.deviceId || getMasteryDeviceId(),
        masteryWork,
        masteryState,
        masteryReplicas: extras.masteryReplicas || readMasteryReplicas(),
        masteryWorkVector: extras.masteryWorkVector || readMasteryWorkVector(),
        mcqReplicas,
        mcqMastery: flattenMcqReplicas(mcqReplicas),
        unitConversionReplicas: safeUnitConversionReplicas,
        unitConversionMastery: flattenUnitConversionReplicas(safeUnitConversionReplicas),
        unitConversionFlags: safeUnitConversionFlags
    }, null, 2);
}
export function parseMasteryPayload(jsonStr) {
    try {
        const data = JSON.parse(jsonStr);
        if (!isRecord(data)) {
            return { success: false, reason: "Malformed mastery payload" };
        }
        if (data.version === 4) {
            const source = data.masteryState;
            const newState = {};
            let validRecords = 0;
            if (isRecord(source)) {
                for (const [key, candidate] of Object.entries(source)) {
                    if (!isRecord(candidate) ||
                        !validCounter(candidate.successes) || !validCounter(candidate.failures) ||
                        !validCounter(candidate.lastWork))
                        continue;
                    newState[key] = {
                        successes: candidate.successes,
                        failures: candidate.failures,
                        attempts: validCounter(candidate.attempts) ? Math.trunc(candidate.attempts) : 0,
                        partialAttempts: validCounter(candidate.partialAttempts) ? Math.trunc(candidate.partialAttempts) : 0,
                        lastWork: candidate.lastWork
                    };
                    validRecords++;
                }
            }
            const masteryWork = Number(data.masteryWork);
            if (!validCounter(masteryWork)) {
                return { success: false, reason: "Invalid cumulative mastery-work clock" };
            }
            for (const record of Object.values(newState)) {
                record.lastWork = Math.min(record.lastWork, masteryWork);
            }
            const mcqMastery = isRecord(data.mcqMastery)
                ? data.mcqMastery : null;
            if (validRecords === 0 && !mcqMastery) {
                return { success: false, reason: "No valid mastery records found in file" };
            }
            return { success: true, version: 4, newState, masteryWork, mcqMastery };
        }
        if (data.version !== 5 && data.version !== 6 && data.version !== 7) {
            return { success: false, reason: "Unsupported mastery model version" };
        }
        const unitConversionReplicas = data.version >= 6 ? data.unitConversionReplicas : {};
        const unitConversionFlags = data.version >= 7
            ? data.unitConversionFlags
            : { version: 1, flags: {} };
        if (!validateMasteryReplicas(data.masteryReplicas) ||
            !validateMcqReplicas(data.mcqReplicas) ||
            !validateWorkVector(data.masteryWorkVector) ||
            !validateUnitConversionReplicas(unitConversionReplicas) ||
            !validateUnitConversionFlags(unitConversionFlags) ||
            typeof data.deviceId !== "string" || !data.deviceId.trim()) {
            return { success: false, reason: "Invalid or incomplete mergeable mastery data" };
        }
        const vectorTotal = Object.values(data.masteryWorkVector).reduce((sum, value) => sum + value, 0);
        if (!Number.isFinite(vectorTotal) || vectorTotal < 0) {
            return { success: false, reason: "Invalid cumulative mastery-work vector" };
        }
        for (const shard of Object.values(data.masteryReplicas)) {
            for (const record of Object.values(shard.records)) {
                for (const [sourceId, work] of Object.entries(record.lastWorkVector)) {
                    const workClock = data.masteryWorkVector[sourceId];
                    if (workClock === undefined || work > workClock) {
                        return { success: false, reason: "Mastery evidence references an invalid work-clock snapshot" };
                    }
                }
            }
        }
        return {
            success: true,
            version: data.version,
            masteryReplicas: data.masteryReplicas,
            masteryWorkVector: data.masteryWorkVector,
            mcqReplicas: data.mcqReplicas,
            unitConversionReplicas,
            unitConversionFlags
        };
    }
    catch (error) {
        return { success: false, reason: error instanceof Error ? error.message : String(error) };
    }
}
