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
import { relationWeaknessWeight } from "./problem_gen.js";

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
 * Kept as a relation-level diagnostic/compatibility helper; taxonomy selection
 * uses raw mastery complements so its weighting is exactly linear.
 * @param {Array} relations topic.relations
 * @param {Function} getMastery relation -> decayed mastery
 * @returns {number} mean relation weakness weight
 */
export function topicScore(relations = [], getMastery = () => 0) {
  let shareSum = 0;
  let weighted = 0;
  const seen = new Set();
  relations.forEach(rel => {
    const key = rel.masteryId || rel.id;
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    const share = relationShare(rel);
    shareSum += share;
    weighted += share * relationWeaknessWeight(getMastery(rel));
  });
  return shareSum > 0 ? weighted / shareSum : 0;
}

/**
 * Summarize one topic using the same material aggregator as the mastery tree.
 */
function topicMasteryStats(topic, getMasteryFor) {
  const candidate = getMasteryFor(topic);
  const getMastery = typeof candidate === "function" ? candidate : () => 0;
  const material = (Array.isArray(topic.relations) ? topic.relations : [])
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
