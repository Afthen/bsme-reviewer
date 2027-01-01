import { buildMeleExam } from "@core/mastery/mele_exam.js";
import { createMeleExamSession, answerMeleExamItem, submitMeleExam } from "@core/mastery/mele_exam_session.js";
import { scoreMeleExam } from "@core/mastery/mele_exam_report.js";
import { loadMeleExamBank } from "@core/mastery/mele_exam_bank.js";

export async function renderMeleExamView(root: HTMLElement | null): Promise<void> {
  if (!root) return;
  root.replaceChildren();
  root.classList.add("mele-exam-view");
  const title = document.createElement("h1");
  title.textContent = "Mock MELE exam";
  const status = document.createElement("p");
  status.textContent = "Loading real item bank...";
  root.append(title, status);

  const bank = await loadMeleExamBank();
  const form = buildMeleExam(bank, { totalItems: 30, seed: "mele-real-exam" });
  let session = createMeleExamSession(form, 30 * 60);
  session = { ...session, status: "running" };

  root.replaceChildren();
  root.append(title);
  const timer = document.createElement("p");
  timer.className = "mele-exam-timer";
  timer.textContent = `Time: ${session.remainingSeconds}s`;
  const itemHost = document.createElement("div");
  itemHost.className = "mele-exam-item";
  const submit = document.createElement("button");
  submit.type = "button";
  submit.className = "btn btn-primary";
  submit.textContent = "Submit exam";
  const report = document.createElement("div");
  report.className = "mele-exam-report";
  root.append(timer, itemHost, submit, report);

  let index = 0;
  function renderCurrent(): void {
    itemHost.replaceChildren();
    const item = form.items[index];
    if (!item) {
      itemHost.textContent = "No items available.";
      return;
    }
    const prompt = document.createElement("p");
    prompt.textContent = item.prompt;
    itemHost.appendChild(prompt);
    const choices = document.createElement("div");
    for (let i = 0; i < item.choices.length; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.choices[i]!;
      button.addEventListener("click", () => {
        session = answerMeleExamItem(session, item.id, i);
      });
      choices.appendChild(button);
    }
    itemHost.appendChild(choices);
    const next = document.createElement("button");
    next.type = "button";
    next.textContent = "Next";
    next.addEventListener("click", () => {
      index = Math.min(form.items.length - 1, index + 1);
      renderCurrent();
    });
    itemHost.appendChild(next);
  }
  renderCurrent();

  submit.addEventListener("click", () => {
    session = submitMeleExam(session);
    const scored = scoreMeleExam(session);
    const gaps = scored.subjects.filter(subject => subject.total === 0).map(subject => subject.subject);
    report.textContent = `Score ${scored.totalCorrect}/${scored.totalItems} (${Math.round(scored.percent * 100)}%). Weighted ${Math.round(scored.weightedScore * 100)}%.${gaps.length ? ` Gaps: ${gaps.join(", ")}` : ""}`;
  });
}