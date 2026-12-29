import test from "node:test";
import assert from "node:assert/strict";
import { renderEquationSelectionView } from "../src/ui/equations/equation_selection_view.js";
class FakeClassList {
    constructor() { this.values = new Set(); }
    add(value) { this.values.add(value); }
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
class FakeElement {
    constructor(tagName = "div") {
        this.tagName = tagName;
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.listeners = {};
        this.classList = new FakeClassList();
        this.disabled = false;
        this.textContent = "";
        this.className = "";
    }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    replaceChildren(...children) { this.children = [...children]; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    click() { if (!this.disabled)
        this.listeners.click?.(); }
    querySelectorAll(selector) {
        if (selector === "button") {
            const found = [];
            const visit = node => {
                for (const child of node.children || []) {
                    if (child.tagName === "button")
                        found.push(child);
                    visit(child);
                }
            };
            visit(this);
            return found;
        }
        return [];
    }
    querySelector(selector) {
        if (selector === ".equation-selection-option-state") {
            return this.children.find(child => child.className === "equation-selection-option-state") || null;
        }
        return null;
    }
}
const relations = [
    { id: "eq-x", masteryId: "x-sum", nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
    { id: "eq-y", masteryId: "y-product", nodes: ["y", "x", "c"], baseFormula: "y = x * c" },
    { id: "eq-z", masteryId: "z-sum", nodes: ["z", "a", "b"], baseFormula: "z = a + b" }
];
function setupDom(t) {
    const prior = globalThis.document;
    globalThis.document = { createElement: tag => new FakeElement(tag) };
    t.after(() => {
        if (prior === undefined)
            delete globalThis.document;
        else
            globalThis.document = prior;
    });
}
function choice(root, equationId, outputVariable) {
    return root.querySelectorAll("button").find(button => button.dataset.equationId === equationId &&
        button.dataset.outputVariable === outputVariable);
}
test("equation identification requires a meaningful equation/output pair and records evidence", t => {
    setupDom(t);
    const root = new FakeElement();
    const attempts = [];
    const completions = [];
    const view = renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"], relations, varsDb: {}
    }, {
        activityId: "session-a:activity-2",
        onAttempt: attempt => attempts.push(attempt),
        onComplete: result => completions.push(result)
    });
    const first = choice(root, "eq-x", "x");
    const second = choice(root, "eq-y", "y");
    assert.ok(first && second);
    assert.equal(first.disabled, false);
    assert.equal(second.disabled, false, "downstream choices remain inspectable and selectable");
    second.click();
    assert.deepEqual(view.getSelectedEquationIds(), []);
    assert.deepEqual(attempts[0].diagnostic, { code: "prerequisites_not_known" }, "the persisted classification must be the assessor's observed reason");
    assert.match(root.children.find(node => node.className === "equation-selection-feedback").textContent, /multiple undetermined quantities/);
    const wrongA = choice(root, "eq-x", "a");
    const wrongB = choice(root, "eq-x", "b");
    wrongA.click();
    const firstMismatchFeedback = root.children.find(node => node.className === "equation-selection-feedback").textContent;
    assert.match(firstMismatchFeedback, /already among the known quantities/);
    assert.doesNotMatch(firstMismatchFeedback, /\bx\b/, "wrong-output feedback must not disclose the correct unknown variable");
    wrongA.click();
    wrongB.click();
    assert.equal(attempts.filter(item => !item.success && item.masteryId === "x-sum").length, 2, "distinct output hypotheses are distinct evidence; repeating one hypothesis is idempotent");
    assert.equal(new Set(attempts.map(item => item.eventId)).size, attempts.length, "every distinct equation/output hypothesis receives a unique event ID");
    first.click();
    assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"]);
    assert.equal(view.isComplete(), false);
    second.click();
    assert.equal(view.isComplete(), true);
    assert.deepEqual(view.getSelectedEquationIds(), ["eq-x", "eq-y"]);
    assert.equal(completions.length, 1);
    assert.deepEqual(completions[0].contributingMasteryIds, ["x-sum", "y-product"]);
    assert.deepEqual(attempts.map(item => [item.masteryId, item.success]), [
        ["y-product", false],
        ["x-sum", false],
        ["x-sum", false],
        ["x-sum", true],
        ["y-product", true]
    ]);
    assert.deepEqual(attempts.map(item => item.eventId), [
        "session-a:activity-2:eq-y:y:failure",
        "session-a:activity-2:eq-x:a:failure",
        "session-a:activity-2:eq-x:b:failure",
        "session-a:activity-2:eq-x:x:success",
        "session-a:activity-2:eq-y:y:success"
    ]);
    assert.ok(attempts.every(item => item.eventId.startsWith("session-a:activity-2:")));
});
test("applicable but irrelevant choices receive diagnosis; undo restores learner choice", t => {
    setupDom(t);
    const root = new FakeElement();
    const view = renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"], relations, varsDb: {}
    });
    const irrelevant = choice(root, "eq-z", "z");
    assert.equal(irrelevant.disabled, false);
    irrelevant.click();
    assert.deepEqual(view.getSelectedEquationIds(), []);
    assert.match(root.children.find(node => node.className === "equation-selection-feedback").textContent, /does not contribute to the requested target/);
    choice(root, "eq-x", "x").click();
    assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"]);
    root.children.find(node => node.className === "equation-selection-controls").children[0].click();
    assert.deepEqual(view.getSelectedEquationIds(), []);
    assert.equal(choice(root, "eq-x", "x").disabled, false);
    assert.equal(choice(root, "eq-y", "y").disabled, false);
});
test("equation formulas use explicit KaTeX rendering when available", t => {
    setupDom(t);
    const priorWindow = globalThis.window;
    const rendered = [];
    globalThis.window = {
        katex: {
            render(source, element, options) {
                rendered.push({ source, options });
                element.innerHTML = `<span class="katex">${source}</span>`;
            }
        }
    };
    t.after(() => {
        if (priorWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = priorWindow;
    });
    const root = new FakeElement();
    renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"], relations, varsDb: {}
    });
    assert.ok(rendered.some(item => item.source === "x = a + b"));
    assert.ok(rendered.some(item => item.source === "y = x(c)"));
    assert.ok(rendered.every(item => item.options.throwOnError === false));
});
test("equation identification keeps readable math source when KaTeX is unavailable", t => {
    setupDom(t);
    const priorWindow = globalThis.window;
    delete globalThis.window;
    t.after(() => {
        if (priorWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = priorWindow;
    });
    const root = new FakeElement();
    renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"], relations, varsDb: {}
    });
    const formula = root.querySelectorAll("button").length > 0;
    assert.equal(formula, true);
    const equationCard = root.children.find(node => node.className === "equation-selection-candidates")
        .children.find(node => node.dataset.equationId === "eq-x");
    const renderedFormula = equationCard.children.find(node => node.className === "equation-selection-formula");
    assert.equal(renderedFormula.dataset.mathFallback, "true");
    assert.equal(renderedFormula.classList.contains("equation-selection-math-fallback"), true, "offline source notation must carry the explicit fallback class");
    assert.equal(renderedFormula.textContent, "$x = a + b$");
});
test("equation IDs remain opaque identities in learner choice controls", t => {
    setupDom(t);
    const root = new FakeElement();
    const opaqueId = 'eq-x"] [data-equation-id="eq-y';
    const view = renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"],
        relations: [
            { id: opaqueId, nodes: ["x", "a", "b"], baseFormula: "x = a + b" },
            { id: "eq-y", nodes: ["y", "x", "c"], baseFormula: "y = x * c" }
        ],
        varsDb: {}
    });
    const first = choice(root, opaqueId, "x");
    const second = choice(root, "eq-y", "y");
    first.click();
    assert.deepEqual(view.getSelectedEquationIds(), [opaqueId]);
    assert.equal(second.disabled, false);
    root.children.find(node => node.className === "equation-selection-controls").children[0].click();
    assert.deepEqual(view.getSelectedEquationIds(), []);
    assert.equal(first.disabled, false);
    assert.equal(second.disabled, false);
});
test("equation identification rejects duplicate or malformed relation identities", t => {
    setupDom(t);
    const root = new FakeElement();
    assert.throws(() => renderEquationSelectionView(root, {
        givens: ["a", "b"], targets: ["x"],
        relations: [
            { id: "duplicate", nodes: ["x", "a"], baseFormula: "x = a" },
            { id: "duplicate", nodes: ["x", "b"], baseFormula: "x = b" }
        ],
        varsDb: {}
    }), /unique, non-empty string IDs/);
    assert.throws(() => renderEquationSelectionView(root, {
        givens: ["a", "b"], targets: ["x"],
        relations: [{ id: "", nodes: ["x", "a"], baseFormula: "x = a" }],
        varsDb: {}
    }), /unique, non-empty string IDs/);
});
test("restores only a valid persisted equation prefix and reconstructs output variables", t => {
    setupDom(t);
    const root = new FakeElement();
    const view = renderEquationSelectionView(root, {
        givens: ["a", "b", "c"], targets: ["y"], relations, varsDb: {}
    }, {
        initialSelectedEquationIds: ["eq-y", "eq-x"]
    });
    assert.deepEqual(view.getSelectedEquationIds(), ["eq-x"], "an out-of-order persisted downstream step must be ignored");
    assert.equal(choice(root, "eq-y", "y").disabled, false);
    choice(root, "eq-y", "y").click();
    assert.equal(view.isComplete(), true);
});
test("equation selector uses the authored canonical TeX and topic symbols", t => {
    setupDom(t);
    const priorWindow = globalThis.window;
    const rendered = [];
    globalThis.window = {
        katex: {
            render(source, element) {
                rendered.push(source);
                element.innerHTML = source;
            }
        }
    };
    t.after(() => {
        if (priorWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = priorWindow;
    });
    const varsDb = {
        rho_gas: { name: "Flue-Gas Density", symbol: "\\rho_g" },
        P_atm: { name: "Atmospheric Pressure", symbol: "P_{atm}" },
        R_g: { name: "Specific Gas Constant", symbol: "R_g" },
        T_gas: { name: "Flue-Gas Temperature", symbol: "T_g" }
    };
    const canonicalTex = "\\rho_g=\\frac{P_{atm}}{R_gT_g}";
    const root = new FakeElement();
    renderEquationSelectionView(root, {
        givens: ["P_atm", "R_g", "T_gas"],
        targets: ["rho_gas"],
        relations: [{
                id: "eq_chimney_gas_density",
                baseFormula: "rho_gas = P_atm / (R_g * T_gas)",
                canonicalTex,
                nodes: ["rho_gas", "P_atm", "R_g", "T_gas"]
            }],
        varsDb,
        systemMode: "SI"
    });
    assert.ok(rendered.includes(canonicalTex));
    assert.ok(rendered.every(source => !source.includes("rho_gas")));
});
test("system-specific equation formulas use the topic symbol registry", t => {
    setupDom(t);
    const priorWindow = globalThis.window;
    const rendered = [];
    globalThis.window = {
        katex: {
            render(source, element) {
                rendered.push(source);
                element.innerHTML = source;
            }
        }
    };
    t.after(() => {
        if (priorWindow === undefined)
            delete globalThis.window;
        else
            globalThis.window = priorWindow;
    });
    const root = new FakeElement();
    renderEquationSelectionView(root, {
        givens: ["P_atm", "R_g", "T_gas"],
        targets: ["rho_gas"],
        systemMode: "US",
        varsDb: {
            rho_gas: { symbol: "\\rho_g" },
            P_atm: { symbol: "P_{atm}" },
            R_g: { symbol: "R_g" },
            T_gas: { symbol: "T_g" }
        },
        relations: [{
                id: "eq_chimney_gas_density_us",
                baseFormula: "rho_gas = P_atm / (R_g * T_gas)",
                canonicalTex: "\\rho_g=\\frac{P_{atm}}{R_gT_g}",
                variants: {
                    US: { baseFormula: "rho_gas = P_atm / (R_g * T_gas + 0)" }
                },
                nodes: ["rho_gas", "P_atm", "R_g", "T_gas"]
            }]
    });
    assert.ok(rendered.some(source => source.includes("\\rho_g")));
    assert.ok(rendered.every(source => !source.includes("rho_gas")));
});
