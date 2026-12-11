/**
 * Shared curriculum mastery projection and responsive sidebar regressions.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderTopicMasteryTree } from "../src/ui/topic_mastery_tree.js";
import { MCQ_MANIFEST } from "../src/mcq/index.js";
import { initSidebarView, openSidebar } from "../src/ui/sidebar_view.js";

class MockElement {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    this.nodeType = 1;
    this.style = {};
    this.dataset = {};
    this.attributes = {};
    this.children = [];
    this.parentNode = null;
    this.listeners = {};
    this._classes = new Set();
    this._textContent = "";
    this._innerHTML = "";
    this.classList = {
      add: (...names) => names.forEach(name => this._classes.add(name)),
      remove: (...names) => names.forEach(name => this._classes.delete(name)),
      contains: name => this._classes.has(name)
    };
  }
  set className(value) { this._classes = new Set(String(value).split(/\s+/).filter(Boolean)); }
  get className() { return [...this._classes].join(" "); }
  set textContent(value) { this._textContent = String(value ?? ""); this.children = []; }
  get textContent() { return this._textContent + this.children.map(child => child.textContent).join(""); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(type, callback) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(callback);
  }
  click() {
    const event = { target: this, currentTarget: this, stopPropagation() {} };
    for (const callback of this.listeners.click || []) callback(event);
  }
  set innerHTML(value) {
    this._innerHTML = String(value ?? "");
    if (this._innerHTML === "") { this._textContent = ""; this.children = []; }
  }
  get innerHTML() { return this._innerHTML; }
  appendChild(child) {
    if (child.parentNode) {
      const siblings = child.parentNode.children;
      const index = siblings.indexOf(child);
      if (index >= 0) siblings.splice(index, 1);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  append(...children) { children.forEach(child => this.appendChild(child)); }
  querySelectorAll(selector) {
    const name = selector.startsWith(".") ? selector.slice(1) : selector;
    const found = [];
    const visit = node => node.children.forEach(child => {
      if (child.classList.contains(name)) found.push(child);
      visit(child);
    });
    visit(this);
    return found;
  }
}

function expandAllNodes(container) {
  for (let attempts = 0; attempts < 100; attempts++) {
    const collapsed = container.querySelectorAll(".topic-mastery-disclosure")
      .find(button => button.attributes["aria-expanded"] === "false");
    if (!collapsed) return;
    collapsed.click();
  }
  throw new Error("Curriculum tree did not finish expanding.");
}

function withMockDocument(run) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new MockElement(tag) };
  try { return run(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

test("MCQ mastery appears on its typed leaf inside the shared curriculum tree", () => {
  withMockDocument(() => {
    const host = new MockElement();
    renderTopicMasteryTree(host, {
      mcqManifests: [{ id: "bank", title: "Powerplant Review", subject: "PIPE-CNS", category: "Paper 1" }],
      selectedMcqIds: ["bank"],
      mcqMasteryById: new Map([["bank", { mastery: 0.2, seen: 2, total: 10 }]])
    });
    expandAllNodes(host);
    const leaf = host.querySelectorAll(".topic-mastery-mcq-set")[0];
    assert.ok(leaf);
    const percentage = leaf.children[0].children.find(child => child.classList.contains("topic-mastery-percentage"));
    assert.equal(percentage.textContent, "20% · 2/10 · 8 not assessed");
    assert.equal(percentage.title, "2 of 10 items currently retain evidence; 0 previously assessed but decayed; 8 never assessed.");
    const bar = leaf.children.find(child => child.classList.contains("topic-mastery-bar"));
    assert.equal(bar.className, "topic-mastery-bar", "MCQ leaves use the same student-facing progress bar");
    assert.equal(bar.children[0].style.width, "20%");
  });
});

test("unassessed MCQ banks show their denominator and an explicit not-assessed progress state", () => {
  withMockDocument(() => {
    const host = new MockElement();
    renderTopicMasteryTree(host, {
      mcqManifests: [{ id: "new-bank", title: "New Bank", subject: "PIPE-CNS", count: 12 }],
      mcqMasteryById: new Map([["new-bank", { mastery: 0, seen: 0, total: 12 }]])
    });
    expandAllNodes(host);
    const leaf = host.querySelectorAll(".topic-mastery-mcq-set")[0];
    assert.ok(leaf);
    const percentage = leaf.children[0].children.find(child => child.classList.contains("topic-mastery-percentage"));
    assert.equal(percentage.textContent, "Not assessed · 0/12");
    assert.equal(percentage.title, "Not assessed: 0 of 12 items have attempt history.");
    const bar = leaf.children.find(child => child.classList.contains("topic-mastery-bar"));
    assert.ok(bar);
    assert.equal(bar.children[0].style.width, "0%");
  });
});

test("repository MCQ banks appear as leaves in the same generated-topic curriculum tree", () => {
  withMockDocument(() => {
    const host = new MockElement();
    renderTopicMasteryTree(host, {
      manifest: [{
        id: "generated-topic",
        title: "Generated Topic",
        subject: "Mechanical Engineering"
      }],
      mcqManifests: MCQ_MANIFEST
    });

    const subjectLabels = host.querySelectorAll(".topic-mastery-subject").map(node =>
      node.children[0].children.find(child =>
        child.classList.contains("topic-mastery-label")
      ).textContent
    );
    assert.ok(subjectLabels.includes("Mechanical Engineering"));
    assert.ok(subjectLabels.includes("Civil Service Exam"));
    assert.ok(subjectLabels.includes("Control Engineering"));
    assert.ok(subjectLabels.includes("PIPE-CNS"));

    expandAllNodes(host);
    const leaves = host.querySelectorAll(".topic-mastery-mcq-set");
    const bankIds = new Set(leaves.map(node => node.dataset.mcqId));
    assert.equal(bankIds.size, MCQ_MANIFEST.length);
    for (const id of [
      "mcq_control_engineering_foundations_01",
      "mcq_control_engineering_plc_01",
      "mcq_control_engineering_block_diagrams_01",
      "mcq_pipe_cns_01_psychrometrics"
    ]) {
      assert.ok(bankIds.has(id), `The shared tree omitted repository bank ${id}`);
    }
  });
});

test("responsive sidebar collapses on desktop and uses an overlay on narrow screens", () => {
  class SidebarElement {
    constructor() {
      this.listeners = new Map();
      this.classes = new Set();
      this.attributes = {};
      this.classList = {
        add: (...names) => names.forEach(name => this.classes.add(name)),
        remove: (...names) => names.forEach(name => this.classes.delete(name)),
        contains: name => this.classes.has(name),
        toggle: (name, force) => {
          const next = force === undefined ? !this.classes.has(name) : Boolean(force);
          if (next) this.classes.add(name);
          else this.classes.delete(name);
          return next;
        }
      };
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    querySelectorAll() { return []; }
    focus() { this.focused = true; }
    addEventListener(type, callback) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(callback);
    }
    click() {
      for (const callback of this.listeners.get("click") || []) callback({ target: this });
    }
  }

  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const previousCustomEvent = globalThis.CustomEvent;
  const elements = new Map([
    ["sidebar-drawer", new SidebarElement()],
    ["sidebar-overlay", new SidebarElement()],
    ["btn-hamburger", new SidebarElement()],
    ["btn-close-sidebar", new SidebarElement()]
  ]);
  const events = [];
  globalThis.document = {
    getElementById: id => elements.get(id) || null,
    dispatchEvent: event => events.push(event.type)
  };
  globalThis.window = { matchMedia: () => ({ matches: true }), innerWidth: 1200 };
  globalThis.CustomEvent = class { constructor(type) { this.type = type; } };

  try {
    const drawer = elements.get("sidebar-drawer");
    const overlay = elements.get("sidebar-overlay");
    initSidebarView();

    elements.get("btn-hamburger").click();
    assert.equal(drawer.classList.contains("collapsed"), true);
    assert.equal(overlay.classList.contains("active"), false);

    elements.get("btn-hamburger").click();
    assert.equal(drawer.classList.contains("collapsed"), false);

    elements.get("btn-close-sidebar").click();
    assert.equal(drawer.classList.contains("collapsed"), true);
    openSidebar();
    assert.equal(drawer.classList.contains("collapsed"), false);

    globalThis.window.matchMedia = () => ({ matches: false });
    elements.get("btn-hamburger").click();
    assert.equal(drawer.classList.contains("open"), true);
    assert.equal(overlay.classList.contains("active"), true);
    overlay.click();
    assert.equal(drawer.classList.contains("open"), false);
    assert.equal(overlay.classList.contains("active"), false);
    assert.ok(events.includes("bsme:sidebar-opened"));
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousCustomEvent === undefined) delete globalThis.CustomEvent;
    else globalThis.CustomEvent = previousCustomEvent;
  }
});
