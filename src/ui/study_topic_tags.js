/**
 * Independent Study Mode topic scope.
 *
 * Topic mastery selection remains owned by the taxonomy tree. These buttons
 * are a separate learner-owned set used only to materialize Study sessions.
 */
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderStudyTopicTags(root, {
  manifest = [],
  selectedTopicIds = [],
  onSelectionChange = () => {}
} = {}) {
  if (!root) return;
  const selected = new Set(selectedTopicIds);
  const validIds = new Set(manifest.map(item => item?.id).filter(Boolean));
  const normalized = new Set([...selected].filter(id => validIds.has(id)));
  root.replaceChildren();

  const heading = make("div", "study-topic-tags-heading");
  const title = make("h3", "", "Study topics");
  const count = make("span", "study-topic-tags-count",
    `${normalized.size} selected`);
  heading.append(title, count);
  root.appendChild(heading);

  const description = make("p", "study-topic-tags-description",
    "Choose the topics to include in your Study sessions.");
  root.appendChild(description);

  const grouped = new Map();
  for (const item of manifest) {
    if (!item || typeof item.id !== "string") continue;
    const subject = item.subject || "General Engineering";
    if (!grouped.has(subject)) grouped.set(subject, []);
    grouped.get(subject).push(item);
  }

  const groups = make("div", "study-topic-tag-groups");
  for (const [subject, items] of grouped) {
    const group = make("section", "study-topic-tag-group");
    const label = make("h4", "study-topic-tag-subject", subject);
    const tags = make("div", "study-topic-tags");
    for (const item of items) {
      const button = make("button", "study-topic-tag", item.title || item.id);
      const active = normalized.has(item.id);
      button.type = "button";
      button.dataset.topicId = item.id;
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-selected", active);
      button.addEventListener("click", () => {
        const next = new Set(normalized);
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
        onSelectionChange([...next]);
      });
      tags.appendChild(button);
    }
    group.append(label, tags);
    groups.appendChild(group);
  }
  root.appendChild(groups);

  const actions = make("div", "study-topic-tag-actions");
  for (const [label, selectAll] of [["All", true], ["Clear", false]]) {
    const button = make("button", "study-topic-tag-action", label);
    button.type = "button";
    button.addEventListener("click", () => {
      onSelectionChange(selectAll ? [...validIds] : []);
    });
    actions.appendChild(button);
  }
  root.appendChild(actions);
}
