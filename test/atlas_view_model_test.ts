import test from "node:test";
import assert from "node:assert/strict";
import {
  FLOW_MASTERY_CRITERION
} from "@core/study/flow_state.js";
import { buildAtlasViewModel, renderAtlasView } from "@ui/atlas/atlas_view.js";

test("atlas view model groups topics by area and reports state from real mastery data", () => {
  const model = buildAtlasViewModel([
    { id: "shafts", title: "Shafts", subject: "Mechanics", mastery: 0.5, hasEvidence: true, attempts: 3 },
    { id: "gears", title: "Gears", subject: "Mechanics", mastery: 0.9, hasEvidence: true, attempts: 4 },
    { id: "fluids", title: "Fluids", subject: "Fluids", mastery: 0, hasEvidence: false, attempts: 0 }
  ]);
  assert.equal(model.groups.length, 2);
  assert.equal(model.groups[0]?.label, "Fluids");
  assert.equal(model.groups[1]?.topics.length, 2);
  assert.equal(model.topics.find(topic => topic.id === "shafts")?.state, "Developing");
  assert.equal(model.topics.find(topic => topic.id === "fluids")?.state, "Not assessed");
  assert.equal(model.isEmpty, false);
});

test("atlas view model current target and next action come from provided state", () => {
  const model = buildAtlasViewModel({
    topics: [{ id: "shafts", title: "Shafts", subject: "Mechanics", mastery: 0.5, hasEvidence: true, attempts: 3 }],
    currentTarget: "Study Shafts",
    currentTopic: "Shafts",
    nextAction: { kind: "start-short-session", label: "Start a short study session", detail: "detail", target: "start" }
  });
  assert.equal(model.currentTarget, "Study Shafts");
  assert.equal(model.currentTopic, "Shafts");
  assert.equal(model.nextAction.label, "Start a short study session");
});

test("atlas view model empty state is honest", () => {
  const model = buildAtlasViewModel([]);
  assert.equal(model.isEmpty, true);
  assert.equal(model.groups.length, 0);
  assert.equal(model.topics.length, 0);
  assert.match(model.summary, /No topics/);
});

class AtlasFakeElement {
  tagName: string;
  children: AtlasFakeElement[] = [];
  attributes: Record<string, string> = {};
  listeners: Record<string, ((event: { preventDefault: () => void }) => void)[]> = {};
  classList = {
    names: new Set<string>(),
    add: (...values: string[]) => { for (const value of values) this.classList.names.add(value); },
    remove: (...values: string[]) => { for (const value of values) this.classList.names.delete(value); },
    contains: (value: string) => this.classList.names.has(value)
  };
  textContent = "";
  className = "";
  id = "";
  href = "";
  type = "";
  constructor(tag = "div") {
    this.tagName = tag;
  }
  append(...items: AtlasFakeElement[]): void {
    this.children.push(...items);
  }
  appendChild(item: AtlasFakeElement): AtlasFakeElement {
    this.children.push(item);
    return item;
  }
  replaceChildren(...items: AtlasFakeElement[]): void {
    this.children = [...items];
  }
  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }
  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null;
  }
  addEventListener(name: string, callback: (event: { preventDefault: () => void }) => void): void {
    (this.listeners[name] ??= []).push(callback);
  }
  click(): void {
    for (const listener of this.listeners.click ?? []) listener({ preventDefault: () => {} });
  }
}

function atlasAll(root: AtlasFakeElement, className: string): AtlasFakeElement[] {
  const result: AtlasFakeElement[] = [];
  const pending = [...root.children];
  while (pending.length > 0) {
    const node = pending.shift();
    if (!node) continue;
    if (node.className.split(/\s+/).includes(className)) result.push(node);
    pending.push(...node.children);
  }
  return result;
}

test("atlas view renders one short summary, a hidden live region, and one back link", t => {
  const previous = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: (tag: string) => new AtlasFakeElement(tag)
  };
  t.after(() => {
    if (previous === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = previous;
  });
  const root = new AtlasFakeElement("div");
  let backCalls = 0;
  const model = renderAtlasView(root as unknown as HTMLElement, {
    topics: [
      { id: "shafts", title: "Shafts", subject: "Mechanics", mastery: 0.5, hasEvidence: true, attempts: 3 },
      { id: "fluids", title: "Fluids", subject: "Fluids", mastery: 0, hasEvidence: false, attempts: 0 }
    ],
    onBack: () => { backCalls += 1; }
  });

  const summary = atlasAll(root, "atlas-summary")[0];
  assert.ok(summary);
  assert.equal(summary.textContent, model.summary);
  assert.match(summary.textContent, /^2 topics across 2 areas\. Current target:/);
  assert.equal(summary.textContent.includes("Shafts ("), false);
  assert.equal(summary.textContent.includes("Mechanics: "), false);
  const live = atlasAll(root, "atlas-live-region")[0];
  assert.ok(live);
  assert.equal(live.className.includes("visually-hidden"), true);
  assert.equal(atlasAll(root, "atlas-back").length, 0);
  const backLink = atlasAll(root, "primer-breadcrumbs")
    .flatMap(nav => nav.children)
    .flatMap(list => list.children)
    .flatMap(item => item.children)
    .find(node => node.tagName === "a" && node.textContent === "Study");
  assert.ok(backLink);
  backLink.click();
  assert.equal(backCalls, 1);
});
