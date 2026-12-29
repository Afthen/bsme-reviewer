/**
 * src/core/knowledge/topic_mix.js
 * Material-conserving probabilistic weak-point selection through the taxonomy.
 *
 * Shared mastery identities contribute once globally, with material shares
 * recombined before recursive probabilities are derived from remaining weakness.
 */
import type { MaterialEquation, MaterialTopic } from "../../mastery/material.js";
import type { MasteryMaterialEntry, MasteryObservationInput, MasterySummary, MasteryTopic } from "../../mastery/types.js";
import {
  relationMaterialWeight,
  summarizeMasteryMaterial,
  combineMasterySummaries
} from "../../mastery/aggregation.js";
import {
  normalizeSelectionMasses,
  sampleCategoricalIndex,
  type RandomSource
} from "../../mastery/statistics.js";

export interface TopicSelectionTopic extends MasteryTopic { readonly id:string }
export interface TopicSelectionManifestEntry {
  readonly id:string; readonly subject?:string; readonly category?:string; readonly categoryPath?:readonly string[];
}
export interface TopicMaterialManifestEntry {
  readonly id:string; readonly equations?:readonly MaterialEquation[];
}
export type TopicMasteryResolver = (
  equation:MaterialEquation,
  topic:MaterialTopic|string|null
)=>MasteryObservationInput;
export type TopicResolver = (topic:TopicSelectionTopic)=>TopicMasteryResolver|null|undefined;
export type TopicSelectionNodeType = "root"|"subject"|"category"|"topic";
export interface TopicSelectionNode {
  id:string; type:TopicSelectionNodeType; topic:TopicSelectionTopic|null;
  children:TopicSelectionNode[]; childMap:Map<string,TopicSelectionNode>;
  masterySummary:MasterySummary|null;
}
export interface TopicSelectionDistribution {
  topic:TopicSelectionTopic; topicId:string; probability:number;
}
export type TopicSelectionRandomSource = RandomSource;

/** Material allocated to one topic leaf for a relation. */
export function relationShare(equation:MaterialEquation,topic:MaterialTopic|string|null = null):number {
  return relationMaterialWeight(equation, topic);
}

/** Expected pooled weakness for one topic's assessable formula material. */
export function topicScore(relations:readonly MaterialEquation[] = [],getMastery:TopicMasteryResolver = () => 0,topic:MaterialTopic|string|null = null):number {
  const material = relations.map(equation => ({
    equation,
    topic,
    materialWeight: relationMaterialWeight(equation, topic)
  }));
  const summary = summarizeMasteryMaterial(material, getMastery);
  return summary.materialWeight > 0 ? 1 - summary.score : 0.5;
}

function makeNode(id:string,type:TopicSelectionNodeType,topic:TopicSelectionTopic|null = null):TopicSelectionNode {
  return {
    id,
    type,
    topic,
    children: [],
    childMap: new Map(),
    masterySummary: null
  };
}

function getOrCreateChild(parent:TopicSelectionNode,key:string,id:string,type:TopicSelectionNodeType):TopicSelectionNode {
  let child = parent.childMap.get(key);
  if (!child) {
    child = makeNode(id, type);
    parent.childMap.set(key, child);
    parent.children.push(child);
  }
  return child;
}

function resolverFor(topic:TopicSelectionTopic,getMasteryFor:TopicResolver):TopicMasteryResolver {
  const candidate = getMasteryFor(topic);
  return typeof candidate === "function" ? candidate : () => 0.5;
}

function metadataWeights(materialManifest:readonly TopicMaterialManifestEntry[] = []):Map<string,Map<string,number>> {
  const result = new Map<string,Map<string,number>>();
  for (const entry of Array.isArray(materialManifest) ? materialManifest : []) {
    if (!entry || typeof entry.id !== "string") continue;
    const equations = new Map<string,number>();
    for (const equation of Array.isArray(entry.equations) ? entry.equations : []) {
      if (!equation || equation.mastery === false) continue;
      const key = equation.masteryId || equation.id || "";
      if (key && !equations.has(key) && Number(equation.materialWeight) > 0) {
        equations.set(key, Number(equation.materialWeight));
      }
    }
    result.set(entry.id, equations);
  }
  return result;
}

