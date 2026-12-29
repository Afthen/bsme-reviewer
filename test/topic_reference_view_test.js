import test from "node:test";
import assert from "node:assert/strict";
import { renderTopicReferencePanel } from "../src/ui/topic/topic_reference_view.js";
class FakeClassList {
    constructor() { this.values = new Set(); }
    toggle(name, force) {
        const enabled = force === undefined ? !this.values.has(name) : Boolean(force);
        if (enabled)
            this.values.add(name);
        else
            this.values.delete(name);
        return enabled;
    }
    contains(name) { return this.values.has(name); }
}
class FakeElement {
    constructor(tagName = "div") {
        this.tagName = tagName;
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.listeners = {};
        this.classList = new FakeClassList();
        this.textContent = "";
        this.className = "";
        this.open = false;
    }
    append(...nodes) { this.children.push(...nodes); }
    appendChild(node) { this.children.push(node); return node; }
    replaceChildren(...nodes) { this.children = [...nodes]; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    click() { this.listeners.click?.(); }
}
function setupDom(t) {
    const previous = globalThis.document;
    globalThis.document = { createElement: tag => new FakeElement(tag) };
    t.after(() => {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    });
}
function findByApplicationId(root, id) {
    const found = [];
    const visit = node => {
        if (node.dataset?.applicationId === id)
            found.push(node);
        for (const child of node.children || [])
            visit(child);
    };
    visit(root);
    return found;
}
function textContentDeep(root) {
    return [root.textContent || "", ...(root.children || []).map(textContentDeep)].join(" ");
}
const references = {
    main: { id: "main", label: "Main", description: "Heavy shock and large bending", allowableShearStressPsi: 4000, calculatedK: 80.25, standardK: 80, source: "[2]" },
    line: { id: "line", label: "Line", description: "Lineshafts carrying pulleys", allowableShearStressPsi: 6000, calculatedK: 53.5, standardK: 53.5, source: "[2]" },
    short: { id: "short", label: "Short", description: "Small, short shafts", allowableShearStressPsi: 8500, calculatedK: 37.76, standardK: 38, source: "[2]" }
};
test("shaft application reference renders all three rows and keeps calculated and standard k distinct", t => {
    setupDom(t);
    const root = new FakeElement();
    const view = renderTopicReferencePanel(root, references, "main");
    assert.ok(view);
    assert.equal(view.getSelectedApplicationId(), "main");
    assert.equal(findByApplicationId(root, "main").length, 2);
    assert.equal(findByApplicationId(root, "line").length, 2);
    assert.equal(findByApplicationId(root, "short").length, 2);
    assert.match(textContentDeep(root), /Current generated problem: Main/);
    assert.match(textContentDeep(root), /Calculated k/);
    assert.match(textContentDeep(root), /Standard k/);
});
test("shaft application reference selection updates the highlighted row and selected standard k", t => {
    setupDom(t);
    const root = new FakeElement();
    const view = renderTopicReferencePanel(root, references, "main");
    const lineButtons = findByApplicationId(root, "line").filter(node => node.tagName === "button");
    assert.equal(lineButtons.length, 1);
    lineButtons[0].click();
    assert.equal(view.getSelectedApplicationId(), "line");
    assert.equal(lineButtons[0].attributes["aria-pressed"], "true");
    assert.match(root.children[0].children.map(node => node.textContent).join(" "), /standard k = 53.5/);
});
test("invalid or empty reference data does not create an empty panel", t => {
    setupDom(t);
    const root = new FakeElement();
    assert.equal(renderTopicReferencePanel(root, null), null);
    assert.equal(renderTopicReferencePanel(root, { bad: { id: "bad", label: "Bad" } }), null);
    assert.equal(root.children.length, 0);
});
test("stale reference panel is cleared when the next topic has no valid reference data", t => {
    setupDom(t);
    const root = new FakeElement();
    assert.ok(renderTopicReferencePanel(root, references, "main"));
    assert.equal(root.children.length, 1);
    assert.equal(renderTopicReferencePanel(root, null), null);
    assert.equal(root.children.length, 0);
    assert.ok(renderTopicReferencePanel(root, references, "line"));
    assert.equal(root.children.length, 1);
    assert.equal(renderTopicReferencePanel(root, { invalid: { id: "invalid", label: "Invalid" } }), null);
    assert.equal(root.children.length, 0);
});
