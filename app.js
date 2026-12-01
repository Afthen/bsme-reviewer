/**
 * app.js
 * Application Lifecycle & Multi-Tier Topic Orchestrator.
 */

import { TOPIC_MANIFEST, TOPIC_EQUATION_MANIFEST, loadEquationManifest, hasTopic, loadTopic, loadTopics } from "./src/topics/index.js";
import { MCQ_MANIFEST, hasMcqSet, loadMcqSets } from "./src/mcq/index.js";
import {
  listCustomManifests, loadCustomSet, saveCustomSetFromFile, deleteCustomSet
} from "./src/mcq/custom_store.js";
import { getSetsReviewSummary } from "./src/mcq/engine.js";
import { generateProblem } from "./src/core/problem_gen.js";
import { setupTreeDropdown } from "./src/ui/tree_dropdown.js";
import { pickWeakestTopic } from "./src/core/topic_mix.js";
import {
  loadMastery, configureMasteryModel, configureMasteryPool,
  buildEquationMaterialProjection, getDecayedMastery, getMasteryDetails,
  exportMasteryJSON, importMasteryJSON, parseMasteryPayload, recordEquationSelectionAttempt, recordUnitConversionAttempt
} from "./src/mastery/index.js";
import { renderProblemView, PROBLEM_SESSION_CHANGED_EVENT } from "./src/ui/problem_view.js";
import {
  saveProblemSession, restoreProblemSession, clearProblemSession, STUDY_PROBLEM_SESSION_STORAGE_KEY
} from "./src/core/problem_session.js";
import { renderMcqSets, getCurrentMcqSetId, startMcqStudyActivity, cancelMcqStudyActivity, getMcqStudySnapshot, restoreMcqStudyActivity, MCQ_STUDY_STATE_CHANGED_EVENT } from "./src/ui/mcq_view.js";
import { initSidebarView } from "./src/ui/sidebar_view.js";
import { updateMcqMasterySidebar } from "./src/ui/mcq_mastery_sidebar.js";
import { MASTERY_CHANGED_EVENT } from "./src/ui/mastery_events.js";
import {
  createStudyPlan, materializeStudyQueue, createStudySessionState,
  getCurrentStudyActivity, completeStudyActivity, finishStudySession,
  checkpointStudyActivity, loadStudySession, resumeStudySession, saveStudySession
} from "./src/core/study_session.js";
import { buildEquationSelectionExercise } from "./src/core/equation_path.js";
import { renderEquationSelectionView } from "./src/ui/equation_selection_view.js";
import { renderStudySetupView } from "./src/ui/study_setup_view.js";
import { renderStudyActivitySelector } from "./src/ui/study_activity_selector.js";
import { APP_MODES, loadAppMode, saveAppMode, loadStudySetupSelection, saveStudySetupSelection, loadStudyActivityTypes, saveStudyActivityTypes } from "./src/core/study_preferences.js";
import { generateUnitConversionExercise } from "./src/core/unit_conversion_activity.js";
import { renderUnitConversionView } from "./src/ui/unit_conversion_view.js";
import { initializeThemeController } from "./src/ui/theme_controller.js";
import {
  initTopicMasteryTree, updateTopicMasteryTree, openTopicMasteryTree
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
      updateTopicMasteryTree({
        manifest: TOPIC_MANIFEST,
        topics: equationManifest,
        selectedTopicIds,
        getMastery: equation => getMasteryDetails(equation)
      });
      markAppPerformance("equation-manifest-ready");
      markAppPerformance("topic-tree-ready");
      return equationManifest;
    }).finally(() => {
      equationManifestPromise = null;
    });
  }
  return equationManifestPromise;
}

