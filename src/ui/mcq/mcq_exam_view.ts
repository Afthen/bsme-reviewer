/**
 * Exam-mode question sheet renderer.
 *
 * Owns exam-sheet DOM, answer-selection affordances, and unanswered navigation.
 * The session controller remains the sole owner of answers and submission.
 */
import type { McqSessionItem } from "@mcq/mcq_types.js";
import { renderMcqSafeContent } from "@ui/mcq/mcq_safe_content.js";

type McqExamItem = McqSessionItem;

export interface McqExamContext {
  readonly sessionItems: readonly McqSessionItem[];
  readonly letters: readonly string[];
  readonly isLocked: boolean;
  getAnswer(index: number): string | undefined;
  isPaused(): boolean;
  onToggleAnswer(index: number, letter: string): void;
  getAnsweredCount(): number;
  getIsUnansweredPromptOpen(): boolean;
  onClearUnansweredPrompt(): void;
  renderQuestionMedia(item: McqSessionItem): Node | null;
}

interface McqExamViewContext extends McqExamContext {
  readonly unansweredPromptOpen: boolean;
  readonly onTypeset?: (stage: HTMLElement) => void;
  onCheck(): void;
  onSubmit(): void;
}

export function renderMcqExamListDom(graded: boolean, context: McqExamContext): HTMLDivElement {
  const {
    sessionItems, letters, isLocked, getAnswer, isPaused,
    onToggleAnswer, getAnsweredCount, getIsUnansweredPromptOpen,
    onClearUnansweredPrompt, renderQuestionMedia
  } = context;
  const list = document.createElement("div");
  list.className = "mcq-exam-list mcq-pausable";

  sessionItems.forEach((item, index) => {
    if (index > 0) {
      const divider = document.createElement("hr");
      divider.className = "mcq-divider";
      list.appendChild(divider);
    }

    const row = document.createElement("div");
    row.className = "mcq-exam-item";
    row.dataset.index = String(index);
    const question = document.createElement("div");
    question.className = "mcq-question-text";
    renderMcqSafeContent(question, item.q);
    row.appendChild(question);

    const media = renderQuestionMedia(item);
    if (media) row.appendChild(media);

    const grid = document.createElement("div");
    grid.className = `mcq-options ${item.gridClass ?? ""}`;
    if (!graded && isLocked) grid.classList.add("is-timed-out");
    const chosen = getAnswer(index);

    item.options.forEach((option, optionIndex) => {
      const letter = letters[optionIndex];
      if (letter === undefined) throw new Error("MCQ exam option is missing its answer label.");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mcq-option-btn";

      if (graded) {
        button.disabled = true;
        if (letter === item.answer) button.classList.add("correct");
        else if (letter === chosen) button.classList.add("wrong");
      } else if (isLocked) {
        button.disabled = true;
        if (letter === chosen) button.classList.add("selected");
      } else {
        if (letter === chosen) button.classList.add("selected");
        button.addEventListener("click", () => {
          if (isPaused()) return;
          const hadUnansweredPrompt = getIsUnansweredPromptOpen();
          onToggleAnswer(index, letter);
          const activeLetter = getAnswer(index);
          Array.from(grid.children).forEach((element, keyIndex) => {
            element.classList.toggle("selected", letters[keyIndex] === activeLetter);
          });
          const progress = document.getElementById("mcq-toolbar-progress");
          if (progress) progress.textContent = `${getAnsweredCount()} / ${sessionItems.length} answered`;
          if (hadUnansweredPrompt) {
            onClearUnansweredPrompt();
            document.getElementById("mcq-unanswered-bar")?.remove();
          }
        });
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

    row.appendChild(grid);
    list.appendChild(row);
  });
  return list;
}

function buildUnansweredBar(context: McqExamContext, onSubmit: () => void): HTMLDivElement {
  const { sessionItems, getAnswer } = context;
  const missingCount = sessionItems.reduce(
    (count, _, index) => count + (getAnswer(index) === undefined ? 1 : 0),
    0
  );
  const bar = document.createElement("div");
  bar.id = "mcq-unanswered-bar";
  bar.className = "mcq-unanswered-bar";
  const message = document.createElement("span");
  message.className = "mcq-unanswered-msg";
  message.textContent = `You have ${missingCount} unanswered question${missingCount === 1 ? "" : "s"}.`;

  const actions = document.createElement("div");
  actions.className = "mcq-unanswered-actions";
  const scroll = document.createElement("button");
  scroll.type = "button";
  scroll.className = "btn";
  scroll.textContent = "Scroll to Unanswered";
  scroll.addEventListener("click", () => {
    const firstMissing = sessionItems.findIndex((_, index) => getAnswer(index) === undefined);
    if (firstMissing === -1) return;
    const row = document.querySelector<HTMLElement>(`.mcq-exam-item[data-index="${firstMissing}"]`);
    if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.classList.remove("mcq-unanswered-flash");
    void row.offsetWidth;
    row.classList.add("mcq-unanswered-flash");
  });

  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "btn-generate-next";
  skip.textContent = "Skip & Check Answers";
  skip.addEventListener("click", onSubmit);
  actions.append(scroll, skip);
  bar.append(message, actions);
  return bar;
}

export function renderMcqExamView(stage: HTMLElement, context: McqExamViewContext): void {
  const {
    sessionItems, unansweredPromptOpen, onTypeset, onCheck, onSubmit
  } = context;
  stage.innerHTML = "";
  stage.appendChild(renderMcqExamListDom(false, context));

  const footer = document.createElement("div");
  footer.className = "mcq-exam-footer";
  if (unansweredPromptOpen) footer.appendChild(buildUnansweredBar(context, onSubmit));

  const actions = document.createElement("div");
  actions.className = "problem-footer-actions";
  const check = document.createElement("button");
  check.type = "button";
  check.className = "btn-generate-next";
  check.textContent = "Check Answers";
  check.addEventListener("click", onCheck);
  actions.appendChild(check);
  footer.appendChild(actions);
  stage.appendChild(footer);
  onTypeset?.(stage);
}
