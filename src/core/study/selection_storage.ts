/**
 * Owns the validated boundary for persisted learner topic and MCQ selections.
 */
export const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
export const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";

type StorageReader = Pick<Storage, "getItem">;

export interface NormalizedCurriculumSelection {
  readonly topicIds: string[];
  readonly mcqIds: string[];
  readonly topicsChanged: boolean;
  readonly mcqsChanged: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStringArray(storage: StorageReader, key: string): string[] {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value: unknown): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

function normalizeIds(candidate: unknown, isKnown: (id: string) => boolean): string[] {
  if (!Array.isArray(candidate)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const value of candidate) {
    if (typeof value !== "string" || seen.has(value) || !isKnown(value)) continue;
    seen.add(value);
    ids.push(value);
  }
  return ids;
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** Normalize untrusted curriculum UI selections and compare them without delimiter collisions. */
export function normalizeCurriculumSelection(
  selection: unknown,
  currentTopicIds: readonly string[],
  currentMcqIds: readonly string[],
  isKnownTopic: (id: string) => boolean,
  isKnownMcq: (id: string) => boolean
): NormalizedCurriculumSelection {
  const input = isRecord(selection) ? selection : {};
  const topicIds = normalizeIds(input.topicIds, isKnownTopic);
  const mcqIds = normalizeIds(input.mcqIds, isKnownMcq);
  return {
    topicIds,
    mcqIds,
    topicsChanged: !sameIds(topicIds, currentTopicIds),
    mcqsChanged: !sameIds(mcqIds, currentMcqIds)
  };
}

export function loadSelectedTopicIds(
  storage: StorageReader,
  hasTopic: (id: string) => boolean
): string[] {
  return readStringArray(storage, SELECTED_TOPICS_KEY).filter(hasTopic);
}

export function loadSelectedMcqIds(storage: StorageReader): string[] {
  return readStringArray(storage, SELECTED_MCQS_KEY);
}
