import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyReadingView } from "@ui/study/study_reading_view.js";

class FakeClassList {
  constructor(owner) { this.owner = owner; this.tokens = []; }
  add(...items) { this.tokens.push(...items); }
  remove() {}
  contains(token) { return this.tokens.includes(token); }
}

class FakeElement {
  constructor(tag = "div") {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.classList = new FakeClassList(this);
    this.textContent = "";
    this.className = "";
  }
  append(...items) { this.children.push(...items); }
  appendChild(item) { this.children.push(item); return item; }
  replaceChildren(...items) { this.children = [...items]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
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

function all(root, className) {
  const result = [];
  const pending = [...root.children];
  while (pending.length) {
    const node = pending.shift();
    if (node.className.split(/\s+/).includes(className)) result.push(node);
    pending.push(...node.children);
  }
  return result;
}

test("Study reading view lists selected topics and opens a lesson", t => {
  installDom(t);
  const root = new FakeElement();
  const opened = [];
  renderStudyReadingView(root, {
    topics: [
      { topicId: "cantilever", title: "Cantilever", hasLesson: true, seen: false },
      { topicId: "other", title: "Other", hasLesson: false, seen: false }
    ],
    onOpenLesson: topicId => opened.push(topicId),
    onOpenTopics: () => {}
  });
  assert.equal(all(root, "study-reading-title")[0].textContent, "Study");
  assert.equal(all(root, "study-reading-open-lesson").length, 1);
  const open = all(root, "study-reading-open-lesson")[0];
  assert.equal(open.dataset.lessonTopic, "cantilever");
  open.click();
  assert.deepEqual(opened, ["cantilever"]);
  const statuses = all(root, "study-reading-topic-status").map(node => node.textContent);
  assert.match(statuses[0], /available/i);
  assert.match(statuses[1], /No lesson/i);
});

test("Study reading view offers topic selection when no topics are selected and links other modes", t => {
  installDom(t);
  const root = new FakeElement();
  const calls = [];
  renderStudyReadingView(root, {
    topics: [],
    onOpenLesson: () => {},
    onOpenTopics: () => calls.push("topics"),
    onSelectMode: mode => calls.push(mode)
  });
  all(root, "study-reading-choose-topics")[0].click();
  assert.deepEqual(calls, ["topics"]);
  const modeButtons = all(root, "study-reading-mode");
  assert.deepEqual(modeButtons.map(button => button.dataset.learningMode), ["home", "review", "test"]);
  modeButtons[1].click();
  modeButtons[2].click();
  assert.deepEqual(calls, ["topics", "review", "test"]);
});
