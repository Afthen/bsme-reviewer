/**
 * src/ui/mcq_view.js
 * Multiple-Choice Quiz View:
 * - Setup Lobby: infinite-step pill rows (pooled in Study, per-set in Exam), calculator-style timer (0 = off)
 * - Study Mode: 1-question-at-a-time, 2x2 or 1x4 layout, per-item timer, pause, keyboard shortcuts
 * - Exam Mode: scrollable borderless-option sheet, click-to-unselect, unanswered guard, total timer, pause
 * - Summary View: score, time, Retry Missed, New Batch with pill picker, graded review
 */

import {
  selectBatch,
  buildSessionItems,
  recordQuestionAttempt,
  getQuestionMastery,
  getSetStats,
  getSetMastery,
  shuffleArray
} from "../mcq/engine.js";
import { MASTERY_CHANGED_EVENT } from "./mastery_events.js";
import { createMcqTimer, formatClock } from "./mcq_timer.js";
import { renderMcqSetupView, renderMcqBatchCountSection } from "./mcq_setup_view.js";
import { renderMcqStudyView } from "./mcq_study_view.js";
import { renderMcqExamView, renderMcqExamListDom } from "./mcq_exam_view.js";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const DECADE_1_MULTS = [1, 1.5, 2, 2.5, 5, 7.5];
const DECADE_N_MULTS = [1, 1.25, 1.5, 2, 2.5, 5, 7.5];

let activeSets = [];
let sessionItems = [];
let phase = "setup"; // "setup" | "active" | "summary"
let mcqMode = "study"; // "study" | "exam"

// Batch counts
let studyBatchSize = 25;
let setCounts = {}; // setId -> number (for Exam Mode)

// Timer config (0 = disabled)
let studyTimerSeconds = 0;
let examTimerSeconds = 0;

// Pause is session workflow state; countdown/session-time state belongs to mcq_timer.
let isPaused = false;

let currentIndex = 0;
let answers = {}; // idx -> letter
let timedOutItems = new Set();
let examSubmitted = false;
let unansweredPromptOpen = false;
let keyHandlerBound = false;
let lastActiveSetId = null;

const mcqTimer = createMcqTimer({
  getPhase: () => phase,
  getMode: () => mcqMode,
  getPaused: () => isPaused,
  setPaused: value => { isPaused = value; },
  getStudyTimerSeconds: () => studyTimerSeconds,
  getExamTimerSeconds: () => examTimerSeconds
});

export function getCurrentMcqSetId() {
  if (phase === "active" && sessionItems[currentIndex]?.setId) {
    return sessionItems[currentIndex].setId;
  }
  if (lastActiveSetId) {
    return lastActiveSetId;
  }
  return activeSets[0]?.id || null;
}

function typeset(el) {
  if (typeof window !== "undefined" && typeof window.renderMathInElement === "function" && el) {
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    });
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
  if (mcqMode === "study") return studyBatchSize;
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

function togglePause() {
  mcqTimer.togglePause();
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
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
  renderMcqShell();
}

