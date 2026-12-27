import type { MaterialEquation, MaterialTopic } from "../mastery/material.js";
import { combineMasterySummaries, summarizeMasteryMaterial } from "../mastery/aggregation.js";
import type { MasteryObservationInput, MasterySummary } from "../mastery/types.js";
import type { CustomMcqManifest, McqManifestEntry, McqManifestReviewSummary } from "../mcq/mcq_types.js";

export interface TopicMasteryManifestEntry {
  readonly id: string;
  readonly title?: string | null;
  readonly subject?: string | null;
  readonly category?: string | null;
  readonly categoryPath?: readonly string[] | null;
}

export type TopicMasteryMcqManifestEntry = (McqManifestEntry | CustomMcqManifest) & {
  readonly categoryPath?: readonly string[];
  readonly isCustom?: boolean;
};

export type TopicMasteryNodeType = "subject" | "category" | "topic" | "formula" | "mcq-set";

export type TopicMasteryTopic = MaterialTopic & {
  readonly title?: string;
  readonly subject?: string | null;
  readonly category?: string | null;
  readonly categoryPath?: readonly string[];
};

export interface TopicMasteryNode {
  readonly id: string;
  readonly label: string;
  readonly type: TopicMasteryNodeType;
  children: TopicMasteryNode[];
  topicIds: string[];
  mcqIds: string[];
  topicId?: string;
  mcqId?: string;
  topic?: TopicMasteryTopic | null;
  equation?: MaterialEquation;
  materialWeight?: number;
  bank?: TopicMasteryMcqManifestEntry;
  _childMap?: Map<string, TopicMasteryNode>;
}

export interface MasteryPresentation {
  readonly score: number;
  readonly total: number;
  readonly observed: number;
  readonly presented: number;
  readonly attempted: number;
  readonly decayed: number;
  readonly unassessed: number;
  readonly hasEvidence: boolean;
}

type McqMasteryValue = Pick<McqManifestReviewSummary, "total" | "seen" | "mastery">;
export type McqMasteryIndex = ReadonlyMap<string, McqMasteryValue> | Readonly<Record<string, McqMasteryValue>> | null | undefined;

function makeNode(
  id: string,
  label: string,
  type: TopicMasteryNodeType,
  extra: Partial<TopicMasteryNode> = {}
): TopicMasteryNode {
  return { id, label, type, children: [], topicIds: [], mcqIds: [], ...extra, _childMap: new Map() };
}

