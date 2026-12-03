import test from "node:test";
import assert from "node:assert/strict";
import { renderStudySetupView } from "../src/ui/study_setup_view.js";

class FakeClassList { add() {} remove() {} }
class FakeElement {
  constructor(tag = "div") {
    this.tagName = tag; this.children = []; this.dataset = {}; this.attributes = {};
    this.listeners = {}; this.classList = new FakeClassList(); this.value = ""; this.selected = false;
    this.textContent = ""; this.className = "";
  }
  append(...items) { this.children.push(...items); }
  appendChild(item) { this.children.push(item); return item; }
  replaceChildren(...items) { this.children = [...items]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  click() { this.listeners.click?.(); }
}
function installDom(t) {
  const previous = globalThis.document;
  globalThis.document = { createElement: tag => new FakeElement(tag) };
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
}

test("sidebar setup builds a multi-mode session with selected rounds", t => {
  installDom(t);
  const root = new FakeElement(), starts = [];
  const view = renderStudySetupView(root, {
    topicCount: 2, mcqBankCount: 1,
    selectedActivityTypes: ["problem", "mcq"], initialRounds: 3,
    onStart: selection => starts.push(selection)
  });
  const options = root.children.find(node => node.className === "study-session-options");
  const rounds = options.children[1].children[0];
  rounds.value = "3";
  root.children.find(node => node.className === "btn-generate-next study-start").click();
  assert.deepEqual(view.getSelection(), { activityTypes: ["problem", "mcq"], rounds: 3 });
  assert.deepEqual(starts, [{ activityTypes: ["problem", "mcq"], rounds: 3 }]);
});

test("empty mode selection and missing required scope cannot start", t => {
  installDom(t);
  const root = new FakeElement(); let started = false;
  renderStudySetupView(root, { topicCount: 0, selectedActivityTypes: ["problem"], onStart: () => { started = true; } });
  root.children.find(node => node.className === "btn-generate-next study-start").click();
  assert.equal(started, false);
  assert.match(root.children.find(node => node.className === "study-scope-summary").textContent, /curriculum topic/);
});

test("round changes emit the selected numeric value", t => {
  installDom(t);
  const root = new FakeElement(), changes = [];
  renderStudySetupView(root, {
    topicCount: 1,
    selectedActivityTypes: ["problem"],
    onSelectionChange: selection => changes.push(selection)
  });
  const options = root.children.find(node => node.className === "study-session-options");
  const rounds = options.children[1].children[0];
  rounds.value = "3";
  rounds.listeners.change();
  assert.deepEqual(changes, [{ rounds: 3 }]);
});

test("empty mode selection cannot start a session", t => {
  installDom(t);
  const root = new FakeElement();
  let started = false;
  renderStudySetupView(root, {
    selectedActivityTypes: [],
    onStart: () => { started = true; }
  });
  root.children.find(node => node.className === "btn-generate-next study-start").click();
  assert.equal(started, false);
  assert.match(root.children.find(node => node.className === "study-scope-summary").textContent, /Select at least one mode/);
});
