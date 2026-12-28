import type { EquationEntityLike } from "../../src/core/equation.js";
import type { CompiledRelation, RelationSpec } from "../../src/core/relation_builder.js";
import type { TopicDescriptor, TopicEquationEntry } from "../../types/topic.js";
import type { KnowledgeTopicInput } from "../../src/core/engineering_theory.js";
import { normalizeCrossSubjectTopic, type CrossSubjectTopic } from "../../src/core/topic_connections.js";
import { bevelGearsTopic } from "../../src/topics/machine_design/bevel_gears/index.js";
import { loadTopic } from "../../src/topics/index.js";
import type { LoadedTopic } from "../../src/topics/index.js";
import type { SolverAdmissionResult } from "../../src/core/equation.js";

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


declare const loadedRegistryTopic: LoadedTopic;
const loadedSystem = loadedRegistryTopic.createSystem({ sys: "SI" });
const loadedAdmissions: Readonly<Record<string, SolverAdmissionResult>> = loadedRegistryTopic.equationAdmissions;
void [loadedSystem, loadedAdmissions, loadTopic("bevel_gears")];

// @ts-expect-error The registry system factory only accepts supported system options.
loadedRegistryTopic.createSystem({ sys: "metric" });

const typedSpringPromise = loadTopic("springs_parallel");
void typedSpringPromise.then(topic => {
  if (!topic) return;
  const authoredRange: readonly [number, number] = topic.countRange;
  const instantiated = topic.instantiate(3);
  void [authoredRange, instantiated];
});