function getOrCreate(
  parent: TopicMasteryNode,
  key: string,
  id: string,
  label: string,
  type: TopicMasteryNodeType,
  extra: Partial<TopicMasteryNode> = {}
): TopicMasteryNode {
  const childMap = parent._childMap;
  if (!childMap) throw new Error("Topic mastery tree is already finalized.");
  const existing = childMap.get(key);
  if (existing) return existing;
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
export function buildTopicMasteryTree(
  manifest: readonly TopicMasteryManifestEntry[] = [],
  topics: readonly (MaterialTopic & Partial<TopicMasteryTopic>)[] = [],
  mcqManifests: readonly TopicMasteryMcqManifestEntry[] = []
): TopicMasteryNode[] {
  const topicsById = new Map<string | undefined, MaterialTopic & Partial<TopicMasteryTopic>>(
    topics.filter(Boolean).map(topic => [topic.id, topic])
  );
  const roots = new Map<string, TopicMasteryNode>();

  for (const entry of manifest) {
    if (!entry || typeof entry.id !== "string") continue;
    const subjectName = entry.subject || "General Engineering";
    if (!roots.has(subjectName)) {
      roots.set(subjectName, makeNode("subject:" + subjectName, subjectName, "subject"));
    }

    const subjectNode = roots.get(subjectName);
    if (!subjectNode) continue;
    let parent = subjectNode;
    const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
      ? entry.categoryPath
      : (entry.category ? [entry.category] : []);

    for (let i = 0; i < categoryPath.length; i++) {
      const segment = String(categoryPath[i] ?? "").trim();
      if (!segment) continue;
      const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
      parent = getOrCreate(
        parent,
        "category:" + segment,
        "category:" + subjectName + ":" + pathKey,
        segment,
        "category"
      );
    }

    const topicNode = getOrCreate(
      parent,
      "topic:" + entry.id,
      "topic:" + entry.id,
      entry.title || entry.id,
      "topic",
      { topicId: entry.id }
    );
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
    const seenEquations = new Set<string>();
    for (const equation of topic?.equations || []) {
      if (!equation || typeof equation !== "object") continue;
      const masteryKey = equation.masteryId || equation.id;
      if (!masteryKey || seenEquations.has(masteryKey)) continue;
      seenEquations.add(masteryKey);
      const formulaData: Partial<TopicMasteryNode> = {
        equation,
        topic,
        ...(equation.materialWeight !== undefined ? { materialWeight: equation.materialWeight } : {})
      };
      topicNode.children.push(makeNode(
        "formula:" + entry.id + ":" + masteryKey,
        equation.name || equation.id || "Unnamed formula",
        "formula",
        formulaData
      ));
    }
  }

  // MCQ banks share the visible taxonomy and parent-selection behavior, but
  // remain typed leaves owned by the independent MCQ registry and engine.
  for (const entry of mcqManifests) {
    if (!entry || typeof entry.id !== "string") continue;
    const subjectName = entry.subject || "General Engineering";
    if (!roots.has(subjectName)) {
      roots.set(subjectName, makeNode("subject:" + subjectName, subjectName, "subject"));
    }
    const root = roots.get(subjectName);
    if (!root) continue;
    let parent = root;
    const categoryPath = Array.isArray(entry.categoryPath) && entry.categoryPath.length
      ? entry.categoryPath
      : (entry.category ? [entry.category] : []);
    for (let i = 0; i < categoryPath.length; i++) {
      const segment = String(categoryPath[i] ?? "").trim();
      if (!segment) continue;
      const pathKey = JSON.stringify(categoryPath.slice(0, i + 1));
      parent = getOrCreate(
        parent,
        "category:" + segment,
        "category:" + subjectName + ":" + pathKey,
        segment,
        "category"
      );
    }
    const bankNode = getOrCreate(
      parent,
      "mcq:" + entry.id,
      "mcq:" + entry.id,
      entry.title || entry.id,
      "mcq-set",
      { mcqId: entry.id, bank: entry }
    );
    bankNode.mcqIds = [entry.id];
  }

  function finalize(node: TopicMasteryNode): void {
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
export function summarizeTopicMasteryTree(
  tree: readonly TopicMasteryNode[],
  getMastery: (relation: MaterialEquation, topic: MaterialTopic | string | null) => MasteryObservationInput = () => 0
): Map<string, MasterySummary> {
  const summaries = new Map<string, MasterySummary>();
  function visit(node: TopicMasteryNode): MasterySummary {
    let summary: MasterySummary;
    if (node.type === "mcq-set") {
      summary = combineMasterySummaries([]);
    } else if (node.type === "formula") {
      summary = summarizeMasteryMaterial(
        [{
          equation: node.equation ?? {},
          topic: node.topic ?? null,
          ...(node.materialWeight !== undefined ? { materialWeight: node.materialWeight } : {})
        }],
        getMastery
      );
    } else {
      summary = combineMasterySummaries(node.children.map(visit));
    }
    summaries.set(node.id, summary);
    return summary;
  }
  tree.forEach(visit);
  return summaries;
}

/** Stable presentation score derived from pooled evidence and conserved material contributions. */
export function recursiveDisplayScore(summary: MasterySummary | undefined): number {
  if (!summary) return 0;
  if (Number.isFinite(summary.selectionMastery)) {
    return Math.max(0, Math.min(1, summary.selectionMastery));
  }
  const contributions = summary.contributions;
  if (!(contributions instanceof Map)) return 0;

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

function isReadonlyMap<K, V>(
  value: ReadonlyMap<K, V> | Readonly<Record<string, V>>
): value is ReadonlyMap<K, V> {
  return value instanceof Map;
}

function mcqMasteryEntry(mcqMasteryById: McqMasteryIndex, id: string): McqMasteryValue | undefined {
  if (!mcqMasteryById) return undefined;
  return isReadonlyMap(mcqMasteryById) ? mcqMasteryById.get(id) : mcqMasteryById[id];
}

function aggregateMcqMastery(ids: readonly string[], mcqMasteryById: McqMasteryIndex): MasteryPresentation {
  let total = 0;
  let observed = 0;
  let weightedScore = 0;
  for (const id of ids || []) {
    const entry = mcqMasteryEntry(mcqMasteryById, id);
    if (!entry) continue;
    const bankTotal = Math.max(0, Math.trunc(Number(entry.total) || 0));
    const bankObserved = Math.max(0, Math.min(bankTotal, Math.trunc(Number(entry.seen) || 0)));
    const bankScore = Math.max(0, Math.min(1, Number(entry.mastery) || 0));
    total += bankTotal;
    observed += bankObserved;
    weightedScore += bankScore * bankTotal;
  }
  return {
    score: total > 0 ? weightedScore / total : 0,
    total,
    observed,
    attempted: observed,
    decayed: 0,
    unassessed: Math.max(0, total - observed),
    hasEvidence: observed > 0
  };
}

export function masteryPresentationForNode(
  node: TopicMasteryNode,
  summary: MasterySummary | undefined,
  mcqMasteryById: McqMasteryIndex
): MasteryPresentation {
  const topicIds = Array.isArray(node.topicIds) ? node.topicIds : [];
  const mcqIds = Array.isArray(node.mcqIds) ? node.mcqIds : [];
  // Pure-MCQ subtrees get an MCQ-only aggregate. Mixed parents continue to
  // display generated-problem mastery only; unlike evidence domains are never
  // averaged together.
  if (topicIds.length === 0 && mcqIds.length > 0) {
    return aggregateMcqMastery(mcqIds, mcqMasteryById);
  }
  return {
    score: recursiveDisplayScore(summary),
    total: Math.max(0, Number(summary?.total) || 0),
    observed: Math.max(0, Number(summary?.observed) || 0),
    presented: Math.max(0, Number(summary?.presented) || 0),
    attempted: Math.max(0, Number(summary?.attempted) || 0),
    decayed: Math.max(0, Number(summary?.decayed) || 0),
    unassessed: Math.max(0, Number(summary?.unassessed) || 0),
    hasEvidence: Boolean(summary?.hasEvidence)
  };
}

/** Sort every sibling collection from lowest to highest mastery with stable label/id tie-breaks. */
export function sortTopicMasteryTree(
  tree: TopicMasteryNode[] = [],
  summaries: ReadonlyMap<string, MasterySummary> = new Map(),
  mcqMasteryById: McqMasteryIndex = new Map()
): TopicMasteryNode[] {
  const scoreOf = (node: TopicMasteryNode): number =>
    masteryPresentationForNode(node, summaries.get(node.id), mcqMasteryById).score;
  const compareText = (left: unknown, right: unknown): number => {
    const a = String(left ?? "");
    const b = String(right ?? "");
    return a < b ? -1 : a > b ? 1 : 0;
  };
  function sortSiblings(nodes: TopicMasteryNode[]): void {
    nodes.sort((a, b) =>
      (scoreOf(a) - scoreOf(b)) ||
      compareText(a.label, b.label) ||
      compareText(a.id, b.id)
    );
    for (const node of nodes) {
      if (Array.isArray(node.children) && node.children.length > 0) sortSiblings(node.children);
    }
  }
  sortSiblings(tree);
  return tree;
}
