/**
 * src/core/topic_mix.js
 * Posterior-sampled weak-point selection through the generated taxonomy.
 *
 * One latent mastery draw is made per mastery identity, including shared
 * equations. Each branch pools those draws by conserved formula material mass;
 * the selector follows the weakest posterior draw down the taxonomy.
 */
import {
  relationMaterialWeight,
  summarizeMasteryMaterial,
  combineMasterySummaries
} from "../mastery/aggregation.js";
import { samplePosteriorMastery } from "../mastery/statistics.js";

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
    mastery: 0.5,
    masteryDraw: 0.5,
    masterySummary: null,
    drawSummary: null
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
    if (!entry || typeof entry.id !== "string") continue;
    const equations = new Map();
    for (const equation of Array.isArray(entry.equations) ? entry.equations : []) {
      if (!equation || equation.mastery === false) continue;
      const key = equation.masteryId || equation.id;
      if (key && !equations.has(key) && Number(equation.materialWeight) > 0) {
        equations.set(key, equation.materialWeight);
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
      const key = equation.masteryId || equation.id;
      const projectedWeight = weights?.get(key);
      return {
        equation,
        topic,
        ...(Number.isFinite(projectedWeight)
          ? { materialWeight: projectedWeight }
          : { materialWeight: relationMaterialWeight(equation, topic) })
      };
    });
}

/**
 * Build the recursive selection tree. Posterior draws are shared by identity,
 * so the same equation cannot receive independent luck in two topic branches.
 */
function buildSelectionTree(topics, manifest, getMasteryFor, materialManifest, rng) {
  const manifestById = new Map(
    (Array.isArray(manifest) ? manifest : [])
      .filter(entry => entry && typeof entry.id === "string")
      .map(entry => [entry.id, entry])
  );
  const weightsByTopic = metadataWeights(materialManifest);
  const resolvers = new Map();
  const materials = new Map();
  const posteriorDraws = new Map();
  const addedTopics = new Set();
  const processedTopics = new Set();

  for (const topic of topics) {
    if (!topic || typeof topic.id !== "string" || addedTopics.has(topic.id)) continue;
    addedTopics.add(topic.id);
    const resolver = resolverFor(topic, getMasteryFor);
    resolvers.set(topic.id, resolver);
    const material = topicMaterial(topic, weightsByTopic);
    materials.set(topic.id, material);

    for (const entry of material) {
      const equation = entry.equation;
      const key = equation.masteryId || equation.id;
      if (!key || posteriorDraws.has(key)) continue;
      posteriorDraws.set(key, samplePosteriorMastery(resolver(equation), rng));
    }
  }

  const root = makeNode("root", "root");
  for (const topic of topics) {
    if (!topic || typeof topic.id !== "string" || !addedTopics.has(topic.id) || processedTopics.has(topic.id)) continue;
    processedTopics.add(topic.id);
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

    const material = materials.get(topic.id) || [];
    const resolver = resolvers.get(topic.id) || (() => 0.5);
    leaf.masterySummary = summarizeMasteryMaterial(material, resolver);
    leaf.drawSummary = summarizeMasteryMaterial(material, equation => {
      const key = equation.masteryId || equation.id;
      return posteriorDraws.has(key) ? posteriorDraws.get(key) : 0.5;
    });
    leaf.mastery = leaf.masterySummary.materialWeight > 0
      ? leaf.masterySummary.score
      : 0.5;
    leaf.masteryDraw = leaf.drawSummary.materialWeight > 0
      ? leaf.drawSummary.score
      : 0.5;
  }

  function summarizeBranch(node) {
    if (node.type === "topic") return node;
    for (const child of node.children) summarizeBranch(child);
    node.masterySummary = combineMasterySummaries(
      node.children.map(child => child.masterySummary)
    );
    node.drawSummary = combineMasterySummaries(
      node.children.map(child => child.drawSummary)
    );
    node.mastery = node.masterySummary.materialWeight > 0
      ? node.masterySummary.score
      : 0.5;
    node.masteryDraw = node.drawSummary.materialWeight > 0
      ? node.drawSummary.score
      : 0.5;
    return node;
  }

  summarizeBranch(root);
  return root;
}

function draw(rng) {
  const value = Number(rng());
  return Number.isFinite(value)
    ? Math.min(1 - Number.EPSILON, Math.max(0, value))
    : 0;
}

/** Select the child with the lowest sampled mastery; ties are randomized. */
function sampleChild(children, rng) {
  if (!children.length) return null;
  if (children.length === 1) return children[0];

  let weakest = Infinity;
  for (const child of children) weakest = Math.min(weakest, child.masteryDraw);
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(weakest)) * 8;
  const tied = children.filter(child => Math.abs(child.masteryDraw - weakest) <= tolerance);
  if (tied.length === 1) return tied[0];
  return tied[Math.min(tied.length - 1, Math.floor(draw(rng) * tied.length))];
}

/**
 * Select by recursively sampling Subject -> arbitrary category depth -> Topic.
 * The fifth argument is the generated per-topic equation/material projection.
 */
export function pickWeakestTopic(
  topics = [],
  getMasteryFor = () => () => 0.5,
  manifest = [],
  rng = Math.random,
  materialManifest = []
) {
  if (!Array.isArray(topics) || topics.length === 0) return null;
  const tree = buildSelectionTree(
    topics, manifest, getMasteryFor, materialManifest, rng
  );
  let node = tree;

  while (node.children.length > 0) {
    node = sampleChild(node.children, rng);
    if (!node) return null;
    if (node.type === "topic") return node.topic;
  }
  return null;
}
