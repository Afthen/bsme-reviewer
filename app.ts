/**
 * app.js
 * Application Lifecycle & Multi-Tier Topic Orchestrator.
 */

import { TOPIC_MANIFEST, TOPIC_EQUATION_MANIFEST, loadEquationManifest, hasTopic, loadTopic, loadTopics } from "./src/topics/index.js";
import { MCQ_MANIFEST, hasMcqSet, loadMcqSets } from "./src/mcq/index.js";
import {
  listCustomManifests, loadCustomSet, deleteCustomSet
} from "./src/mcq/custom_store.js";
import { getMcqManifestReviewSummary, selectBatch } from "./src/mcq/engine.js";
import { generateProblem } from "./src/core/problem/problem_gen.js";
import { encodeProblemCode, parseProblemCodeFromUrl } from "./src/core/problem/problem_code.js";
import { replayProblemFromCode } from "./src/core/problem/problem_replay.js";
import { createAssessmentSessionController } from "./src/ui/assessment/assessment_sessions.js";
import { formatStudySessionTime } from "./src/core/study/study_session_format.js";
import { StudySessionTimer } from "./src/core/study/study_session_timer.js";
import { renderUnitConversionStudyActivity } from "./src/ui/study/study_unit_conversion_activity.js";
import { renderMcqStudyActivity } from "./src/ui/study/study_mcq_activity.js";
import { coordinateStudyActivity, renderStudyActivityWithRecovery } from "./src/ui/study/study_activity_coordinator.js";
import { prepareStudyProblemActivity, updateStudyProblemContinueButton, renderCurrentProblemView } from "./src/ui/study/study_problem_activity.js";
import { launchStudySession } from "./src/core/study/study_session_launcher.js";
import { completeStudyActivityLifecycle, finishStudySessionEarly, expireStudyTestSession } from "./src/core/study/study_session_completion.js";
import { SELECTED_TOPICS_KEY, SELECTED_MCQS_KEY, loadSelectedTopicIds, loadSelectedMcqIds, normalizeCurriculumSelection } from "./src/core/study/selection_storage.js";
import { getStudyProblemSessionStorageKey, getStudyProblemSessionStorageKeys, listStudyProblemSessionStorageKeys } from "./src/core/study/study_problem_session_storage.js";
import {
  loadMastery, configureMasteryModel, configureMasteryPool,
  buildEquationMaterialProjection, getDecayedMastery, getMasteryDetails,
  exportMasteryJSON, importMasteryJSON, parseMasteryPayload, recordEquationSelectionAttempt, recordUnitConversionAttempt
} from "./src/mastery/index.js";
import { renderProblemView, PROBLEM_SESSION_CHANGED_EVENT } from "./src/ui/problem/problem_view.js";
import { renderStructuredAssessmentView } from "./src/ui/assessment/structured_assessment_view.js";
import {
  saveProblemSession, restoreProblemSession, clearProblemSession, STUDY_PROBLEM_SESSION_STORAGE_KEY
} from "./src/core/problem/problem_session.js";
import {
  renderMcqSets, startMcqStudyActivity, startMcqExamActivity, cancelMcqStudyActivity,
  getMcqStudySnapshot, restoreMcqStudyActivity, MCQ_STUDY_STATE_CHANGED_EVENT,
  handleMcqAnswerCommand, handleMcqSubmitCommand
} from "./src/ui/mcq/mcq_view.js";
import { initSidebarView, openSidebar, closeSidebar, initWorkspaceNavigation, setActivePanel, setSidebarNavSelection, activateWorkspacePanel } from "./src/ui/sidebar_view.js";
import { MASTERY_CHANGED_EVENT } from "./src/ui/mastery/mastery_events.js";
import { initMasteryTransfer } from "./src/ui/mastery/mastery_transfer_view.js";
import { renderMcqEmptyPrompt as renderMcqEmptyPromptView } from "./src/ui/mcq/mcq_empty_prompt_view.js";
import { clearProblemSelectionPrompt, renderProblemSelectionPrompt, renderProblemTopicBadge } from "./src/ui/problem/problem_selection_prompt_view.js";
import { applyStudyWorkspaceMode, renderStudyActivityErrorView, renderStudyHomeView } from "./src/ui/study/study_workspace_view.js";
import {
  createStudySeededRandom,
  markStudyActivityPresented, recordStudyPreparationFailure, STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT,
  getCurrentStudyActivity,
  checkpointStudyActivity, loadStudySession, resumeStudySession, saveStudySession
} from "./src/core/study/study_session.js";
import { buildEquationSelectionExercise } from "./src/core/knowledge/equation_path.js";
import { renderEquationSelectionView } from "./src/ui/equations/equation_selection_view.js";
import { renderStudyLauncherView, renderStudySessionBar as renderStudySessionBarView, renderStudySummaryView } from "./src/ui/study/study_launcher_view.js";
import type { StudySummaryTestResult } from "./src/ui/study/study_launcher_view.js";
import { renderStudyReadingView } from "./src/ui/study/study_reading_view.js";
import { normalizeLearnerMode, normalizeQuestionCountForMode, launchModeForLearnerMode, TEST_TIME_LIMIT_SECONDS, type LearnerMode } from "./src/core/study/learning_modes.js";
import { appendTestResult, computeTestMastery, loadTestRecords, TEST_MASTERY_MIN_GAP_MS, TEST_MASTERY_REQUIRED_PASSES, TEST_PASS_RATIO } from "./src/core/mastery/test_mastery.js";
import { computeTestSessionResult } from "./src/core/study/test_session_result.js";
import { renderStudySecondarySurfaces } from "./src/ui/study/study_secondary_surfaces.js";
import { renderStudyLessonView } from "./src/ui/study/study_lesson_view.js";
import { renderLearningCheckView } from "./src/ui/study/learning_check_view.js";
import { computeLearningCheck, buildLearningCheckViewModel } from "./src/core/learning/learning_check.js";
import { dieselCycleLesson } from "./src/topics/powerplant_design/internal_combustion_engines/diesel_cycle/lesson.js";
import { measurementUncertaintyLesson } from "./src/topics/mathematics/engineering_data_analysis/measurement_uncertainty/lesson.js";
import { cantileverEndLoadDeflectionLesson } from "./src/topics/machine_design/beams/cantilever_end_load_deflection/lesson.js";
import { axialMembersLesson } from "./src/topics/machine_design/stress/axial_members/lesson.js";
import { torsionLesson } from "./src/topics/machine_design/stress/torsion/lesson.js";
import { beamBendingShearLesson } from "./src/topics/machine_design/stress/beam_bending_shear/lesson.js";
import { combinedLoadingLesson } from "./src/topics/machine_design/stress/combined_loading/lesson.js";
import { lessonTopicPending, type Lesson } from "./src/core/study/lesson_gate.js";
import { loadLessonSeen, markLessonSeen } from "./src/core/study/lesson_storage.js";
const lessonTopicIds = [
  dieselCycleLesson.topicId,
  measurementUncertaintyLesson.topicId,
  cantileverEndLoadDeflectionLesson.topicId,
  axialMembersLesson.topicId,
  torsionLesson.topicId,
  beamBendingShearLesson.topicId,
  combinedLoadingLesson.topicId
] as const;
import { renderReviewLaterView } from "./src/ui/study/review_later_view.js";
import { renderMasteryView } from "./src/ui/mastery/mastery_view.js";
import { buildMasteryViewModel } from "./src/ui/mastery/mastery_view.js";
import { renderMeleExamView } from "./src/ui/mastery/mele_exam_view.js";
import { computeMeleReadiness } from "./src/core/mastery/mele_readiness.js";
import { MELE_TOPIC_SUBJECTS } from "./src/curriculum/mesl/mele_topic_subject_map.js";
import { renderAtlasView } from "./src/ui/atlas/atlas_view.js";
import { buildAtlasViewModel } from "./src/ui/atlas/atlas_view.js";
import { buildSkipFlow, computeLearnerFlowState, countConsecutiveSkips } from "./src/core/study/flow_state.js";
import type { SkipFlow } from "./src/core/study/flow_state.js";
import { bindProblemSkipControl, hideSkipNotice, showSkipNotice, SKIP_PROBLEM_BUTTON_ID, SKIP_PROBLEM_STATUS_ID } from "./src/ui/study/study_skip_control.js";
import type { FlowReviewItemInput, FlowTopicMasteryInput, LearnerFlowState } from "./src/core/study/flow_state.js";
import { renderCurriculumExplorerView } from "./src/ui/curriculum/curriculum_explorer_view.js";
import { MESL_STATICS_TOPICS } from "./src/curriculum/mesl/courses/statics.js";
import { MESL_TRIGONOMETRY_TOPICS } from "./src/curriculum/mesl/trigonometry.js";
import { CurriculumExplorerController, isCurriculumCatalog } from "./src/ui/curriculum/curriculum_explorer_controller.js";
import { configureStudyCommandDispatcher } from "./src/core/study/study_commands.js";
import { renderStudyActivitySelector } from "./src/ui/study/study_activity_selector.js";
import {
  loadStudyActivityTypes, saveStudyActivityTypes,
  loadStudyLaunchMode, saveStudyLaunchMode,
  loadStudyMcqSettings,
  loadStudySessionSettings, saveStudySessionSettings,
  loadStudySupportSettings, saveStudySupportSettings
} from "./src/core/study/study_preferences.js";
import { generateUnitConversionExercise } from "./src/core/physics/unit_conversion_activity.js";
import { isTestSupportDisabled } from "./src/ui/study/study_support_controls.js";
import { renderUnitConversionView } from "./src/ui/unit/unit_conversion_view.js";
import { initializeThemeController } from "./src/ui/theme_controller.js";
import { hydrateOcticons } from "./src/ui/octicons.js";
import {
  initTopicMasteryTree, updateTopicMasteryTree
} from "./src/ui/topic/topic_mastery_tree.js";
import type { TopicEquationManifestEntry } from "./src/topics/index.js";
import type { CrossSubjectTopic } from "./src/core/knowledge/topic_connections.js";
import type { KnowledgeTopicInput } from "./src/core/knowledge/engineering_theory.js";
import type { GeneratedProblem, PersistedProblem, ProblemStep, ProblemTopic, ProblemSystem } from "./src/core/problem/problem_types.js";
import type { AssessmentQuestion } from "./src/core/assessment/assessment_types.js";
import type { StudySessionState, StudyQueueItem, StudyActivityOutcomeStatus, StudyTransitionResult } from "./src/core/study/study_session.js";
import type { StudyActivityType, StudyLaunchMode } from "./src/core/study/study_types.js";
import type { StudySessionSettings, StudyMcqSettings, StudySupportSettings } from "./src/core/study/study_preferences.js";
import type { TopicMasteryTreeOptions } from "./src/ui/topic/topic_mastery_tree.js";
import type { EquationEntityLike } from "./src/core/knowledge/equation.js";
import type { VariableMetadata } from "./src/cas/algebra.js";
import type { StudySessionLauncherServices } from "./src/core/study/study_session_launcher.js";
import type { StudySessionCompletionServices } from "./src/core/study/study_session_completion.js";
import type { UnitConversionCheckpoint } from "./src/ui/study/study_unit_conversion_activity.js";
import type { UnitClickProblem, UnitClickVariable } from "./src/ui/unit/unit_click_view.js";
import type { McqSet, McqManifestEntry, CustomMcqManifest, McqManifestReviewSummary } from "./src/mcq/mcq_types.js";
import type { McqStudyCompletionResult } from "./src/ui/study/study_mcq_activity.js";
import type { MasteryLookup } from "./src/core/knowledge/graph_solver.js";
import type { TopicSelectionTopic, TopicSelectionManifestEntry, TopicResolver } from "./src/core/knowledge/topic_mix.js";
import type { MasteryTopic } from "./src/mastery/types.js";
import type { MaterialTopic } from "./src/mastery/material.js";


