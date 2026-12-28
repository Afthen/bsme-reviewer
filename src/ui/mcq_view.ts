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
  getQuestionAttemptStorageIssue,
  getQuestionMastery,
  getQuestionRecord,
  getSetsReviewSummary,
  restoreSessionItems,
  shuffleArray
} from "../mcq/engine.js";
import type { McqAttemptProvenance } from "../mastery/types.js";
import type {
  McqPackedQuestion,
  McqQuestionProjection,
  McqSessionItem,
  McqSet
} from "../mcq/mcq_types.js";
import { MASTERY_CHANGED_EVENT } from "./mastery_events.js";
import { createOcticon } from "./octicons.js";
import { createMcqTimer, formatClock, type McqTimerMode } from "./mcq_timer.js";
import {
  configureStudyCommandDispatcher,
  dispatchStudyCommand
} from "../core/study_commands.js";
import { renderMcqSetupView, renderMcqStorageWarning, type McqSetupContext } from "./mcq_setup_view.js";
import { renderMcqStudyView, type McqStudyContext } from "./mcq_study_view.js";
import { renderMcqExamView, renderMcqExamListDom, type McqExamContext } from "./mcq_exam_view.js";
import { renderMcqSummaryView, type McqSummaryContext } from "./mcq_summary_view.js";
import type { McqStudyCompletionResult } from "./study_mcq_activity.js";
import { typesetMcqMath } from "./mcq_math_typesetting.js";
import { renderMcqQuestionMedia } from "./mcq_question_media.js";

const LETTERS: readonly string[] = ["A", "B", "C", "D", "E", "F"];
const DECADE_1_MULTS: readonly number[] = [1, 1.5, 2, 2.5, 5, 7.5];
const DECADE_N_MULTS: readonly number[] = [1, 1.25, 1.5, 2, 2.5, 5, 7.5];
export const MCQ_STUDY_STATE_CHANGED_EVENT = "bsme:study-mcq-state-changed";

type McqPhase = "setup" | "active" | "summary";
type McqCommandResult = { readonly success: true } | { readonly success: false; readonly reason: string };

interface McqStudySnapshotResult {
  readonly correct: number;
  readonly total: number;
  readonly answered: number;
  readonly unanswered: number;
}

