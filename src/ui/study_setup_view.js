import { STUDY_ROUND_OPTIONS } from "../core/study_session.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderStudySetupView(root, {
  topicCount = 0,
  mcqBankCount = 0,
  selectedActivityTypes = [],
  initialRounds = 1,
  resumeAvailable = false,
  onResume = () => {},
  onStart = () => {},
  onSelectionChange = () => {}
} = {}) {
  if (!root) throw new TypeError("A Study mode setup root element is required.");
  root.replaceChildren();
  root.classList.add("study-setup", "study-setup-sidebar");

  const header = element("header", "study-setup-header");
  header.append(
    element("h3", "study-setup-title", "Build your study session"),
    element("p", "study-setup-description", "Each selected mode runs as a separate activity in selection order.")
  );
  root.appendChild(header);

  if (resumeAvailable) {
    const resume = element("button", "study-resume-button", "Resume previous session");
    resume.type = "button";
    resume.addEventListener("click", onResume);
    root.appendChild(resume);
  }

  const options = element("section", "study-session-options");
  options.appendChild(element("h4", "", "Session length"));
  const label = element("label", "study-rounds-label", "Rounds");
  const rounds = element("select", "study-rounds-select");
  rounds.name = "study-rounds";
  for (const value of STUDY_ROUND_OPTIONS) {
    const option = element("option", "", value === 1 ? "1 round" : `${value} rounds`);
    option.value = String(value);
    option.selected = value === initialRounds;
    rounds.appendChild(option);
  }
  label.appendChild(rounds);
  rounds.addEventListener("change", () => onSelectionChange({ rounds: Number(rounds.value) || 1 }));
  options.appendChild(label);
  root.appendChild(options);

  const scope = element("p", "study-scope-summary");
  root.appendChild(scope);
  const start = element("button", "btn-generate-next study-start", "Build session");
  start.type = "button";
  start.addEventListener("click", () => {
    const types = [...selectedActivityTypes];
    if (!types.length) {
      scope.textContent = "Select at least one mode above.";
      return;
    }
    if (types.some(type => ["problem", "equation-selection"].includes(type)) && topicCount === 0) {
      scope.textContent = "Select at least one curriculum topic in the mastery tree.";
      return;
    }
    if (types.includes("mcq") && mcqBankCount === 0) {
      scope.textContent = "Select at least one question bank from the header.";
      return;
    }
    onStart({ activityTypes: types, rounds: Number(rounds.value) || 1 });
  });
  root.appendChild(start);

  const names = {
    problem: "Problem generation",
    mcq: "MCQ review",
    "equation-selection": "Equation identification",
    "unit-conversion": "Unit conversion"
  };
  const chosen = selectedActivityTypes.map(type => names[type] || type);
  const requirements = [];
  if (selectedActivityTypes.some(type => ["problem", "equation-selection"].includes(type))) {
    requirements.push(`${topicCount} topics`);
  }
  if (selectedActivityTypes.includes("mcq")) requirements.push(`${mcqBankCount} question banks`);
  scope.textContent = chosen.length
    ? `${chosen.join(" · ")}${requirements.length ? " — " + requirements.join(" · ") : ""}`
    : "No modes selected.";

  return {
    getSelection: () => ({
      activityTypes: [...selectedActivityTypes],
      rounds: Number(rounds.value) || 1
    })
  };
}