type MasteryLookupWithDetails = MasteryLookup & {
  readonly details: (equation: Parameters<MasteryLookup>[0]) => ReturnType<typeof getMasteryDetails>;
};
type CurrentProblem = Parameters<typeof renderProblemView>[0] & {
  readonly assessmentQuestion?: AssessmentQuestion;
  readonly system: Parameters<typeof renderProblemView>[0]["system"] & { readonly shaft_application?: string };
};
type CurrentTopic = Omit<ProblemTopic, "id" | "equations"> & {
  readonly id: string;
  readonly equations?: readonly EquationEntityLike[];
  readonly solverRelations?: readonly EquationEntityLike[];
  readonly title?: string;
  readonly subject?: string;
  readonly category?: string;
  readonly categoryPath?: readonly string[];
  readonly applicationReference?: string | null;
};
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isCrossSubjectTopic(value: unknown): value is CrossSubjectTopic {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.createSystem !== "function" ||
      !isRecord(value.varsDb) || !Array.isArray(value.equations)) return false;
  return value.equations.every(equation => isRecord(equation) && typeof equation.id === "string");
}
function isStudyTransitionResult(value: unknown): value is StudyTransitionResult {
  return isRecord(value) && typeof value.success === "boolean" &&
    (!value.success || isRecord(value.state));
}
function isStudyActivityOutcomeStatus(value: unknown): value is StudyActivityOutcomeStatus {
  return value === "completed" || value === "skipped" || value === "abandoned";
}
function isStringRecord(value: unknown): value is Readonly<Record<string, string>> {
  return isRecord(value) && Object.values(value).every(item => typeof item === "string");
}
function isUnitConversionCheckpoint(value: unknown): value is UnitConversionCheckpoint {
  if (!isRecord(value) || typeof value.answer !== "string" || typeof value.attemptCount !== "number" || typeof value.completed !== "boolean") return false;
  return value.attempts === undefined || (Array.isArray(value.attempts) && value.attempts.every(attempt =>
    isRecord(attempt) && typeof attempt.skillId === "string" && typeof attempt.success === "boolean" && typeof attempt.eventId === "string"
  ));
}
function toUnitClickProblem(problem: CurrentProblem): UnitClickProblem {
  const varsDb: Record<string, UnitClickVariable> = {};
  for (const [key, metadata] of Object.entries(problem.varsDb)) {
    if (!metadata) continue;
    varsDb[key] = {
      ...(typeof metadata.name === "string" ? { name: metadata.name } : {}),
      ...(typeof metadata.unit === "string" ? { unit: metadata.unit } : {}),
      ...(typeof metadata.dimension === "string" ? { dimension: metadata.dimension } : metadata.dimension === null ? { dimension: null } : {})
    };
  }
  return {
    system: {
      ...(isStringRecord(problem.system._displayNames) ? { _displayNames: { ...problem.system._displayNames } } : {}),
      ...(isStringRecord(problem.system._u) ? { _u: { ...problem.system._u } } : {})
    },
    varsDb
  };
}
function normalizeCurrentTopic(value: unknown): CurrentTopic | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;
  const { id: _baseId, equations: _baseEquations, ...baseFields } = value as unknown as ProblemTopic;
  return {
    ...baseFields,
    id: value.id,
    ...(typeof value.title === "string" ? { title: value.title } : {}),
    ...(typeof value.subject === "string" ? { subject: value.subject } : {}),
    ...(typeof value.category === "string" ? { category: value.category } : {}),
    ...(Array.isArray(value.categoryPath) && value.categoryPath.every(item => typeof item === "string")
      ? { categoryPath: value.categoryPath as string[] } : {}),
    ...(typeof value.applicationReference === "string" ? { applicationReference: value.applicationReference } : {}),
    ...(Array.isArray(value.equations) && value.equations.every(isEquationRelation) ? { equations: value.equations } : {}),
    ...(Array.isArray(value.solverRelations) && value.solverRelations.every(isEquationRelation) ? { solverRelations: value.solverRelations } : {})
  };
}
function isCurrentProblemStep(value: unknown): value is CurrentProblem["solution"][number] {
  return isRecord(value) && typeof value.targetVar === "string" && typeof value.expectedVal === "number";
}
function isEquationRelation(value: unknown): value is EquationEntityLike {
  return isRecord(value) && typeof value.id === "string";
}
function normalizeCurrentProblem(
  value: unknown,
  topic: CurrentTopic,
  assessmentQuestion?: AssessmentQuestion
): CurrentProblem | null {
  if (!isRecord(value) || typeof value.topicId !== "string" || typeof value.statement !== "string" ||
      !isRecord(value.system) || !Array.isArray(value.solution) || !value.solution.every(isCurrentProblemStep) ||
      !Array.isArray(value.equations) || !value.equations.every(isEquationRelation) ||
      !Array.isArray(value.solverRelations) || !value.solverRelations.every(isEquationRelation)) return null;
  const varsDbSource = isRecord(value.varsDb) ? value.varsDb : {};
  const varsDb = Object.fromEntries(Object.entries(varsDbSource).map(([key, metadata]) => {
    if (!isRecord(metadata)) return [key, undefined];
    return [key, {
      ...metadata,
      ...(metadata.isConstant === true ? { isConstant: true } : {}),
      ...(metadata.isInteger === true ? { isInteger: true } : {}),
      ...(typeof metadata.tolerance === "number" ? { tolerance: metadata.tolerance } : {})
    }];
  })) as CurrentProblem["varsDb"];
  const systemSource = value.system;
  const system = {
    ...systemSource,
    ...(isStringRecord(systemSource._u) ? { _u: systemSource._u } : {}),
    ...(isStringRecord(systemSource._displaySymbols) ? { _displaySymbols: systemSource._displaySymbols } : {}),
    ...(isStringRecord(systemSource._displayNames) ? { _displayNames: systemSource._displayNames } : {}),
    ...(typeof systemSource.shaft_application === "string" ? { shaft_application: systemSource.shaft_application } : {})
  } as CurrentProblem["system"];
  const title = typeof value.title === "string" ? value.title : topic.title || topic.id;
  const question = assessmentQuestion ??
    (isRecord(value.assessmentQuestion) && typeof value.assessmentQuestion.kind === "string"
      ? value.assessmentQuestion as unknown as AssessmentQuestion
      : undefined);
  const { spatialView: _spatialView, ...problemFields } = value;
  const normalized: CurrentProblem = {
    ...problemFields,
    title,
    topicId: value.topicId,
    statement: value.statement,
    solution: value.solution,
    equations: value.equations,
    solverRelations: value.solverRelations,
    system,
    varsDb,
    givens: Array.isArray(value.givens) && value.givens.every(item => typeof item === "string") ? value.givens as string[] : [],
    ...(question ? { assessmentQuestion: question } : {}),
    ...(Array.isArray(value.distractors) && value.distractors.every(item => typeof item === "string") ? { distractors: value.distractors as string[] } : {}),
    ...(value.sciVars instanceof Set && [...value.sciVars].every(item => typeof item === "string") ? { sciVars: value.sciVars as ReadonlySet<string> } : {})
  };
  if (isRecord(_spatialView) &&
      ((_spatialView.kind === "legacy-model" && isRecord(_spatialView.model)) ||
       (_spatialView.kind === "projection-layout" && isRecord(_spatialView.projection) && isRecord(_spatialView.layout)))) {
    normalized.spatialView = _spatialView as NonNullable<CurrentProblem["spatialView"]>;
  }
  return normalized;
}
const masteryFor = (_topic: MasteryTopic | null): MasteryLookupWithDetails => {
  const lookup: MasteryLookup = equation => {
    const result = getDecayedMastery(equation);
    return typeof result === "number" ? result : result.selectionMastery;
  };
  return Object.assign(lookup, { details: (equation: Parameters<MasteryLookup>[0]) => getMasteryDetails(equation) });
};
const topicMasteryDetailsFor: TopicResolver = (_topic: TopicSelectionTopic) =>
  equation => getMasteryDetails(equation.masteryId || equation.eqId || equation.id || "");
function markAppPerformance(name: string): void {
  if (typeof performance !== "undefined" && typeof performance.mark === "function") {
    performance.mark(`bsme:${name}`);
  }
}

let equationManifest: readonly TopicEquationManifestEntry[] = TOPIC_EQUATION_MANIFEST;
let equationManifestPromise: Promise<readonly TopicEquationManifestEntry[]> | null = null;
let masteryModelHasFullInventory = equationManifest.length > 0;
const observedTopicInventory = new Map<string, CrossSubjectTopic>();
let selectionMaterialManifest: ReturnType<typeof buildEquationMaterialProjection>["topics"] = [];

async function ensureEquationManifest() {
  if (equationManifest.length > 0) {
    configureMasteryModel(equationManifest);
    masteryModelHasFullInventory = true;
    markAppPerformance("equation-manifest-ready");
    markAppPerformance("topic-tree-ready");
    return equationManifest;
  }
  if (!equationManifestPromise) {
    equationManifestPromise = loadEquationManifest().then(manifest => {
      equationManifest = manifest;
      configureMasteryModel(equationManifest);
      masteryModelHasFullInventory = true;
      refreshCurriculumSelector();
      markAppPerformance("equation-manifest-ready");
      markAppPerformance("topic-tree-ready");
      return equationManifest;
    }).finally(() => {
      equationManifestPromise = null;
    });
  }
  return equationManifestPromise;
}

function openStudyActivitiesSelector() {
  setSidebarNavSelection(learnerMode);
  openSidebar();
}

function openCurriculumSelector() {
  setSidebarNavSelection("topics");
  openSidebar();
  ensureEquationManifest().catch(error => {
    console.error("Could not load equation mastery inventory:", error);
  });
}

const curriculumExplorerController = new CurriculumExplorerController({
  getRoot: () => document.getElementById("view-curriculum"),
  setSidebarNavSelection,
  setActivePanel,
  fetchCatalog: async () => {
    const response = await fetch("./src/curriculum/catalog.json");
    if (!response.ok) throw new Error("Curriculum catalog request failed (" + response.status + ").");
    const payload = await response.json();
    if (!isCurriculumCatalog(payload)) throw new Error("Curriculum catalog has an unsupported or incomplete structure.");
    return payload;
  },
  render: renderCurriculumExplorerView,
  onBack: () => {
    learnerMode = "home";
    applyAppMode();
  },
  onOpenTopics: openCurriculumSelector,
  onPracticeTopics: startMeslKnowledgeAssessment,
  onStudyTopic: openLesson,
  studyTopicIds: lessonTopicIds,
  logError: error => console.error("Could not load BSME curriculum catalog:", error)
});

let appMode: "study" | "problems" | "mcq" = "study";
let learnerMode: LearnerMode = "home";
const testQuestionCredits = new Map<string, number>();
let selectedTopicIds: string[] = loadSelectedTopicIds(localStorage, hasTopic);
let selectedMeslKnowledgeTopicIds: string[] = [];
let selectedStudyActivityTypes: StudyActivityType[] = loadStudyActivityTypes();
let studyLaunchMode: StudyLaunchMode = loadStudyLaunchMode();
let studyMcqSettings: StudyMcqSettings = loadStudyMcqSettings();
let studySessionSettings: StudySessionSettings = loadStudySessionSettings();
let studySupportSettings: StudySupportSettings = loadStudySupportSettings();
let studyLaunchPending = false;
const studyCommands = configureStudyCommandDispatcher({
  "activity-selection": (payload: unknown) => {
    const payloadRecord = isRecord(payload) ? payload : {};
    const saved = saveStudyActivityTypes(payloadRecord.activityTypes);
    if (saved.success) selectedStudyActivityTypes = saved.value;
    if (!studyState || studyState.status !== "active") renderStudyHome();
    return saved;
  },
  "launch-mode": (payload: unknown) => updateStudyLaunchMode(isRecord(payload) ? payload.mode : undefined),
  settings: (payload: unknown) => updateStudySessionSettings(payload),
  start: (payload: unknown) => startStudySession(payload),
  answer: payload => handleMcqAnswerCommand(payload),
  submit: payload => handleMcqSubmitCommand(payload),
  complete: (rawPayload: unknown) => {
    const payload: { status: StudyActivityOutcomeStatus; details?: Record<string, unknown>; activityId?: string } =
      isRecord(rawPayload) ? {
        status: isStudyActivityOutcomeStatus(rawPayload.status) ? rawPayload.status : "completed",
        details: isRecord(rawPayload.details) ? rawPayload.details : {},
        ...(typeof rawPayload.activityId === "string" ? { activityId: rawPayload.activityId } : {})
      } : { status: "completed" };
    return completeCurrentStudyActivity(payload.status, payload.details || {}, payload.activityId);
  },
  skip: (payload: unknown) => skipCurrentStudyActivity(isRecord(payload) && typeof payload.activityId === "string" ? payload.activityId : ""),
  finish: () => endStudySessionEarly(),
  restore: () => resumeStudySessionFromStorage(),
  timeout: () => expireTestStudySession(),
  checkpoint: (payload: unknown) => {
    if (!studyState) return { success: false, reason: "no_session" };
    const snapshot = isRecord(payload) ? payload.snapshot : null;
    const transition = checkpointStudyActivity(studyState, snapshot);
    if (transition.success) { studyState = transition.state; persistStudyState(); }
    return transition;
  }
});
export function dispatchStudyCommand(command: string, payload?: unknown): unknown {
  return studyCommands.dispatch(command, payload);
}

