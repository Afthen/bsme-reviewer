import { STUDY_ROUND_OPTIONS } from "../core/study_session.js";
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function renderStudySetupView(root, {
  topicCount = 0, mcqBankCount = 0, selectedActivityTypes = [], initialRounds = 1,
  resumeAvailable = false, onResume = () => {}, onStart = () => {}, onSelectionChange = () => {}
} = {}) {
  if (!root) throw new TypeError("A Study setup root element is required.");
  root.replaceChildren();
  root.classList.remove("equation-selection-activity", "unit-conversion-activity", "study-summary");
  root.classList.add("study-setup");
  const header = element("header", "study-setup-header");
  header.append(element("p", "activity-eyebrow", "STUDY"),
    element("h1", "study-setup-title", "Build your study session"),
    element("p", "study-setup-description",
      "Choose activities in the Topics & Mastery sidebar, curriculum topics in the tree, and MCQ banks in the question-bank selector."));
  root.appendChild(header);
  if (resumeAvailable) {
    const resume = element("button", "study-resume-button", "Resume previous session");
    resume.type = "button"; resume.addEventListener("click", onResume); root.appendChild(resume);
  }
  const options = element("section", "study-session-options");
  options.appendChild(element("h2", "", "Session length"));
  const label = element("label", "study-rounds-label", "Rounds");
  const rounds = element("select", "study-rounds-select"); rounds.name = "study-rounds";
  for (const value of STUDY_ROUND_OPTIONS) {
    const option = element("option", "", value === 1 ? "1 round" : value + " rounds");
    option.value = String(value); option.selected = value === initialRounds; rounds.appendChild(option);
  }
  label.appendChild(rounds); rounds.addEventListener("change", () => onSelectionChange({ rounds: Number(rounds.value) || 1 }));
  options.appendChild(label); root.appendChild(options);
  const scope = element("p", "study-scope-summary"); root.appendChild(scope);
  const start = element("button", "btn-generate-next study-start", "Start studying"); start.type = "button";
  start.addEventListener("click", () => {
    const types = [...selectedActivityTypes];
    if (!types.length) { scope.textContent = "Select at least one study activity in the sidebar."; return; }
    if (types.some(type => ["problem", "equation-selection"].includes(type)) && topicCount === 0) {
      scope.textContent = "Select at least one curriculum topic in the Topics & Mastery tree."; return;
    }
    if (types.includes("mcq") && mcqBankCount === 0) {
      scope.textContent = "Select at least one MCQ bank from the question-bank selector."; return;
    }
    onStart({ activityTypes: types, rounds: Number(rounds.value) || 1 });
  });
  root.appendChild(start);
  const names = { problem: "Problem generation", mcq: "MCQ", "equation-selection": "Equation identification", "unit-conversion": "Unit conversion" };
  const chosen = selectedActivityTypes.map(type => names[type] || type);
  const requirements = [];
  if (selectedActivityTypes.some(type => ["problem", "equation-selection"].includes(type))) requirements.push(topicCount + " topics");
  if (selectedActivityTypes.includes("mcq")) requirements.push(mcqBankCount + " MCQ banks");
  scope.textContent = chosen.length ? chosen.join(" · ") + (requirements.length ? " — " + requirements.join(" · ") : "") : "No activities selected.";
  return { getSelection: () => ({ activityTypes: [...selectedActivityTypes], rounds: Number(rounds.value) || 1 }) };
}
