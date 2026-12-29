function isTopicTaxonomyInput(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function resolveTopicCategoryPath(topic) {
    if (!isTopicTaxonomyInput(topic)) {
        throw new TypeError("Topic metadata must be an object.");
    }
    if (topic.categoryPath !== undefined && !Array.isArray(topic.categoryPath)) {
        throw new Error(`Topic "${String(topic.id)}" categoryPath must be an array of strings.`);
    }
    const declared = Array.isArray(topic.categoryPath)
        ? [...topic.categoryPath]
        : (topic.category ? [topic.category] : []);
    const strings = [];
    for (const part of declared) {
        if (typeof part !== "string" || !part.trim()) {
            throw new Error(`Topic "${String(topic.id)}" has an invalid categoryPath; use non-empty strings.`);
        }
        strings.push(part);
    }
    if (topic.category != null && topic.category !== (strings[0] ?? null)) {
        throw new Error(`Topic "${String(topic.id)}" category must equal categoryPath[0] for legacy consumers.`);
    }
    return strings;
}