export interface McqStudySnapshot {
  readonly version: 1;
  readonly sessionId?: string;
  readonly phase: "active" | "summary";
  readonly mcqMode: McqTimerMode;
  readonly currentIndex: number;
  readonly answers: Readonly<Record<number, string>>;
  readonly timedOutItems: readonly number[];
  readonly studyBatchSize: number;
  readonly studyLauncherBatchSize: number | null;
  readonly examTimerSeconds: number;
  readonly examPooledBatchSize: number | null;
  readonly examSubmitted: boolean;
  readonly result: McqStudySnapshotResult | null;
  readonly remainingSeconds: number;
  readonly elapsedSeconds: number;
  readonly sessionItems: readonly McqQuestionProjection[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMcqQuestionProjection(value: unknown): value is McqQuestionProjection {
  if (!isRecord(value) || typeof value.setId !== "string" || !value.setId.trim() ||
      typeof value.questionId !== "string" || !value.questionId.trim() ||
      typeof value.sourceFingerprint !== "string" || !value.sourceFingerprint.trim() ||
      !Array.isArray(value.displayedOptionIndices) || value.displayedOptionIndices.length === 0) return false;
  return value.displayedOptionIndices.every(index =>
    typeof index === "number" && Number.isSafeInteger(index) && index >= 0
  ) && new Set(value.displayedOptionIndices).size === value.displayedOptionIndices.length;
}

function isOptionalPositiveInteger(value: unknown): value is number | null {
  return value === null || (
    typeof value === "number" && Number.isSafeInteger(value) && value > 0
  );
}

export function validateMcqStudySnapshot(
  value: unknown,
  restoredSessionItems: readonly McqSessionItem[] | null = null
): value is McqStudySnapshot {
  if (!isRecord(value)) return false;
  const sessionItems = value.sessionItems;
  const answers = value.answers;
  const timedOutItems = value.timedOutItems;
  const result = value.result;
  if (value.version !== 1 ||
      (value.phase !== "active" && value.phase !== "summary") ||
      (value.mcqMode !== "study" && value.mcqMode !== "exam") ||
      (value.sessionId !== undefined && normalizeMcqSessionId(value.sessionId) === null) ||
      typeof value.currentIndex !== "number" || !Number.isSafeInteger(value.currentIndex) ||
      value.currentIndex < 0 ||
      typeof value.studyBatchSize !== "number" || !Number.isSafeInteger(value.studyBatchSize) ||
      value.studyBatchSize < 1 ||
      !isOptionalPositiveInteger(value.studyLauncherBatchSize) ||
      typeof value.examTimerSeconds !== "number" || !Number.isSafeInteger(value.examTimerSeconds) ||
      value.examTimerSeconds < 0 ||
      !isOptionalPositiveInteger(value.examPooledBatchSize) ||
      typeof value.examSubmitted !== "boolean" ||
      typeof value.remainingSeconds !== "number" || !Number.isFinite(value.remainingSeconds) ||
      value.remainingSeconds < 0 ||
      typeof value.elapsedSeconds !== "number" || !Number.isFinite(value.elapsedSeconds) ||
      value.elapsedSeconds < 0 ||
      !Array.isArray(sessionItems) || sessionItems.length === 0 ||
      !sessionItems.every(isMcqQuestionProjection) ||
      !isRecord(answers) || !Array.isArray(timedOutItems)) return false;

  const sessionLength = sessionItems.length;
  if (value.currentIndex >= sessionLength ||
      (restoredSessionItems !== null && restoredSessionItems.length !== sessionLength)) return false;
  const answersValid = Object.entries(answers).every(([key, answer]) => {
    const index = Number(key);
    const answerIndex = typeof answer === "string" ? LETTERS.indexOf(answer) : -1;
    if (key.length === 0 || String(index) !== key || !Number.isSafeInteger(index) ||
        index < 0 || index >= sessionLength || answerIndex < 0) return false;
    if (restoredSessionItems === null) return true;
    const item = restoredSessionItems[index];
    return Array.isArray(item?.options) && answerIndex < item.options.length;
  });
  const timedOutValid = timedOutItems.every(index =>
    typeof index === "number" && Number.isSafeInteger(index) && index >= 0 && index < sessionLength
  ) && new Set(timedOutItems).size === timedOutItems.length;
  const resultValid = result === null || (
    isRecord(result) &&
    typeof result.correct === "number" && Number.isSafeInteger(result.correct) && result.correct >= 0 &&
    typeof result.total === "number" && Number.isSafeInteger(result.total) && result.total === sessionLength &&
    typeof result.answered === "number" && Number.isSafeInteger(result.answered) && result.answered >= 0 &&
    typeof result.unanswered === "number" && Number.isSafeInteger(result.unanswered) && result.unanswered >= 0 &&
    result.correct <= result.answered &&
    result.answered + result.unanswered === sessionLength
  );
  const phaseStateValid = value.phase === "active"
    ? result === null && value.examSubmitted === false
    : result !== null && (value.mcqMode === "exam" ? value.examSubmitted === true : value.examSubmitted === false);
  const modeStateValid = value.mcqMode === "exam" || (
    value.examTimerSeconds === 0 &&
    value.examPooledBatchSize === null &&
    timedOutItems.length === 0
  );
  const resultRecord = isRecord(result) ? result : null;
  const resultMatchesRestoredItems = restoredSessionItems === null || resultRecord === null || (
    resultRecord.correct === restoredSessionItems.reduce(
      (count, item, index) => count + (answers[String(index)] === item.answer ? 1 : 0),
      0
    ) &&
    resultRecord.answered === Object.keys(answers).length &&
    resultRecord.unanswered === sessionLength - Object.keys(answers).length
  );
  return answersValid && timedOutValid && resultValid &&
    phaseStateValid && modeStateValid && resultMatchesRestoredItems;
}

let activeSets: McqSet[] = [];
let sessionItems: McqSessionItem[] = [];
let phase: McqPhase = "setup";
let mcqMode: McqTimerMode = "study";

// Batch counts
let studyBatchSize = 25;
let setCounts: Record<string, number> = {};
let studyLauncherBatchSize: number | null = null;
let examPooledBatchSize: number | null = null;

// Only standalone Exam has an MCQ-owned timer. Study is always learner-paced.
let examTimerSeconds = 0;

// Pause is session workflow state; countdown/session-time state belongs to mcq_timer.
let isPaused = false;

let currentIndex = 0;
let answers: Record<number, string> = {};
let timedOutItems = new Set<number>();
let examSubmitted = false;
let unansweredPromptOpen = false;
let keyHandlerBound = false;
let studyCompletionHandler: ((result: McqStudyCompletionResult) => void) | null = null;

let activeMcqSessionId = "";

function createMcqSessionId(): string {
  const random = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `mcq-session-${random}`;
}

function normalizeMcqSessionId(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function mcqAttemptExternalEventId(item: McqSessionItem): string | undefined {
  return activeMcqSessionId
    ? `${activeMcqSessionId}::${item.setId}::${String(item.item.id)}`
    : undefined;
}

function currentMcqAttemptProvenance(): McqAttemptProvenance {
  if (mcqMode !== "study" && mcqMode !== "exam") {
    throw new Error("MCQ attempt mode is unavailable.");
  }
  return {
    mode: mcqMode,
    inAppAssistance: "none",
    retrievalTiming: "unclassified",
    assessmentIntegrity: "unvalidated",
    scoringBasis: "authored-key"
  };
}
let resumeTimerOnUnpause = false;

export function handleMcqAnswerCommand(payload: unknown = undefined): McqCommandResult {
  const data = isRecord(payload) ? payload : {};
  const letter = typeof data.letter === "string" ? data.letter : "";
  const index = typeof data.index === "number" ? data.index : currentIndex;
  return mcqMode === "exam"
    ? selectExamOption(index, letter)
    : selectStudyOption(letter);
}

export function handleMcqSubmitCommand(_payload?: unknown): McqCommandResult;
export function handleMcqSubmitCommand(): McqCommandResult {
  return submitExamSheet();
}

export function dispatchMcqCommand(command: string, payload?: unknown): unknown {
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

function createMcqBreadcrumbs(labels: readonly string[]): HTMLElement {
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

function typeset(el: HTMLElement): void {
  if (typeof window !== "undefined" && el) {
    typesetMcqMath(el);
  }
}

function getSetMax(setObj: McqSet): number {
  return setObj?.questions?.length || 0;
}

function getTotalAvailableQuestions(): number {
  return activeSets.reduce((sum, s) => sum + getSetMax(s), 0);
}

/**
 * Generates infinite clean step counts < max, plus max ("All"):
 * 5, 10, 15, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 750, 1000, ...
 */
function getBatchSteps(max: number): number[] {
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

function snapToStep(val: number, max: number): number {
  const steps = getBatchSteps(max);
  if (steps.length === 0) return 0;
  if (steps.includes(val)) return val;
  let best = steps[0] ?? 0;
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

function syncBatchCounts(): void {
  const totalAvail = getTotalAvailableQuestions();
  if (totalAvail > 0) {
    const target = studyBatchSize > 0 ? Math.min(studyBatchSize, totalAvail) : Math.min(25, totalAvail);
    studyBatchSize = snapToStep(target, totalAvail);
  } else {
    studyBatchSize = 0;
  }

  const next: Record<string, number> = {};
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

function getSelectedQuestionCount(): number {
  if (mcqMode === "study") return studyLauncherBatchSize ?? studyBatchSize;
  if (examPooledBatchSize !== null) return examPooledBatchSize;
  return activeSets.reduce((sum, s) => sum + (setCounts[s.id] || 0), 0);
}

function isTimerEnabled(): boolean {
  return mcqTimer.isEnabled();
}

function stopTimer(): void {
  mcqTimer.stop();
}

function startCountdown(seconds: number, onExpire?: () => void): void {
  mcqTimer.startCountdown(seconds, onExpire);
}

function updateTimerDisplay(): void {
  mcqTimer.updateDisplay();
}

function setPauseButton(button: HTMLElement, paused: boolean): void {
  const label = document.createElement("span");
  label.textContent = paused ? "Resume" : "Pause";
  button.replaceChildren(createOcticon(paused ? "arrow-right" : "pause"), label);
  button.classList.toggle("active", paused);
  button.setAttribute("aria-label", label.textContent);
  button.setAttribute("aria-pressed", String(paused));
  button.title = label.textContent;
}

function togglePause(): void {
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

export function renderMcqSets(sets: readonly McqSet[] = []): void {
  activeSets = [...sets];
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

export function cancelMcqStudyActivity(): void {
  stopTimer();
  studyCompletionHandler = null;
  resumeTimerOnUnpause = false;
  phase = "setup";
  mcqTimer.setLocked(false);
  isPaused = false;
  unansweredPromptOpen = false;
  activeMcqSessionId = "";
}

export function getMcqStudySnapshot(): McqStudySnapshot | null {
  if (!studyCompletionHandler || (phase !== "active" && phase !== "summary")) return null;
  return {
    version: 1,
    ...(activeMcqSessionId ? { sessionId: activeMcqSessionId } : {}),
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
      questionId: String(item.item.id),
      displayedOptionIndices: [...(item.displayedOptionIndices || [])],
      sourceFingerprint: item.sourceFingerprint
    }))
  };
}

export function restoreMcqStudyActivity(
  sets: readonly McqSet[],
  snapshot: unknown,
  onComplete: ((result: McqStudyCompletionResult) => void) | null = null,
  sessionId?: string
): boolean {
  if (!validateMcqStudySnapshot(snapshot)) {
    throw new TypeError("Unsupported saved MCQ Study activity.");
  }

  const setById = new Map(sets.map(set => [set.id, set] as const));
  const packed: McqPackedQuestion[] = snapshot.sessionItems.map(projection => {
    const set = setById.get(projection.setId);
    const item = set?.questions.find(question => String(question.id) === projection.questionId);
    if (!set || !item) {
      throw new Error("A saved MCQ question is no longer available in its selected bank.");
    }
    const record = getQuestionRecord(set.id, item.id);
    return {
      setId: set.id,
      setTitle: set.title,
      baseUrl: set.baseUrl ?? null,
      item,
      seen: record.seen,
      mastery: getQuestionMastery(set.id, item.id)
    };
  });

  const restoredSessionItems = restoreSessionItems(packed, snapshot.sessionItems);
  if (!validateMcqStudySnapshot(snapshot, restoredSessionItems)) {
    throw new TypeError("Saved MCQ answers do not match the restored question choice lists.");
  }

  activeSets = [...sets];
  activeMcqSessionId = normalizeMcqSessionId(snapshot.sessionId) ??
    normalizeMcqSessionId(sessionId) ?? createMcqSessionId();
  mcqMode = snapshot.mcqMode;
  sessionItems = restoredSessionItems;
  studyBatchSize = Math.max(1, Math.min(snapshot.studyBatchSize, sessionItems.length));
  studyLauncherBatchSize = mcqMode === "study" && snapshot.studyLauncherBatchSize !== null
    ? Math.min(snapshot.studyLauncherBatchSize, getTotalAvailableQuestions())
    : null;
  examTimerSeconds = mcqMode === "exam" ? Math.min(359999, snapshot.examTimerSeconds) : 0;
  examPooledBatchSize = mcqMode === "exam" && snapshot.examPooledBatchSize !== null
    ? Math.min(snapshot.examPooledBatchSize, getTotalAvailableQuestions())
    : null;
  currentIndex = Math.max(0, Math.min(snapshot.currentIndex, sessionItems.length - 1));
  answers = { ...snapshot.answers };
  timedOutItems = mcqMode === "exam" ? new Set(snapshot.timedOutItems) : new Set<number>();
  examSubmitted = mcqMode === "exam" && snapshot.examSubmitted;
  unansweredPromptOpen = false;
  studyCompletionHandler = onComplete;
  mcqTimer.setLocked(false);

  if (snapshot.phase === "summary") {
    phase = "summary";
    isPaused = false;
    resumeTimerOnUnpause = false;
  } else {
    phase = "active";
    isPaused = false;
    const savedRemaining = mcqMode === "exam" ? snapshot.remainingSeconds : examTimerSeconds;
    mcqTimer.setRemainingSeconds(savedRemaining);
    resumeTimerOnUnpause = false;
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
  return true;
}

export function startMcqStudyActivity(
  sets: readonly McqSet[],
  count: number,
  onComplete: ((result: McqStudyCompletionResult) => void) | null = null,
  sessionId?: string
): boolean {
  const nextSets = [...sets];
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
  startNewMcqBatch(null, sessionId);
  return true;
}

/** Launch the existing scrollable Exam renderer from the Study activity launcher. */
export function startMcqExamActivity(
  sets: readonly McqSet[],
  count: number,
  totalTimerSeconds: number,
  onComplete: ((result: McqStudyCompletionResult) => void) | null = null,
  sessionId?: string
): boolean {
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
  startNewMcqBatch(null, sessionId);
  return true;
}

export function startNewMcqBatch(
  customItems: readonly McqSessionItem[] | null = null,
  sessionId?: string
): void {
  activeMcqSessionId = normalizeMcqSessionId(sessionId) ?? createMcqSessionId();
  const view = document.getElementById("view-mcq");
  if (!view) return;

  stopTimer();

  if (customItems !== null) {
    sessionItems = [...customItems];
  } else {
    if (studyLauncherBatchSize === null && examPooledBatchSize === null) {
      syncBatchCounts();
    }
    let packed: McqPackedQuestion[] = [];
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

function handleExamTimerExpire(): void {
  if (phase === "active" && mcqMode === "exam") {
    // A standalone Exam timeout remains owned by the MCQ engine.
    dispatchMcqCommand("submit", { reason: "timer" });
  }
}

function returnToSetup(): void {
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


function renderMcqShell(): void {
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

function renderActiveToolbar(): HTMLDivElement {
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

function renderSetupView(stage: HTMLElement): void {
  const totalAvail = getTotalAvailableQuestions();
  let totalEncountered = 0;
  const summaries = getSetsReviewSummary(activeSets);
  for (let index = 0; index < activeSets.length; index++) {
    const set = activeSets[index];
    const summary = summaries[index];
    if (!set || !summary) continue;
    totalEncountered += summary.seen;
  }

  renderMcqSetupView(stage, {
    mode: mcqMode,
    sets: activeSets,
    totalAvailable: totalAvail,
    totalEncountered,
    notEncountered: Math.max(0, totalAvail - totalEncountered),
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
  } satisfies McqSetupContext);
  renderMcqStorageWarning(stage, getQuestionAttemptStorageIssue());
}

const renderQuestionMedia = renderMcqQuestionMedia;

function renderStudyView(stage: HTMLElement): void {
  renderMcqStudyView(stage, {
    sessionItems,
    currentIndex,
    answers,
    timedOutItems,
    isPaused,
    letters: LETTERS,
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
  } satisfies McqStudyContext);
  renderMcqStorageWarning(stage, getQuestionAttemptStorageIssue());
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
}

function selectStudyOption(letter: string): McqCommandResult {
  if (isPaused || phase !== "active" || answers[currentIndex] !== undefined || timedOutItems.has(currentIndex)) {
    return { success: false, reason: "question_not_answerable" };
  }
  if (getQuestionAttemptStorageIssue()) {
    return { success: false, reason: "mastery_storage_unavailable" };
  }

  const item = sessionItems[currentIndex];
  if (!item) return { success: false, reason: "invalid_question" };
  const isCorrect = letter === item.answer;
  const recorded = recordQuestionAttempt(
    item.setId, item.item.id, isCorrect, mcqAttemptExternalEventId(item), currentMcqAttemptProvenance()
  );
  if (!recorded) return { success: false, reason: "attempt_not_recorded" };

  stopTimer();
  answers[currentIndex] = letter;
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  const stage = document.getElementById("mcq-stage");
  if (stage) renderStudyView(stage);
  return { success: true };
}

function selectExamOption(index: number, letter: string): McqCommandResult {
  if (isPaused || phase !== "active" || mcqMode !== "exam") {
    return { success: false, reason: "exam_not_active" };
  }
  if (getQuestionAttemptStorageIssue()) {
    return { success: false, reason: "mastery_storage_unavailable" };
  }
  const item = sessionItems[index];
  if (!Number.isSafeInteger(index) || !item || typeof letter !== "string" || LETTERS.indexOf(letter) < 0 ||
      LETTERS.indexOf(letter) >= item.options.length) {
    return { success: false, reason: "invalid_answer" };
  }
  if (answers[index] === letter) delete answers[index];
  else answers[index] = letter;
  document.dispatchEvent(new CustomEvent(MCQ_STUDY_STATE_CHANGED_EVENT));
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));
  return { success: true };
}

function createExamViewContext(): McqExamContext {
  return {
    sessionItems,
    letters: LETTERS,
    isLocked: mcqTimer.isLocked(),
    isPaused: () => isPaused,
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
    }
  };
}

function buildExamListDom(graded = false): HTMLDivElement {
  return renderMcqExamListDom(graded, createExamViewContext());
}

function renderExamView(stage: HTMLElement): void {
  renderMcqExamView(stage, {
    ...createExamViewContext(),
    unansweredPromptOpen,
    onTypeset: typeset,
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
  renderMcqStorageWarning(stage, getQuestionAttemptStorageIssue());
}


function submitExamSheet(): McqCommandResult {
  if (examSubmitted || phase !== "active" || mcqMode !== "exam") {
    return { success: false, reason: "exam_not_submittable" };
  }
  if (getQuestionAttemptStorageIssue()) {
    return { success: false, reason: "mastery_storage_unavailable" };
  }
  examSubmitted = true;

  sessionItems.forEach((item, idx) => {
    if (answers[idx] === undefined) return; // unanswered = ignored for mastery
    const isCorrect = answers[idx] === item.answer;
    recordQuestionAttempt(
      item.setId, item.item.id, isCorrect, mcqAttemptExternalEventId(item), currentMcqAttemptProvenance()
    );
  });
  document.dispatchEvent(new CustomEvent(MASTERY_CHANGED_EVENT));

  finishSession();
  return { success: true };
}

function finishSession(): void {
  stopTimer();
  isPaused = false;
  mcqTimer.finishSession();
  phase = "summary";
  unansweredPromptOpen = false;
  renderMcqShell();
  document.getElementById("mcq-stage")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSummaryView(stage: HTMLElement): void {
  let correct = 0;
  let answered = 0;
  const missed: McqSessionItem[] = [];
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
      if (!callback) return;
      studyCompletionHandler = null;
      callback({ correct, total, answered, unanswered, percent: total > 0 ? Math.round((correct / total) * 100) : 0 });
    } : null,
    onRetryMissed: () => startNewMcqBatch(buildSessionItems(missed)),
    onBackToSetup: returnToSetup,
    onNewBatch: () => startNewMcqBatch(),
    examListContext: createExamViewContext(),
    onTypeset: typeset
  } satisfies McqSummaryContext);
  renderMcqStorageWarning(stage, getQuestionAttemptStorageIssue());
}

function handleKeyDown(e: KeyboardEvent): void {
  const view = document.getElementById("view-mcq");
  if (!view || !view.classList.contains("active") || phase !== "active" || mcqMode !== "study") return;
  if (isPaused) return;
  if (isRecord(e.target) && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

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
    if (item && letter && Number(k) <= item.options.length) dispatchMcqCommand("answer", { letter });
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
