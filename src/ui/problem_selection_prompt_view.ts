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
