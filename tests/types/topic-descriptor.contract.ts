import type { EquationEntityLike } from "../../src/core/equation.js";
import type { CompiledRelation, RelationSpec } from "../../src/core/relation_builder.js";
import type { TopicDescriptor, TopicEquationEntry } from "../../types/topic.js";
import type { KnowledgeTopicInput } from "../../src/core/engineering_theory.js";
import { normalizeCrossSubjectTopic, type CrossSubjectTopic } from "../../src/core/topic_connections.js";
import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";

declare const relation: RelationSpec;
declare const compiled: CompiledRelation;
declare const equationEntity: EquationEntityLike;

const validEntries: readonly TopicEquationEntry[] = [
  relation,
  compiled,
  equationEntity,
  [relation, [compiled, equationEntity]]
];
void validEntries;

// @ts-expect-error A topic equation entry must retain canonical equation identity.
const invalidEntry: TopicEquationEntry = { notAnEquation: true };
void invalidEntry;

// @ts-expect-error Topic descriptors must not accept arbitrary untyped relation records.
type InvalidTopicDescriptor = TopicDescriptor<unknown, unknown, readonly [{ notAnEquation: true }]>;

declare const authoredTopicDescriptor: TopicDescriptor<unknown, never>;
const ingestibleKnowledgeTopic: KnowledgeTopicInput = authoredTopicDescriptor;
void ingestibleKnowledgeTopic;

const normalizedCrossSubjectBevelTopic = normalizeCrossSubjectTopic(bevelGearsTopic);
if (normalizedCrossSubjectBevelTopic) {
  const crossSubjectBevelTopic: CrossSubjectTopic = normalizedCrossSubjectBevelTopic;
  void crossSubjectBevelTopic;
}
