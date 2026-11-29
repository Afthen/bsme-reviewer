/**
 * src/core/topic_mix.js
 * Cross-topic weak-point targeting for generated-problem review sessions.
 *
 * Topic selection follows the generated filesystem ontology:
 *   Subject -> category folders (at arbitrary depth) -> Topic.
 *
 * At each sibling set, selection weight is the complement of descendant
 * material mastery. The selector descends one branch at a time rather than
 * flattening all selected topics into a global pool.
 */
import { phi } from "../mastery/constants.js";
import {
  relationMaterialWeight,
  summarizeMasteryMaterial,
  combineMasterySummaries
} from "../mastery/aggregation.js";

/**
 * Effective share of one relation in a topic's material aggregate.
 * @param {object} eq relation object
 * @returns {number} 1 for unique material, phi(-1) for shared eq_base_* material
 */
export function relationShare(eq) {
  return relationMaterialWeight(eq);
}

/**
 * Size-normalized mean weakness of a topic's material.
 * Returns the canonical material-weighted weakness (1 - mastery) for one topic.
 * The selector and sidebar use the same underlying mastery aggregation.
 * @param {Array} relations topic.equations
 * @param {Function} getMastery relation -> decayed mastery
 * @returns {number} mean relation weakness weight
 */
export function topicScore(relations = [], getMastery = () => 0) {
  const summary = summarizeMasteryMaterial(relations, getMastery);
  return summary.materialWeight > 0 ? 1 - summary.score : 0;
}

/**
 * Convert sibling mastery values to normalized inverse-mastery probabilities.
 *
 * Each input is a mastery fraction in [0, 1]. Thus 0% contributes weight 1
 * and 100% contributes weight 0. If every sibling is fully mastered, all
 * weakness weights are zero; uniform fallback preserves liveness while normal
 * mastery decay eventually makes the weights nonzero again.
 */
export function inverseMasteryProbabilities(masteries = []) {
  if (!Array.isArray(masteries) || masteries.length === 0) return [];
  const weights = masteries.map(value => {
    const raw = typeof value === "number"
      ? value
      : (value && typeof value === "object" ? value.score : 0);
    const mastery = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    return 1 - mastery;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return total > 0
    ? weights.map(weight => weight / total)
    : masteries.map(() => 1 / masteries.length);
}

/**
 * Summarize one topic using the same material aggregator as the mastery tree.
 */
function topicMasteryStats(topic, getMasteryFor) {
  const candidate = getMasteryFor(topic);
  const getMastery = typeof candidate === "function" ? candidate : () => 0;
  const material = (Array.isArray(topic.equations) ? topic.equations : (Array.isArray(topic.relations) ? topic.relations : []))
    .map(relation => ({ relation, topic }));
  return summarizeMasteryMaterial(material, getMastery);
}

function makeNode(id, type, topic = null) {
  return { id, type, topic, children: [], childMap: new Map(), mastery: 0, masterySummary: null };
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

/**
 * Build a selection tree from the generated taxonomy and the currently
 * selected, loaded topic objects. Registry metadata owns every hierarchy edge.
 */
function buildSelectionTree(topics, manifest, getMasteryFor) {
  const manifestById = new Map(
    (Array.isArray(manifest) ? manifest : [])
      .filter(entry => entry && typeof entry.id === "string")
      .map(entry => [entry.id, entry])
  );
  const root = makeNode("root", "root");
  const addedTopics = new Set();

  for (const topic of topics) {
    if (!topic || typeof topic.id !== "string" || addedTopics.has(topic.id)) continue;
    addedTopics.add(topic.id);

    const metadata = manifestById.get(topic.id) || topic;
    const subject = String(metadata.subject || topic.subject || "General Engineering").trim()
      || "General Engineering";
    let subjectNode = getOrCreateChild(
      root, subject, `subject:${subject}`, "subject"
    );

    const categoryPath = Array.isArray(metadata.categoryPath)
      ? metadata.categoryPath
      : (metadata.category ? [metadata.category] : []);
    for (let depth = 0; depth < categoryPath.length; depth++) {
      const segment = String(categoryPath[depth] ?? "").trim();
      if (!segment) continue;
      subjectNode = getOrCreateChild(
        subjectNode,
        segment,
        `category:${subject}:${categoryPath.slice(0, depth + 1).join("/")}`,
        "category"
      );
    }

    const leaf = getOrCreateChild(
      subjectNode, `topic:${topic.id}`, `topic:${topic.id}`, "topic"
    );
    leaf.topic = topic;
    const summary = topicMasteryStats(topic, getMasteryFor);
    leaf.masterySummary = summary;
    leaf.mastery = summary.score;
  }

  // Post-order pooling conserves descendant material weights at every depth.
  function summarizeBranch(node) {
    if (node.type === "topic") return node;
    for (const child of node.children) summarizeBranch(child);
    node.masterySummary = combineMasterySummaries(
      node.children.map(child => child.masterySummary)
    );
    node.mastery = node.masterySummary.score;
    return node;
  }

  summarizeBranch(root);
  return root;
}

function sampleChild(children, rng) {
  if (!children.length) return null;
  if (children.length === 1) return children[0];

  const probabilities = inverseMasteryProbabilities(
    children.map(child => child.mastery)
  );
  const drawValue = Number(rng());
  const draw = Number.isFinite(drawValue)
    ? Math.min(1 - Number.EPSILON, Math.max(0, drawValue))
    : 0;
  let threshold = draw;

  for (let index = 0; index < children.length; index++) {
    threshold -= probabilities[index];
    if (threshold < 0 || index === children.length - 1) return children[index];
  }
  return children[children.length - 1];
}

/**
 * Pick a topic by recursively following inverse-mastery probabilities through
 * Subject -> category folders -> Topic. Branch mastery is aggregated from all
 * descendant relation material, with shared relations discounted by relationShare.
 *
 * @param {Array} topics selected, loaded topic objects
 * @param {Function} getMasteryFor topic -> (relation -> mastery)
 * @param {Array} manifest generated TOPIC_MANIFEST entries
 * @param {Function} rng random generator returning [0, 1)
 * @returns {object|null} selected topic, or null for an empty pool
 */
export function pickWeakestTopic(
  topics = [],
  getMasteryFor = () => () => 0,
  manifest = [],
  rng = Math.random
) {
  if (!Array.isArray(topics) || topics.length === 0) return null;
  const tree = buildSelectionTree(topics, manifest, getMasteryFor);
  let node = tree;

  // Iterative descent has the same semantics as recursive branch selection
  // without making runtime stack depth depend on taxonomy depth.
  while (node.children.length > 0) {
    node = sampleChild(node.children, rng);
    if (!node) return null;
    if (node.type === "topic") return node.topic;
  }
  return null;
}
