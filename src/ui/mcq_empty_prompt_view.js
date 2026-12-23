/** Render the empty MCQ state using the shared curriculum selector as its sole entry point. */
export function renderMcqEmptyPrompt(view, onChooseBanks) {
    if (!view)
        return;
    const document = view.ownerDocument;
    view.replaceChildren();
    const wrap = document.createElement("div");
    wrap.id = "mcq-selection-prompt";
    wrap.className = "selection-prompt";
    const heading = document.createElement("h2");
    heading.textContent = "No question banks selected";
    const body = document.createElement("p");
    body.textContent =
        "Open the shared curriculum hierarchy to select one or more available question banks.";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Choose question banks";
    button.addEventListener("click", onChooseBanks);
    wrap.append(heading, body, button);
    view.classList.add("is-empty");
    view.appendChild(wrap);
}
