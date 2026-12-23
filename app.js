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
import { generateProblem } from "./src/core/problem_gen.js";
import { createAssessmentSessionController } from "./src/ui/assessment_sessions.js";
import {
  loadMastery, configureMasteryModel, configureMasteryPool,
  buildEquationMaterialProjection, getDecayedMastery, getMasteryDetails,
  exportMasteryJSON, importMasteryJSON, parseMasteryPayload, recordEquationSelectionAttempt, recordUnitConversionAttempt
} from "./src/mastery/index.js";
import { renderProblemView, PROBLEM_SESSION_CHANGED_EVENT } from "./src/ui/problem_view.js";
import { renderStructuredAssessmentView } from "./src/ui/structured_assessment_view.js";
import {
  saveProblemSession, restoreProblemSession, clearProblemSession, STUDY_PROBLEM_SESSION_STORAGE_KEY
} from "./src/core/problem_session.js";
import {
  renderMcqSets, startMcqStudyActivity, startMcqExamActivity, cancelMcqStudyActivity,
  getMcqStudySnapshot, restoreMcqStudyActivity, MCQ_STUDY_STATE_CHANGED_EVENT,
  handleMcqAnswerCommand, handleMcqSubmitCommand
} from "./src/ui/mcq_view.js";
import { initSidebarView, openSidebar } from "./src/ui/sidebar_view.js";
import { MASTERY_CHANGED_EVENT } from "./src/ui/mastery_events.js";
import {
  createStudyPlan, materializeStudyQueue, createStudySessionState, createStudySeededRandom,
  markStudyActivityPresented, recordStudyPreparationFailure, STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT,
  getCurrentStudyActivity, completeStudyActivity, finishStudySession,
  checkpointStudyActivity, loadStudySession, resumeStudySession, saveStudySession
} from "./src/core/study_session.js";
import { buildEquationSelectionExercise } from "./src/core/equation_path.js";
import { renderEquationSelectionView } from "./src/ui/equation_selection_view.js";
import { renderStudyLauncherView } from "./src/ui/study_launcher_view.js";
import { renderCurriculumExplorerView } from "./src/ui/curriculum_explorer_view.js";
import { configureStudyCommandDispatcher } from "./src/core/study_commands.js";
import { renderStudyActivitySelector } from "./src/ui/study_activity_selector.js";
import { buildStudyActivityRecipe } from "./src/core/study_activity_recipe.js";
import {
  loadStudyActivityTypes, saveStudyActivityTypes,
  loadStudyLaunchMode, saveStudyLaunchMode,
  loadStudyMcqSettings,
  loadStudySessionSettings, saveStudySessionSettings
} from "./src/core/study_preferences.js";
import { generateUnitConversionExercise } from "./src/core/unit_conversion_activity.js";
import { renderUnitConversionView } from "./src/ui/unit_conversion_view.js";
import { initializeThemeController } from "./src/ui/theme_controller.js";
import { hydrateOcticons } from "./src/ui/octicons.js";
import {
  initTopicMasteryTree, updateTopicMasteryTree
} from "./src/ui/topic_mastery_tree.js";

const SELECTED_TOPICS_KEY = "bsme.selectedTopicIds";
const SELECTED_MCQS_KEY = "bsme.selectedMcqIds";
const masteryFor = _topic => {
  const lookup = equation => getDecayedMastery(equation);
  lookup.details = equation => getMasteryDetails(equation);
  return lookup;
};
const topicMasteryDetailsFor = _topic => equation => getMasteryDetails(equation);
function markAppPerformance(name) {
  if (typeof performance !== "undefined" && typeof performance.mark === "function") {
    performance.mark(`bsme:${name}`);
  }
}

let curriculumCatalogPromise = null;
let equationManifest = TOPIC_EQUATION_MANIFEST;
let equationManifestPromise = null;
let masteryModelHasFullInventory = equationManifest.length > 0;
const observedTopicInventory = new Map();
let selectionMaterialManifest = [];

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
      refreshCurriculumSelector({ topics: equationManifest });
      markAppPerformance("equation-manifest-ready");
      markAppPerformance("topic-tree-ready");
      return equationManifest;
    }).finally(() => {
      equationManifestPromise = null;
    });
  }
  return equationManifestPromise;
}

function openCurriculumSelector() {
  setSidebarNavSelection("topics");
  openSidebar();
  ensureEquationManifest().catch(error => {
    console.error("Could not load equation mastery inventory:", error);
  });
}

function loadSelectedTopicIds() {
  try {
    const raw = localStorage.getItem(SELECTED_TOPICS_KEY);
    if (raw === null) return [];
    const ids = JSON.parse(raw);
    if (Array.isArray(ids)) {
      return ids.filter(hasTopic);
    }
  } catch (_) { /* fallback to empty selection */ }
  return [];
}

function loadSelectedMcqIds() {
  try {
    const raw = localStorage.getItem(SELECTED_MCQS_KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      if (Array.isArray(ids)) return ids;
    }
  } catch (_) {}
  return [];
}

let appMode = "study";
let selectedTopicIds = loadSelectedTopicIds();
let selectedStudyActivityTypes = loadStudyActivityTypes();
let studyLaunchMode = loadStudyLaunchMode();
let studyMcqSettings = loadStudyMcqSettings();
let studySessionSettings = loadStudySessionSettings();
let studySessionTimerHandle = null;
let studyLaunchPending = false;
const studyCommands = configureStudyCommandDispatcher({
  "activity-selection": payload => {
    const saved = saveStudyActivityTypes(payload.activityTypes);
    if (saved.success) selectedStudyActivityTypes = saved.value;
    if (!studyState || studyState.status !== "active") renderStudyHome();
    return saved;
  },
  "launch-mode": payload => updateStudyLaunchMode(payload.mode),
  settings: payload => updateStudySessionSettings(payload),
  start: payload => startStudySession(payload),
  answer: payload => handleMcqAnswerCommand(payload),
  submit: payload => handleMcqSubmitCommand(payload),
  complete: payload => completeCurrentStudyActivity(payload.status, payload.details || {}, payload.activityId),
  skip: payload => skipCurrentStudyActivity(payload.activityId),
  finish: () => endStudySessionEarly(),
  restore: () => resumeStudySessionFromStorage(),
  timeout: () => expireTestStudySession(),
  checkpoint: payload => {
    const transition = checkpointStudyActivity(studyState, payload.snapshot);
    if (transition.success) { studyState = transition.state; persistStudyState(); }
    return transition;
  }
});
export function dispatchStudyCommand(command, payload) {
  return studyCommands.dispatch(command, payload);
}

let selectedMcqIds = loadSelectedMcqIds();
let customMcqManifests = [];
const liveMcqMastery = new Map();
let currentTopic = null;
let currentProblem = null;
let selectionSeq = 0;
let studyState = null;
let studyCurrentActivity = null;
let studyActivePanel = null;

