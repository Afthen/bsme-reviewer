import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyLessonView } from "@ui/study/study_lesson_view.js";
import type { LessonPart, LessonReadingLink } from "@core/study/lesson_gate.js";
import { cantileverEndLoadDeflectionLesson } from "@topics/machine_design/beams/cantilever_end_load_deflection/lesson.js";

type Listener = (event?: unknown) => void;

class MockClassList {
  values = new Set<string>();
  add(...values: string[]): void { values.forEach(value => this.values.add(value)); }
  remove(...values: string[]): void { values.forEach(value => this.values.delete(value)); }
  contains(value: string): boolean { return this.values.has(value); }
}

let activeElement: MockElement | null = null;

class MockElement {
  tagName: string;
  children: MockElement[] = [];
  parentNode: MockElement | null = null;
  attributes: Record<string, string> = {};
  listeners: Record<string, Listener[]> = {};
  classList = new MockClassList();
  _text = "";
  id = "";
  type = "";
  tabIndex = 0;
  value = "";
  min = "";
  max = "";
  step = "";
  href = "";
  target = "";
  rel = "";
  htmlFor = "";
  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
  }
  set className(value: string) {
    this.classList = new MockClassList();
    String(value).split(/\s+/).filter(Boolean).forEach(name => this.classList.add(name));
  }
  get className(): string { return [...this.classList.values].join(" "); }
  set textContent(value: string) { this._text = String(value ?? ""); this.children = []; }
  get textContent(): string { return this._text + this.children.map(child => child.textContent).join(""); }
  setAttribute(name: string, value: string): void { this.attributes[name] = String(value); }
  getAttribute(name: string): string | null { return this.attributes[name] ?? null; }
  append(...nodes: MockElement[]): void { nodes.forEach(node => { node.parentNode = this; this.children.push(node); }); }
  appendChild(node: MockElement): MockElement { this.append(node); return node; }
  replaceChildren(...nodes: MockElement[]): void { this.children = []; this._text = ""; this.append(...nodes); }
  addEventListener(type: string, fn: Listener): void { (this.listeners[type] ||= []).push(fn); }
  click(): void { (this.listeners.click || []).forEach(fn => fn({ target: this })); }
  focus(): void { activeElement = this; }
}

const PARTS: readonly LessonPart[] = [
  {
    kind: "key-idea",
    heading: "Key idea",
    body: ["A diesel cycle turns heat into work with air."]
  },
  {
    kind: "relations",
    heading: "Relations with plain meaning",
    body: ["Each relation names one real relation from this topic."],
    relations: [
      { symbol: "r_k = r_c * r_e", formula: "r_k = r_c * r_e", meaning: "Compression ratio equals cutoff ratio times expansion ratio." }
    ]
  },
  {
    kind: "worked-example",
    heading: "Worked example",
    body: ["The system solves the default inputs step by step."],
    steps: [{ step: "State 1", content: "Air enters the compressor at temperature T_1." }]
  }
];

function withDocument(run: (focus: () => MockElement | null) => void): void {
  const previous = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: (tag: string) => new MockElement(tag)
  };
  activeElement = null;
  try {
    run(() => activeElement);
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globalThis, "document");
    else (globalThis as { document?: unknown }).document = previous;
  }
}

function all(root: MockElement, className: string): MockElement[] {
  const result: MockElement[] = [];
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift()!;
    if (node.className.split(/\s+/).includes(className)) result.push(node);
    pending.push(...node.children);
  }
  return result;
}

function first(root: MockElement, className: string): MockElement {
  const [found] = all(root, className);
  assert.ok(found, `expected an element with class ${className}`);
  return found;
}

function buttons(root: MockElement): MockElement[] {
  const result: MockElement[] = [];
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift()!;
    if (node.tagName === "BUTTON") result.push(node);
    pending.push(...node.children);
  }
  return result;
}

interface RenderOverrides {
  title?: string;
  parts?: readonly LessonPart[];
  reading?: readonly LessonReadingLink[];
  onComplete?: () => void;
  onSkip?: () => void;
  onBack?: () => void;
}

function render(overrides: RenderOverrides = {}): { root: MockElement; calls: string[] } {
  const root = new MockElement("section");
  const calls: string[] = [];
  renderStudyLessonView(root as unknown as HTMLElement, {
    topicId: "powerplant_design_diesel_cycle",
    title: "Ideal Simple Diesel Cycle",
    parts: PARTS,
    onComplete: () => calls.push("complete"),
    onSkip: () => calls.push("skip"),
    onBack: () => calls.push("back"),
    ...overrides
  });
  return { root, calls };
}

