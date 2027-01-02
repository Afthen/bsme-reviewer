import { createOcticon } from "@ui/octicons.js";
import { renderStudySecondarySurfaces } from "./study_secondary_surfaces.js";
import { renderMcqLauncherTimerControl } from "@ui/mcq/mcq_setup_view.js";
import type { StudyActivityType, StudyLaunchMode } from "@core/study/study_types.js";
import { DEFAULT_STUDY_SUPPORT_SETTINGS } from "@core/study/study_preferences.js";
import type { StudyPreferenceResult, StudySessionSettings, StudySupportSettings } from "@core/study/study_preferences.js";
import { STUDY_ACTIVITY_DEFINITIONS } from "./study_activity_definitions.js";
import type { StudyActivityDefinition } from "./study_activity_definitions.js";
import { getCurrentStudyActivity } from "@core/study/study_session.js";
import type { StudyActivityOutcome, StudySessionState } from "@core/study/study_session.js";
import { formatStudySessionTime, formatStudySessionPlanSummary, getStudySessionActivityLabels, getStudySessionEndExplanation, getStudySessionSummaryHeading } from "@core/study/study_session_format.js";
import {
  FLOW_SHORT_SESSION_QUESTION_COUNT,
  FLOW_TARGET_SUCCESS_RATE,
  FLOW_MASTERY_CRITERION,
  computeLearnerFlowState,
  recommendSessionShape
} from "@core/study/flow_state.js";
import type { LearnerFlowState } from "@core/study/flow_state.js";
import {
  clampQuestionCount,
  questionBoundsForMode,
  type QuestionCountBounds
} from "@core/study/learning_modes.js";

export interface StudyLauncherTopicMastery {
  id: string;
  title: string;
  mastery: number;
  hasEvidence?: boolean;
  attempts?: number;
  previousMastery?: number;
}

export interface StudyLauncherProgress {
  done: number;
  left: number;
  recentSessions: readonly string[];
}

export interface StudyLauncherTestMasteryTopic {
  topicId: string;
  title: string;
  mastered: boolean;
  passedTests: number;
  totalTests: number;
}

export type StudyLauncherScreenMode = "home" | "review" | "test";

export interface StudyLauncherOptions {
  screenMode?: StudyLauncherScreenMode;
  onSelectMode?: (mode: "study" | "review" | "test") => void;
  testMastery?: readonly StudyLauncherTestMasteryTopic[];
  topicMastery?: readonly StudyLauncherTopicMastery[];
  progress?: StudyLauncherProgress;
  weakSpots?: readonly string[];
  flowState?: LearnerFlowState;
  topicCount?: number;
  mcqBankCount?: number;
  mcqQuestionCountMax?: number;
  selectedActivityTypes?: readonly StudyActivityType[];
  launchMode?: StudyLaunchMode;
  sessionSettings?: StudySessionSettings;
  supportSettings?: StudySupportSettings;
  onLaunchModeChange?: (mode: StudyLaunchMode) => void;
  onSessionSettingsChange?: (patch: Partial<StudySessionSettings>) => StudyPreferenceResult<StudySessionSettings> | void;
  onSupportSettingsChange?: (patch: Partial<StudySupportSettings>) => StudyPreferenceResult<StudySupportSettings> | void;
  onStart?: (request: { activityTypes: StudyActivityType[]; questionQuota: number }) => void;
  onOpenLesson?: () => void;
  onOpenActivities?: () => void;
  onOpenTopics?: () => void;
  onOpenReviewLater?: () => void;
  onOpenLearningCheck?: () => void;
  onOpenMastery?: () => void;
  onOpenAtlas?: () => void;
  onOpenMockExam?: () => void;
}

