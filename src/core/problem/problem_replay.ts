import { generateProblem } from "./problem_gen.js";
import { createStudySeededRandom } from "@core/study/study_session.js";
import {
  decodeReplaySeed,
  encodeProblemCode,
  extractProblemCode,
  GENERATOR_VERSION
} from "./problem_code.js";
import type { ProblemCode, ReplayGenerationProfile } from "./problem_code.js";
import type { GeneratedProblem } from "./problem_types.js";
import type { MasteryLookup } from "@core/knowledge/graph_solver.js";

export type ReplayTopic = Parameters<typeof generateProblem>[0];
export type ReplayTopicLoader = (topicId: string) => Promise<ReplayTopic | null>;

export interface ReplayedProblem {
  readonly code: ProblemCode;
  readonly problem: GeneratedProblem;
  readonly versionNote?: string;
}

function replayProfile(profile: ReplayGenerationProfile): {
  minimumSteps?: number;
  disableFading?: boolean;
  quickAnswerOnly?: boolean;
} {
  return {
    ...(profile.minimumSteps !== undefined ? { minimumSteps: profile.minimumSteps } : {}),
    ...(profile.disableFading === true ? { disableFading: true } : {}),
    ...(profile.quickAnswerOnly === true ? { quickAnswerOnly: true } : {})
  };
}

/**
 * Rebuild the exact generated problem from its code alone.
 * No app session, selected topics, mastery state or local storage is read.
 */
export async function replayProblemFromCode(
  input: string,
  loadTopic: ReplayTopicLoader
): Promise<ReplayedProblem> {
  const code = extractProblemCode(input);
  if (!code) throw new Error("Invalid problem code.");
  const topic = await loadTopic(code.topicId);
  if (!topic) throw new Error(`Unknown topic "${code.topicId}".`);

  const payload = decodeReplaySeed(code.seed);
  const originalRandom = Math.random;
  let problem: GeneratedProblem;
  try {
    if (payload) {
      const random = createStudySeededRandom(payload.originalSeed);
      for (let index = 0; index < payload.drawOffset; index += 1) random();
      Math.random = random;
      const fadedEqIds = new Set(payload.plan.fadedEqIds);
      const mastery: MasteryLookup = (node) => {
        const id = String(node?.masteryId || node?.id || "");
        return fadedEqIds.has(id) ? 1 : 0;
      };
      const generationProfile = payload.generationProfile ? replayProfile(payload.generationProfile) : null;
      problem = generateProblem(topic, mastery, {
        statementSeed: payload.originalSeed,
        ...(generationProfile ? { generationProfile } : {}),
        replayPlan: payload.plan
      });
    } else {
      const random = createStudySeededRandom(code.seed);
      Math.random = random;
      const mode = code.unitSystem === "English" ? "US" : code.unitSystem;
      problem = generateProblem(topic, () => 0, {
        statementSeed: code.seed,
        mode
      });
    }
  } finally {
    Math.random = originalRandom;
  }

  const versionNote = code.version !== GENERATOR_VERSION
    ? `This code came from generator version ${code.version}. This app runs ${GENERATOR_VERSION}. Closest match below.`
    : undefined;
  return {
    code,
    problem: {
      ...problem,
      problemCode: encodeProblemCode(code),
      ...(versionNote ? { versionNote } : {})
    },
    ...(versionNote ? { versionNote } : {})
  };
}