function topicMaterial(topic:TopicSelectionTopic,weightsByTopic:ReadonlyMap<string,ReadonlyMap<string,number>>):MasteryMaterialEntry[] {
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
function buildSelectionTree(topics:readonly (TopicSelectionTopic|null|undefined)[],manifest:readonly TopicSelectionManifestEntry[],getMasteryFor:TopicResolver,materialManifest:readonly TopicMaterialManifestEntry[]):TopicSelectionNode {
  const manifestById = new Map<string,TopicSelectionManifestEntry>(
    (Array.isArray(manifest) ? manifest : [])
      .filter(entry => entry && typeof entry.id === "string")
      .map((entry):[string,TopicSelectionManifestEntry] => [entry.id, entry])
  );
  const weightsByTopic = metadataWeights(materialManifest);
  const resolvers = new Map<string,TopicMasteryResolver>();
  const materials = new Map<string,MasteryMaterialEntry[]>();
  const addedTopics = new Set<string>();
  const processedTopics = new Set<string>();

  for (const topic of topics) {
    if (!topic || typeof topic.id !== "string" || addedTopics.has(topic.id)) continue;
    addedTopics.add(topic.id);
    const resolver = resolverFor(topic, getMasteryFor);
    resolvers.set(topic.id, resolver);
    const material = topicMaterial(topic, weightsByTopic);
    materials.set(topic.id, material);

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
    // The selection transform uses the same expected mastery as the UI.
  }

  function summarizeBranch(node:TopicSelectionNode):TopicSelectionNode {
    if (node.type === "topic") return node;
    for (const child of node.children) summarizeBranch(child);
    node.masterySummary = combineMasterySummaries(
      node.children.map(child => child.masterySummary).filter((summary):summary is MasterySummary => summary !== null)
    );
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
function childProbabilities(children:readonly TopicSelectionNode[]):number[] {
  return normalizeSelectionMasses(
    children.map(child => child.masterySummary?.weaknessMass || 0),
    children.map(child => child.masterySummary?.materialWeight || 0)
  );
}

function sampleChild(children:readonly TopicSelectionNode[],rng:TopicSelectionRandomSource):TopicSelectionNode|null {
  if (!children.length) return null;
  if (children.length === 1) return children[0] ?? null;
  const index = sampleCategoricalIndex(childProbabilities(children), rng);
  return index >= 0 ? (children[index] ?? null) : null;
}

/** Deterministic topic probabilities implied by the recursive selection law. */
export function getTopicSelectionDistribution(
  topics:readonly (TopicSelectionTopic|null|undefined)[] = [],
  getMasteryFor:TopicResolver = () => () => 0.5,
  manifest:readonly TopicSelectionManifestEntry[] = [],
  materialManifest:readonly TopicMaterialManifestEntry[] = []
):TopicSelectionDistribution[] {
  if (!Array.isArray(topics) || topics.length === 0) return [];
  const tree = buildSelectionTree(topics, manifest, getMasteryFor, materialManifest);
  const distribution:TopicSelectionDistribution[] = [];

  function collect(node:TopicSelectionNode,inheritedProbability:number):void {
    if (node.type === "topic") {
      if (!node.topic) return;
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
export function pickWeakestTopic(
  topics:readonly (TopicSelectionTopic|null|undefined)[] = [],
  getMasteryFor:TopicResolver = () => () => 0.5,
  manifest:readonly TopicSelectionManifestEntry[] = [],
  rng:TopicSelectionRandomSource = Math.random,
  materialManifest:readonly TopicMaterialManifestEntry[] = []
):TopicSelectionTopic|null {
  if (!Array.isArray(topics) || topics.length === 0) return null;
  const tree = buildSelectionTree(
    topics, manifest, getMasteryFor, materialManifest
  );
  let node:TopicSelectionNode = tree;

  while (node.children.length > 0) {
    const selected = sampleChild(node.children, rng);
    if (!selected) return null;
    node = selected;
    if (node.type === "topic") return node.topic;
  }
  return null;
}