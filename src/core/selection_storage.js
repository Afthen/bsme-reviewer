/**
 * Owns the validated boundary for persisted learner topic and MCQ selections.
 */
export const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
export const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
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
function normalizeIds(candidate, isKnown) {
    if (!Array.isArray(candidate))
        return [];
    const seen = new Set();
    const ids = [];
    for (const value of candidate) {
        if (typeof value !== "string" || seen.has(value) || !isKnown(value))
            continue;
        seen.add(value);
        ids.push(value);
    }
    return ids;
}
function sameIds(left, right) {
    return left.length === right.length && left.every((id, index) => id === right[index]);
}
/** Normalize untrusted curriculum UI selections and compare them without delimiter collisions. */
export function normalizeCurriculumSelection(selection, currentTopicIds, currentMcqIds, isKnownTopic, isKnownMcq) {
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
export function loadSelectedTopicIds(storage, hasTopic) {
    return readStringArray(storage, SELECTED_TOPICS_KEY).filter(hasTopic);
}
export function loadSelectedMcqIds(storage) {
    return readStringArray(storage, SELECTED_MCQS_KEY);
}
