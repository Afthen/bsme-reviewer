/**
 * Learner-facing equation identification activity.
 *
 * The activity is symbolic: it reveals no generated numeric values or reference
 * solution. The validator decides whether each selected relation is currently
 * applicable from the givens and previously derived variables.
 */
import { validateEquationPath } from "../core/equation_path.js";

function variableLabel(key, varsDb = {}) {
  const meta = varsDb[key] || {};
  const symbol = meta.symbol || key;
  const name = meta.name || key;
  return name === symbol ? symbol : `${name} (${symbol})`;
}

function relationFormula(relation, systemMode) {
  return relation?.variants?.[systemMode]?.baseFormula ||
    relation?.baseFormula ||
    (relation?.canonical
      ? `${relation.canonical.lhs} = ${relation.canonical.rhs}`
      : relation?.id || "");
}

function setMathText(element, formula) {
  element.textContent = `$${formula}$`;
}

function typeset(root) {
  if (typeof window !== "undefined" && typeof window.renderMathInElement === "function") {
    window.renderMathInElement(root, {
      delimiters: [{ left: "$", right: "$", display: false }],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    });
  }
}

function appendText(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

function renderSelected(root, selectedIds, relationById, systemMode) {
  const list = document.createElement("ol");
  list.className = "equation-selection-chosen";
  selectedIds.forEach(id => {
    const relation = relationById.get(id);
    const item = document.createElement("li");
    const formula = document.createElement("span");
    setMathText(formula, relationFormula(relation, systemMode) || id);
    item.appendChild(formula);
    list.appendChild(item);
  });
  root.appendChild(list);
}

/**
 * Render one equation-selection exercise.
 *
 * onAttempt receives { masteryId, success, eventId } for every assessed choice.
 * onComplete receives the validated symbolic path after its target is reached.
 */
export function renderEquationSelectionView(root, exercise, {
  activityId = "equation-selection",
  initialSelectedEquationIds = [],
  onAttempt = () => {},
  onSnapshot = () => {},
  onComplete = () => {}
} = {}) {
  if (!root || !exercise || !Array.isArray(exercise.relations)) {
    throw new TypeError("A root element and valid equation-selection exercise are required.");
  }

  const relations = exercise.relations;
  const relationById = new Map(relations.map(relation => [relation.id, relation]));
  const selectedIds = [];
  const assessed = new Set();
  let complete = false;

  root.replaceChildren();
  root.classList?.remove("study-setup", "unit-conversion-activity", "study-summary");
  root.classList?.add("equation-selection-activity");

  const header = document.createElement("div");
  header.className = "equation-selection-header";
  appendText(header, "p", "activity-eyebrow", "EQUATION IDENTIFICATION");
  appendText(header, "h2", "activity-title", "Which equations get you there?");
  appendText(header, "p", "activity-instructions",
    "Start with the given quantities. Select equations in the order you would use them until every target can be determined.");
  root.appendChild(header);

  const scope = document.createElement("div");
  scope.className = "equation-selection-scope";
  appendText(scope, "h3", "", "Given");
  appendText(scope, "p", "equation-selection-variables",
    exercise.givens.map(key => variableLabel(key, exercise.varsDb)).join(" · "));
  appendText(scope, "h3", "", "Determine");
  appendText(scope, "p", "equation-selection-variables",
    exercise.targets.map(key => variableLabel(key, exercise.varsDb)).join(" · "));
  root.appendChild(scope);

  const progress = appendText(root, "p", "equation-selection-progress",
    `0 equations selected · ${exercise.targets.length} target${exercise.targets.length === 1 ? "" : "s"}`);
  const chosen = document.createElement("div");
  chosen.className = "equation-selection-chosen-wrap";
  root.appendChild(chosen);
  const controls = document.createElement("div");
  controls.className = "equation-selection-controls";
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "btn equation-selection-undo";
  undo.textContent = "Undo last choice";
  undo.disabled = true;
  controls.appendChild(undo);
  root.appendChild(controls);
  const feedback = appendText(root, "p", "equation-selection-feedback", "Choose the first applicable equation.");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  const candidates = document.createElement("div");
  candidates.className = "equation-selection-candidates";
  appendText(candidates, "h3", "", "Available equations");
  root.appendChild(candidates);

  const eventId = (equationId, attempt) => `${activityId}:${equationId}:${attempt}`;
  const renderChosen = () => {
    chosen.replaceChildren();
    renderSelected(chosen, selectedIds, relationById, exercise.systemMode);
    undo.disabled = selectedIds.length === 0 || complete;
    progress.textContent = `${selectedIds.length} equation${selectedIds.length === 1 ? "" : "s"} selected · ${exercise.targets.length} target${exercise.targets.length === 1 ? "" : "s"}`;
    typeset(chosen);
  };

  undo.addEventListener("click", () => {
    if (complete || selectedIds.length === 0) return;
    const removed = selectedIds.pop();
    const option = candidates.querySelector(`[data-equation-id="${removed}"]`);
    if (option) {
      option.disabled = false;
      option.classList.remove("is-selected");
    }
    feedback.textContent = "Last equation removed. Continue from the remaining sequence.";
    renderChosen();
    onSnapshot([...selectedIds]);
  });

  relations.forEach(relation => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "equation-selection-option";
    button.dataset.equationId = relation.id;
    const formula = document.createElement("span");
    formula.className = "equation-selection-formula";
    setMathText(formula, relationFormula(relation, exercise.systemMode));
    button.appendChild(formula);
    button.addEventListener("click", () => {
      if (complete || selectedIds.includes(relation.id)) return;
      const proposed = [...selectedIds, relation.id];
      const result = validateEquationPath({
        givens: exercise.givens,
        targets: exercise.targets,
        selectedEquationIds: proposed,
        relations,
        systemMode: exercise.systemMode,
        varsDb: exercise.varsDb
      });

      if (result.reason === "not_yet_applicable" ||
          result.reason === "redundant_equation" ||
          result.reason === "not_isolatable" ||
          result.reason === "irrelevant_equation") {
        const masteryId = relation.masteryId || relation.id;
        const attemptKey = `${masteryId}:failure`;
        if (!assessed.has(attemptKey)) {
          assessed.add(attemptKey);
          onAttempt({ masteryId, success: false, eventId: eventId(relation.id, "failure") });
        }
        feedback.textContent = result.reason === "not_yet_applicable"
          ? "That equation needs a quantity you have not determined yet. Choose an equation that connects to your current givens."
          : "That equation does not contribute to the requested target. Reconsider the sequence.";
        button.classList.add("is-rejected");
        return;
      }

      if (result.status === "invalid" || result.status === "invalid-input" ||
          result.status === "invalid-relations") {
        feedback.textContent = "That choice cannot be used in this exercise.";
        return;
      }

      selectedIds.push(relation.id);
      button.disabled = true;
      button.classList.add("is-selected");
      const masteryId = relation.masteryId || relation.id;
      const attemptKey = `${masteryId}:success`;
      if (!assessed.has(attemptKey)) {
        assessed.add(attemptKey);
        onAttempt({ masteryId, success: true, eventId: eventId(relation.id, "success") });
      }
      renderChosen();
      onSnapshot([...selectedIds]);

      if (result.complete) {
        complete = true;
        feedback.textContent = "Correct. Every target is reachable from the givens using this equation path.";
        feedback.classList.add("is-correct");
        candidates.querySelectorAll("button").forEach(option => { option.disabled = true; });
        onComplete(result);
      } else {
        feedback.textContent = "Good. This equation is applicable. Continue until the target is reachable.";
      }
      typeset(button);
    });
    candidates.appendChild(button);
  });

  typeset(root);
  for (const id of initialSelectedEquationIds) {
    const option = Array.from(candidates.querySelectorAll("button"))
      .find(button => button.dataset.equationId === id);
    option?.click();
  }
  return {
    getSelectedEquationIds: () => [...selectedIds],
    isComplete: () => complete
  };
}