let selectedMcqIds: string[] = loadSelectedMcqIds(localStorage);
let customMcqManifests: CustomMcqManifest[] = [];
const liveMcqMastery = new Map<string, McqManifestReviewSummary>();
let currentTopic: CurrentTopic | null = null;
let currentProblem: CurrentProblem | null = null;
let linkedProblemView = false;
let selectionSeq = 0;
let studyState: StudySessionState | null = null;
const studySessionTimer = new StudySessionTimer({
  getState: () => studyState,
  renderRemainingTime: seconds => {
    const timer = document.querySelector("#study-session-bar .study-session-timer");
    if (timer) timer.textContent = "Time remaining: " + formatStudySessionTime(seconds);
  },
  onTimeout: () => studyCommands.dispatch("timeout"),
  now: () => Date.now(),
  setInterval: (callback, intervalMs) => globalThis.setInterval(callback, intervalMs) as unknown as number,
  clearInterval: handle => globalThis.clearInterval(handle)
});
let studyCurrentActivity: StudyQueueItem | null = null;
let studyActivePanel: "view-study" | "view-problem" | "view-mcq" | null = null;
let reviewLaterOpen = false;
let masteryOpen = false;
let atlasOpen = false;
let learningCheckOpen = false;
let mockExamOpen = false;
let lastSkippedProblemKey: string | null = null;

export { TOPIC_MANIFEST, loadTopic };

function toMaterialTopics(topics: readonly CrossSubjectTopic[]): MaterialTopic[] {
  return topics.map(topic => ({
    id: topic.id,
    equations: topic.equations.map(equation => ({
      id: equation.id,
      ...(equation.masteryId ? { masteryId: equation.masteryId } : {}),
      ...(typeof equation["eqId"] === "string" ? { eqId: equation["eqId"] } : {}),
      ...(equation.mastery !== undefined ? { mastery: equation.mastery } : {}),
      ...(typeof equation["complexity"] === "number" ? { complexity: equation["complexity"] } : {}),
      ...(typeof equation.baseFormula === "string" ? { baseFormula: equation.baseFormula } : {}),
      ...(typeof equation["formula"] === "string" ? { formula: equation["formula"] } : {}),
      ...(typeof equation.canonicalTex === "string" ? { canonicalTex: equation.canonicalTex } : {}),
      ...(typeof equation.name === "string" ? { name: equation.name } : {}),
      ...(typeof equation.kind === "string" ? { kind: equation.kind } : {}),
      ...(typeof equation.solverCapable === "boolean" ? { solverCapable: equation.solverCapable } : {}),
      ...(Array.isArray(equation.nodes) ? { nodes: equation.nodes } : {}),
      ...(typeof equation["materialWeight"] === "number" ? { materialWeight: equation["materialWeight"] } : {})
    }))
  }));
}
async function getSelectedTopics(): Promise<CrossSubjectTopic[]> {
  const loadedTopics: KnowledgeTopicInput[] = await loadTopics(selectedTopicIds);
  const topics = loadedTopics.filter(isCrossSubjectTopic);
  if (topics.length !== loadedTopics.length) {
    throw new TypeError("A selected topic is missing the typed system factory or equation relations required by the solver.");
  }
  for (const topic of topics) observedTopicInventory.set(topic.id, topic);

  const materialTopics = toMaterialTopics(topics);
  if (!masteryModelHasFullInventory && observedTopicInventory.size > 0) {
    const observedProjection = buildEquationMaterialProjection(
      toMaterialTopics([...observedTopicInventory.values()])
    );
    configureMasteryModel(observedProjection.topics);
  }

  selectionMaterialManifest = buildEquationMaterialProjection(materialTopics).topics;
  configureMasteryPool(materialTopics);
  return topics;
}

function getAllMcqManifests(): (McqManifestEntry | CustomMcqManifest)[] {
  return [...MCQ_MANIFEST, ...customMcqManifests];
}

function getSelectedMcqQuestionCountMax(): number {
  const counts = new Map(getAllMcqManifests().map(manifest => [
    manifest.id,
    Number.isSafeInteger(manifest.count) ? Math.max(0, manifest.count) : 0
  ]));
  return selectedMcqIds.reduce((total, id) => total + (counts.get(id) || 0), 0);
}

const topicSelectionManifest: readonly TopicSelectionManifestEntry[] = TOPIC_MANIFEST.map(entry => ({
  id: entry.id, title: entry.title, subject: entry.subject,
  ...(entry.category ? { category: entry.category } : {}), categoryPath: entry.categoryPath
}));
function toMaterialTopicsFromEquationManifest(manifest: readonly TopicEquationManifestEntry[]): MaterialTopic[] {
  return manifest.map(topic => ({
    id: topic.id,
    equations: topic.equations.filter(equation => typeof equation.id === "string").map(equation => ({
      id: equation.id as string,
      ...(typeof equation.masteryId === "string" ? { masteryId: equation.masteryId } : {}),
      ...(typeof equation["eqId"] === "string" ? { eqId: equation["eqId"] } : {}),
      ...(typeof equation["mastery"] === "boolean" ? { mastery: equation["mastery"] } : {}),
      ...(typeof equation["complexity"] === "number" ? { complexity: equation["complexity"] } : {}),
      ...(typeof equation["materialWeight"] === "number" ? { materialWeight: equation["materialWeight"] } : {}),
      ...(typeof equation["baseFormula"] === "string" ? { baseFormula: equation["baseFormula"] } : {}),
      ...(typeof equation["formula"] === "string" ? { formula: equation["formula"] } : {}),
      ...(typeof equation["canonicalTex"] === "string" ? { canonicalTex: equation["canonicalTex"] } : {}),
      ...(typeof equation["name"] === "string" ? { name: equation["name"] } : {}),
      ...(typeof equation["kind"] === "string" ? { kind: equation["kind"] } : {}),
      ...(typeof equation["solverCapable"] === "boolean" ? { solverCapable: equation["solverCapable"] } : {}),
      ...(Array.isArray(equation["nodes"]) && equation["nodes"].every(node => typeof node === "string")
        ? { nodes: equation["nodes"] as string[] } : {})
    }))
  }));
}
function getCurriculumTreeOptions(overrides: Partial<TopicMasteryTreeOptions> = {}): TopicMasteryTreeOptions {
  return {
    manifest: TOPIC_MANIFEST,
    topics: toMaterialTopicsFromEquationManifest(equationManifest),
    mcqManifests: getAllMcqManifests(),
    selectedTopicIds,
    selectedMcqIds,
    mcqMasteryById: liveMcqMastery,
    getMastery: relation => getMasteryDetails(relation.masteryId || relation.eqId || relation.id || ""),
    onSelectionChange: onCurriculumSelectionChange,
    onDeleteMcqSet: id => { if (id) void deleteImportedMcqSet(id); },
    ...overrides
  };
}

function refreshCurriculumSelector(overrides: Partial<TopicMasteryTreeOptions> = {}): void {
  updateTopicMasteryTree(getCurriculumTreeOptions(overrides));
}

async function deleteImportedMcqSet(id: string): Promise<void> {
  await deleteCustomSet(id);
  selectedMcqIds = selectedMcqIds.filter(value => value !== id);
  try { localStorage.setItem(SELECTED_MCQS_KEY, JSON.stringify(selectedMcqIds)); } catch (_) {}
  customMcqManifests = await listCustomManifests();
  refreshMcqMasteryProjection();
  if (appMode === "study") {
    if (!studyState || studyState.status !== "active") renderStudyHome();
  } else {
    refreshMcqMode();
  }
}

async function openCurriculumExplorer() {
  await curriculumExplorerController.open();
}

async function startMeslKnowledgeAssessment(topicIds: readonly string[]): Promise<void> {
  const supportedTopics = [...MESL_STATICS_TOPICS, ...MESL_TRIGONOMETRY_TOPICS];
  selectedMeslKnowledgeTopicIds = topicIds.filter(id =>
    supportedTopics.some(topic => topic.id === id)
  );
  if (selectedMeslKnowledgeTopicIds.length === 0) return;
  const view = document.getElementById("view-mcq");
  if (!view) return;
  appMode = "mcq";
  setSidebarNavSelection("study");
  setActivePanel("view-mcq");
  view.classList.remove("is-empty");
  const staticSets = await getSelectedMcqSets();
  await assessmentSessionController.generateKnowledgeMcqReview(staticSets, studyLaunchMode);
}

function updateStudyActivitySelector(): void {
  const root = document.getElementById("study-activity-selector");
  if (!root) return;
  root.hidden = false;
  renderStudyActivitySelector(root, {
    selectedActivityTypes: selectedStudyActivityTypes,
    onSelectionChange: types => studyCommands.dispatch("activity-selection", { activityTypes: types })
  });
}

function updateStudyLaunchMode(mode: unknown) {
  const saved = saveStudyLaunchMode(mode);
  if (!saved.success) {
    console.warn("Study launch mode could not be persisted:", saved.reason);
    return saved;
  }
  studyLaunchMode = saved.value;
  renderStudyHome();
  return saved;
}

function updateStudySessionSettings(patch: unknown) {
  const patchRecord = isRecord(patch) ? patch : {};
  const next = { ...studySessionSettings, ...patchRecord };
  const saved = saveStudySessionSettings(next);
  if (!saved.success) {
    console.warn("Study session settings could not be persisted:", saved.reason);
    return saved;
  }
  Object.assign(studySessionSettings, saved.value);
  return saved;
}

function updateStudySupportSettings(patch: unknown) {
  const patchRecord = isRecord(patch) ? patch : {};
  const next = { ...studySupportSettings, ...patchRecord };
  const saved = saveStudySupportSettings(next);
  if (!saved.success) {
    console.warn("Study support settings could not be persisted:", saved.reason);
    return saved;
  }
  Object.assign(studySupportSettings, saved.value);
  return saved;
}

function readManifestEquationName(equation: Readonly<Record<string, unknown>>): string {
  if (typeof equation.name === "string" && equation.name) return equation.name;
  return typeof equation.id === "string" && equation.id ? equation.id : "Unnamed formula";
}

