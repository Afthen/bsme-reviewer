import test from "node:test";
import assert from "node:assert/strict";
import { clearProblemSelectionPrompt, renderProblemSelectionPrompt, renderProblemTopicBadge } from "../src/ui/problem/problem_selection_prompt_view.js";
class FakeElement {
    constructor(tagName, ownerDocument) {
        this.tagName = tagName.toUpperCase();
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.listeners = new Map();
        this.className = "";
        this.textContent = "";
        this.parentElement = null;
        this.id = "";
        this.classes = new Set();
        this.classList = {
            add: value => this.classes.add(value),
            remove: value => this.classes.delete(value)
        };
    }
    append(...children) {
        for (const child of children) {
            child.parentElement = this;
            this.children.push(child);
        }
    }
    prepend(child) {
        child.parentElement = this;
        this.children.unshift(child);
    }
    querySelector(selector) {
        if (selector !== "#selection-prompt")
            return null;
        return this.children.find(child => child.id === "selection-prompt") ?? null;
    }
    remove() {
        if (!this.parentElement)
            return;
        this.parentElement.children = this.parentElement.children.filter(child => child !== this);
        this.parentElement = null;
    }
    addEventListener(type, callback) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(callback);
        this.listeners.set(type, listeners);
    }
    click() { for (const callback of this.listeners.get("click") ?? [])
        callback({ target: this }); }
}
function createView() {
    const document = { createElement: tag => new FakeElement(tag, document) };
    return new FakeElement("main", document);
}
test("empty problem scope links directly to Curriculum with evidence-informed practice guidance", () => {
    const view = createView();
    const existing = new FakeElement("div", view.ownerDocument);
    existing.id = "selection-prompt";
    view.append(existing);
    let opened = 0;
    renderProblemSelectionPrompt(view, () => { opened += 1; });
    assert.equal(view.children.length, 1);
    const [wrap] = view.children;
    assert.equal(wrap.id, "selection-prompt");
    assert.deepEqual(wrap.children.map(child => child.tagName), ["H2", "P", "BUTTON"]);
    assert.equal(wrap.children[0].textContent, "No topics selected");
    assert.match(wrap.children[1].textContent, /mastery evidence/);
    assert.equal(wrap.children[2].textContent, "Browse Curriculum");
    assert.ok(view.classes.has("is-empty"));
    wrap.children[2].click();
    assert.equal(opened, 1);
});
test("clearing the problem prompt restores the normal view and missing views are safe", () => {
    const view = createView();
    renderProblemSelectionPrompt(view, () => { });
    clearProblemSelectionPrompt(view);
    assert.equal(view.children.length, 0);
    assert.equal(view.classes.has("is-empty"), false);
    assert.doesNotThrow(() => clearProblemSelectionPrompt(null));
    assert.doesNotThrow(() => renderProblemSelectionPrompt(null, () => { }));
});
class TopicBadgeElement {
    constructor(tagName, ownerDocument) {
        this.tagName = tagName.toUpperCase();
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.parentElement = null;
        this.attributes = new Map();
        this.textContent = "";
        this.id = "";
        this.className = "";
    }
    querySelector(selector) {
        if (selector !== "#topic-badge")
            return null;
        return this.children.find(child => child.id === "topic-badge") ?? null;
    }
    prepend(child) {
        child.parentElement = this;
        this.children.unshift(child);
    }
    setAttribute(name, value) { this.attributes.set(name, value); }
}
function createTopicBadgeView(withHeader = true) {
    const document = { createElement: tag => new TopicBadgeElement(tag, document) };
    const view = new TopicBadgeElement("main", document);
    const header = withHeader ? new TopicBadgeElement("header", document) : null;
    if (header) {
        view.querySelector = selector => selector === ".problem-header" ? header : null;
    }
    else {
        view.querySelector = () => null;
    }
    return { view, header };
}
test("problem topic badge presents the selected topic and its curriculum path", () => {
    const { view, header } = createTopicBadgeView();
    renderProblemTopicBadge(view, {
        subject: "Machine Design",
        category: "Shafting",
        categoryPath: ["Shafting", "Rigidity & Deflection"],
        title: "Elastic Curve"
    });
    const [badge] = header.children;
    assert.equal(badge.id, "topic-badge");
    assert.equal(badge.className, "topic-badge");
    assert.equal(badge.textContent, "Machine Design · Shafting · Rigidity & Deflection: Elastic Curve");
    assert.equal(badge.attributes.get("aria-label"), "Current problem topic");
    assert.equal(badge.attributes.get("title"), "Current problem topic");
});
test("problem topic badge falls back to category and safely handles missing views or headers", () => {
    const { view, header } = createTopicBadgeView();
    renderProblemTopicBadge(view, { subject: "Dynamics", category: "Kinetics", title: "Work-Energy" });
    assert.equal(header.children[0].textContent, "Dynamics · Kinetics: Work-Energy");
    assert.doesNotThrow(() => renderProblemTopicBadge(null, { title: "Missing" }));
    const { view: noHeader } = createTopicBadgeView(false);
    assert.doesNotThrow(() => renderProblemTopicBadge(noHeader, { title: "Missing" }));
});
