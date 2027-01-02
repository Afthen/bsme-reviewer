import { createAssessmentRuntime } from "@core/assessment/assessment_runtime.js";
import { evaluateAssessmentResponse } from "@core/assessment/assessment_validation.js";
import type { AssessmentResponseEvaluation, AssessmentResponseSubmission } from "@core/assessment/assessment_validation.js";
import type { AssessmentRuntimeSources } from "@core/assessment/assessment_runtime.js";
import type {
  AssessmentGeneratedProblemArtifact,
  AssessmentGenerationRequest,
  AssessmentQuestion
} from "@core/assessment/assessment_types.js";
import { toGeneratedMcqSets } from "@mcq/assessment_adapter.js";
import type { McqSet } from "@mcq/mcq_types.js";
import type { KnowledgeTopicInput } from "@core/knowledge/engineering_theory.js";

export interface AssessmentMcqSessionBridge<TSnapshot> {
  readonly eventName: string;
  readonly renderMcqSets: (sets: McqSet[]) => void;
  readonly startMcqStudyActivity: (
    sets: McqSet[],
    batchSize: number,
    onComplete: () => void
  ) => boolean;
  readonly startMcqExamActivity?: (
    sets: McqSet[],
    batchSize: number,
    totalTimerSeconds: number,
    onComplete: () => void
  ) => boolean;
  readonly getMcqStudySnapshot: () => TSnapshot | null;
  readonly restoreMcqStudyActivity: (
    sets: McqSet[],
    snapshot: TSnapshot,
    onComplete: () => void
  ) => boolean;
}

export interface AssessmentSessionDependencies<TSnapshot> {
  readonly getTopics: () => Promise<AssessmentRuntimeSources["topics"]>;
  readonly getKnowledgeTopics?: () => Promise<readonly KnowledgeTopicInput[]>;
  readonly getMastery?: AssessmentRuntimeSources["getMastery"];
  readonly getTopicMastery?: AssessmentRuntimeSources["getTopicMastery"];
  readonly topicManifest?: AssessmentRuntimeSources["topicManifest"];
  readonly getMaterialManifest?: () => AssessmentRuntimeSources["materialManifest"];
  readonly options?: AssessmentRuntimeSources["options"];
  readonly mcq: AssessmentMcqSessionBridge<TSnapshot>;
}

export interface AssessmentSessionController {
  isActive(): boolean;
  hasSavedMcqSession(): boolean;
  mountMcqLauncher(staticSets: McqSet[]): void;
  restoreMcqSession(staticSets: McqSet[]): boolean;
  generateMcqReview(staticSets: McqSet[], button?: HTMLButtonElement | null): Promise<void>;
  generateKnowledgeMcqReview(staticSets: McqSet[], mode: "study" | "test" | "quick"): Promise<void>;
  generateProblem(
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number,
    generationOptions?: { readonly quickAnswerOnly?: boolean }
  ): AssessmentGeneratedProblemArtifact | null;
  generateStructuredProblem(
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number,
    generationOptions?: { readonly quickAnswerOnly?: boolean }
  ): AssessmentGeneratedProblemArtifact | null;
  evaluateResponse(question: AssessmentQuestion, submission: AssessmentResponseSubmission): AssessmentResponseEvaluation;
}

const GENERATED_MCQ_SETS_KEY = "bsme.generatedMcqSets.v1";
const GENERATED_MCQ_SNAPSHOT_KEY = "bsme.generatedMcqSnapshot.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMcqSetArray(value: unknown): value is McqSet[] {
  return Array.isArray(value) && value.length > 0 && value.every((set: unknown) => {
    if (!isRecord(set) || typeof set.id !== "string" || typeof set.title !== "string" ||
        !Array.isArray(set.questions) || set.questions.length === 0) {
      return false;
    }
    return set.questions.every((question: unknown) =>
      isRecord(question) &&
      typeof question.id === "string" &&
      typeof question.q === "string" &&
      Array.isArray(question.options) &&
      question.options.every((option: unknown) => typeof option === "string")
    );
  });
}

function readStoredValue<T>(key: string): T | null {
  try {
    const value = globalThis.localStorage.getItem(key);
    return value ? JSON.parse(value) as T : null;
  } catch {
    return null;
  }
}

