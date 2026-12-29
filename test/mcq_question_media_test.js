import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderMcqQuestionMedia } from "../src/ui/mcq/mcq_question_media.js";
class FakeElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.children = [];
        this.attributes = new Map();
        this.dataset = {};
        this.style = {};
        this.className = "";
        this.textContent = "";
        this.listeners = new Map();
        this.classes = new Set();
        this.classList = {
            toggle: (name, force) => {
                const enabled = force ?? !this.classes.has(name);
                if (enabled)
                    this.classes.add(name);
                else
                    this.classes.delete(name);
                return enabled;
            },
            contains: name => this.classes.has(name)
        };
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    addEventListener(name, callback) { this.listeners.set(name, callback); }
    dispatch(name) { this.listeners.get(name)?.({ type: name, target: this }); }
    append(...children) { this.children.push(...children); }
    appendChild(child) { this.children.push(child); return child; }
    querySelectorAll(tagName) {
        const found = [];
        const visit = node => {
            for (const child of node.children) {
                if (child.tagName === tagName)
                    found.push(child);
                visit(child);
            }
        };
        visit(this);
        return found;
    }
}
const documentRef = {
    getElementById: () => null,
    createElement: tag => new FakeElement(tag),
    createElementNS: (_namespace, tag) => new FakeElement(tag)
};
const banks = [
    ["foundations", "src/mcq/control_engineering/foundations/set.json"],
    ["block_diagrams", "src/mcq/control_engineering/block_diagrams/set.json"],
    ["plc", "src/mcq/control_engineering/plc/set.json"]
];
test("all 27 Control Engineering recursive diagrams use one accessible expandable media boundary", async () => {
    let count = 0;
    for (const [bank, path] of banks) {
        const set = JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
        for (const entry of set.source.diagramPages) {
            const model = JSON.parse(await readFile(new URL(`../src/mcq/control_engineering/${bank}/${entry.model}`, import.meta.url), "utf8"));
            const inspectDiagramMath = (value, path = model.id) => {
                if (typeof value === "string") {
                    assert.doesNotMatch(value, /\\(?:frac|dfrac|tfrac|cfrac)\b|\\\[|\\\(|\$/, "Diagram " + model.id + " contains math that the plain SVG text renderer cannot typeset at " + path);
                }
                else if (Array.isArray(value)) {
                    value.forEach((entry, index) => inspectDiagramMath(entry, path + "[" + index + "]"));
                }
                else if (value && typeof value === "object") {
                    for (const [key, entry] of Object.entries(value)) {
                        if (key !== "source")
                            inspectDiagramMath(entry, path + "." + key);
                    }
                }
            };
            inspectDiagramMath({ title: model.title, description: model.description, caption: model.caption, composition: model.composition });
            const question = set.questions.find(item => item.diagramId === model.id);
            assert.ok(question, `No question references ${model.id}`);
            for (const candidate of set.questions) {
                for (const learnerText of [candidate.q, candidate.explanation, candidate.diagramAlt, ...(candidate.options || [])]) {
                    if (typeof learnerText !== "string")
                        continue;
                    assert.doesNotMatch(learnerText, /(?:^|\\s)(?:the )?source(?:'s)?\\b|\\b(?:supplied|provided) (?:lecture )?(?:material|slide|definition|description|history|diagram|table)\\b|\\bpage[- ]\\d+|\\bon page \\d+|\\bslide\\b/i, `Question ${candidate.id} contains learner-facing source attribution or page references`);
                }
            }
            const inspectLearnerModelText = (value, path = model.id) => {
                if (typeof value === "string") {
                    assert.doesNotMatch(value, /(?:^|\\s)(?:the )?source(?:'s)?\\b|\\bpage[- ]\\d+|\\bon page \\d+|\\bslide\\b/i, `Diagram ${model.id} contains learner-facing source attribution or page references at ${path}`);
                }
                else if (Array.isArray(value)) {
                    value.forEach((entry, index) => inspectLearnerModelText(entry, `${path}[${index}]`));
                }
                else if (value && typeof value === "object") {
                    for (const [key, entry] of Object.entries(value)) {
                        if (key !== "source")
                            inspectLearnerModelText(entry, `${path}.${key}`);
                    }
                }
            };
            inspectLearnerModelText({ title: model.title, description: model.description, caption: model.caption, composition: model.composition });
            const media = renderMcqQuestionMedia({
                diagram: model,
                diagramId: model.id,
                diagramAlt: question.diagramAlt,
                item: { id: question.id }
            }, documentRef);
            const [toggle, figure] = media.children;
            assert.equal(toggle.tagName, "button");
            assert.equal(toggle.getAttribute("aria-expanded"), "false");
            assert.equal(toggle.getAttribute("aria-controls"), figure.id);
            assert.equal(toggle.textContent, "Expand diagram");
            assert.equal(figure.dataset.diagramId, model.id);
            assert.equal(figure.dataset.questionId, String(question.id));
            toggle.dispatch("click");
            assert.equal(toggle.getAttribute("aria-expanded"), "true");
            assert.equal(toggle.textContent, "Collapse diagram");
            assert.equal(media.classList.contains("is-expanded"), true);
            toggle.dispatch("click");
            assert.equal(toggle.getAttribute("aria-expanded"), "false");
            assert.equal(media.classList.contains("is-expanded"), false);
            const svg = figure.children[0];
            const fontSizes = new Set(svg.querySelectorAll("text").map(label => label.getAttribute("font-size")));
            assert.equal(fontSizes.size, 1, `Diagram ${model.id} must use one consistent label size`);
            count++;
        }
    }
    assert.equal(count, 27);
});
test("non-recursive image-backed MCQ media retains its existing path", () => {
    const media = renderMcqQuestionMedia({ imageSrc: "https://example.test/diagram.png", imageAlt: "Test diagram" }, documentRef);
    assert.equal(media.className, "mcq-image-wrap");
    assert.equal(media.children[0].tagName, "img");
    assert.equal(media.children[0].alt, "Test diagram");
});
