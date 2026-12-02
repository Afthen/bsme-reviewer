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

/**
 * Estimate relative verification cost without executing the tests.
 * Step work scales with pairwise unit combinations, solvable targets, and
 * relation complexity; generator work scales with the generated solution
 * surface. The estimate only affects scheduling, never test inclusion.
 */
export function estimateMatrixWorkItemWeight(topic, item) {
  if (!topic || !topic.varsDb || !Array.isArray(topic.solverRelations) || !item) {
    throw new TypeError("A topic and matrix work item are required for workload estimation.");
  }
  const layer = item.layer;
  const system = layer === "steps" ? item.system : null;
  if (layer === "steps" && system !== "SI" && system !== "US") {
    throw new RangeError(`Invalid step-system work item: ${system}`);
  }
  if (layer === "generator" && !["SI", "US", "MIXED"].includes(item.mode)) {
    throw new RangeError(`Invalid generator-mode work item: ${item.mode}`);
  }
  if (layer !== "steps" && layer !== "generator") {
    throw new RangeError(`Unknown matrix work-item layer: ${layer}`);
  }

  let weight = 0;
  for (const relation of topic.solverRelations) {
    const variant = system ? relation.variants?.[system] : null;
    const nodes = [...new Set(variant?.nodes || relation.nodes || [])]
      .filter(key => topic.varsDb[key]);
    const targets = nodes.filter(key => !topic.varsDb[key]?.isConstant);
    if (targets.length === 0) continue;

    const formula = variant?.baseFormula || relation.baseFormula || "";
    const operators = (formula.match(/[+*/^()-]/g) || []).length;
    const formulaFactor = 1 + Math.log2(formula.length + 1) / 8 + operators / 32;
    const nodeCount = nodes.length;

    if (layer === "steps") {
      const pairCount = nodeCount * (nodeCount - 1) / 2;
      const estimatedRows = Math.max(1, 1 + pairCount * 4 + nodeCount * 2);
      weight += targets.length * estimatedRows * formulaFactor * 2;
    } else {
      weight += targets.length * (1 + nodeCount * 2) * formulaFactor * 6;
    }
  }

  return Math.max(1, weight * (1 + topic.solverRelations.length / 100));
}

/** Deterministic longest-processing-time partitioning with stable tie breaks. */
export function partitionMatrixWorkItems(workItems, weights, partitionCount) {
  if (!Array.isArray(workItems) || workItems.length === 0) {
    throw new TypeError("Matrix work items must be a non-empty array.");
  }
  if (!Array.isArray(weights) || weights.length !== workItems.length ||
      weights.some(weight => !Number.isFinite(weight) || weight <= 0)) {
    throw new TypeError("Every matrix work item requires one finite positive workload weight.");
  }
  if (!Number.isInteger(partitionCount) || partitionCount < 1) {
    throw new RangeError("Matrix partition count must be a positive integer.");
  }

  const partitions = Array.from({ length: partitionCount }, () => []);
  const loads = Array(partitionCount).fill(0);
  const ordered = workItems.map((item, index) => ({ item, index, weight: weights[index] }))
    .sort((a, b) => b.weight - a.weight || a.index - b.index);

  for (const entry of ordered) {
    let target = 0;
    for (let index = 1; index < loads.length; index++) {
      if (loads[index] < loads[target]) target = index;
    }
    partitions[target].push(entry.item);
    loads[target] += entry.weight;
  }

  return { partitions, loads };
}

export function selectMatrixWorkShard(workItems, shardIndex, shardTotal, weights = null) {
  if (!Array.isArray(workItems) || workItems.length === 0) {
    throw new TypeError("Matrix work items must be a non-empty array.");
  }
  if (!Number.isInteger(shardTotal) || shardTotal < 1) {
    throw new RangeError("Matrix shard total must be a positive integer.");
  }
  if (!Number.isInteger(shardIndex) || shardIndex < 0 || shardIndex >= shardTotal) {
    throw new RangeError("Matrix shard index must be within the shard total.");
  }

  const selected = weights
    ? partitionMatrixWorkItems(workItems, weights, shardTotal).partitions[shardIndex]
    : workItems.filter((_, position) => position % shardTotal === shardIndex);
  if (selected.length === 0) {
    throw new RangeError(`Matrix shard ${shardIndex}/${shardTotal} contains no work items.`);
  }
  return selected;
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
