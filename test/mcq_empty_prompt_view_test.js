import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqEmptyPrompt } from "../src/ui/mcq/mcq_empty_prompt_view.js";
class FakeElement {
    constructor(tagName, ownerDocument) {
        this.tagName = tagName.toUpperCase();
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.listeners = new Map();
        this.classList = { values: new Set(), add: value => this.classList.values.add(value) };
        this.textContent = "";
        this.attributes = {};
    }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    replaceChildren(...children) { this.children = [...children]; }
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
    return new FakeElement("section", document);
}
test("empty MCQ prompt directs learners to the shared curriculum selector", () => {
    const view = createView();
    let opened = 0;
    renderMcqEmptyPrompt(view, () => { opened += 1; });
    assert.equal(view.children.length, 1);
    const [wrap] = view.children;
    assert.equal(wrap.id, "mcq-selection-prompt");
    assert.equal(wrap.className, "selection-prompt");
    assert.deepEqual(wrap.children.map(child => child.tagName), ["H2", "P", "BUTTON"]);
    assert.equal(wrap.children[0].textContent, "No question banks selected");
    assert.equal(wrap.children[1].textContent, "Open the shared curriculum hierarchy to select one or more available question banks.");
    assert.equal(wrap.children[2].textContent, "Choose question banks");
    assert.equal(wrap.children[2].type, "button");
    assert.ok(view.classList.values.has("is-empty"));
    wrap.children[2].click();
    assert.equal(opened, 1);
});
test("empty MCQ prompt safely does nothing when its view is unavailable", () => {
    assert.doesNotThrow(() => renderMcqEmptyPrompt(null, () => { }));
});
