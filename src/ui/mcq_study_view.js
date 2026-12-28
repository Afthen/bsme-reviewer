import { createOcticon } from "./octicons.js";
import { renderMcqSafeContent } from "./mcq_safe_content.js";
export function mcqStudyHistoryLabel(activityCount) {
    return Number.isFinite(activityCount) && activityCount > 0 ? "Previously encountered" : "Fresh";
}
/**
 * Study-mode question renderer.
 *
 * Owns the study question DOM and its navigation controls. It receives current
 * state as a snapshot and sends user intent back through callbacks; it does not
 * own answer persistence, timer lifecycle, or session transitions.
 */
export function renderMcqStudyView(stage, context) {
    const { sessionItems, currentIndex, answers, timedOutItems, letters, renderQuestionMedia, onSelectOption, onPrevious, onNext, onTypeset } = context;
    stage.innerHTML = "";
    const item = sessionItems[currentIndex];
    if (!item)
        return;
    const progress = document.getElementById("mcq-toolbar-progress");
    if (progress)
        progress.textContent = `${currentIndex + 1} / ${sessionItems.length}`;
    const metaRow = document.createElement("div");
    metaRow.className = "mcq-meta-row";
    const badges = document.createElement("div");
    badges.className = "mcq-badges";
    const status = document.createElement("span");
    status.className = "topic-badge mcq-status-pill";
    status.textContent = mcqStudyHistoryLabel(item.seen);
    badges.appendChild(status);
    let correctCount = 0;
    let answeredCount = 0;
    for (const [index, letter] of Object.entries(answers)) {
        answeredCount++;
        if (sessionItems[Number(index)]?.answer === letter)
            correctCount++;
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
    renderMcqSafeContent(question, item.q);
    questionCard.appendChild(question);
    const media = renderQuestionMedia(item);
    if (media)
        questionCard.appendChild(media);
    const grid = document.createElement("div");
    const gridClass = item.gridClass === "cols-4" ? "cols-2" : item.gridClass ?? "";
    grid.className = `mcq-options ${gridClass}`;
    const chosen = answers[currentIndex];
    const hasAnswered = chosen !== undefined;
    const timedOut = timedOutItems.has(currentIndex) && !hasAnswered;
    const locked = hasAnswered || timedOut;
    if (timedOut)
        grid.classList.add("is-timed-out");
    item.options.forEach((option, index) => {
        const letter = letters[index];
        if (letter === undefined)
            throw new Error("MCQ study option is missing its answer label.");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mcq-option-btn";
        if (locked) {
            button.disabled = true;
            if (hasAnswered) {
                if (letter === item.answer)
                    button.classList.add("correct");
                else if (letter === chosen)
                    button.classList.add("wrong");
            }
        }
        else {
            button.addEventListener("click", () => onSelectOption(letter));
        }
        const key = document.createElement("span");
        key.className = "mcq-option-key";
        key.textContent = letter;
        const text = document.createElement("span");
        text.className = "mcq-option-text";
        renderMcqSafeContent(text, option);
        button.append(key, text);
        grid.appendChild(button);
    });
    questionCard.appendChild(grid);
    stage.appendChild(questionCard);
    const navigation = document.createElement("div");
    navigation.className = "mcq-nav-row";
    const previous = document.createElement("button");
    previous.type = "button";
    previous.className = "btn";
    previous.appendChild(createOcticon("arrow-left"));
    const previousLabel = document.createElement("span");
    previousLabel.textContent = "Previous";
    previous.appendChild(previousLabel);
    previous.disabled = currentIndex === 0;
    previous.addEventListener("click", onPrevious);
    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn-generate-next";
    const nextLabel = document.createElement("span");
    nextLabel.textContent = currentIndex === sessionItems.length - 1
        ? "Finish & View Summary"
        : "Next";
    next.appendChild(nextLabel);
    next.appendChild(createOcticon("arrow-right"));
    next.addEventListener("click", onNext);
    navigation.append(previous, next);
    stage.appendChild(navigation);
    onTypeset?.(stage);
}
