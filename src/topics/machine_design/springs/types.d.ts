import type { RelationSpec } from "../../../core/relation_builder.js";
import type { TopicSystem } from "../../../core/topic_system_projection.js";
import type { VariableDatabase } from "../../../cas/algebra.js";
import type { TopicCountRangeCapability, TopicDescriptor, TopicInstantiationCapability } from "../../../../types/topic.js";

export interface SpringNumericSystem {
  readonly sys: TopicSystem;
  readonly _names: Record<string, string>;
  readonly _u: Record<string, string>;
  [key: string]: number | string | Record<string, string>;
}

export interface SpringSystemOptions {
  readonly sys?: TopicSystem;
}

export interface SpringNetworkSystemOptions {
  readonly sys?: TopicSystem;
  readonly count?: number;
}

export interface SpringSystemHelperOptions extends SpringNetworkSystemOptions {
  readonly isParallel?: boolean;
  readonly varsDb?: VariableDatabase;
}

export interface SpringSystemGroundTruth extends SpringNumericSystem {
  readonly F_T: number;
  readonly delta_T: number;
  readonly k_T: number;
}

export interface SpringTopicDefinition extends TopicDescriptor<
  SpringNumericSystem,
  SpringSystemOptions,
  readonly RelationSpec[]
> {}

export interface SpringNetworkTopicInstance extends Pick<
  TopicDescriptor<
    SpringSystemGroundTruth,
    SpringNetworkSystemOptions,
    readonly RelationSpec[],
    VariableDatabase
  >,
  "varsDb" | "equations" | "createSystem"
> {}

export interface SpringNetworkTopicDefinition extends TopicDescriptor<
  SpringSystemGroundTruth,
  SpringNetworkSystemOptions,
  readonly RelationSpec[],
  VariableDatabase
>, TopicInstantiationCapability<[count: number], SpringNetworkTopicInstance>, TopicCountRangeCapability<readonly [2, 4]> {
  readonly categoryPath: readonly string[];
}
