import type { CompiledRelation, RelationSpec } from "../src/core/relation_builder.js";
import type { ProjectedTopicSystem } from "../src/core/topic_system_projection.js";
import type { TopicVariableDefinition } from "./engineering.js";

export interface TopicDescriptor {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category?: string;
  readonly categoryPath?: readonly string[];
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly (RelationSpec | CompiledRelation)[];
  readonly createSystem: (options?: {
    readonly sys?: "SI" | "US" | null;
    readonly rng?: () => number;
  }) => ProjectedTopicSystem;
  readonly createSpatialView?: (
    system: Partial<ProjectedTopicSystem> & Readonly<Record<string, unknown>>
  ) => unknown;
}
