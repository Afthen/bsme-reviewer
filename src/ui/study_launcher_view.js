import { createOcticon } from "./octicons.js";
import { renderMcqLauncherTimerControl } from "./mcq_setup_view.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const ACTIVITIES = Object.freeze([
  {
    id: "problem",
    title: "Problem Generation",
    detail: "Solve a generated engineering problem using the selected curriculum topics.",
    scope: "topics"
  },
  {
    id: "mcq",
    title: "MCQ Review",
    detail: "Review questions from the selected question banks.",
    scope: "banks"
  },
  {
    id: "equation-selection",
    title: "Equation Identification",
    detail: "Choose governing equations and build a valid solution path.",
    scope: "topics"
  },
  {
    id: "unit-conversion",
    title: "Unit Conversion",
    detail: "Practice registered engineering units and conversions.",
    scope: "none"
  }
]);

function renderLaunchModeSelector(root, launchMode, onChange) {
  const section = element("section", "study-launcher-mode-section");
  section.setAttribute("aria-label", "Launch mode");
  const label = element("span", "study-launcher-mode-label", "Mode");
  const group = element("div", "study-launcher-mode-switch primer-segmented-control");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Study or Test mode");

  for (const option of [
    { id: "study", label: "Study" },
    { id: "test", label: "Test" }
  ]) {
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

  section.append(label, group);
  root.appendChild(section);
}

function renderQuestionCountControl(settings, maximum, onChange) {
  const wrap = element("label", "study-launcher-setting study-launcher-question-setting");
  wrap.appendChild(element("span", "study-launcher-setting-label", "Questions"));
  const input = element("input", "study-launcher-number-input");
  input.type = "number";
  input.inputMode = "numeric";
  input.min = "1";
  input.max = String(Math.max(1, maximum));
  input.step = "1";
  input.value = String(Math.max(1, Math.min(Math.trunc(settings.questionCount) || 1, maximum || 1)));
  input.setAttribute("aria-label", "Number of MCQ questions");
  input.addEventListener("change", () => {
    const value = Number(input.value);
    if (!Number.isSafeInteger(value) || value < 1) {
      input.value = String(Math.max(1, Math.min(Math.trunc(settings.questionCount) || 1, maximum || 1)));
      return;
    }
    onChange({ questionCount: Math.min(maximum || value, value) });
  });
  wrap.appendChild(input);
  return wrap;
}

function renderMcqSettings(activity, launchMode, settings, maximum, onChange) {
  if (activity.id !== "mcq") return null;
  const wrap = element("div", "study-launcher-mcq-settings");
  wrap.appendChild(renderQuestionCountControl(settings, maximum, onChange));

  const timerKey = launchMode === "study" ? "studyTimerSeconds" : "testTimerSeconds";
  const timerMode = launchMode === "study" ? "study" : "exam";
  const timerLabel = launchMode === "study" ? "Timer per question" : "Total test timer";
  const timer = element("div", "study-launcher-setting study-launcher-timer-setting");
  timer.appendChild(element("span", "study-launcher-setting-label", timerLabel));
  timer.appendChild(renderMcqLauncherTimerControl(
    timerMode,
    settings[timerKey],
    value => onChange({ [timerKey]: value })
  ));
  wrap.appendChild(timer);
  return wrap;
}

/**
 * Present selected Study Modes as one learner-controlled Study session.
 * Study/Test is a separate launch preference; it never rewrites sidebar mode selection.
 */
export function renderStudyLauncherView(root, {
  topicCount = 0,
  mcqBankCount = 0,
  mcqQuestionCountMax = 10000,
  selectedActivityTypes = [],
  launchMode = "study",
  mcqSettings = { questionCount: 25, studyTimerSeconds: 0, testTimerSeconds: 0 },
  sessionRounds = 1,
  onLaunchModeChange = () => {},
  onMcqSettingsChange = () => {},
  onSessionRoundsChange = () => {},
  onStart = () => {},
  onOpenCurriculum = () => {}
} = {}) {
  if (!root) throw new TypeError("A Study activity launcher root element is required.");
  if (!["study", "test"].includes(launchMode)) {
    throw new TypeError("Study launcher mode must be study or test.");
  }
  root.replaceChildren();
  root.classList.add("study-launcher");

  const header = element("header", "study-launcher-header primer-page-header");
  const breadcrumbs = element("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = element("ol");
  const homeCrumb = element("li");
  const homeLink = element("a", "", "BSME Reviewer");
  homeLink.href = "#view-study";
  homeCrumb.appendChild(homeLink);
  const currentCrumb = element("li", "", "Study");
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(homeCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  const heading = element("div", "primer-page-header-content");
  heading.append(
    element("h1", "study-launcher-title", "Study"),
    element("p", "study-launcher-description", "Choose the modes and curriculum you want to cover. One session cycles through the selected scope; you can end it whenever you are ready.")
  );
  header.append(breadcrumbs, heading);
  root.appendChild(header);

  renderLaunchModeSelector(root, launchMode, onLaunchModeChange);

  const selected = new Set(selectedActivityTypes);
  const testActivities = new Set(["problem", "mcq"]);
  const available = ACTIVITIES.filter(activity =>
    selected.has(activity.id) && (launchMode !== "test" || testActivities.has(activity.id))
  );
  const list = element("section", "study-launcher-list primer-action-list");
  list.setAttribute("aria-label", launchMode === "test" ? "Available test activities" : "Available study activities");
  list.setAttribute("role", "list");

  if (available.length === 0) {
    const empty = element("div", "study-launcher-empty primer-blankslate");
    const emptyIcon = element("div", "primer-blankslate-icon");
    emptyIcon.appendChild(createOcticon("book", { size: 24 }));
    const headingText = launchMode === "test" ? "No test activities selected" : "No study modes selected";
    const bodyText = launchMode === "test"
      ? "Test mode uses Problem Generation and MCQ Review. Select either one in Study Modes."
      : "Choose a study mode to begin. Your selected modes remain available together.";
    empty.append(emptyIcon, element("h2", "primer-blankslate-title", headingText));
    empty.appendChild(element("p", "", bodyText));
    const choose = element("button", "study-launcher-empty-action", "Choose modes");
    choose.type = "button";
    choose.appendChild(createOcticon("arrow-right"));
    choose.addEventListener("click", onOpenCurriculum);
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
    if (activity.id === "mcq") {
      const actions = element("div", "study-launcher-actions");
      actions.appendChild(renderMcqSettings(
        activity,
        launchMode,
        mcqSettings,
        mcqQuestionCountMax,
        onMcqSettingsChange
      ));
      item.appendChild(actions);
    }
    if (missingScope) item.appendChild(element("p", "study-launcher-requirement", missingScope));
    list.appendChild(item);
  }

  if (available.length > 0) root.appendChild(list);

  const sessionControls = element("section", "study-launcher-session-controls");
  sessionControls.setAttribute("aria-label", "Study session goal");
  const goal = element("label", "study-launcher-goal");
  goal.appendChild(element("span", "study-launcher-goal-label", "Session goal"));
  const goalSelect = element("select", "study-launcher-goal-select");
  goalSelect.setAttribute("aria-label", "Number of study cycles");
  for (const rounds of [1, 2, 3, 4, 5]) {
    const option = element("option", "", rounds === 1 ? "1 cycle" : `${rounds} cycles`);
    option.value = String(rounds);
    option.selected = rounds === sessionRounds;
    goalSelect.appendChild(option);
  }
  goalSelect.value = String(sessionRounds);
  goalSelect.addEventListener("change", () => {
    const value = Number(goalSelect.value);
    if (Number.isSafeInteger(value)) onSessionRoundsChange(value);
  });
  goal.appendChild(goalSelect);
  sessionControls.appendChild(goal);

  const scopeProblems = available.filter(activity =>
    (activity.scope === "topics" && topicCount === 0) ||
    (activity.scope === "banks" && (mcqBankCount === 0 || mcqQuestionCountMax === 0))
  );
  const coverage = [];
  if (available.some(activity => activity.scope === "topics")) {
    coverage.push(`${topicCount} selected topic(s) per topic-based mode`);
  }
  if (available.some(activity => activity.id === "mcq")) {
    coverage.push(`${mcqBankCount} selected bank(s) pooled in MCQ Review`);
  }
  if (available.some(activity => activity.id === "unit-conversion")) {
    coverage.push("one Unit Conversion activity");
  }
  const summary = element("p", "study-launcher-session-summary",
    `One cycle: ${coverage.join("; ") || "select at least one Study Mode"}. Goal: ${sessionRounds} cycle(s).`
  );
  sessionControls.appendChild(summary);
  if (scopeProblems.length > 0) {
    sessionControls.appendChild(element("p", "study-launcher-requirement",
      `Complete the required curriculum scope for: ${scopeProblems.map(activity => activity.title).join(", ")}.`
    ));
  }
  const start = element("button", "study-launcher-start btn btn-primary", "Start Study session");
  start.type = "button";
  start.setAttribute("aria-label", "Start Study session");
  start.appendChild(createOcticon("arrow-right"));
  start.disabled = available.length === 0 || scopeProblems.length > 0;
  if (available.length === 0) start.title = "Select at least one Study Mode.";
  else if (scopeProblems.length > 0) start.title = "Complete the required curriculum selection before starting.";
  start.addEventListener("click", () => onStart({
    activityTypes: available.map(activity => activity.id),
    rounds: sessionRounds
  }));
  sessionControls.appendChild(start);
  root.appendChild(sessionControls);

  return {
    launchMode,
    availableActivityTypes: available.map(activity => activity.id),
    selectedActivityTypes: [...selected],
    sessionRounds
  };
}
