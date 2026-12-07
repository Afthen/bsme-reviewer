/**
 * src/ui/mcq_view.js
 * Multiple-Choice Quiz View:
 * - Setup Lobby: infinite-step pill rows (pooled in Study, per-set in Exam), calculator-style timer (0 = off)
 * - Study Mode: one question at a time, untimed, pause, and keyboard shortcuts
 * - Exam Mode: scrollable borderless-option sheet, click-to-unselect, unanswered guard, total timer, pause
 * - Summary View: score, time, Retry Missed, New Batch with pill picker, graded review
 */

import {
  selectBatch,
  buildSessionItems,
  recordQuestionAttempt,
  getQuestionMastery,
  getSetsReviewSummary,
  restoreSessionItems,
  shuffleArray
} from "../mcq/engine.js";
import { MASTERY_CHANGED_EVENT } from "./mastery_events.js";
import { createOcticon } from "./octicons.js";
import { createMcqTimer, formatClock } from "./mcq_timer.js";
import {
  configureStudyCommandDispatcher,
  dispatchStudyCommand
} from "../core/study_commands.js";
import { renderMcqSetupView, renderMcqBatchCountSection } from "./mcq_setup_view.js";
import { renderMcqStudyView } from "./mcq_study_view.js";
import { renderMcqExamView, renderMcqExamListDom } from "./mcq_exam_view.js";
import { renderMcqSummaryView } from "./mcq_summary_view.js";
import { typesetMcqMath } from "./mcq_math_typesetting.js";
import { renderMcqQuestionMedia } from "./mcq_question_media.js";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const DECADE_1_MULTS = [1, 1.5, 2, 2.5, 5, 7.5];
const DECADE_N_MULTS = [1, 1.25, 1.5, 2, 2.5, 5, 7.5];
export const MCQ_STUDY_STATE_CHANGED_EVENT = "bsme:study-mcq-state-changed";

let activeSets = [];
let sessionItems = [];
let phase = "setup"; // "setup" | "active" | "summary"
let mcqMode = "study"; // "study" | "exam"

// Batch counts
let studyBatchSize = 25;
let setCounts = {}; // setId -> number (for standalone Exam Mode)
let studyLauncherBatchSize = null; // exact pooled count chosen in the direct Study launcher
let examPooledBatchSize = null; // exact pooled count chosen in Study Launcher Test mode

// Only standalone Exam has an MCQ-owned timer. Study is always learner-paced.
let examTimerSeconds = 0;

// Pause is session workflow state; countdown/session-time state belongs to mcq_timer.
let isPaused = false;

let currentIndex = 0;
let answers = {}; // idx -> letter
let timedOutItems = new Set();
let examSubmitted = false;
let unansweredPromptOpen = false;
let keyHandlerBound = false;
let studyCompletionHandler = null;
let resumeTimerOnUnpause = false;

export function handleMcqAnswerCommand(payload) {
  return mcqMode === "exam"
    ? selectExamOption(payload.index ?? currentIndex, payload.letter)
    : selectStudyOption(payload.letter);
}

export function handleMcqSubmitCommand() {
  return submitExamSheet();
}

export function dispatchMcqCommand(command, payload) {
  return dispatchStudyCommand(command, payload);
}

// Standalone MCQ consumers receive the same command bus; app.js replaces this
// minimal handler set with the complete Study/Test handler set at startup.
configureStudyCommandDispatcher({
  answer: handleMcqAnswerCommand,
  submit: handleMcqSubmitCommand
});

const mcqTimer = createMcqTimer({
  getPhase: () => phase,
  getMode: () => mcqMode,
  getPaused: () => isPaused,
  setPaused: value => { isPaused = value; },
  getExamTimerSeconds: () => examTimerSeconds
});

