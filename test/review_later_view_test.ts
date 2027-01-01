import test from "node:test";
import assert from "node:assert/strict";
import { renderReviewLaterView } from "@ui/study/review_later_view.js";

class FakeClassList {
  readonly names = new Set<string>();
  add(...values: string[]): void {
    for (const value of values) this.names.add(value);
  }
  remove(...values: string[]): void {
    for (const value of values) this.names.delete(value);
  }
  contains(value: string): boolean {
    return this.names.has(value);
  }
}

class FakeElement {
  readonly tagName: string;
  children: FakeElement[] = [];
  attributes: Record<string, string> = {};
  listeners: Record<string, () => void> = {};
  classList = new FakeClassList();
  textContent = "";
  className = "";
  id = "";
  href = "";
  type = "";
  constructor(tag = "div") {
    this.tagName = tag;
  }
  append(...items: FakeElement[]): void {
    this.children.push(...items);
  }
  appendChild(item: FakeElement): FakeElement {
    this.children.push(item);
    return item;
  }
  replaceChildren(...items: FakeElement[]): void {
    this.children = [...items];
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }
  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null;
  }
  addEventListener(name: string, callback: () => void): void {
    this.listeners[name] = callback;
  }
  click(): void {
    this.listeners.click?.();
  }
}

function installDom(t: test.TestContext): void {
  const previous = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: (tag: string) => new FakeElement(tag)
  };
  t.after(() => {
    if (previous === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = previous;
  });
}

function all(root: FakeElement, className: string): FakeElement[] {
  const result: FakeElement[] = [];
  const pending = [...root.children];
  while (pending.length > 0) {
    const node = pending.shift();
    if (!node) continue;
    if (node.className.split(/\s+/).includes(className)) result.push(node);
    pending.push(...node.children);
  }
  return result;
}

function find(root: FakeElement, className: string): FakeElement | null {
  return all(root, className)[0] ?? null;
}

test("review later view shows empty state and back action", t => {
  installDom(t);
  const root = new FakeElement();
  let backCalls = 0;
  renderReviewLaterView(root as unknown as HTMLElement, {
    items: [],
    onStartReview: () => {},
    onBack: () => { backCalls += 1; }
  });

  assert.equal(root.classList.contains("review-later"), true);
  assert.equal(find(root, "review-later-empty")?.textContent, "No items are due for review.");
  assert.equal(find(root, "review-later-start"), null);
  const emptyAction = find(root, "review-later-empty-action");
  assert.ok(emptyAction);
  assert.equal(emptyAction.textContent, "Back to study activities");
  emptyAction.click();
  assert.equal(backCalls, 1);
});

test("review later view lists due items with reason, timing, and a primary start action", t => {
  installDom(t);
  const root = new FakeElement();
  let startCalls = 0;
  let backCalls = 0;
  renderReviewLaterView(root as unknown as HTMLElement, {
    items: [
      {
        id: "shafting:eq-1",
        topic: "Shafting",
        label: "Rigidity deflection",
        reason: "Mastery is below the 80% mastery criterion",
        dueTiming: "Last reviewed 3 days ago"
      }
    ],
    onStartReview: () => { startCalls += 1; },
    onBack: () => { backCalls += 1; }
  });

  const items = all(root, "review-later-item");
  assert.equal(items.length, 1);
  const item = items[0];
  assert.ok(item);
  assert.equal(find(item, "review-later-item-topic")?.textContent, "Shafting");
  assert.equal(find(item, "review-later-item-label")?.textContent, "Rigidity deflection");
  assert.equal(find(item, "review-later-item-reason")?.textContent, "Mastery is below the 80% mastery criterion");
  assert.equal(find(item, "review-later-item-timing")?.textContent, "Last reviewed 3 days ago");
  assert.equal(root.children.length > 0 && find(root, "review-later-description")?.textContent,
    "Due items, in review order. Mixed topics stay interleaved.");

  const start = find(root, "review-later-start");
  assert.ok(start);
  assert.equal(start.textContent, "Start review session");
  start.click();
  assert.equal(startCalls, 1);

  const back = find(root, "review-later-back");
  assert.ok(back);
  back.click();
  assert.equal(backCalls, 1);
});
