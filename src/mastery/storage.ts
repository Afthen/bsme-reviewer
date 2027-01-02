import type {
  CausalEvent,
  LegacyMasteryStore,
  MasteryImportResult,
  MasteryPayloadExtras,
  MasteryReplicaMap,
  MasteryState,
  McqMasteryStore,
  McqReplicaMap,
  UnitConversionAttemptResult,
  UnitConversionContext,
  UnitConversionEvent,
  UnitConversionFlag,
  UnitConversionFlagInput,
  UnitConversionFlags,
  UnitConversionMasteryRecord,
  UnitConversionReplicaMap,
  WorkVector,
  MergeResult,
  MasteryShard,
  McqShard,
  MeasurementMetadata,
  MeasurementSource,
  MasteryEvidenceRecord,
  McqEvent,
  McqQuestionRecord,
  UnitConversionShard,
  UnitConversionSkillRecord,
  LegacyV4Record
} from "./types.js";

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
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

const memFallback = new Map<string, string>();

let storageOverride: StorageLike | null = null;

export function setStorageOverride(value: StorageLike | null): void {
  storageOverride = value;
}

function getStorage(): StorageLike {
  const globalOverride = (globalThis as { __storageOverride?: StorageLike }).__storageOverride;
  if (globalOverride) return globalOverride;
  if (storageOverride) return storageOverride;
  if (typeof globalThis.localStorage !== "undefined") return globalThis.localStorage;
  return {
    getItem: (key: string) => memFallback.get(key) ?? null,
    setItem: (key: string, value: string) => { memFallback.set(key, String(value)); },
    removeItem: (key: string) => { memFallback.delete(key); },
    clear: () => { memFallback.clear(); }
  };
}

function readObject(key: string): Record<string, unknown> {
  const raw = getStorage().getItem(key);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function readMcqMasteryStore(): McqMasteryStore {
  return readObject(STORAGE_KEY_MCQ_MASTERY) as McqMasteryStore;
}

export function writeMcqMasteryStore(mcqMastery: McqMasteryStore): void {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY_MCQ_MASTERY, JSON.stringify(mcqMastery || {}));
  storage.removeItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
}

export function getMasteryDeviceId(): string {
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

export function readMasteryReplicas(): MasteryReplicaMap {
  const value = readObject(STORAGE_KEY_MASTERY_REPLICAS);
  return validateMasteryReplicas(value) ? value : {};
}
export function writeMasteryReplicas(value: MasteryReplicaMap): void {
  getStorage().setItem(STORAGE_KEY_MASTERY_REPLICAS, JSON.stringify(value || {}));
}
export function readMasteryWorkVector(): WorkVector {
  const value = readObject(STORAGE_KEY_MASTERY_VECTOR);
  return validateWorkVector(value) ? value : {};
}
export function writeMasteryWorkVector(value: WorkVector): void {
  getStorage().setItem(STORAGE_KEY_MASTERY_VECTOR, JSON.stringify(value || {}));
}
export function readMcqMasteryReplicas(): McqReplicaMap {
  const value = readObject(STORAGE_KEY_MCQ_REPLICAS);
  return validateMcqReplicas(value) ? value : {};
}
export function writeMcqMasteryReplicas(value: McqReplicaMap): void {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY_MCQ_REPLICAS, JSON.stringify(value || {}));
  storage.removeItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
}
export function readUnitConversionReplicas(): UnitConversionReplicaMap {
  const value = readObject(STORAGE_KEY_UNIT_CONVERSION_REPLICAS);
  return validateUnitConversionReplicas(value) ? value : {};
}
export function writeUnitConversionReplicas(value: UnitConversionReplicaMap): void {
  getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_REPLICAS, JSON.stringify(value || {}));
}
export function readUnitConversionMasteryStore(): Record<string, UnitConversionMasteryRecord> {
  return readObject(STORAGE_KEY_UNIT_CONVERSION_MASTERY) as Record<string, UnitConversionMasteryRecord>;
}
export function writeUnitConversionMasteryStore(value: Record<string, UnitConversionMasteryRecord>): void {
  getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_MASTERY, JSON.stringify(value || {}));
}

const EMPTY_UNIT_CONVERSION_FLAGS = Object.freeze({ version: 1, flags: Object.freeze({}) });

function validUnitConversionFlag(record: unknown, id = ""): record is UnitConversionFlag {
  if (!isRecord(record)) return false;
  const context = record.context;
  if (!isRecord(context) || !isRecord(context.unitFrame)) return false;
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
    Object.values(context.unitFrame).every((unit): unit is string => typeof unit === "string");
}