export function startNewMcqBatch(customItems = null) {
  const view = document.getElementById("view-mcq");
  if (!view) return;

  stopTimer();

  if (Array.isArray(customItems)) {
    sessionItems = customItems;
  } else {
    syncBatchCounts();
    let packed = [];
    if (mcqMode === "study") {
      packed = selectBatch(activeSets, studyBatchSize);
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

  if (isTimerEnabled() && sessionItems.length > 0) {
    if (mcqMode === "study") {
      startStudyItemTimer();
    } else {
      startCountdown(examTimerSeconds, handleExamTimerExpire);
    }
  }

  renderMcqShell();
}

function handleStudyTimerExpire() {
  timedOutItems.add(currentIndex);
  const stage = document.getElementById("mcq-stage");
  if (stage && phase === "active" && mcqMode === "study") {
    renderStudyView(stage);
  }
}

function startStudyItemTimer() {
  if (!isTimerEnabled()) {
    stopTimer();
    mcqTimer.setLocked(false);
    return;
  }
  if (answers[currentIndex] !== undefined || timedOutItems.has(currentIndex)) {
    stopTimer();
    const locked = timedOutItems.has(currentIndex) && answers[currentIndex] === undefined;
    mcqTimer.setLocked(locked);
    if (locked) mcqTimer.setRemainingSeconds(0);
    return;
  }
  startCountdown(studyTimerSeconds, handleStudyTimerExpire);
}

function handleExamTimerExpire() {
  const stage = document.getElementById("mcq-stage");
  if (stage && phase === "active" && mcqMode === "exam") {
    renderExamView(stage);
  }
}

function returnToSetup() {
  stopTimer();
  phase = "setup";
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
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
  btnPause.className = `btn ${isPaused ? "active" : ""}`;
  btnPause.textContent = isPaused ? "▶ Resume" : "⏸ Pause";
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
  for (const set of activeSets) {
    const stats = getSetStats(set);
    totalSeen += stats.seen;
    weightedMastery += getSetMastery(set) * getSetMax(set);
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
    getTimerSeconds(mode) {
      return mode === "study" ? studyTimerSeconds : examTimerSeconds;
    },
    setTimerSeconds(mode, value) {
      if (mode === "study") studyTimerSeconds = value;
      else examTimerSeconds = value;
    },
    onModeChange(mode) {
      mcqMode = mode;
      renderSetupView(stage);
    },
    onStart: () => startNewMcqBatch()
  });
}

function renderQuestionMedia(item) {
  if (!item.imageSrc) return null;
  const wrap = document.createElement("div");
  wrap.className = "mcq-image-wrap";
  const img = document.createElement("img");
  img.src = item.imageSrc;
  img.alt = item.imageAlt || "Question diagram";
  img.loading = "lazy";
  wrap.appendChild(img);
  return wrap;
}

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
    onSelectOption: selectStudyOption,
    onPrevious() {
      if (currentIndex <= 0 || isPaused) return;
      currentIndex--;
      lastActiveSetId = sessionItems[currentIndex]?.setId || lastActiveSetId;
      startStudyItemTimer();
      renderStudyView(stage);
      updateTimerDisplay();
      document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
    },
    onNext() {
      if (isPaused) return;
      if (currentIndex < sessionItems.length - 1) {
        currentIndex++;
        lastActiveSetId = sessionItems[currentIndex]?.setId || lastActiveSetId;
        startStudyItemTimer();
        renderStudyView(stage);
        updateTimerDisplay();
        document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      } else {
        finishSession();
      }
    },
    onTypeset: typeset
  });
}

function selectStudyOption(letter) {
  if (isPaused || answers[currentIndex] !== undefined || timedOutItems.has(currentIndex)) return;
  stopTimer();
  answers[currentIndex] = letter;

  const item = sessionItems[currentIndex];
  lastActiveSetId = item.setId || lastActiveSetId;
  const isCorrect = letter === item.answer;
  recordQuestionAttempt(item.setId, item.item.id, isCorrect);
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  const stage = document.getElementById("mcq-stage");
  if (stage) renderStudyView(stage);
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
      if (answers[index] === letter) {
        delete answers[index];
      } else {
        answers[index] = letter;
        lastActiveSetId = sessionItems[index]?.setId || lastActiveSetId;
        document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
      }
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
      submitExamSheet();
    },
    onSubmit: submitExamSheet
  });
}


