/**
 * Deterministically partitions a canonical topic-ID inventory across CI shards.
 * Modulo assignment guarantees each input position belongs to exactly one shard.
 */
export function selectMatrixTopicShard(topicIds, shardIndex, shardTotal) {
  if (!Array.isArray(topicIds)) throw new TypeError("Matrix topic IDs must be an array.");
  if (!Number.isInteger(shardTotal) || shardTotal < 1) {
    throw new RangeError("Matrix shard total must be a positive integer.");
  }
  if (!Number.isInteger(shardIndex) || shardIndex < 0 || shardIndex >= shardTotal) {
    throw new RangeError("Matrix shard index must be within the shard total.");
  }

  const selected = topicIds.filter((_, position) => position % shardTotal === shardIndex);
  if (selected.length === 0) {
    throw new RangeError(`Matrix shard ${shardIndex}/${shardTotal} contains no topics.`);
  }
  return selected;
}

/**
 * Resolve local single-topic diagnostics or a CI shard from environment-shaped
 * inputs. Full local runs retain the complete topic inventory by default.
 */
export function selectMatrixTopics(topicIds, {
  topicFilter = "",
  shardIndex,
  shardTotal
} = {}) {
  if (!Array.isArray(topicIds)) throw new TypeError("Matrix topic IDs must be an array.");
  if (topicFilter) {
    if (shardIndex !== undefined || shardTotal !== undefined) {
      throw new Error("MATRIX_TOPIC cannot be combined with matrix shard settings.");
    }
    if (!topicIds.includes(topicFilter)) throw new Error(`Unknown MATRIX_TOPIC: ${topicFilter}`);
    return [topicFilter];
  }
  if (shardIndex === undefined && shardTotal === undefined) return [...topicIds];
  if (shardIndex === undefined || shardTotal === undefined) {
    throw new Error("Matrix shard index and total must be provided together.");
  }
  return selectMatrixTopicShard(topicIds, Number(shardIndex), Number(shardTotal));
}
