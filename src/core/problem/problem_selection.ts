/**
 * Select and generate the next learner problem.
 *
 * Cross-subject generation is attempted opportunistically from the loaded
 * topic pool; if no physically valid cross-topic path can be built, the
 * established mastery-weighted single-topic selection remains the fallback.
 */
import { generateProblem } from "@core/problem/problem_gen.js";
import { generateCrossSubjectProblem } from "@core/knowledge/topic_connections.js";
import { pickWeakestTopic } from "@core/knowledge/topic_mix.js";
import type { MasteryLookup } from "@core/knowledge/graph_solver.js";
import type { GeneratedProblem, ProblemTopic } from "@core/problem/problem_types.js";
import type {
  TopicSelectionManifestEntry,
  TopicSelectionTopic,
  TopicResolver,
  TopicMaterialManifestEntry
} from "@core/knowledge/topic_mix.js";
import type { CrossSubjectTopic } from "@core/knowledge/topic_connections.js";

type GenerationOptions = NonNullable<Parameters<typeof generateProblem>[2]>;

export interface SelectedProblemResult {
  readonly topic: ProblemTopic;
  readonly problem: GeneratedProblem;
  readonly generationMode: "cross-subject" | "single-topic";
  readonly crossSubjectFallbackReason?: string;
}

export type ProblemSelectionOptions = GenerationOptions & {
  readonly crossSubjectChance?: number;
};

/**
 * Attempt a cross-subject problem with the requested probability, then retain
 * the normal mastery-weighted topic selection as a safe fallback.
 */
export function generateSelectedProblem(
  topics: readonly CrossSubjectTopic[],
  getMastery: MasteryLookup = () => 0,
  getTopicMastery: TopicResolver = () => () => 0.5,
  manifest: readonly TopicSelectionManifestEntry[] = [],
  rng: () => number = Math.random,
  materialManifest: readonly TopicMaterialManifestEntry[] = [],
  options: ProblemSelectionOptions = {}
): SelectedProblemResult {
  if (!Array.isArray(topics) || topics.length === 0) {
    throw new RangeError("Problem selection requires at least one loaded topic.");
  }
  const { crossSubjectChance: _crossSubjectChance, ...generationOptions } = options;
  const chance = options.crossSubjectChance ?? 0.25;
  if (!Number.isFinite(chance) || chance < 0 || chance > 1) {
    throw new RangeError("crossSubjectChance must be between zero and one.");
  }

  let fallbackReason: string | undefined;
  if (topics.length > 1 && chance > 0 && rng() < chance) {
    try {
      const problem = generateCrossSubjectProblem(topics, getMastery, generationOptions);
      const topic: ProblemTopic = Object.freeze({
        id: problem.topicId,
        title: problem.sourceTopicTitles.join(" + "),
        subject: "Cross-subject engineering"
      }) as ProblemTopic;
      return Object.freeze({ topic, problem, generationMode: "cross-subject" });
    } catch (error) {
      fallbackReason = error instanceof Error ? error.message : String(error);
    }
  }

  const selectableTopics = topics as unknown as readonly TopicSelectionTopic[];
  const topic = pickWeakestTopic(
    selectableTopics,
    getTopicMastery,
    manifest,
    rng,
    materialManifest
  ) || selectableTopics[0];
  if (!topic) throw new RangeError("No selectable topic remains in the loaded topic pool.");
  const problem = generateProblem(
    topic as unknown as Parameters<typeof generateProblem>[0],
    getMastery,
    generationOptions
  );
  return Object.freeze({
    topic: topic as unknown as ProblemTopic,
    problem,
    generationMode: "single-topic",
    ...(fallbackReason ? { crossSubjectFallbackReason: fallbackReason } : {})
  });
}
