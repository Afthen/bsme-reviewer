import { createOcticon } from "@ui/octicons.js";
import type { StudyActivityType } from "@core/study/study_types.js";
import { STUDY_ACTIVITY_DEFINITIONS } from "@ui/study/study_activity_definitions.js";

export interface StudyActivitySelectorOptions {
  selectedActivityTypes?: readonly StudyActivityType[];
  onSelectionChange?: (selected: StudyActivityType[]) => void;
}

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
  const scopeSummary = make("p", "study-activity-scope-summary");
  scopeSummary.id = "study-activity-scope-summary";
  scopeSummary.setAttribute("aria-live", "polite");
  const formatTitles = (titles: string[]): string => titles.length < 2
    ? (titles[0] || "")
    : `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}`;
  const updateScopeSummary = (): void => {
    const active = STUDY_ACTIVITY_DEFINITIONS.filter(item => selected.has(item.id));
    const topicTitles = active.filter(item => item.scope === "topics").map(item => item.title);
    const bankTitles = active.filter(item => item.scope === "banks").map(item => item.title);
    const messages: string[] = [];
    if (topicTitles.length) messages.push(`${formatTitles(topicTitles)} ${topicTitles.length === 1 ? "uses" : "use"} your selected curriculum topics.`);
    if (bankTitles.length) messages.push(`${formatTitles(bankTitles)} draws from your selected question banks.`);
    if (active.some(item => item.scope === "none")) messages.push("Unit Conversion uses the registered engineering unit catalogue and does not depend on topic or bank selection.");
    scopeSummary.textContent = messages.join(" ") || "Select an activity to see which curriculum or question-bank content it uses.";
  };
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
    updateScopeSummary();
    onSelectionChange([...selected]);
  };

  for (const item of STUDY_ACTIVITY_DEFINITIONS) {
    const button = make("button", "study-mode-choice");
    const indicator = make("span", "study-mode-choice-indicator");
    indicator.setAttribute("aria-hidden", "true");
    indicator.appendChild(createOcticon("check", { className: "study-mode-choice-check-icon" }));
    const label = make("span", "study-mode-choice-label", item.title);
    const detail = make("span", "study-mode-choice-detail", item.detail);
    detail.id = `study-activity-${item.id}-detail`;
    button.append(indicator, label, detail);
    button.type = "button";
    button.dataset.activityType = item.id;
    button.setAttribute("role", "checkbox");
    button.setAttribute("aria-label", item.title);
    button.setAttribute("aria-describedby", detail.id);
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
  updateScopeSummary();
  root.appendChild(scopeSummary);

  const actions = make("div", "study-modes-actions");
  for (const [label, all] of [["Select all", true], ["Clear", false]] as const) {
    const button = make("button", "study-modes-action", label);
    button.type = "button";
    button.addEventListener("click", () => {
      selected.clear();
      if (all) for (const item of STUDY_ACTIVITY_DEFINITIONS) selected.add(item.id);
      publish();
    });
    actions.appendChild(button);
  }
  root.appendChild(actions);
  count.textContent = `${selected.size} selected`;
}
