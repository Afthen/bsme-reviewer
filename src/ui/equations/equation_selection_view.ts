/**
 * Learner-facing equation identification activity.
 *
 * Every eligible relation remains available for inspection. The learner must
 * propose both an equation and the quantity to isolate; the symbolic assessor
 * validates that reasoning against known quantities and the requested target.
 */
import { assessEquationChoice, validateEquationPath, getEquationSelectionFrontier } from "../../core/knowledge/equation_path.js";
import type { EquationEntityLike } from "../../core/knowledge/equation.js";
import type { EquationPathResult, EquationSelectionAssessment, EquationSelectionExercise } from "../../core/problem/problem_types.js";
import type { VariableDatabase } from "../../cas/algebra.js";
import { casToTex } from "../../cas/latex.js";

type MathWindow = Omit<Window, "katex"> & {
  katex?: {
    render(source: string, element: HTMLElement, options: {
      displayMode: boolean;
      throwOnError: false;
      strict: "warn";
      output: "htmlAndMathml";
    }): void;
  };
  renderMathInElement?: (root: HTMLElement, options: {
    delimiters: readonly { left: string; right: string; display: boolean }[];
    throwOnError: false;
    ignoredTags: readonly string[];
  }) => void;
}

interface EquationSelectionAttempt {
  readonly masteryId: string;
  readonly success: boolean;
  readonly eventId: string;
  readonly diagnostic: { readonly code: string } | null;
}

interface EquationSelectionViewOptions {
  readonly activityId?: string;
  readonly initialSelectedEquationIds?: readonly string[];
  readonly onAttempt?: (attempt: EquationSelectionAttempt) => void;
  readonly onSnapshot?: (selectedIds: string[]) => void;
  readonly onComplete?: (path: EquationPathResult) => void;
}

interface EquationSelectionView {
  getSelectedEquationIds(): string[];
  isComplete(): boolean;
}

function variableLabel(key: string, varsDb: VariableDatabase = {}): string {
  const meta = varsDb[key] || {};
  const symbol = meta.symbol || key;
  const name = meta.name || key;
  return name === symbol ? symbol : `${name} (${symbol})`;
}

function relationFormula(relation: EquationEntityLike, systemMode: string | null, varsDb: VariableDatabase = {}): string {
  const variantFormula = systemMode ? relation.variants?.[systemMode]?.baseFormula : undefined;
  const baseFormula = relation?.baseFormula;

  // Keep the authored canonical TeX when the active equation is the same
  // equation. A changed system-specific formula must be recompiled through the
  // topic's symbol registry so identifiers such as rho_gas become \\rho_g.
  if (variantFormula && (!baseFormula || variantFormula !== baseFormula)) {
    return casToTex(variantFormula, varsDb);
  }
  if (relation?.canonicalTex) return relation.canonicalTex;

  const formula = variantFormula || baseFormula ||
    (relation?.canonical
      ? relation.canonical.lhs + " = " + relation.canonical.rhs
      : "");
  return formula ? casToTex(formula, varsDb) : relation?.id || "";
}
function relationVariables(relation: EquationEntityLike, systemMode: string | null): string[] {
  const variant = systemMode ? relation.variants?.[systemMode] : undefined;
  const nodes = Array.isArray(variant?.nodes) ? variant.nodes : relation?.nodes;
  return Array.isArray(nodes) ? [...new Set(nodes)] : [];
}

function setMathText(element: HTMLElement, formula: string, { displayMode = false }: { displayMode?: boolean } = {}): boolean {
  const source = String(formula || "").trim();
  if (!source) {
    element.textContent = "Equation unavailable";
    element.classList?.add("equation-selection-math-fallback");
    return false;
  }
  const mathWindow = typeof window === "undefined" ? null : window as unknown as MathWindow;
  if (mathWindow?.katex && typeof mathWindow.katex.render === "function") {
    try {
      mathWindow.katex.render(source, element, {
        displayMode, throwOnError: false, strict: "warn", output: "htmlAndMathml"
      });
      element.classList?.remove("equation-selection-math-fallback");
      delete element.dataset.mathFallback;
      element.dataset.mathRendered = "true";
      return true;
    } catch (_) {}
  }
  element.classList?.add("equation-selection-math-fallback");
  element.textContent = "$" + source + "$";
  element.title = "Math renderer unavailable; showing source notation.";
  element.setAttribute?.("aria-label", "Math renderer unavailable. Source notation: " + source);
  element.dataset.mathFallback = "true";
  return false;
}

