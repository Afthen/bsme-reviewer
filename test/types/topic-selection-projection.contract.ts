import {
  getTopicSelectionDistribution,
  pickWeakestTopic,
  relationShare,
  topicScore,
  type TopicSelectionDistribution,
  type TopicSelectionManifestEntry,
  type TopicSelectionTopic,
  type TopicResolver,
  type TopicMaterialManifestEntry
} from "../../src/core/knowledge/topic_mix.js";
import {
  projectTopicSystem,
  type ProjectedTopicSystem,
  type TopicVariableDatabase
} from "../../src/core/knowledge/topic_system_projection.js";
import type { MaterialEquation } from "../../src/mastery/material.js";

const equation: MaterialEquation = { id: "eq_1", masteryId: "eq_1", materialWeight: 2 };
const topics: TopicSelectionTopic[] = [{ id: "topic_1", equations: [equation] }];
const manifest: TopicSelectionManifestEntry[] = [{ id: "topic_1", subject: "Engineering" }];
const materialManifest: TopicMaterialManifestEntry[] = [{ id: "topic_1", equations: [equation] }];
const resolver: TopicResolver = () => () => 0.4;
const distribution: TopicSelectionDistribution[] = getTopicSelectionDistribution(
  topics, resolver, manifest, materialManifest
);
const selected: TopicSelectionTopic | null = pickWeakestTopic(
  topics, resolver, manifest, () => 0.5, materialManifest
);
const score: number = topicScore([equation], () => 0.4, topics[0] ?? null);
const share: number = relationShare(equation, topics[0] ?? null);
const variables: TopicVariableDatabase = { length: { unit: "m", dimension: "length" } };
const projection: ProjectedTopicSystem = projectTopicSystem(variables, { length: 2 }, "SI");
void [distribution, selected, score, share, projection];
