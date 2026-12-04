import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyLauncherView } from "../src/ui/study_launcher_view.js";

class FakeElement {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.className = "";
    this.classList = { add() {}, remove() {} };
    this.listeners = {};
    this.attributes = {};
    this.disabled = false;
    this.textContent = "";
  }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = [...nodes]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { if (!this.disabled) this.listeners.click?.(); }
}

test("former setup-view test target now verifies the replacement direct launcher", t => {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
  const root = new FakeElement();
  const started = [];
  renderStudyLauncherView(root, {
    topicCount: 1,
    selectedActivityTypes: ["problem", "unit-conversion"],
    onStart: type => started.push(type)
  });
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift();
    if (node.className === "study-launcher-item") {
      node.children.find(child => child.className === "study-launcher-start").click();
    }
    pending.push(...node.children);
  }
  assert.deepEqual(started, ["problem", "unit-conversion"]);
  assert.equal(root.children[0].className, "study-launcher-header");
});
