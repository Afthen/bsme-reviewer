/**
 * Owns the validated boundary for persisted learner topic and MCQ selections.
 */
export const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
export const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";
function readStringArray(storage, key) {
    try {
        const raw = storage.getItem(key);
        if (raw === null)
            return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return [];
        return parsed.filter((value) => typeof value === "string");
    }
    catch {
        return [];
    }
}
export function loadSelectedTopicIds(storage, hasTopic) {
    return readStringArray(storage, SELECTED_TOPICS_KEY).filter(hasTopic);
}
export function loadSelectedMcqIds(storage) {
    return readStringArray(storage, SELECTED_MCQS_KEY);
}
