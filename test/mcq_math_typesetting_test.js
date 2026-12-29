import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeMcqFractionStyle, typesetMcqMath } from "../src/ui/mcq/mcq_math_typesetting.js";
test("inline and display MCQ fractions use full-height dfrac semantics", () => {
    assert.equal(normalizeMcqFractionStyle("Ratio: \\(x=\\frac{a}{b}\\)"), "Ratio: \\(x=\\dfrac{a}{b}\\)");
    assert.equal(normalizeMcqFractionStyle("$$x=\\frac{a+1}{b-1}$$"), "$$x=\\dfrac{a+1}{b-1}$$");
    assert.equal(normalizeMcqFractionStyle("\\[\\tfrac{1}{2}+\\dfrac{3}{4}\\]"), "\\[\\dfrac{1}{2}+\\dfrac{3}{4}\\]");
    assert.equal(normalizeMcqFractionStyle("$\\cfrac{1}{2}+\\dfrac{3}{4}$"), "$\\cfrac{1}{2}+\\dfrac{3}{4}$");
});
test("MCQ fraction normalization is delimiter-aware and leaves prose and escaped commands unchanged", () => {
    const source = "Prose \\frac{a}{b}; escaped \\\\frac{x}{y}; math $\\frac{c}{d}$; escaped delimiter \\$\\frac{e}{f}$";
    const expected = "Prose \\frac{a}{b}; escaped \\\\frac{x}{y}; math $\\dfrac{c}{d}$; escaped delimiter \\$\\frac{e}{f}$";
    assert.equal(normalizeMcqFractionStyle(source), expected);
    assert.equal(normalizeMcqFractionStyle("$unterminated \\frac{a}{b}"), "$unterminated \\frac{a}{b}");
});
test("MCQ typesetting normalizes text nodes before delegating to the unchanged shared renderer", () => {
    const textNode = { nodeType: 3, nodeValue: "Inline $\\frac{1}{2}$" };
    const ignored = { nodeType: 1, nodeName: "CODE", childNodes: [{ nodeType: 3, nodeValue: "$\\frac{2}{3}$" }] };
    const root = { nodeType: 1, nodeName: "MAIN", childNodes: [textNode, ignored] };
    let receivedElement;
    let receivedOptions;
    const rendered = typesetMcqMath(root, (element, options) => {
        receivedElement = element;
        receivedOptions = options;
    });
    assert.equal(rendered, true);
    assert.equal(textNode.nodeValue, "Inline $\\dfrac{1}{2}$");
    assert.equal(ignored.childNodes[0].nodeValue, "$\\frac{2}{3}$");
    assert.equal(receivedElement, root);
    assert.deepEqual(receivedOptions.delimiters.map(item => item.display), [true, true, false, false]);
});
test("MCQ typesetting preserves the no-renderer false result", () => {
    assert.equal(typesetMcqMath(null, () => { }), false);
    assert.equal(typesetMcqMath({ nodeType: 3, nodeValue: "$\\frac{1}{2}$" }, null), false);
});
async function collectMcqBanks(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const nested = await Promise.all(entries.map(async (entry) => {
        const absolute = path.join(directory, entry.name);
        if (entry.isDirectory())
            return collectMcqBanks(absolute);
        return entry.isFile() && entry.name === "set.json" ? [absolute] : [];
    }));
    return nested.flat();
}
test("every learner-facing MCQ bank fraction is promoted to full-height style", async () => {
    const root = fileURLToPath(new URL("../src/mcq/", import.meta.url));
    const bankFiles = await collectMcqBanks(root);
    assert.ok(bankFiles.length > 0, "No MCQ bank source files were found");
    let questionCount = 0;
    for (const bankFile of bankFiles) {
        const bank = JSON.parse(await readFile(bankFile, "utf8"));
        for (const question of bank.questions || []) {
            const learnerFields = [question.q, question.explanation, ...(question.options || [])];
            for (const value of learnerFields) {
                if (typeof value !== "string")
                    continue;
                const normalized = normalizeMcqFractionStyle(value);
                assert.doesNotMatch(normalized, /\\(?:frac|tfrac)\b/, "Text-style fraction remains in learner-facing MCQ text: " + bankFile + " question " + question.id);
            }
            questionCount++;
        }
    }
    assert.ok(questionCount > 0, "No MCQ questions were inspected");
});
