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

function setMathText(element, formula, { displayMode = false } = {}) {
  const source = String(formula || "").trim();
  if (!source) {
    element.textContent = "Equation unavailable";
    element.classList?.add("equation-selection-math-fallback");
    return false;
  }

  // Render each equation explicitly. Auto-render is retained only as a
  // fallback for browsers where the KaTeX core has not finished loading.
  if (typeof window !== "undefined" && window.katex &&
      typeof window.katex.render === "function") {
    try {
      window.katex.render(source, element, {
        displayMode,
        throwOnError: false,
        strict: "warn",
        output: "htmlAndMathml"
      });
      element.dataset.mathRendered = "true";
      return true;
    } catch (_) {
      // Fall through to the safe text representation below.
    }
  }

  element.textContent = `${source}/**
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

;
  element.dataset.mathFallback = "true";
  return false;
}

function typeset(root) {
  if (typeof window !== "undefined" &&
      typeof window.renderMathInElement === "function") {
    window.renderMathInElement(root, {
      delimiters: [
        { left: "$", right: "$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    });
  }
}

function appendVariableList(parent, className, keys, varsDb) {
  const list = appendText(parent, "div", className, "");
  keys.forEach((key, index) => {
    if (index) appendText(list, "span", "equation-selection-separator", "·");
    const item = document.createElement("span");
    item.className = "equation-selection-variable";
    const meta = varsDb?.[key] || {};
    setMathText(item, meta.symbol || key);
    item.title = variableLabel(key, varsDb);
    list.appendChild(item);
  });
  return list;
}

function appendText(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

function renderSelected(root, selectedIds, relationById, systemMode, exercise) {
  const list = document.createElement("ol");
  list.className = "equation-selection-chosen";
  const path = validateEquationPath({
    givens: exercise.givens,
    targets: exercise.targets,
    selectedEquationIds: selectedIds,
    relations: exercise.relations,
    systemMode,
    varsDb: exercise.varsDb
  });
  selectedIds.forEach((id, index) => {
    const relation = relationById.get(id);
    const step = path.steps?.[index];
    const item = document.createElement("li");
    item.className = "equation-selection-step";
    const heading = appendText(item, "span", "equation-selection-step-label",
      `Step ${index + 1} · Determine ${variableLabel(step?.targetVar || "", exercise.varsDb)}`);
    const formula = document.createElement("span");
    formula.className = "equation-selection-formula";
    setMathText(formula, relationFormula(relation, systemMode), { displayMode: true });
    item.appendChild(heading);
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
  appendVariableList(scope, "equation-selection-variables", exercise.givens, exercise.varsDb);
  appendText(scope, "h3", "", "Determine");
  appendVariableList(scope, "equation-selection-variables", exercise.targets, exercise.varsDb);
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
  const refreshCandidateAvailability = () => {
    relations.forEach(relation => {
      const option = candidates.querySelector(`[data-equation-id="${relation.id}"]`);
      if (!option) return;
      const alreadySelected = selectedIds.includes(relation.id);
      const proposed = [...selectedIds, relation.id];
      const result = alreadySelected ? null : validateEquationPath({
        givens: exercise.givens,
        targets: exercise.targets,
        selectedEquationIds: proposed,
        relations,
        systemMode: exercise.systemMode,
        varsDb: exercise.varsDb
      });
      const available = !alreadySelected && !complete &&
        (result?.status === "incomplete" || result?.status === "complete");
      option.disabled = alreadySelected || complete || !available;
      option.classList.toggle("is-selected", alreadySelected);
      option.classList.toggle("is-locked", !alreadySelected && !available);
      option.dataset.availability = alreadySelected ? "selected" : available ? "available" : "locked";
      option.setAttribute("aria-disabled", String(option.disabled));
      option.title = alreadySelected
        ? "Already selected"
        : available
          ? "Available now — this equation can derive a new quantity from the current known variables"
          : result?.reason === "not_yet_applicable"
            ? "Locked — first determine the missing prerequisite quantity"
            : "Not available in the current dependency sequence";
      const state = option.querySelector(".equation-selection-option-state");
      if (state) state.textContent = alreadySelected ? "Selected" : available ? "Available" : "Locked";
    });
  };

  const renderChosen = () => {
    chosen.replaceChildren();
    renderSelected(chosen, selectedIds, relationById, exercise.systemMode, exercise);
    undo.disabled = selectedIds.length === 0 || complete;
    progress.textContent = `${selectedIds.length} of the required equation steps selected · ${exercise.targets.length} target${exercise.targets.length === 1 ? "" : "s"}`;
    refreshCandidateAvailability();
    typeset(chosen);
  };

  undo.addEventListener("click", () => {
    if (complete || selectedIds.length === 0) return;
    const removed = selectedIds.pop();
    const option = candidates.querySelector(`[data-equation-id="${removed}"]`);
    if (option) {
      option.disabled = false;
      option.classList.remove("is-selected", "is-locked");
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
    setMathText(formula, relationFormula(relation, exercise.systemMode), { displayMode: true });
    const state = document.createElement("span");
    state.className = "equation-selection-option-state";
    state.textContent = "Available";
    button.appendChild(formula);
    button.appendChild(state);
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

  refreshCandidateAvailability();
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