function typeset(root: HTMLElement): void {
  const mathWindow = typeof window === "undefined" ? null : window as unknown as MathWindow;
  if (mathWindow && typeof mathWindow.renderMathInElement === "function") {
    mathWindow.renderMathInElement(root, {
      delimiters: [{ left: "$", right: "$", display: false }],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    });
  }
}

function appendText(parent: HTMLElement, tag: string, className: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

function appendVariableList(parent: HTMLElement, className: string, keys: readonly string[], varsDb: VariableDatabase): HTMLDivElement {
  const list = document.createElement("div");
  list.className = className;
  parent.appendChild(list);
  keys.forEach((key, index) => {
    if (index) appendText(list, "span", "equation-selection-separator", "·");
    const item = document.createElement("span");
    item.className = "equation-selection-variable";
    setMathText(item, varsDb?.[key]?.symbol || key);
    item.title = variableLabel(key, varsDb);
    list.appendChild(item);
  });
  return list;
}

function renderSelected(root: HTMLElement, selectedIds: readonly string[], relationById: ReadonlyMap<string, EquationEntityLike>, systemMode: string | null, exercise: EquationSelectionExercise): void {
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
  const steps = path.status === "incomplete" || path.status === "complete" ? path.steps : [];
  selectedIds.forEach((id, index) => {
    const relation = relationById.get(id);
    if (!relation) return;
    const step = steps[index];
    const item = document.createElement("li");
    item.className = "equation-selection-step";
    appendText(item, "span", "equation-selection-step-label",
      `Step ${index + 1} · Determine ${variableLabel(step?.targetVar || "", exercise.varsDb)}`);
    const formula = document.createElement("span");
    formula.className = "equation-selection-formula";
    setMathText(formula, relationFormula(relation, systemMode, exercise.varsDb), { displayMode: true });
    item.appendChild(formula);
    list.appendChild(item);
  });
  root.appendChild(list);
}

function feedbackForAssessment(result: EquationSelectionAssessment, varsDb: VariableDatabase): string {
  switch (result.reason) {
    case "prerequisites_not_known":
      return "This equation still contains multiple undetermined quantities. Identify its prerequisites before trying to isolate one quantity.";
    case "output_already_known":
      return `${variableLabel(result.targetVar ?? "", varsDb)} is already among the known quantities.`;
    case "not_target_relevant":
      return `This equation can determine ${variableLabel(result.targetVar ?? "", varsDb)}, but that quantity does not contribute to the requested target.`;
    case "not_isolatable":
      return `The equation cannot be rearranged to isolate ${variableLabel(result.targetVar ?? "", varsDb)}.`;
    case "equation_already_used":
      return "You have already used this equation in the current solution path.";
    default:
      return "That equation-and-quantity choice is not valid for the current solution path.";
  }
}

/**
 * onAttempt receives { masteryId, success, eventId, diagnostic } for each
 * assessed equation/output choice. onComplete receives the validated symbolic path.
 */
export function renderEquationSelectionView(root: HTMLElement, exercise: EquationSelectionExercise, {
  activityId = "equation-selection",
  initialSelectedEquationIds = [],
  onAttempt = () => {},
  onSnapshot = () => {},
  onComplete = () => {}
}: EquationSelectionViewOptions = {}): EquationSelectionView {
  if (!root || !exercise || !Array.isArray(exercise.relations) ||
      !Array.isArray(exercise.givens) || !Array.isArray(exercise.targets) ||
      exercise.targets.length === 0 || !exercise.varsDb || typeof exercise.varsDb !== "object") {
    throw new TypeError("A root element and valid equation-selection exercise are required.");
  }

  const relations = exercise.relations;
  const relationIds = relations.map(relation => relation?.id);
  if (relationIds.some(id => typeof id !== "string" || !id.trim()) ||
      new Set(relationIds).size !== relationIds.length) {
    throw new TypeError("Equation-selection relations require unique, non-empty string IDs.");
  }
  const relationById = new Map<string, EquationEntityLike>(relations.map(relation => [relation.id, relation]));
  const choicesByEquation = new Map<string, HTMLButtonElement[]>();
  const selectedIds: string[] = [];
  const assessed = new Set<string>();
  let complete = false;

  root.replaceChildren();
  root.classList?.remove("study-setup", "unit-conversion-activity", "study-summary");
  root.classList?.add("equation-selection-activity");

  const header = document.createElement("header");
  header.className = "equation-selection-header primer-page-header";
  const breadcrumbs = document.createElement("nav");
  breadcrumbs.className = "primer-breadcrumbs";
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = document.createElement("ol");
  const studyCrumb = document.createElement("li");
  const studyLink = document.createElement("a");
  studyLink.href = "#view-study";
  studyLink.textContent = "Study";
  studyCrumb.appendChild(studyLink);
  const currentCrumb = document.createElement("li");
  currentCrumb.textContent = "Equation identification";
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(studyCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  header.appendChild(breadcrumbs);
  appendText(header, "p", "activity-eyebrow", "EQUATION IDENTIFICATION");
  appendText(header, "h1", "activity-title", "Which equation gets you closer?");
  appendText(header, "p", "activity-instructions",
    "For each choice, identify an equation and the quantity you intend to determine. All equations are available to inspect; your reasoning determines whether a choice works.");
  root.appendChild(header);

  const scope = document.createElement("div");
  scope.className = "equation-selection-scope";
  appendText(scope, "h3", "", "Given");
  appendVariableList(scope, "equation-selection-variables", exercise.givens, exercise.varsDb);
  appendText(scope, "h3", "", "Determine");
  appendVariableList(scope, "equation-selection-variables", exercise.targets, exercise.varsDb);
  root.appendChild(scope);

  const progress = appendText(root, "p", "equation-selection-progress",
    `0 equation steps selected · ${exercise.targets.length} target${exercise.targets.length === 1 ? "" : "s"}`);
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

  const feedback = appendText(root, "p", "equation-selection-feedback",
    "Inspect the equations and choose both an equation and the quantity it should determine.");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");

  const candidates = document.createElement("div");
  candidates.className = "equation-selection-candidates";
  appendText(candidates, "h3", "", "Equation inventory");
  root.appendChild(candidates);

  const eventId = (equationId: string, targetVariable: string, attempt: "success" | "failure"): string => `${activityId}:${equationId}:${targetVariable}:${attempt}`;

  const refreshChoices = (): void => {
    for (const [equationId, buttons] of choicesByEquation) {
      const selected = selectedIds.includes(equationId);
      buttons.forEach(button => {
        button.disabled = complete || selected;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-disabled", String(button.disabled));
      });
    }
  };

  const renderChosen = (): void => {
    chosen.replaceChildren();
    renderSelected(chosen, selectedIds, relationById, exercise.systemMode, exercise);
    undo.disabled = selectedIds.length === 0 || complete;
    progress.textContent = `${selectedIds.length} equation step${selectedIds.length === 1 ? "" : "s"} selected · ${exercise.targets.length} target${exercise.targets.length === 1 ? "" : "s"}`;
    refreshChoices();
    typeset(chosen);
  };

  const assessChoice = (relation: EquationEntityLike, targetVar: string, button: HTMLButtonElement): void => {
    if (complete || selectedIds.includes(relation.id)) return;
    const result = assessEquationChoice({
      givens: exercise.givens,
      targets: exercise.targets,
      selectedEquationIds: selectedIds,
      equationId: relation.id,
      targetVar,
      relations,
      systemMode: exercise.systemMode,
      varsDb: exercise.varsDb
    });

    const masteryId = relation.masteryId || relation.id;
    const attemptKey = `${relation.id}:${targetVar}:${result.valid ? "success" : "failure"}`;
    if (!assessed.has(attemptKey)) {
      assessed.add(attemptKey);
      onAttempt({
        masteryId,
        success: result.valid,
        eventId: eventId(relation.id, targetVar, result.valid ? "success" : "failure"),
        diagnostic: result.valid ? null : { code: result.reason || "unknown" }
      });
    }

    if (!result.valid) {
      feedback.textContent = feedbackForAssessment(result, exercise.varsDb);
      feedback.classList.remove("is-correct");
      button.classList.add("is-rejected");
      return;
    }

    selectedIds.push(relation.id);
    feedback.classList.remove("is-rejected");
    renderChosen();
    onSnapshot([...selectedIds]);

    if (result.path.complete) {
      complete = true;
      feedback.textContent = "Correct. Your equation choices establish a valid path from the givens to every requested target.";
      feedback.classList.add("is-correct");
      refreshChoices();
      onComplete(result.path);
    } else {
      feedback.textContent = `Good reasoning: ${variableLabel(targetVar, exercise.varsDb)} can be determined from the current known quantities. Choose the next equation and output quantity.`;
      feedback.classList.remove("is-correct");
    }
    typeset(button);
  };

  relations.forEach(relation => {
    const card = document.createElement("article");
    card.className = "equation-selection-candidate";
    card.dataset.equationId = relation.id;
    const formula = document.createElement("span");
    formula.className = "equation-selection-formula";
    setMathText(formula, relationFormula(relation, exercise.systemMode, exercise.varsDb), { displayMode: true });
    card.appendChild(formula);
    appendText(card, "p", "equation-selection-choice-prompt", "I would use this equation to determine:");
    const outputs = document.createElement("div");
    outputs.className = "equation-selection-output-choices";
    const buttons: HTMLButtonElement[] = [];
    for (const variable of relationVariables(relation, exercise.systemMode)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "equation-selection-choice";
      button.dataset.equationId = relation.id;
      button.dataset.outputVariable = variable;
      button.textContent = variableLabel(variable, exercise.varsDb);
      button.addEventListener("click", () => assessChoice(relation, variable, button));
      outputs.appendChild(button);
      buttons.push(button);
    }
    card.appendChild(outputs);
    candidates.appendChild(card);
    choicesByEquation.set(relation.id, buttons);
  });

  undo.addEventListener("click", () => {
    if (complete || selectedIds.length === 0) return;
    selectedIds.pop();
    feedback.textContent = "Last reasoning step removed. Reconsider the equation and output quantity.";
    feedback.classList.remove("is-correct", "is-rejected");
    renderChosen();
    onSnapshot([...selectedIds]);
  });

  refreshChoices();
  typeset(root);

  // Persisted paths store equation IDs. Reconstruct each output variable from
  // the current known set; invalid or stale snapshots are ignored safely.
  for (const id of initialSelectedEquationIds) {
    const relation = relationById.get(id);
    if (!relation) continue;
    const frontier = getEquationSelectionFrontier({
      givens: exercise.givens,
      targets: exercise.targets,
      selectedEquationIds: selectedIds,
      relations,
      systemMode: exercise.systemMode,
      varsDb: exercise.varsDb
    });
    const known = new Set(frontier.knownVariables);
    const unknown = relationVariables(relation, exercise.systemMode).filter(key => !known.has(key));
    if (unknown.length === 1) {
      const button = (choicesByEquation.get(id) || []).find(item => item.dataset.outputVariable === unknown[0]);
      button?.click();
    }
  }

  return {
    getSelectedEquationIds: () => [...selectedIds],
    isComplete: () => complete
  };
}