function createMcqBreadcrumbs(labels) {
  const nav = document.createElement("nav");
  nav.className = "primer-breadcrumbs";
  nav.setAttribute("aria-label", "Breadcrumb");
  const list = document.createElement("ol");
  labels.forEach((label, index) => {
    const item = document.createElement("li");
    if (index === labels.length - 1) {
      item.textContent = label;
      item.setAttribute("aria-current", "page");
    } else {
      const link = document.createElement("a");
      link.href = index === 0 ? "#view-study" : "#view-mcq";
      link.textContent = label;
      item.appendChild(link);
    }
    list.appendChild(item);
  });
  nav.appendChild(list);
  return nav;
}

function typeset(el) {
  if (typeof window !== "undefined" && el) {
    typesetMcqMath(el, window.renderMathInElement);
  }
}

function getSetMax(setObj) {
  return setObj?.questions?.length || 0;
}

function getTotalAvailableQuestions() {
  return activeSets.reduce((sum, s) => sum + getSetMax(s), 0);
}

/**
 * Generates infinite clean step counts < max, plus max ("All"):
 * 5, 10, 15, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 750, 1000, ...
 */
function getBatchSteps(max) {
  if (max <= 0) return [];
  const steps = [];
  if (5 < max) steps.push(5);

  let power = 10;
  let decade = 1;
  while (power < max) {
    const mults = decade === 1 ? DECADE_1_MULTS : DECADE_N_MULTS;
    for (const m of mults) {
      const val = Math.round(m * power);
      if (val < max && !steps.includes(val)) {
        steps.push(val);
      }
    }
    power *= 10;
    decade++;
  }
  steps.push(max);
  return steps;
}

function snapToStep(val, max) {
  const steps = getBatchSteps(max);
  if (steps.length === 0) return 0;
  if (steps.includes(val)) return val;
  let best = steps[0];
  let bestDist = Math.abs(val - best);
  for (const s of steps) {
    const d = Math.abs(val - s);
    if (d < bestDist) {
      best = s;
      bestDist = d;
    }
  }
  return best;
}

function syncBatchCounts() {
  const totalAvail = getTotalAvailableQuestions();
  if (totalAvail > 0) {
    const target = studyBatchSize > 0 ? Math.min(studyBatchSize, totalAvail) : Math.min(25, totalAvail);
    studyBatchSize = snapToStep(target, totalAvail);
  } else {
    studyBatchSize = 0;
  }

  const next = {};
  for (const s of activeSets) {
    const max = getSetMax(s);
    if (max <= 0) {
      next[s.id] = 0;
      continue;
    }
    const prev = setCounts[s.id];
    const target = prev !== undefined ? Math.min(prev, max) : Math.min(25, max);
    next[s.id] = snapToStep(target, max);
  }
  setCounts = next;
}

function getSelectedQuestionCount() {
  if (mcqMode === "study") return studyLauncherBatchSize ?? studyBatchSize;
  if (examPooledBatchSize !== null) return examPooledBatchSize;
  return activeSets.reduce((sum, s) => sum + (setCounts[s.id] || 0), 0);
}

function isTimerEnabled() {
  return mcqTimer.isEnabled();
}

function stopTimer() {
  mcqTimer.stop();
}

function startCountdown(seconds, onExpire) {
  mcqTimer.startCountdown(seconds, onExpire);
}

function updateTimerDisplay() {
  mcqTimer.updateDisplay();
}

function setPauseButton(button, paused) {
  const label = document.createElement("span");
  label.textContent = paused ? "Resume" : "Pause";
  button.replaceChildren(createOcticon(paused ? "arrow-right" : "pause"), label);
  button.classList.toggle("active", paused);
  button.setAttribute("aria-label", label.textContent);
  button.setAttribute("aria-pressed", String(paused));
  button.title = label.textContent;
}

function togglePause() {
  const paused = mcqTimer.togglePause();
  const button = document.getElementById("mcq-pause-btn");
  if (button) setPauseButton(button, paused);
  document.getElementById("mcq-stage")?.classList.toggle("is-paused", paused);
  if (!paused && resumeTimerOnUnpause) {
    resumeTimerOnUnpause = false;
    if (mcqMode === "exam" && isTimerEnabled() && sessionItems.length > 0) {
      startCountdown(mcqTimer.getRemainingSeconds(), handleExamTimerExpire);
    }
  }
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
}

