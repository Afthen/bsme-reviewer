import { createAssessmentRuntime, type AssessmentRuntimeSources } from "../core/assessment_runtime.js";
import { evaluateAssessmentResponse } from "../core/assessment_validation.js";
import type {
  AssessmentGeneratedProblemArtifact,
  AssessmentGenerationRequest
} from "../core/assessment_types.js";
import { toGeneratedMcqSets } from "../mcq/assessment_adapter.js";
import type { McqSet } from "../mcq/mcq_types.js";
import type { McqStudySnapshot } from "./mcq_view.js";
import type { McqStudyCompletionResult } from "./study_mcq_activity.js";

const GENERATED_MCQ_SETS_KEY = "bsme.generatedMcqSets.v1";
const GENERATED_MCQ_SNAPSHOT_KEY = "bsme.generatedMcqSnapshot.v1";

export interface AssessmentSessionMcqServices {
  readonly eventName: string;
  renderMcqSets(sets: readonly McqSet[]): void;
  startMcqStudyActivity(
    sets: readonly McqSet[],
    count: number,
    onComplete: (result: McqStudyCompletionResult) => void
  ): boolean;
  getMcqStudySnapshot(): McqStudySnapshot | null;
  restoreMcqStudyActivity(
    sets: readonly McqSet[],
    snapshot: unknown,
    onComplete: (result: McqStudyCompletionResult) => void
  ): boolean;
}

export interface AssessmentSessionDependencies {
  getTopics(): Promise<AssessmentRuntimeSources["topics"]>;
  readonly getMastery?: NonNullable<AssessmentRuntimeSources["getMastery"]>;
  readonly getTopicMastery?: NonNullable<AssessmentRuntimeSources["getTopicMastery"]>;
  readonly topicManifest?: NonNullable<AssessmentRuntimeSources["topicManifest"]>;
  getMaterialManifest?: () => AssessmentRuntimeSources["materialManifest"];
  readonly options?: NonNullable<AssessmentRuntimeSources["options"]>;
  readonly mcq: AssessmentSessionMcqServices;
}

export interface AssessmentSessionController {
  isActive(): boolean;
  mountMcqLauncher(staticSets: readonly McqSet[]): void;
  restoreMcqSession(staticSets: readonly McqSet[]): boolean;
  generateMcqReview(staticSets: readonly McqSet[], button?: HTMLButtonElement | null): Promise<void>;
  generateProblem(
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number
  ): AssessmentGeneratedProblemArtifact | null;
  generateStructuredProblem(
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number
  ): AssessmentGeneratedProblemArtifact | null;
  readonly evaluateResponse: typeof evaluateAssessmentResponse;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMcqSetArray(value: unknown): value is McqSet[] {
  return Array.isArray(value) && value.every(set => {
    if (!isRecord(set) || typeof set.id !== "string" || typeof set.title !== "string" ||
        !Array.isArray(set.questions) || set.questions.length === 0) return false;
    return set.questions.every(question =>
      isRecord(question) &&
      typeof question.id === "string" &&
      typeof question.q === "string" &&
      Array.isArray(question.options) &&
      question.options.every(option => typeof option === "string")
    );
  });
}

function readStoredValue(key: string): unknown {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as unknown : null;
  } catch {
    return null;
  }
}

function createRuntimeSources(
  dependencies: AssessmentSessionDependencies,
  topics: AssessmentRuntimeSources["topics"],
  crossSubjectChance: number
): AssessmentRuntimeSources {
  const materialManifest = dependencies.getMaterialManifest?.();
  return {
    topics,
    ...(dependencies.getMastery ? { getMastery: dependencies.getMastery } : {}),
    ...(dependencies.getTopicMastery ? { getTopicMastery: dependencies.getTopicMastery } : {}),
    ...(dependencies.topicManifest ? { topicManifest: dependencies.topicManifest } : {}),
    ...(materialManifest !== undefined ? { materialManifest } : {}),
    options: dependencies.options
      ? { ...dependencies.options, crossSubjectChance }
      : { crossSubjectChance }
  };
}