export function validateUnitConversionFlags(value: unknown): value is UnitConversionFlags {
  return isRecord(value) && value.version === 1 && isRecord(value.flags) &&
    Object.entries(value.flags).every(([id, record]) => validUnitConversionFlag(record, id));
}

export function readUnitConversionFlags(): UnitConversionFlags {
  const value = readObject(STORAGE_KEY_UNIT_CONVERSION_FLAGS);
  return validateUnitConversionFlags(value)
    ? value
    : { version: 1, flags: {} };
}

export function writeUnitConversionFlags(value: unknown): boolean {
  if (!validateUnitConversionFlags(value)) return false;
  getStorage().setItem(STORAGE_KEY_UNIT_CONVERSION_FLAGS, JSON.stringify(value));
  return true;
}

/** Append an explicit flag/unflag state without touching mastery or attempt records. */
export function setUnitConversionFactorFlag(flag: unknown, active = true): boolean {
  if (!isRecord(flag) || typeof flag.id !== "string" || !flag.id ||
      typeof flag.factorIndex !== "number" || !Number.isSafeInteger(flag.factorIndex) || flag.factorIndex < 0 ||
      typeof flag.factorValue !== "number" || !Number.isFinite(flag.factorValue) || flag.factorValue === 0 ||
      !isRecord(flag.context) || !isRecord(flag.context.unitFrame)) return false;
  const context = flag.context;
  const unitFrame = context.unitFrame;
  if (typeof context.equationId !== "string" || typeof context.targetVar !== "string" ||
      typeof context.targetUnit !== "string" || typeof context.systemMode !== "string" ||
      !isRecord(unitFrame) || !Object.values(unitFrame).every(unit => typeof unit === "string")) return false;

  const store = readUnitConversionFlags();
  const prior = store.flags[flag.id];
  const record: UnitConversionFlag = {
    id: flag.id,
    active: Boolean(active),
    factorIndex: flag.factorIndex,
    factorValue: flag.factorValue,
    context: {
      equationId: context.equationId,
      targetVar: context.targetVar,
      targetUnit: context.targetUnit,
      systemMode: context.systemMode,
      unitFrame: context.unitFrame as Record<string, string>
    },
    updatedAt: Math.max(Date.now(), (prior?.updatedAt ?? -1) + 1),
    deviceId: getMasteryDeviceId()
  };
  if (!validUnitConversionFlag(record, record.id)) return false;
  store.flags[record.id] = record;
  return writeUnitConversionFlags(store);
}

// Re-export timestamped progress merge so callers importing from storage get it.
export { mergeProgressRecords, mergeStudyData, unionStudyData, mergeProgress, mergeStudyProgress, validateProgressRecords } from "./progress_merge.js";

export function getUnitConversionFactorFlags(context: UnitConversionContext | null = null): UnitConversionFlag[] {
  const flags = Object.values(readUnitConversionFlags().flags).filter(record => record.active);
  if (!context) return flags;
  return flags.filter(record =>
    record.context.equationId === context.equationId &&
    record.context.targetVar === context.targetVar &&
    record.context.targetUnit === context.targetUnit &&
    record.context.systemMode === context.systemMode &&
    JSON.stringify(record.context.unitFrame) === JSON.stringify(context.unitFrame)
  );
}