export function renderMcqSets(sets = []) {
  activeSets = sets;
  const view = document.getElementById("view-mcq");
  if (!view) return;

  if (!keyHandlerBound) {
    document.addEventListener("keydown", handleKeyDown);
    keyHandlerBound = true;
  }

  stopTimer();
  syncBatchCounts();
  phase = "setup";
  sessionItems = [];
  answers = {};
  timedOutItems = new Set();
  examSubmitted = false;
  studyLauncherBatchSize = null;
  examPooledBatchSize = null;
  studyCompletionHandler = null;
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
  renderMcqShell();
}

export function cancelMcqStudyActivity() {
  stopTimer();
  studyCompletionHandler = null;
  resumeTimerOnUnpause = false;
  phase = "setup";
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
}

export function getMcqStudySnapshot() {
  if (!studyCompletionHandler) return null;
  return {
    version: 1,
    phase,
    mcqMode,
    currentIndex,
    answers: { ...answers },
    timedOutItems: [...timedOutItems],
    studyBatchSize,
    studyLauncherBatchSize,
    examTimerSeconds,
    examPooledBatchSize,
    examSubmitted,
    result: phase === "summary" ? {
      correct: sessionItems.reduce((sum, item, index) => sum + (answers[index] === item.answer ? 1 : 0), 0),
      total: sessionItems.length,
      answered: Object.keys(answers).length,
      unanswered: Math.max(0, sessionItems.length - Object.keys(answers).length)
    } : null,
    remainingSeconds: mcqTimer.getRemainingSeconds(),
    elapsedSeconds: mcqTimer.getElapsedSeconds(),
    sessionItems: sessionItems.map(item => ({
      setId: item.setId,
      questionId: item.item?.id,
      displayedOptionIndices: [...(item.displayedOptionIndices || [])],
      sourceFingerprint: item.sourceFingerprint
    }))
  };
}

export function restoreMcqStudyActivity(sets, snapshot, onComplete) {
  if (!snapshot || snapshot.version !== 1 ||
      !["active", "summary"].includes(snapshot.phase) ||
      !Array.isArray(snapshot.sessionItems) || snapshot.sessionItems.length === 0) {
    throw new TypeError("Unsupported saved MCQ Study activity.");
  }
  const setById = new Map((Array.isArray(sets) ? sets : []).map(set => [set.id, set]));
  const packed = snapshot.sessionItems.map(projection => {
    const set = setById.get(projection.setId);
    const item = set?.questions?.find(question => question.id === projection.questionId);
    if (!set || !item) throw new Error("A saved MCQ question is no longer available in its selected bank.");
    return { setId: set.id, setTitle: set.title, baseUrl: set.baseUrl || null, item };
  });

  activeSets = Array.isArray(sets) ? sets : [];
  mcqMode = snapshot.mcqMode === "exam" ? "exam" : "study";
  sessionItems = restoreSessionItems(packed, snapshot.sessionItems);
  studyBatchSize = Math.max(1, Math.min(Math.trunc(Number(snapshot.studyBatchSize) || sessionItems.length), sessionItems.length));
  studyLauncherBatchSize = mcqMode === "study" &&
    Number.isSafeInteger(snapshot.studyLauncherBatchSize) && snapshot.studyLauncherBatchSize > 0
    ? Math.min(snapshot.studyLauncherBatchSize, getTotalAvailableQuestions())
    : null;
  // Ignore all legacy timer state in Study; only standalone Exam owns an MCQ timer.
  examTimerSeconds = mcqMode === "exam"
    ? Math.max(0, Math.min(359999, Math.floor(Number(snapshot.examTimerSeconds) || 0)))
    : 0;
  examPooledBatchSize = mcqMode === "exam" && Number.isSafeInteger(snapshot.examPooledBatchSize) && snapshot.examPooledBatchSize > 0
    ? Math.min(snapshot.examPooledBatchSize, getTotalAvailableQuestions())
    : null;
  currentIndex = Math.max(0, Math.min(Math.trunc(Number(snapshot.currentIndex) || 0), sessionItems.length - 1));
  answers = snapshot.answers && typeof snapshot.answers === "object" && !Array.isArray(snapshot.answers)
    ? { ...snapshot.answers }
    : {};
  timedOutItems = mcqMode === "exam"
    ? new Set(Array.isArray(snapshot.timedOutItems) ? snapshot.timedOutItems.filter(Number.isSafeInteger) : [])
    : new Set();
  examSubmitted = mcqMode === "exam" && snapshot.examSubmitted === true;
  unansweredPromptOpen = false;
  studyCompletionHandler = typeof onComplete === "function" ? onComplete : null;
  mcqTimer.setLocked(false);
  if (snapshot.phase === "summary") {
    phase = "summary";
    isPaused = false;
    resumeTimerOnUnpause = false;
  } else {
    // Interrupted Study work resumes by default. The learner can pause
    // immediately with the ordinary Pause control if they want to stop.
    phase = "active";
    isPaused = false;
    const savedRemaining = mcqMode === "exam" && Number.isFinite(snapshot.remainingSeconds)
      ? Math.max(0, snapshot.remainingSeconds)
      : examTimerSeconds;
    mcqTimer.setRemainingSeconds(savedRemaining);
    resumeTimerOnUnpause = false;
    // Legacy Study timeout locks are deliberately discarded during migration.
  }
  mcqTimer.beginSession();
  mcqTimer.setElapsedSeconds(snapshot.elapsedSeconds);
  renderMcqShell();
  if (phase === "active" && mcqMode === "exam" && isTimerEnabled()) {
    const remaining = mcqTimer.getRemainingSeconds();
    if (remaining > 0) startCountdown(remaining, handleExamTimerExpire);
    else {
      mcqTimer.setLocked(true);
      handleExamTimerExpire();
    }
  }
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
}

