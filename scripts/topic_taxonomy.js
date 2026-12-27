/**
 * Canonical topic taxonomy resolver.
 *
 * Category identity is declared by topic metadata. Filesystem locations are
 * intentionally absent from this contract: directory moves must not change
 * learner-facing taxonomy.
 */
export function resolveTopicCategoryPath(topic) {
  if (!topic || typeof topic !== "object" || Array.isArray(topic)) {
    throw new TypeError("Topic metadata must be an object.");
  }
  if (topic.categoryPath !== undefined && !Array.isArray(topic.categoryPath)) {
    throw new Error(`Topic "${topic.id}" categoryPath must be an array of strings.`);
  }
  const declared = Array.isArray(topic.categoryPath)
    ? [...topic.categoryPath]
    : (topic.category ? [topic.category] : []);
  if (declared.some(part => typeof part !== "string" || !part.trim())) {
    throw new Error(`Topic "${topic.id}" has an invalid categoryPath; use non-empty strings.`);
  }
  if (topic.category != null && topic.category !== (declared[0] ?? null)) {
    throw new Error(
      `Topic "${topic.id}" category must equal categoryPath[0] for legacy consumers.`
    );
  }
  return declared;
}
