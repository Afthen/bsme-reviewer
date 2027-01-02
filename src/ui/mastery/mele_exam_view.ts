import { buildMeleExam } from "@core/mastery/mele_exam.js";
import type { MeleExamItem, MeleSubjectId } from "@core/mastery/mele_exam.js";
import { createMeleExamSession, answerMeleExamItem, submitMeleExam } from "@core/mastery/mele_exam_session.js";
import { scoreMeleExam } from "@core/mastery/mele_exam_report.js";
import { loadMeleExamBank } from "@core/mastery/mele_exam_bank.js";
import { computeMeleReadiness } from "@core/mastery/mele_readiness.js";

export interface RenderMeleExamViewOptions {
  readonly predictedReadiness?: number;
  readonly topics?: readonly { readonly id: string; readonly title: string; readonly mastery: number; readonly hasEvidence?: boolean }[];
  readonly onBack?: () => void;
  readonly bank?: Readonly<Record<MeleSubjectId, readonly MeleExamItem[]>>;
  readonly totalItems?: number;
  readonly durationSeconds?: number;
}

export function formatMeleExamTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${rest < 10 ? "0" : ""}${rest}`;
}

export function formatMeleExamPrompt(prompt: string): string {
  if (!prompt) return prompt;
  return prompt.charAt(0).toUpperCase() + prompt.slice(1);
}

function makeElement(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildBreadcrumb(label: string, onBack: () => void): HTMLElement {
  const breadcrumbs = makeElement("nav", "primer-breadcrumbs");
  breadcrumbs.setAttribute("aria-label", "Breadcrumb");
  const list = makeElement("ol", "");
  const studyCrumb = makeElement("li", "");
  const studyLink = makeElement("a", "", "Study");
  studyLink.setAttribute("href", "#view-study");
  studyLink.addEventListener("click", event => {
    event.preventDefault();
    onBack();
  });
  studyCrumb.appendChild(studyLink);
  const currentCrumb = makeElement("li", "", label);
  currentCrumb.setAttribute("aria-current", "page");
  list.append(studyCrumb, currentCrumb);
  breadcrumbs.appendChild(list);
  return breadcrumbs;
}

export async function renderMeleExamView(
  root: HTMLElement | null,
  options: RenderMeleExamViewOptions = {}
): Promise<void> {
  if (!root) return;
  root.replaceChildren();
  root.classList.add("mele-exam-view");
  const title = document.createElement("h1");
  title.textContent = "Mock MELE exam";
  const status = document.createElement("p");
  status.textContent = "Loading real item bank...";
  root.append(title, status);

  const predictedReadiness = options.predictedReadiness !== undefined
    ? options.predictedReadiness
    : options.topics
      ? computeMeleReadiness(options.topics.map(topic => ({
          id: topic.id,
          title: topic.title,
          mastery: topic.mastery,
          hasEvidence: topic.hasEvidence === true
        }))).readiness
      : undefined;

  const bank = options.bank ?? await loadMeleExamBank();
  const totalItems = options.totalItems ?? 30;
  const durationSeconds = options.durationSeconds ?? 30 * 60;
  const form = buildMeleExam(bank, { totalItems, seed: "mele-real-exam" });
  let session = createMeleExamSession(form, durationSeconds, predictedReadiness);
  session = { ...session, status: "running" };

  root.replaceChildren();
  const onBack = options.onBack ?? (() => {
    if (typeof window !== "undefined") {
      window.location.hash = "#view-study";
      window.location.reload();
    }
  });
  const header = makeElement("header", "primer-page-header");
  header.append(buildBreadcrumb("Mock MELE exam", onBack), title);
  const timer = makeElement("p", "mele-exam-timer");
  timer.setAttribute("role", "timer");
  timer.textContent = `Time left: ${formatMeleExamTime(durationSeconds)}`;
  const itemHost = makeElement("div", "mele-exam-item");
  const submit = makeElement("button", "btn btn-primary mele-exam-submit", "Submit exam");
  (submit as HTMLButtonElement).type = "button";
  const report = makeElement("div", "mele-exam-report");
  report.setAttribute("aria-live", "polite");
  root.append(header, timer, itemHost, submit, report);

  let index = 0;
  let remaining = durationSeconds;
  let timerId: ReturnType<typeof setInterval> | undefined;
  let submitted = false;

  function stopTimer(): void {
    if (timerId !== undefined) {
      clearInterval(timerId);
      timerId = undefined;
    }
  }

  function finish(): void {
    if (submitted) return;
    submitted = true;
    stopTimer();
    session = submitMeleExam(session);
    const scored = scoreMeleExam(session);
    const gaps = scored.subjects.filter(subject => subject.total === 0).map(subject => subject.subject);
    let text = `Score ${scored.totalCorrect}/${scored.totalItems} (${Math.round(scored.percent * 100)}%). Weighted ${Math.round(scored.weightedScore * 100)}%.${gaps.length ? ` Gaps: ${gaps.join(", ")}` : ""}`;
    if (scored.predictedReadiness !== undefined) {
      const delta = scored.readinessDelta ?? 0;
      const sign = delta >= 0 ? "+" : "";
      text += ` Readiness predicted ${Math.round(scored.predictedReadiness * 100)}%, exam scored ${Math.round(scored.weightedScore * 100)}% (delta ${sign}${Math.round(delta * 100)} pts).`;
    }
    report.textContent = text;
  }

  function renderCurrent(): void {
    itemHost.replaceChildren();
    const item = form.items[index];
    if (!item) {
      itemHost.textContent = "No items available.";
      return;
    }
    const position = makeElement("p", "mele-exam-progress", `Question ${index + 1} of ${form.items.length}`);
    const prompt = makeElement("p", "mele-exam-prompt", formatMeleExamPrompt(item.prompt));
    const choices = makeElement("div", "mele-exam-choices");
    const buttons: HTMLButtonElement[] = [];
    const syncSelection = (): void => {
      const answer = session.answers[item.id];
      for (let i = 0; i < buttons.length; i++) {
        const selected = answer === i;
        buttons[i]!.classList.toggle("is-selected", selected);
        buttons[i]!.setAttribute("aria-pressed", selected ? "true" : "false");
      }
    };
    for (let i = 0; i < item.choices.length; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mele-exam-choice";
      button.textContent = item.choices[i]!;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        session = answerMeleExamItem(session, item.id, i);
        syncSelection();
      });
      buttons.push(button);
      choices.appendChild(button);
    }
    itemHost.append(position, prompt, choices);
    if (index < form.items.length - 1) {
      const next = makeElement("button", "btn mele-exam-next", "Next");
      (next as HTMLButtonElement).type = "button";
      next.addEventListener("click", () => {
        index = Math.min(form.items.length - 1, index + 1);
        renderCurrent();
      });
      itemHost.appendChild(next);
    }
    syncSelection();
  }

  timerId = setInterval(() => {
    if (submitted) {
      stopTimer();
      return;
    }
    remaining = Math.max(0, remaining - 1);
    timer.textContent = `Time left: ${formatMeleExamTime(remaining)}`;
    if (remaining === 0) finish();
  }, 1000);

  submit.addEventListener("click", finish);
  renderCurrent();
}