export function startMcqStudyActivity(sets, count, onComplete) {
  const nextSets = Array.isArray(sets) ? sets : [];
  const total = nextSets.reduce((sum, set) => sum + getSetMax(set), 0);
  if (total < 1) return false;

  activeSets = nextSets;
  mcqMode = "study";
  examTimerSeconds = 0;
  examPooledBatchSize = null;
  studyBatchSize = Math.max(1, Math.min(Math.trunc(Number(count) || 1), total));
  studyLauncherBatchSize = studyBatchSize;
  studyCompletionHandler = typeof onComplete === "function" ? onComplete : null;
  resumeTimerOnUnpause = false;
  syncBatchCounts();
  startNewMcqBatch();
  return true;
}

/** Launch the existing scrollable Exam renderer from the Study activity launcher. */
export function startMcqExamActivity(sets, count, totalTimerSeconds, onComplete) {
  const nextSets = Array.isArray(sets) ? sets : [];
  const total = nextSets.reduce((sum, set) => sum + getSetMax(set), 0);
  if (total < 1) return false;

  activeSets = nextSets;
  mcqMode = "exam";
  studyLauncherBatchSize = null;
  examPooledBatchSize = Math.max(1, Math.min(Math.trunc(Number(count) || 1), total));
  examTimerSeconds = Math.max(0, Math.min(359999, Math.floor(Number(totalTimerSeconds) || 0)));
  studyCompletionHandler = typeof onComplete === "function" ? onComplete : null;
  resumeTimerOnUnpause = false;
  syncBatchCounts();
  startNewMcqBatch();
  return true;
}

export function startNewMcqBatch(customItems = null) {
  const view = document.getElementById("view-mcq");
  if (!view) return;

  stopTimer();

  if (Array.isArray(customItems)) {
    sessionItems = customItems;
  } else {
    if (studyLauncherBatchSize === null && examPooledBatchSize === null) {
      syncBatchCounts();
    }
    let packed = [];
    if (mcqMode === "study") {
      packed = selectBatch(activeSets, studyLauncherBatchSize ?? studyBatchSize);
    } else if (examPooledBatchSize !== null) {
      packed = selectBatch(activeSets, examPooledBatchSize);
    } else {
      for (const s of activeSets) {
        const count = setCounts[s.id] || 0;
        if (count > 0) {
          packed.push(...selectBatch([s], count));
        }
      }
    }
    sessionItems = buildSessionItems(activeSets.length > 1 ? shuffleArray(packed) : packed);
  }

  phase = "active";
  currentIndex = 0;
  answers = {};
  timedOutItems = new Set();
  examSubmitted = false;
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
  mcqTimer.beginSession();

  if (mcqMode === "exam" && isTimerEnabled() && sessionItems.length > 0) {
    startCountdown(examTimerSeconds, handleExamTimerExpire);
  }

  renderMcqShell();
}

