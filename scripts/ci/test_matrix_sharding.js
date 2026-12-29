/**
 * Deterministic derivation-matrix work inventory and CI partitioning.
 * Pairwise work is split by topic/system/target; generator work by topic/mode/seed.
 * Weighted LPT scheduling distributes these independently across runners.
 */
export function buildMatrixWorkItems(topics, generatorSeeds) {
    if (!Array.isArray(topics) || topics.length === 0) {
        throw new TypeError("Matrix topics must be a non-empty array.");
    }
    const topicIds = topics.map(topic => topic?.id);
    if (topicIds.some(id => typeof id !== "string" || !id.trim())) {
        throw new TypeError("Every matrix topic requires a non-empty ID.");
    }
    if (new Set(topicIds).size !== topicIds.length) {
        throw new Error("Matrix topic IDs must be unique.");
    }
    if (!Array.isArray(generatorSeeds) || generatorSeeds.length === 0 ||
        generatorSeeds.some(seed => !Number.isInteger(seed)) ||
        new Set(generatorSeeds).size !== generatorSeeds.length) {
        throw new TypeError("Generator seeds must be a non-empty array of unique integers.");
    }
    return topics.flatMap(topic => {
        if (!topic.varsDb || !Array.isArray(topic.solverRelations)) {
            throw new TypeError(`Topic ${topic.id} is missing varsDb or solverRelations.`);
        }
        const items = [];
        for (const system of ["SI", "US"]) {
            const targets = new Set();
            for (const relation of topic.solverRelations) {
                const nodes = relation.variants?.[system]?.nodes || relation.nodes || [];
                for (const targetVar of nodes) {
                    if (!topic.varsDb[targetVar]?.isConstant)
                        targets.add(targetVar);
                }
            }
            for (const targetVar of targets) {
                items.push({ topicId: topic.id, layer: "steps", system, targetVar });
            }
        }
        for (const mode of ["SI", "US", "MIXED"]) {
            for (const seed of generatorSeeds) {
                items.push({ topicId: topic.id, layer: "generator", mode, seed });
            }
        }
        return items;
    });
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
    if (layer === "steps" && (system !== "SI" && system !== "US" ||
        typeof item.targetVar !== "string" || topic.varsDb[item.targetVar]?.isConstant)) {
        throw new RangeError(`Invalid step-target work item: ${system}/${item.targetVar}`);
    }
    if (layer === "generator" && (!["SI", "US", "MIXED"].includes(item.mode) ||
        !Number.isInteger(item.seed))) {
        throw new RangeError(`Invalid generator work item: ${item.mode}/${item.seed}`);
    }
    if (layer !== "steps" && layer !== "generator") {
        throw new RangeError(`Unknown matrix work-item layer: ${layer}`);
    }
    let weight = 0;
    for (const relation of topic.solverRelations) {
        const variant = system ? relation.variants?.[system] : null;
        const nodes = [...new Set(variant?.nodes || relation.nodes || [])];
        if (layer === "steps" && !nodes.includes(item.targetVar))
            continue;
        const targets = layer === "steps"
            ? [item.targetVar]
            : nodes.filter(key => !topic.varsDb[key]?.isConstant);
        if (targets.length === 0)
            continue;
        const formula = variant?.baseFormula || relation.baseFormula || "";
        const operators = (formula.match(/[+*/^()-]/g) || []).length;
        const formulaFactor = 1 + Math.log2(formula.length + 1) / 8 + operators / 32;
        const nodeCount = nodes.length;
        if (layer === "steps") {
            const pairCount = nodeCount * (nodeCount - 1) / 2;
            const estimatedRows = Math.max(1, 1 + pairCount * 4 + nodeCount * 2);
            weight += estimatedRows * formulaFactor * 2;
        }
        else {
            weight += targets.length * (1 + nodeCount * 2) * formulaFactor;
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
            if (loads[index] < loads[target])
                target = index;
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
        if (!topicIds.includes(topicFilter))
            throw new Error(`Unknown MATRIX_TOPIC: ${topicFilter}`);
        return [topicFilter];
    }
    return [...topicIds];
}
