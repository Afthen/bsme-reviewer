import { createOcticon } from "./octicons.js";

const ACTIVITY_OPTIONS = Object.freeze([
  { id: "problem", label: "Problem generation" },
  { id: "mcq", label: "MCQ review" },
  { id: "equation-selection", label: "Equation identification" },
  { id: "unit-conversion", label: "Unit conversion test" }
]);

function make(tag, cls, value) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (value !== undefined) node.textContent = value;
  return node;
}

export function renderStudyActivitySelector(root, {
  selectedActivityTypes = [],
  onSelectionChange = () => {}
} = {}) {
  if (!root) return;
  const selected = new Set(selectedActivityTypes);
  root.replaceChildren();

  const heading = make("div", "study-topic-tags-heading");
  const title = make("h3", "", "Study Modes");
  const count = make("span", "study-topic-tags-count");
  heading.append(title, count);
  root.appendChild(heading);
  root.appendChild(make(
    "p",
    "study-topic-tags-description",
    "Choose the activities you want available. Multiple modes can stay selected together."
  ));

  const tags = make("div", "study-topic-tags");
  tags.setAttribute("role", "group");
  tags.setAttribute("aria-label", "Available study modes");
  const buttons = new Map();
  const publish = () => {
    count.textContent = `${selected.size} selected`;
    for (const [id, button] of buttons) {
      const active = selected.has(id);
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-selected", active);
    }
    onSelectionChange([...selected]);
  };

  for (const item of ACTIVITY_OPTIONS) {
    const button = make("button", "study-topic-tag");
    const label = make("span", "study-topic-tag-label", item.label);
    button.appendChild(label);
    button.appendChild(createOcticon("check", { className: "study-topic-tag-check" }));
    button.type = "button";
    button.dataset.activityType = item.id;
    button.setAttribute("aria-pressed", String(selected.has(item.id)));
    button.classList.toggle("is-selected", selected.has(item.id));
    button.addEventListener("click", () => {
      if (selected.has(item.id)) selected.delete(item.id);
      else selected.add(item.id);
      publish();
    });
    buttons.set(item.id, button);
    tags.appendChild(button);
  }
  root.appendChild(tags);

  const actions = make("div", "study-topic-tag-actions");
  for (const [label, all] of [["Select all", true], ["Clear", false]]) {
    const button = make("button", "study-topic-tag-action", label);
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
