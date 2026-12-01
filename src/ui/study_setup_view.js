import { STUDY_RECIPES, STUDY_ROUND_OPTIONS } from "../core/study_session.js";

const PRESETS = Object.freeze([
  { id: "balanced-mix", title: "Balanced", detail: "Problem → equation choice → unit conversion → MCQ" },
  { id: "recall-choose-apply", title: "Recall → Choose → Apply", detail: "MCQ recall, then choose equations, then solve" },
  { id: "problem-focus", title: "Problem focus", detail: "Work through generated engineering problems" },
  { id: "equation-selection", title: "Equation identification", detail: "Build the correct equation path without calculating" },
  { id: "unit-conversion", title: "Unit conversion", detail: "Practice registered units, scales, and temperature offsets" },
  { id: "mcq-focus", title: "MCQ focus", detail: "Review selected question banks" }
]);

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderStudySetupView(root, {
  topicCount = 0,
  mcqBankCount = 0,
  initialRecipe = "balanced-mix",
  initialRounds = 1,
  resumeAvailable = false,
  onResume = () => {},
  onStart = () => {},
  onSelectionChange = () => {}
} = {}) {
  if (!root) throw new TypeError("A Study setup root element is required.");
  if (!STUDY_RECIPES[initialRecipe]) initialRecipe = "balanced-mix";

  root.replaceChildren();
  root.classList.remove("equation-selection-activity", "unit-conversion-activity", "study-summary");
  root.classList.add("study-setup");

  const header = element("header", "study-setup-header");
  header.append(
    element("p", "activity-eyebrow", "STUDY"),
    element("h1", "study-setup-title", "Build your study session"),
    element("p", "study-setup-description",
      "Choose topics from the Study tags in the sidebar, then mix problem solving, equation identification, and question-bank review.")
  );
  root.appendChild(header);

  if (resumeAvailable) {
    const resume = element("button", "study-resume-button", "Resume previous session");
    resume.type = "button";
    resume.addEventListener("click", onResume);
    root.appendChild(resume);
  }

  const presetSection = element("section", "study-preset-section");
  presetSection.appendChild(element("h2", "", "Choose a learning path"));
  const presetGrid = element("div", "study-preset-grid");
  let selectedRecipe = initialRecipe;
  const presetButtons = new Map();

  for (const preset of PRESETS) {
    const button = element("button", "study-preset-card");
    button.type = "button";
    button.dataset.recipe = preset.id;
    button.setAttribute("aria-pressed", String(preset.id === selectedRecipe));
    button.append(
      element("strong", "study-preset-title", preset.title),
      element("span", "study-preset-detail", preset.detail)
    );
    if (preset.id === selectedRecipe) button.classList.add("is-selected");
    button.addEventListener("click", () => {
      selectedRecipe = preset.id;
      for (const [id, option] of presetButtons) {
        const active = id === selectedRecipe;
        option.classList.toggle("is-selected", active);
        option.setAttribute("aria-pressed", String(active));
      }
      updateScope();
      onSelectionChange({ recipe: selectedRecipe, rounds: Number(rounds.value) || 1 });
    });
    presetButtons.set(preset.id, button);
    presetGrid.appendChild(button);
  }
  presetSection.appendChild(presetGrid);
  root.appendChild(presetSection);

  const options = element("section", "study-session-options");
  options.appendChild(element("h2", "", "Session length"));
  const roundsLabel = element("label", "study-rounds-label", "Rounds");
  const rounds = element("select", "study-rounds-select");
  rounds.name = "study-rounds";
  for (const value of STUDY_ROUND_OPTIONS) {
    const option = element("option", "", value === 1 ? "1 round" : `${value} rounds`);
    option.value = String(value);
    option.selected = value === initialRounds;
    rounds.appendChild(option);
  }
  roundsLabel.appendChild(rounds);
  rounds.addEventListener("change", () => {
    onSelectionChange({ recipe: selectedRecipe, rounds: Number(rounds.value) || 1 });
  });
  options.appendChild(roundsLabel);
  root.appendChild(options);

  const scope = element("p", "study-scope-summary");
  root.appendChild(scope);
  const start = element("button", "btn-generate-next study-start", "Start studying");
  start.type = "button";
  start.addEventListener("click", () => {
    const recipe = STUDY_RECIPES[selectedRecipe];
    const requiresTopics = recipe.some(item => ["problem", "equation-selection"].includes(item.type));
    const requiresBanks = recipe.some(item => item.type === "mcq");
    if (requiresTopics && topicCount === 0) {
      scope.textContent = "Select at least one topic in the Topics & Mastery sidebar first.";
      return;
    }
    if (requiresBanks && mcqBankCount === 0) {
      scope.textContent = "Select at least one MCQ bank from the question-bank selector first.";
      return;
    }
    const selection = { recipe: selectedRecipe, rounds: Number(rounds.value) || 1 };
    onSelectionChange(selection);
    onStart(selection);
  });
  root.appendChild(start);

  function updateScope() {
    const recipe = STUDY_RECIPES[selectedRecipe];
    const needsTopics = recipe.some(item => ["problem", "equation-selection"].includes(item.type));
    const needsBanks = recipe.some(item => item.type === "mcq");
    const parts = [];
    if (needsTopics) parts.push(`${topicCount} topic${topicCount === 1 ? "" : "s"} selected`);
    if (needsBanks) parts.push(`${mcqBankCount} MCQ bank${mcqBankCount === 1 ? "" : "s"} selected`);
    scope.textContent = parts.join(" · ") || "This path has no selected source material.";
  }
  updateScope();

  return {
    getSelection: () => ({ recipe: selectedRecipe, rounds: Number(rounds.value) || 1 })
  };
}
