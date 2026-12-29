import type { RelationSpec } from "../../../core/knowledge/relation_builder.js";
import type { TopicSystem } from "../../../core/knowledge/topic_system_projection.js";
import type { TopicVariableDefinition } from "../../../../types/engineering.js";
import type { VariableDatabase } from "../../../cas/algebra.js";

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

export interface SpringTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: SpringSystemOptions) => SpringNumericSystem;
}

export interface SpringNetworkTopicInstance {
  readonly varsDb: VariableDatabase;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: (options?: SpringNetworkSystemOptions) => SpringSystemGroundTruth;
}

export interface SpringNetworkTopicDefinition extends SpringNetworkTopicInstance {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly categoryPath: readonly string[];
  readonly noun: string;
  readonly countRange: readonly [2, 4];
  readonly instantiate: (count: number) => SpringNetworkTopicInstance;
}