export interface StudyLauncherSummary {
  launchMode: StudyLaunchMode;
  availableActivityTypes: StudyActivityType[];
  eligibleActivityTypes: StudyActivityType[];
  selectedActivityTypes: StudyActivityType[];
  sessionSettings: StudySessionSettings;
  supportSettings: StudySupportSettings;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderLaunchModeSelector(
  root: HTMLElement,
  launchMode: StudyLaunchMode,
  onChange: (mode: StudyLaunchMode) => void
): void {
  const section = element("section", "study-launcher-mode-section");
  section.setAttribute("aria-label", "Launch mode");
  const label = element("span", "study-launcher-mode-label", "Session mode");
  const group = element("div", "study-launcher-mode-switch primer-segmented-control");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Study or Test mode");

  for (const option of [
    { id: "study", label: "Study" },
    { id: "test", label: "Test" },
    { id: "quick", label: "On the go" }
  ] as const) {
    const button = element("button", "study-launcher-mode-choice", option.label);
    button.type = "button";
    button.dataset.launchMode = option.id;
    button.setAttribute("aria-pressed", String(launchMode === option.id));
    button.classList.toggle("active", launchMode === option.id);
    button.addEventListener("click", () => {
      if (launchMode !== option.id) onChange(option.id);
    });
    group.appendChild(button);
  }

  const description = element("p", "study-launcher-mode-description",
    launchMode === "test"
      ? "Test mode includes Problem solving and MCQ Review only. A total time limit is optional; selected Study-only activities remain saved for your next Study session."
      : launchMode === "quick"
        ? "On-the-go mode serves quick answers only: short, one- or two-step problems you can solve mentally, no scratch paper or calculator. Progress and streak still count."
        : "Study mode supports all selected activities for practice. Set one question count for the session, then work through the selected activities at your own pace.");
  description.id = "study-launcher-mode-description";
  group.setAttribute("aria-describedby", description.id);
  section.append(label, group, description);
  root.appendChild(section);
}

function renderQuestionCountControl(
  settings: StudySessionSettings,
  onChange: (patch: Partial<StudySessionSettings>) => StudyPreferenceResult<StudySessionSettings> | void,
  bounds?: QuestionCountBounds
): HTMLLabelElement {
  const min = bounds?.min ?? 1;
  const max = bounds?.max ?? 10000;
  const fallback = bounds?.fallback ?? 1;
  const labelText = bounds?.label ?? "Questions per session";
  const currentValue = (): number => bounds
    ? clampQuestionCount(settings.questionCount, min, max, fallback)
    : Math.max(1, Math.min(Math.trunc(settings.questionCount) || 1, 10000));
  const wrap = element("label", "study-launcher-setting study-launcher-question-setting");
  wrap.appendChild(element("span", "study-launcher-setting-label", labelText));
  const input = element("input", "study-launcher-number-input");
  input.type = "number";
  input.inputMode = "numeric";
  input.min = String(min);
  input.max = String(max);
  input.step = "1";
  input.value = String(currentValue());
  input.setAttribute("aria-label", labelText);
  input.addEventListener("change", () => {
    const value = Number(input.value);
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      input.value = String(currentValue());
      return;
    }
    const saved = onChange({ questionCount: value });
    if (saved?.success === false) {
      input.value = String(currentValue());
    }
  });
  wrap.appendChild(input);
  return wrap;
}

function renderSupportSelect<T extends string>(
  labelText: string,
  className: string,
  value: T,
  options: readonly { readonly value: T; readonly label: string }[],
  onChange: (value: T) => StudyPreferenceResult<StudySupportSettings> | void
): HTMLLabelElement {
  const wrap = element("label", `study-launcher-setting ${className}`);
  wrap.appendChild(element("span", "study-launcher-setting-label", labelText));
  const select = element("select", "study-launcher-select");
  select.setAttribute("aria-label", labelText);
  for (const option of options) {
    const node = element("option", undefined, option.label);
    node.value = option.value;
    select.appendChild(node);
  }
  select.value = value;
  select.addEventListener("change", () => {
    const next = options.find(option => option.value === select.value)?.value;
    if (next === undefined) return;
    const saved = onChange(next);
    if (saved?.success === false) select.value = value;
  });
  wrap.appendChild(select);
  return wrap;
}

function renderSupportSettings(
  settings: StudySupportSettings,
  onChange: (patch: Partial<StudySupportSettings>) => StudyPreferenceResult<StudySupportSettings> | void
): HTMLElement {
  const wrap = element("section", "study-launcher-support-settings");
  wrap.setAttribute("aria-label", "Hint and worked example settings");
  wrap.appendChild(renderSupportSelect(
    "Hint timing",
    "study-launcher-hint-timing-setting",
    settings.hintTiming,
    [
      { value: "on-request", label: "On request" },
      { value: "after-wrong-answer", label: "After a wrong answer" }
    ],
    value => onChange({ hintTiming: value })
  ));
  wrap.appendChild(renderSupportSelect(
    "Worked example frequency",
    "study-launcher-worked-example-setting",
    settings.workedExampleFrequency,
    [
      { value: "repeated-wrong-answer", label: "After repeated wrong answers" },
      { value: "every-wrong-answer", label: "After every wrong answer" }
    ],
    value => onChange({ workedExampleFrequency: value })
  ));
  return wrap;
}

function renderSessionSettings(
  launchMode: StudyLaunchMode,
  settings: StudySessionSettings,
  supportSettings: StudySupportSettings,
  onChange: (patch: Partial<StudySessionSettings>) => StudyPreferenceResult<StudySessionSettings> | void,
  onSupportSettingsChange: (patch: Partial<StudySupportSettings>) => StudyPreferenceResult<StudySupportSettings> | void,
  screenMode?: StudyLauncherScreenMode,
  bounds?: QuestionCountBounds
): HTMLElement {
  const wrap = element("section", "study-launcher-session-settings");
  wrap.setAttribute("aria-label", "Session settings");
  wrap.appendChild(renderQuestionCountControl(settings, onChange, bounds));
  if (launchMode === "test" && !screenMode) {
    const timer = element("label", "study-launcher-setting study-launcher-timer-setting");
    timer.appendChild(element("span", "study-launcher-setting-label", "Total Test time limit"));
    timer.appendChild(renderMcqLauncherTimerControl(
      "exam",
      settings.testTimerSeconds,
      value => onChange({ testTimerSeconds: value }),
      "Total Test session time limit"
    ));
    wrap.appendChild(timer);
  }
  if (screenMode !== "test") {
    wrap.appendChild(renderSupportSettings(supportSettings, onSupportSettingsChange));
  }
  return wrap;
}

