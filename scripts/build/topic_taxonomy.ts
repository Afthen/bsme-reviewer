/**
 * Canonical topic taxonomy resolver.
 *
 * Category identity is declared by topic metadata. Filesystem locations are
 * intentionally absent from this contract: directory moves must not change
 * learner-facing taxonomy.
 */
interface TopicTaxonomyInput {
  readonly id?: unknown;
  readonly categoryPath?: unknown;
  readonly category?: unknown;
}

function isTopicTaxonomyInput(value: unknown): value is TopicTaxonomyInput {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function resolveTopicCategoryPath(topic: unknown): string[] {
  if (!isTopicTaxonomyInput(topic)) {
    throw new TypeError("Topic metadata must be an object.");
  }
  if (topic.categoryPath !== undefined && !Array.isArray(topic.categoryPath)) {
    throw new Error(`Topic "${String(topic.id)}" categoryPath must be an array of strings.`);
  }
  const declared: unknown[] = Array.isArray(topic.categoryPath)
    ? [...topic.categoryPath]
    : (topic.category ? [topic.category] : []);
  const strings: string[] = [];
  for (const part of declared) {
    if (typeof part !== "string" || !part.trim()) {
      throw new Error(`Topic "${String(topic.id)}" has an invalid categoryPath; use non-empty strings.`);
    }
    strings.push(part);
  }
  if (topic.category != null && topic.category !== (strings[0] ?? null)) {
    throw new Error(
      `Topic "${String(topic.id)}" category must equal categoryPath[0] for legacy consumers.`
    );
  }
  return strings;
}