function handleExamTimerExpire() {
  if (phase === "active" && mcqMode === "exam") {
    // A standalone Exam timeout remains owned by the MCQ engine.
    dispatchMcqCommand("submit", { reason: "timer" });
  }
}

function returnToSetup() {
  resumeTimerOnUnpause = false;
  stopTimer();
  phase = "setup";
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
  if (studyCompletionHandler) {
    const callback = studyCompletionHandler;
    studyCompletionHandler = null;
    callback({ status: "skipped", reason: "activity-quit" });
    return;
  }
  renderMcqShell();
}


function renderMcqShell() {
  const view = document.getElementById("view-mcq");
  if (!view) return;
  view.innerHTML = "";

  if (activeSets.length === 0) return;

  const container = document.createElement("div");
  container.className = "article-container mcq-container";

  if (phase === "active") {
    container.appendChild(createMcqBreadcrumbs(["Study", "Multiple choice"]));
    container.appendChild(renderActiveToolbar());
  }

  const stage = document.createElement("div");
  stage.id = "mcq-stage";
  if (phase === "active" && isPaused) {
    stage.classList.add("is-paused");
  }
  container.appendChild(stage);
  view.appendChild(container);

  if (phase === "setup") {
    renderSetupView(stage);
  } else if (phase === "active") {
    if (mcqMode === "study") {
      renderStudyView(stage);
    } else {
      renderExamView(stage);
    }
  } else {
    renderSummaryView(stage);
  }
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
}

function renderActiveToolbar() {
  const bar = document.createElement("div");
  bar.className = "mcq-toolbar";

  const left = document.createElement("div");
  left.className = "mcq-toolbar-left";

  const modeBadge = document.createElement("span");
  modeBadge.className = "mcq-mode-badge";
  modeBadge.textContent = mcqMode === "study" ? "Study Mode" : "Exam Mode";

  const progress = document.createElement("span");
  progress.id = "mcq-toolbar-progress";
  progress.className = "mcq-progress-label";
  if (mcqMode === "study") {
    progress.textContent = `${currentIndex + 1} / ${sessionItems.length}`;
  } else {
    const answeredCount = Object.keys(answers).length;
    progress.textContent = `${answeredCount} / ${sessionItems.length} answered`;
  }

  left.append(modeBadge, progress);

  const right = document.createElement("div");
  right.className = "mcq-toolbar-right";

  if (isTimerEnabled()) {
    const timerEl = document.createElement("span");
    timerEl.id = "mcq-timer-pill";
    timerEl.className = "mcq-timer-pill";
    right.appendChild(timerEl);
  }

  const btnPause = document.createElement("button");
  btnPause.id = "mcq-pause-btn";
  btnPause.type = "button";
  btnPause.className = "btn";
  setPauseButton(btnPause, isPaused);
  document.getElementById("mcq-stage")?.classList.toggle("is-paused", isPaused);
  btnPause.addEventListener("click", togglePause);

  const btnQuit = document.createElement("button");
  btnQuit.type = "button";
  btnQuit.className = "btn";
  btnQuit.textContent = "Quit";
  btnQuit.addEventListener("click", returnToSetup);

  right.append(btnPause, btnQuit);
  bar.append(left, right);

  queueMicrotask(updateTimerDisplay);
  return bar;
}

