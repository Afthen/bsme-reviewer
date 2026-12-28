import { combineMasterySummaries, summarizeMasteryMaterial } from "../mastery/aggregation.js";
function makeNode(id, label, type, extra = {}) {
    return { id, label, type, children: [], topicIds: [], mcqIds: [], ...extra, _childMap: new Map() };
}
function getOrCreate(parent, key, id, label, type, extra = {}) {
    const childMap = parent._childMap;
    if (!childMap)
        throw new Error("Topic mastery tree is already finalized.");
    const existing = childMap.get(key);
    if (existing)
        return existing;
    const node = makeNode(id, label, type, extra);
    childMap.set(key, node);
    parent.children.push(node);
    return node;
}
/**
 * Builds Subject -> registry-derived category paths -> typed curriculum leaves.
 * The generated topic manifest supplies topic taxonomy and formula projection;
 * the independent MCQ manifest supplies MCQ-bank taxonomy and leaves. Neither
 * registry is copied into the other's content or persistence model.
 */
export function buildTopicMasteryTree(manifest = [], topics = [], mcqManifests = []) {
    const topicsById = new Map(topics.filter(Boolean).map(topic => [topic.id, topic]));
    const roots = new Map();
    for (const entry of manifest) {
        if (!entry || typeof entry.id !== "string")
            continue;
        const subjectName = entry.subject || "General Engineering";
        if (!roots.has(subjectName)) {
            roots.set(subjectName, makeNode("subject:" + subjectName, subjectName, "subject"));
        }
        const subjectNode = roots.get(subjectName);
        if (!subjectNode)
            continue;
        let parent = subjectNode;
        const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
            ? entry.categoryPath
            : (entry.category ? [entry.category] : []);
        for (let i = 0; i < categoryPath.length; i++) {
            const segment = String(categoryPath[i] ?? "").trim();
            if (!segment)
                continue;
            const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
            parent = getOrCreate(parent, "category:" + segment, "category:" + subjectName + ":" + pathKey, segment, "category");
        }
        const topicNode = getOrCreate(parent, "topic:" + entry.id, "topic:" + entry.id, entry.title || entry.id, "topic", { topicId: entry.id });
        topicNode.topicIds = [entry.id];
        const equationProjection = topicsById.get(entry.id);
        topicNode.topic = equationProjection
            ? {
                ...equationProjection,
                title: entry.title || equationProjection.title || entry.id,
                subject: entry.subject || equationProjection.subject || null,
                category: entry.category ?? equationProjection.category ?? null,
                categoryPath: Array.isArray(entry.categoryPath)
                    ? entry.categoryPath
                    : (equationProjection.categoryPath || [])
            }
            : null;
        const topic = topicNode.topic;
        const seenEquations = new Set();
        for (const equation of topic?.equations || []) {
            if (!equation || typeof equation !== "object")
                continue;
            const masteryKey = equation.masteryId || equation.id;
            if (!masteryKey || seenEquations.has(masteryKey))
                continue;
            seenEquations.add(masteryKey);
            const formulaData = {
                equation,
                topic,
                ...(equation.materialWeight !== undefined ? { materialWeight: equation.materialWeight } : {})
            };
            topicNode.children.push(makeNode("formula:" + entry.id + ":" + masteryKey, equation.name || equation.id || "Unnamed formula", "formula", formulaData));
        }
    }
    // MCQ banks share the visible taxonomy and parent-selection behavior, but
    // remain typed leaves owned by the independent MCQ registry and engine.
    for (const entry of mcqManifests) {
        if (!entry || typeof entry.id !== "string")
            continue;
        const subjectName = entry.subject || "General Engineering";
        if (!roots.has(subjectName)) {
            roots.set(subjectName, makeNode("subject:" + subjectName, subjectName, "subject"));
        }
        const root = roots.get(subjectName);
        if (!root)
            continue;
        let parent = root;
        const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
            ? entry.categoryPath
            : (entry.category ? [entry.category] : []);
        for (let i = 0; i < categoryPath.length; i++) {
            const segment = String(categoryPath[i] ?? "").trim();
            if (!segment)
                continue;
            const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
            parent = getOrCreate(parent, "category:" + segment, "category:" + subjectName + ":" + pathKey, segment, "category");
        }
        const bankNode = getOrCreate(parent, "mcq:" + entry.id, "mcq:" + entry.id, entry.title || entry.id, "mcq-set", { mcqId: entry.id, bank: entry });
        bankNode.mcqIds = [entry.id];
    }
    function finalize(node) {
        if (node.type !== "formula") {
            // Aggregate only after descendants have finalized their typed IDs;
            // otherwise a parent cannot select its complete topic/MCQ subtree.
            node.children.forEach(finalize);
            node.topicIds = node.type === "topic" && node.topicId
                ? [node.topicId]
                : [...new Set(node.children.flatMap(child => child.topicIds))];
            node.mcqIds = node.type === "mcq-set" && node.mcqId
                ? [node.mcqId]
                : [...new Set(node.children.flatMap(child => child.mcqIds))];
        }
        delete node._childMap;
    }
    const tree = [...roots.values()];
    tree.forEach(finalize);
    return tree;
}
/** One post-order pass computes formula leaves and conserves material summaries at taxonomy ancestors. */
export function summarizeTopicMasteryTree(tree, getMastery = () => 0) {
    const summaries = new Map();
    function visit(node) {
        let summary;
        if (node.type === "mcq-set") {
            summary = combineMasterySummaries([]);
        }
        else if (node.type === "formula") {
            summary = summarizeMasteryMaterial([{
                    equation: node.equation ?? {},
                    topic: node.topic ?? null,
                    ...(node.materialWeight !== undefined ? { materialWeight: node.materialWeight } : {})
                }], getMastery);
        }
        else {
            summary = combineMasterySummaries(node.children.map(visit));
        }
        summaries.set(node.id, summary);
        return summary;
    }
    tree.forEach(visit);
    return summaries;
}
/** Stable presentation score derived from pooled evidence and conserved material contributions. */
export function recursiveDisplayScore(summary) {
    if (!summary)
        return 0;
    if (Number.isFinite(summary.selectionMastery)) {
        return Math.max(0, Math.min(1, summary.selectionMastery));
    }
    const contributions = summary.contributions;
    if (!(contributions instanceof Map))
        return 0;
    let scoreSum = 0;
    let materialWeight = 0;
    for (const contribution of contributions.values()) {
        const weight = Number.isFinite(contribution?.weight) ? Math.max(0, contribution.weight) : 0;
        materialWeight += weight;
        const selectionMastery = Number.isFinite(contribution?.selectionMastery)
            ? contribution.selectionMastery
            : (contribution?.hasEvidence && Number.isFinite(contribution?.score) ? contribution.score : 0);
        scoreSum += weight * Math.max(0, Math.min(1, selectionMastery));
    }
    return materialWeight > 0 ? scoreSum / materialWeight : 0;
}
function isReadonlyMap(value) {
    return value instanceof Map;
}
function mcqMasteryEntry(mcqMasteryById, id) {
    if (!mcqMasteryById)
        return undefined;
    return isReadonlyMap(mcqMasteryById) ? mcqMasteryById.get(id) : mcqMasteryById[id];
}
function aggregateMcqMastery(ids, mcqMasteryById) {
    let total = 0;
    let encountered = 0;
    let weightedScore = 0;
    for (const id of ids || []) {
        const entry = mcqMasteryEntry(mcqMasteryById, id);
        if (!entry)
            continue;
        const bankTotal = Math.max(0, Math.trunc(Number(entry.total) || 0));
        const bankObserved = Math.max(0, Math.min(bankTotal, Math.trunc(Number(entry.seen) || 0)));
        const bankScore = Math.max(0, Math.min(1, Number(entry.mastery) || 0));
        total += bankTotal;
        encountered += bankObserved;
        weightedScore += bankScore * bankTotal;
    }
    return {
        score: total > 0 ? weightedScore / total : 0,
        total,
        observed: 0,
        encountered,
        attempted: 0,
        decayed: 0,
        unassessed: 0,
        hasEvidence: false
    };
}
export function masteryPresentationForNode(node, summary, mcqMasteryById) {
    const topicIds = Array.isArray(node.topicIds) ? node.topicIds : [];
    const mcqIds = Array.isArray(node.mcqIds) ? node.mcqIds : [];
    // Pure-MCQ subtrees use an MCQ-only internal review-priority score for ordering.
    // The learner-facing row exposes recorded-activity coverage only; it never
    // presents that internal score as an MCQ mastery estimate.
    if (topicIds.length === 0 && mcqIds.length > 0) {
        return aggregateMcqMastery(mcqIds, mcqMasteryById);
    }
    return {
        score: recursiveDisplayScore(summary),
        total: Math.max(0, Number(summary?.total) || 0),
        observed: Math.max(0, Number(summary?.observed) || 0),
        encountered: 0,
        attempted: Math.max(0, Number(summary?.attempted) || 0),
        decayed: Math.max(0, Number(summary?.decayed) || 0),
        unassessed: Math.max(0, Number(summary?.unassessed) || 0),
        hasEvidence: Boolean(summary?.hasEvidence)
    };
}
/** Sort every sibling collection from lowest to highest mastery with stable label/id tie-breaks. */
export function sortTopicMasteryTree(tree = [], summaries = new Map(), mcqMasteryById = new Map()) {
    const scoreOf = (node) => masteryPresentationForNode(node, summaries.get(node.id), mcqMasteryById).score;
    const compareText = (left, right) => {
        const a = String(left ?? "");
        const b = String(right ?? "");
        return a < b ? -1 : a > b ? 1 : 0;
    };
    function sortSiblings(nodes) {
        nodes.sort((a, b) => (scoreOf(a) - scoreOf(b)) ||
            compareText(a.label, b.label) ||
            compareText(a.id, b.id));
        for (const node of nodes) {
            if (Array.isArray(node.children) && node.children.length > 0)
                sortSiblings(node.children);
        }
    }
    sortSiblings(tree);
    return tree;
}
