/**
 * Shared topic access for context diagnostics.
 */
import { loadAllTopics } from "../../src/topics/index.js";
let cachedTopics = null;
export async function getTopics() {
    if (!cachedTopics) {
        const loaded = await loadAllTopics();
        cachedTopics = Array.isArray(loaded) ? loaded : Object.values(loaded);
    }
    return cachedTopics;
}
export function findTopic(topics, id) {
    if (!id)
        return null;
    const needle = id.trim().toLowerCase();
    return topics.find(topic => topic.id === id ||
        topic.id.toLowerCase() === needle ||
        topic.id.toLowerCase().includes(needle));
}