function renderSetupView(stage) {
  const totalAvail = getTotalAvailableQuestions();
  let totalSeen = 0;
  let weightedMastery = 0;
  const summaries = getSetsReviewSummary(activeSets);
  for (let index = 0; index < activeSets.length; index++) {
    const set = activeSets[index];
    const summary = summaries[index];
    totalSeen += summary.seen;
    weightedMastery += summary.mastery * getSetMax(set);
  }

  renderMcqSetupView(stage, {
    mode: mcqMode,
    sets: activeSets,
    totalAvailable: totalAvail,
    totalSeen,
    averageMasteryPercent: totalAvail > 0
      ? Math.round((weightedMastery / totalAvail) * 100)
      : 0,
    unseen: Math.max(0, totalAvail - totalSeen),
    getSelectedQuestionCount,
    getBatchSteps,
    getSetMax,
    studyBatchSize,
    setStudyBatchSize(value) { studyBatchSize = value; },
    getSetCount(id) { return setCounts[id] || 0; },
    setSetCount(id, value) { setCounts[id] = value; },
    getTimerSeconds() { return examTimerSeconds; },
    setTimerSeconds(_mode, value) { examTimerSeconds = value; },
    onModeChange(mode) {
      mcqMode = mode;
      renderSetupView(stage);
    },
    onStart: () => startNewMcqBatch()
  });
}

const renderQuestionMedia = renderMcqQuestionMedia;

function renderStudyView(stage) {
  renderMcqStudyView(stage, {
    sessionItems,
    currentIndex,
    answers,
    timedOutItems,
    isPaused,
    letters: LETTERS,
    getQuestionMastery,
    renderQuestionMedia,
    onSelectOption: letter => dispatchMcqCommand("answer", { letter }),
    onPrevious() {
      if (currentIndex <= 0 || isPaused) return;
      currentIndex--;
      renderStudyView(stage);
      updateTimerDisplay();
      document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
    },
    onNext() {
      if (isPaused) return;
      if (currentIndex < sessionItems.length - 1) {
        currentIndex++;
        renderStudyView(stage);
        updateTimerDisplay();
        document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      } else {
        finishSession();
      }
    },
    onTypeset: typeset
  });
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
}

function selectStudyOption(letter) {
  if (isPaused || phase !== "active" || answers[currentIndex] !== undefined || timedOutItems.has(currentIndex)) {
    return { success: false, reason: "question_not_answerable" };
  }
  stopTimer();
  answers[currentIndex] = letter;

  const item = sessionItems[currentIndex];
  const isCorrect = letter === item.answer;
  recordQuestionAttempt(item.setId, item.item.id, isCorrect);
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  const stage = document.getElementById("mcq-stage");
  if (stage) renderStudyView(stage);
  return { success: true };
}

function selectExamOption(index, letter) {
  if (isPaused || phase !== "active" || mcqMode !== "exam") {
    return { success: false, reason: "exam_not_active" };
  }
  const item = sessionItems[index];
  if (!item || typeof letter !== "string" || LETTERS.indexOf(letter) < 0 ||
      LETTERS.indexOf(letter) >= item.options.length) {
    return { success: false, reason: "invalid_answer" };
  }
  if (answers[index] === letter) delete answers[index];
  else answers[index] = letter;
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  return { success: true };
}

function createExamViewContext() {
  return {
    sessionItems,
    letters: LETTERS,
    isLocked: mcqTimer.isLocked(),
    isPaused: () => isPaused,
    unansweredPromptOpen,
    getAnswer: index => answers[index],
    getAnsweredCount: () => Object.keys(answers).length,
    getIsUnansweredPromptOpen: () => unansweredPromptOpen,
    renderQuestionMedia,
    onToggleAnswer(index, letter) {
      if (isPaused) return;
      dispatchMcqCommand("answer", { index, letter });
      // The view clears the prompt after observing that it was open.
    },
    onClearUnansweredPrompt() {
      unansweredPromptOpen = false;
    },
    onTypeset: typeset
  };
}

function buildExamListDom(graded = false) {
  return renderMcqExamListDom(graded, createExamViewContext());
}

