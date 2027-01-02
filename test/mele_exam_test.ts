import test from "node:test";
import assert from "node:assert/strict";
import { buildMeleExam } from "@core/mastery/mele_exam.js";

const bank = {
  "prc-mathematics-economics-basic-sciences": [
    { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 },
    { id: "m2", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "m", choices: ["a", "b"], correctIndex: 0 }
  ],
  "prc-machine-design-materials-shop-practice": [
    { id: "d1", subject: "prc-machine-design-materials-shop-practice" as const, prompt: "d", choices: ["a", "b"], correctIndex: 0 }
  ],
  "prc-power-plant-engineering": [
    { id: "p1", subject: "prc-power-plant-engineering" as const, prompt: "p", choices: ["a", "b"], correctIndex: 0 },
    { id: "p2", subject: "prc-power-plant-engineering" as const, prompt: "p", choices: ["a", "b"], correctIndex: 0 }
  ]
};

test("builder is deterministic for the same seed", () => {
  const first = buildMeleExam(bank, { totalItems: 3, seed: "seed-a" });
  const second = buildMeleExam(bank, { totalItems: 3, seed: "seed-a" });
  assert.deepEqual(first.items.map(item => item.id), second.items.map(item => item.id));
});

test("builder uses no duplicate items", () => {
  const form = buildMeleExam(bank, { totalItems: 4, seed: "seed-b" });
  const ids = form.items.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("builder respects weighted counts", () => {
  const form = buildMeleExam(bank, { totalItems: 4, seed: "seed-c" });
  assert.equal(form.items.length, 4);
});
class ExamFakeElement {
  tagName: string;
  children: ExamFakeElement[] = [];
  attributes: Record<string, string> = {};
  listeners: Record<string, ((event?: { preventDefault: () => void }) => void)[]> = {};
  classList = {
    names: new Set<string>(),
    add: (...values: string[]) => { for (const value of values) this.classList.names.add(value); },
    remove: (...values: string[]) => { for (const value of values) this.classList.names.delete(value); },
    contains: (value: string) => this.classList.names.has(value),
    toggle: (value: string, force?: boolean) => {
      const on = force ?? !this.classList.names.has(value);
      if (on) this.classList.names.add(value);
      else this.classList.names.delete(value);
      return on;
    }
  };
  textContent = "";
  className = "";
  id = "";
  href = "";
  type = "";
  constructor(tag = "div") {
    this.tagName = tag;
  }
  append(...items: ExamFakeElement[]): void {
    this.children.push(...items);
  }
  appendChild(item: ExamFakeElement): ExamFakeElement {
    this.children.push(item);
    return item;
  }
  replaceChildren(...items: ExamFakeElement[]): void {
    this.children = [...items];
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }
  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null;
  }
  addEventListener(name: string, callback: (event?: { preventDefault: () => void }) => void): void {
    (this.listeners[name] ??= []).push(callback);
  }
  click(): void {
    for (const listener of this.listeners.click ?? []) listener({ preventDefault: () => {} });
  }
}

function examFind(root: ExamFakeElement, className: string): ExamFakeElement | null {
  const pending = [...root.children];
  while (pending.length > 0) {
    const node = pending.shift();
    if (!node) continue;
    if (node.className.split(/\s+/).includes(className)) return node;
    pending.push(...node.children);
  }
  return null;
}

test("mock exam timer formats seconds as minutes and seconds", async () => {
  const { formatMeleExamTime, formatMeleExamPrompt } = await import("@ui/mastery/mele_exam_view.js");
  assert.equal(formatMeleExamTime(1800), "30:00");
  assert.equal(formatMeleExamTime(65), "1:05");
  assert.equal(formatMeleExamTime(0), "0:00");
  assert.equal(formatMeleExamPrompt("me laws contract law: What should be done first?"), "Me laws contract law: What should be done first?");
});

test("mock exam view shows a back link, styled choices, a readable timer, and submits once", async t => {
  const { renderMeleExamView } = await import("@ui/mastery/mele_exam_view.js");
  const previous = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: (tag: string) => new ExamFakeElement(tag)
  };
  t.after(() => {
    if (previous === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = previous;
  });
  const root = new ExamFakeElement("div");
  let backCalls = 0;
  const fakeBank = {
    "prc-mathematics-economics-basic-sciences": [
      { id: "m1", subject: "prc-mathematics-economics-basic-sciences" as const, prompt: "first question", choices: ["alpha", "beta"], correctIndex: 0 }
    ],
    "prc-machine-design-materials-shop-practice": [
      { id: "d1", subject: "prc-machine-design-materials-shop-practice" as const, prompt: "design question", choices: ["gamma", "delta"], correctIndex: 1 }
    ],
    "prc-power-plant-engineering": [
      { id: "p1", subject: "prc-power-plant-engineering" as const, prompt: "plant question", choices: ["epsilon", "zeta"], correctIndex: 0 }
    ]
  };
  await renderMeleExamView(root as unknown as HTMLElement, {
    bank: fakeBank,
    totalItems: 3,
    durationSeconds: 1800,
    onBack: () => { backCalls += 1; }
  });

  const timer = examFind(root, "mele-exam-timer");
  assert.ok(timer);
  assert.equal(timer.textContent, "Time left: 30:00");
  assert.equal(examFind(root, "atlas-back"), null);
  const choices = examFind(root, "mele-exam-choices");
  assert.ok(choices);
  assert.equal(choices.children.length, 2);
  assert.equal(choices.children[0]?.className, "mele-exam-choice");
  const prompt = examFind(root, "mele-exam-prompt");
  assert.ok(prompt);
  assert.equal(prompt.textContent.charAt(0), prompt.textContent.charAt(0).toUpperCase());

  const studyLink = examFind(root, "primer-breadcrumbs")?.children
    .flatMap(list => list.children)
    .flatMap(item => item.children)
    .find(node => node.tagName === "a");
  assert.ok(studyLink);
  studyLink.click();
  assert.equal(backCalls, 1);

  const submit = examFind(root, "mele-exam-submit");
  assert.ok(submit);
  submit.click();
  const report = examFind(root, "mele-exam-report");
  assert.ok(report);
  assert.match(report.textContent, /^Score \d+\/3/);
});
