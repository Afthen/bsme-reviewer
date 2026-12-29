import {
  createMcqTimer,
  formatClock,
  secondsToDigitBuffer,
  digitBufferToSeconds,
  type McqTimerConfig,
  type McqTimerController
} from "../../src/ui/mcq/mcq_timer.js";
import {
  renderMcqBatchCountSection,
  renderMcqLauncherTimerControl,
  renderMcqSetupView,
  type McqSetupContext
} from "../../src/ui/mcq/mcq_setup_view.js";

const setupContext: McqSetupContext = {
  mode: "study",
  sets: [{ id: "machine-design", title: "Machine Design", questions: [] }],
  totalAvailable: 20,
  totalSeen: 8,
  averageMasteryPercent: 40,
  unseen: 12,
  studyBatchSize: 5,
  getSelectedQuestionCount: () => 5,
  getBatchSteps: max => [5, max],
  getSetMax: () => 20,
  getSetCount: () => 5,
  setStudyBatchSize: () => {},
  setSetCount: () => {},
  getTimerSeconds: mode => mode === "exam" ? 300 : 0,
  setTimerSeconds: () => {},
  onModeChange: () => {},
  onStart: () => {}
};
const timerConfig: McqTimerConfig = {
  getPhase: () => "active",
  getMode: () => "exam",
  getPaused: () => false,
  setPaused: () => {},
  getExamTimerSeconds: () => 300
};
const timer: McqTimerController = createMcqTimer(timerConfig);
const setupRenderer = (root: HTMLElement) => renderMcqSetupView(root, setupContext);
const batchRenderer = () => renderMcqBatchCountSection(setupContext);
const launcherTimer = renderMcqLauncherTimerControl("exam", 300, seconds => seconds);
const clock: string = formatClock(90);
const digitBuffer: string = secondsToDigitBuffer(90, "study");
const seconds: number = digitBufferToSeconds(digitBuffer, "study");

void [timer, setupRenderer, batchRenderer, launcherTimer, clock, seconds];

import type { McqSessionItem } from "../../src/mcq/mcq_types.js";
import type { McqStudyContext } from "../../src/ui/mcq/mcq_study_view.js";
import type { McqExamContext } from "../../src/ui/mcq/mcq_exam_view.js";

const canonicalSessionItem: McqSessionItem = {
  setId: "machine-design",
  setTitle: "Machine Design",
  baseUrl: null,
  item: { id: "shaft-torsion-001", q: "Question", options: ["A", "B"], answer: "A" },
  seen: 0,
  mastery: 0,
  q: "Question",
  imageSrc: null,
  imageAlt: "",
  diagramId: null,
  diagramAlt: null,
  diagram: null,
  explanation: null,
  sourcePage: null,
  options: ["A", "B"],
  answer: "A",
  gridClass: "cols-2",
  displayedOptionIndices: [0, 1],
  sourceFingerprint: "fixture:shaft-torsion-001"
};

const studyViewContext: McqStudyContext = {
  sessionItems: [canonicalSessionItem],
  currentIndex: 0,
  answers: {},
  timedOutItems: new Set<number>(),
  isPaused: false,
  letters: ["A", "B"],
  getQuestionMastery: () => 0,
  renderQuestionMedia: () => null,
  onSelectOption: () => {},
  onPrevious: () => {},
  onNext: () => {}
};

const examViewContext: McqExamContext = {
  sessionItems: [canonicalSessionItem],
  letters: ["A", "B"],
  isLocked: false,
  getAnswer: () => undefined,
  isPaused: () => false,
  onToggleAnswer: () => {},
  getAnsweredCount: () => 0,
  getIsUnansweredPromptOpen: () => false,
  onClearUnansweredPrompt: () => {},
  renderQuestionMedia: () => null
};

void [studyViewContext, examViewContext];
