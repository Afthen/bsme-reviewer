import { relationMaterialWeight, summarizeMasteryMaterial, combineMasterySummaries } from "../../mastery/aggregation.js";
import { normalizeSelectionMasses, sampleCategoricalIndex } from "../../mastery/statistics.js";
/** Material allocated to one topic leaf for a relation. */
export function relationShare(equation, topic = null) {
    return relationMaterialWeight(equation, topic);
}
/** Expected pooled weakness for one topic's assessable formula material. */
export function topicScore(relations = [], getMastery = () => 0, topic = null) {
    const material = relations.map(equation => ({
        equation,
        topic,
        materialWeight: relationMaterialWeight(equation, topic)
    }));
    const summary = summarizeMasteryMaterial(material, getMastery);
    return summary.materialWeight > 0 ? 1 - summary.score : 0.5;
}
function makeNode(id, type, topic = null) {
    return {
        id,
        type,
        topic,
        children: [],
        childMap: new Map(),
        masterySummary: null
    };
}
function getOrCreateChild(parent, key, id, type) {
    let child = parent.childMap.get(key);
    if (!child) {
        child = makeNode(id, type);
        parent.childMap.set(key, child);
        parent.children.push(child);
    }
    return child;
}
function resolverFor(topic, getMasteryFor) {
    const candidate = getMasteryFor(topic);
    return typeof candidate === "function" ? candidate : () => 0.5;
}
function metadataWeights(materialManifest = []) {
    const result = new Map();
    for (const entry of Array.isArray(materialManifest) ? materialManifest : []) {
        if (!entry || typeof entry.id !== "string")
            continue;
        const equations = new Map();
        for (const equation of Array.isArray(entry.equations) ? entry.equations : []) {
            if (!equation || equation.mastery === false)
                continue;
            const key = equation.masteryId || equation.id || "";
            if (key && !equations.has(key) && Number(equation.materialWeight) > 0) {
                equations.set(key, Number(equation.materialWeight));
            }
        }
        result.set(entry.id, equations);
    }
    return result;
}
function topicMaterial(topic, weightsByTopic) {
    const weights = weightsByTopic.get(topic.id);
    return (Array.isArray(topic.equations) ? topic.equations : [])
        .filter(equation => equation && equation.mastery !== false)
        .map(equation => {
        const key = equation.masteryId || equation.id || "";
        const projectedWeight = weights?.get(key);
        return {
            equation,
            topic,
            ...(typeof projectedWeight === "number" && Number.isFinite(projectedWeight)
                ? { materialWeight: projectedWeight }
                : { materialWeight: relationMaterialWeight(equation, topic) })
        };
    });
}
/**
 * Build the recursive selection tree. A shared identity has one evidence
 * posterior and one mastery value wherever it appears in the taxonomy.
 */
function buildSelectionTree(topics, manifest, getMasteryFor, materialManifest) {
    const manifestById = new Map((Array.isArray(manifest) ? manifest : [])
        .filter(entry => entry && typeof entry.id === "string")
        .map((entry) => [entry.id, entry]));
    const weightsByTopic = metadataWeights(materialManifest);
    const resolvers = new Map();
    const materials = new Map();
    const addedTopics = new Set();
    const processedTopics = new Set();
    for (const topic of topics) {
        if (!topic || typeof topic.id !== "string" || addedTopics.has(topic.id))
            continue;
        addedTopics.add(topic.id);
        const resolver = resolverFor(topic, getMasteryFor);
        resolvers.set(topic.id, resolver);
        const material = topicMaterial(topic, weightsByTopic);
        materials.set(topic.id, material);
    }
    const root = makeNode("root", "root");
    for (const topic of topics) {
        if (!topic || typeof topic.id !== "string" || !addedTopics.has(topic.id) || processedTopics.has(topic.id))
            continue;
        processedTopics.add(topic.id);
        const metadata = manifestById.get(topic.id) || topic;
        const subject = String(metadata.subject || topic.subject || "General Engineering").trim()
            || "General Engineering";
        let subjectNode = getOrCreateChild(root, subject, `subject:${subject}`, "subject");
        const categoryPath = Array.isArray(metadata.categoryPath)
            ? metadata.categoryPath
            : (metadata.category ? [metadata.category] : []);
        for (let depth = 0; depth < categoryPath.length; depth++) {
            const segment = String(categoryPath[depth] ?? "").trim();
            if (!segment)
                continue;
            subjectNode = getOrCreateChild(subjectNode, segment, `category:${subject}:${categoryPath.slice(0, depth + 1).join("/")}`, "category");
        }
        const leaf = getOrCreateChild(subjectNode, `topic:${topic.id}`, `topic:${topic.id}`, "topic");
        leaf.topic = topic;
        const material = materials.get(topic.id) || [];
        const resolver = resolvers.get(topic.id) || (() => 0.5);
        leaf.masterySummary = summarizeMasteryMaterial(material, resolver);
        // The selection transform uses the same expected mastery as the UI.
    }
    function summarizeBranch(node) {
        if (node.type === "topic")
            return node;
        for (const child of node.children)
            summarizeBranch(child);
        node.masterySummary = combineMasterySummaries(node.children.map(child => child.masterySummary).filter((summary) => summary !== null));
        return node;
    }
    summarizeBranch(root);
    return root;
}
/**
 * Normalize sibling branches by extensive unmastered material. Because child
 * material partitions parent material, conditional probabilities telescope
 * down the hierarchy and remain invariant under arbitrary regrouping.
 */
function childProbabilities(children) {
    return normalizeSelectionMasses(children.map(child => child.masterySummary?.weaknessMass || 0), children.map(child => child.masterySummary?.materialWeight || 0));
}
function sampleChild(children, rng) {
    if (!children.length)
        return null;
    if (children.length === 1)
        return children[0] ?? null;
    const index = sampleCategoricalIndex(childProbabilities(children), rng);
    return index >= 0 ? (children[index] ?? null) : null;
}
/** Deterministic topic probabilities implied by the recursive selection law. */
export function getTopicSelectionDistribution(topics = [], getMasteryFor = () => () => 0.5, manifest = [], materialManifest = []) {
    if (!Array.isArray(topics) || topics.length === 0)
        return [];
    const tree = buildSelectionTree(topics, manifest, getMasteryFor, materialManifest);
    const distribution = [];
    function collect(node, inheritedProbability) {
        if (node.type === "topic") {
            if (!node.topic)
                return;
            distribution.push({
                topic: node.topic,
                topicId: node.topic?.id || node.id,
                probability: inheritedProbability
            });
            return;
        }
        const probabilities = childProbabilities(node.children || []);
        node.children.forEach((child, index) => {
            collect(child, inheritedProbability * (probabilities[index] || 0));
        });
    }
    collect(tree, 1);
    return distribution;
}
/**
 * Select by recursively sampling Subject -> arbitrary category depth -> Topic.
 * The fifth argument is the generated per-topic equation/material projection.
 */
export function pickWeakestTopic(topics = [], getMasteryFor = () => () => 0.5, manifest = [], rng = Math.random, materialManifest = []) {
    if (!Array.isArray(topics) || topics.length === 0)
        return null;
    const tree = buildSelectionTree(topics, manifest, getMasteryFor, materialManifest);
    let node = tree;
    while (node.children.length > 0) {
        const selected = sampleChild(node.children, rng);
        if (!selected)
            return null;
        node = selected;
        if (node.type === "topic")
            return node.topic;
    }
    return null;
}