/** Merge flag states by their update time; a later explicit unflag is retained. */
export function mergeUnitConversionFlags(current: UnitConversionFlags = EMPTY_UNIT_CONVERSION_FLAGS, incoming: UnitConversionFlags = EMPTY_UNIT_CONVERSION_FLAGS): MergeResult<UnitConversionFlags> {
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

function validCounter(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
const MEASUREMENT_COUNTERS = Object.freeze({
  "direct-numerical": ["attempts", "correct", "incorrect", "partial"],
  "answer-reveal": ["attempts", "revealed"],
  "inferred-prerequisite": ["attempts", "correct", "incorrect"],
  "equation-selection": ["attempts", "correct", "incorrect"]
});
function validMeasurementMetadata(value: unknown): value is MeasurementMetadata {
  if (value === undefined) return false;
  if (!isRecord(value) || !isRecord(value.sources) || !isRecord(value.diagnostics)) return false;
  for (const [source, counters] of Object.entries(MEASUREMENT_COUNTERS) as [MeasurementSource, readonly string[]][]) {
    const actual = value.sources[source];
    if (!isRecord(actual) ||
        Object.keys(actual).some(key => !counters.includes(key)) ||
        counters.some(key => typeof actual[key] !== "number" || !Number.isSafeInteger(actual[key]) || (actual[key] as number) < 0)) return false;
    const attempts = actual.attempts;
    if (typeof attempts !== "number" || attempts !== counters.slice(1).reduce((sum, key) => sum + (actual[key] as number), 0)) return false;
  }
  if (Object.keys(value.sources).some(source => !Object.hasOwn(MEASUREMENT_COUNTERS, source))) return false;
  const diagnosticPattern = /^(unknown|equivalent-unit|wrong-variable:(another-required|given|dag-connected)|equation-selection:(unknown_equation|invalid_prefix|equation_already_used|ineligible_relation|invalid_output_variable|output_already_known|prerequisites_not_known|not_isolatable|not_target_relevant|invalid_path|invalid_input|target_is_given|duplicate_or_missing_relation_id|duplicate_equation|redundant_equation|not_yet_applicable|target_unreachable|irrelevant_equation))$/;
  return Object.entries(value.diagnostics).every(([key, count]) =>
    diagnosticPattern.test(key) && typeof count === "number" && Number.isSafeInteger(count) && count >= 0
  );
}
function validReplicaMap<T>(value: unknown, validateShard: (shard: unknown, id: string) => shard is T): value is Record<string, T> {
  return isRecord(value) && Object.entries(value).every(([id, shard]) =>
    id.length > 0 && validateShard(shard, id)
  );
}
export function validateMasteryReplicas(replicas: unknown): replicas is MasteryReplicaMap {
  return validReplicaMap<MasteryShard>(replicas, (shard): shard is MasteryShard => {
    if (!isRecord(shard) || typeof shard.revision !== "number" ||
        !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.records)) return false;
    return Object.values(shard.records).every(record => {
      if (!isRecord(record) || !validCounter(record.successes) || !validCounter(record.failures) ||
          !validCounter(record.attempts) || !validCounter(record.partialAttempts) ||
          !isRecord(record.lastWorkVector) || !Object.values(record.lastWorkVector).every(validCounter)) return false;
      for (const key of ["equationSelectionAttempts", "equationSelectionSuccesses", "equationSelectionFailures"]) {
        const value = record[key];
        if (value !== undefined && (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)) return false;
      }
      const processed = record.processedEventIds;
      if (processed !== undefined && (!Array.isArray(processed) ||
          !processed.every((id): id is string => typeof id === "string" && id.length > 0) ||
          new Set(processed).size !== processed.length)) return false;
      if (record.lastReviewedAt !== undefined &&
          (typeof record.lastReviewedAt !== "number" || !Number.isFinite(record.lastReviewedAt) || record.lastReviewedAt < 0)) return false;
      if (record.lastReviewAt !== undefined &&
          (typeof record.lastReviewAt !== "number" || !Number.isFinite(record.lastReviewAt) || record.lastReviewAt < 0)) return false;
      if (typeof record.lastReviewTimestamp !== "number" || !Number.isFinite(record.lastReviewTimestamp) || record.lastReviewTimestamp < 0) return false;
      if (record.reviewStage !== undefined &&
          (typeof record.reviewStage !== "number" || !Number.isSafeInteger(record.reviewStage) || record.reviewStage < 0 || record.reviewStage > 4)) return false;
      if (record.spacedReviewStage !== undefined &&
          (typeof record.spacedReviewStage !== "number" || !Number.isSafeInteger(record.spacedReviewStage) || record.spacedReviewStage < 0 || record.spacedReviewStage > 4)) return false;
      return record.measurement === undefined || validMeasurementMetadata(record.measurement);
    });
  });
}
export function validateMcqReplicas(replicas: unknown): replicas is McqReplicaMap {
  return validReplicaMap<McqShard>(replicas, (shard): shard is McqShard => {
    if (!isRecord(shard) || typeof shard.revision !== "number" ||
        !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.questions)) return false;
    return Object.values(shard.questions).every(record => {
      if (!isRecord(record) || !Array.isArray(record.events)) return false;
      const seenBase = record.seenBase ?? 0;
      return validCounter(seenBase) && record.events.every(event =>
        isRecord(event) && typeof event.id === "string" && event.id.length > 0 &&
        typeof event.success === "boolean" && validCounter(event.timestamp)
      );
    });
  });
}

