import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("iOS platform layer uses system material, grouped surfaces, and safe-area layout", () => {
  const css = read("../styles/ios.css");
  assert.match(css, /backdrop-filter:\s*saturate\(180%\) blur\(24px\)/);
  assert.match(css, /--ios-grouped:\s*#f2f2f7/);
  assert.match(css, /--ios-radius-card:\s*13px/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.theme-toggle\s*\{[\s\S]*?font-size:\s*0/);
  assert.match(css, /\.theme-toggle::before\s*\{[\s\S]*?content:\s*"◐"/);
});

test("iPhone sidebar is a full-screen navigation surface and Study Modes use grouped multi-select rows", () => {
  const css = read("../styles/ios.css");
  assert.match(css, /@media\s*\(max-width:\s*768px\)[\s\S]*?\.workspace > aside, aside\s*\{[\s\S]*?inset:\s*0;[\s\S]*?width:\s*100vw/);
  assert.match(css, /#study-activity-selector \.study-topic-tags\s*\{[\s\S]*?flex-direction:\s*column/);
  assert.match(css, /#study-activity-selector \.study-topic-tag\.is-selected::after[\s\S]*?content:\s*"✓"/);
  assert.match(css, /\.study-launcher-item\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\) auto/);
});

test("maximum mastery is the only shared accent source; the obsolete web-blue and setup panel are absent", () => {
  const css = read("../styles/ios.css");
  const theme = read("../src/ui/theme_controller.js");
  const app = read("../app.js");
  const selector = read("../src/ui/study_activity_selector.js");
  const studyCss = read("../styles/study.css");
  assert.doesNotMatch(selector, /role", "switch|aria-checked/);
  assert.match(selector, /aria-pressed/);
  assert.match(theme, /getOklabMasteryColor\(1\)/);
  assert.match(theme, /setProperty\("--mastery-accent"/);
  assert.match(css, /--ios-blue:\s*var\(--mastery-accent\)/);
  assert.doesNotMatch(css, /#007aff|#0a84ff|rgba\(0,\s*122,\s*255|rgba\(10,\s*132,\s*255/);
  assert.doesNotMatch(css, /#study-session-setup|study-preset-card|Build your study session/);
  assert.doesNotMatch(studyCss, /#study-session-setup|\.study-setup-title|Build your study session/);
  assert.doesNotMatch(app, /study-session-setup|study-setup|topic-dropdown-container|setupMcqSelector/);
});
