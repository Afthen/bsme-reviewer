import type { KnowledgeTopicInput } from "../core/knowledge/engineering_theory.js";
import type { TopicModelClassification } from "../../types/topic.js";

export interface TopicManifestEntry {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string | null;
  readonly categoryPath: readonly string[];
  readonly modelClassification?: TopicModelClassification;
  readonly empiricalValidation?: boolean;
  readonly modelAssumptions?: readonly string[];
  readonly sources?: readonly string[];
}

export interface TopicEquationManifestEntry {
  readonly id: string;
  readonly equations: readonly Readonly<Record<string, unknown>>[];
}

export const TOPIC_MANIFEST: readonly TopicManifestEntry[];
export const TOPIC_EQUATION_MANIFEST: readonly TopicEquationManifestEntry[];
export function loadEquationManifest(): Promise<readonly TopicEquationManifestEntry[]>;
export function hasTopic(id: string): boolean;
export function loadTopic(id: string): Promise<KnowledgeTopicInput | null>;
export function loadTopics(ids?: readonly string[]): Promise<KnowledgeTopicInput[]>;
export function loadAllTopics(): Promise<KnowledgeTopicInput[]>;
