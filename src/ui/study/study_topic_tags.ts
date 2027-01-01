/**
 * Independent Study Mode topic scope.
 *
 * Topic mastery selection remains owned by the taxonomy tree. These buttons
 * are a separate learner-owned set used only to materialize Study sessions.
 */
export interface StudyTopicManifestEntry {
  readonly id: string;
  readonly title?: string;
  readonly subject?: string;
}

export interface StudyTopicTagsOptions {
  manifest?: readonly StudyTopicManifestEntry[];
  selectedTopicIds?: readonly string[];
  onSelectionChange?: (selectedTopicIds: string[]) => void;
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderStudyTopicTags(
  root: HTMLElement | null,
  {
    manifest = [],
    selectedTopicIds = [],
    onSelectionChange = () => {}
  }: StudyTopicTagsOptions = {}
): void {
  if (!root) return;
  const validIds = new Set(manifest.map(item => item.id));
  const selected = new Set(selectedTopicIds.filter(id => validIds.has(id)));
  root.replaceChildren();

  const heading = make("div", "study-topic-tags-heading");
  const title = make("h3", "", "Study topics");
  const count = make("span", "study-topic-tags-count");
  heading.append(title, count);
  root.appendChild(heading);

  const description = make("p", "study-topic-tags-description",
    "Choose the topics to include in your next Study session.");
  root.appendChild(description);

  const tagButtons = new Map<string, HTMLButtonElement>();
  const publish = (): void => {
    count.textContent = `${selected.size} selected`;
    for (const [id, button] of tagButtons) {
      const active = selected.has(id);
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-selected", active);
    }
    onSelectionChange([...selected]);
  };
  const grouped = new Map<string, StudyTopicManifestEntry[]>();
  for (const item of manifest) {
    const subject = item.subject || "General Engineering";
    const items = grouped.get(subject) ?? [];
    items.push(item);
    grouped.set(subject, items);
  }

  const groups = make("div", "study-topic-tag-groups");
  for (const [subject, items] of grouped) {
    const group = make("section", "study-topic-tag-group");
    const label = make("h4", "study-topic-tag-subject", subject);
    const tags = make("div", "study-topic-tags");
    for (const item of items) {
      const button = make("button", "study-topic-tag", item.title || item.id);
      button.type = "button";
      button.dataset.topicId = item.id;
      button.setAttribute("aria-pressed", String(selected.has(item.id)));
      button.classList.toggle("is-selected", selected.has(item.id));
      button.addEventListener("click", () => {
        if (selected.has(item.id)) selected.delete(item.id);
        else selected.add(item.id);
        publish();
      });
      tagButtons.set(item.id, button);
      tags.appendChild(button);
    }
    group.append(label, tags);
    groups.appendChild(group);
  }
  root.appendChild(groups);

  const actions = make("div", "study-topic-tag-actions");
  for (const [label, selectAll] of [["All", true], ["Clear topics", false]] as const) {
    const button = make("button", "study-topic-tag-action", label);
    button.type = "button";
    button.addEventListener("click", () => {
      selected.clear();
      if (selectAll) for (const id of validIds) selected.add(id);
      publish();
    });
    actions.appendChild(button);
  }
  root.appendChild(actions);
  count.textContent = `${selected.size} selected`;
}
