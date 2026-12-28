import type { VariableDatabase } from "../cas/algebra.js";
import type { EquationEntityLike, SolverAdmissionResult, SolverAuditSurface } from "../core/equation.js";
import type { TopicDescriptorCore, TopicEquationEntry, TopicSystemOptions } from "../../types/topic.js";

export interface TopicManifestEntry {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string | null;
  readonly categoryPath: readonly string[];
  readonly modelClassification?: import("../../types/topic.js").TopicModelClassification;
  readonly empiricalValidation?: boolean;
  readonly modelAssumptions?: readonly string[];
  readonly sources?: readonly string[];
}

export interface TopicEquationManifestEntry {
  readonly id: string;
  readonly equations: readonly Readonly<Record<string, unknown>>[];
}

/** Complete shared runtime contract returned by the topic registry after validation and derived projections. */
export type LoadedTopic = TopicDescriptorCore<
  unknown,
  TopicSystemOptions,
  readonly TopicEquationEntry[],
  VariableDatabase
> & {
  readonly equationAdmissions: Readonly<Record<string, SolverAdmissionResult>>;
  readonly solverRelations: readonly EquationEntityLike[];
  readonly solverExclusions: readonly {
    readonly equationId: string;
    readonly reason: string | null;
    readonly failures: readonly SolverAuditSurface[];
  }[];
};

export const TOPIC_MANIFEST: readonly TopicManifestEntry[];
export const TOPIC_EQUATION_MANIFEST: readonly TopicEquationManifestEntry[];
export function loadEquationManifest(): Promise<readonly TopicEquationManifestEntry[]>;
export function hasTopic(id: string): boolean;
export function loadTopic(id: string): Promise<LoadedTopic | null>;
export function loadTopics(ids?: readonly string[]): Promise<LoadedTopic[]>;
export function loadAllTopics(): Promise<LoadedTopic[]>;
