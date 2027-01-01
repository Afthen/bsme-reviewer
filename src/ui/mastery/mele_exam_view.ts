import { buildMeleExam } from "@core/mastery/mele_exam.js";
import { createMeleExamSession, answerMeleExamItem, submitMeleExam } from "@core/mastery/mele_exam_session.js";
import { scoreMeleExam } from "@core/mastery/mele_exam_report.js";

const DEMO_BANK = {
  "prc-mathematics-economics-basic-sciences": [
    { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "2 + 2 = ?", choices: ["3", "4", "5"], correctIndex: 1 }
  ],
  "prc-machine-design-materials-shop-practice": [
    { id: "d1", subject: "prc-machine-design-materials-shop-practice" as const, prompt: "Bolt torque unit?", choices: ["N", "N·m", "Pa"], correctIndex: 1 }
  ],
  "prc-power-plant-engineering": [
    { id: "p1", subject: "prc-power-plant-engineering" as const, prompt: "Boiler pressure unit?", choices: ["Pa", "N", "m"], correctIndex: 0 }
  ]
};

export function renderMeleExamView(root: HTMLElement | null): void {
  if (!root) return;
  root.replaceChildren();
  root.classList.add("mele-exam-view");
  const form = buildMeleExam(DEMO_BANK, { totalItems: 3, seed: "demo" });
  let session = createMeleExamSession(form, 10 * 60);
  session = { ...session, status: "running" };

  const title = document.createElement("h1");
  title.textContent = "Mock MELE exam";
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

  function renderCurrent(): void {
    const item = form.items[0]!;
    itemHost.textContent = item.prompt;
    const choices = document.createElement("div");
    for (let i = 0; i < item.choices.length; i++) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.choices[i]!;
      button.addEventListener("click", () => {
        session = answerMeleExamItem(session, item.id, i);
        renderCurrent();
      });
      choices.appendChild(button);
    }
    itemHost.appendChild(choices);
  }
  renderCurrent();

  submit.addEventListener("click", () => {
    session = submitMeleExam(session);
    const scored = scoreMeleExam(session);
    report.textContent = `Score ${scored.totalCorrect}/${scored.totalItems} (${Math.round(scored.percent * 100)}%)`;
  });

  root.append(title, timer, itemHost, submit, report);
}