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

/**
 * Present selected Study Modes as directly launchable activities.
 * Mode selection itself is owned and persisted by the sidebar selector.
 */
export function renderStudyLauncherView(root, {
  topicCount = 0,
  mcqBankCount = 0,
  selectedActivityTypes = [],
  resumeAvailable = false,
  onResume = () => {},
  onStart = () => {},
  onOpenCurriculum = () => {}
} = {}) {
  if (!root) throw new TypeError("A Study activity launcher root element is required.");
  root.replaceChildren();
  root.classList.add("study-launcher");

  const header = element("header", "study-launcher-header");
  header.append(
    element("h1", "study-launcher-title", "Study"),
    element("p", "study-launcher-description", "Start any enabled activity. Your selected modes remain available together.")
  );
  root.appendChild(header);

  if (resumeAvailable) {
    const resume = element("button", "study-resume-button", "Resume previous activity");
    resume.type = "button";
    resume.addEventListener("click", onResume);
    root.appendChild(resume);
  }

  const selected = new Set(selectedActivityTypes);
  const list = element("section", "study-launcher-list");
  list.setAttribute("aria-label", "Available study activities");

  const available = ACTIVITIES.filter(activity => selected.has(activity.id));
  if (available.length === 0) {
    const empty = element("div", "study-launcher-empty");
    empty.appendChild(element("p", "", "Choose a study mode to begin. Your selected modes remain available together."));
    const choose = element("button", "study-launcher-empty-action", "Choose modes");
    choose.type = "button";
    choose.addEventListener("click", onOpenCurriculum);
    empty.appendChild(choose);
    root.appendChild(empty);
  }

  for (const activity of available) {
    const item = element("article", "study-launcher-item");
    item.dataset.activityType = activity.id;
    item.setAttribute("data-activity-type", activity.id);
    const copy = element("div", "study-launcher-copy");
    copy.append(
      element("h2", "study-launcher-item-title", activity.title),
      element("p", "study-launcher-item-detail", activity.detail)
    );
    const button = element("button", "study-launcher-start", "Start");
    button.type = "button";
    const missingScope = activity.scope === "topics" && topicCount === 0
      ? "Select at least one curriculum topic first."
      : activity.scope === "banks" && mcqBankCount === 0
        ? "Select at least one question bank first."
        : "";
    const blockedByResume = resumeAvailable;
    button.disabled = Boolean(missingScope) || blockedByResume;
    if (missingScope) button.title = missingScope;
    else if (blockedByResume) button.title = "Resume the previous activity before starting another.";
    button.addEventListener("click", () => onStart(activity.id));
    item.append(copy, button);
    if (missingScope) item.appendChild(element("p", "study-launcher-requirement", missingScope));
    else if (blockedByResume) item.appendChild(element("p", "study-launcher-requirement", "Resume the previous activity before starting another."));
    list.appendChild(item);
  }

  if (available.length > 0) root.appendChild(list);
  return { availableActivityTypes: available.map(activity => activity.id) };
}
