import type { StudyQueueItem } from "./study_session.js";
import { STUDY_PROBLEM_SESSION_STORAGE_KEY } from "./problem_session.js";

type StudyProblemActivity = Pick<StudyQueueItem, "activityId" | "bundleId">;
type StorageKeyReader = Pick<Storage, "length" | "key">;

/**
 * Returns the distinct problem-session keys owned by a study queue.
 */
export function getStudyProblemSessionStorageKeys(
  queue: readonly (StudyProblemActivity | null | undefined)[] | null | undefined
): string[] {
  const keys = new Set<string>([STUDY_PROBLEM_SESSION_STORAGE_KEY]);
  for (const activity of queue ?? []) {
    if (!activity) continue;
    const identity = activity.bundleId || activity.activityId;
    if (identity) keys.add(`${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${identity}`);
  }
  return [...keys];
}

/**
 * Lists the study problem-session namespace without touching unrelated learner data.
 */
export function listStudyProblemSessionStorageKeys(
  storage: StorageKeyReader | null | undefined
): string[] {
  if (!storage) return [];
  const prefix = STUDY_PROBLEM_SESSION_STORAGE_KEY + ":";
  const keys: string[] = [];
  try {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key === STUDY_PROBLEM_SESSION_STORAGE_KEY || key?.startsWith(prefix)) {
        if (key !== null) keys.push(key);
      }
    }
  } catch {
    return [];
  }
  return keys;
}