function renderModeEntries(
  root: HTMLElement,
  onSelectMode: (mode: "study" | "review" | "test") => void
): void {
  const section = element("section", "study-launcher-mode-section learning-mode-section");
  section.setAttribute("aria-label", "Learning modes");
  section.appendChild(element("span", "study-launcher-mode-label", "Choose a mode"));
  const group = element("div", "study-launcher-mode-switch learning-mode-entries");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Study, Review and Test modes");
  for (const option of [
    { id: "study", label: "Study", detail: "Read a lesson" },
    { id: "review", label: "Review", detail: "Practice with hints" },
    { id: "test", label: "Test", detail: "Graded attempt" }
  ] as const) {
    const button = element("button", "study-launcher-mode-choice learning-mode-entry");
    button.type = "button";
    button.dataset.learningMode = option.id;
    button.setAttribute("aria-label", `Open ${option.label} mode`);
    button.append(
      element("span", "learning-mode-entry-label", option.label),
      element("span", "learning-mode-entry-detail", option.detail)
    );
    button.addEventListener("click", () => onSelectMode(option.id));
    group.appendChild(button);
  }
  section.appendChild(group);
  root.appendChild(section);
}

function renderTestMasterySection(
  root: HTMLElement,
  testMastery: readonly StudyLauncherTestMasteryTopic[]
): void {
  if (testMastery.length === 0) return;
  const section = element("section", "study-test-mastery");
  section.setAttribute("aria-label", "Test mastery");
  section.appendChild(element("h2", "study-home-section-title", "Test mastery"));
  section.appendChild(element(
    "p",
    "study-test-mastery-rule",
    "A topic is mastered after two passed Tests at least 24 hours apart, each at 80% or more."
  ));
  const list = element("ul", "study-test-mastery-list");
  for (const topic of testMastery) {
    const status = topic.mastered
      ? "Mastered"
      : `${topic.passedTests} of 2 passed Tests (${topic.totalTests} recorded)`;
    list.appendChild(element("li", "study-test-mastery-item", `${topic.title}: ${status}`));
  }
  section.appendChild(list);
  root.appendChild(section);
}

function sessionControlsNotice(root: HTMLElement, excludedActivities: readonly string[]): void {
  root.appendChild(element(
    "p",
    "study-launcher-requirement study-launcher-test-exclusions",
    "Not included in this Test: " + excludedActivities.join(", ") + ". These selections are preserved for your next Study session."
  ));
}

function studyTargetTitleFor(flowState: LearnerFlowState): string {
  const { nextAction, mastery } = flowState;
  if (nextAction.kind === "review-due") return nextAction.label.replace(/^Review:\s*/, "") || nextAction.label;
  if (nextAction.kind === "practice-weak-topic") return nextAction.label.replace(/^Practice\s+/, "") || nextAction.label;
  const titles = mastery.entries.map(entry => entry.title).filter(Boolean);
  if (titles.length === 0) {
    return nextAction.kind === "choose-activities" || nextAction.kind === "select-scope"
      ? "No study target selected"
      : "Selected activities";
  }
  if (titles.length <= 2) return titles.join(", ");
  return `${titles[0]} and ${titles.length - 1} more topics`;
}

function buildTopicScopeText(
  topicCount: number,
  topicTitles: readonly string[],
  mcqBankCount: number
): string {
  const titles = topicTitles.filter(Boolean);
  const topicText = titles.length > 0
    ? (titles.length <= 3 ? titles.join(", ") : `${titles.slice(0, 3).join(", ")} +${titles.length - 3} more`)
    : topicCount > 0 ? `${topicCount} selected` : "none selected";
  const bankText = mcqBankCount > 0
    ? `${mcqBankCount} question ${mcqBankCount === 1 ? "bank" : "banks"} selected`
    : "no question bank selected";
  return `Topic scope: ${topicText} · ${bankText}.`;
}

function buildSessionGoalText(nextAction: LearnerFlowState["nextAction"], questionCount: number): string {
  const count = typeof questionCount === "number" && Number.isFinite(questionCount)
    ? Math.max(1, Math.min(10000, Math.trunc(questionCount)))
    : FLOW_SHORT_SESSION_QUESTION_COUNT;
  const goalLabel = nextAction.kind === "choose-activities"
    ? "select activities to begin"
    : nextAction.label;
  return `Study goal: ${goalLabel}. Expected length: ${count} ${count === 1 ? "question" : "questions"}.`;
}

function buildSessionSummaryText(
  available: readonly StudyActivityDefinition[],
  eligible: readonly StudyActivityDefinition[],
  mcqQuestionCountMax: number,
  questionCount: number
): string {
  const mcqSelected = eligible.some(activity => activity.id === "mcq");
  const mcqOnly = eligible.length === 1 && eligible[0]?.id === "mcq";
  if (eligible.length === 0 && available.length === 1 && available[0]?.id === "mcq" && mcqQuestionCountMax === 0) {
    return "The selected MCQ banks contain no available questions.";
  }
  if (mcqOnly && mcqQuestionCountMax < questionCount) {
    return mcqQuestionCountMax > 0
      ? `MCQ-only scope contains ${mcqQuestionCountMax} unique available questions; this session will be capped at ${mcqQuestionCountMax}.`
      : "The selected MCQ banks contain no available questions.";
  }
  if (mcqSelected && !mcqOnly && mcqQuestionCountMax < questionCount) {
    return mcqQuestionCountMax > 0
      ? `MCQ scope contains ${mcqQuestionCountMax} available questions; the other selected activities will fill the remaining session quota.`
      : "No selected MCQ questions are available; the other selected activities will fill the session quota.";
  }
  return `Session quota: ${questionCount} questions. MCQ questions are counted individually; other selected activities contribute one question per task.`;
}