function submitExamSheet() {
  if (examSubmitted) return;
  examSubmitted = true;

  sessionItems.forEach((item, idx) => {
    if (answers[idx] === undefined) return; // unanswered = ignored for mastery
    const isCorrect = answers[idx] === item.answer;
    recordQuestionAttempt(item.setId, item.item.id, isCorrect);
  });
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  finishSession();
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
  stage.innerHTML = "";

  let correct = 0;
  let answered = 0;
  const missed = [];

  sessionItems.forEach((item, idx) => {
    const chosen = answers[idx];
    if (chosen !== undefined) answered++;
    if (chosen === item.answer) correct++;
    else missed.push(item);
  });

  const total = sessionItems.length;
  const unanswered = total - answered;
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

  const card = document.createElement("div");
  card.className = "mcq-summary-card";

  const top = document.createElement("div");
  top.className = "mcq-summary-top";

  const title = document.createElement("h2");
  title.className = "mcq-summary-title";
  title.textContent = mcqMode === "study" ? "Study Session Complete" : "Exam Complete";

  const scoreLine = document.createElement("div");
  scoreLine.className = "mcq-exam-score";
  scoreLine.textContent = `Score: ${correct} / ${total} (${pct}%)`;

  const statsLine = document.createElement("div");
  statsLine.className = "mcq-summary-stats";
  const parts = [`Answered: ${answered}/${total}`];
  if (unanswered > 0) parts.push(`Skipped: ${unanswered}`);
  parts.push(`Time: ${formatClock(mcqTimer.getElapsedSeconds())}`);
  statsLine.textContent = parts.join(" · ");

  top.append(title, scoreLine, statsLine);
  card.appendChild(top);

  const batchWrap = document.createElement("div");
  batchWrap.className = "mcq-summary-batch";

  const batchHeader = document.createElement("div");
  batchHeader.className = "mcq-setup-section-head";

  const batchLabel = document.createElement("span");
  batchLabel.className = "mcq-setup-label";
  batchLabel.textContent = "Next Batch Questions";

  const totalBadge = document.createElement("span");
  totalBadge.className = "mcq-count-total-badge";
  totalBadge.textContent = `Total: ${getSelectedQuestionCount()}`;

  batchHeader.append(batchLabel, totalBadge);
  batchWrap.appendChild(batchHeader);
  batchWrap.appendChild(renderMcqBatchCountSection({
    mode: mcqMode,
    sets: activeSets,
    totalAvailable: getTotalAvailableQuestions(),
    studyBatchSize,
    getSetMax,
    getSetCount: id => setCounts[id] || 0,
    getBatchSteps,
    setStudyBatchSize(value) { studyBatchSize = value; },
    setSetCount(id, value) { setCounts[id] = value; }
  }, () => {
    totalBadge.textContent = `Total: ${getSelectedQuestionCount()}`;
  }));
  card.appendChild(batchWrap);

  const actions = document.createElement("div");
  actions.className = "mcq-exam-banner-actions";

  if (missed.length > 0) {
    const btnRetry = document.createElement("button");
    btnRetry.type = "button";
    btnRetry.className = "btn";
    btnRetry.textContent = `Retry Missed (${missed.length})`;
    btnRetry.addEventListener("click", () => {
      const rebuilt = buildSessionItems(missed);
      startNewMcqBatch(rebuilt);
    });
    actions.appendChild(btnRetry);
  }

  const btnBack = document.createElement("button");
  btnBack.type = "button";
  btnBack.className = "btn";
  btnBack.textContent = "Back to Setup";
  btnBack.addEventListener("click", returnToSetup);
  actions.appendChild(btnBack);

  const btnFresh = document.createElement("button");
  btnFresh.type = "button";
  btnFresh.className = "btn-generate-next";
  btnFresh.textContent = "New Batch";
  btnFresh.addEventListener("click", () => startNewMcqBatch());
  actions.appendChild(btnFresh);

  card.appendChild(actions);
  stage.appendChild(card);

  if (mcqMode === "exam") {
    stage.appendChild(buildExamListDom(true));
    typeset(stage);
  }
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
    if (item && idx < item.options.length) selectStudyOption(k);
  } else if (["1", "2", "3", "4"].includes(k)) {
    const letter = LETTERS[Number(k) - 1];
    const item = sessionItems[currentIndex];
    if (item && Number(k) <= item.options.length) selectStudyOption(letter);
  } else if (e.key === "ArrowRight") {
    if (currentIndex < sessionItems.length - 1) {
      currentIndex++;
      startStudyItemTimer();
      renderStudyView(stage);
      updateTimerDisplay();
    }
  } else if (e.key === "ArrowLeft") {
    if (currentIndex > 0) {
      currentIndex--;
      startStudyItemTimer();
      renderStudyView(stage);
      updateTimerDisplay();
    }
  }
}
