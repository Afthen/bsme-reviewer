import type { CompiledRelation, RelationSpec } from "../src/core/relation_builder.js";
import type { TopicVariableDefinition } from "./engineering.js";
import type { EquationEntityLike } from "../src/core/equation.js";

export type TopicModelClassification =
  | "idealized-teaching-model"
  | "synthetic-teaching-model"
  | "theoretical-model"
  | "empirical-correlation-model"
  | "validated-empirical-model";

export type TopicEquationEntry = RelationSpec | CompiledRelation | EquationEntityLike | readonly TopicEquationEntry[];

export interface TopicSystemOptions {
  readonly sys?: "SI" | "US";
  readonly rng?: () => number;
}

/** Shared runtime-facing core projection for consumer ports derived from an authored topic descriptor. */
export type TopicDescriptorCore<
  TSystem = unknown,
  TOptions = TopicSystemOptions,
  TEquations extends readonly TopicEquationEntry[] = readonly TopicEquationEntry[],
  TVariables extends Readonly<Record<string, TopicVariableDefinition | undefined>> =
    Readonly<Record<string, TopicVariableDefinition>>
> = Pick<
  TopicDescriptor<TSystem, TOptions, TEquations, TVariables>,
  | "id" | "title" | "subject" | "category" | "varsDb" | "equations" | "createSystem"
  | "modelClassification" | "empiricalValidation" | "modelAssumptions" | "sources"
>;

/** UI-owned identity and structured application-reference projection. */
export type TopicPresentationProjection<
  TReference extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>
> = Pick<TopicIdentityCapability, "id"> &
  Partial<Pick<TopicIdentityCapability, "title" | "subject" | "category" | "categoryPath">> &
  Partial<TopicApplicationReferenceCapability<TReference>>;

export interface TopicIdentityCapability {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category?: string | null;
  readonly categoryPath?: readonly string[];
  readonly noun: string;
}

export interface TopicKnowledgeCapability<
  TVariables extends Readonly<Record<string, TopicVariableDefinition | undefined>> =
    Readonly<Record<string, TopicVariableDefinition>>,
  TEquations extends readonly TopicEquationEntry[] = readonly TopicEquationEntry[]
> {
  readonly varsDb: TVariables;
  readonly equations: TEquations;
}

export interface TopicSystemFactoryCapability<TSystem = unknown, TOptions = TopicSystemOptions> {
  readonly createSystem: (options?: TOptions) => TSystem;
}

export interface TopicModelProvenanceCapability {
  readonly modelClassification?: TopicModelClassification;
  readonly empiricalValidation?: boolean;
  readonly modelAssumptions?: readonly string[];
  readonly sources?: readonly string[];
}

export interface TopicSpatialViewCapability<TSystem = unknown, TView = unknown> {
  readonly createSpatialView?: (system: TSystem) => TView;
}

/** Optional domain-owned application/code/standard reference; it is not a generic source citation. */
export interface TopicApplicationReferenceCapability<
  TReference extends Readonly<Record<string, unknown>>
> {
  readonly applicationReference: TReference;
}

/** A domain-owned topic instantiation operation; argument semantics stay with the topic. */
export interface TopicInstantiationCapability<TArgs extends unknown[], TInstance> {
  readonly instantiate: (...args: TArgs) => TInstance;
}

/** The range or sampler contract associated with a topic's instantiation capability. */
export interface TopicCountRangeCapability<TRange> {
  readonly countRange: TRange;
}

export interface TopicDescriptor<
  TSystem = unknown,
  TOptions = TopicSystemOptions,
  TEquations extends readonly TopicEquationEntry[] = readonly TopicEquationEntry[],
  TVariables extends Readonly<Record<string, TopicVariableDefinition | undefined>> =
    Readonly<Record<string, TopicVariableDefinition>>
> extends
  TopicIdentityCapability,
  TopicKnowledgeCapability<TVariables, TEquations>,
  TopicSystemFactoryCapability<TSystem, TOptions>,
  TopicModelProvenanceCapability,
  TopicSpatialViewCapability<TSystem> {}


/** Structural contract used to verify every authored topic descriptor without erasing its concrete factory types. */
export type TopicDescriptorContract = Omit<
  TopicDescriptor<
    unknown,
    never,
    readonly TopicEquationEntry[],
    Readonly<Record<string, TopicVariableDefinition | undefined>>
  >,
  "createSpatialView"
> & {
  /** A structural view only; each topic retains its precise spatial-system parameter. */
  readonly createSpatialView?: (...args: never[]) => unknown;
};
