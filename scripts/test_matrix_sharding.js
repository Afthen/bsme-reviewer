/**
 * Deterministic derivation-matrix work inventory and CI partitioning.
 * Each topic contributes two step-system work items and three generator-mode
 * work items. Sharding these independently lets expensive topics span runners.
 */
export function buildMatrixWorkItems(topicIds) {
  if (!Array.isArray(topicIds) || topicIds.length === 0) {
    throw new TypeError("Matrix topic IDs must be a non-empty array.");
  }
  if (new Set(topicIds).size !== topicIds.length) {
    throw new Error("Matrix topic IDs must be unique.");
  }
  return topicIds.flatMap(topicId => [
    { topicId, layer: "steps", system: "SI" },
    { topicId, layer: "steps", system: "US" },
    { topicId, layer: "generator", mode: "SI" },
    { topicId, layer: "generator", mode: "US" },
    { topicId, layer: "generator", mode: "MIXED" }
  ]);
}

export function selectMatrixWorkShard(workItems, shardIndex, shardTotal) {
  if (!Array.isArray(workItems) || workItems.length === 0) {
    throw new TypeError("Matrix work items must be a non-empty array.");
  }
  if (!Number.isInteger(shardTotal) || shardTotal < 1) {
    throw new RangeError("Matrix shard total must be a positive integer.");
  }
  if (!Number.isInteger(shardIndex) || shardIndex < 0 || shardIndex >= shardTotal) {
    throw new RangeError("Matrix shard index must be within the shard total.");
  }
  const selected = workItems.filter((_, position) => position % shardTotal === shardIndex);
  if (selected.length === 0) {
    throw new RangeError(`Matrix shard ${shardIndex}/${shardTotal} contains no work items.`);
  }
  return selected;
}

/**
 * Assign an atomic verification case to exactly one deterministic shard.
 * Case ordinals are generated from the canonical matrix traversal, so no
 * topic/relation-sized work item can become an indivisible shard bottleneck.
 */
export function isMatrixCaseAssigned(caseOrdinal, shardIndex, shardTotal) {
  if (!Number.isSafeInteger(caseOrdinal) || caseOrdinal < 0) {
    throw new RangeError("Matrix case ordinal must be a non-negative safe integer.");
  }
  if (!Number.isInteger(shardTotal) || shardTotal < 1) {
    throw new RangeError("Matrix shard total must be a positive integer.");
  }
  if (!Number.isInteger(shardIndex) || shardIndex < 0 || shardIndex >= shardTotal) {
    throw new RangeError("Matrix shard index must be within the shard total.");
  }
  return caseOrdinal % shardTotal === shardIndex;
}

export function selectMatrixTopics(topicIds, { topicFilter = "" } = {}) {
  if (!Array.isArray(topicIds) || topicIds.length === 0) {
    throw new TypeError("Matrix topic IDs must be a non-empty array.");
  }
  if (topicFilter) {
    if (!topicIds.includes(topicFilter)) throw new Error(`Unknown MATRIX_TOPIC: ${topicFilter}`);
    return [topicFilter];
  }
  return [...topicIds];
}
