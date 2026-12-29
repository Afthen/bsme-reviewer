import { renderMcqBatchCountSection, type McqBatchCountContext } from "@ui/mcq/mcq_setup_view.js";
import { renderMcqExamListDom, type McqExamContext } from "@ui/mcq/mcq_exam_view.js";

export interface McqSummaryContext {
  readonly mode: "study" | "exam";
  readonly correct: number;
  readonly total: number;
  readonly percent: number;
  readonly answered: number;
  readonly unanswered: number;
  readonly elapsedTime: string;
  readonly selectedQuestionCount: number;
  getSelectedQuestionCount(): number;
  readonly batchCountContext: McqBatchCountContext;
  onBatchCountChange?: (() => void) | undefined;
  readonly missedCount: number;
  onRetryMissed(): void;
  onBackToSetup(): void;
  onNewBatch(): void;
  readonly onContinueStudy?: (() => void) | null;
  readonly examListContext: McqExamContext;
  readonly onTypeset?: (stage: HTMLElement) => void;
}

function createBreadcrumbs(labels: readonly string[]): HTMLElement {
  const nav = document.createElement("nav");
  nav.className = "primer-breadcrumbs";
  nav.setAttribute("aria-label", "Breadcrumb");
  const list = document.createElement("ol");
  labels.forEach((label, index) => {
    const item = document.createElement("li");
    if (index === labels.length - 1) {
      item.textContent = label;
      item.setAttribute("aria-current", "page");
    } else {
      const link = document.createElement("a");
      link.href = index === 0 ? "#view-study" : "#view-mcq";
      link.textContent = label;
      item.appendChild(link);
    }
    list.appendChild(item);
  });
  nav.appendChild(list);
  return nav;
}

export function renderMcqSummaryView(stage: HTMLElement, context: McqSummaryContext): void {
  const {
    mode, correct, total, percent, answered, unanswered, elapsedTime,
    selectedQuestionCount, getSelectedQuestionCount, batchCountContext, onBatchCountChange,
    missedCount, onRetryMissed, onBackToSetup, onNewBatch, onContinueStudy,
    examListContext, onTypeset
  } = context;
  stage.innerHTML = "";

  const card = document.createElement("div");
  card.className = "mcq-summary-card";
  card.setAttribute("role", "region");
  card.setAttribute("aria-label", "Multiple-choice session summary");
  const top = document.createElement("header");
  top.className = "mcq-summary-top primer-page-header";
  top.appendChild(createBreadcrumbs(["Study", "Multiple choice", "Summary"]));

  const title = document.createElement("h1");
  title.className = "mcq-summary-title";
  title.id = "mcq-summary-title";
  card.setAttribute("aria-labelledby", title.id);
  const isSharedQueueActivity = typeof onContinueStudy === "function";
  title.textContent = isSharedQueueActivity
    ? "Activity Complete"
    : (mode === "study" ? "Study Session Complete" : "Exam Complete");
  const score = document.createElement("div");
  score.className = "mcq-exam-score";
  score.textContent = "Score: " + correct + " / " + total + " (" + percent + "%)";

  const stats = document.createElement("div");
  stats.className = "mcq-summary-stats";
  const parts = ["Answered: " + answered + "/" + total];
  if (unanswered > 0) parts.push("Skipped: " + unanswered);
  parts.push("Time: " + elapsedTime);
  stats.textContent = parts.join(" · ");
  top.append(title, score, stats);
  card.appendChild(top);

  if (!isSharedQueueActivity) {
    const batchWrap = document.createElement("div");
    batchWrap.className = "mcq-summary-batch";
    const batchHeader = document.createElement("div");
    batchHeader.className = "mcq-setup-section-head";
    const batchLabel = document.createElement("span");
    batchLabel.className = "mcq-setup-label";
    batchLabel.textContent = "Next Batch Questions";
    const totalBadge = document.createElement("span");
    totalBadge.className = "mcq-count-total-badge";
    totalBadge.textContent = "Total: " + selectedQuestionCount;
    batchHeader.append(batchLabel, totalBadge);
    batchWrap.appendChild(batchHeader);
    batchWrap.appendChild(renderMcqBatchCountSection(batchCountContext, () => {
      onBatchCountChange?.();
      totalBadge.textContent = "Total: " + getSelectedQuestionCount();
    }));
    card.appendChild(batchWrap);
  }

  const actions = document.createElement("div");
  actions.className = "mcq-exam-banner-actions";
  if (!isSharedQueueActivity && missedCount > 0) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn";
    retry.textContent = "Retry Missed (" + missedCount + ")";
    retry.addEventListener("click", onRetryMissed);
    actions.appendChild(retry);
  }

  if (onContinueStudy) {
    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn-generate-next";
    next.textContent = "Continue Study";
    next.addEventListener("click", onContinueStudy);
    actions.appendChild(next);
  }

  const back = document.createElement("button");
  back.type = "button";
  back.className = "btn";
  back.textContent = isSharedQueueActivity ? "Skip this activity" : "Back to Setup";
  back.addEventListener("click", onBackToSetup);

  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.className = "btn-generate-next";
  fresh.textContent = "New Batch";
  fresh.addEventListener("click", onNewBatch);
  actions.appendChild(back);
  if (!isSharedQueueActivity) actions.appendChild(fresh);
  card.appendChild(actions);
  stage.appendChild(card);

  if (mode === "exam") {
    stage.appendChild(renderMcqExamListDom(true, examListContext));
    onTypeset?.(stage);
  }
}
