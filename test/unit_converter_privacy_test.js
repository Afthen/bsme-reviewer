import test from "node:test";
import assert from "node:assert/strict";
import { openUnitCard, UNIT_CONVERTER_DEFAULT_VALUE } from "../src/ui/unit/unit_card_view.js";
import { DIMENSIONS } from "../src/core/physics/dimensions.js";
test("unit converter ignores any caller-supplied problem answer and starts from neutral one", () => {
    class Element {
        constructor(tag) {
            this.tagName = tag.toUpperCase();
            this.children = [];
            this.attributes = {};
            this.listeners = {};
            this.dataset = {};
            this.style = {};
            this.classList = { toggle() { }, add() { }, remove() { } };
            this.value = "";
            this._text = "";
        }
        set className(value) { this._className = value; }
        get className() { return this._className || ""; }
        set textContent(value) { this._text = String(value ?? ""); this.children = []; }
        get textContent() { return this._text + this.children.map(child => child.textContent).join(""); }
        setAttribute(name, value) { this.attributes[name] = String(value); }
        append(...nodes) { nodes.forEach(node => { node.parentNode = this; this.children.push(node); }); }
        appendChild(node) { this.append(node); return node; }
        replaceChildren(...nodes) { this.children = []; this._text = ""; this.append(...nodes); }
        addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
        remove() { this.removed = true; }
        querySelectorAll(selector) {
            const cls = selector.startsWith(".") ? selector.slice(1) : "";
            const result = [];
            const visit = node => node.children.forEach(child => {
                if (child.className.split(" ").includes(cls))
                    result.push(child);
                visit(child);
            });
            visit(this);
            return result;
        }
    }
    const priorDocument = globalThis.document;
    const priorWindow = globalThis.window;
    const body = new Element("body");
    globalThis.document = {
        body, activeElement: null,
        createElement: tag => new Element(tag),
        getElementById: () => null,
        addEventListener() { }, removeEventListener() { }
    };
    globalThis.window = {};
    try {
        assert.equal(UNIT_CONVERTER_DEFAULT_VALUE, 1);
        openUnitCard({
            varKey: "length", title: "Length", unit: "mm",
            dimension: DIMENSIONS.LENGTH, value: 987654321
        });
        const input = body.querySelectorAll(".uc-value")[0];
        assert.ok(input);
        assert.equal(input.value, "1");
    }
    finally {
        if (priorDocument === undefined)
            delete globalThis.document;
        else
            globalThis.document = priorDocument;
        if (priorWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = priorWindow;
    }
});
