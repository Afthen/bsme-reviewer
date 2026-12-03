/**
 * MCQ mastery presentation regressions.
 * Question banks are independent collections, not topic taxonomy branches.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMcqMasteryBars } from "../src/ui/mcq_mastery_sidebar.js";
import { initSidebarView, openSidebar, closeSidebarOnMobile } from "../src/ui/sidebar_view.js";

class MockElement {
  constructor(tag = "div") {
    this.tagName = tag.toUpperCase();
    this.nodeType = 1;
    this.style = {};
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

function withMockDocument(run) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new MockElement(tag) };
  try { return run(); }
  finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

test("MCQ mastery sorts banks from weakest to strongest and deduplicates equivalent keys", () => {
  withMockDocument(() => {
    const host = new MockElement();
    const sets = [
      { id: "stress", name: "Stress Quiz" },
      { id: "fatigue", name: "Fatigue Quiz" },
      { id: "stress-alias", masteryId: "stress", name: "Duplicate Stress Quiz" }
    ];
    const scores = { stress: 0.8, fatigue: 0.2 };
    renderMcqMasteryBars(host, sets, item => ({
      score: scores[item.id] ?? scores[item.masteryId],
      hasAttempts: true,
      attempts: 2
    }));

    assert.equal(host.querySelectorAll(".weight-row").length, 2);
    const labels = host.querySelectorAll(".weight-label-bar")
      .map(row => row.children[0].textContent);
    assert.deepEqual(labels, ["Fatigue Quiz", "Stress Quiz"]);
    assert.equal(host.querySelectorAll(".mastery-tree-topic").length, 0);
    assert.equal(host.querySelectorAll(".mastery-tree-formula").length, 0);
  });
});

test("unassessed MCQ banks remain present without a fabricated score", () => {
  withMockDocument(() => {
    const host = new MockElement();
    renderMcqMasteryBars(host, [{ id: "new-bank", name: "New Bank" }], () => ({
      score: 0,
      hasAttempts: false,
      attempts: 0
    }));
    const labelBar = host.querySelectorAll(".weight-label-bar")[0];
    assert.equal(labelBar.children[0].textContent, "New Bank");
    assert.equal(labelBar.children[1].textContent, "—");
    const fill = host.querySelectorAll(".weight-row")[0].children[1].children[0];
    assert.equal(fill.style.width, "0%");
  });
});


test("responsive sidebar collapses on desktop and uses an overlay on narrow screens", () => {
  class SidebarElement {
    constructor() {
      this.listeners = new Map();
      this.classes = new Set();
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
    closeSidebarOnMobile();
    assert.equal(drawer.classList.contains("collapsed"), false, "mobile close must not collapse the desktop rail");

    globalThis.window.matchMedia = () => ({ matches: false });
    elements.get("btn-hamburger").click();
    assert.equal(drawer.classList.contains("open"), true);
    assert.equal(overlay.classList.contains("active"), true);
    closeSidebarOnMobile();
    assert.equal(drawer.classList.contains("open"), false, "starting an activity closes the mobile drawer");
    assert.equal(overlay.classList.contains("active"), false, "closing the drawer also dismisses the overlay");
    elements.get("btn-hamburger").click();
    assert.equal(drawer.classList.contains("open"), true);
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