export function createAssessmentSessionController(
  dependencies: AssessmentSessionDependencies
): AssessmentSessionController {
  let active = false;

  const clearSession = (): void => {
    active = false;
    localStorage.removeItem(GENERATED_MCQ_SETS_KEY);
    localStorage.removeItem(GENERATED_MCQ_SNAPSHOT_KEY);
  };

  const showNotice = (message: string): void => {
    const view = document.getElementById("view-mcq");
    if (!view) return;
    view.querySelector(".mcq-generated-notice")?.remove();
    const notice = document.createElement("p");
    notice.className = "mcq-generated-notice";
    notice.textContent = message;
    view.prepend(notice);
  };

  const mountMcqLauncher = (staticSets: readonly McqSet[]): void => {
    const view = document.getElementById("view-mcq");
    if (!view || active) return;
    view.querySelector("#btn-generate-assessment-mcqs")
      ?.closest(".mcq-generated-launcher")
      ?.remove();
    const wrapper = document.createElement("div");
    wrapper.className = "mcq-generated-launcher";
    const button = document.createElement("button");
    button.id = "btn-generate-assessment-mcqs";
    button.type = "button";
    button.className = "btn btn-primary";
    button.textContent = "Generate MCQs";
    button.addEventListener("click", () => {
      void generateMcqReview(staticSets, button);
    });
    wrapper.appendChild(button);
    view.prepend(wrapper);
  };

  const restoreMcqSession = (staticSets: readonly McqSet[]): boolean => {
    const generatedSets = readStoredValue(GENERATED_MCQ_SETS_KEY);
    const snapshot = readStoredValue(GENERATED_MCQ_SNAPSHOT_KEY);
    if (!isMcqSetArray(generatedSets) || snapshot === null) {
      clearSession();
      return false;
    }
    try {
      active = true;
      const restored = dependencies.mcq.restoreMcqStudyActivity(generatedSets, snapshot, () => {
        clearSession();
        dependencies.mcq.renderMcqSets(staticSets);
        mountMcqLauncher(staticSets);
      });
      if (!restored) {
        clearSession();
        return false;
      }
      return true;
    } catch {
      clearSession();
      return false;
    }
  };

  const generateMcqReview = async (
    staticSets: readonly McqSet[],
    button: HTMLButtonElement | null = null
  ): Promise<void> => {
    if (button) button.disabled = true;
    try {
      const topics = await dependencies.getTopics();
      if (topics.length === 0) {
        showNotice("Select engineering topics in the curriculum hierarchy first.");
        return;
      }
      const runtime = createAssessmentRuntime(createRuntimeSources(dependencies, topics, 0.35));
      const seed = `mcq-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
      const request: AssessmentGenerationRequest = {
        count: 12,
        kinds: ["conceptual-mcq", "scenario-mcq", "numerical-mcq", "multi-step-mcq"],
        difficulty: ["intermediate"],
        seed,
        maxCompositionDepth: 2,
        maxCandidateEvaluations: Math.max(1, Math.min(500, runtime.knowledge.relations.length))
      };
      const result = runtime.engine.generate(runtime.knowledge, request);
      const generatedSets = [...toGeneratedMcqSets(result, runtime.knowledge)];
      const count = generatedSets.reduce((total, set) => total + set.questions.length, 0);
      if (count === 0) {
        showNotice("No validated equation-based MCQs could be generated from the selected topics yet.");
        return;
      }
      localStorage.setItem(GENERATED_MCQ_SETS_KEY, JSON.stringify(generatedSets));
      active = true;
      const onComplete = (_result: McqStudyCompletionResult): void => {
        clearSession();
        dependencies.mcq.renderMcqSets(staticSets);
        mountMcqLauncher(staticSets);
      };
      const started = dependencies.mcq.startMcqStudyActivity(generatedSets, count, onComplete);
      if (!started) {
        clearSession();
        return;
      }
      const snapshot = dependencies.mcq.getMcqStudySnapshot();
      if (snapshot !== null) {
        localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
      }
    } catch (error) {
      console.error("Generated MCQ review could not start:", error);
      showNotice("Generated MCQ review could not start. Check the selected topic data and try again.");
    } finally {
      if (button) button.disabled = false;
    }
  };

  document.addEventListener(dependencies.mcq.eventName, () => {
    if (!active) return;
    const snapshot = dependencies.mcq.getMcqStudySnapshot();
    if (snapshot !== null) {
      localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
    }
  });

  const generateStructuredProblem = (
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number
  ): AssessmentGeneratedProblemArtifact | null => {
    const runtime = createAssessmentRuntime(createRuntimeSources(
      dependencies,
      topics,
      maxCompositionDepth > 1 ? 0.35 : 0
    ));
    const request: AssessmentGenerationRequest = {
      count: 1,
      kinds: ["structured-multi-step"],
      difficulty: ["intermediate"],
      seed,
      maxCompositionDepth,
      maxCandidateEvaluations: Math.max(50, topics.length * 4)
    };
    const result = runtime.engine.generate(runtime.knowledge, request);
    if (result.artifacts.length === 0) {
      console.warn("Structured assessment generation produced no validated artifact.", {
        status: result.status,
        diagnostics: result.diagnostics
      });
    }
    return result.artifacts[0] ?? null;
  };

  const generateProblem = (
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number
  ): AssessmentGeneratedProblemArtifact | null => {
    const runtime = createAssessmentRuntime(createRuntimeSources(
      dependencies,
      topics,
      maxCompositionDepth > 1 ? 0.35 : 0
    ));
    const request: AssessmentGenerationRequest = {
      count: 1,
      kinds: ["word-problem"],
      difficulty: ["intermediate"],
      seed,
      maxCompositionDepth,
      maxCandidateEvaluations: Math.max(1, topics.length)
    };
    return runtime.engine.generate(runtime.knowledge, request).artifacts[0] ?? null;
  };

  return Object.freeze({
    isActive: () => active,
    mountMcqLauncher,
    restoreMcqSession,
    generateMcqReview,
    generateProblem,
    generateStructuredProblem,
    evaluateResponse: evaluateAssessmentResponse
  });
}