function buildStudyHomeFlowData(): {
  readonly topicMastery: readonly FlowTopicMasteryInput[];
  readonly reviewItems: readonly FlowReviewItemInput[];
} {
  const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
  const equationTopicsById = new Map(equationManifest.map(topic => [topic.id, topic]));
  const topicMastery: FlowTopicMasteryInput[] = [];
  const reviewItems: FlowReviewItemInput[] = [];
  for (const topicId of selectedTopicIds) {
    const title = manifestById.get(topicId)?.title || topicId;
    const equations = equationTopicsById.get(topicId)?.equations ?? [];
    let masterySum = 0;
    let masteryCount = 0;
    let assessed = false;
    let attemptsTotal = 0;
    for (const equation of equations) {
      if (equation.mastery === false) continue;
      const key = typeof equation.masteryId === "string" && equation.masteryId
        ? equation.masteryId
        : typeof equation.id === "string" && equation.id ? equation.id : "";
      if (!key) continue;
      const details = getMasteryDetails(key);
      masterySum += details.selectionMastery;
      masteryCount += 1;
      if (details.hasAttempts || details.hasEvidence) assessed = true;
      attemptsTotal += details.attempts;
      if (details.hasAttempts) {
        const lastReviewedAt = details.lastReviewedAt;
        reviewItems.push({
          id: `${topicId}:${key}`,
          title: readManifestEquationName(equation),
          topicId,
          mastery: details.selectionMastery,
          hasAttempts: details.hasAttempts,
          hasEvidence: details.hasEvidence,
          daysSinceLastReview: typeof lastReviewedAt === "number"
            ? Math.max(0, Math.floor((Date.now() - lastReviewedAt) / 86400000))
            : undefined,
          reviewStage: details.reviewStage
        });
      }
    }
    topicMastery.push({
      id: topicId,
      title,
      mastery: masteryCount > 0 ? masterySum / masteryCount : 0,
      hasEvidence: assessed,
      attempts: attemptsTotal
    });
  }
  return { topicMastery, reviewItems };
}

function setStudySurface(surface: "home" | "review-later" | "learning-check" | "mastery" | "atlas" | "mock-exam"): void {
  reviewLaterOpen = surface === "review-later";
  masteryOpen = surface === "mastery";
  atlasOpen = surface === "atlas";
  learningCheckOpen = surface === "learning-check";
  mockExamOpen = surface === "mock-exam";
  renderStudyHome();
}