function renderExamView(stage) {
  renderMcqExamView(stage, {
    ...createExamViewContext(),
    onCheck() {
      if (isPaused) return;
      const firstMissing = sessionItems.findIndex((_, index) => answers[index] === undefined);
      if (firstMissing !== -1) {
        unansweredPromptOpen = true;
        renderExamView(stage);
        document.getElementById("mcq-unanswered-bar")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      dispatchMcqCommand("submit", { reason: "manual" });
    },
    onSubmit: () => dispatchMcqCommand("submit", { reason: "manual" })
  });
}


function submitExamSheet() {
  if (examSubmitted || phase !== "active" || mcqMode !== "exam") {
    return { success: false, reason: "exam_not_submittable" };
  }
  examSubmitted = true;

  sessionItems.forEach((item, idx) => {
    if (answers[idx] === undefined) return; // unanswered = ignored for mastery
    const isCorrect = answers[idx] === item.answer;
    recordQuestionAttempt(item.setId, item.item.id, isCorrect);
  });
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  finishSession();
  return { success: true };
}

function finishSession() {
  stopTimer();
  isPaused = false;
  mcqTimer.finishSession();
  phase = "summary";
  unansweredPromptOpen = false;
  renderMcqShell();
  document.getElementById("mcq-stage")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSummaryView(stage) {
  let correct = 0;
  let answered = 0;
  const missed = [];
  sessionItems.forEach((item, index) => {
    const chosen = answers[index];
    if (chosen !== undefined) answered++;
    if (chosen === item.answer) correct++;
    else missed.push(item);
  });

  const total = sessionItems.length;
  const unanswered = total - answered;
  renderMcqSummaryView(stage, {
    mode: mcqMode,
    correct,
    total,
    percent: total > 0 ? Math.round((correct / total) * 100) : 0,
    answered,
    unanswered,
    elapsedTime: formatClock(mcqTimer.getElapsedSeconds()),
    selectedQuestionCount: getSelectedQuestionCount(),
    getSelectedQuestionCount,
    batchCountContext: {
      mode: mcqMode,
      sets: activeSets,
      totalAvailable: getTotalAvailableQuestions(),
      studyBatchSize,
      getSetMax,
      getSetCount: id => setCounts[id] || 0,
      getBatchSteps,
      setStudyBatchSize(value) { studyBatchSize = value; },
      setSetCount(id, value) { setCounts[id] = value; }
    },
    onBatchCountChange: () => {},
    missedCount: missed.length,
    onContinueStudy: studyCompletionHandler ? () => {
      const callback = studyCompletionHandler;
      studyCompletionHandler = null;
      callback({ correct, total, answered, unanswered, percent: total > 0 ? Math.round((correct / total) * 100) : 0 });
    } : null,
    onRetryMissed: () => startNewMcqBatch(buildSessionItems(missed)),
    onBackToSetup: returnToSetup,
    onNewBatch: () => startNewMcqBatch(),
    examListContext: createExamViewContext(),
    onTypeset: typeset
  });
}

function handleKeyDown(e) {
  const view = document.getElementById("view-mcq");
  if (!view || !view.classList.contains("active") || phase !== "active" || mcqMode !== "study") return;
  if (isPaused) return;
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

  const k = e.key.toUpperCase();
  const stage = document.getElementById("mcq-stage");
  if (!stage) return;

  if (LETTERS.includes(k)) {
    const item = sessionItems[currentIndex];
    const idx = LETTERS.indexOf(k);
    if (item && idx < item.options.length) dispatchMcqCommand("answer", { letter: k });
  } else if (["1", "2", "3", "4"].includes(k)) {
    const letter = LETTERS[Number(k) - 1];
    const item = sessionItems[currentIndex];
    if (item && Number(k) <= item.options.length) dispatchMcqCommand("answer", { letter });
  } else if (e.key === "ArrowRight") {
    if (currentIndex < sessionItems.length - 1) {
      currentIndex++;
      renderStudyView(stage);
      updateTimerDisplay();
    }
  } else if (e.key === "ArrowLeft") {
    if (currentIndex > 0) {
      currentIndex--;
      renderStudyView(stage);
      updateTimerDisplay();
    }
  }
}