export { TOPIC_MANIFEST, loadTopic };

async function getSelectedTopics() {
  const topics = await loadTopics(selectedTopicIds);
  for (const topic of topics) observedTopicInventory.set(topic.id, topic);

  if (!masteryModelHasFullInventory && observedTopicInventory.size > 0) {
    const observedProjection = buildEquationMaterialProjection(
      [...observedTopicInventory.values()]
    );
    configureMasteryModel(observedProjection.topics);
  }

  selectionMaterialManifest = buildEquationMaterialProjection(topics).topics;
  configureMasteryPool(topics);
  return topics;
}

function getAllMcqManifests() {
  return [...MCQ_MANIFEST, ...customMcqManifests];
}

function getSelectedMcqQuestionCountMax() {
  const counts = new Map(getAllMcqManifests().map(manifest => [
    manifest.id,
    Number.isSafeInteger(manifest.count) ? Math.max(0, manifest.count) : 0
  ]));
  return selectedMcqIds.reduce((total, id) => total + (counts.get(id) || 0), 0);
}

function getCurriculumTreeOptions(overrides = {}) {
  return {
    manifest: TOPIC_MANIFEST,
    topics: equationManifest,
    mcqManifests: getAllMcqManifests(),
    selectedTopicIds,
    selectedMcqIds,
    mcqMasteryById: liveMcqMastery,
    getMastery: (relation, topic) => getMasteryDetails(relation, topic),
    onSelectionChange: onCurriculumSelectionChange,
    onDeleteMcqSet: deleteImportedMcqSet,
    ...overrides
  };
}

function refreshCurriculumSelector(overrides = {}) {
  updateTopicMasteryTree(getCurriculumTreeOptions(overrides));
}

