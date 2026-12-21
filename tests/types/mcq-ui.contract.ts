import {
  createMcqTimer,
  formatClock,
  secondsToDigitBuffer,
  digitBufferToSeconds,
  type McqTimerConfig,
  type McqTimerController
} from "../../src/ui/mcq_timer.js";
import {
  renderMcqBatchCountSection,
  renderMcqLauncherTimerControl,
  renderMcqSetupView,
  type McqSetupContext
} from "../../src/ui/mcq_setup_view.js";

const setupContext: McqSetupContext = {
  mode: "study",
  sets: [{ id: "machine-design", title: "Machine Design" }],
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
