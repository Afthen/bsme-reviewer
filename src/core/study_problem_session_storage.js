import { STUDY_PROBLEM_SESSION_STORAGE_KEY } from "./problem_session.js";
/**
 * Returns the distinct problem-session keys owned by a study queue.
 */
export function getStudyProblemSessionStorageKeys(queue) {
    const keys = new Set([STUDY_PROBLEM_SESSION_STORAGE_KEY]);
    for (const activity of queue ?? []) {
        if (!activity)
            continue;
        const identity = activity.bundleId || activity.activityId;
        if (identity)
            keys.add(`${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${identity}`);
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
