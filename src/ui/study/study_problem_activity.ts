import type { AssessmentQuestion } from "@core/assessment/assessment_types.js";
import { QUICK_GENERATION_ATTEMPTS as SHARED_QUICK_GENERATION_ATTEMPTS } from "@core/assessment/assessment_runtime.js";
import {
  renderStructuredAssessmentSpatialContext,
  type StructuredAssessmentSpatialView
} from "@ui/assessment/structured_assessment_view.js";
import type { EquationEntityLike } from "@core/knowledge/equation.js";
import type {
  StudyQueueItem,
  StudySessionState,
  StudyTransitionResult
} from "@core/study/study_session.js";

export interface StudyProblemArtifact<Topic, Problem> {
  readonly topic: Topic;
  readonly problem: Problem;
}

export interface StudyProblemSession<Topic, Problem> {
  readonly topic: Topic;
  readonly problem: Problem;
}

export interface StudyProblemActivityResult<Topic, Problem> {
  readonly topic: Topic;
  readonly problem: Problem;
  readonly selectedEquationIds: string[];
}

export interface StudyProblemCheckpoint {
  readonly activityId: string;
  readonly topicId: string;
  readonly hasProblemSnapshot: true;
  readonly selectedEquationIds: string[];
}

export interface StudyProblemActivityServices<Topic extends { readonly id: string }, Problem> {
  readonly getState: () => StudySessionState | null;
  readonly isCurrentActiveActivity: (activityId: string) => boolean;
  readonly loadTopics: (ids: readonly string[]) => Promise<Topic[]>;
  readonly getStorageKey: (activity: StudyQueueItem) => string;
  readonly restoreProblemSession: (
    topic: Topic,
    topicId: string,
    storageKey: string
  ) => StudyProblemSession<Topic, Problem> | null;
  readonly restoreLegacyProblemSession: (
    topic: Topic,
    topicId: string
  ) => StudyProblemSession<Topic, Problem> | null;
  readonly saveProblemSession: (topicId: string, problem: Problem, storageKey: string) => void;
  readonly generateStructuredProblem: (
    topic: Topic,
    seed: string,
    options?: { readonly quickAnswerOnly?: boolean }
  ) => StudyProblemArtifact<Topic, Problem> | null;
  readonly generateProblem: (
    topic: Topic,
    seed: string,
    options?: { readonly quickAnswerOnly?: boolean }
  ) => StudyProblemArtifact<Topic, Problem> | null;
  readonly generateEquationProblem: (
    topic: Topic,
    seed: string
  ) => StudyProblemArtifact<Topic, Problem> | null;
  readonly checkpoint: (snapshot: StudyProblemCheckpoint) => StudyTransitionResult;
  readonly setState: (state: StudySessionState) => void;
  readonly persist: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function selectedEquationIds(checkpoint: Record<string, unknown> | null): string[] {
  const value = checkpoint?.selectedEquationIds;
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function matchingActivityCheckpoint(
  state: StudySessionState,
  activityId: string
): Record<string, unknown> | null {
  const value = state.currentActivityState;
  return isRecord(value) && value.activityId === activityId ? value : null;
}

/** Restore or deterministically generate the problem payload for one queued Study activity. */
export async function prepareStudyProblemActivity<
  Topic extends { readonly id: string },
  Problem
>(
  activity: StudyQueueItem,
  services: StudyProblemActivityServices<Topic, Problem>
): Promise<StudyProblemActivityResult<Topic, Problem> | null> {
  if (!activity.topicId) throw new Error("The selected Study activity has no topic.");
  const topics = await services.loadTopics([activity.topicId]);
  if (!services.isCurrentActiveActivity(activity.activityId)) return null;
  const state = services.getState();
  if (!state || state.status !== "active") return null;

  const topic = topics[0];
  if (!topic) throw new Error("The selected topic is no longer available.");
  const checkpoint = matchingActivityCheckpoint(state, activity.activityId);
  const hasMatchingCheckpoint = checkpoint !== null;
  const savedEquationIds = selectedEquationIds(checkpoint);
  const storageKey = services.getStorageKey(activity);
  const hasPriorBundleActivity = Boolean(activity.bundleId) &&
    state.queue.slice(0, state.cursor).some(item => item.bundleId === activity.bundleId);
  const requiresBundleSnapshot = Boolean(activity.bundleId) &&
    (hasMatchingCheckpoint || hasPriorBundleActivity);

  let restored = services.restoreProblemSession(topic, activity.topicId, storageKey);
  if (!restored && hasMatchingCheckpoint && !activity.bundleId) {
    restored = services.restoreLegacyProblemSession(topic, activity.topicId);
    if (restored) services.saveProblemSession(restored.topic.id, restored.problem, storageKey);
  }
  if (requiresBundleSnapshot && !restored) {
    throw new Error("The linked scenario for this Study bundle could not be restored. The exercise was not regenerated.");
  }

  const generationSeed = [
    state.plan.seed,
    activity.round,
    activity.recipeIndex,
    activity.topicId,
    activity.type
  ].join(":");
  const isQuickMode = (state.plan as { launchMode?: string } | null)?.launchMode === "quick";
  const QUICK_GENERATION_ATTEMPTS = SHARED_QUICK_GENERATION_ATTEMPTS;
  let artifact = restored
    ? null
    : activity.type === "problem"
      ? services.generateStructuredProblem(topic, generationSeed) ?? services.generateProblem(topic, generationSeed)
      : activity.type === "equation-selection"
        ? services.generateEquationProblem(topic, generationSeed)
        : null;
  if (!restored && isQuickMode && activity.type === "problem") {
    let attempts = 0;
    while (attempts < QUICK_GENERATION_ATTEMPTS && !(artifact?.problem as { quickAnswer?: boolean } | undefined)?.quickAnswer) {
      attempts += 1;
      const retrySeed = generationSeed + ":quick:" + attempts;
      artifact = services.generateStructuredProblem(topic, retrySeed, { quickAnswerOnly: true }) ??
        services.generateProblem(topic, retrySeed, { quickAnswerOnly: true });
    }
    if (!(artifact?.problem as { quickAnswer?: boolean } | undefined)?.quickAnswer) {
      throw new Error("No quick-answer problem could be generated for this on-the-go session.");
    }
  }

  let resolvedTopic: Topic;
  let problem: Problem;
  if (restored) {
    resolvedTopic = restored.topic;
    problem = restored.problem;
  } else {
    if (!artifact) {
      throw new Error("The unified assessment engine could not generate a validated problem for this Study activity.");
    }
    resolvedTopic = artifact.topic;
    problem = artifact.problem;
    services.saveProblemSession(resolvedTopic.id, problem, storageKey);
  }

  const transition = services.checkpoint({
    activityId: activity.activityId,
    topicId: resolvedTopic.id,
    hasProblemSnapshot: true,
    selectedEquationIds: hasMatchingCheckpoint ? savedEquationIds : []
  });
  if (transition.success) services.setState(transition.state);
  services.persist();

  return {
    topic: resolvedTopic,
    problem,
    selectedEquationIds: hasMatchingCheckpoint ? savedEquationIds : []
  };
}

export interface StudyProblemProgress {
  readonly solution: readonly {
    readonly isFaded: boolean;
    readonly isAnswered: boolean;
  }[];
}

export interface StudyProblemContinueButtonServices {
  readonly isStudyProblem: () => boolean;
  readonly getButton: () => HTMLButtonElement | null;
  readonly getProblem: () => StudyProblemProgress | null;
}

/** Keep the next-activity action gated by completion of every visible solution step. */
export function updateStudyProblemContinueButton(
  services: StudyProblemContinueButtonServices
): void {
  if (!services.isStudyProblem()) return;
  const button = services.getButton();
  const problem = services.getProblem();
  if (!button || !problem) return;
  const visibleSteps = problem.solution.filter(step => !step.isFaded);
  const complete = visibleSteps.length > 0 && visibleSteps.every(step => step.isAnswered);
  button.textContent = "Continue to next activity";
  button.disabled = !complete;
  button.title = complete
    ? "Continue your Study session"
    : "Complete the visible solution steps, or use Skip";
}

export interface ProblemTopicViewModel {
  readonly id: string;
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly equations?: readonly EquationEntityLike[];
  readonly applicationReference?: string | null;
}

export interface ProblemViewModel {
  readonly assessmentQuestion?: AssessmentQuestion;
  readonly spatialView?: StructuredAssessmentSpatialView | null;
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly equations?: readonly EquationEntityLike[];
}

export interface CurrentProblemViewServices<
  Topic extends ProblemTopicViewModel,
  Problem extends ProblemViewModel
> {
  readonly getTopic: () => Topic | null;
  readonly getProblem: () => Problem | null;
  readonly getActivity: () => StudyQueueItem | null;
  readonly getNextButton: () => HTMLButtonElement | null;
  readonly getProblemRoot: () => HTMLElement | null;
  readonly renderStructuredAssessment: (root: HTMLElement, question: AssessmentQuestion) => void;
  readonly renderProblem: (
    problem: Problem,
    relations: readonly EquationEntityLike[],
    topicId: string,
    equations: readonly EquationEntityLike[],
    reference: string | null
  ) => void;
  readonly renderTopicBadge: (topic: Topic) => void;
}

/** Render the appropriate problem or structured-assessment view and preserve Study queue identity. */
export function renderCurrentProblemView<
  Topic extends ProblemTopicViewModel,
  Problem extends ProblemViewModel
>(services: CurrentProblemViewServices<Topic, Problem>): void {
  const topic = services.getTopic();
  const problem = services.getProblem();
  if (!topic || !problem) return;

  const nextButton = services.getNextButton();
  const activity = services.getActivity();
  if (nextButton && activity?.type === "problem") {
    nextButton.dataset.studyActivityId = activity.activityId;
  }

  const question = problem.assessmentQuestion;
  const problemRoot = services.getProblemRoot();
  if (
    problemRoot &&
    isRecord(question) &&
    question.kind === "structured-multi-step"
  ) {
    renderStructuredAssessmentSpatialContext(problemRoot, problem.spatialView);
    services.renderStructuredAssessment(problemRoot, question);
  } else {
    services.renderProblem(
      problem,
      problem.solverRelations || topic.solverRelations || [],
      topic.id,
      problem.equations || topic.equations || [],
      topic.applicationReference ?? null
    );
  }
  services.renderTopicBadge(topic);
}
