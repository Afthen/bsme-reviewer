import type { CompiledRelation, RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";

export type TopicModelClassification =
  | "idealized-teaching-model"
  | "synthetic-teaching-model"
  | "theoretical-model"
  | "empirical-correlation-model"
  | "validated-empirical-model";

export type TopicEquationEntry = RelationSpec | CompiledRelation | readonly TopicEquationEntry[];

export interface TopicSystemOptions {
  readonly sys?: "SI" | "US";
  readonly rng?: () => number;
}

export interface TopicDescriptor<TSystem = unknown> {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category?: string;
  readonly categoryPath?: readonly string[];
  readonly noun: string;
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly TopicEquationEntry[];
  readonly createSystem: (options?: TopicSystemOptions) => TSystem;
  readonly createSpatialView?: (system: TSystem) => unknown;
  readonly modelClassification?: TopicModelClassification;
  readonly empiricalValidation?: boolean;
  readonly modelAssumptions?: readonly string[];
  readonly sources?: readonly string[];
};
