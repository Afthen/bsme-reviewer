import { pureOutsideAirTopic } from "../../src/topics/hvac/air_handling/pure_outside_air/index.js";
import { mixedAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return/index.js";
import { bypassAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/index.js";
import type { ProjectedTopicSystem, TopicSystem } from "../../src/core/topic_system_projection.js";
import type { TopicVariableDefinition } from "../../types/engineering.js";
import type { RelationSpec } from "../../src/core/relation_builder.js";

interface TopicContract {
  readonly id: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: { readonly sys?: TopicSystem; readonly rng?: () => number }) => ProjectedTopicSystem;
}

const topics: readonly TopicContract[] = [pureOutsideAirTopic, mixedAirTopic, bypassAirTopic];
for (const topic of topics) {
  const system: ProjectedTopicSystem = topic.createSystem({ sys: "SI", rng: () => 0.5 });
  void [topic.id, topic.varsDb, topic.equations, system];
}
