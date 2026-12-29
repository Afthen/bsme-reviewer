import { cantileverLeafTopic } from "../../src/topics/machine_design/springs/cantilever_leaf/index.js";
import { helicalCoilTopic } from "../../src/topics/machine_design/springs/helical_coil/index.js";
import { periodFrequencyTopic } from "../../src/topics/machine_design/springs/period_frequency/index.js";
import { springParallelTopic } from "../../src/topics/machine_design/springs/systems/parallel/index.js";
import { springSeriesTopic } from "../../src/topics/machine_design/springs/systems/series/index.js";
import { createSpringSystemBaseRelations } from "../../src/topics/machine_design/springs/systems/common/relations.js";
import type {
  SpringNetworkTopicDefinition,
  SpringNumericSystem,
  SpringSystemGroundTruth,
  SpringTopicDefinition
} from "../../src/topics/machine_design/springs/types.js";
import type { RelationSpec } from "../../src/core/knowledge/relation_builder.js";

const individualTopics: readonly SpringTopicDefinition[] = [
  cantileverLeafTopic,
  helicalCoilTopic,
  periodFrequencyTopic
];
const networkTopics: readonly SpringNetworkTopicDefinition[] = [
  springParallelTopic,
  springSeriesTopic
];

for (const topic of individualTopics) {
  const si: SpringNumericSystem = topic.createSystem({ sys: "SI" });
  const us: SpringNumericSystem = topic.createSystem({ sys: "US" });
  void [topic.id, topic.varsDb, topic.equations, si, us];
}
for (const topic of networkTopics) {
  const relations: readonly RelationSpec[] = createSpringSystemBaseRelations(4);
  const si: SpringSystemGroundTruth = topic.instantiate(4).createSystem({ sys: "SI" });
  const us: SpringSystemGroundTruth = topic.instantiate(4).createSystem({ sys: "US" });
  void [topic.id, topic.varsDb, topic.equations, relations, si, us];
}