function compareSnapshotEvents(a: Record<string, unknown>, b: Record<string, unknown>): number {
  const aRevision = typeof a.revision === "number" ? a.revision : 0;
  const bRevision = typeof b.revision === "number" ? b.revision : 0;
  if (aRevision !== bRevision) return aRevision - bRevision;
  const aTimestamp = typeof a.timestamp === "number" ? a.timestamp : 0;
  const bTimestamp = typeof b.timestamp === "number" ? b.timestamp : 0;
  if (aTimestamp !== bTimestamp) return aTimestamp - bTimestamp;
  return JSON.stringify(a).localeCompare(JSON.stringify(b));
}

function mergeSnapshotEvents(prior: readonly unknown[], incoming: readonly unknown[]): unknown[] {
  const byId = new Map<string, Record<string, unknown>>();
  const order: string[] = [];
  const add = (value: unknown): void => {
    if (!isRecord(value) || typeof value.id !== "string") return;
    const existing = byId.get(value.id);
    if (!existing) {
      byId.set(value.id, value);
      order.push(value.id);
      return;
    }
    if (compareSnapshotEvents(value, existing) > 0) byId.set(value.id, value);
  };
  for (const event of prior) add(event);
  for (const event of incoming) add(event);
  return order
    .map(id => byId.get(id))
    .filter((event): event is Record<string, unknown> => event !== undefined);
}

function mergeSnapshotRecord(prior: Record<string, unknown>, incoming: Record<string, unknown>): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...prior, ...incoming };
  if (Array.isArray(prior.events) || Array.isArray(incoming.events)) {
    const priorEvents = Array.isArray(prior.events) ? prior.events : [];
    const incomingEvents = Array.isArray(incoming.events) ? incoming.events : [];
    merged.events = mergeSnapshotEvents(priorEvents, incomingEvents);
  }
  if (typeof prior.seenBase === "number" || typeof incoming.seenBase === "number") {
    const priorSeen = typeof prior.seenBase === "number" ? prior.seenBase : 0;
    const incomingSeen = typeof incoming.seenBase === "number" ? incoming.seenBase : 0;
    merged.seenBase = Math.max(priorSeen, incomingSeen);
  }
  for (const field of ["successes", "failures", "attempts", "partialAttempts", "lastReviewTimestamp", "earnedAt"] as const) {
    const pv = prior[field];
    const iv = incoming[field];
    if (typeof pv === "number" || typeof iv === "number") {
      merged[field] = Math.max(typeof pv === "number" ? pv : 0, typeof iv === "number" ? iv : 0);
    }
  }
  return merged;
}

function mergeReplicaShard<T extends { revision: number }>(prior: T, incoming: T): T {
  const priorShard = prior as unknown as Record<string, unknown>;
  const incomingShard = incoming as unknown as Record<string, unknown>;
  const revision = Math.max(prior.revision, incoming.revision);
  for (const field of ["questions", "skills", "records"] as const) {
    const priorRecords = priorShard[field];
    const incomingRecords = incomingShard[field];
    if (!isRecord(priorRecords) || !isRecord(incomingRecords)) continue;
    const records: Record<string, unknown> = { ...priorRecords };
    for (const [key, value] of Object.entries(incomingRecords)) {
      const previous = records[key];
      records[key] = isRecord(previous) && isRecord(value)
        ? mergeSnapshotRecord(previous, value)
        : value;
    }
    return { ...incomingShard, revision, [field]: records } as unknown as T;
  }
  return incoming.revision >= prior.revision ? incoming : prior;
}

/** Merge source snapshots per record inside each device shard, never by adding
 *  their aggregate counters or dropping records from either side. */
/** Merge MCQ replica shards by question key, preserving existing questions and
 *  merging events by id, so a higher-revision partial shard cannot drop
 *  questions already present on that device. */
export function mergeMcqReplicas(
  current: McqReplicaMap = {},
  incoming: McqReplicaMap = {}
): MergeResult<McqReplicaMap> {
  if (!validateMcqReplicas(current) || !validateMcqReplicas(incoming)) {
    return { success: false, reason: "Invalid MCQ replica data" };
  }
  const merged: McqReplicaMap = { ...current };
  for (const [deviceId, shard] of Object.entries(incoming)) {
    const prior = merged[deviceId];
    if (!prior) {
      merged[deviceId] = { revision: shard.revision, questions: { ...shard.questions } };
      continue;
    }
    const questions = { ...prior.questions };
    for (const [key, incomingRecord] of Object.entries(shard.questions)) {
      const priorRecord = questions[key];
      if (!priorRecord) {
        questions[key] = { seenBase: incomingRecord.seenBase ?? 0, events: [...incomingRecord.events] };
        continue;
      }
      const eventsById = new Map(priorRecord.events.map(event => [event.id, event]));
      for (const event of incomingRecord.events) {
        const priorEvent = eventsById.get(event.id);
        if (!priorEvent || event.timestamp > priorEvent.timestamp || (!priorEvent.causal && event.causal)) {
          eventsById.set(event.id, event);
        }
      }
      questions[key] = {
        seenBase: Math.max(priorRecord.seenBase ?? 0, incomingRecord.seenBase ?? 0),
        events: [...eventsById.values()]
      };
    }
    merged[deviceId] = {
      revision: Math.max(prior.revision, shard.revision),
      questions
    };
  }
  return { success: true, value: merged };
}

