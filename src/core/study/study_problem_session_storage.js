import { STUDY_PROBLEM_SESSION_STORAGE_KEY } from "@core/problem/problem_session.js";
/**
 * Returns the storage key for one queued problem activity.
 * Linked choose/apply activities share the scenario bundle's checkpoint.
 */
export function getStudyProblemSessionStorageKey(activity) {
    const identity = activity.bundleId || activity.activityId;
    return identity
        ? `${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${identity}`
        : STUDY_PROBLEM_SESSION_STORAGE_KEY;
}
/**
 * Returns the distinct problem-session keys owned by a study queue.
 */
export function getStudyProblemSessionStorageKeys(queue) {
    const keys = new Set([STUDY_PROBLEM_SESSION_STORAGE_KEY]);
    for (const activity of queue ?? []) {
        if (activity)
            keys.add(getStudyProblemSessionStorageKey(activity));
    }
    return [...keys];
}
/**
 * Lists the study problem-session namespace without touching unrelated learner data.
 */
export function listStudyProblemSessionStorageKeys(storage) {
    if (!storage)
        return [];
    const prefix = STUDY_PROBLEM_SESSION_STORAGE_KEY + ":";
    const keys = [];
    try {
        for (let index = 0; index < storage.length; index++) {
            const key = storage.key(index);
            if (key === STUDY_PROBLEM_SESSION_STORAGE_KEY || key?.startsWith(prefix)) {
                if (key !== null)
                    keys.push(key);
            }
        }
    }
    catch {
        return [];
    }
    return keys;
}
