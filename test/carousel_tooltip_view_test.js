import test from "node:test";
import assert from "node:assert/strict";
import { getCleanHumanAliases, attachTooltips } from "../src/ui/tooltip_view.js";
import { openCarouselForVariable } from "../src/ui/carousel_view.js";
class FakeElement {
    constructor(tagName = "div") {
        this.tagName = tagName;
        this.dataset = {};
        this.style = { display: "", left: "", top: "" };
        this.children = [];
        this.attributes = new Map();
        this.listeners = new Map();
        this.classNames = new Set();
        this.classList = {
            add: name => this.classNames.add(name),
            remove: name => this.classNames.delete(name),
            contains: name => this.classNames.has(name)
        };
        this.innerHTML = "";
        this.textContent = "";
        this.onclick = null;
        this.offsetWidth = 200;
        this.offsetHeight = 180;
        this.queryResults = new Map();
    }
    addEventListener(type, listener) {
        const listeners = this.listeners.get(type) ?? [];
        listeners.push(listener);
        this.listeners.set(type, listeners);
    }
    dispatch(type, event = {}) {
        // DOM dispatch uses a stable listener list; handlers added during dispatch
        // are eligible for the next event, not recursively for the current one.
        for (const listener of [...(this.listeners.get(type) ?? [])])
            listener(event);
    }
    click() {
        this.onclick?.({ target: this, stopPropagation() { } });
        this.dispatch("click", { target: this, stopPropagation() { } });
    }
    querySelectorAll(selector) {
        return this.queryResults.get(selector) ?? [];
    }
}
function createDocument() {
    const ids = new Map([
        "view-carousel", "c-var-title", "c-counter", "c-dimension", "c-formula",
        "c-notes", "c-vars-container", "c-prev", "c-next", "c-dots",
        "btn-back-to-problem", "tooltip"
    ].map(id => [id, new FakeElement(id)]));
    const listeners = new Map();
    const documentRef = {
        getElementById: id => ids.get(id) ?? null,
        querySelectorAll: () => [],
        addEventListener(type, listener) {
            const current = listeners.get(type) ?? [];
            current.push(listener);
            listeners.set(type, current);
        },
        removeEventListener(type, listener) {
            listeners.set(type, (listeners.get(type) ?? []).filter(candidate => candidate !== listener));
        }
    };
    return { documentRef, ids, listeners };
}
function withBrowser(callback) {
    const previousDocument = globalThis.document;
    const previousWindow = globalThis.window;
    const { documentRef, ids, listeners } = createDocument();
    const rendered = [];
    globalThis.document = documentRef;
    globalThis.window = {
        innerWidth: 500,
        innerHeight: 400,
        renderMathInElement: (element, options) => rendered.push({ element, options })
    };
    try {
        callback({ documentRef, ids, listeners, rendered });
    }
    finally {
        if (previousDocument === undefined)
            delete globalThis.document;
        else
            globalThis.document = previousDocument;
        if (previousWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = previousWindow;
    }
}
const variableDatabase = {
    F: { name: "Force", symbol: "F", dimension: "Force", unit: "N" },
    m: { name: "Mass", symbol: "m", dimension: "Mass", unit: "kg", aliases: ["Mass", "mass", "m", "M", "kg", "quantity of matter", "\\mathrm{m}"] },
    a: { name: "Acceleration", symbol: "a", dimension: "Linear Acceleration", unit: "m/s^2" }
};
const relations = [
    { id: "newtons-second-law", name: "Newton's second law", nodes: ["F", "m", "a"], solvable: ["F", "m"], baseFormula: "F = m * a", canonicalTex: "F = ma" },
    { id: "weight", name: "Weight", nodes: ["F", "m"], baseFormula: "F = m * g", canonicalTex: "F = mg" }
];
test("human aliases are normalized, deduplicated, and kept distinct from symbols", () => {
    assert.deepEqual(getCleanHumanAliases(variableDatabase.m, "m", "Mass"), ["quantity of matter"]);
});
test("carousel renders canonical relations, isolates selected variables, navigates, and closes", () => {
    withBrowser(({ ids, listeners, rendered }) => {
        const pill = new FakeElement("button");
        pill.dataset.target = "m";
        ids.get("c-vars-container").queryResults.set(".var-pill", [pill]);
        openCarouselForVariable("F", relations, variableDatabase, { sys: "SI", _u: { F: "N" } }, "newtons-second-law");
        assert.equal(ids.get("view-carousel").classList.contains("active"), true);
        assert.equal(ids.get("c-counter").textContent, "1 / 2");
        assert.equal(ids.get("c-dimension").textContent, "Force (N)");
        assert.equal(ids.get("c-formula").innerHTML, "$$F = ma$$");
        assert.equal(ids.get("c-notes").textContent, "Newton's second law");
        assert.equal(rendered.length, 1);
        pill.dispatch("click");
        assert.match(ids.get("c-formula").innerHTML, /^\$\$m = /);
        ids.get("c-next").onclick();
        assert.equal(ids.get("c-counter").textContent, "2 / 2");
        assert.equal(ids.get("c-formula").innerHTML, "$$F = mg$$");
        const keydown = listeners.get("keydown")?.[0];
        keydown?.({ key: "Escape" });
        assert.equal(ids.get("view-carousel").classList.contains("active"), false);
        assert.equal(listeners.get("keydown")?.length, 0);
    });
});
test("tooltip displays equation context, clamps to viewport, and hides on leave", () => {
    withBrowser(({ ids, rendered }) => {
        const variable = new FakeElement("span");
        variable.dataset.var = "m";
        ids.get("tooltip").offsetWidth = 200;
        ids.get("tooltip").offsetHeight = 180;
        const querySelectorAll = ids.get("tooltip");
        void querySelectorAll;
        document.querySelectorAll = selector => selector === ".interactive-var" ? [variable] : [];
        attachTooltips({
            solution: [{ targetVar: "m", eqId: "newtons-second-law", canonicalTex: "F = ma", baseFormula: "F = m * a" }],
            system: { _u: { m: "kg" } },
            varsDb: variableDatabase,
            relations
        });
        variable.dispatch("mouseenter");
        assert.equal(ids.get("tooltip").style.display, "block");
        assert.match(ids.get("tooltip").innerHTML, /Mass/);
        assert.match(ids.get("tooltip").innerHTML, /F = ma/);
        assert.equal(rendered.length, 1);
        variable.dispatch("mousemove", { clientX: 400, clientY: 300 });
        assert.equal(ids.get("tooltip").style.left, "188px");
        assert.equal(ids.get("tooltip").style.top, "108px");
        variable.dispatch("mouseleave");
        assert.equal(ids.get("tooltip").style.display, "none");
    });
});