export function mergeReplicaSnapshots<T extends { revision: number }>(current: Record<string, T> = {}, incoming: Record<string, T> = {}): MergeResult<Record<string, T>> {
  const merged = { ...current };
  for (const [deviceId, shard] of Object.entries(incoming)) {
    const prior = merged[deviceId];
    merged[deviceId] = prior ? mergeReplicaShard(prior, shard) : shard;
  }
  return { success: true, value: merged };
}
export function validateUnitConversionReplicas(replicas: unknown): replicas is UnitConversionReplicaMap {
  const externalIds = new Set<string>();
  return validReplicaMap<UnitConversionShard>(replicas, (shard, shardId): shard is UnitConversionShard => {
    if (!isRecord(shard) || typeof shard.revision !== "number" ||
        !Number.isSafeInteger(shard.revision) || shard.revision < 0 || !isRecord(shard.skills)) return false;
    const shardRevision = shard.revision;
    return Object.values(shard.skills).every(record => {
      if (!isRecord(record) || !Array.isArray(record.events)) return false;
      return record.events.every(event => {
        if (!isRecord(event) || typeof event.id !== "string" || !event.id ||
            event.deviceId !== shardId || typeof event.revision !== "number" ||
            !Number.isSafeInteger(event.revision) || event.revision < 1 || event.revision > shardRevision ||
            typeof event.success !== "boolean" || !validCounter(event.timestamp) ||
            !validateWorkVector(event.causal) || typeof event.externalEventId !== "string" ||
            !event.externalEventId || externalIds.has(event.externalEventId)) return false;
        externalIds.add(event.externalEventId);
        return true;
      });
    });
  });
}

export function flattenUnitConversionReplicas(replicas: UnitConversionReplicaMap = {}): Record<string, UnitConversionMasteryRecord> {
  if (!validateUnitConversionReplicas(replicas)) return {};
  const bySkill = new Map<string, Map<string, UnitConversionEvent>>();
  for (const shard of Object.values(replicas)) {
    for (const [skillId, record] of Object.entries(shard.skills || {})) {
      if (!bySkill.has(skillId)) bySkill.set(skillId, new Map());
      const events = bySkill.get(skillId);
      if (!events) continue;
      for (const event of record.events || []) {
        const prior = events.get(event.id);
        if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
          events.set(event.id, event);
        }
      }
    }
  }
  const result: Record<string, UnitConversionMasteryRecord> = {};
  for (const [skillId, eventMap] of bySkill) {
    const events = orderMcqEvents([...eventMap.values()]);
    const successes = events.filter(event => event.success).length;
    const failures = events.length - successes;
    result[skillId] = {
      attempts: events.length,
      successes,
      failures,
      mastery: (successes + 1) / (events.length + 2),
      lastAttemptAt: events.at(-1)?.timestamp ?? null
    };
  }
  return result;
}

export function mergeUnitConversionReplicas(current: UnitConversionReplicaMap = {}, incoming: UnitConversionReplicaMap = {}): MergeResult<UnitConversionReplicaMap> {
  if (!validateUnitConversionReplicas(current) || !validateUnitConversionReplicas(incoming)) {
    return { success: false, reason: "Invalid unit-conversion mastery replica snapshot" };
  }
  return mergeReplicaSnapshots(current, incoming);
}