async function deleteImportedMcqSet(id) {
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

function setActivePanel(id) {
  document.querySelectorAll("main > .panel-view").forEach(view => view.classList.remove("active"));
  document.getElementById(id)?.classList.add("active");
}

function setSidebarNavSelection(name) {
  document.querySelectorAll("[data-sidebar-nav]").forEach(link => {
    const selected = link.dataset.sidebarNav === name;
    link.classList.toggle("is-selected", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

async function openCurriculumExplorer() {
  const root = document.getElementById("view-curriculum");
  if (!root) return;
  setSidebarNavSelection("curriculum");
  setActivePanel("view-curriculum");
  root.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "curriculum-loading";
  loading.textContent = "Loading curriculum...";
  root.append(loading);

  try {
    if (!curriculumCatalogPromise) {
      curriculumCatalogPromise = fetch("./src/curriculum/catalog.json")
        .then(response => {
          if (!response.ok) throw new Error("Curriculum catalog request failed (" + response.status + ").");
          return response.json();
        })
        .catch(error => {
          curriculumCatalogPromise = null;
          throw error;
        });
    }
    const catalog = await curriculumCatalogPromise;
    renderCurriculumExplorerView(root, catalog, {
      onOpenTopics: () => {
        setSidebarNavSelection("topics");
        openCurriculumSelector();
      }
    });
  } catch (error) {
    root.replaceChildren();
    const panel = document.createElement("div");
    panel.className = "article-container";
    const title = document.createElement("h1");
    title.textContent = "Curriculum unavailable";
    const message = document.createElement("p");
    message.textContent = "The curriculum catalog could not be loaded. Check your connection and retry.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-primary";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => {
      curriculumCatalogPromise = null;
      void openCurriculumExplorer();
    });
    panel.append(title, message, retry);
    root.append(panel);
    console.error("Could not load BSME curriculum catalog:", error);
  }
}

function initWorkspaceNavigation() {
  const studyLink = document.querySelector('[data-sidebar-nav="study"]');
  studyLink?.addEventListener("click", event => {
    event.preventDefault();
    setSidebarNavSelection("study");
    applyAppMode();
  });

  const curriculumLink = document.querySelector('[data-sidebar-nav="curriculum"]');
  curriculumLink?.addEventListener("click", event => {
    event.preventDefault();
    if (window.matchMedia && !window.matchMedia("(min-width: 769px)").matches) {
      document.getElementById("btn-close-sidebar")?.click();
    }
    void openCurriculumExplorer();
  });

  document.querySelector('[data-sidebar-nav="topics"]')?.addEventListener("click", () => {
    setSidebarNavSelection("topics");
  });
  document.querySelector('[data-sidebar-nav="data"]')?.addEventListener("click", () => {
    setSidebarNavSelection("data");
  });
}

function updateStudyActivitySelector() {
  const root = document.getElementById("study-activity-selector");
  if (!root) return;
  root.hidden = false;
  renderStudyActivitySelector(root, {
    selectedActivityTypes: selectedStudyActivityTypes,
    onSelectionChange: types => studyCommands.dispatch("activity-selection", { activityTypes: types })
  });
}

function updateStudyLaunchMode(mode) {
  const saved = saveStudyLaunchMode(mode);
  if (!saved.success) {
    console.warn("Study launch mode could not be persisted:", saved.reason);
    return saved;
  }
  studyLaunchMode = saved.value;
  renderStudyHome();
  return saved;
}

function updateStudySessionSettings(patch) {
  const next = { ...studySessionSettings, ...patch };
  const saved = saveStudySessionSettings(next);
  if (!saved.success) {
    console.warn("Study session settings could not be persisted:", saved.reason);
    return saved;
  }
  Object.assign(studySessionSettings, saved.value);
  return saved;
}

function renderStudyHome() {
  const root = document.getElementById("view-study");
  if (!root) return;
  // Recover interrupted work by default. A learner who wants a different
  // activity can use End session, then return to the Study launcher.
  if (studyState?.status === "paused") {
    studyCommands.dispatch("restore");
    return;
  }
  if (studyState?.status === "ended") {
    renderStudySummary();
    return;
  }
  root.classList.remove("study-summary", "study-activity-error", "study-launcher", "equation-selection-activity", "unit-conversion-activity");
  renderStudyLauncherView(root, {
    topicCount: selectedTopicIds.length,
    mcqBankCount: selectedMcqIds.length,
    mcqQuestionCountMax: getSelectedMcqQuestionCountMax(),
    selectedActivityTypes: selectedStudyActivityTypes,
    launchMode: studyLaunchMode,
    sessionSettings: studySessionSettings,
    onLaunchModeChange: mode => studyCommands.dispatch("launch-mode", { mode }),
    onSessionSettingsChange: patch => studyCommands.dispatch("settings", patch),
    onStart: config => studyCommands.dispatch("start", config),
    onOpenCurriculum: openCurriculumSelector
  });
  const bar = document.getElementById("study-session-bar");
  if (bar) { bar.hidden = true; bar.replaceChildren(); }
  studyActivePanel = "view-study";
  setSidebarNavSelection("study");
  setActivePanel("view-study");
}

function renderStudySessionBar() {
  const bar = document.getElementById("study-session-bar");
  if (!bar || !studyState) return;
  bar.hidden = false;
  bar.replaceChildren();
  const current = getCurrentStudyActivity(studyState);
  const left = document.createElement("div");
  left.className = "study-session-progress";
  const label = current
    ? ({ problem: "Problem solving", mcq: "Question review", "equation-selection": "Equation identification", "unit-conversion": "Unit conversion" }[current.type] || current.type)
    : "Session complete";
  left.textContent = current
    ? `Question ${studyState.cursor + 1} / ${studyState.queue.length} · ${label}`
    : `Presented ${studyState.outcomes.length + (studyState.presentedActivityId ? 1 : 0)} of ${studyState.queue.length} questions`;
  bar.appendChild(left);
  if (studyState.testDeadlineAt) {
    const timer = document.createElement("span");
    timer.className = "study-session-timer";
    timer.setAttribute("aria-live", "polite");
    timer.textContent = "Time remaining: " + formatStudySessionTime(Math.max(0, Math.ceil((studyState.testDeadlineAt - Date.now()) / 1000)));
    bar.appendChild(timer);
  }

  if (current) {
    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "btn";
    skip.textContent = "Skip";
    skip.disabled = studyState.presentedActivityId !== current.activityId;
    skip.addEventListener("click", () => studyCommands.dispatch("skip", { activityId: current.activityId }));
    const end = document.createElement("button");
    end.type = "button";
    end.className = "btn";
    end.textContent = "End session";
    end.addEventListener("click", () => studyCommands.dispatch("finish"));
    bar.append(skip, end);
  }
}

function renderStudyActivityError(error, retry = renderCurrentStudyActivity) {
  const root = document.getElementById("view-study");
  if (!root) return;
  root.replaceChildren();
  root.classList.remove("study-launcher", "equation-selection-activity", "unit-conversion-activity", "study-summary");
  root.classList.add("study-activity-error");
  const title = document.createElement("h2");
  title.textContent = "This activity could not be prepared";
  const message = document.createElement("p");
  message.textContent = error?.message || "An unexpected error occurred while preparing this activity.";
  const actions = document.createElement("div");
  actions.className = "study-activity-error-actions";
  if (typeof retry === "function") {
    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "btn";
    retryButton.textContent = "Retry activity";
    retryButton.addEventListener("click", retry);
    actions.appendChild(retryButton);
  }
  root.append(title, message, actions);
  studyActivePanel = "view-study";
  setActivePanel("view-study");
  renderStudySessionBar();
}

function persistStudyState() {
  if (studyState) saveStudySession(studyState);
}

function checkpointStudyCommand(snapshot) {
  return studyCommands.dispatch("checkpoint", { snapshot });
}

function markCurrentStudyActivityPresented(activityId) {
  const transition = markStudyActivityPresented(studyState, activityId);
  if (!transition.success) return false;
  studyState = transition.state;
  persistStudyState();
  renderStudySessionBar();
  return true;
}

function formatStudySessionTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return hours > 0
    ? [hours, minutes, remainder].map(value => String(value).padStart(2, "0")).join(":")
    : [minutes, remainder].map(value => String(value).padStart(2, "0")).join(":");
}

function stopStudySessionTimer() {
  if (studySessionTimerHandle !== null) clearInterval(studySessionTimerHandle);
  studySessionTimerHandle = null;
}

function startStudySessionTimer() {
  stopStudySessionTimer();
  if (!studyState || studyState.status !== "active" || !studyState.testDeadlineAt) return;
  const tick = () => {
    const remaining = Math.max(0, Math.ceil((studyState.testDeadlineAt - Date.now()) / 1000));
    const timer = document.querySelector("#study-session-bar .study-session-timer");
    if (timer) timer.textContent = "Time remaining: " + formatStudySessionTime(remaining);
    if (remaining <= 0) studyCommands.dispatch("timeout");
  };
  tick();
  if (studyState?.status === "active") studySessionTimerHandle = setInterval(tick, 250);
}

function expireTestStudySession() {
  if (!studyState || studyState.status !== "active" || !studyState.testDeadlineAt) return;
  stopStudySessionTimer();
  const current = getCurrentStudyActivity(studyState);
  if (current?.type === "mcq") {
    const snapshot = studyState.currentActivityState?.activityId === current.activityId
      ? studyState.currentActivityState.mcq
      : null;
    cancelMcqStudyActivity();
    // A submitted Test sheet is already assessed by the MCQ engine. Preserve
    // that completed outcome even if the learner has not yet dismissed its
    // summary when the whole-session deadline arrives.
    if (snapshot?.mcqMode === "exam" && snapshot.phase === "summary" && snapshot.examSubmitted) {
      const completed = completeStudyActivity(studyState, {
        activityId: current.activityId,
        type: current.type,
        status: "completed",
        ...(snapshot.result || {}),
        submittedBeforeDeadline: true
      }, Date.now());
      if (completed.success) studyState = completed.state;
    }
  }
  if (studyState.status === "ended") {
    persistStudyState();
    renderStudySummary();
    return;
  }
  const transition = finishStudySession(studyState, Date.now(), "test-timeout");
  if (!transition.success) return;
  studyState = transition.state;
  persistStudyState();
  renderStudySummary();
}

function studyProblemSessionStorageKey(activity) {
  if (activity?.bundleId) return `${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${activity.bundleId}`;
  return activity?.activityId
    ? `${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${activity.activityId}`
    : STUDY_PROBLEM_SESSION_STORAGE_KEY;
}

function clearStudyProblemSessions(session) {
  const keys = new Set([STUDY_PROBLEM_SESSION_STORAGE_KEY]);
  for (const activity of session?.queue || []) {
    if (activity) keys.add(studyProblemSessionStorageKey(activity));
  }
  for (const key of keys) clearProblemSession(undefined, key);
}

function clearArchivedStudyProblemSessions() {
  const prefix = STUDY_PROBLEM_SESSION_STORAGE_KEY + ":";
  const keys = [];
  try {
    const storage = globalThis.localStorage;
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key === STUDY_PROBLEM_SESSION_STORAGE_KEY || key?.startsWith(prefix)) keys.push(key);
    }
  } catch (_) {
    return;
  }
  for (const key of keys) clearProblemSession(undefined, key);
}

function resumeStudySessionFromStorage() {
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

async function startStudySession({ activityTypes = [], questionQuota = studySessionSettings.questionCount } = {}) {
  if (studyLaunchPending || studyState?.status === "active" || studyState?.status === "paused") {
    return { success: false, reason: "session_already_active" };
  }
  clearArchivedStudyProblemSessions();
  studyLaunchPending = true;
  const launchSnapshot = {
    activityTypes: [...activityTypes],
    selectedActivityTypes: [...selectedStudyActivityTypes],
    topicIds: [...selectedTopicIds],
    selectedMcqIds: [...selectedMcqIds],
    launchMode: studyLaunchMode,
    questionQuota: Math.max(1, Math.min(10000, Math.trunc(Number(questionQuota) || 1))),
    testTimerSeconds: studySessionSettings.testTimerSeconds
  };
  const sessionSeed = `study-seed-${Math.floor(Math.random() * 0x100000000).toString(36)}`;
  const sessionId = `study-${Date.now().toString(36)}-${sessionSeed.slice(-8)}`;
  try {
    const selectedBanks = launchSnapshot.activityTypes.includes("mcq")
      ? await getSelectedMcqSets(launchSnapshot.selectedMcqIds)
      : [];
    const eligibleMcqBanks = selectedBanks.filter(bank =>
      bank && Array.isArray(bank.questions) && bank.questions.length > 0
    );
    const recipe = buildStudyActivityRecipe(launchSnapshot.activityTypes, {
      mcqBlockSize: 1,
      topicIds: launchSnapshot.topicIds,
      mcqBankIds: eligibleMcqBanks.map(bank => bank.id)
    });
    const availableMcqCount = eligibleMcqBanks.reduce((sum, bank) => sum + bank.questions.length, 0);
    const mcqQuestions = availableMcqCount > 0
      ? selectBatch(eligibleMcqBanks, availableMcqCount, { random: createStudySeededRandom(sessionSeed) })
        .map(entry => ({ bankId: entry.setId, questionId: String(entry.item.id) }))
      : [];
    const plan = createStudyPlan({
      sessionId,
      topicIds: launchSnapshot.topicIds,
      mcqBankIds: launchSnapshot.selectedMcqIds,
      recipe,
      questionQuota: launchSnapshot.questionQuota,
      selectedActivityTypes: launchSnapshot.selectedActivityTypes,
      eligibleActivityTypes: launchSnapshot.activityTypes,
      mcqQuestions,
      testTimeLimitSeconds: launchSnapshot.launchMode === "test" ? launchSnapshot.testTimerSeconds : 0,
      launchMode: launchSnapshot.launchMode,
      seed: sessionSeed
    });
    const queue = materializeStudyQueue(plan);
    studyState = createStudySessionState(plan, queue);
    studyCurrentActivity = null;
    persistStudyState();
    startStudySessionTimer();
    await renderCurrentStudyActivity();
    return { success: true, state: studyState };
  } catch (error) {
    renderStudyActivityError(error, renderStudyHome);
    return { success: false, reason: "session_start_failed", error };
  } finally {
    studyLaunchPending = false;
  }
}
function skipCurrentStudyActivity(activityId) {
  const current = getCurrentStudyActivity(studyState);
  if (!current || current.activityId !== activityId) return { success: false, reason: "activity_mismatch" };
  const details = current.type === "unit-conversion"
    ? { attempts: studyState.currentActivityState?.unitConversion?.attempts?.length || 0 }
    : {};
  return studyCommands.dispatch("complete", { activityId, status: "skipped", details });
}

function completeCurrentStudyActivity(status = "completed", details = {}, activityId) {
  const current = getCurrentStudyActivity(studyState);
  if (!current || current.activityId !== activityId) return { success: false, reason: "activity_mismatch" };
  if (current.type === "mcq") cancelMcqStudyActivity();
  const outcomeDetails = status === "skipped" && studyState.currentActivityState
    ? { ...details, partialState: studyState.currentActivityState }
    : details;
  const transition = completeStudyActivity(studyState, {
    ...outcomeDetails,
    activityId: current.activityId,
    type: current.type,
    status
  });
  if (!transition.success) return transition;
  studyState = transition.state;
  studyCurrentActivity = null;
  if (studyState.status === "ended") {
    stopStudySessionTimer();
    clearStudyProblemSessions(studyState);
  }
  persistStudyState();
  if (studyState.status === "ended") renderStudySummary();
  else renderCurrentStudyActivity();
  return transition;
}

function endStudySessionEarly() {
  if (!studyState) return { success: false, reason: "session_unavailable" };
  stopStudySessionTimer();
  if (getCurrentStudyActivity(studyState)?.type === "mcq") cancelMcqStudyActivity();
  const transition = finishStudySession(studyState);
  if (!transition.success) return transition;
  studyState = transition.state;
  studyCurrentActivity = null;
  // Keep the active problem snapshot available alongside the ended session's
  // partial checkpoint. A subsequent new session clears archived Study keys.
  persistStudyState();
  renderStudySummary();
  return transition;
}

function renderStudySummary() {
  const root = document.getElementById("view-study");
  if (!root || !studyState) return;
  root.replaceChildren();
  root.classList.remove("study-launcher", "equation-selection-activity", "unit-conversion-activity");
  root.classList.add("study-summary");
  const completed = studyState.outcomes.filter(outcome => outcome.status === "completed").length;
  const skipped = studyState.outcomes.filter(outcome => outcome.status === "skipped").length;
  const heading = document.createElement("h1");
  heading.textContent = studyState.plan.launchMode === "test" ? "Test session complete" : "Study session complete";
  const summary = document.createElement("p");
  const presented = studyState.outcomes.length + (studyState.presentedActivityId ? 1 : 0);
  summary.textContent = studyState.endReason === "test-timeout"
    ? `Time expired · ${completed} completed · ${skipped} skipped · ${presented} of ${studyState.queue.length} questions presented. Unanswered work was not graded as incorrect.`
    : `${completed} questions completed · ${skipped} skipped · ${presented} of ${studyState.queue.length} presented`;
  root.append(heading, summary);
  const breakdown = document.createElement("ul");
  for (const type of ["problem", "equation-selection", "unit-conversion", "mcq"]) {
    const total = studyState.outcomes.filter(outcome => outcome.type === type).length;
    if (!total) continue;
    const item = document.createElement("li");
    const label = type === "problem" ? "Problem solving" : type === "mcq" ? "MCQ review" : type === "unit-conversion" ? "Unit conversion" : "Equation identification";
    item.textContent = `${label}: ${total}`;
    breakdown.appendChild(item);
  }
  const unitOutcomes = studyState.outcomes.filter(outcome => outcome.type === "unit-conversion");
  if (unitOutcomes.length) {
    const completedConversions = unitOutcomes.filter(outcome => outcome.status === "completed").length;
    const conversionAttempts = unitOutcomes.reduce((sum, outcome) => sum + (Number(outcome.attempts) || 0), 0);
    const unitSummary = document.createElement("li");
    unitSummary.textContent = `Unit conversions completed: ${completedConversions} / ${unitOutcomes.length} · ${conversionAttempts} answer attempts`;
    breakdown.appendChild(unitSummary);
  }
  const mcqOutcomes = studyState.outcomes.filter(outcome =>
    outcome.type === "mcq" && Number.isFinite(outcome.correct) && Number.isFinite(outcome.total)
  );
  if (mcqOutcomes.length) {
    const correct = mcqOutcomes.reduce((sum, outcome) => sum + outcome.correct, 0);
    const total = mcqOutcomes.reduce((sum, outcome) => sum + outcome.total, 0);
    const score = document.createElement("li");
    score.textContent = `MCQ answers correct: ${correct} / ${total} (${total ? Math.round(correct / total * 100) : 0}%)`;
    breakdown.appendChild(score);
  }
  root.appendChild(breakdown);
  stopStudySessionTimer();
  const again = document.createElement("button");
  again.type = "button";
  again.className = "btn-generate-next";
  again.textContent = "Back to study activities";
  again.addEventListener("click", () => {
    studyState = null;
    studyCurrentActivity = null;
    const bar = document.getElementById("study-session-bar");
    if (bar) { bar.hidden = true; bar.replaceChildren(); }
    renderStudyHome();
  });
  root.appendChild(again);
  setActivePanel("view-study");
  studyActivePanel = "view-study";
  renderStudySessionBar();
}

function updateProblemContinueButton() {
  if (appMode !== "study" || studyCurrentActivity?.type !== "problem") return;
  const button = document.getElementById("btn-generate-next");
  if (!button || !currentProblem) return;
  const steps = currentProblem.solution.filter(step => !step.isFaded);
  const complete = steps.length > 0 && steps.every(step => step.isAnswered);
  button.textContent = "Continue to next activity";
  button.disabled = !complete;
  button.title = complete ? "Continue your Study session" : "Complete the visible solution steps, or use Skip";
}

async function renderCurrentStudyActivity() {
  const requestedActivityId = getCurrentStudyActivity(studyState)?.activityId;
  try {
    return await renderCurrentStudyActivityUnsafe();
  } catch (error) {
    // Async preparation can fail after a previous activity has already
    // advanced. Only surface the failure if this queue item is still current;
    // failed preparation never consumes its question slot.
    if (requestedActivityId && studyState?.status === "active" &&
        getCurrentStudyActivity(studyState)?.activityId === requestedActivityId) {
      const failure = recordStudyPreparationFailure(studyState, requestedActivityId);
      if (failure.success) {
        studyState = failure.state;
        persistStudyState();
      }
      const failures = studyState.preparationFailures?.[requestedActivityId] || 0;
      if (failures >= STUDY_ACTIVITY_PREPARATION_RETRY_LIMIT) {
        renderStudyActivityError(new Error(
          `${error?.message || "The activity could not be loaded."} This activity failed to prepare ${failures} times. No question slot was consumed; end the session to preserve the remaining queue.`
        ), null);
      } else {
        renderStudyActivityError(error);
      }
    }
    return { success: false, reason: "activity_preparation_failed", error };
  }
}

async function renderCurrentStudyActivityUnsafe() {
  const activity = getCurrentStudyActivity(studyState);
  if (!activity) {
    renderStudySummary();
    return;
  }
  studyCurrentActivity = activity;
  document.getElementById("view-study")?.classList.remove("study-launcher", "study-summary", "study-activity-error");
  renderStudySessionBar();

  if (activity.type === "unit-conversion") {
    const exercise = generateUnitConversionExercise({ seed: activity.activityId });
    const root = document.getElementById("view-study");
    const hasMatchingCheckpoint = studyState.currentActivityState?.activityId === activity.activityId;
    const savedSnapshot = hasMatchingCheckpoint ? studyState.currentActivityState.unitConversion : null;
    let attempts = [...(savedSnapshot?.attempts || [])];
    const saveUnitSnapshot = snapshot => {
      const checkpoint = checkpointStudyCommand({
        activityId: activity.activityId,
        unitConversion: { ...snapshot, attempts }
      });
      if (checkpoint.success) studyState = checkpoint.state;
      persistStudyState();
    };
    renderUnitConversionView(root, exercise, {
      activityId: activity.activityId,
      initialSnapshot: savedSnapshot,
      onAttempt: attempt => {
        recordUnitConversionAttempt(attempt.skillId, attempt.success, { eventId: attempt.eventId });
        attempts.push(attempt);
        const checkpoint = checkpointStudyCommand({
          activityId: activity.activityId,
          unitConversion: { ...(studyState.currentActivityState?.unitConversion || {}), attempts }
        });
        if (checkpoint.success) studyState = checkpoint.state;
        persistStudyState();
      },
      onSnapshot: saveUnitSnapshot,
      onComplete: result => {
        const next = document.createElement("button");
        next.type = "button";
        next.className = "btn-generate-next";
        next.textContent = "Continue to next activity";
        next.addEventListener("click", () => studyCommands.dispatch("complete", {
          activityId: activity.activityId,
          status: "completed", details: { ...result, attempts: attempts.length }
        }));
        root.appendChild(next);
      }
    });
    studyActivePanel = "view-study";
    setActivePanel("view-study");
    markCurrentStudyActivityPresented(activity.activityId);
    return;
  }

  if (activity.type === "mcq") {
    const banks = (await getSelectedMcqSets(studyState.plan.scope.mcqBankIds)).filter(bank =>
      bank && Array.isArray(bank.questions) && bank.questions.length > 0
    );
    if (!studyState || studyState.status !== "active" ||
        getCurrentStudyActivity(studyState)?.activityId !== activity.activityId) return;
    const selectedBank = banks.find(bank => bank.id === activity.bankId);
    const selectedQuestion = selectedBank?.questions?.find(question => String(question.id) === activity.questionId);
    if (!selectedQuestion) {
      throw new Error("The selected MCQ question is no longer available in its bank.");
    }
    const activityBanks = [{ ...selectedBank, questions: [selectedQuestion] }];
    studyActivePanel = "view-mcq";
    setActivePanel("view-mcq");
    const onComplete = result => {
      studyCommands.dispatch("complete", {
        activityId: activity.activityId,
        status: result.status === "skipped" ? "skipped" : "completed", details: result
      });
    };
    const savedSnapshot = studyState.currentActivityState?.activityId === activity.activityId
      ? studyState.currentActivityState.mcq
      : null;
    if (savedSnapshot) {
      // The snapshot proves this question was exposed before the interruption.
      markCurrentStudyActivityPresented(activity.activityId);
      try {
        restoreMcqStudyActivity(activityBanks, savedSnapshot, onComplete);
      } catch (error) {
        renderStudyActivityError(error, () => {
          const checkpoint = checkpointStudyCommand(null);
          if (checkpoint.success) studyState = checkpoint.state;
          persistStudyState();
          const started = startMcqActivityForLauncher(activityBanks, activity, onComplete, savedSnapshot.mcqMode);
          if (started) markCurrentStudyActivityPresented(activity.activityId);
        });
      }
    } else {
      const started = startMcqActivityForLauncher(activityBanks, activity, onComplete);
      if (started) markCurrentStudyActivityPresented(activity.activityId);
      else throw new Error("The selected MCQ question could not be started.");
    }
    return;
  }

  const topics = await loadTopics([activity.topicId]);
  if (!studyState || studyState.status !== "active" ||
      getCurrentStudyActivity(studyState)?.activityId !== activity.activityId) return;
  currentTopic = topics[0] || null;
  if (!currentTopic) {
    throw new Error("The selected topic is no longer available.");
  }
  const hasMatchingCheckpoint = studyState.currentActivityState?.activityId === activity.activityId;
  const problemStorageKey = studyProblemSessionStorageKey(activity);
  const hasPriorBundleActivity = Boolean(activity.bundleId) &&
    studyState.queue.slice(0, studyState.cursor).some(item => item.bundleId === activity.bundleId);
  const requiresBundleSnapshot = Boolean(activity.bundleId) &&
    (hasMatchingCheckpoint || hasPriorBundleActivity);
  // Per-activity keys are unique to the immutable queue item, so they are safe
  // to restore even when the last checkpoint did not persist. Bundle keys retain
  // their existing shared-scenario behavior.
  const shouldRestoreProblem = Boolean(activity.activityId) || Boolean(activity.bundleId);
  let restoredProblem = shouldRestoreProblem
    ? restoreProblemSession([currentTopic], [activity.topicId], undefined, problemStorageKey)
    : null;
  // Version-1 sessions saved before per-activity snapshot keys used the shared
  // Study key. Migrate only the currently checkpointed activity; never reuse
  // that legacy snapshot for a different queued activity.
  if (!restoredProblem && hasMatchingCheckpoint && !activity.bundleId) {
    restoredProblem = restoreProblemSession(
      [currentTopic], [activity.topicId], undefined, STUDY_PROBLEM_SESSION_STORAGE_KEY
    );
    if (restoredProblem) {
      saveProblemSession(currentTopic.id, restoredProblem.problem, undefined, problemStorageKey);
    }
  }
  if (requiresBundleSnapshot && !restoredProblem) {
    throw new Error("The linked scenario for this Study bundle could not be restored. The exercise was not regenerated.");
  }
  const generationSeed = [
    studyState.plan.seed,
    activity.round,
    activity.recipeIndex,
    activity.topicId,
    activity.type
  ].join(":");
  const structuredArtifact = !restoredProblem && activity.type === "problem"
    ? assessmentSessionController.generateStructuredProblem([currentTopic], generationSeed, 1)
    : null;
  const equationProblemArtifact = !restoredProblem && activity.type === "equation-selection"
    ? assessmentSessionController.generateProblem([currentTopic], generationSeed, 1)
    : null;
  const assessmentArtifact = structuredArtifact ?? equationProblemArtifact;
  if (restoredProblem) {
    currentProblem = restoredProblem.problem;
  } else {
    if (!assessmentArtifact) {
      throw new Error("The unified assessment engine could not generate a validated problem for this Study activity.");
    }
    currentTopic = assessmentArtifact.topic;
    currentProblem = assessmentArtifact.problem;
    saveProblemSession(currentTopic.id, currentProblem, undefined, problemStorageKey);
  }
  const checkpoint = checkpointStudyCommand({
    activityId: activity.activityId,
    topicId: currentTopic.id,
    hasProblemSnapshot: true,
    selectedEquationIds: hasMatchingCheckpoint
      ? (studyState.currentActivityState?.selectedEquationIds || [])
      : []
  });
  if (checkpoint.success) studyState = checkpoint.state;
  persistStudyState();

  if (activity.type === "problem") {
    studyActivePanel = "view-problem";
    setActivePanel("view-problem");
    renderCurrentProblem();
    updateProblemContinueButton();
    markCurrentStudyActivityPresented(activity.activityId);
    return;
  }

  const exercise = buildEquationSelectionExercise(currentProblem);
  const root = document.getElementById("view-study");
  renderEquationSelectionView(root, exercise, {
    activityId: activity.activityId,
    initialSelectedEquationIds: hasMatchingCheckpoint
      ? (studyState.currentActivityState?.selectedEquationIds || [])
      : [],
    onSnapshot: selectedEquationIds => {
      const checkpoint = checkpointStudyCommand({
        activityId: activity.activityId,
        topicId: currentTopic.id,
        hasProblemSnapshot: true,
        selectedEquationIds
      });
      if (checkpoint.success) studyState = checkpoint.state;
      persistStudyState();
    },
    onAttempt: ({ masteryId, success, eventId, diagnostic }) => {
      recordEquationSelectionAttempt(masteryId, success, {
        eventId,
        diagnostic: diagnostic?.code ? diagnostic : null
      });
    },
    onComplete: () => {
      const next = document.createElement("button");
      next.type = "button";
      next.className = "btn-generate-next";
      next.textContent = "Continue to next activity";
      next.addEventListener("click", () => studyCommands.dispatch("complete", {
        activityId: activity.activityId, status: "completed"
      }));
      root.appendChild(next);
    }
  });
  studyActivePanel = "view-study";
  setActivePanel("view-study");
  markCurrentStudyActivityPresented(activity.activityId);
}

async function getMcqSetById(id) {
  if (hasMcqSet(id)) {
    const [set] = await loadMcqSets([id]);
    return set || null;
  }
  if (customMcqManifests.some(manifest => manifest.id === id)) {
    return await loadCustomSet(id);
  }
  return null;
}

async function getSelectedMcqSets(ids = selectedMcqIds) {
  const repoIds = ids.filter(hasMcqSet);
  const customIds = ids.filter(id => customMcqManifests.some(m => m.id === id));
  const [repoSets, customSets] = await Promise.all([
    loadMcqSets(repoIds),
    Promise.all(customIds.map(loadCustomSet))
  ]);
  return [...repoSets, ...customSets.filter(Boolean)];
}

function startMcqActivityForLauncher(banks, activity, onComplete, savedMode = null) {
  const totalQuestions = banks.reduce((sum, bank) => sum + (bank.questions?.length || 0), 0);
  if (totalQuestions < 1) return false;
  const requestedCount = Math.max(1, Math.min(
    totalQuestions,
    Math.trunc(Number(activity.blockSize) || Number(studyMcqSettings.questionCount) || 1)
  ));
  const launchMode = savedMode === "exam" ? "test"
    : savedMode === "study" ? "study"
      : studyLaunchMode;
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

function clearSelectionPrompt() {
  document.getElementById("selection-prompt")?.remove();
  document.getElementById("view-problem")?.classList.remove("is-empty");
}

function renderSelectionPrompt() {
  const view = document.getElementById("view-problem");
  if (!view) return;

  document.getElementById("selection-prompt")?.remove();
  const wrap = document.createElement("div");
  wrap.id = "selection-prompt";
  wrap.className = "selection-prompt";

  const heading = document.createElement("h2");
  heading.textContent = "No topics in review set";

  const body = document.createElement("p");
  body.textContent =
    "Open the checklist and tick every topic you want to review. Problems are " +
    "drawn from the whole set and target your weakest equations first — " +
    "ideal for board exam prep. Your selection is remembered between sessions.";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Choose topics & view mastery";
  btn.addEventListener("click", openCurriculumSelector);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.prepend(wrap);
}

function renderTopicBadge(topic) {
  const view = document.getElementById("view-problem");
  if (!view) return;

  const header = view.querySelector(".problem-header");
  if (!header) return;
  let badge = document.getElementById("topic-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "topic-badge";
    badge.className = "topic-badge";
  }
  badge.setAttribute("aria-label", "Current problem topic");
  badge.title = "Current problem topic";
  if (badge.parentElement !== header) header.prepend(badge);

  const categoryPath = Array.isArray(topic.categoryPath) && topic.categoryPath.length
    ? topic.categoryPath
    : (topic.category ? [topic.category] : []);
  badge.textContent = categoryPath.length
    ? `${topic.subject} · ${categoryPath.join(" · ")}: ${topic.title}`
    : `${topic.subject}: ${topic.title}`;
}

function renderCurrentProblem() {
  if (!currentTopic || !currentProblem) return;
  const nextButton = document.getElementById("btn-generate-next");
  if (nextButton && studyCurrentActivity?.type === "problem") {
    nextButton.dataset.studyActivityId = studyCurrentActivity.activityId;
  }
  const structuredQuestion = currentProblem.assessmentQuestion;
  const problemView = document.getElementById("view-problem");
  if (problemView && structuredQuestion?.kind === "structured-multi-step") {
    renderStructuredAssessmentView(problemView, structuredQuestion);
  } else {
    renderProblemView(
      currentProblem,
      currentProblem.solverRelations || currentTopic.solverRelations,
      currentTopic.id,
      currentProblem.equations || currentTopic.equations,
      currentTopic.applicationReference || null
    );
  }
  renderTopicBadge(currentTopic);
}

function renderMcqEmptyPrompt() {
  const view = document.getElementById("view-mcq");
  if (!view) return;
  view.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.id = "mcq-selection-prompt";
  wrap.className = "selection-prompt";

  const heading = document.createElement("h2");
  heading.textContent = "No question banks selected";

  const body = document.createElement("p");
  body.textContent =
    "Open the shared curriculum hierarchy to select one or more available question banks.";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Choose question banks";
  btn.addEventListener("click", openCurriculumSelector);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.appendChild(wrap);
}

const assessmentSessionController = createAssessmentSessionController({
  getTopics: getSelectedTopics,
  getMastery: masteryFor(null),
  getTopicMastery: topicMasteryDetailsFor,
  topicManifest: TOPIC_MANIFEST,
  getMaterialManifest: () => selectionMaterialManifest,
  mcq: {
    eventName: MCQ_STUDY_STATE_CHANGED_EVENT,
    renderMcqSets,
    startMcqStudyActivity,
    getMcqStudySnapshot,
    restoreMcqStudyActivity
  }
});

async function refreshMcqMode() {
  if (assessmentSessionController.isActive()) return;
  const sets = await getSelectedMcqSets();
  const view = document.getElementById("view-mcq");
  if (!view) return;
  if (assessmentSessionController.restoreMcqSession(sets)) {
    refreshMcqMasteryProjection(sets);
    return;
  }
  if (sets.length === 0) {
    renderMcqEmptyPrompt();
  } else {
    view.classList.remove("is-empty");
    renderMcqSets(sets);
  }
  assessmentSessionController.mountMcqLauncher(sets);
  refreshMcqMasteryProjection(sets);
}

function loadMcqMasteryProjection() {
  liveMcqMastery.clear();
  for (const summary of getMcqManifestReviewSummary(getAllMcqManifests())) {
    liveMcqMastery.set(summary.id, summary);
  }
}

function refreshMcqMasteryProjection() {
  loadMcqMasteryProjection();
  refreshCurriculumSelector();
}

function applyAppMode() {
  appMode = "study";
  const viewCarousel = document.getElementById("view-carousel");
  viewCarousel?.classList.remove("active");
  document.getElementById("study-activity-selector")?.removeAttribute("hidden");
  document.getElementById("sidebar-scope-toggle-bar")?.remove();
  const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
  if (sidebarTitle) sidebarTitle.textContent = "Topics & Mastery";
  setSidebarNavSelection("study");
  if (studyState?.status === "active" && studyCurrentActivity && studyActivePanel) {
    setActivePanel(studyActivePanel);
    renderStudySessionBar();
  } else {
    renderStudyHome();
  }
  refreshCurriculumSelector();
}

document.addEventListener("DOMContentLoaded", async () => {
  hydrateOcticons(document);
  markAppPerformance("app-init-start");
  initializeThemeController();
  if (masteryModelHasFullInventory) configureMasteryModel(equationManifest);
  loadMastery();
  const savedStudy = loadStudySession();
  if (savedStudy.success && ["paused", "ended"].includes(savedStudy.state.status)) studyState = savedStudy.state;
  customMcqManifests = await listCustomManifests();
  loadMcqMasteryProjection();
  markAppPerformance("custom-mcq-manifests-ready");
  initSidebarView();
  initWorkspaceNavigation();
  document.addEventListener("bsme:sidebar-opened", () => {
    ensureEquationManifest().catch(error => {
      console.error("Could not load equation mastery inventory:", error);
    });
  });
  updateStudyActivitySelector();
  initTopicMasteryTree(getCurriculumTreeOptions({
    initialExpandedNodeIds: ["subject:Machine Design", "subject:PIPE-CNS"]
  }));
  markAppPerformance("topic-tree-initialized");
  setupHeaderActions();

  document.addEventListener(PROBLEM_SESSION_CHANGED_EVENT, event => {
    if (appMode === "problems" && currentTopic && currentProblem) {
      event.detail.persisted = saveProblemSession(currentTopic.id, currentProblem);
    } else if (appMode === "study" && studyCurrentActivity &&
        ["problem", "equation-selection"].includes(studyCurrentActivity.type) && currentTopic && currentProblem) {
      event.detail.persisted = saveProblemSession(
        currentTopic.id, currentProblem, undefined, studyProblemSessionStorageKey(studyCurrentActivity)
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

  const btnBack = document.getElementById("btn-back-to-problem");
  if (btnBack) {
    btnBack.addEventListener("click", () => {
      document.getElementById("view-carousel")?.classList.remove("active");
      document.getElementById("view-problem")?.classList.add("active");
    });
  }

  applyAppMode();
  markAppPerformance("app-ready");
  document.dispatchEvent(new Event("bsme:app-ready"));
});


async function onCurriculumSelectionChange(selection = {}) {
  const nextTopicIds = [...new Set(selection.topicIds || [])].filter(hasTopic);
  const knownMcqIds = new Set(getAllMcqManifests().map(entry => entry.id));
  const nextMcqIds = [...new Set(selection.mcqIds || [])].filter(id => knownMcqIds.has(id));
  const topicsChanged = nextTopicIds.join("\\0") !== selectedTopicIds.join("\\0");
  const mcqsChanged = nextMcqIds.join("\\0") !== selectedMcqIds.join("\\0");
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
    clearProblemSession();
    renderSelectionPrompt();
    return;
  }
  if (!currentTopic || !selectedTopicIds.includes(currentTopic.id)) {
    await generateNewProblem();
  } else {
    await getSelectedTopics();
  }
}

function setupHeaderActions() {
  const status = document.getElementById("mastery-transfer-status");
  const announce = (message, kind = "info") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind;
  };

  const exportBtn = document.getElementById("btn-export");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      try {
        const blob = new Blob([exportMasteryJSON()], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `bsme-mastery-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        announce("Mastery data exported. Keep the JSON file somewhere safe to transfer it to another device.", "success");
      } catch (error) {
        announce(`Export failed: ${error.message}`, "error");
      }
    });
  }

  const importBtn = document.getElementById("btn-import");
  const fileInput = document.getElementById("mastery-file-input");
  const dialog = document.getElementById("mastery-import-dialog");
  const summary = document.getElementById("mastery-import-summary");
  const mergeBtn = document.getElementById("btn-confirm-mastery-merge");
  const cancelBtn = document.getElementById("btn-cancel-mastery-merge");
  let pendingPayload = null;

  const closeImportDialog = () => {
    pendingPayload = null;
    if (dialog?.open) dialog.close();
    if (fileInput) fileInput.value = "";
  };

  if (importBtn && fileInput && dialog && summary && mergeBtn && cancelBtn) {
    importBtn.addEventListener("click", () => fileInput.click());
    cancelBtn.addEventListener("click", closeImportDialog);
    dialog.addEventListener("click", event => {
      if (event.target === dialog) closeImportDialog();
    });
    dialog.addEventListener("close", () => {
      pendingPayload = null;
      fileInput.value = "";
    });

    mergeBtn.addEventListener("click", async () => {
      if (!pendingPayload) return;
      mergeBtn.disabled = true;
      try {
        const result = importMasteryJSON(pendingPayload);
        if (!result.success) {
          announce(`Import failed: ${result.reason}`, "error");
          closeImportDialog();
          return;
        }
        closeImportDialog();
        announce("Progress merged. Existing local progress was preserved; repeated imports of the same file will not add it again.", "success");
        refreshCurriculumSelector();
        if (appMode === "mcq") {
          const sets = await getSelectedMcqSets();
          refreshMcqMasteryProjection(sets);
        }
        document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      } catch (error) {
        announce(`Import failed: ${error.message}`, "error");
        closeImportDialog();
      } finally {
        mergeBtn.disabled = false;
      }
    });

    fileInput.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        announce("This file is larger than the 10 MB import limit.", "error");
        fileInput.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        announce("The selected file could not be read. Try exporting it again.", "error");
        fileInput.value = "";
      };
      reader.onload = () => {
        const payload = String(reader.result || "");
        const parsed = parseMasteryPayload(payload);
        if (!parsed.success) {
          announce(`This file could not be imported: ${parsed.reason}`, "error");
          fileInput.value = "";
          return;
        }
        pendingPayload = payload;
        const formulaCount = parsed.version === 4
          ? Object.keys(parsed.newState).length
          : Object.values(parsed.masteryReplicas).reduce((sum, shard) => sum + Object.keys(shard.records || {}).length, 0);
        const mcqCount = parsed.version === 4
          ? Object.keys(parsed.mcqMastery || {}).length
          : Object.values(parsed.mcqReplicas).reduce((sum, shard) => sum + Object.keys(shard.questions || {}).length, 0);
        const factorFlagCount = parsed.unitConversionFlags
          ? Object.values(parsed.unitConversionFlags.flags || {}).filter(flag => flag.active).length
          : 0;
        summary.textContent = `${file.name} · ${formulaCount} formula mastery records · ${mcqCount} MCQ records · ${factorFlagCount} flagged conversion factors. Your current progress will be kept and merged with this file.`;
        dialog.showModal();
        mergeBtn.focus();
      };
      reader.readAsText(file);
    });
  }



  const nextBtn = document.getElementById("btn-generate-next");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (appMode === "study" && studyCurrentActivity?.type === "problem") {
        if (!nextBtn.disabled) studyCommands.dispatch("complete", {
          activityId: nextBtn.dataset.studyActivityId,
          status: "completed"
        });
      } else {
        generateNewProblem();
      }
    });
  }
}

async function restoreOrGenerateProblem() {
  if (selectedTopicIds.length === 0) {
    await generateNewProblem();
    return;
  }

  const seq = ++selectionSeq;
  const pool = await getSelectedTopics();
  if (seq !== selectionSeq) return;

  const restored = restoreProblemSession(pool, selectedTopicIds);
  if (!restored) {
    clearProblemSession();
    await generateNewProblem();
    return;
  }

  currentTopic = restored.topic;
  currentProblem = restored.problem;
  clearSelectionPrompt();
  renderCurrentProblem(pool);
}

async function generateNewProblem() {
  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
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
    clearProblemSession();
    renderSelectionPrompt();
    openDropdown();
    return;
  }

  clearSelectionPrompt();
  const seed = `problem-${Date.now().toString(36)}-${Math.floor(Math.random() * 0xffffffff).toString(36)}`;
  const artifact = assessmentSessionController.generateStructuredProblem(pool, seed, 2)
    ?? assessmentSessionController.generateProblem(pool, seed, 2);
  if (!artifact) {
    console.warn("Unified assessment engine rejected all generated problem candidates.");
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
    renderSelectionPrompt();
    return;
  }
  const selection = {
    topic: artifact.topic,
    problem: artifact.problem,
    generationMode: artifact.generationMode
  };
  currentTopic = selection.topic;
  currentProblem = selection.problem;
  saveProblemSession(selection.topic.id, currentProblem);
  renderCurrentProblem(pool);
}