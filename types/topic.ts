import type { CompiledRelation, RelationSpec } from "../src/core/relation_builder.js";
import type { TopicVariableDefinition } from "./engineering.js";

export interface TopicSystemOptions {
  readonly sys?: "SI" | "US" | null;
  readonly rng?: () => number;
}

export interface TopicDescriptor<TSystem extends Readonly<Record<string, unknown>>> {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category?: string;
  readonly categoryPath?: readonly string[];
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly (RelationSpec | CompiledRelation)[];
  readonly createSystem: (options?: TopicSystemOptions) => TSystem;
  readonly createSpatialView?: (system: TSystem) => unknown;
}