function createRuntimeSources<TSnapshot>(
  dependencies: AssessmentSessionDependencies<TSnapshot>,
  topics: AssessmentRuntimeSources["topics"],
  crossSubjectChance: number,
  knowledgeTopics: readonly KnowledgeTopicInput[] = []
): AssessmentRuntimeSources {
  const materialManifest = dependencies.getMaterialManifest?.();
  return {
    topics,
    ...(knowledgeTopics.length > 0 ? { knowledgeTopics } : {}),
    ...(dependencies.getMastery ? { getMastery: dependencies.getMastery } : {}),
    ...(dependencies.getTopicMastery ? { getTopicMastery: dependencies.getTopicMastery } : {}),
    ...(dependencies.topicManifest ? { topicManifest: dependencies.topicManifest } : {}),
    ...(materialManifest !== undefined ? { materialManifest } : {}),
    ...(dependencies.options ? { options: { ...dependencies.options, crossSubjectChance } } : {
      options: { crossSubjectChance }
    })
  };
}

export function createAssessmentSessionController<TSnapshot>(
  dependencies: AssessmentSessionDependencies<TSnapshot>
): AssessmentSessionController {
  let active = false;

  const clearSession = (): void => {
    active = false;
    globalThis.localStorage.removeItem(GENERATED_MCQ_SETS_KEY);
    globalThis.localStorage.removeItem(GENERATED_MCQ_SNAPSHOT_KEY);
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

  const mountMcqLauncher = (staticSets: McqSet[]): void => {
    const view = document.getElementById("view-mcq");
    if (!view || active) return;
    view.querySelector("#btn-generate-assessment-mcqs")?.closest(".mcq-generated-launcher")?.remove();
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

  const restoreMcqSession = (staticSets: McqSet[]): boolean => {
    const generatedSets = readStoredValue<unknown>(GENERATED_MCQ_SETS_KEY);
    const snapshot = readStoredValue<TSnapshot>(GENERATED_MCQ_SNAPSHOT_KEY);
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
    } catch (error) {
      console.error("Generated MCQ review could not be restored:", error);
      clearSession();
      showNotice("The saved generated MCQ review could not be restored because its source or response state changed. Generate a new review to continue.");
      return false;
    }
  };

  const generateMcqReview = async (
    staticSets: McqSet[],
    button: HTMLButtonElement | null = null,
    knowledgeOnly = false,
    mode: "study" | "test" | "quick" = "study"
  ): Promise<void> => {
    if (button) button.disabled = true;
    try {
      const topics = await dependencies.getTopics();
      const knowledgeTopics = knowledgeOnly
        ? (dependencies.getKnowledgeTopics ? await dependencies.getKnowledgeTopics() : [])
        : [];
      if (topics.length === 0 && knowledgeTopics.length === 0) {
        showNotice("Select engineering topics in the curriculum hierarchy first.");
        return;
      }
      const runtime = createAssessmentRuntime(createRuntimeSources(dependencies, topics, 0.35, knowledgeTopics));
      const seed = `mcq-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
      const selectedModelIds = knowledgeOnly
        ? runtime.knowledge.models
          .filter(model => knowledgeTopics.some(topic => topic.id === model.topicId))
          .map(model => model.id)
        : undefined;
      const supportedRelations = knowledgeOnly
        ? runtime.knowledge.relations.filter(relation =>
            (!selectedModelIds || selectedModelIds.includes(relation.modelId)) &&
            (
              relation.kind === "vector-dot-product" ||
              relation.kind === "vector-cross-product" ||
              relation.sourceRelationId === "inclined-member-vertical-projection" ||
              relation.sourceRelationId === "inclined-member-horizontal-projection"
            )
          )
        : [];
      const supportedRelationCount = knowledgeOnly ? supportedRelations.length : 12;
      const vectorMethodCandidateCount = knowledgeOnly
        ? new Set(supportedRelations
          .filter(relation => relation.kind === "vector-dot-product" || relation.kind === "vector-cross-product")
          .map(relation => relation.modelId)).size
        : 0;
      const request: AssessmentGenerationRequest = {
        count: knowledgeOnly ? supportedRelationCount + vectorMethodCandidateCount : 12,
        kinds: knowledgeOnly ? ["conceptual-mcq", "numerical-mcq"] : ["conceptual-mcq", "scenario-mcq", "numerical-mcq", "multi-step-mcq"],
        difficulty: ["intermediate"],
        seed,
        ...(selectedModelIds ? { modelIds: selectedModelIds } : {}),
        maxCompositionDepth: knowledgeOnly ? 0 : 2,
        maxCandidateEvaluations: Math.max(1, Math.min(500, runtime.knowledge.relations.length))
      };
      const result = runtime.engine.generate(runtime.knowledge, request);
      const generatedSets = [...toGeneratedMcqSets(result, runtime.knowledge)];
      const count = generatedSets.reduce((total, set) => total + set.questions.length, 0);
      if (count === 0) {
        showNotice("No validated equation-based MCQs could be generated from the selected topics yet.");
        return;
      }

      globalThis.localStorage.setItem(GENERATED_MCQ_SETS_KEY, JSON.stringify(generatedSets));
      active = true;
      const onComplete = (): void => {
        clearSession();
        dependencies.mcq.renderMcqSets(staticSets);
        mountMcqLauncher(staticSets);
      };
      const started = mode === "test" && dependencies.mcq.startMcqExamActivity
        ? dependencies.mcq.startMcqExamActivity(generatedSets, count, 0, onComplete)
        : dependencies.mcq.startMcqStudyActivity(generatedSets, count, onComplete);
      if (!started) {
        clearSession();
        return;
      }
      const snapshot = dependencies.mcq.getMcqStudySnapshot();
      if (snapshot !== null) globalThis.localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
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
    if (snapshot !== null) globalThis.localStorage.setItem(GENERATED_MCQ_SNAPSHOT_KEY, JSON.stringify(snapshot));
  });

  const generateStructuredProblem = (
    topics: AssessmentRuntimeSources["topics"],
    seed: string,
    maxCompositionDepth: number,
    generationOptions?: { readonly quickAnswerOnly?: boolean }
  ): AssessmentGeneratedProblemArtifact | null => {
    const mergedDependencies = generationOptions
      ? { ...dependencies, options: { ...(dependencies.options ?? {}), generationProfile: { ...(dependencies.options?.generationProfile ?? {}), ...(generationOptions.quickAnswerOnly === true ? { quickAnswerOnly: true } : {}) } } }
      : dependencies;
    const runtime = createAssessmentRuntime(createRuntimeSources(
      mergedDependencies,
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
    maxCompositionDepth: number,
    generationOptions?: { readonly quickAnswerOnly?: boolean }
  ): AssessmentGeneratedProblemArtifact | null => {
    const mergedDependencies = generationOptions
      ? { ...dependencies, options: { ...(dependencies.options ?? {}), generationProfile: { ...(dependencies.options?.generationProfile ?? {}), ...(generationOptions.quickAnswerOnly === true ? { quickAnswerOnly: true } : {}) } } }
      : dependencies;
    const runtime = createAssessmentRuntime(createRuntimeSources(
      mergedDependencies,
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
    const result = runtime.engine.generate(runtime.knowledge, request);
    if (result.artifacts.length === 0) {
      console.error(
        "Word-problem assessment generation produced no validated artifact: " +
        JSON.stringify({ seed, status: result.status, diagnostics: result.diagnostics })
      );
    }
    return result.artifacts[0] ?? null;
  };

  return Object.freeze({
    isActive: () => active,
    hasSavedMcqSession: () => {
      const generatedSets = readStoredValue<unknown>(GENERATED_MCQ_SETS_KEY);
      const snapshot = readStoredValue<unknown>(GENERATED_MCQ_SNAPSHOT_KEY);
      return isMcqSetArray(generatedSets) && snapshot !== null;
    },
    mountMcqLauncher,
    restoreMcqSession,
    generateMcqReview,
    generateKnowledgeMcqReview: (staticSets: McqSet[], mode: "study" | "test" | "quick") => generateMcqReview(staticSets, null, true, mode),
    generateProblem,
    generateStructuredProblem,
    evaluateResponse: evaluateAssessmentResponse
  });
}
