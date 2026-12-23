/** Remove the empty-topic prompt and restore the normal problem-view state. */
export function clearProblemSelectionPrompt(view: HTMLElement | null): void {
  if (!view) return;
  view.querySelector("#selection-prompt")?.remove();
  view.classList.remove("is-empty");
}

/** Guide learners from an empty problem scope into the shared Curriculum. */
export function renderProblemSelectionPrompt(
  view: HTMLElement | null,
  onChooseTopics: () => void
): void {
  if (!view) return;
  view.querySelector("#selection-prompt")?.remove();

  const document = view.ownerDocument;
  const wrap = document.createElement("div");
  wrap.id = "selection-prompt";
  wrap.className = "selection-prompt";

  const heading = document.createElement("h2");
  heading.textContent = "No topics selected";

  const body = document.createElement("p");
  body.textContent =
    "Select engineering topics in Curriculum to build a practice set. Generated problems prioritize equations where your mastery evidence shows the greatest need.";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = "Browse Curriculum";
  button.addEventListener("click", onChooseTopics);

  wrap.append(heading, body, button);
  view.classList.add("is-empty");
  view.prepend(wrap);
}

/** Render the current topic identity inside the problem header. */
export function renderProblemTopicBadge(
  view: HTMLElement | null,
  topic: {
    readonly subject?: string;
    readonly category?: string;
    readonly categoryPath?: readonly string[];
    readonly title: string;
  }
): void {
  if (!view) return;
  const header = view.querySelector(".problem-header");
  if (!header) return;

  let badge = header.querySelector("#topic-badge");
  if (!badge) {
    badge = view.ownerDocument.createElement("div");
    badge.id = "topic-badge";
    badge.className = "topic-badge";
  }
  badge.setAttribute("aria-label", "Current problem topic");
  badge.setAttribute("title", "Current problem topic");
  if (badge.parentElement !== header) header.prepend(badge);

  const categoryPath = topic.categoryPath?.filter(
    segment => typeof segment === "string" && segment.length > 0
  );
  const displayPath = categoryPath?.length
    ? categoryPath
    : topic.category ? [topic.category] : [];
  badge.textContent = displayPath.length
    ? `${topic.subject} · ${displayPath.join(" · ")}: ${topic.title}`
    : `${topic.subject}: ${topic.title}`;
}
