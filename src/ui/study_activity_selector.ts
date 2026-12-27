import { createOcticon } from "./octicons.js";
import type { StudyActivityType } from "../core/study_types.js";

interface StudyActivityOption {
  readonly id: StudyActivityType;
  readonly label: string;
}

export interface StudyActivitySelectorOptions {
  selectedActivityTypes?: readonly StudyActivityType[];
  onSelectionChange?: (selected: StudyActivityType[]) => void;
}

const ACTIVITY_OPTIONS: readonly StudyActivityOption[] = Object.freeze([
  { id: "problem", label: "Problem solving" },
  { id: "mcq", label: "MCQ review" },
  { id: "equation-selection", label: "Equation identification" },
  { id: "unit-conversion", label: "Unit conversion" }
]);

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  value?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined) node.textContent = value;
  return node;
}

export function renderStudyActivitySelector(
  root: HTMLElement | null,
  {
    selectedActivityTypes = [],
    onSelectionChange = () => {}
  }: StudyActivitySelectorOptions = {}
): void {
  if (!root) return;
  const selected = new Set<StudyActivityType>(selectedActivityTypes);
  root.replaceChildren();
  root.setAttribute("aria-labelledby", "study-activities-heading");

  const heading = make("div", "study-activities-heading");
  const title = make("h3", "study-modes-title", "Activities");
  title.id = "study-activities-heading";
  const count = make("span", "study-modes-count");
  count.setAttribute("aria-live", "polite");
  heading.append(title, count);
  root.appendChild(heading);
  root.appendChild(make(
    "p",
    "study-modes-description",
    "Choose the activities to include in your next session. Study or Test determines how that session is conducted."
  ));

  const list = make("div", "study-modes-list primer-action-list");
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "Activity types");
  const buttons = new Map<StudyActivityType, HTMLButtonElement>();
  const publish = (): void => {
    count.textContent = `${selected.size} selected`;
    for (const [id, button] of buttons) {
      const active = selected.has(id);
      button.setAttribute("aria-checked", String(active));
      button.classList.toggle("is-selected", active);
    }
    onSelectionChange([...selected]);
  };

  for (const item of ACTIVITY_OPTIONS) {
    const button = make("button", "study-mode-choice");
    const indicator = make("span", "study-mode-choice-indicator");
    indicator.setAttribute("aria-hidden", "true");
    indicator.appendChild(createOcticon("check", { className: "study-mode-choice-check-icon" }));
    const label = make("span", "study-mode-choice-label", item.label);
    button.append(indicator, label);
    button.type = "button";
    button.dataset.activityType = item.id;
    button.setAttribute("role", "checkbox");
    button.setAttribute("aria-label", item.label);
    button.setAttribute("aria-checked", String(selected.has(item.id)));
    button.classList.toggle("is-selected", selected.has(item.id));
    button.addEventListener("click", () => {
      if (selected.has(item.id)) selected.delete(item.id);
      else selected.add(item.id);
      publish();
    });
    buttons.set(item.id, button);
    list.appendChild(button);
  }
  root.appendChild(list);

  const actions = make("div", "study-modes-actions");
  for (const [label, all] of [["Select all", true], ["Clear", false]] as const) {
    const button = make("button", "study-modes-action", label);
    button.type = "button";
    button.addEventListener("click", () => {
      selected.clear();
      if (all) for (const item of ACTIVITY_OPTIONS) selected.add(item.id);
      publish();
    });
    actions.appendChild(button);
  }
  root.appendChild(actions);
  count.textContent = `${selected.size} selected`;
}
