import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { auditThemeContrast, contrastRatio } from "../src/core/contrast.js";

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
  assert.match(css, /--bg:\s*#0d0d0d/i);
});

test("interactive Study and navigation surfaces use semantic foreground/background tokens", () => {
  const styles = ["components.css", "problem.css", "study.css", "modals.css", "mcq.css"]
    .map(name => fs.readFileSync(new URL(`../styles/${name}`, import.meta.url), "utf8"))
    .join("\n");
  assert.doesNotMatch(styles, /color:\s*(?:#fff(?:fff)?|white)\s*;/i,
    "interactive text must use theme-aware foreground tokens");
  const study = fs.readFileSync(new URL("../styles/study.css", import.meta.url), "utf8");
  const components = fs.readFileSync(new URL("../styles/components.css", import.meta.url), "utf8");
  const problem = fs.readFileSync(new URL("../styles/problem.css", import.meta.url), "utf8");
  assert.match(components, /\.dropdown-toggle\s*\{[^}]*background:\s*var\(--card\)[^}]*color:\s*var\(--text\)/s);
  const github = fs.readFileSync(new URL("../styles/github.css", import.meta.url), "utf8");
  assert.match(github, /\.study-modes-list\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/s);
  assert.match(github, /\.study-mode-choice\s*\{[^}]*border-radius:\s*999px[^}]*color:\s*var\(--fgColor-default\)/s);
  assert.match(github, /\.study-mode-choice\.is-selected\s*\{[^}]*border-color:\s*var\(--mastery-accent\)[^}]*color:\s*var\(--fgColor-default\)/s);
  assert.match(github, /\.study-modes-action\s*\{[^}]*color:\s*var\(--fgColor-default\)/s);
  assert.match(github, /\.primer-navlist-item\.is-selected,\s*\.primer-navlist-item\[aria-current="page"\]\s*\{[^}]*color:\s*var\(--fgColor-default\)/s);
  assert.match(study, /\.equation-selection-option\s*\{[^}]*background:\s*var\(--surface(?:,\s*[^)]*)?\)[^}]*color:\s*inherit/s);
  assert.match(study, /\.unit-conversion-answer-input\s*\{[^}]*background:\s*var\(--surface(?:,\s*[^)]*)?\)[^}]*color:\s*inherit/s);
  assert.match(problem, /\.btn-generate-next\s*\{[^}]*background:\s*var\(--button-primary-bg\)[^}]*color:\s*var\(--button-primary-text\)/s);
});