/**
 * Present selected activity types as one learner-controlled Study/Test session.
 * Study/Test is a separate launch preference; it never rewrites sidebar mode selection.
 */
export function renderStudyLauncherView(
  root: HTMLElement | null,
  {
    screenMode,
    onSelectMode = () => {},
    testMastery = [],
    topicMastery = [],
    progress = { done: 0, left: 0, recentSessions: [] },
    weakSpots = [],
    flowState,
    topicCount = 0,
    mcqBankCount = 0,
    mcqQuestionCountMax = 10000,
    selectedActivityTypes = [],
    launchMode = "study",
    sessionSettings = { questionCount: FLOW_SHORT_SESSION_QUESTION_COUNT, testTimerSeconds: 0 },
    supportSettings = DEFAULT_STUDY_SUPPORT_SETTINGS,
    onLaunchModeChange = () => {},
    onSessionSettingsChange = () => {},
    onSupportSettingsChange = () => {},
    onStart = () => {},
    onOpenLesson,
    onOpenActivities = () => {},
    onOpenTopics = () => {},
    onOpenReviewLater = () => {},
    onOpenLearningCheck = () => {},
    onOpenMastery = () => {},
    onOpenAtlas = () => {},
    onOpenMockExam = () => {}
  }: StudyLauncherOptions = {}
): StudyLauncherSummary {
  if (!root) throw new TypeError("A Study activity launcher root element is required.");
  if (launchMode !== "study" && launchMode !== "test" && launchMode !== "quick") {
    throw new TypeError("Study launcher mode must be study or test.");
  }
  root.replaceChildren();
  root.classList.add("study-launcher");
  const modeScreen = screenMode === "home" || screenMode === "review" || screenMode === "test";
  const titleText = screenMode === "home" ? "Home" : screenMode === "review" ? "Review" : screenMode === "test" ? "Test" : "Study";
  const bounds = modeScreen && screenMode ? questionBoundsForMode(screenMode) : undefined;
  const effectiveSessionSettings: StudySessionSettings = bounds
    ? { ...sessionSettings, questionCount: clampQuestionCount(sessionSettings.questionCount, bounds.min, bounds.max, bounds.fallback) }
    : sessionSettings;
  const effectiveFlowState: LearnerFlowState = flowState
    ? { ...flowState, sessionShape: recommendSessionShape(sessionSettings.questionCount) }
    : computeLearnerFlowState({
      selectedActivityTypes,
      topicCount,
      mcqBankCount,
      mcqQuestionCountMax,
      sessionSettings,
      launchMode,
      topicMastery: topicMastery.map(topic => ({
        id: topic.id,
        title: topic.title,
        mastery: topic.mastery,
        ...(topic.hasEvidence !== undefined ? { hasEvidence: topic.hasEvidence } : {}),
        ...(topic.attempts !== undefined ? { attempts: topic.attempts } : {}),
        ...(topic.previousMastery !== undefined ? { previousMastery: topic.previousMastery } : {})
      }))
    });

  const header = element("header", "study-launcher-header primer-page-header");
  const breadcrumbs = element("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = element("ol");
  const homeCrumb = element("li");
  const homeLink = element("a", "", "Home");
  homeLink.href = "#view-study";
  homeCrumb.appendChild(homeLink);
  const currentCrumb = element("li", "", titleText);
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(element("h1", "study-launcher-title", titleText));
  header.append(breadcrumbs, heading);
  root.appendChild(header);
  if (screenMode === "review" || screenMode === "test") {
    root.appendChild(element(
      "p",
      "study-launcher-mode-description learning-mode-description",
      screenMode === "test"
        ? "Graded attempt with no hints. Choose 10 to 20 questions. There is no time limit."
        : "Immediate checks, hints and worked examples. Choose 5 to 10 questions."
    ));
  }

  const nextAction = effectiveFlowState.nextAction;
  const home = element("section", "study-home-summary");
  home.setAttribute("aria-label", "Current study target");
  const target = element("section", "study-home-target");
  target.setAttribute("aria-label", "Study target");
  target.append(
    element("p", "study-home-eyebrow", "Study target"),
    element("h2", "study-home-target-title", studyTargetTitleFor(effectiveFlowState)),
    element(
      "p",
      "study-home-next-action",
      `Next: ${nextAction.label}. ${nextAction.detail}`
    )
  );
  if (nextAction.kind === "select-scope" || nextAction.kind === "choose-activities") {
    const flowAction = element("button", "study-flow-next-action-button btn btn-primary", nextAction.label);
    flowAction.type = "button";
    flowAction.setAttribute("aria-label", nextAction.label);
    flowAction.addEventListener("click", nextAction.target === "curriculum" ? onOpenTopics : onOpenActivities);
    target.appendChild(flowAction);
  }
  if (screenMode === "home") {
    const changeScope = element("button", "btn study-launcher-change-scope study-home-change-scope", "Change topic scope");
    changeScope.type = "button";
    changeScope.setAttribute("aria-label", "Change topic scope");
    changeScope.addEventListener("click", onOpenTopics);
    target.appendChild(changeScope);
  }
  home.appendChild(target);

  const masterySection = element("section", "study-home-mastery-section");
  masterySection.setAttribute("aria-label", "Mastery state");
  masterySection.append(
    element("h2", "study-home-section-title", "Mastery state"),
    element("p", "study-home-mastery-state", effectiveFlowState.mastery.summary)
  );
  const masteryList = element("ul", "study-home-mastery");
  masteryList.setAttribute("aria-label", "Topic mastery");
  if (effectiveFlowState.mastery.entries.length === 0) {
    masteryList.append(element("li", "study-home-mastery-item", "No topic mastery recorded yet."));
  } else {
    for (const entry of effectiveFlowState.mastery.entries) {
      const trendText = entry.trend === "unknown" ? "" : `, ${entry.trend}`;
      masteryList.append(element(
        "li",
        "study-home-mastery-item",
        `${entry.title}: ${Math.round(entry.mastery * 100)}% (${entry.label}${trendText})`
      ));
    }
  }
  masterySection.append(masteryList);

  const progressSummary = element("p", "study-progress-summary", "Progress: " + progress.done + " done, " + progress.left + " left.");
  masterySection.append(progressSummary);
  masterySection.append(element("p", "study-mastery-definition", `Mastered means reaching at least ${Math.round(FLOW_MASTERY_CRITERION * 100)}% mastery.`));
  const weakSpotList = element("ul", "study-mastery-weak-spots");
  weakSpotList.setAttribute("aria-label", "Weak spots");
  if (weakSpots.length === 0) {
    weakSpotList.append(element("li", "study-mastery-weak-spot", "No weak spots identified."));
  } else {
    for (const spot of weakSpots) weakSpotList.append(element("li", "study-mastery-weak-spot", spot));
  }
  masterySection.append(weakSpotList);
  home.appendChild(masterySection);

  const flowDetails = element("details", "study-home-secondary study-flow-details");
  flowDetails.appendChild(element("summary", "study-home-secondary-summary", "Session flow details"));
  const flowSummary = element("section", "study-flow-summary");
  flowSummary.setAttribute("aria-label", "Session flow");
  flowSummary.dataset.flowPolicyVersion = effectiveFlowState.policyVersion;
  flowSummary.dataset.flowRules = effectiveFlowState.rules.map(rule => rule.id).join(",");
  flowSummary.setAttribute("data-flow-policy-version", effectiveFlowState.policyVersion);
  const flowSessionShapeNode = element("p", "study-flow-session-shape", `Session shape: ${effectiveFlowState.sessionShape.guidance}`);
  flowSummary.append(
    element("p", "study-flow-next-action", `Next action: ${nextAction.label}. ${nextAction.detail}`),
    element(
      "p",
      "study-flow-challenge",
      `Challenge: ${effectiveFlowState.challenge.base.label}. ${effectiveFlowState.challenge.guidance}`
    ),
    element(
      "p",
      "study-flow-success-target",
      `Target success rate: about ${Math.round(FLOW_TARGET_SUCCESS_RATE * 100)}% (plain default; no direct citation in docs/learning-ux-evidence.md).`
    ),
    flowSessionShapeNode,
    element("p", "study-flow-review-summary", effectiveFlowState.review.summary)
  );
  const reviewList = element("ul", "study-flow-review-items");
  reviewList.setAttribute("aria-label", "Spaced review due");
  if (effectiveFlowState.review.items.length === 0) {
    reviewList.append(element("li", "study-flow-review-item", "No spaced review due."));
  } else {
    for (const item of effectiveFlowState.review.items) {
      reviewList.append(element(
        "li",
        "study-flow-review-item",
        `${item.title}: ${item.dueReason}`
      ));
    }
  }
  flowSummary.append(reviewList);
  flowDetails.appendChild(flowSummary);
  home.appendChild(flowDetails);

  const sessionsDetails = element("details", "study-home-secondary study-home-sessions-details");
  sessionsDetails.appendChild(element("summary", "study-home-secondary-summary", "Recent sessions"));
  const sessions = element("ul", "study-progress-sessions");
  sessions.setAttribute("aria-label", "Recent sessions");
  if (progress.recentSessions.length === 0) {
    sessions.append(element("li", "study-progress-session", "No recent sessions."));
  } else {
    for (const session of progress.recentSessions) sessions.append(element("li", "study-progress-session", session));
  }
  sessionsDetails.appendChild(sessions);
  home.appendChild(sessionsDetails);

  root.appendChild(home);

  if (screenMode === "home") {
    renderModeEntries(root, onSelectMode);
  } else if (!modeScreen) {
    renderLaunchModeSelector(root, launchMode, onLaunchModeChange);
  }
  if (modeScreen) renderTestMasterySection(root, testMastery);

  const testActivities = new Set<StudyActivityType>(["problem", "mcq"]);
  const available = selectedActivityTypes.flatMap(id => {
    const activity = STUDY_ACTIVITY_DEFINITIONS.find(candidate => candidate.id === id);
    return activity && (launchMode !== "test" || testActivities.has(activity.id)) ? [activity] : [];
  });
  const eligible = available.filter(activity =>
    activity.scope === "none" ||
    (activity.scope === "topics" && topicCount > 0) ||
    (activity.scope === "banks" && mcqBankCount > 0 && mcqQuestionCountMax > 0)
  );
  const unavailable = available.filter(activity => !eligible.includes(activity));
  const list = element("section", "study-launcher-list primer-action-list");
  list.setAttribute("aria-label", launchMode === "test" ? "Available test activities" : "Available study activities");
  list.setAttribute("role", "list");

  if (available.length === 0) {
    const empty = element("div", "study-launcher-empty primer-blankslate");
    const emptyIcon = element("div", "primer-blankslate-icon");
    emptyIcon.appendChild(createOcticon("book", { size: 24 }));
    const headingText = launchMode === "test" ? "No test activities selected" : "No activities selected";
    const bodyText = launchMode === "test"
      ? selectedActivityTypes.length > 0
        ? "Test supports Problem solving and MCQ Review only. Your selected Study-only activities remain selected for your next Study session."
        : "Test supports Problem solving and MCQ Review. Choose one or both as activities for this session."
      : "Choose one or more activities for your next session. Study or Test controls how the session is conducted.";
    empty.append(emptyIcon, element("h2", "primer-blankslate-title", headingText));
    empty.appendChild(element("p", "", bodyText));
    const choose = element("button", "study-launcher-empty-action", "Choose activities");
    choose.type = "button";
    choose.appendChild(createOcticon("arrow-right"));
    choose.addEventListener("click", onOpenActivities);
    empty.appendChild(choose);
    root.appendChild(empty);
  }

  for (const activity of available) {
    const item = element("article", "study-launcher-item primer-action-list-item");
    item.setAttribute("role", "listitem");
    item.dataset.activityType = activity.id;
    item.setAttribute("data-activity-type", activity.id);
    const copy = element("div", "study-launcher-copy");
    copy.append(
      element("h2", "study-launcher-item-title", activity.title),
      element("p", "study-launcher-item-detail", activity.detail)
    );
    const missingScope = activity.scope === "topics" && topicCount === 0
      ? "Select at least one curriculum topic first."
      : activity.scope === "banks" && mcqBankCount === 0
        ? "Select at least one question bank first."
        : activity.scope === "banks" && mcqQuestionCountMax === 0
          ? "The selected question banks contain no available questions."
          : "";
    item.appendChild(copy);
    if (missingScope) item.appendChild(element("p", "study-launcher-requirement", missingScope));
    list.appendChild(item);
  }

  if (available.length > 0) root.appendChild(list);

  if (launchMode === "test") {
    const testOnlyActivities = selectedActivityTypes
      .filter(id => !testActivities.has(id))
      .map(id => STUDY_ACTIVITY_DEFINITIONS.find(activity => activity.id === id)?.title)
      .filter((label): label is string => Boolean(label));
    if (testOnlyActivities.length > 0) {
      sessionControlsNotice(root, testOnlyActivities);
    }
  }

  const sessionControls = element("section", "study-launcher-session-controls");
  sessionControls.setAttribute("aria-label", "Session start");
  const goalNode = element("p", "study-launcher-goal", buildSessionGoalText(nextAction, effectiveSessionSettings.questionCount));
  sessionControls.appendChild(goalNode);
  const scopeSummary = element(
    "p",
    "study-launcher-scope-summary",
    buildTopicScopeText(topicCount, effectiveFlowState.mastery.entries.map(entry => entry.title), mcqBankCount)
  );
  scopeSummary.id = "study-launcher-scope-summary";
  sessionControls.appendChild(scopeSummary);
  let summary: HTMLParagraphElement | null = null;
  const onSettingsChange = (patch: Partial<StudySessionSettings>): StudyPreferenceResult<StudySessionSettings> | void => {
    const saved = onSessionSettingsChange(patch);
    if (saved?.success !== false) {
      Object.assign(sessionSettings, patch);
      if (bounds) {
        const clamped = clampQuestionCount(sessionSettings.questionCount, bounds.min, bounds.max, bounds.fallback);
        sessionSettings.questionCount = clamped;
        effectiveSessionSettings.questionCount = clamped;
      }
    }
    if (summary) summary.textContent = buildSessionSummaryText(available, eligible, mcqQuestionCountMax, effectiveSessionSettings.questionCount);
    goalNode.textContent = buildSessionGoalText(nextAction, effectiveSessionSettings.questionCount);
    flowSessionShapeNode.textContent = `Session shape: ${recommendSessionShape(effectiveSessionSettings.questionCount).guidance}`;
    return saved;
  };
  sessionControls.appendChild(renderSessionSettings(launchMode, effectiveSessionSettings, supportSettings, onSettingsChange, onSupportSettingsChange, screenMode, bounds));
  summary = bounds
    ? element("p", "study-launcher-session-summary", buildSessionSummaryText(available, eligible, mcqQuestionCountMax, effectiveSessionSettings.questionCount))
    : element("p", "study-launcher-session-summary", buildSessionSummaryText(available, eligible, mcqQuestionCountMax, sessionSettings.questionCount));
  sessionControls.appendChild(summary);

  if (unavailable.length > 0) {
    sessionControls.appendChild(element("p", "study-launcher-requirement",
      `These selected activities have no available scope and will be omitted from this session: ${unavailable.map(activity => activity.title).join(", ")}.`
    ));
  }
  const startLabel = screenMode === "test" || (!screenMode && launchMode === "test")
    ? "Start Test session"
    : screenMode === "home" || screenMode === "review"
      ? "Start Review session"
      : launchMode === "quick" ? "Start Quick session" : "Start Study session";
  const start = element("button", "study-launcher-start btn btn-primary", startLabel);
  start.type = "button";
  start.setAttribute("aria-label", startLabel);
  start.appendChild(createOcticon("arrow-right"));
  start.disabled = eligible.length === 0;
  if (available.length === 0) start.title = "Select at least one activity.";
  else if (eligible.length === 0) start.title = "At least one selected activity needs an available curriculum or question-bank scope.";
  start.addEventListener("click", () => {
    const activityTypes = eligible.map(activity => activity.id);
    if (bounds) {
      onStart({
        activityTypes,
        questionQuota: clampQuestionCount(effectiveSessionSettings.questionCount, bounds.min, bounds.max, bounds.fallback)
      });
      return;
    }
    onStart({ activityTypes, questionQuota: sessionSettings.questionCount });
  });
  if (typeof onOpenLesson === "function") {
    const learn = element("button", "study-launcher-learn btn", "Learn");
    learn.type = "button";
    learn.setAttribute("aria-label", "Learn");
    learn.addEventListener("click", onOpenLesson);
    sessionControls.appendChild(learn);
  }

  sessionControls.appendChild(start);

  root.appendChild(sessionControls);

  const studySurfacesHost = typeof document.getElementById === "function"
    ? document.getElementById("study-surfaces")
    : null;
  renderStudySecondarySurfaces(studySurfacesHost, {
    onOpenReviewLater,
    onOpenLearningCheck,
    onOpenMastery,
    onOpenAtlas,
    onOpenMockExam,
    onChangeTopicScope: onOpenTopics,
    scopeSummaryId: "study-launcher-scope-summary"
  });

  return {
    launchMode,
    availableActivityTypes: available.map(activity => activity.id),
    eligibleActivityTypes: eligible.map(activity => activity.id),
    selectedActivityTypes: [...selectedActivityTypes],
    sessionSettings: { ...sessionSettings },
    supportSettings: { ...supportSettings }
  };
}


export interface StudySessionBarActions {
  readonly onSkip: (activityId: string) => void;
  readonly onEnd: () => void;
}

/** Renders the active finite-session progress, timer, and lifecycle controls. */
export function renderStudySessionBar(
  root: HTMLElement | null,
  state: StudySessionState | null,
  actions: StudySessionBarActions
): void {
  if (!root) return;
  if (!state) {
    root.hidden = true;
    root.replaceChildren();
    return;
  }
  root.hidden = false;
  root.replaceChildren();
  const current = getCurrentStudyActivity(state);
  const activityLabels: Readonly<Record<StudyActivityType, string>> = {
    problem: "Problem solving",
    mcq: "Question review",
    "equation-selection": "Equation identification",
    "unit-conversion": "Unit conversion"
  };
  const left = element("div", "study-session-progress");
  left.textContent = current
    ? `Question ${state.cursor + 1} / ${state.queue.length} · ${activityLabels[current.type]}`
    : `Presented ${state.outcomes.length + (state.presentedActivityId ? 1 : 0)} of ${state.queue.length} questions`;
  root.appendChild(left);

  if (state.testDeadlineAt !== null) {
    const timer = element("span", "study-session-timer");
    timer.setAttribute("aria-live", "polite");
    timer.textContent = "Time remaining: " + formatStudySessionTime(
      Math.max(0, Math.ceil((state.testDeadlineAt - Date.now()) / 1000))
    );
    root.appendChild(timer);
  }

  if (!current) return;
  const skip = element("button", "btn", "Skip");
  skip.type = "button";
  skip.disabled = state.presentedActivityId !== current.activityId;
  skip.addEventListener("click", () => actions.onSkip(current.activityId));
  const end = element("button", "btn", "End session");
  end.type = "button";
  end.addEventListener("click", actions.onEnd);
  root.append(skip, end);
}


export interface StudySummaryTestResult {
  readonly correct: number;
  readonly total: number;
  readonly score: number;
  readonly passed: boolean;
  readonly mastered: boolean;
  readonly passedTests: number;
  readonly requiredPasses: number;
  readonly criterion: number;
  readonly requiredGapHours: number;
  readonly recorded: boolean;
}

export interface StudySummaryViewActions {
  readonly onBackToActivities: () => void;
  readonly onChangeTopic?: () => void;
  readonly testResult?: StudySummaryTestResult;
}

/** Renders the deterministic outcome summary for one completed Study/Test session. */
export function renderStudySummaryView(
  root: HTMLElement | null,
  state: StudySessionState,
  actions: StudySummaryViewActions
): void {
  if (!root || !state) return;
  root.replaceChildren();
  root.classList.remove("study-launcher", "equation-selection-activity", "unit-conversion-activity");
  root.classList.add("study-summary");

  const completed = state.outcomes.filter(outcome => outcome.status === "completed").length;
  const skipped = state.outcomes.filter(outcome => outcome.status === "skipped").length;
  const abandoned = state.outcomes.filter(outcome => outcome.status === "abandoned").length;
  const heading = element("h1", "", getStudySessionSummaryHeading(state.plan.launchMode, state.endReason));
  const plannedLabels = getStudySessionActivityLabels(state.queue.map(activity => activity.type));
  const planSummary = element("p", "study-summary-plan",
    formatStudySessionPlanSummary(plannedLabels, state.queue.length));
  const endExplanation = element("p", "study-summary-context",
    getStudySessionEndExplanation(state.endReason, state.plan.launchMode));
  const presented = state.outcomes.length + (state.presentedActivityId ? 1 : 0);
  const outcomeSummary = completed + " completed · " + skipped + " skipped · " + abandoned + " abandoned";
  const summary = element("p", "study-summary-outcomes",
    outcomeSummary + " · " + presented + " of " + state.queue.length + " presented");
  root.append(heading, planSummary, endExplanation, summary);

  const breakdown = element("ul", "study-summary-breakdown");
  const activityLabels: Readonly<Record<StudyActivityType, string>> = {
    problem: "Problem solving",
    mcq: "MCQ review",
    "equation-selection": "Equation identification",
    "unit-conversion": "Unit conversion"
  };
  const activityOrder: readonly StudyActivityType[] = [
    "problem",
    "equation-selection",
    "unit-conversion",
    "mcq"
  ];
  for (const type of activityOrder) {
    const total = state.outcomes.filter(outcome => outcome.type === type).length;
    if (total === 0) continue;
    breakdown.appendChild(element("li", "", `${activityLabels[type]}: ${total}`));
  }

  const unitOutcomes = state.outcomes.filter(outcome => outcome.type === "unit-conversion");
  if (unitOutcomes.length > 0) {
    const completedConversions = unitOutcomes.filter(outcome => outcome.status === "completed").length;
    const conversionAttempts = unitOutcomes.reduce((sum, outcome) => sum + (Number(outcome.attempts) || 0), 0);
    breakdown.appendChild(element(
      "li",
      "",
      `Unit conversions completed: ${completedConversions} / ${unitOutcomes.length} · ${conversionAttempts} answer attempts`
    ));
  }

  const mcqOutcomes = state.outcomes.filter((outcome): outcome is StudyActivityOutcome & { correct: number; total: number } =>
    outcome.type === "mcq" &&
    typeof outcome.correct === "number" && Number.isFinite(outcome.correct) &&
    typeof outcome.total === "number" && Number.isFinite(outcome.total)
  );
  if (mcqOutcomes.length > 0) {
    const correct = mcqOutcomes.reduce((sum, outcome) => sum + outcome.correct, 0);
    const total = mcqOutcomes.reduce((sum, outcome) => sum + outcome.total, 0);
    breakdown.appendChild(element(
      "li",
      "",
      `MCQ answers correct: ${correct} / ${total} (${total ? Math.round(correct / total * 100) : 0}%)`
    ));
  }
  root.appendChild(breakdown);

  if (actions.testResult) {
    const result = actions.testResult;
    const section = element("section", "study-summary-test-result");
    section.setAttribute("aria-label", "Test result");
    section.append(
      element("h2", "study-summary-next-step-heading", "Test result"),
      element(
        "p",
        "study-summary-test-score",
        `Score: ${Math.round(result.score * 100)}% (${Math.round(result.correct * 10) / 10} of ${result.total}) · ${result.passed ? "Passed" : "Not passed"}`
      ),
      element(
        "p",
        "study-summary-test-mastery",
        result.mastered
          ? `Test mastery: Mastered. ${result.passedTests} of ${result.requiredPasses} required passed Tests recorded.`
          : `Test mastery: Not yet mastered. ${result.passedTests} of ${result.requiredPasses} passed Tests recorded. Two passed Tests at ${Math.round(result.criterion * 100)}% or more must be at least ${result.requiredGapHours} hours apart.`
      ),
      element(
        "p",
        "study-summary-test-recorded",
        result.recorded ? "Test record saved on this device." : "Test record could not be saved on this device."
      )
    );
    root.appendChild(section);
  }

  const unpresented = Math.max(0, state.queue.length - presented);
  const nextStepText = state.endReason === "finished-early"
    ? unpresented > 0
      ? `The session stopped with ${unpresented} planned ${unpresented === 1 ? "activity" : "activities"} not yet presented. Return to activity setup to continue the remaining plan or adjust it.`
      : "The session ended before the presented work was fully completed. Review the outcomes above, then choose what to do next."
    : state.endReason === "skip-limit"
      ? "Skipped items gave no mastery credit. Change the topic or start a new session when ready."
    : state.endReason === "test-timeout"
      ? "The time limit ended this Test. Review completed answers separately from unanswered items before setting up another Test."
      : "You reached the end of the planned session. Review the outcomes above, then choose what to practice next.";
  root.append(
    element("h2", "study-summary-next-step-heading", "Next step"),
    element("p", "study-summary-next-step", nextStepText)
  );

  const back = element("button", "btn-generate-next", "Back to study activities");
  back.type = "button";
  back.addEventListener("click", actions.onBackToActivities);
  root.appendChild(back);
  if (actions.onChangeTopic) {
    const changeTopic = element("button", "btn study-summary-change-topic", "Adjust topic scope");
    changeTopic.type = "button";
    changeTopic.addEventListener("click", actions.onChangeTopic);
    root.appendChild(changeTopic);
  }
}
