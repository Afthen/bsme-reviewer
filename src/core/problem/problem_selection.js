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
/**
 * Attempt a cross-subject problem with the requested probability, then retain
 * the normal mastery-weighted topic selection as a safe fallback.
 */
export function generateSelectedProblem(topics, getMastery = () => 0, getTopicMastery = () => () => 0.5, manifest = [], rng = Math.random, materialManifest = [], options = {}) {
    if (!Array.isArray(topics) || topics.length === 0) {
        throw new RangeError("Problem selection requires at least one loaded topic.");
    }
    const { crossSubjectChance: _crossSubjectChance, ...generationOptions } = options;
    const chance = options.crossSubjectChance ?? 0.25;
    if (!Number.isFinite(chance) || chance < 0 || chance > 1) {
        throw new RangeError("crossSubjectChance must be between zero and one.");
    }
    let fallbackReason;
    if (topics.length > 1 && chance > 0 && rng() < chance) {
        try {
            const problem = generateCrossSubjectProblem(topics, getMastery, generationOptions);
            const topic = Object.freeze({
                id: problem.topicId,
                title: problem.sourceTopicTitles.join(" + "),
                subject: "Cross-subject engineering"
            });
            return Object.freeze({ topic, problem, generationMode: "cross-subject" });
        }
        catch (error) {
            fallbackReason = error instanceof Error ? error.message : String(error);
        }
    }
    const selectableTopics = topics;
    const topic = pickWeakestTopic(selectableTopics, getTopicMastery, manifest, rng, materialManifest) || selectableTopics[0];
    if (!topic)
        throw new RangeError("No selectable topic remains in the loaded topic pool.");
    const problem = generateProblem(topic, getMastery, generationOptions);
    return Object.freeze({
        topic: topic,
        problem,
        generationMode: "single-topic",
        ...(fallbackReason ? { crossSubjectFallbackReason: fallbackReason } : {})
    });
}
