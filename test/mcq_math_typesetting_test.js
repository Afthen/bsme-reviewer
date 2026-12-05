import test from "node:test";
import assert from "node:assert/strict";
import { normalizeMcqFractionStyle, typesetMcqMath } from "../src/ui/mcq_math_typesetting.js";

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
  assert.equal(typesetMcqMath(null, () => {}), false);
  assert.equal(typesetMcqMath({ nodeType: 3, nodeValue: "$\\frac{1}{2}$" }, null), false);
});
