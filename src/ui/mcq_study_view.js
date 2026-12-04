/**
 * Study-mode question renderer.
 *
 * Owns the study question DOM and its navigation controls. It receives current
 * state as a snapshot and sends user intent back through callbacks; it does not
 * own answer persistence, timer lifecycle, or session transitions.
 */
export function renderMcqStudyView(stage, context) {
  const {
    sessionItems, currentIndex, answers, timedOutItems, isPaused, letters,
    getQuestionMastery, renderQuestionMedia, onSelectOption, onPrevious,
    onNext, onTypeset
  } = context;
  stage.innerHTML = "";
  const item = sessionItems[currentIndex];
  if (!item) return;

  const progress = document.getElementById("mcq-toolbar-progress");
  if (progress) progress.textContent = `${currentIndex + 1} / ${sessionItems.length}`;

  const metaRow = document.createElement("div");
  metaRow.className = "mcq-meta-row";
  const badges = document.createElement("div");
  badges.className = "mcq-badges";
  const status = document.createElement("span");
  status.className = "topic-badge mcq-status-pill";
  status.textContent = item.seen === 0
    ? "Fresh"
    : `Seen ${item.seen}× · ${Math.round(getQuestionMastery(item.setId, item.item.id) * 100)}%`;
  badges.appendChild(status);

  let correctCount = 0;
  let answeredCount = 0;
  for (const [index, letter] of Object.entries(answers)) {
    answeredCount++;
    if (sessionItems[Number(index)]?.answer === letter) correctCount++;
  }
  const score = document.createElement("span");
  score.className = "mcq-score-pill";
  score.textContent = `${correctCount} / ${answeredCount}`;
  metaRow.append(badges, score);
  stage.appendChild(metaRow);

  const questionCard = document.createElement("div");
  questionCard.className = "mcq-instant-card mcq-pausable";
  const question = document.createElement("div");
  question.className = "mcq-question-text";
  question.innerHTML = item.q;
  questionCard.appendChild(question);

  const media = renderQuestionMedia(item);
  if (media) questionCard.appendChild(media);

  const grid = document.createElement("div");
  const gridClass = item.gridClass === "cols-4" ? "cols-2" : item.gridClass;
  grid.className = `mcq-options ${gridClass}`;
  const chosen = answers[currentIndex];
  const hasAnswered = chosen !== undefined;
  const timedOut = timedOutItems.has(currentIndex) && !hasAnswered;
  const locked = hasAnswered || timedOut;
  if (timedOut) grid.classList.add("is-timed-out");

  item.options.forEach((option, index) => {
    const letter = letters[index];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mcq-option-btn";
    if (locked) {
      button.disabled = true;
      if (hasAnswered) {
        if (letter === item.answer) button.classList.add("correct");
        else if (letter === chosen) button.classList.add("wrong");
      }
    } else {
      button.addEventListener("click", () => onSelectOption(letter));
    }

    const key = document.createElement("span");
    key.className = "mcq-option-key";
    key.textContent = letter;
    const text = document.createElement("span");
    text.className = "mcq-option-text";
    text.innerHTML = option;
    button.append(key, text);
    grid.appendChild(button);
  });

  questionCard.appendChild(grid);

  // In Study mode, reveal the authored rationale only after the learner commits an answer.
  if (hasAnswered && typeof item.explanation === "string" && item.explanation.trim()) {
    const feedback = document.createElement("section");
    feedback.className = "mcq-answer-explanation";
    feedback.setAttribute("aria-label", "Answer explanation");

    const heading = document.createElement("h4");
    heading.className = "mcq-answer-explanation-title";
    heading.textContent = "Explanation";

    const rationale = document.createElement("p");
    rationale.className = "mcq-answer-explanation-text";
    rationale.textContent = item.explanation;
    feedback.append(heading, rationale);

    if (Array.isArray(item.sourcePage) && item.sourcePage.length > 0) {
      const source = document.createElement("p");
      source.className = "mcq-answer-explanation-source";
      const pages = item.sourcePage.join(", ");
      const pageLabel = item.sourcePage.length === 1 ? "PDF page" : "PDF pages";
      source.textContent = `Source: ${item.setTitle || "Question bank"} · ${pageLabel} ${pages}`;
      feedback.appendChild(source);
    }

    questionCard.appendChild(feedback);
  }

  stage.appendChild(questionCard);

  const navigation = document.createElement("div");
  navigation.className = "mcq-nav-row";
  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "btn";
  previous.textContent = "← Previous";
  previous.disabled = currentIndex === 0;
  previous.addEventListener("click", onPrevious);

  const next = document.createElement("button");
  next.type = "button";
  next.className = "btn-generate-next";
  next.textContent = currentIndex === sessionItems.length - 1
    ? "Finish & View Summary →"
    : "Next →";
  next.addEventListener("click", onNext);
  navigation.append(previous, next);
  stage.appendChild(navigation);
  onTypeset?.(stage);
}