test("Learn lesson view renders a Material 3 card, one primary action, and accessible labels", t => {
  withDocument(() => {
    const { root } = render();
    assert.equal(root.classList.contains("study-lesson"), true);
    assert.equal(root.children.find(node => node.tagName === "ARTICLE")?.className, "study-lesson-content");
    assert.equal(first(root, "study-lesson-title").textContent, "Learn");
    assert.equal(first(root, "study-lesson-topic-title").textContent, "Ideal Simple Diesel Cycle");
    assert.equal(first(root, "study-lesson-progress").textContent, "Part 1 of 3");
    const creditNote = first(root, "study-lesson-credit-note");
    assert.match(creditNote.textContent, /no mastery credit/i);
    assert.equal(all(root, "study-lesson-primary").length, 1);
    assert.equal(first(root, "study-lesson-primary").className.includes("btn-primary"), true);
    const controls = buttons(root);
    assert.deepEqual(controls.map(button => button.textContent), ["Skip lesson", "Next part"]);
    assert.equal(
      controls.every(
        button => button.type === "button" && (button.getAttribute("aria-label") ?? button.textContent) === button.textContent
      ),
      true
    );
    const skip = controls.find(button => button.textContent === "Skip lesson")!;
    assert.equal(skip.getAttribute("aria-describedby"), creditNote.id);
    const notice = first(root, "study-lesson-skip-notice");
    assert.equal(notice.getAttribute("aria-live"), "polite");
    assert.equal(notice.getAttribute("aria-atomic"), "true");
    const group = first(root, "study-lesson-controls");
    assert.equal(group.getAttribute("role"), "group");
    assert.equal(group.getAttribute("aria-label"), "Lesson controls");
  });
});

test("Learn lesson view keeps no-credit skip behaviour and one primary action per part", t => {
  withDocument(() => {
    const { root, calls } = render();
    buttons(root).find(button => button.textContent === "Skip lesson")!.click();
    assert.deepEqual(calls, ["skip"]);
    assert.match(first(root, "study-lesson-skip-notice").textContent, /skipped\. No credit/i);
  });
});

test("Learn lesson view moves to the next part, focuses its heading, and finishes the lesson", t => {
  withDocument(focus => {
    const { root, calls } = render();
    buttons(root).find(button => button.textContent === "Next part")!.click();
    assert.equal(first(root, "study-lesson-progress").textContent, "Part 2 of 3");
    assert.equal(first(root, "study-lesson-part-heading").textContent, "Relations with plain meaning");
    assert.equal(focus(), first(root, "study-lesson-part-heading"));
    assert.deepEqual(buttons(root).map(button => button.textContent), ["Back to topic", "Skip lesson", "Next part"]);
    assert.equal(all(root, "study-lesson-primary").length, 1);
    buttons(root).find(button => button.textContent === "Next part")!.click();
    assert.equal(first(root, "study-lesson-progress").textContent, "Part 3 of 3");
    assert.deepEqual(buttons(root).map(button => button.textContent), ["Back to topic", "Skip lesson", "Finish lesson"]);
    assert.equal(all(root, "study-lesson-primary").length, 1);
    buttons(root).find(button => button.textContent === "Back to topic")!.click();
    assert.deepEqual(calls, ["back"]);
    buttons(root).find(button => button.textContent === "Finish lesson")!.click();
    assert.deepEqual(calls, ["back", "complete"]);
    assert.match(first(root, "study-lesson-skip-notice").textContent, /Lesson seen/);
  });
});

test("Learn lesson view updates the interactive value live and gives instant check feedback", () => {
  withDocument(() => {
    const { root } = render({
      topicId: cantileverEndLoadDeflectionLesson.topicId,
      title: cantileverEndLoadDeflectionLesson.title,
      parts: cantileverEndLoadDeflectionLesson.parts,
      reading: cantileverEndLoadDeflectionLesson.reading
    });
    buttons(root).find(button => button.textContent === "Next part")!.click();
    buttons(root).find(button => button.textContent === "Next part")!.click();
    const input = first(root, "study-lesson-interactive-input");
    assert.equal(input.value, "1000");
    const result = first(root, "study-lesson-interactive-result");
    assert.equal(result.textContent, "Tip deflection delta: 8.33 mm");
    input.value = "2000";
    input.listeners.input![0]!({ target: input });
    assert.equal(result.textContent, "Tip deflection delta: 16.7 mm");
    buttons(root).find(button => button.textContent === "Next part")!.click();
    const options = all(root, "study-lesson-check-option");
    assert.equal(options.length, 9);
    const firstCheck = all(root, "study-lesson-check")[0]!;
    const firstFeedback = firstCheck.children.find(child => child.className === "study-lesson-check-feedback")!;
    firstCheck.children[1]!.children[0]!.click();
    assert.match(firstFeedback.textContent, /^Try again\./);
    firstCheck.children[1]!.children[2]!.click();
    assert.match(firstFeedback.textContent, /^Correct\./);
    const readingLink = first(root, "study-lesson-reading-link");
    assert.equal(readingLink.textContent, "Strength of Materials (LibreTexts)");
    assert.match(readingLink.href, /^https:\/\/eng\.libretexts\.org\//);
  });
});

test("Learn lesson view ignores a missing root and an empty lesson", () => {
  assert.doesNotThrow(() => renderStudyLessonView(null, {
    topicId: "powerplant_design_diesel_cycle",
    title: "Ideal Simple Diesel Cycle",
    parts: PARTS,
    onComplete: () => {},
    onSkip: () => {},
    onBack: () => {}
  }));
  withDocument(() => {
    const root = new MockElement("section");
    renderStudyLessonView(root as unknown as HTMLElement, {
      topicId: "powerplant_design_diesel_cycle",
      title: "Ideal Simple Diesel Cycle",
      parts: [],
      onComplete: () => {},
      onSkip: () => {},
      onBack: () => {}
    });
    assert.equal(root.children.length, 0);
  });
});
