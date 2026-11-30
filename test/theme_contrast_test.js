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
  assert.match(css, /--bg:\\s*#0d0d0d/i);
});
