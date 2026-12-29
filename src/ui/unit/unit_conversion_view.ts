import { gradeUnitConversionAnswer } from "../../core/physics/unit_conversion_activity.js";
import type { UnitConversionExercise } from "../../core/physics/unit_conversion_activity.js";
import { createOcticon } from "../octicons.js";

export interface UnitConversionSnapshot {
  answer: string;
  attemptCount: number;
  completed: boolean;
}

export interface UnitConversionAttempt {
  skillId: string;
  success: boolean;
  eventId: string;
}

export interface UnitConversionCompletion {
  correct: true;
  submittedValue: number;
  expectedValue: number;
  attempts: number;
}

export interface UnitConversionViewOptions {
  activityId?: string;
  initialSnapshot?: UnitConversionSnapshot | null;
  onAttempt?: (attempt: UnitConversionAttempt) => void;
  onSnapshot?: (snapshot: UnitConversionSnapshot) => void;
  onComplete?: (completion: UnitConversionCompletion) => void;
}

export interface UnitConversionViewController {
  getAttemptCount(): number;
  isComplete(): boolean;
  getAnswer(): string;
}

interface MathRendererWindow extends Window {
  renderMathInElement?: (
    root: HTMLElement,
    options: {
      delimiters: Array<{ left: string; right: string; display: boolean }>;
      throwOnError: boolean;
    }
  ) => void;
}

function makeElement<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function typeset(root: HTMLElement): void {
  if (typeof window === "undefined") return;
  const mathWindow = window as MathRendererWindow;
  if (typeof mathWindow.renderMathInElement === "function") {
    mathWindow.renderMathInElement(root, {
      delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
      throwOnError: false
    });
  }
}

function renderConversionPath(root: HTMLElement, exercise: UnitConversionExercise): void {
  root.querySelectorAll(".unit-conversion-solution").forEach(existing => existing.remove());
  const path = makeElement("div", "unit-conversion-solution");
  path.setAttribute("aria-label", "Conversion path");
  const equation = makeElement("span", "unit-conversion-equation",
    `$$${exercise.conversion.lhsTex} = ${exercise.conversion.resultTex}\\, ${exercise.conversion.toTex}$$`);
  path.appendChild(equation);
  root.appendChild(path);
  typeset(path);
}

/**
 * Render one registry-backed unit-conversion exercise.
 *
 * onAttempt receives { skillId, success, eventId }. onSnapshot stores only the
 * learner's current input and attempt state; the exercise is reproducible from
 * its deterministic activity seed.
 */
export function renderUnitConversionView(root: HTMLElement, exercise: UnitConversionExercise, {
  activityId = "unit-conversion",
  initialSnapshot = null,
  onAttempt = () => {},
  onSnapshot = () => {},
  onComplete = () => {}
}: UnitConversionViewOptions = {}): UnitConversionViewController {
  if (!root || !exercise || !Number.isFinite(exercise.expectedValue)) {
    throw new TypeError("A root element and valid unit-conversion exercise are required.");
  }

  root.replaceChildren();
  root.classList?.remove("study-setup", "equation-selection-activity", "study-summary", "study-activity-error");
  root.classList?.add("unit-conversion-activity");

  const header = makeElement("header", "unit-conversion-header primer-page-header");
  const breadcrumbs = makeElement("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const breadcrumbList = makeElement("ol");
  const studyCrumb = makeElement("li");
  const studyLink = makeElement("a", "", "Study");
  studyLink.href = "#view-study";
  studyCrumb.appendChild(studyLink);
  const currentCrumb = makeElement("li", "", "Unit conversion");
  currentCrumb.setAttribute("aria-current", "page");
  breadcrumbList.append(studyCrumb, currentCrumb);
  breadcrumbs.appendChild(breadcrumbList);
  header.append(
    breadcrumbs,
    makeElement("p", "activity-eyebrow", "UNIT CONVERSION"),
    makeElement("h1", "activity-title", "Convert the quantity"),
    makeElement("p", "unit-conversion-instructions", "Enter the value in the requested target unit.")
  );
  root.appendChild(header);

  const prompt = makeElement("div", "unit-conversion-prompt");
  prompt.append(
    makeElement("span", "unit-conversion-source-value", String(exercise.value)),
    makeElement("span", "unit-conversion-source-unit", exercise.fromUnit),
    (() => { const arrow = makeElement("span", "unit-conversion-arrow"); arrow.appendChild(createOcticon("arrow-right")); return arrow; })(),
    makeElement("span", "unit-conversion-target-unit", exercise.toUnit)
  );
  root.appendChild(prompt);

  const form = makeElement("form", "unit-conversion-answer-form");
  const label = makeElement("label", "unit-conversion-answer-label", `Answer in ${exercise.toUnit}`);
  const input = makeElement("input", "unit-conversion-answer-input");
  input.type = "number";
  input.step = "any";
  input.inputMode = "decimal";
  input.enterKeyHint = "done";
  input.autocomplete = "off";
  input.value = initialSnapshot?.answer ?? "";
  label.appendChild(input);
  const submit = makeElement("button", "btn-generate-next unit-conversion-check", "Check answer");
  submit.type = "submit";
  submit.appendChild(createOcticon("arrow-right"));
  form.append(label, submit);
  root.appendChild(form);

  const feedback = makeElement("p", "unit-conversion-feedback", "");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  root.appendChild(feedback);

  let attemptCount = Math.max(0, Math.trunc(Number(initialSnapshot?.attemptCount) || 0));
  let completed = Boolean(initialSnapshot?.completed);
  const skillId = `unit-conversion:${Object.entries(exercise.dimension).sort(([a], [b]) => a.localeCompare(b)).map(([key, power]) => `${key}${power}`).join("")}:${exercise.quantityKind}`;

  function snapshot(): void {
    onSnapshot({ answer: input.value, attemptCount, completed });
  }

  function showCompleted(): void {
    completed = true;
    submit.disabled = true;
    input.disabled = true;
    feedback.textContent = "Correct. The converted quantity matches the requested unit.";
    feedback.classList.add("is-correct");
    renderConversionPath(root, exercise);
    onComplete({ correct: true, submittedValue: Number(input.value), expectedValue: exercise.expectedValue, attempts: attemptCount });
    snapshot();
  }

  if (completed) {
    feedback.textContent = "Correct. The converted quantity matches the requested unit.";
    feedback.classList.add("is-correct");
    submit.disabled = true;
    input.disabled = true;
    renderConversionPath(root, exercise);
    onComplete({ correct: true, submittedValue: Number(input.value), expectedValue: exercise.expectedValue, attempts: attemptCount });
  }

  input.addEventListener("input", snapshot);
  form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    if (completed) return;
    if (!String(input.value).trim()) {
      feedback.textContent = "Enter a valid numeric answer first.";
      return;
    }
    const submittedValue = Number(input.value);
    const result = gradeUnitConversionAnswer(exercise, submittedValue);
    if (result.status === "invalid") {
      feedback.textContent = "Enter a valid numeric answer first.";
      return;
    }
    attemptCount += 1;
    onAttempt({
      skillId,
      success: result.correct,
      eventId: `${activityId}:attempt:${attemptCount}`
    });
    if (result.correct) {
      showCompleted();
    } else {
      feedback.textContent = "Not quite. Check the scale or offset, then try again. The conversion relation is shown below.";
      renderConversionPath(root, exercise);
      snapshot();
    }
  });

  typeset(root);
  return {
    getAttemptCount: () => attemptCount,
    isComplete: () => completed,
    getAnswer: () => input.value
  };
}
