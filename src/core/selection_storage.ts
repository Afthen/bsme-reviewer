/**
 * Owns the validated boundary for persisted learner topic and MCQ selections.
 */
export const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
export const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";

type StorageReader = Pick<Storage, "getItem">;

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

export function loadSelectedTopicIds(
  storage: StorageReader,
  hasTopic: (id: string) => boolean
): string[] {
  return readStringArray(storage, SELECTED_TOPICS_KEY).filter(hasTopic);
}

export function loadSelectedMcqIds(storage: StorageReader): string[] {
  return readStringArray(storage, SELECTED_MCQS_KEY);
}
