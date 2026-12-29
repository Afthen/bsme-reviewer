import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyTopicTags } from "../src/ui/study/study_topic_tags.js";
class MockClassList {
    constructor() { this.values = new Set(); }
    add(...values) { values.forEach(value => this.values.add(value)); }
    remove(...values) { values.forEach(value => this.values.delete(value)); }
    contains(value) { return this.values.has(value); }
    toggle(value, force) {
        const next = force === undefined ? !this.values.has(value) : Boolean(force);
        if (next)
            this.values.add(value);
        else
            this.values.delete(value);
        return next;
    }
}
class MockElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.children = [];
        this.attributes = {};
        this.listeners = {};
        this.dataset = {};
        this.classList = new MockClassList();
        this._text = "";
    }
    set className(value) { this.classList = new MockClassList(); String(value).split(/\s+/).filter(Boolean).forEach(x => this.classList.add(x)); }
    get className() { return [...this.classList.values].join(" "); }
    set textContent(value) { this._text = String(value ?? ""); this.children = []; }
    get textContent() { return this._text + this.children.map(child => child.textContent).join(""); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    append(...nodes) { nodes.forEach(node => { node.parentNode = this; this.children.push(node); }); }
    appendChild(node) { this.append(node); return node; }
    replaceChildren(...nodes) { this.children = []; this._text = ""; this.append(...nodes); }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    click() { (this.listeners.click || []).forEach(fn => fn({ target: this })); }
    querySelectorAll(selector) {
        const className = selector.startsWith(".") ? selector.slice(1) : null;
        const out = [];
        const visit = node => node.children.forEach(child => {
            if (className && child.classList.contains(className))
                out.push(child);
            visit(child);
        });
        visit(this);
        return out;
    }
}
function withDocument(run) {
    const prior = globalThis.document;
    globalThis.document = { createElement: tag => new MockElement(tag) };
    try {
        run();
    }
    finally {
        if (prior === undefined)
            delete globalThis.document;
        else
            globalThis.document = prior;
    }
}
test("Study topic tags toggle independently and expose button state without checkboxes", () => {
    withDocument(() => {
        const root = new MockElement("section");
        const manifest = [
            { id: "stress", title: "Stress", subject: "Machine Design" },
            { id: "shafting", title: "Shafting", subject: "Machine Design" },
            { id: "hvac", title: "Psychrometrics", subject: "HVAC" }
        ];
        let selection = ["stress"];
        renderStudyTopicTags(root, {
            manifest, selectedTopicIds: selection,
            onSelectionChange: ids => { selection = ids; }
        });
        let tags = root.querySelectorAll(".study-topic-tag");
        assert.equal(tags.length, 3);
        assert.equal(tags[0].type, "button");
        assert.equal(tags[0].attributes["aria-pressed"], "true");
        assert.equal(tags[1].attributes["aria-pressed"], "false");
        assert.equal(root.querySelectorAll("input").length, 0);
        const originalSecondTag = tags[1];
        tags[1].click();
        assert.equal(root.querySelectorAll(".study-topic-tag")[1], originalSecondTag, "selection must update in place without destroying the focused control");
        assert.deepEqual(selection, ["stress", "shafting"]);
        assert.equal(tags[0].attributes["aria-pressed"], "true");
        assert.equal(tags[1].attributes["aria-pressed"], "true");
        tags[0].click();
        assert.deepEqual(selection, ["shafting"]);
    });
});
test("Study topic tag bulk actions select all or clear without mutating manifest", () => {
    withDocument(() => {
        const root = new MockElement("section");
        const manifest = [
            { id: "a", title: "A", subject: "Subject" },
            { id: "b", title: "B", subject: "Subject" }
        ];
        let selection = [];
        renderStudyTopicTags(root, {
            manifest, selectedTopicIds: selection,
            onSelectionChange: ids => { selection = ids; }
        });
        const actions = root.querySelectorAll(".study-topic-tag-action");
        actions[0].click();
        assert.deepEqual(selection, ["a", "b"]);
        actions[1].click();
        assert.deepEqual(selection, []);
        assert.deepEqual(manifest.map(item => item.id), ["a", "b"]);
    });
});
