import {
  buildWrongAnswerFlow,
  type WrongAnswerContext,
  type WrongAnswerFlow
} from "@core/study/flow_state.js";
import type { WrongAnswerFeedback } from "@core/study/wrong_answer_feedback.js";

export interface WrongAnswerWorkedExampleStep {
  readonly label: string;
  readonly explanation: string;
}

export interface WrongAnswerWorkedExample {
  readonly assumptions: readonly string[];
  readonly steps: readonly WrongAnswerWorkedExampleStep[];
}

export interface WrongAnswerPanelOptions {
  readonly document: Document;
  readonly feedback: WrongAnswerFeedback;
  readonly context?: WrongAnswerContext;
  readonly workedExample?: WrongAnswerWorkedExample | null;
  readonly onRetry: () => void;
  readonly onWorkedExample: () => void;
  readonly onMoveOn: () => void;
}

export interface RenderedWrongAnswerPanel {
  readonly element: HTMLElement;
  readonly flow: WrongAnswerFlow;
}

function handleAction(
  kind: WrongAnswerFlow["nextAction"]["kind"],
  options: WrongAnswerPanelOptions
): void {
  switch (kind) {
    case "retry":
      options.onRetry();
      return;
    case "worked-example":
      options.onWorkedExample();
      return;
    case "skip-next":
      options.onMoveOn();
      return;
    case "choose-activities":
    case "select-scope":
    case "review-due":
    case "practice-weak-topic":
    case "refresh-mastery":
    case "start-short-session":
      options.onMoveOn();
      return;
  }
}

function renderWorkedExample(
  document: Document,
  workedExample: WrongAnswerWorkedExample
): HTMLElement {
  const section = document.createElement("section");
  section.className = "wrong-answer-worked-example";
  const heading = document.createElement("h3");
  heading.className = "wrong-answer-worked-example-title";
  heading.textContent = "Worked example";
  section.append(heading);
  if (workedExample.assumptions.length > 0) {
    const assumptionsTitle = document.createElement("p");
    assumptionsTitle.className = "wrong-answer-worked-example-label";
    assumptionsTitle.textContent = "Assumptions";
    const list = document.createElement("ul");
    list.className = "wrong-answer-worked-example-assumptions";
    for (const assumption of workedExample.assumptions) {
      const item = document.createElement("li");
      item.textContent = assumption;
      list.append(item);
    }
    section.append(assumptionsTitle, list);
  }
  if (workedExample.steps.length > 0) {
    const steps = document.createElement("ol");
    steps.className = "wrong-answer-worked-example-steps";
    for (const step of workedExample.steps) {
      const item = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = step.label;
      const explanation = document.createElement("span");
      explanation.textContent = step.explanation;
      item.append(label, explanation);
      steps.append(item);
    }
    section.append(steps);
  }
  return section;
}

export function renderWrongAnswerPanel(options: WrongAnswerPanelOptions): RenderedWrongAnswerPanel {
  const { document, feedback } = options;
  const flow = buildWrongAnswerFlow(feedback.explanation, options.context);
  const element = document.createElement("section");
  element.className = "wrong-answer-feedback";
  element.tabIndex = -1;
  element.setAttribute("role", "status");
  element.setAttribute("aria-live", "polite");
  element.setAttribute("aria-atomic", "true");

  const heading = document.createElement("h3");
  heading.className = "wrong-answer-heading";
  heading.textContent = "Not quite. Check the principle.";
  const principle = document.createElement("p");
  principle.className = "wrong-answer-principle";
  const principleLabel = document.createElement("strong");
  principleLabel.textContent = "Principle or assumption: ";
  principle.append(principleLabel, document.createTextNode(feedback.principle));
  const explanation = document.createElement("p");
  explanation.className = "wrong-answer-why";
  explanation.textContent = feedback.explanation;
  const next = document.createElement("p");
  next.className = "wrong-answer-next";
  const nextLabel = document.createElement("strong");
  nextLabel.textContent = "Next step: ";
  next.append(nextLabel, document.createTextNode(`${flow.nextAction.label}. ${flow.nextAction.detail}`));
  element.append(heading, principle, explanation, next);

  if (options.workedExample) {
    element.append(renderWorkedExample(document, options.workedExample));
  }

  const actions = document.createElement("div");
  actions.className = "wrong-answer-actions";
  for (const action of flow.actions) {
    const button = document.createElement("button");
    button.type = "button";
    const isPrimary = action.kind === flow.nextAction.kind;
    button.className = isPrimary ? "btn btn-primary wrong-answer-action wrong-answer-primary" : "btn wrong-answer-action";
    button.textContent = action.label;
    button.dataset.wrongAnswerAction = action.kind;
    if (isPrimary) button.dataset.primary = "true";
    button.addEventListener("click", () => handleAction(action.kind, options));
    actions.append(button);
  }
  element.append(actions);
  return { element, flow };
}