export function appendUnitConversionMasteryAttempt(skillId: string, success: boolean, externalEventId?: string | null): UnitConversionAttemptResult {
  if (typeof skillId !== "string" || !skillId.trim() || typeof success !== "boolean") return false;
  const replicas = readUnitConversionReplicas();
  if (!validateUnitConversionReplicas(replicas)) return false;
  const eventKey = typeof externalEventId === "string" && externalEventId.trim()
    ? externalEventId
    : null;
  if (eventKey && Object.values(replicas).some(shard =>
    Object.values(shard.skills || {}).some(record =>
      record.events.some(event => event.externalEventId === eventKey)
    )
  )) return { success: true, duplicate: true };

  const deviceId = getMasteryDeviceId();
  const shard = replicas[deviceId] || { revision: 0, skills: {} };
  const record = shard.skills[skillId] || { events: [] };
  const revision = shard.revision + 1;
  const id = deviceId + ":" + revision;
  const event = {
    id,
    deviceId,
    revision,
    causal: Object.fromEntries(
      Object.entries(replicas).map(([sourceId, existing]) => [sourceId, existing.revision])
    ),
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

export function mergeWorkVectors(current: WorkVector = {}, incoming: WorkVector = {}): WorkVector | null {
  const merged = { ...current };
  for (const [deviceId, value] of Object.entries(incoming)) {
    if (!validCounter(value)) return null;
    merged[deviceId] = Math.max(merged[deviceId] || 0, value);
  }
  return merged;
}

function eventKnowsOf(event: CausalEvent, prior: CausalEvent): boolean {
  const revision = prior.revision;
  return typeof prior.deviceId === "string" && typeof revision === "number" &&
    Number.isSafeInteger(revision) &&
    Number(event.causal?.[prior.deviceId] || 0) >= revision;
}

function orderMcqEvents<T extends CausalEvent>(events: readonly T[]): T[] {
  const outgoing = new Map<string, string[]>(events.map(event => [event.id, []]));
  const indegree = new Map<string, number>(events.map(event => [event.id, 0]));
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i], b = events[j];
      if (!a || !b) continue;
      const aBeforeB = eventKnowsOf(b, a);
      const bBeforeA = eventKnowsOf(a, b);
      if (aBeforeB && !bBeforeA) {
        outgoing.get(a.id)?.push(b.id);
        indegree.set(b.id, (indegree.get(b.id) ?? 0) + 1);
      } else if (bBeforeA && !aBeforeB) {
        outgoing.get(b.id)?.push(a.id);
        indegree.set(a.id, (indegree.get(a.id) ?? 0) + 1);
      }
    }
  }
  const compareConcurrent = (a: T, b: T) => a.timestamp - b.timestamp || a.id.localeCompare(b.id);
  const byId = new Map(events.map(event => [event.id, event]));
  const ready = events.filter(event => indegree.get(event.id) === 0).sort(compareConcurrent);
  const ordered = [];
  while (ready.length) {
    const event = ready.shift();
    if (!event) continue;
    ordered.push(event);
    for (const nextId of outgoing.get(event.id) ?? []) {
      const nextDegree = (indegree.get(nextId) ?? 0) - 1;
      indegree.set(nextId, nextDegree);
      if (nextDegree === 0) {
        const nextEvent = byId.get(nextId);
        if (nextEvent) ready.push(nextEvent);
        ready.sort(compareConcurrent);
      }
    }
  }
  return ordered.length === events.length ? ordered : [...events].sort(compareConcurrent);
}

function mcqReplicaRevisionSignature(replicas: McqReplicaMap): string {
  return JSON.stringify(
    Object.entries(replicas)
      .map(([deviceId, shard]): [string, number] => [deviceId, Number(shard.revision) || 0])
      .sort(([a], [b]) => a.localeCompare(b))
  );
}

function flattenMcqQuestion(replicas: McqReplicaMap, key: string): { attempts: boolean[]; seen: number } {
  let seenBase = 0;
  const eventsById = new Map<string, CausalEvent & { success: boolean }>();
  for (const shard of Object.values(replicas)) {
    const record = shard.questions?.[key];
    if (!record) continue;
    seenBase += Number(record.seenBase) || 0;
    for (const event of record.events || []) {
      const prior = eventsById.get(event.id);
      if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
        eventsById.set(event.id, event);
      }
    }
  }
  const events = orderMcqEvents([...eventsById.values()]);
  return {
    attempts: events.slice(-10).map(event => event.success),
    seen: seenBase + events.length
  };
}

export function writeMcqMasterySnapshot(replicas: McqReplicaMap = {}): McqMasteryStore {
  const snapshot = replicas && typeof replicas === "object" ? replicas : {};
  writeMcqMasteryReplicas(snapshot);
  const projection = flattenMcqReplicas(snapshot);
  writeMcqMasteryStore(projection);
  getStorage().setItem(
    STORAGE_KEY_MCQ_PROJECTION_SIGNATURE,
    mcqReplicaRevisionSignature(snapshot)
  );
  return projection;
}

