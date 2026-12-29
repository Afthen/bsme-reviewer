import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyActivitySelector } from "../src/ui/study/study_activity_selector.js";
class FakeClassList {
    constructor() { this.values = new Set(); }
    toggle(value, force) { if (force)
        this.values.add(value);
    else
        this.values.delete(value); }
}
class FakeElement {
    constructor(tag) {
        this.tagName = tag;
        this.children = [];
        this.dataset = {};
        this.attrs = {};
        this.listeners = {};
        this.classList = new FakeClassList();
        this.className = "";
        this.textContent = "";
    }
    append(...items) { this.children.push(...items); }
    appendChild(item) { this.children.push(item); return item; }
    replaceChildren(...items) { this.children = [...items]; }
    setAttribute(name, value) { this.attrs[name] = value; if (name === "class")
        this.className = value; }
    getAttribute(name) { return this.attrs[name] ?? null; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    click() { this.listeners.click?.(); }
}
function installDom(t) {
    const previous = globalThis.document;
    globalThis.document = { createElement: tag => new FakeElement(tag) };
    t.after(() => {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    });
}
test("activity types are independently selectable for a future session", t => {
    installDom(t);
    const root = new FakeElement("section"), changes = [];
    renderStudyActivitySelector(root, {
        selectedActivityTypes: ["problem"],
        onSelectionChange: types => changes.push(types)
    });
    const buttons = root.children.find(node => node.className.includes("study-modes-list")).children;
    assert.equal(buttons.length, 4);
    const problemChoice = buttons.find(node => node.dataset.activityType === "problem");
    assert.equal(problemChoice.getAttribute("aria-checked"), "true");
    assert.equal(problemChoice.getAttribute("role"), "checkbox");
    assert.equal(problemChoice.getAttribute("aria-describedby"), "study-activity-problem-detail");
    assert.equal(problemChoice.children[2].textContent, "Solve a generated engineering problem using the selected curriculum topics.");
    const scopeSummary = root.children.find(node => node.className === "study-activity-scope-summary");
    assert.equal(scopeSummary.getAttribute("aria-live"), "polite");
    assert.equal(scopeSummary.textContent, "Problem solving uses your selected curriculum topics.");
    assert.ok(problemChoice.children.some(child => child.children?.some?.(icon => icon.className.includes("study-mode-choice-check-icon"))));
    buttons.find(node => node.dataset.activityType === "mcq").click();
    assert.deepEqual(changes.at(-1), ["problem", "mcq"]);
    assert.equal(scopeSummary.textContent, "Problem solving uses your selected curriculum topics. MCQ Review draws from your selected question banks.");
    assert.equal(problemChoice.getAttribute("aria-checked"), "true");
    buttons.find(node => node.dataset.activityType === "problem").click();
    assert.deepEqual(changes.at(-1), ["mcq"]);
    assert.equal(scopeSummary.textContent, "MCQ Review draws from your selected question banks.");
    assert.equal(problemChoice.getAttribute("aria-checked"), "false");
});
test("Select all and Clear update the persisted selection deterministically", t => {
    installDom(t);
    const root = new FakeElement("section"), changes = [];
    renderStudyActivitySelector(root, { onSelectionChange: types => changes.push(types) });
    const actions = root.children.find(node => node.className === "study-modes-actions").children;
    actions.find(node => node.textContent === "Select all").click();
    assert.deepEqual(changes.at(-1), ["problem", "mcq", "equation-selection", "unit-conversion"]);
    actions.find(node => node.textContent === "Clear").click();
    assert.deepEqual(changes.at(-1), []);
    const scopeSummary = root.children.find(node => node.className === "study-activity-scope-summary");
    assert.equal(scopeSummary.textContent, "Select an activity to see which curriculum or question-bank content it uses.");
});
test("activity selector uses task names rather than implying each activity is a separate mode", t => {
    installDom(t);
    const root = new FakeElement("section");
    renderStudyActivitySelector(root);
    const buttons = root.children.find(node => node.className.includes("study-modes-list")).children;
    assert.deepEqual(buttons.map(node => node.children[1].textContent), [
        "Problem solving", "MCQ Review", "Equation Identification", "Unit Conversion"
    ]);
    assert.deepEqual(buttons.map(node => node.children[2].textContent), [
        "Solve a generated engineering problem using the selected curriculum topics.",
        "Review questions from the selected question banks.",
        "Choose governing equations and build a valid solution path.",
        "Practice registered engineering units and conversions."
    ]);
    assert.equal(root.children[0].children[0].id, "study-activities-heading");
});
