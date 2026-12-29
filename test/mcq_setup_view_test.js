/**
 * Setup-screen renderer tests for mode and count callbacks.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { renderMcqSetupView } from "../src/ui/mcq/mcq_setup_view.js";
class Element {
    constructor(tag) {
        this.tagName = tag;
        this.style = {};
        this.children = [];
        this.listeners = {};
        this.classList = {
            add() { },
            remove() { },
            toggle() { }
        };
        this.attributes = {};
        this.value = "";
    }
    set className(value) { this._className = value; }
    get className() { return this._className || ""; }
    set textContent(value) { this._textContent = String(value); this.children = []; }
    get textContent() { return (this._textContent || "") + this.children.map(child => child.textContent).join(""); }
    set innerHTML(value) { this._innerHTML = value; }
    append(...nodes) { nodes.forEach(node => this.appendChild(node)); }
    appendChild(node) { this.children.push(node); return node; }
    addEventListener(type, callback) {
        (this.listeners[type] ||= []).push(callback);
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    getAttribute(name) { return this.attributes[name] ?? null; }
    focus() { this.focused = true; }
    click() { for (const callback of this.listeners.click || [])
        callback({ target: this }); }
    querySelectorAll(selector) {
        if (selector === '[role="tab"]')
            return this.children.filter(child => child.attributes.role === "tab");
        return [];
    }
}
function withDocument(run) {
    const previous = globalThis.document;
    globalThis.document = { createElement: tag => new Element(tag) };
    try {
        return run();
    }
    finally {
        if (previous === undefined)
            delete globalThis.document;
        else
            globalThis.document = previous;
    }
}
function flatten(root) {
    return [root, ...root.children.flatMap(flatten)];
}
test("standalone MCQ Study is untimed while standalone Exam retains its timer", () => {
    withDocument(() => {
        let studyBatch = 10;
        let started = false;
        const timerModes = [];
        const context = {
            mode: "study",
            sets: [{ id: "set-a", title: "Set A" }],
            totalAvailable: 20,
            totalSeen: 5,
            averageMasteryPercent: 42,
            unseen: 15,
            getSelectedQuestionCount: () => studyBatch,
            getBatchSteps: max => [1, 5, 10, max],
            getSetMax: () => 20,
            studyBatchSize: 10,
            setStudyBatchSize: value => { studyBatch = value; },
            getSetCount: () => 3,
            setSetCount: () => { },
            getTimerSeconds: mode => { timerModes.push(mode); return mode === "exam" ? 120 : 0; },
            setTimerSeconds: () => { },
            onModeChange: () => { },
            onStart: () => { started = true; }
        };
        const studyStage = new Element("div");
        renderMcqSetupView(studyStage, context);
        const studyElements = flatten(studyStage);
        assert.ok(studyElements.some(element => element.textContent.includes("Quiz Setup")));
        assert.equal(studyElements.some(element => element.className?.includes("mcq-timer-input")), false);
        const start = studyElements.find(element => element.className?.includes("btn-generate-next"));
        assert.ok(start);
        start.click();
        assert.equal(started, true);
        const countPills = studyElements.filter(element => element.className?.includes("mcq-count-pill"));
        assert.ok(countPills.length > 1);
        countPills[1].click();
        assert.equal(studyBatch, 5);
        const examStage = new Element("div");
        renderMcqSetupView(examStage, { ...context, mode: "exam" });
        const examElements = flatten(examStage);
        const timerInput = examElements.find(element => element.className?.includes("mcq-timer-input"));
        assert.ok(timerInput);
        assert.equal(timerInput.value, "2:00");
        assert.ok(timerModes.length > 0);
        assert.ok(timerModes.every(mode => mode === "exam"));
    });
});
