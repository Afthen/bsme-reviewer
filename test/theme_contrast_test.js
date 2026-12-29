import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { auditThemeContrast, contrastRatio, parseCssRules } from "../src/core/contrast.js";
function declarationsFor(rules, selector) {
    const declarations = {};
    for (const rule of rules) {
        if (rule.selector === selector)
            Object.assign(declarations, rule.declarations);
    }
    return declarations;
}
test("WCAG contrast ratio matches known reference values", () => {
    assert.equal(contrastRatio("#000000", "#ffffff"), 21);
    assert.ok(Math.abs(contrastRatio("#767676", "#ffffff") - 4.54) < 0.02);
});
test("dark and light semantic palettes meet WCAG AA for normal text", () => {
    const css = fs.readFileSync(new URL("../styles/base.css", import.meta.url), "utf8");
    const result = auditThemeContrast(css);
    assert.equal(result.success, true, JSON.stringify(result.issues, null, 2));
    assert.ok(result.reports.some(report => report.theme === "dark"));
    assert.ok(result.reports.some(report => report.theme === "light"));
});
test("dark background remains five percent white on the black-to-white scale", () => {
    const css = fs.readFileSync(new URL("../styles/base.css", import.meta.url), "utf8");
    const root = declarationsFor(parseCssRules(css), ":root");
    assert.equal(root["--bg"], "#0d0d0d");
});
test("interactive Study and navigation surfaces retain semantic foreground/background contracts", () => {
    const styleNames = ["components.css", "problem.css", "study.css", "modals.css", "mcq.css"];
    const rules = styleNames.flatMap(name => parseCssRules(fs.readFileSync(new URL(`../styles/${name}`, import.meta.url), "utf8")));
    const forbiddenColors = new Set(["#fff", "#ffffff", "white"]);
    for (const rule of rules) {
        const color = rule.declarations.color?.trim().toLowerCase();
        assert.ok(!color || !forbiddenColors.has(color), `${rule.selector} must use theme-aware foreground tokens`);
    }
    const components = parseCssRules(fs.readFileSync(new URL("../styles/components.css", import.meta.url), "utf8"));
    const dropdown = declarationsFor(components, ".dropdown-toggle");
    assert.equal(dropdown.background, "var(--panel)");
    assert.equal(dropdown.color, "var(--text)");
    const study = parseCssRules(fs.readFileSync(new URL("../styles/study.css", import.meta.url), "utf8"));
    assert.equal(declarationsFor(study, ".equation-selection-option").background, "var(--surface, #fff)");
    assert.equal(declarationsFor(study, ".equation-selection-option").color, "inherit");
    assert.equal(declarationsFor(study, ".unit-conversion-answer-input").background, "var(--surface, #fff)");
    assert.equal(declarationsFor(study, ".unit-conversion-answer-input").color, "inherit");
    const mcq = parseCssRules(fs.readFileSync(new URL("../styles/mcq.css", import.meta.url), "utf8"));
    assert.equal(declarationsFor(mcq, ".mcq-progress-label").color, "var(--text-muted)");
    const problem = parseCssRules(fs.readFileSync(new URL("../styles/problem.css", import.meta.url), "utf8"));
    assert.equal(declarationsFor(problem, ".btn-generate-next").background, "var(--button-primary-bg)");
    assert.equal(declarationsFor(problem, ".btn-generate-next").color, "var(--button-primary-text)");
    const github = parseCssRules(fs.readFileSync(new URL("../styles/github.css", import.meta.url), "utf8"));
    assert.equal(declarationsFor(github, ".study-modes-list").display, "grid");
    assert.equal(declarationsFor(github, ".study-modes-list")["grid-template-columns"], "minmax(0, 1fr)");
    assert.equal(declarationsFor(github, ".study-mode-choice")["border-radius"], "8px");
    assert.equal(declarationsFor(github, ".study-mode-choice-detail")["font-size"], "12px");
    assert.equal(declarationsFor(github, ".study-mode-choice-detail")["white-space"], "normal");
    assert.equal(declarationsFor(github, ".study-mode-choice").color, "var(--fgColor-default)");
    assert.equal(declarationsFor(github, ".study-mode-choice.is-selected").color, "var(--fgColor-default)");
    assert.equal(declarationsFor(github, ".study-modes-action").color, "var(--fgColor-default)");
    const selectedNav = github.find(rule => rule.selector.includes(".primer-navlist-item.is-selected") &&
        rule.selector.includes('[aria-current="page"]'));
    assert.ok(selectedNav);
    assert.equal(selectedNav.declarations.color, "var(--fgColor-default)");
});
test("CSS rule parser preserves comments, strings, nested functions, and grouping at-rules", () => {
    const rules = parseCssRules(`
    /* selector comment */
    :root {
      --text: var(--foreground);
      --quoted: "a; colon: }";
      --function: color-mix(in srgb, red 50%, blue);
    }
    @media screen and (min-width: 10px) {
      .nested { color: var(--text); }
    }
    .button[data-state="open"] {
      color: var(--text);
      content: "semi; colon: }";
    }
  `);
    assert.equal(declarationsFor(rules, ":root")["--quoted"], '"a; colon: }"');
    assert.equal(declarationsFor(rules, ":root")["--function"], "color-mix(in srgb, red 50%, blue)");
    assert.equal(declarationsFor(rules, ".nested").color, "var(--text)");
    assert.equal(declarationsFor(rules, '.button[data-state="open"]').content, '"semi; colon: }"');
});
test("CSS parser fails closed on unterminated comments and rule blocks", () => {
    assert.throws(() => parseCssRules(":root { --text: #000; /* missing close"), /Unterminated CSS comment/);
    assert.throws(() => parseCssRules(".button { color: white;"), /Unterminated CSS rule block/);
});
