import type { EquationEntityLike } from "../../src/core/equation.js";
import type { CompiledRelation, RelationSpec } from "../../src/core/relation_builder.js";
import type { TopicDescriptor, TopicEquationEntry } from "../../types/topic.js";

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
type InvalidTopicDescriptor = TopicDescriptor<
  unknown,
  unknown,
  readonly [{ notAnEquation: true }]
>;
