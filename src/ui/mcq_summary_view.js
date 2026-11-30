/**
 * MCQ completion summary renderer.
 *
 * This module knows how to present performance and next-batch choices. The
 * session controller owns scoring, the missed-question set, and transitions.
 */
import { renderMcqBatchCountSection } from "./mcq_setup_view.js";
import { renderMcqExamListDom } from "./mcq_exam_view.js";

export function renderMcqSummaryView(stage, context) {
  const {
    mode, correct, total, percent, answered, unanswered, elapsedTime,
    selectedQuestionCount, getSelectedQuestionCount, batchCountContext, onBatchCountChange,
    missedCount, onRetryMissed, onBackToSetup, onNewBatch, onContinueStudy,
    examListContext, onTypeset
  } = context;
  stage.innerHTML = "";

  const card = document.createElement("div");
  card.className = "mcq-summary-card";
  const top = document.createElement("div");
  top.className = "mcq-summary-top";

  const title = document.createElement("h2");
  title.className = "mcq-summary-title";
  title.textContent = mode === "study" ? "Study Session Complete" : "Exam Complete";
  const score = document.createElement("div");
  score.className = "mcq-exam-score";
  score.textContent = `Score: ${correct} / ${total} (${percent}%)`;

  const stats = document.createElement("div");
  stats.className = "mcq-summary-stats";
  const parts = [`Answered: ${answered}/${total}`];
  if (unanswered > 0) parts.push(`Skipped: ${unanswered}`);
  parts.push(`Time: ${elapsedTime}`);
  stats.textContent = parts.join(" · ");
  top.append(title, score, stats);
  card.appendChild(top);

  const batchWrap = document.createElement("div");
  batchWrap.className = "mcq-summary-batch";
  const batchHeader = document.createElement("div");
  batchHeader.className = "mcq-setup-section-head";
  const batchLabel = document.createElement("span");
  batchLabel.className = "mcq-setup-label";
  batchLabel.textContent = "Next Batch Questions";
  const totalBadge = document.createElement("span");
  totalBadge.className = "mcq-count-total-badge";
  totalBadge.textContent = `Total: ${selectedQuestionCount}`;
  batchHeader.append(batchLabel, totalBadge);
  batchWrap.appendChild(batchHeader);
  batchWrap.appendChild(renderMcqBatchCountSection(batchCountContext, () => {
    onBatchCountChange?.();
    totalBadge.textContent = `Total: ${getSelectedQuestionCount()}`;
  }));
  card.appendChild(batchWrap);

  const actions = document.createElement("div");
  actions.className = "mcq-exam-banner-actions";
  if (missedCount > 0) {
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn";
    retry.textContent = `Retry Missed (${missedCount})`;
    retry.addEventListener("click", onRetryMissed);
    actions.appendChild(retry);
  }

  if (typeof onContinueStudy === "function") {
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
  back.textContent = typeof onContinueStudy === "function" ? "Skip this activity" : "Back to Setup";
  back.addEventListener("click", onBackToSetup);

  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.className = "btn-generate-next";
  fresh.textContent = "New Batch";
  fresh.addEventListener("click", onNewBatch);
  actions.appendChild(back);
  if (typeof onContinueStudy !== "function") actions.appendChild(fresh);
  card.appendChild(actions);
  stage.appendChild(card);

  if (mode === "exam") {
    stage.appendChild(renderMcqExamListDom(true, examListContext));
    onTypeset?.(stage);
  }
}
