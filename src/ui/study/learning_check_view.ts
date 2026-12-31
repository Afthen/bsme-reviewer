import type { LearningCheckViewModel } from "@core/learning/learning_check.js";

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export interface LearningCheckViewOptions {
  readonly viewModel?: LearningCheckViewModel;
  readonly onNextAction?: () => void;
  readonly onBack?: () => void;
  readonly onEmptyAction?: () => void;
  readonly emptyActionLabel?: string;
  readonly nextActionLabel?: string;
}

export function renderLearningCheckView(
  root: HTMLElement | null,
  {
    viewModel,
    onNextAction = () => {},
    onBack = () => {},
    onEmptyAction,
    emptyActionLabel = "Back to study activities",
    nextActionLabel
  }: LearningCheckViewOptions = {}
): LearningCheckViewModel | null {
  if (!root) throw new TypeError("A learning check root element is required.");
  const model = viewModel ?? {
    firstAttemptsCorrect: 0,
    firstAttemptsTotal: 0,
    delayedAttemptsCorrect: 0,
    delayedAttemptsTotal: 0,
    hasEnoughData: false,
    summary: "Not enough attempts yet to show this.",
    nextActionLabel: "Study the next topic",
    nextActionDetail: ""
  };

  root.replaceChildren();
  root.classList.remove("study-launcher", "study-summary", "study-activity-error", "review-later", "mastery", "mastery-screen", "atlas");
  root.classList.add("learning-check", "learning-check-screen");

  const liveRegion = element("div", "learning-check-live-region");
  liveRegion.setAttribute("aria-live", "polite");
  liveRegion.setAttribute("aria-atomic", "true");
  liveRegion.textContent = model.summary;
  root.appendChild(liveRegion);

  const header = element("header", "primer-page-header");
  header.appendChild(element("h1", "primer-page-title", "Learning check"));
  root.appendChild(header);

  const summary = element("p", "learning-check-summary", model.summary);
  summary.id = "learning-check-summary";
  root.appendChild(summary);

  const nextSection = element("section", "learning-check-next-action-section");
  nextSection.setAttribute("aria-label", "Next action");
  const button = element("button", "btn btn-primary learning-check-next-action", nextActionLabel ?? model.nextActionLabel);
  button.type = "button";
  button.id = "learning-check-next-action";
  button.setAttribute("aria-label", nextActionLabel ?? model.nextActionLabel);
  button.addEventListener("click", onNextAction);
  nextSection.appendChild(button);
  if (model.nextActionDetail) {
    const detail = element("p", "learning-check-next-action-detail", model.nextActionDetail);
    detail.id = "learning-check-next-action-detail";
    nextSection.appendChild(detail);
  }
  root.appendChild(nextSection);

  const back = element("button", "btn learning-check-back", emptyActionLabel);
  back.type = "button";
  back.id = "learning-check-back";
  back.setAttribute("aria-label", emptyActionLabel);
  back.addEventListener("click", () => {
    if (onEmptyAction) onEmptyAction();
    else onBack();
  });
  root.appendChild(back);

  return model;
}