function renderReviewLaterSurface(flowState: LearnerFlowState, topicMastery: readonly FlowTopicMasteryInput[]): void {
  const topicTitleById = new Map(topicMastery.map(topic => [topic.id, topic.title]));
  const items = flowState.review.items.map(item => ({
    id: item.id,
    topic: (item.topicId ? topicTitleById.get(item.topicId) : undefined) ?? item.topicId ?? "Topic",
    label: item.title,
    reason: item.dueReason,
    dueTiming: item.daysSinceLastReview === null
      ? "Not reviewed yet"
      : `Last reviewed ${item.daysSinceLastReview} day${item.daysSinceLastReview === 1 ? "" : "s"} ago`
  }));
  renderReviewLaterView(document.getElementById("view-study"), {
    items,
    onStartReview: () => {
      reviewLaterOpen = false;
      void studyCommands.dispatch("start", {
        activityTypes: (selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion").length > 0
        ? selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion")
        : ["problem"]),
        questionQuota: studySessionSettings.questionCount
      });
    },
    onBack: () => { reviewLaterOpen = false; renderStudyHome(); },
    onEmptyAction: () => { reviewLaterOpen = false; renderStudyHome(); },
    emptyActionLabel: "Back to study activities"
  });
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    current: "review-later",
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    onChangeTopicScope: openCurriculumSelector
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

function renderMasterySurface(flowState: LearnerFlowState, topicMastery: readonly FlowTopicMasteryInput[], reviewItems: readonly FlowReviewItemInput[], testMastery: readonly { topicId: string; title: string; mastered: boolean; passedTests: number; totalTests: number; requiredPasses: number; criterion: number; requiredGapHours: number }[] = []): void {
  renderMasteryView(document.getElementById("view-study"), {
    testMastery,
    topics: topicMastery,
    reviewItems,
    selectedActivityTypes: selectedStudyActivityTypes,
    viewModel: buildMasteryViewModel({ topics: topicMastery, reviewItems, selectedActivityTypes: selectedStudyActivityTypes }),
    onNextAction: () => {
      masteryOpen = false;
      void studyCommands.dispatch("start", {
        activityTypes: (selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion").length > 0
          ? selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion")
          : ["problem"]),
        questionQuota: studySessionSettings.questionCount
      });
    },
    onBack: () => { masteryOpen = false; renderStudyHome(); },
    onEmptyAction: () => { masteryOpen = false; renderStudyHome(); },
    emptyActionLabel: "Back to study activities"
  });
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    current: "mastery",
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    onChangeTopicScope: openCurriculumSelector
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

function renderAtlasSurface(flowState: LearnerFlowState, topicMastery: readonly FlowTopicMasteryInput[], reviewItems: readonly FlowReviewItemInput[]): void {
  const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
  const equationTopicsById = new Map(equationManifest.map(topic => [topic.id, topic]));
  const atlasTopics = TOPIC_MANIFEST.map(entry => {
    const equations = equationTopicsById.get(entry.id)?.equations ?? [];
    let masterySum = 0;
    let masteryCount = 0;
    let assessed = false;
    let attemptsTotal = 0;
    for (const equation of equations) {
      if (equation.mastery === false) continue;
      const key = typeof equation.masteryId === "string" && equation.masteryId
        ? equation.masteryId
        : typeof equation.id === "string" && equation.id ? equation.id : "";
      if (!key) continue;
      const details = getMasteryDetails(key);
      masterySum += details.selectionMastery;
      masteryCount += 1;
      if (details.hasAttempts || details.hasEvidence) assessed = true;
      attemptsTotal += details.attempts;
    }
    return {
      id: entry.id,
      title: entry.title,
      subject: entry.subject,
      category: entry.category,
      categoryPath: entry.categoryPath,
      mastery: masteryCount > 0 ? masterySum / masteryCount : 0,
      hasEvidence: assessed,
      attempts: attemptsTotal
    };
  });
  const firstSelectedTopicId = selectedTopicIds[0];
  const currentTopicTitle = selectedTopicIds.length > 0 && firstSelectedTopicId
    ? (manifestById.get(firstSelectedTopicId)?.title ?? firstSelectedTopicId)
    : null;
  renderAtlasView(document.getElementById("view-study"), {
    topics: atlasTopics,
    flowState,
    currentTarget: flowState.nextAction.label,
    currentTopic: currentTopicTitle,
    nextAction: flowState.nextAction,
    selectedActivityTypes: selectedStudyActivityTypes,
    viewModel: buildAtlasViewModel({
      topics: atlasTopics,
      flowState,
      currentTarget: flowState.nextAction.label,
      currentTopic: currentTopicTitle,
      nextAction: flowState.nextAction,
      selectedActivityTypes: selectedStudyActivityTypes
    }),
    onNextAction: () => {
      atlasOpen = false;
      void studyCommands.dispatch("start", {
        activityTypes: (selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion").length > 0
          ? selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion")
          : ["problem"]),
        questionQuota: studySessionSettings.questionCount
      });
    },
    onBack: () => { atlasOpen = false; renderStudyHome(); },
    onEmptyAction: () => { atlasOpen = false; renderStudyHome(); },
    emptyActionLabel: "Back to study activities"
  });
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    current: "atlas",
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    onChangeTopicScope: openCurriculumSelector
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

function renderLearningCheckSurface(flowState: LearnerFlowState): void {
  const result = computeLearningCheck([]);
  renderLearningCheckView(document.getElementById("view-study"), {
    viewModel: buildLearningCheckViewModel(result, flowState.nextAction.label, flowState.nextAction.detail),
    onNextAction: () => {
      learningCheckOpen = false;
      void studyCommands.dispatch("start", {
        activityTypes: (selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion").length > 0
          ? selectedStudyActivityTypes.filter(type => type === "problem" || type === "mcq" || type === "equation-selection" || type === "unit-conversion")
          : ["problem"]),
        questionQuota: studySessionSettings.questionCount
      });
    },
    onBack: () => { learningCheckOpen = false; renderStudyHome(); },
    onEmptyAction: () => { learningCheckOpen = false; renderStudyHome(); },
    emptyActionLabel: "Back to study activities"
  });
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    current: "learning-check",
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    onChangeTopicScope: openCurriculumSelector
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

function skipStatusElement(): HTMLElement | null {
  return document.getElementById(SKIP_PROBLEM_STATUS_ID);
}

function problemSignature(topic: CurrentTopic | null, problem: CurrentProblem | null): string {
  return [topic?.id ?? "", problem?.title ?? "", problem?.statement ?? ""].join("|");
}

function syncLearningModeAttribute(testOverride = false): void {
  const test = testOverride ||
    learnerMode === "test" ||
    (studyState?.status === "active" && studyState.plan.launchMode === "test");
  document.body?.setAttribute("data-learning-mode", test ? "test" : learnerMode);
}

function setLearnerMode(mode: unknown): void {
  learnerMode = normalizeLearnerMode(mode);
  if (studyState?.status === "active" && studyCurrentActivity && studyActivePanel) {
    setSidebarNavSelection(learnerMode);
    setActivePanel(studyActivePanel);
    renderStudySessionBar();
    syncLearningModeAttribute();
    return;
  }
  reviewLaterOpen = false;
  masteryOpen = false;
  atlasOpen = false;
  learningCheckOpen = false;
  mockExamOpen = false;
  applyAppMode();
}

interface TestMasterySummaryEntry {
  readonly topicId: string;
  readonly title: string;
  readonly mastered: boolean;
  readonly passedTests: number;
  readonly totalTests: number;
  readonly requiredPasses: number;
  readonly criterion: number;
  readonly requiredGapHours: number;
}

function buildTestMasterySummaries(): TestMasterySummaryEntry[] {
  const records = loadTestRecords(localStorage);
  const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
  return selectedTopicIds.map(topicId => {
    const summary = computeTestMastery(records, topicId);
    return {
      topicId,
      title: manifestById.get(topicId)?.title ?? topicId,
      mastered: summary.mastered,
      passedTests: summary.passedTests,
      totalTests: summary.totalTests,
      requiredPasses: summary.requiredPasses,
      criterion: summary.criterion,
      requiredGapHours: summary.requiredGapMs / 3600000
    };
  });
}

function renderStudyReadingScreen(): void {
  const view = document.getElementById("view-study");
  if (!view) return;
  view.classList.remove("study-launcher", "study-summary", "study-activity-error", "study-lesson");
  view.classList.add("study-reading");
  const seen = loadLessonSeen(localStorage);
  const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
  const topics = selectedTopicIds.map(topicId => {
    const lesson = lessonForTopic(topicId);
    return {
      topicId,
      title: manifestById.get(topicId)?.title ?? lesson?.title ?? topicId,
      hasLesson: Boolean(lesson),
      seen: seen.has(topicId)
    };
  });
  renderStudyReadingView(view, {
    topics,
    onOpenLesson: openLesson,
    onOpenTopics: openCurriculumSelector,
    onSelectMode: setLearnerMode
  });
  const bar = document.getElementById("study-session-bar");
  if (bar) { bar.hidden = true; bar.replaceChildren(); }
  setSidebarNavSelection("study");
  setActivePanel("view-study");
  studyActivePanel = "view-study";
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    onChangeTopicScope: openCurriculumSelector
  });
  syncLearningModeAttribute();
}

function renderStudyHome(): void {
  hideSkipNotice(skipStatusElement());
  syncLearningModeAttribute();
  const { topicMastery, reviewItems } = buildStudyHomeFlowData();
  const testMastery = buildTestMasterySummaries();
  const mcqQuestionCountMax = getSelectedMcqQuestionCountMax();
  const flowState = computeLearnerFlowState({
    selectedActivityTypes: selectedStudyActivityTypes,
    topicCount: selectedTopicIds.length,
    mcqBankCount: selectedMcqIds.length,
    mcqQuestionCountMax,
    sessionSettings: studySessionSettings,
    launchMode: studyLaunchMode,
    topicMastery,
    reviewItems
  });
  const masteredCount = flowState.mastery.masteredCount;
  if (masteryOpen) {
    renderMasterySurface(flowState, topicMastery, reviewItems, testMastery);
    return;
  }
  if (atlasOpen) {
    renderAtlasSurface(flowState, topicMastery, reviewItems);
    return;
  }
  if (reviewLaterOpen) {
    renderReviewLaterSurface(flowState, topicMastery);
    return;
  }
  if (learningCheckOpen) {
    renderLearningCheckSurface(flowState);
    return;
  }
  if (mockExamOpen) {
    const manifestById = new Map(TOPIC_MANIFEST.map(entry => [entry.id, entry]));
    const equationTopicsById = new Map(equationManifest.map(topic => [topic.id, topic]));
    const readinessTopics = Object.keys(MELE_TOPIC_SUBJECTS).map(topicId => {
      const title = manifestById.get(topicId)?.title || topicId;
      const equations = equationTopicsById.get(topicId)?.equations ?? [];
      let masterySum = 0;
      let masteryCount = 0;
      let assessed = false;
      for (const equation of equations) {
        if (equation.mastery === false) continue;
        const key = typeof equation.masteryId === "string" && equation.masteryId
          ? equation.masteryId
          : (typeof equation.id === "string" && equation.id ? equation.id : "");
        if (!key) continue;
        const details = getMasteryDetails(key);
        masterySum += details.selectionMastery;
        masteryCount += 1;
        if (details.hasAttempts || details.hasEvidence) assessed = true;
      }
      return {
        id: topicId,
        title,
        mastery: masteryCount > 0 ? masterySum / masteryCount : 0,
        hasEvidence: assessed
      };
    });
    const predictedReadiness = computeMeleReadiness(readinessTopics).readiness;
    renderMeleExamView(document.getElementById("view-study"), { predictedReadiness });
    return;
  }
  if (studyState?.status === "paused") {
    studyCommands.dispatch("restore");
    return;
  }
  if (studyState?.status === "ended") {
    renderStudySummary();
    return;
  }
  if (learnerMode === "study") {
    renderStudyReadingScreen();
    return;
  }
  const screenMode = learnerMode === "test" ? "test" : learnerMode === "review" ? "review" : "home";
  const questionMode = screenMode === "test" ? "test" : "review";
  const sessionSettingsForMode: StudySessionSettings = {
    ...studySessionSettings,
    questionCount: normalizeQuestionCountForMode(questionMode, studySessionSettings.questionCount),
    testTimerSeconds: TEST_TIME_LIMIT_SECONDS
  };
  renderStudyHomeView({
    root: document.getElementById("view-study"),
    sessionBar: document.getElementById("study-session-bar"),
    studyState,
    topicCount: selectedTopicIds.length,
    mcqBankCount: selectedMcqIds.length,
    mcqQuestionCountMax,
    selectedActivityTypes: selectedStudyActivityTypes,
    launchMode: launchModeForLearnerMode(questionMode),
    sessionSettings: sessionSettingsForMode,
    supportSettings: studySupportSettings,
    topicMastery,
    progress: {
      done: masteredCount,
      left: Math.max(0, topicMastery.length - masteredCount),
      recentSessions: []
    },
    weakSpots: flowState.mastery.weakSpots,
    flowState,
    screenMode,
    onSelectMode: setLearnerMode,
    testMastery,
    sidebarSelection: learnerMode,
    renderLauncher: renderStudyLauncherView,
    onRestore: () => studyCommands.dispatch("restore"),
    onRenderSummary: renderStudySummary,
    onLaunchModeChange: mode => studyCommands.dispatch("launch-mode", { mode }),
    onSessionSettingsChange: patch => updateStudySessionSettings({ ...patch, testTimerSeconds: TEST_TIME_LIMIT_SECONDS }),
    onSupportSettingsChange: patch => updateStudySupportSettings(patch),
    ...(selectedTopicIds.includes(dieselCycleLesson.topicId)
      ? { onOpenLesson: () => openLesson(dieselCycleLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(measurementUncertaintyLesson.topicId)
      ? { onOpenLesson: () => openLesson(measurementUncertaintyLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(cantileverEndLoadDeflectionLesson.topicId)
      ? { onOpenLesson: () => openLesson(cantileverEndLoadDeflectionLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(axialMembersLesson.topicId)
      ? { onOpenLesson: () => openLesson(axialMembersLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(torsionLesson.topicId)
      ? { onOpenLesson: () => openLesson(torsionLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(beamBendingShearLesson.topicId)
      ? { onOpenLesson: () => openLesson(beamBendingShearLesson.topicId) }
      : {}),
    ...(selectedTopicIds.includes(combinedLoadingLesson.topicId)
      ? { onOpenLesson: () => openLesson(combinedLoadingLesson.topicId) }
      : {}),
    onStart: config => studyCommands.dispatch("start", config),
    onOpenActivities: openStudyActivitiesSelector,
    onOpenTopics: openCurriculumSelector,
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam"),
    setSidebarNavSelection,
    setActivePanel
  });
}

function dispatchSkipActivity(activityId: string): SkipFlow | null {
  const result = studyCommands.dispatch("skip", { activityId });
  if (!isStudyTransitionResult(result) || !result.success || !result.state) return null;
  return buildSkipFlow({ consecutiveSkips: countConsecutiveSkips(result.state.outcomes) });
}

function renderStudySessionBar(): void {
  syncLearningModeAttribute();
  renderStudySessionBarView(document.getElementById("study-session-bar"), studyState, {
    onSkip: activityId => {
      const flow = dispatchSkipActivity(activityId);
      if (flow) showSkipNotice(skipStatusElement(), flow.notice);
    },
    onEnd: () => studyCommands.dispatch("finish")
  });
}
function renderStudyActivityError(error: unknown, retry: () => void = () => { void renderCurrentStudyActivity(); }): void {
  renderStudyActivityErrorView({
    root: document.getElementById("view-study"),
    error,
    retry: () => { void retry(); },
    onRendered: () => { studyActivePanel = "view-study"; },
    setActivePanel,
    renderSessionBar: renderStudySessionBar
  });
}

function persistStudyState(): void {
  if (studyState) saveStudySession(studyState);
}

function checkpointStudyCommand(snapshot: unknown): StudyTransitionResult {
  const result = studyCommands.dispatch("checkpoint", { snapshot });
  return isStudyTransitionResult(result) ? result : { success: false, reason: "invalid_checkpoint_result" };
}

function markCurrentStudyActivityPresented(activityId: string): boolean {
  if (!studyState) return false;
  const transition = markStudyActivityPresented(studyState, activityId);
  if (!transition.success) return false;
  studyState = transition.state;
  persistStudyState();
  renderStudySessionBar();
  return true;
}

function stopStudySessionTimer(): void {
  studySessionTimer.stop();
}

function startStudySessionTimer(): void {
  studySessionTimer.start();
}

function expireTestStudySession(): StudyTransitionResult | null {
  return expireStudyTestSession(studySessionCompletionServices);
}


function clearStudyProblemSessions(session: StudySessionState | null | undefined): void {
  for (const key of getStudyProblemSessionStorageKeys(session?.queue)) {
    clearProblemSession(undefined, key);
  }
}

function clearArchivedStudyProblemSessions(): void {
  let storage;
  try {
    storage = globalThis.localStorage;
  } catch (_) {
    return;
  }
  for (const key of listStudyProblemSessionStorageKeys(storage)) {
    clearProblemSession(undefined, key);
  }
}

function resumeStudySessionFromStorage(): void {
  if (!studyState || studyState.status !== "paused") return;
  const transition = resumeStudySession(studyState);
  if (!transition.success) return;
  studyState = transition.state;
  if (studyState.testDeadlineAt && studyState.testDeadlineAt <= Date.now()) {
    expireTestStudySession();
    return;
  }
  persistStudyState();
  startStudySessionTimer();
  renderCurrentStudyActivity();
}

const studySessionLauncherServices = {
  getState: () => studyState,
  isPending: () => studyLaunchPending,
  setPending: pending => { studyLaunchPending = pending; },
  clearArchivedProblemSessions: clearArchivedStudyProblemSessions,
  getSelectedMcqSets,
  selectMcqQuestions: (banks, count, seed) =>
    selectBatch(banks, count, { random: createStudySeededRandom(seed) })
      .map(entry => ({ bankId: entry.setId, questionId: String(entry.item.id) })),
  setState: state => { studyState = state; },
  setCurrentActivity: activity => { studyCurrentActivity = activity; },
  persist: persistStudyState,
  startTimer: startStudySessionTimer,
  renderCurrentActivity: renderCurrentStudyActivity,
  renderActivityError: (error, retry) => renderStudyActivityError(error, retry),
  now: () => Date.now(),
  random: () => Math.random()
} satisfies StudySessionLauncherServices;

function lessonForTopic(topicId: string): Lesson | null {
  if (topicId === dieselCycleLesson.topicId) return dieselCycleLesson;
  if (topicId === measurementUncertaintyLesson.topicId) return measurementUncertaintyLesson;
  if (topicId === cantileverEndLoadDeflectionLesson.topicId) return cantileverEndLoadDeflectionLesson;
  if (topicId === axialMembersLesson.topicId) return axialMembersLesson;
  if (topicId === torsionLesson.topicId) return torsionLesson;
  if (topicId === beamBendingShearLesson.topicId) return beamBendingShearLesson;
  if (topicId === combinedLoadingLesson.topicId) return combinedLoadingLesson;
  return null;
}

function renderLessonGate({
  topicId,
  launchInput
}: {
  readonly topicId: string;
  readonly launchInput: {
    readonly activityTypes: readonly StudyActivityType[];
    readonly selectedActivityTypes: readonly StudyActivityType[];
    readonly topicIds: readonly string[];
    readonly selectedMcqIds: readonly string[];
    readonly launchMode: StudyLaunchMode;
    readonly questionQuota: number;
    readonly testTimerSeconds: number;
  };
}): void {
  const view = document.getElementById("view-study");
  if (!view) return;
  view.replaceChildren();
  view.classList.remove("study-launcher", "study-summary", "study-activity-error");
  const lesson = lessonForTopic(topicId);
  if (!lesson) return;
  const go = (): void => {
    void launchStudySession(launchInput, studySessionLauncherServices);
  };
  renderStudyLessonView(view, {
    topicId: lesson.topicId,
    title: lesson.title,
    parts: lesson.parts,
    ...(lesson.reading ? { reading: lesson.reading } : {}),
    onComplete: () => {
      markLessonSeen(localStorage, lesson.topicId);
      go();
    },
    onSkip: () => {
      markLessonSeen(localStorage, lesson.topicId);
      go();
    },
    onBack: () => {
      renderStudyHome();
    }
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

function openLesson(topicId: string): void {
  const view = document.getElementById("view-study");
  if (!view) return;
  learnerMode = "study";
  setSidebarNavSelection("study");
  syncLearningModeAttribute();
  view.replaceChildren();
  view.classList.remove("study-launcher", "study-summary", "study-activity-error", "study-reading");
  const lesson = lessonForTopic(topicId);
  if (!lesson) return;
  renderStudyLessonView(view, {
    topicId: lesson.topicId,
    title: lesson.title,
    parts: lesson.parts,
    ...(lesson.reading ? { reading: lesson.reading } : {}),
    onComplete: () => {
      markLessonSeen(localStorage, lesson.topicId);
      renderStudyHome();
    },
    onSkip: () => {
      markLessonSeen(localStorage, lesson.topicId);
      renderStudyHome();
    },
    onBack: () => {
      renderStudyHome();
    }
  });
  setActivePanel("view-study");
  studyActivePanel = "view-study";
}

async function startStudySession(input: unknown = {}): Promise<unknown> {
  const config = isRecord(input) ? input : {};
  const sessionMode: LearnerMode = learnerMode === "test" || studyLaunchMode === "test" ? "test" : "review";
  const launchMode = launchModeForLearnerMode(sessionMode);
  const requestedTypes = Array.isArray(config.activityTypes) ? config.activityTypes.filter((item): item is StudyActivityType => item === "problem" || item === "mcq" || item === "equation-selection" || item === "unit-conversion") : [];
  const activityTypes = launchMode === "test"
    ? requestedTypes.filter(type => type === "problem" || type === "mcq")
    : requestedTypes;
  const rawQuota = typeof config.questionQuota === "number" ? config.questionQuota : studySessionSettings.questionCount;
  const questionQuota = normalizeQuestionCountForMode(sessionMode, rawQuota);
  testQuestionCredits.clear();
  // The activity workspace is the primary learning surface; hide next-session controls.
  closeSidebar();
  const launchInput = {
    activityTypes,
    selectedActivityTypes: selectedStudyActivityTypes,
    topicIds: selectedTopicIds,
    selectedMcqIds,
    launchMode,
    questionQuota,
    testTimerSeconds: TEST_TIME_LIMIT_SECONDS
  };
  // Lesson soft gate: the first practice session on a new topic opens with the lesson.
  // Skip is always visible and records no credit. Completion marks it seen.
  if (launchMode !== "test") {
    const seen = loadLessonSeen(localStorage);
    const pending = lessonTopicPending(selectedTopicIds, seen, lessonTopicIds);
    if (pending) {
      renderLessonGate({ topicId: pending, launchInput });
      return;
    }
  }
  return launchStudySession(launchInput, studySessionLauncherServices);
}
function skipCurrentStudyActivity(activityId: string) {
  if (!studyState) return { success: false, reason: "no_session" };
  const current = getCurrentStudyActivity(studyState);
  if (!current || current.activityId !== activityId) return { success: false, reason: "activity_mismatch" };
  const currentSnapshot = isRecord(studyState.currentActivityState) ? studyState.currentActivityState : {};
  const unitConversion = isRecord(currentSnapshot.unitConversion) ? currentSnapshot.unitConversion : {};
  const details = current.type === "unit-conversion"
    ? { attempts: Array.isArray(unitConversion.attempts) ? unitConversion.attempts.length : 0 }
    : {};
  return studyCommands.dispatch("complete", { activityId, status: "skipped", details });
}

function skipCurrentProblem(): SkipFlow | null {
  const current = appMode === "study" && studyState?.status === "active"
    ? getCurrentStudyActivity(studyState)
    : null;
  if (current && current.type === "problem" && studyCurrentActivity?.activityId === current.activityId) {
    return dispatchSkipActivity(current.activityId);
  }
  lastSkippedProblemKey = currentTopic && currentProblem
    ? problemSignature(currentTopic, currentProblem)
    : null;
  void generateNewProblem();
  return buildSkipFlow();
}

const studySessionCompletionServices = {
  getState: () => studyState,
  setState: state => { studyState = state; },
  setCurrentActivity: activity => { studyCurrentActivity = activity; },
  cancelMcq: cancelMcqStudyActivity,
  stopTimer: stopStudySessionTimer,
  clearProblemSessions: clearStudyProblemSessions,
  persist: persistStudyState,
  renderSummary: renderStudySummary,
  renderNextActivity: renderCurrentStudyActivity,
  now: () => Date.now()
} satisfies StudySessionCompletionServices;

function completeCurrentStudyActivity(status: StudyActivityOutcomeStatus = "completed", details: Record<string, unknown> = {}, activityId?: string): StudyTransitionResult {
  return completeStudyActivityLifecycle(status, details, activityId, studySessionCompletionServices);
}

function endStudySessionEarly(): StudyTransitionResult {
  return finishStudySessionEarly(studySessionCompletionServices);
}

function renderStudySummary(): void {
  if (!studyState) return;
  // The sidebar contains next-session controls and dense curriculum navigation;
  // collapse it so the learner can focus on the just-finished session summary.
  closeSidebar();
  learnerMode = studyState.plan.launchMode === "test" ? "test" : "review";
  let testResult: StudySummaryTestResult | undefined;
  if (studyState.plan.launchMode === "test") {
    const computed = computeTestSessionResult(studyState);
    const topicIds = studyState.plan.scope.topicIds;
    const appended = appendTestResult({
      sessionId: studyState.plan.sessionId,
      topicIds,
      correct: computed.correct,
      total: computed.total,
      completedAt: studyState.endedAt ?? Date.now()
    }, localStorage);
    const records = loadTestRecords(localStorage);
    const summaries = topicIds.map(topicId => computeTestMastery(records, topicId));
    const mastered = summaries.length > 0 && summaries.every(summary => summary.mastered);
    const passedTests = summaries.length > 0
      ? summaries.reduce((lowest, summary) => Math.min(lowest, summary.passedTests), summaries[0]?.passedTests ?? 0)
      : 0;
    testResult = {
      correct: computed.correct,
      total: computed.total,
      score: computed.score,
      passed: computed.passed,
      mastered,
      passedTests,
      requiredPasses: TEST_MASTERY_REQUIRED_PASSES,
      criterion: TEST_PASS_RATIO,
      requiredGapHours: TEST_MASTERY_MIN_GAP_MS / 3600000,
      recorded: appended.success
    };
  }
  syncLearningModeAttribute(studyState.plan.launchMode === "test");
  const returnToStudyActivities = (openTopics: boolean): void => {
    studyState = null;
    studyCurrentActivity = null;
    const bar = document.getElementById("study-session-bar");
    if (bar) { bar.hidden = true; bar.replaceChildren(); }
    hideSkipNotice(skipStatusElement());
    renderStudyHome();
    if (openTopics) openCurriculumSelector();
  };
  renderStudySummaryView(document.getElementById("view-study"), studyState, {
    onBackToActivities: () => returnToStudyActivities(false),
    onChangeTopic: () => returnToStudyActivities(true),
    ...(testResult ? { testResult } : {})
  });
  renderStudySecondarySurfaces(document.getElementById("study-surfaces"), {
    onOpenReviewLater: () => setStudySurface("review-later"),
    onOpenLearningCheck: () => setStudySurface("learning-check"),
    onOpenMastery: () => setStudySurface("mastery"),
    onOpenAtlas: () => setStudySurface("atlas"),
    onOpenMockExam: () => setStudySurface("mock-exam")
  });
  stopStudySessionTimer();
  setActivePanel("view-study");
  studyActivePanel = "view-study";
  renderStudySessionBar();
}
function updateProblemContinueButton(): void {
  updateStudyProblemContinueButton({
    isStudyProblem: () => appMode === "study" && studyCurrentActivity?.type === "problem",
    getButton: () => document.querySelector<HTMLButtonElement>("#btn-generate-next"),
    getProblem: () => currentProblem ? {
      solution: currentProblem.solution.map(step => ({ isFaded: step.isFaded === true, isAnswered: step.isAnswered === true }))
    } : null
  });
}

async function renderCurrentStudyActivity(): Promise<void> {
  syncLearningModeAttribute();
  await renderStudyActivityWithRecovery({
    getCurrentActivityId: () => studyState ? getCurrentStudyActivity(studyState)?.activityId ?? null : null,
    isCurrentActiveActivity: activityId => Boolean(
      studyState?.status === "active" &&
      getCurrentStudyActivity(studyState)?.activityId === activityId
    ),
    recordPreparationFailure: activityId => studyState
      ? recordStudyPreparationFailure(studyState, activityId)
      : { success: false, reason: "no_session" },
    getFailureCount: activityId => studyState?.preparationFailures?.[activityId] || 0,
    setState: state => { studyState = state; },
    persist: persistStudyState,
    renderActivityError: (error, retry) => renderStudyActivityError(error, retry ?? undefined),
    renderUnsafe: renderCurrentStudyActivityUnsafe,
    retryLimit: STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT
  });
}

async function renderCurrentStudyActivityUnsafe(): Promise<void> {
  if (!studyState) return;
  const activity = getCurrentStudyActivity(studyState);
  await coordinateStudyActivity(activity, {
    setCurrentActivity: current => { studyCurrentActivity = current; },
    renderSummary: renderStudySummary,
    resetStudyView: () => document.getElementById("view-study")?.classList.remove(
      "study-launcher", "study-summary", "study-activity-error", "study-lesson"
    ),
    renderSessionBar: renderStudySessionBar,
    renderUnitConversion: current => renderUnitConversionStudyActivity(current, {
      getRoot: () => document.getElementById("view-study"),
      generateExercise: activityId => generateUnitConversionExercise({ seed: activityId }),
      getSnapshot: activityId => {
        const snapshot = isRecord(studyState?.currentActivityState) ? studyState.currentActivityState : null;
        return snapshot?.activityId === activityId && isUnitConversionCheckpoint(snapshot.unitConversion) ? snapshot.unitConversion : null;
      },
      recordAttempt: attempt => recordUnitConversionAttempt(
        attempt.skillId,
        attempt.success,
        { eventId: attempt.eventId }
      ),
      checkpoint: (activityId, snapshot) => {
        const checkpoint = checkpointStudyCommand({ activityId, unitConversion: snapshot });
        if (checkpoint.success) studyState = checkpoint.state;
        persistStudyState();
      },
      onComplete: (completedActivity, result, attemptCount) => {
        const next = document.createElement("button");
        next.type = "button";
        next.className = "btn-generate-next";
        next.textContent = "Continue to next activity";
        next.addEventListener("click", () => studyCommands.dispatch("complete", {
          activityId: completedActivity.activityId,
          status: "completed",
          details: { ...result, attempts: attemptCount }
        }));
        document.getElementById("view-study")?.appendChild(next);
      },
      setActivePanel: panel => {
        studyActivePanel = panel;
        setActivePanel(panel);
      },
      markPresented: markCurrentStudyActivityPresented,
      renderView: renderUnitConversionView
    }),
    renderMcq: current => renderMcqStudyActivity(current, {
      getBankIds: () => studyState?.plan.scope.mcqBankIds ?? [],
      isCurrentActiveActivity: activityId => Boolean(
        studyState?.status === "active" &&
        getCurrentStudyActivity(studyState)?.activityId === activityId
      ),
      getSelectedMcqSets,
      getSnapshot: activityId => {
        const snapshot = isRecord(studyState?.currentActivityState) ? studyState.currentActivityState : null;
        return snapshot?.activityId === activityId ? snapshot.mcq ?? null : null;
      },
      setActivePanel: panel => {
        studyActivePanel = panel;
        setActivePanel(panel);
      },
      complete: (activityId, status, details) => studyCommands.dispatch("complete", {
        activityId,
        status,
        details
      }),
      markPresented: markCurrentStudyActivityPresented,
      restoreActivity: restoreMcqStudyActivity,
      startActivity: startMcqActivityForLauncher,
      clearCheckpoint: () => {
        const checkpoint = checkpointStudyCommand(null);
        if (checkpoint.success) studyState = checkpoint.state;
        persistStudyState();
      },
      renderError: renderStudyActivityError
    }),
    prepareProblem: current => prepareStudyProblemActivity(current, {
      getState: () => studyState,
      isCurrentActiveActivity: activityId => Boolean(
        studyState?.status === "active" &&
        getCurrentStudyActivity(studyState)?.activityId === activityId
      ),
      loadTopics: getSelectedTopics,
      getStorageKey: getStudyProblemSessionStorageKey,
      restoreProblemSession: (topic, topicId, storageKey) => {
        const restored = restoreProblemSession([topic], [topicId], undefined, storageKey);
        const normalizedTopic = normalizeCurrentTopic(topic);
        const problem = normalizedTopic && restored ? normalizeCurrentProblem(restored.problem, normalizedTopic) : null;
        return normalizedTopic && problem ? { topic, problem } : null;
      },
      restoreLegacyProblemSession: (topic, topicId) => {
        const restored = restoreProblemSession([topic], [topicId], undefined, STUDY_PROBLEM_SESSION_STORAGE_KEY);
        const normalizedTopic = normalizeCurrentTopic(topic);
        const problem = normalizedTopic && restored ? normalizeCurrentProblem(restored.problem, normalizedTopic) : null;
        return normalizedTopic && problem ? { topic, problem } : null;
      },
      saveProblemSession: (topicId, problem, storageKey) =>
        saveProblemSession(topicId, problem, undefined, storageKey),
      generateStructuredProblem: (topic, seed, options) => {
        const quick = studyState?.plan?.launchMode === "quick" || options?.quickAnswerOnly === true;
        const artifact = assessmentSessionController.generateStructuredProblem([topic], seed, 2, quick ? { quickAnswerOnly: true } : undefined);
        const normalizedTopic = normalizeCurrentTopic(topic);
        const problem = normalizedTopic && artifact ? normalizeCurrentProblem(artifact.problem, normalizedTopic, artifact.question) : null;
        return normalizedTopic && problem ? { topic, problem } : null;
      },
      generateProblem: (topic, seed, options) => {
        const quick = studyState?.plan?.launchMode === "quick" || options?.quickAnswerOnly === true;
        const artifact = assessmentSessionController.generateProblem([topic], seed, 2, quick ? { quickAnswerOnly: true } : undefined);
        const normalizedTopic = normalizeCurrentTopic(topic);
        const problem = normalizedTopic && artifact ? normalizeCurrentProblem(artifact.problem, normalizedTopic, artifact.question) : null;
        return normalizedTopic && problem ? { topic, problem } : null;
      },
      generateEquationProblem: (topic, seed) => {
        const artifact = assessmentSessionController.generateProblem([topic], seed, 1);
        const normalizedTopic = normalizeCurrentTopic(topic);
        const problem = normalizedTopic && artifact ? normalizeCurrentProblem(artifact.problem, normalizedTopic, artifact.question) : null;
        return normalizedTopic && problem ? { topic, problem } : null;
      },
      checkpoint: snapshot => checkpointStudyCommand(snapshot),
      setState: state => { studyState = state; },
      persist: persistStudyState
    }),
    setProblemContext: (topic, problem) => {
      currentTopic = topic;
      currentProblem = problem;
    },
    showProblem: () => {
      studyActivePanel = "view-problem";
      setActivePanel("view-problem");
      renderCurrentProblem();
      updateProblemContinueButton();
    },
    markPresented: markCurrentStudyActivityPresented,
    buildEquationSelectionExercise,
    getStudyRoot: () => document.getElementById("view-study"),
    renderEquationSelectionView,
    checkpoint: snapshot => checkpointStudyCommand(snapshot),
    setState: state => { studyState = state; },
    persist: persistStudyState,
    recordEquationSelectionAttempt: (attempt) => recordEquationSelectionAttempt(
      attempt.masteryId,
      attempt.success,
      { eventId: attempt.eventId, diagnostic: attempt.diagnostic?.code ? attempt.diagnostic : null }
    ),
    createContinueButton: onClick => {
      const next = document.createElement("button");
      next.type = "button";
      next.className = "btn-generate-next";
      next.textContent = "Continue to next activity";
      next.addEventListener("click", onClick);
      const root = document.getElementById("view-study");
      if (!root) throw new Error("The Study activity view is unavailable.");
      root.appendChild(next);
    },
    dispatchComplete: activityId => studyCommands.dispatch("complete", {
      activityId, status: "completed"
    }),
    setActivePanel: panel => {
      studyActivePanel = panel;
      setActivePanel(panel);
    }
  });
}

async function getMcqSetById(id: string): Promise<McqSet | null> {
  if (hasMcqSet(id)) {
    const [set] = await loadMcqSets([id]);
    return set || null;
  }
  if (customMcqManifests.some(manifest => manifest.id === id)) {
    return await loadCustomSet(id);
  }
  return null;
}

async function getSelectedMcqSets(ids: readonly string[] = selectedMcqIds): Promise<McqSet[]> {
  const repoIds = ids.filter(hasMcqSet);
  const customIds = ids.filter(id => customMcqManifests.some(m => m.id === id));
  const [repoSets, customSets] = await Promise.all([
    loadMcqSets(repoIds),
    Promise.all(customIds.map(loadCustomSet))
  ]);
  return [...repoSets, ...customSets.filter((set): set is McqSet => set !== null)];
}

function startMcqActivityForLauncher(banks: McqSet[], activity: StudyQueueItem, onComplete: (result: McqStudyCompletionResult) => void, savedMode: string | null = null): boolean {
  const totalQuestions = banks.reduce((sum, bank) => sum + (bank.questions?.length || 0), 0);
  if (totalQuestions < 1) return false;
  const requestedCount = Math.max(1, Math.min(
    totalQuestions,
    Math.trunc(Number(activity.blockSize) || Number(studyMcqSettings.questionCount) || 1)
  ));
  const launchMode = savedMode === "exam" ? "test"
    : savedMode === "study" ? "study"
      : studyState?.plan.launchMode ?? studyLaunchMode;
  if (launchMode === "test") {
    return startMcqExamActivity(
      banks,
      requestedCount,
      0,
      onComplete
    );
  }
  return startMcqStudyActivity(
    banks,
    requestedCount,
    onComplete
  );
}

function clearSelectionPrompt(): void {
  clearProblemSelectionPrompt(document.getElementById("view-problem"));
}

function setProblemQuery(code: string | null): void {
  if (typeof window === "undefined" || !window.history || typeof window.history.replaceState !== "function") return;
  try {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set("problem", code);
    else url.searchParams.delete("problem");
    if (url.href !== window.location.href) window.history.replaceState(null, "", url.href);
  } catch (_) {}
}

function renderSelectionPrompt(): void {
  setProblemQuery(null);
  renderProblemSelectionPrompt(document.getElementById("view-problem"), openCurriculumSelector);
}

function renderTopicBadge(topic: CurrentTopic): void {
  renderProblemTopicBadge(document.getElementById("view-problem"), {
    title: topic.title || topic.id,
    ...(topic.subject ? { subject: topic.subject } : {}),
    ...(topic.category ? { category: topic.category } : {}),
    ...(topic.categoryPath ? { categoryPath: topic.categoryPath } : {})
  });
}

function renderCurrentProblem(): void {
  setProblemQuery(currentProblem?.problemCode ?? null);
  renderCurrentProblemView({
    getTopic: () => currentTopic,
    getProblem: () => currentProblem,
    getActivity: () => studyCurrentActivity,
    getNextButton: () => document.querySelector<HTMLButtonElement>("#btn-generate-next"),
    getProblemRoot: () => document.getElementById("view-problem"),
    renderStructuredAssessment: (root, question) => renderStructuredAssessmentView(
      root,
      question,
      currentTopic?.applicationReference ?? null,
      currentProblem?.system?.shaft_application ?? null,
      studyCurrentActivity?.activityId ?? null,
      currentProblem ? toUnitClickProblem(currentProblem) : null
    ),
    renderProblem: renderProblemView,
    renderTopicBadge
  });
}

function renderMcqEmptyPrompt(): void {
  renderMcqEmptyPromptView(document.getElementById("view-mcq"), openCurriculumSelector);
}

const assessmentSessionController = createAssessmentSessionController({
  getTopics: getSelectedTopics,
  getKnowledgeTopics: async () => [...MESL_STATICS_TOPICS, ...MESL_TRIGONOMETRY_TOPICS].filter(topic => selectedMeslKnowledgeTopicIds.includes(topic.id)),
  getMastery: masteryFor(null),
  getTopicMastery: topicMasteryDetailsFor,
  topicManifest: topicSelectionManifest,
  getMaterialManifest: () => selectionMaterialManifest,
  mcq: {
    eventName: MCQ_STUDY_STATE_CHANGED_EVENT,
    renderMcqSets,
    startMcqStudyActivity,
    startMcqExamActivity,
    getMcqStudySnapshot,
    restoreMcqStudyActivity
  }
});

async function refreshMcqMode(): Promise<void> {
  if (assessmentSessionController.isActive()) return;
  const sets = await getSelectedMcqSets();
  const view = document.getElementById("view-mcq");
  if (!view) return;
  if (assessmentSessionController.restoreMcqSession(sets)) {
    refreshMcqMasteryProjection();
    return;
  }
  if (sets.length === 0) {
    renderMcqEmptyPrompt();
  } else {
    view.classList.remove("is-empty");
    renderMcqSets(sets);
  }
  assessmentSessionController.mountMcqLauncher(sets);
  refreshMcqMasteryProjection();
}

function loadMcqMasteryProjection(): void {
  liveMcqMastery.clear();
  const manifests: McqManifestEntry[] = getAllMcqManifests().map(manifest => ({
    id: manifest.id, title: manifest.title, subject: manifest.subject || "Custom",
    category: manifest.category || "Custom", count: manifest.count
  }));
  for (const summary of getMcqManifestReviewSummary(manifests)) {
    liveMcqMastery.set(summary.id, summary);
  }
}

function refreshMcqMasteryProjection(): void {
  loadMcqMasteryProjection();
  refreshCurriculumSelector();
}

function applyAppMode(): void {
  applyStudyWorkspaceMode({
    carousel: document.getElementById("view-carousel"),
    activitySelector: document.getElementById("study-activity-selector"),
    sidebarScopeToggleBar: document.getElementById("sidebar-scope-toggle-bar"),
    sidebarTitle: document.querySelector("#sidebar-drawer .sidebar-title"),
    hasActiveStudyActivity: studyState?.status === "active" && Boolean(studyCurrentActivity && studyActivePanel),
    activePanel: studyActivePanel,
    setAppMode: mode => { appMode = mode; },
    setSidebarNavSelection: () => setSidebarNavSelection(learnerMode),
    setActivePanel,
    renderSessionBar: renderStudySessionBar,
    renderStudyHome,
    refreshCurriculumSelector
  });
  if (appMode !== "problems") setProblemQuery(null);
  syncLearningModeAttribute();
}

document.addEventListener("DOMContentLoaded", async () => {
  hydrateOcticons(document);
  markAppPerformance("app-init-start");
  initializeThemeController();
  if (masteryModelHasFullInventory) configureMasteryModel(equationManifest);
  loadMastery();
  const savedStudy = loadStudySession();
  if (savedStudy.success && "state" in savedStudy && ["paused", "ended"].includes(savedStudy.state.status)) studyState = savedStudy.state;
  customMcqManifests = await listCustomManifests();
  loadMcqMasteryProjection();
  markAppPerformance("custom-mcq-manifests-ready");
  initSidebarView();
  initWorkspaceNavigation({
    onHomeSelected: () => setLearnerMode("home"),
    onStudySelected: () => setLearnerMode("study"),
    onReviewSelected: () => setLearnerMode("review"),
    onTestSelected: () => setLearnerMode("test"),
    onCurriculumSelected: () => { void openCurriculumExplorer(); }
  });
  document.querySelectorAll("[data-sidebar-nav]").forEach(item => {
    item.addEventListener("click", () => setProblemQuery(null));
  });
  document.querySelector('[data-sidebar-nav="mcq"]')?.addEventListener("click", event => {
    event.preventDefault();
    if (studyState?.status === "active") {
      setSidebarNavSelection("study");
      setActivePanel(studyActivePanel || "view-study");
      return;
    }
    activateWorkspacePanel("mcq", "view-mcq");
    void refreshMcqMode();
  });
  document.addEventListener("bsme:sidebar-opened", () => {
    ensureEquationManifest().catch(error => {
      console.error("Could not load equation mastery inventory:", error);
    });
  });
  updateStudyActivitySelector();
  initTopicMasteryTree(getCurriculumTreeOptions());
  markAppPerformance("topic-tree-initialized");
  setupHeaderActions();

  document.addEventListener(PROBLEM_SESSION_CHANGED_EVENT, rawEvent => {
    const event = rawEvent as CustomEvent<{ persisted?: boolean }>;
    if (linkedProblemView) {
      event.detail.persisted = false;
    } else if (appMode === "problems" && currentTopic && currentProblem) {
      event.detail.persisted = saveProblemSession(currentTopic.id, currentProblem);
    } else if (appMode === "study" && studyCurrentActivity &&
        ["problem", "equation-selection"].includes(studyCurrentActivity.type) && currentTopic && currentProblem) {
      event.detail.persisted = saveProblemSession(
        currentTopic.id, currentProblem, undefined, getStudyProblemSessionStorageKey(studyCurrentActivity)
      );
      const checkpoint = checkpointStudyCommand({
        activityId: studyCurrentActivity.activityId,
        topicId: currentTopic.id,
        hasProblemSnapshot: true
      });
      if (checkpoint.success) studyState = checkpoint.state;
      persistStudyState();
      updateProblemContinueButton();
    }
  });

  document.addEventListener(MCQ_STUDY_STATE_CHANGED_EVENT, () => {
    if (appMode !== "study" || studyCurrentActivity?.type !== "mcq" || !studyState) return;
    const snapshot = getMcqStudySnapshot();
    if (!snapshot) return;
    const checkpoint = checkpointStudyCommand({
      activityId: studyCurrentActivity.activityId,
      mcq: snapshot
    });
    if (checkpoint.success) studyState = checkpoint.state;
    persistStudyState();
  });

  document.addEventListener(MASTERY_CHANGED_EVENT, () => {
    refreshMcqMasteryProjection();
  });

  document.addEventListener("bsme:assessment-evidence-changed", rawEvent => {
    const detail = rawEvent instanceof CustomEvent && isRecord(rawEvent.detail) ? rawEvent.detail : {};
    const activityId = typeof detail.activityId === "string" && detail.activityId ? detail.activityId : null;
    if (!activityId || !studyState || studyState.status !== "active" || studyState.plan.launchMode !== "test") return;
    const evaluation = isRecord(detail.evaluation) ? detail.evaluation : null;
    const status = evaluation && typeof evaluation.status === "string" ? evaluation.status : "";
    const credit = status === "correct" ? 1 : status === "partial" ? 0.5 : 0;
    testQuestionCredits.set(activityId, credit);
    const previous = isRecord(studyState.currentActivityState) && studyState.currentActivityState.activityId === activityId
      ? studyState.currentActivityState
      : { activityId, topicId: currentTopic?.id ?? null, hasProblemSnapshot: true };
    const checkpoint = checkpointStudyCommand({ ...previous, testCredit: credit });
    if (checkpoint.success) studyState = checkpoint.state;
    persistStudyState();
  });

  const btnBack = document.getElementById("btn-back-to-problem");
  if (btnBack) {
    btnBack.addEventListener("click", () => {
      document.getElementById("view-carousel")?.classList.remove("active");
      document.getElementById("view-problem")?.classList.add("active");
    });
  }

  const initialLinkedCode = parseProblemCodeFromUrl(window.location.search);
  applyAppMode();
  if (initialLinkedCode) {
    try {
      const replayed = await replayProblemFromCode(
        encodeProblemCode(initialLinkedCode),
        async id => (await loadTopic(id)) as Parameters<typeof generateProblem>[0] | null
      );
      const linkedTopic = await loadTopic(initialLinkedCode.topicId);
      const normalizedTopic = linkedTopic ? normalizeCurrentTopic(linkedTopic) : null;
      const normalizedProblem = normalizedTopic ? normalizeCurrentProblem(replayed.problem, normalizedTopic) : null;
      if (normalizedTopic && normalizedProblem) {
        currentTopic = normalizedTopic;
        currentProblem = normalizedProblem;
        appMode = "problems";
        studyActivePanel = null;
        linkedProblemView = true;
        clearSelectionPrompt();
        setSidebarNavSelection("study");
        setActivePanel("view-problem");
        renderCurrentProblem();
        if ("serviceWorker" in navigator && localStorage.getItem("bsme.disableServiceWorker") !== "1") {
          navigator.serviceWorker.register("./sw.js").catch(() => undefined);
        }
        markAppPerformance("app-ready");
        document.dispatchEvent(new Event("bsme:app-ready"));
        return;
      }
    } catch (error) {
      console.error("Could not replay the linked problem:", error);
    }
  }
  if (assessmentSessionController.hasSavedMcqSession()) {
    activateWorkspacePanel("mcq", "view-mcq");
    void refreshMcqMode();
  }
  if ("serviceWorker" in navigator && localStorage.getItem("bsme.disableServiceWorker") !== "1") {
    navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  }
  markAppPerformance("app-ready");
  document.dispatchEvent(new Event("bsme:app-ready"));
});


async function onCurriculumSelectionChange(selection: unknown): Promise<void> {
  const knownMcqIds = new Set(getAllMcqManifests().map(entry => entry.id));
  const normalized = normalizeCurriculumSelection(
    selection,
    selectedTopicIds,
    selectedMcqIds,
    hasTopic,
    id => knownMcqIds.has(id)
  );
  const {
    topicIds: nextTopicIds,
    mcqIds: nextMcqIds,
    topicsChanged,
    mcqsChanged
  } = normalized;
  selectedTopicIds = nextTopicIds;
  selectedMcqIds = nextMcqIds;
  try { localStorage.setItem(SELECTED_TOPICS_KEY, JSON.stringify(selectedTopicIds)); } catch (_) {}
  try { localStorage.setItem(SELECTED_MCQS_KEY, JSON.stringify(selectedMcqIds)); } catch (_) {}
  refreshCurriculumSelector();

  if (appMode === "study") {
    if (mcqsChanged) refreshMcqMasteryProjection();
    if (!studyState || studyState.status !== "active") renderStudyHome();
    return;
  }
  if (appMode === "mcq") {
    if (mcqsChanged) refreshMcqMode();
    return;
  }
  if (!topicsChanged) return;
  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession(undefined);
    renderSelectionPrompt();
    return;
  }
  if (!currentTopic || !selectedTopicIds.includes(currentTopic.id)) {
    await generateNewProblem();
  } else {
    await getSelectedTopics();
  }
}

function currentProblemCompletionDetails(activityId: string | undefined): Record<string, unknown> {
  if (!activityId || !studyState || studyState.status !== "active" || studyState.plan.launchMode !== "test") return {};
  const recorded = testQuestionCredits.get(activityId);
  if (typeof recorded === "number") return { correct: recorded, total: 1 };
  const snapshot = isRecord(studyState.currentActivityState) && studyState.currentActivityState.activityId === activityId
    ? studyState.currentActivityState
    : null;
  if (snapshot && typeof snapshot.testCredit === "number") return { correct: snapshot.testCredit, total: 1 };
  const steps = currentProblem?.solution.filter(step => step.isFaded !== true) ?? [];
  const allClean = steps.length > 0 && steps.every(step => {
    const attempt = step as { wrongAttempts?: unknown; draftStatus?: unknown };
    return (typeof attempt.wrongAttempts !== "number" || attempt.wrongAttempts === 0) &&
      attempt.draftStatus !== "wrong" && attempt.draftStatus !== "partial";
  });
  return { correct: allClean ? 1 : 0, total: 1 };
}

function setupHeaderActions(): void {
  initMasteryTransfer({
    exportMasteryJSON,
    parseMasteryPayload,
    importMasteryJSON,
    onImported: async () => {
      refreshCurriculumSelector();
      if (appMode === "mcq") {
        const sets = await getSelectedMcqSets();
        refreshMcqMasteryProjection();
      }
      document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
    }
  });

  const nextBtn = document.querySelector<HTMLButtonElement>("#btn-generate-next");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (appMode === "study" && studyCurrentActivity?.type === "problem") {
        if (!nextBtn.disabled) studyCommands.dispatch("complete", {
          activityId: nextBtn.dataset.studyActivityId,
          status: "completed",
          details: currentProblemCompletionDetails(nextBtn.dataset.studyActivityId)
        });
      } else {
        generateNewProblem();
      }
    });
  }
  const skipButton = document.querySelector<HTMLButtonElement>(`#${SKIP_PROBLEM_BUTTON_ID}`);
  const skipStatus = skipStatusElement();
  bindProblemSkipControl({
    button: skipButton,
    status: skipStatus,
    isAvailable: () => Boolean(skipButton && document.getElementById("view-problem")?.classList.contains("active")),
    onSkip: () => skipCurrentProblem()
  });
}

  const studyFeedback = document.getElementById("study-feedback");
  document.getElementById("btn-hint")?.addEventListener("click", () => {
    if (isTestSupportDisabled(document)) return;
    if (studyFeedback) studyFeedback.textContent = "Hint: check the given values and units, then solve for the requested quantity.";
  });
  document.getElementById("btn-worked-example")?.addEventListener("click", () => {
    if (isTestSupportDisabled(document)) return;
    if (studyFeedback) studyFeedback.textContent = "Worked example: follow the solution steps below, then explain why the first step is valid.";
    document.getElementById("btn-toggle-all")?.click();
    const selfExplanation = document.querySelector<HTMLDetailsElement>(".study-self-explanation");
    if (selfExplanation) selfExplanation.open = true;
  });
  document.addEventListener("bsme:study-move-on", rawEvent => {
    const detail = rawEvent instanceof CustomEvent && isRecord(rawEvent.detail) ? rawEvent.detail : {};
    const activityId = typeof detail.activityId === "string" ? detail.activityId : "";
    if (appMode === "study" && studyState?.status === "active" && studyCurrentActivity &&
        studyCurrentActivity.activityId === activityId) {
      studyCommands.dispatch("complete", { activityId, status: "skipped" });
      return;
    }
    document.querySelector<HTMLButtonElement>("#btn-generate-next")?.click();
  });

async function restoreOrGenerateProblem(): Promise<void> {
  linkedProblemView = false;
  if (selectedTopicIds.length === 0) {
    await generateNewProblem();
    return;
  }

  const seq = ++selectionSeq;
  const pool = await getSelectedTopics();
  if (seq !== selectionSeq) return;

  const restored = restoreProblemSession(pool, selectedTopicIds, undefined);
  if (!restored) {
    clearProblemSession(undefined);
    await generateNewProblem();
    return;
  }

  const restoredTopic = normalizeCurrentTopic(restored.topic);
  const restoredProblem = restoredTopic ? normalizeCurrentProblem(restored.problem, restoredTopic) : null;
  if (!restoredTopic || !restoredProblem) {
    clearProblemSession(undefined);
    await generateNewProblem();
    return;
  }
  currentTopic = restoredTopic;
  currentProblem = restoredProblem;
  clearSelectionPrompt();
  renderCurrentProblem();
}

async function generateNewProblem(): Promise<void> {
  linkedProblemView = false;
  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession(undefined);
    renderSelectionPrompt();
    openCurriculumSelector();
    return;
  }

  const seq = ++selectionSeq;
  const pool = await getSelectedTopics();
  if (seq !== selectionSeq) return;

  if (pool.length === 0) {
    currentTopic = null;
    currentProblem = null;
    clearProblemSession(undefined);
    renderSelectionPrompt();
    openCurriculumSelector();
    return;
  }

  clearSelectionPrompt();
  for (let attempt = 0; attempt < 3; attempt++) {
    const seed = `problem-${Date.now().toString(36)}-${attempt}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
    const artifact = assessmentSessionController.generateStructuredProblem(pool, seed, 2)
      ?? assessmentSessionController.generateProblem(pool, seed, 2);
    if (!artifact) {
      console.warn("Unified assessment engine rejected all generated problem candidates.");
      currentTopic = null;
      currentProblem = null;
      clearProblemSession(undefined);
      renderSelectionPrompt();
      return;
    }
    const normalizedTopic = normalizeCurrentTopic(artifact.topic);
    const normalizedProblem = normalizedTopic ? normalizeCurrentProblem(artifact.problem, normalizedTopic, artifact.question) : null;
    if (!normalizedTopic || !normalizedProblem) {
      console.warn("Generated problem did not satisfy the typed presenter contract.");
      currentTopic = null;
      currentProblem = null;
      renderSelectionPrompt();
      return;
    }
    const signature = problemSignature(normalizedTopic, normalizedProblem);
    if (lastSkippedProblemKey && signature === lastSkippedProblemKey && attempt < 2) continue;
    lastSkippedProblemKey = null;
    currentTopic = normalizedTopic;
    currentProblem = normalizedProblem;
    saveProblemSession(normalizedTopic.id, normalizedProblem);
    renderCurrentProblem();
    return;
  }
}