export function flattenMcqReplicas(replicas: McqReplicaMap = {}): McqMasteryStore {
  const byQuestion = new Map<string, { seenBase: number; events: Map<string, CausalEvent & { success: boolean }> }>();
  for (const shard of Object.values(replicas)) {
    for (const [key, record] of Object.entries(shard.questions || {})) {
      if (!byQuestion.has(key)) byQuestion.set(key, { seenBase: 0, events: new Map() });
      const target = byQuestion.get(key);
      if (!target) continue;
      target.seenBase += Number(record.seenBase) || 0;
      for (const event of record.events || []) {
        const prior = target.events.get(event.id);
        if (!prior || event.timestamp > prior.timestamp || (!prior.causal && event.causal)) {
          target.events.set(event.id, event);
        }
      }
    }
  }
  const result: McqMasteryStore = {};
  for (const [key, record] of byQuestion) {
    const events = orderMcqEvents([...record.events.values()]);
    result[key] = {
      attempts: events.slice(-10).map(event => event.success),
      seen: record.seenBase + events.length
    };
  }
  return result;
}

export function migrateFlatMcqStore(store: McqMasteryStore, sourceId = "legacy-mcq"): McqReplicaMap {
  const questions: McqShard["questions"] = {};
  for (const [key, record] of Object.entries(store || {})) {
    const attempts = Array.isArray(record?.attempts)
      ? record.attempts.filter((value: unknown): value is boolean => typeof value === "boolean")
      : [];
    if (!attempts.length && !(Number(record?.seen) > 0)) continue;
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

export function appendMcqMasteryAttempt(setId: string, questionId: string, success: boolean): boolean {
  let replicas = readMcqMasteryReplicas();
  if (Object.keys(replicas).length === 0) {
    replicas = migrateFlatMcqStore(readMcqMasteryStore());
  }
  const storage = getStorage();
  const previousSignature = storage.getItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE);
  const canUpdateProjectionIncrementally =
    previousSignature === mcqReplicaRevisionSignature(replicas);

  const deviceId = getMasteryDeviceId();
  const shard = replicas[deviceId] || { revision: 0, questions: {} };
  const key = `${setId}::${questionId}`;
  const record = shard.questions[key] || { seenBase: 0, events: [] };
  const causal = Object.fromEntries(
    Object.entries(replicas).map(([id, existing]) => [id, existing.revision])
  );
  const revision = shard.revision + 1;
  record.events = [...record.events, {
    id: `${deviceId}:${revision}`,
    deviceId,
    revision,
    causal,
    success: Boolean(success),
    timestamp: Date.now() + revision / 1e6
  }];
  shard.questions[key] = record;
  shard.revision = revision;
  replicas[deviceId] = shard;
  writeMcqMasteryReplicas(replicas);

  if (canUpdateProjectionIncrementally) {
    const projection = readMcqMasteryStore();
    projection[key] = flattenMcqQuestion(replicas, key);
    writeMcqMasteryStore(projection);
  } else {
    writeMcqMasteryStore(flattenMcqReplicas(replicas));
  }
  storage.setItem(STORAGE_KEY_MCQ_PROJECTION_SIGNATURE, mcqReplicaRevisionSignature(replicas));
  return true;
}

function validateWorkVector(vector: unknown): vector is WorkVector {
  return isRecord(vector) && Object.values(vector).every(validCounter);
}

export function readMasteryStore(): MasteryState {
  return readObject(STORAGE_KEY_MASTERY) as MasteryState;
}

export function writeMasteryStore(masteryState: MasteryState): void {
  getStorage().setItem(STORAGE_KEY_MASTERY, JSON.stringify(masteryState || {}));
}

/**
 * Read the pre-v4 browser store without changing it. It remains available as
 * an archive after migration so a failed migration never destroys user data.
 */
export function readLegacyMasteryStore(): LegacyMasteryStore {
  return readObject(STORAGE_KEY_LEGACY_MASTERY) as LegacyMasteryStore;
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

export function writeMasteryWorkClock(work: number): number {
  const value = Number.isFinite(work) && work >= 0 ? work : 0;
  getStorage().setItem(STORAGE_KEY_MASTERY_WORK, String(value));
  return value;
}

/** Version 7 adds context-scoped, mergeable conversion-factor flags. */
export function serializeMasteryPayload(masteryState: MasteryState, masteryWork = 0, extras: MasteryPayloadExtras = {}): string {
  const unitConversionReplicas = extras.unitConversionReplicas || readUnitConversionReplicas();
  const safeUnitConversionReplicas = validateUnitConversionReplicas(unitConversionReplicas)
    ? unitConversionReplicas
    : {};
  const unitConversionFlags = extras.unitConversionFlags || readUnitConversionFlags();
  const safeUnitConversionFlags = validateUnitConversionFlags(unitConversionFlags)
    ? unitConversionFlags
    : { version: 1, flags: {} };
  return JSON.stringify({
    version: 7,
    exportedAt: new Date().toISOString(),
    deviceId: extras.deviceId || getMasteryDeviceId(),
    masteryWork,
    masteryState,
    masteryReplicas: extras.masteryReplicas || readMasteryReplicas(),
    masteryWorkVector: extras.masteryWorkVector || readMasteryWorkVector(),
    mcqReplicas: extras.mcqReplicas || readMcqMasteryReplicas(),
    mcqMastery: flattenMcqReplicas(extras.mcqReplicas || readMcqMasteryReplicas()),
    unitConversionReplicas: safeUnitConversionReplicas,
    unitConversionMastery: flattenUnitConversionReplicas(safeUnitConversionReplicas),
    unitConversionFlags: safeUnitConversionFlags
  }, null, 2);
}

export function parseMasteryPayload(jsonStr: string): MasteryImportResult {
  try {
    const data: unknown = JSON.parse(jsonStr);
    if (!isRecord(data)) {
      return { success: false, reason: "Malformed mastery payload" };
    }

    if (data.version === 4) {
      const source = data.masteryState;
      const newState: Record<string, LegacyV4Record> = {};
      let validRecords = 0;
      if (isRecord(source)) {
        for (const [key, candidate] of Object.entries(source)) {
          if (!isRecord(candidate) ||
              !validCounter(candidate.successes) || !validCounter(candidate.failures) ||
              !validCounter(candidate.lastWork)) continue;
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
        ? data.mcqMastery as McqMasteryStore : null;
      if (validRecords === 0 && !mcqMastery) {
        return { success: false, reason: "No valid mastery records found in file" };
      }
      const exportedAt = typeof data.exportedAt === "string" ? data.exportedAt : undefined;
      if (exportedAt === undefined) return { success: true, version: 4, newState, masteryWork, mcqMastery };
      return { success: true, version: 4, newState, masteryWork, mcqMastery, exportedAt };
    }

    if (data.version !== 5 && data.version !== 6 && data.version !== 7) {
      return { success: false, reason: "Unsupported mastery model version" };
    }
    const unitConversionReplicas: unknown = data.version >= 6 ? data.unitConversionReplicas : {};
    const unitConversionFlags: unknown = data.version >= 7
      ? data.unitConversionFlags
      : { version: 1, flags: {} };
    // Legacy records without a timestamp cannot be ordered against real evidence.
    // Reject them explicitly instead of silently stamping 0.
    if (isRecord(data.masteryReplicas)) {
      for (const [deviceId, shard] of Object.entries(data.masteryReplicas)) {
        if (!isRecord(shard) || !isRecord(shard.records)) continue;
        for (const [key, record] of Object.entries(shard.records)) {
          if (isRecord(record) && record.lastReviewTimestamp === undefined) {
            return {
              success: false,
              reason: `Mastery record "${key}" on device "${deviceId}" is missing lastReviewTimestamp`
            };
          }
        }
      }
    }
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
  } catch (error) {
    return { success: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/** Merge two mastery replica maps by per-record timestamp (latest wins per key),
 *  never dropping a device shard or a record present on only one side. */
export function mergeMasteryReplicasByTimestamp(
  current: MasteryReplicaMap = {},
  incoming: MasteryReplicaMap = {}
): MergeResult<MasteryReplicaMap> {
  if (!validateMasteryReplicas(current) || !validateMasteryReplicas(incoming)) {
    return { success: false, reason: "Invalid mastery replica data" };
  }
  const merged: MasteryReplicaMap = { ...current };
  for (const [deviceId, shard] of Object.entries(incoming)) {
    const prior = merged[deviceId];
    if (!prior) {
      merged[deviceId] = { revision: shard.revision, records: { ...shard.records } };
      continue;
    }
    const records = { ...prior.records };
    for (const [key, record] of Object.entries(shard.records)) {
      const priorRecord = records[key];
      const incomingTs = record.lastReviewTimestamp;
      const priorTs = priorRecord ? priorRecord.lastReviewTimestamp : -1;
      if (!priorRecord || incomingTs > priorTs) {
        records[key] = record;
      }
      // tie or older: keep prior (stable, idempotent)
    }
    merged[deviceId] = {
      revision: Math.max(prior.revision, shard.revision),
      records
    };
  }
  return { success: true, value: merged };
}