function openTopicMasteryTreeWithEquations() {
  openTopicMasteryTree();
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

let appMode = loadAppMode();
let selectedTopicIds = loadSelectedTopicIds();
let selectedStudyActivityTypes = loadStudyActivityTypes();
let selectedMcqIds = loadSelectedMcqIds();
let customMcqManifests = [];
const liveMcqCounts = new Map();
let currentTopic = null;
let currentProblem = null;
let selectionSeq = 0;
let studyState = null;
let studyCurrentActivity = null;
let studyActivePanel = null;
let studySetupSelection = loadStudySetupSelection();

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

function setMcqSelected(id, on) {
  if (on) {
    if (!selectedMcqIds.includes(id)) selectedMcqIds.push(id);
  } else {
    selectedMcqIds = selectedMcqIds.filter(x => x !== id);
  }
  try {
    localStorage.setItem(SELECTED_MCQS_KEY, JSON.stringify(selectedMcqIds));
  } catch (_) {}
}

function getAllMcqManifests() {
  return [...MCQ_MANIFEST, ...customMcqManifests];
}

function setActivePanel(id) {
  document.querySelectorAll("main > .panel-view").forEach(view => view.classList.remove("active"));
  document.getElementById(id)?.classList.add("active");
}

function updateStudyActivitySelector() {
  const root = document.getElementById("study-activity-selector");
  if (!root) return;
  renderStudyActivitySelector(root, {
    selectedActivityTypes: selectedStudyActivityTypes,
    onSelectionChange: types => {
      const saved = saveStudyActivityTypes(types);
      if (saved.success) selectedStudyActivityTypes = saved.value;
      if (appMode === "study" && (!studyState || studyState.status !== "active")) renderStudySetup();
    }
  });
}

function renderStudySetup() {
  const root = document.getElementById("view-study");
  if (!root) return;
  renderStudySetupView(root, {
    topicCount: selectedTopicIds.length,
    selectedActivityTypes: selectedStudyActivityTypes,
    mcqBankCount: selectedMcqIds.length,
    initialRounds: studySetupSelection.rounds,
    resumeAvailable: studyState?.status === "paused",
    onResume: resumeStudySessionFromStorage,
    onStart: startStudySession,
    onSelectionChange: selection => {
      const saved = saveStudySetupSelection({ recipe: studySetupSelection.recipe, rounds: selection.rounds });
      if (saved.success) studySetupSelection = saved.value;
    }
  });
  studyActivePanel = "view-study";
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
    ? `Activity ${studyState.cursor + 1} / ${studyState.queue.length} · ${label}`
    : `Completed ${studyState.outcomes.length} activities`;
  bar.appendChild(left);

  if (current) {
    const skip = document.createElement("button");
    skip.type = "button";
    skip.className = "btn";
    skip.textContent = "Skip";
    skip.addEventListener("click", skipCurrentStudyActivity);
    const end = document.createElement("button");
    end.type = "button";
    end.className = "btn";
    end.textContent = "End session";
    end.addEventListener("click", endStudySessionEarly);
    bar.append(skip, end);
  }
}

function renderStudyActivityError(error, retry = renderCurrentStudyActivity) {
  const root = document.getElementById("view-study");
  if (!root) return;
  root.replaceChildren();
  root.classList.remove("study-setup", "equation-selection-activity", "unit-conversion-activity", "study-summary");
  root.classList.add("study-activity-error");
  const title = document.createElement("h2");
  title.textContent = "This activity could not be prepared";
  const message = document.createElement("p");
  message.textContent = error?.message || "An unexpected error occurred while preparing this activity.";
  const actions = document.createElement("div");
  actions.className = "study-activity-error-actions";
  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.className = "btn";
  retryButton.textContent = "Retry activity";
  retryButton.addEventListener("click", retry);
  const skipButton = document.createElement("button");
  skipButton.type = "button";
  skipButton.className = "btn";
  skipButton.textContent = "Skip activity";
  skipButton.addEventListener("click", () => completeCurrentStudyActivity("skipped", { reason: "activity-preparation-failed" }));
  actions.append(retryButton, skipButton);
  root.append(title, message, actions);
  studyActivePanel = "view-study";
  setActivePanel("view-study");
  renderStudySessionBar();
}

function persistStudyState() {
  if (studyState) saveStudySession(studyState);
}

function studyProblemSessionStorageKey(activity) {
  return activity?.bundleId
    ? `${STUDY_PROBLEM_SESSION_STORAGE_KEY}:${activity.bundleId}`
    : STUDY_PROBLEM_SESSION_STORAGE_KEY;
}

function clearStudyProblemSessions(session) {
  const keys = new Set([STUDY_PROBLEM_SESSION_STORAGE_KEY]);
  for (const activity of session?.queue || []) {
    if (activity?.bundleId) keys.add(studyProblemSessionStorageKey(activity));
  }
  for (const key of keys) clearProblemSession(undefined, key);
}

function resumeStudySessionFromStorage() {
  if (!studyState || studyState.status !== "paused") return;
  const transition = resumeStudySession(studyState);
  if (!transition.success) return;
  studyState = transition.state;
  persistStudyState();
  renderCurrentStudyActivity();
}

async function startStudySession(selection) {
  // Starting a new plan abandons any old session-owned problem snapshots.
  clearStudyProblemSessions(studyState);
  const savedSelection = saveStudySetupSelection({ recipe: studySetupSelection.recipe, rounds: selection.rounds });
  if (savedSelection.success) studySetupSelection = savedSelection.value;
  const sessionId = `study-${Date.now().toString(36)}`;
  try {
    const plan = createStudyPlan({
      sessionId,
      topicIds: selectedTopicIds,
      mcqBankIds: selectedMcqIds,
      recipe: (() => {
        const types = [...selection.activityTypes];
        const hasScenarioPair = types.includes("equation-selection") && types.includes("problem");
        if (!hasScenarioPair) return types.map(type => ({ type, ...(type === "mcq" ? { blockSize: 5 } : {}) }));
        const firstPairIndex = Math.min(types.indexOf("equation-selection"), types.indexOf("problem"));
        const withoutPair = types.filter(type => !["equation-selection", "problem"].includes(type));
        const beforePair = types.slice(0, firstPairIndex).filter(type => !["equation-selection", "problem"].includes(type));
        const afterPair = types.slice(firstPairIndex).filter(type => !["equation-selection", "problem"].includes(type));
        const pair = [
          { type: "equation-selection", bundle: "scenario", bundleRole: "choose", sequenceGroup: "scenario" },
          { type: "problem", bundle: "scenario", bundleRole: "apply", sequenceGroup: "scenario" }
        ];
        return [
          ...beforePair.map(type => ({ type, ...(type === "mcq" ? { blockSize: 5 } : {}) })),
          ...pair,
          ...afterPair.filter(type => !["equation-selection", "problem"].includes(type)).map(type => ({ type }))
        ];
      })(),
      rounds: selection.rounds,
      seed: sessionId
    });
    const queue = materializeStudyQueue(plan);
    studyState = createStudySessionState(plan, queue);
    studyCurrentActivity = null;
    persistStudyState();
    await renderCurrentStudyActivity();
  } catch (error) {
    renderStudyActivityError(error, renderStudySetup);
  }
}

function skipCurrentStudyActivity() {
  const current = getCurrentStudyActivity(studyState);
  if (!current) return;
  const details = current.type === "unit-conversion"
    ? { attempts: studyState.currentActivityState?.unitConversion?.attempts?.length || 0 }
    : {};
  completeCurrentStudyActivity("skipped", details);
}

function completeCurrentStudyActivity(status = "completed", details = {}) {
  const current = getCurrentStudyActivity(studyState);
  if (!current) return;
  if (current.type === "mcq") cancelMcqStudyActivity();
  const transition = completeStudyActivity(studyState, {
    activityId: current.activityId,
    type: current.type,
    status,
    ...details
  });
  if (!transition.success) return;
  studyState = transition.state;
  studyCurrentActivity = null;
  if (studyState.status === "ended") clearStudyProblemSessions(studyState);
  persistStudyState();
  if (studyState.status === "ended") renderStudySummary();
  else renderCurrentStudyActivity();
}

function endStudySessionEarly() {
  if (!studyState) return;
  if (getCurrentStudyActivity(studyState)?.type === "mcq") cancelMcqStudyActivity();
  const transition = finishStudySession(studyState);
  if (!transition.success) return;
  studyState = transition.state;
  studyCurrentActivity = null;
  clearStudyProblemSessions(studyState);
  persistStudyState();
  renderStudySummary();
}

function renderStudySummary() {
  const root = document.getElementById("view-study");
  if (!root || !studyState) return;
  root.replaceChildren();
  root.classList.remove("study-setup", "equation-selection-activity", "unit-conversion-activity");
  root.classList.add("study-summary");
  const completed = studyState.outcomes.filter(outcome => outcome.status === "completed").length;
  const skipped = studyState.outcomes.filter(outcome => outcome.status === "skipped").length;
  const heading = document.createElement("h1");
  heading.textContent = "Study session complete";
  const summary = document.createElement("p");
  summary.textContent = `${completed} activities completed · ${skipped} skipped · ${studyState.outcomes.length} of ${studyState.queue.length} attempted`;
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
  const again = document.createElement("button");
  again.type = "button";
  again.className = "btn-generate-next";
  again.textContent = "Build another session";
  again.addEventListener("click", () => {
    studyState = null;
    studyCurrentActivity = null;
    const bar = document.getElementById("study-session-bar");
    if (bar) { bar.hidden = true; bar.replaceChildren(); }
    renderStudySetup();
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
  const activity = getCurrentStudyActivity(studyState);
  if (!activity) {
    renderStudySummary();
    return;
  }
  studyCurrentActivity = activity;
  renderStudySessionBar();

  if (activity.type === "unit-conversion") {
    const exercise = generateUnitConversionExercise({ seed: activity.activityId });
    const root = document.getElementById("view-study");
    const hasMatchingCheckpoint = studyState.currentActivityState?.activityId === activity.activityId;
    const savedSnapshot = hasMatchingCheckpoint ? studyState.currentActivityState.unitConversion : null;
    let attempts = [...(savedSnapshot?.attempts || [])];
    const saveUnitSnapshot = snapshot => {
      const checkpoint = checkpointStudyActivity(studyState, {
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
        const checkpoint = checkpointStudyActivity(studyState, {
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
        next.addEventListener("click", () => completeCurrentStudyActivity("completed", {
          ...result,
          attempts: attempts.length
        }));
        root.appendChild(next);
      }
    });
    studyActivePanel = "view-study";
    setActivePanel("view-study");
    return;
  }

  if (activity.type === "mcq") {
    const bank = await getMcqSetById(activity.bankId);
    if (!bank || !Array.isArray(bank.questions) || bank.questions.length === 0) {
      completeCurrentStudyActivity("skipped", { reason: "missing-or-empty-mcq-bank" });
      return;
    }
    studyActivePanel = "view-mcq";
    setActivePanel("view-mcq");
    const onComplete = result => {
      completeCurrentStudyActivity(result.status === "skipped" ? "skipped" : "completed", result);
    };
    const savedSnapshot = studyState.currentActivityState?.activityId === activity.activityId
      ? studyState.currentActivityState.mcq
      : null;
    if (savedSnapshot) {
      try {
        restoreMcqStudyActivity([bank], savedSnapshot, onComplete);
      } catch (error) {
        renderStudyActivityError(error, () => {
          const checkpoint = checkpointStudyActivity(studyState, null);
          if (checkpoint.success) studyState = checkpoint.state;
          persistStudyState();
          startMcqStudyActivity([bank], activity.blockSize, onComplete);
        });
      }
    } else startMcqStudyActivity([bank], activity.blockSize, onComplete);
    return;
  }

  const topics = await loadTopics([activity.topicId]);
  currentTopic = topics[0] || null;
  if (!currentTopic) {
    completeCurrentStudyActivity("skipped", { reason: "missing-topic" });
    return;
  }
  const hasMatchingCheckpoint = studyState.currentActivityState?.activityId === activity.activityId;
  const problemStorageKey = studyProblemSessionStorageKey(activity);
  const hasPriorBundleActivity = Boolean(activity.bundleId) &&
    studyState.queue.slice(0, studyState.cursor).some(item => item.bundleId === activity.bundleId);
  const requiresBundleSnapshot = Boolean(activity.bundleId) &&
    (hasMatchingCheckpoint || hasPriorBundleActivity);
  const shouldRestoreProblem = hasMatchingCheckpoint || Boolean(activity.bundleId);
  const restoredProblem = shouldRestoreProblem
    ? restoreProblemSession([currentTopic], [activity.topicId], undefined, problemStorageKey)
    : null;
  if (requiresBundleSnapshot && !restoredProblem) {
    renderStudyActivityError(new Error(
      "The linked scenario for this Study bundle could not be restored. The exercise was not regenerated."
    ));
    return;
  }
  try {
    currentProblem = restoredProblem?.problem || generateProblem(currentTopic, masteryFor(currentTopic), {
      generationProfile: studyState.plan.generationProfile
    });
  } catch (error) {
    renderStudyActivityError(error);
    return;
  }
  if (!restoredProblem) {
    saveProblemSession(currentTopic.id, currentProblem, undefined, problemStorageKey);
  }
  const checkpoint = checkpointStudyActivity(studyState, {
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
      const checkpoint = checkpointStudyActivity(studyState, {
        activityId: activity.activityId,
        topicId: currentTopic.id,
        hasProblemSnapshot: true,
        selectedEquationIds
      });
      if (checkpoint.success) studyState = checkpoint.state;
      persistStudyState();
    },
    onAttempt: ({ masteryId, success, eventId }) => {
      recordEquationSelectionAttempt(masteryId, success, { eventId });
    },
    onComplete: () => {
      const next = document.createElement("button");
      next.type = "button";
      next.className = "btn-generate-next";
      next.textContent = "Continue to next activity";
      next.addEventListener("click", () => completeCurrentStudyActivity("completed"));
      root.appendChild(next);
    }
  });
  studyActivePanel = "view-study";
  setActivePanel("view-study");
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

async function getSelectedMcqSets() {
  const repoIds = selectedMcqIds.filter(hasMcqSet);
  const customIds = selectedMcqIds.filter(id => customMcqManifests.some(m => m.id === id));
  const [repoSets, customSets] = await Promise.all([
    loadMcqSets(repoIds),
    Promise.all(customIds.map(loadCustomSet))
  ]);
  return [...repoSets, ...customSets.filter(Boolean)];
}

function openDropdown() {
  document.getElementById("topic-dropdown-menu")?.classList.add("active");
  document.getElementById("topic-dropdown-toggle")?.classList.add("active");
}

function closeDropdown() {
  document.getElementById("topic-dropdown-menu")?.classList.remove("active");
  document.getElementById("topic-dropdown-toggle")?.classList.remove("active");
}

function initDropdownShell() {
  const container = document.getElementById("topic-dropdown-container");
  const toggleBtn = document.getElementById("topic-dropdown-toggle");
  const menu = document.getElementById("topic-dropdown-menu");
  if (!container || !toggleBtn || !menu) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("active");
    toggleBtn.classList.toggle("active", isOpen);
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-opens-dropdown]")) return;
    if (!container.contains(e.target)) {
      closeDropdown();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDropdown();
  });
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
  btn.addEventListener("click", openTopicMasteryTreeWithEquations);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.prepend(wrap);
}

function renderTopicBadge(topic) {
  const view = document.getElementById("view-problem");
  if (!view) return;

  let badge = document.getElementById("topic-badge");
  if (!badge) {
    badge = document.createElement("div");
    badge.id = "topic-badge";
    badge.className = "topic-badge";
    view.prepend(badge);
  }

  const categoryPath = Array.isArray(topic.categoryPath) && topic.categoryPath.length
    ? topic.categoryPath
    : (topic.category ? [topic.category] : []);
  badge.textContent = categoryPath.length
    ? `${topic.subject} · ${categoryPath.join(" · ")}: ${topic.title}`
    : `${topic.subject}: ${topic.title}`;
}

function renderCurrentProblem() {
  if (!currentTopic || !currentProblem) return;
  renderProblemView(
    currentProblem,
    currentProblem.solverRelations || currentTopic.solverRelations,
    currentTopic.id,
    currentProblem.equations || currentTopic.equations
  );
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
  heading.textContent = "No quiz sets selected";

  const body = document.createElement("p");
  body.textContent =
    "Open the set checklist to tick curated quiz banks or upload your own .json / .zip reviewer.";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = "Choose quiz sets";
  btn.dataset.opensDropdown = "1";
  btn.addEventListener("click", openDropdown);

  wrap.append(heading, body, btn);
  view.classList.add("is-empty");
  view.appendChild(wrap);
}

async function refreshMcqMode() {
  const sets = await getSelectedMcqSets();
  for (const s of sets) {
    const qCount = s.questions?.length ?? s.count ?? 0;
    liveMcqCounts.set(s.id, qCount);
    const leaf = document.querySelector(`.topic-leaf[data-mcq-id="${s.id}"] .topic-leaf-title`);
    if (leaf) {
      leaf.textContent = `${s.title} (${qCount})`;
    }
  }
  const view = document.getElementById("view-mcq");
  if (!view) return;
  if (sets.length === 0) {
    renderMcqEmptyPrompt();
  } else {
    view.classList.remove("is-empty");
    renderMcqSets(sets);
  }
  updateMcqSidebar(sets);
}

function updateMcqSidebar(sets) {
  const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
  if (sidebarTitle) sidebarTitle.textContent = "Quiz Set Mastery";

  const summaries = new Map(
    getSetsReviewSummary(sets).map(summary => [summary.id, summary])
  );
  const allEntries = sets
    .map(s => {
      const summary = summaries.get(s.id) || {
        total: s.questions?.length ?? s.count ?? 0,
        seen: 0,
        mastery: 0
      };
      return {
        id: s.id,
        name: `${s.title} (${summary.seen}/${summary.total})`,
        mastery: {
          score: summary.mastery,
          hasAttempts: summary.seen > 0
        }
      };
    })
    .sort((a, b) => a.mastery.score - b.mastery.score);

  const activeId = getCurrentMcqSetId();
  const currentEntries = allEntries.filter(e => e.id === activeId);

  updateMcqMasterySidebar(
    currentEntries.length > 0 ? currentEntries : allEntries,
    allEntries,
    e => e.mastery,
    { currentLabel: "Current Set", allLabel: "All Selected" }
  );
}

function applyAppMode(mode) {
  if (!APP_MODES.includes(mode)) return;
  if (studyState?.status === "active" && appMode === "study" && mode !== "study") return;
  appMode = mode;
  saveAppMode(mode);

  document.querySelectorAll("#app-mode-switch .mode-switch-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  const viewStudy = document.getElementById("view-study");
  const viewProblem = document.getElementById("view-problem");
  const viewMcq = document.getElementById("view-mcq");
  const viewCarousel = document.getElementById("view-carousel");
  viewCarousel?.classList.remove("active");

  const topicDropdown = document.getElementById("topic-dropdown-container");
  if (topicDropdown) topicDropdown.style.display = mode === "problems" ? "none" : "";
  const studyActivitySelector = document.getElementById("study-activity-selector");
  if (studyActivitySelector) studyActivitySelector.hidden = mode !== "study";

  if (mode === "study") {
    updateStudyActivitySelector();
    setupMcqSelector();
    document.getElementById("sidebar-scope-toggle-bar")?.remove();
    const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
    if (sidebarTitle) sidebarTitle.textContent = "Topics & Mastery";
    if (studyState && studyState.status === "active" && studyCurrentActivity && studyActivePanel) {
      setActivePanel(studyActivePanel);
      renderStudySessionBar();
    } else {
      renderStudySetup();
    }
    updateTopicMasteryTree({ manifest: TOPIC_MANIFEST, topics: equationManifest, selectedTopicIds });
    return;
  }

  viewStudy?.classList.remove("active");
  if (mode === "mcq") {
    viewProblem?.classList.remove("active");
    viewMcq?.classList.add("active");
    setupMcqSelector();
    refreshMcqMode();
  } else {
    viewMcq?.classList.remove("active");
    viewProblem?.classList.add("active");
    document.getElementById("study-session-bar")?.setAttribute("hidden", "");
    document.getElementById("sidebar-scope-toggle-bar")?.remove();
    const sidebarTitle = document.querySelector("#sidebar-drawer .sidebar-title");
    if (sidebarTitle) sidebarTitle.textContent = "Topics & Mastery";
    updateTopicMasteryTree({ manifest: TOPIC_MANIFEST, topics: equationManifest, selectedTopicIds });
    restoreOrGenerateProblem();
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  markAppPerformance("app-init-start");
  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) initializeThemeController({ button: themeToggle });
  if (masteryModelHasFullInventory) configureMasteryModel(equationManifest);
  loadMastery();
  const savedStudy = loadStudySession();
  if (savedStudy.success && savedStudy.state.status === "paused") studyState = savedStudy.state;
  customMcqManifests = await listCustomManifests();
  markAppPerformance("custom-mcq-manifests-ready");
  initDropdownShell();
  initSidebarView([], () => 0, []);
  document.addEventListener("bsme:sidebar-opened", () => {
    ensureEquationManifest().catch(error => {
      console.error("Could not load equation mastery inventory:", error);
    });
  });
  updateStudyActivitySelector();
  initTopicMasteryTree({
    manifest: TOPIC_MANIFEST,
    topics: equationManifest,
    selectedTopicIds,
    initialExpandedNodeIds: ["subject:Powerplant Design"],
    getMastery: (relation, topic) => getMasteryDetails(relation, topic),
    onSelectionChange: onTopicSelectionChange
  });
  markAppPerformance("topic-tree-initialized");
  setupHeaderActions();

  document.querySelectorAll("#app-mode-switch .mode-switch-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.mode && btn.dataset.mode !== appMode) {
        applyAppMode(btn.dataset.mode);
      }
    });
  });

  document.addEventListener(PROBLEM_SESSION_CHANGED_EVENT, () => {
    if (appMode === "problems" && currentTopic && currentProblem) {
      saveProblemSession(currentTopic.id, currentProblem);
    } else if (appMode === "study" && studyCurrentActivity &&
        ["problem", "equation-selection"].includes(studyCurrentActivity.type) && currentTopic && currentProblem) {
      saveProblemSession(currentTopic.id, currentProblem, undefined, STUDY_PROBLEM_SESSION_STORAGE_KEY);
      const checkpoint = checkpointStudyActivity(studyState, {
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
    const checkpoint = checkpointStudyActivity(studyState, {
      activityId: studyCurrentActivity.activityId,
      mcq: snapshot
    });
    if (checkpoint.success) studyState = checkpoint.state;
    persistStudyState();
  });

  document.addEventListener(MASTERY_CHANGED_EVENT, async () => {
    if (appMode === "mcq") {
      const sets = await getSelectedMcqSets();
      updateMcqSidebar(sets);
    } else {
      updateTopicMasteryTree({
        manifest: TOPIC_MANIFEST,
        topics: equationManifest,
        selectedTopicIds,
        getMastery: (relation, topic) => getMasteryDetails(relation, topic)
      });
    }
  });

  const btnBack = document.getElementById("btn-back-to-problem");
  if (btnBack) {
    btnBack.addEventListener("click", () => {
      document.getElementById("view-carousel")?.classList.remove("active");
      document.getElementById("view-problem")?.classList.add("active");
    });
  }

  applyAppMode(appMode);
  markAppPerformance("app-ready");
  document.dispatchEvent(new Event("bsme:app-ready"));
});

async function onTopicSelectionChange(ids = []) {
  selectedTopicIds = [...new Set(ids)].filter(hasTopic);
  try {
    localStorage.setItem(SELECTED_TOPICS_KEY, JSON.stringify(selectedTopicIds));
  } catch (_) {}

  updateTopicMasteryTree({ selectedTopicIds });

  if (appMode === "study") {
    if (!studyState || studyState.status !== "active") renderStudySetup();
    return;
  }

  if (selectedTopicIds.length === 0) {
    selectionSeq++;
    currentTopic = null;
    currentProblem = null;
    clearProblemSession();
    renderSelectionPrompt();
    return;
  }

  // Keep the current problem stable while its topic remains selected, but
  // update the active material pool so subsequent work uses the new review set.
  if (!currentTopic || !selectedTopicIds.includes(currentTopic.id)) {
    await generateNewProblem();
  } else {
    await getSelectedTopics();
  }
}

function setupMcqSelector() {
  const manifests = getAllMcqManifests();
  setupTreeDropdown({
    items: manifests,
    defaultSubject: "General",
    pluralNoun: "quiz sets",
    dataAttr: "mcqId",
    isItemSelected: (id) => selectedMcqIds.includes(id),
    setItemSelected: setMcqSelected,
    getItemTitle: (m) => {
      const count = liveMcqCounts.get(m.id) ?? m.count;
      return `${m.title} (${count})`;
    },
    getToggleLabel: (selected) => {
      if (selected.length === 0) return "Select quiz sets…";
      if (selected.length === 1) return selected[0].title;
      return `${selected.length} quiz sets selected`;
    },
    renderLeafExtra: (m, leaf) => {
      if (m.isCustom) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "menu-mini-btn";
        del.textContent = "✕";
        del.style.marginLeft = "auto";
        del.addEventListener("click", async e => {
          e.preventDefault();
          e.stopPropagation();
          await deleteCustomSet(m.id);
          setMcqSelected(m.id, false);
          customMcqManifests = await listCustomManifests();
          setupMcqSelector();
          if (appMode === "study") {
            if (!studyState || studyState.status !== "active") renderStudySetup();
          } else refreshMcqMode();
        });
        leaf.appendChild(del);
      }
    },
    extraFooterButtons: [
      {
        text: "+ Add Quiz (.json / .zip)",
        onClick: (e) => {
          e.stopPropagation();
          document.getElementById("mcq-file-input")?.click();
        }
      }
    ],
    onCommit: async () => {
      if (appMode === "study") {
        if (!studyState || studyState.status !== "active") renderStudySetup();
      } else refreshMcqMode();
    }
  });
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
        updateTopicMasteryTree({
          manifest: TOPIC_MANIFEST,
          topics: equationManifest,
          selectedTopicIds,
          getMastery: (relation, topic) => getMasteryDetails(relation, topic)
        });
        if (appMode === "mcq") {
          const sets = await getSelectedMcqSets();
          updateMcqSidebar(sets);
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
        summary.textContent = `${file.name} · ${formulaCount} formula mastery records · ${mcqCount} MCQ records. Your current progress will be kept and merged with this file.`;
        dialog.showModal();
        mergeBtn.focus();
      };
      reader.readAsText(file);
    });
  }

  const mcqFileInput = document.getElementById("mcq-file-input");
  if (mcqFileInput) {
    mcqFileInput.addEventListener("change", async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const saved = await saveCustomSetFromFile(file);
        customMcqManifests = await listCustomManifests();
        setMcqSelected(saved.id, true);
        if (appMode === "mcq" || appMode === "study") {
          setupMcqSelector();
          if (appMode === "study") renderStudySetup();
          else refreshMcqMode();
        }
      } catch (err) {
        alert(`Could not load quiz file: ${err.message}`);
      } finally {
        mcqFileInput.value = "";
      }
    });
  }

  const nextBtn = document.getElementById("btn-generate-next");
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (appMode === "study" && studyCurrentActivity?.type === "problem") {
        if (!nextBtn.disabled) completeCurrentStudyActivity("completed");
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
    openTopicMasteryTreeWithEquations();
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
  const topic = pickWeakestTopic(pool, topicMasteryDetailsFor, TOPIC_MANIFEST, Math.random, selectionMaterialManifest) || pool[0];
  currentTopic = topic;
  currentProblem = generateProblem(topic, masteryFor(topic));
  saveProblemSession(topic.id, currentProblem);
  renderCurrentProblem(pool);
}