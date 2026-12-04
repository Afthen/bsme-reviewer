import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("GitHub presentation layer uses Primer semantic tokens and the mastery accent source", () => {
  const css = read("../styles/github.css");
  const theme = read("../src/ui/theme_controller.js");
  assert.match(css, /--bgColor-default:\s*#ffffff/);
  assert.match(css, /:root\[data-theme="dark"\][\s\S]*?--bgColor-default:\s*#0d1117/);
  assert.match(css, /--fgColor-default:/);
  assert.match(css, /--borderColor-default:/);
  assert.match(css, /--fgColor-accent:\s*var\(--mastery-accent\)/);
  assert.match(css, /--accent-emphasis:\s*var\(--mastery-accent\)/);
  assert.match(theme, /getOklabMasteryColor\(1\)/);
  assert.match(theme, /setProperty\("--mastery-accent"/);
  assert.match(css, /background:\s*#25292e/);
  assert.match(css, /font-family:[^;]*"Segoe UI"/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /prefers-contrast:\s*more/);
  assert.doesNotMatch(css, /--ios-|iOS|iPhone|safe-area-inset|ios-sheet-in/);
});

test("responsive navigation follows a GitHub-style mobile drawer rather than an iOS full-screen sheet", () => {
  const css = read("../styles/github.css");
  assert.match(css, /width:\s*min\(320px,\s*calc\(100vw - 48px\)\)/);
  assert.match(css, /top:\s*56px/);
  assert.match(css, /border-radius:\s*0 8px 8px 0/);
  assert.match(css, /\.workspace > aside\.open\s*\{\s*transform:\s*translateX\(0\)/);
});

test("Study Modes use Primer token chips with immediate independent multi-select state", () => {
  const css = read("../styles/github.css");
  const selector = read("../src/ui/study_activity_selector.js");
  assert.match(selector, /aria-pressed/);
  assert.doesNotMatch(selector, /role", "switch|aria-checked/);
  assert.match(css, /#study-activity-selector \.study-topic-tags\s*\{[\s\S]*?flex-wrap:\s*wrap/);
  assert.match(css, /#study-activity-selector \.study-topic-tag\s*\{[\s\S]*?border-radius:\s*var\(--primer-radius-full\)/);
  assert.match(css, /#study-activity-selector \.study-topic-tag\.is-selected::after[\s\S]*?border-left:\s*2px solid currentColor/);
  assert.doesNotMatch(css, /content:\s*["'](?:✓|◐|☰|✕|▸|▾)["']/);
});

test("the visible session builder and superseded iOS stylesheet are absent", () => {
  const css = read("../styles/github.css");
  const app = read("../app.js");
  const html = read("../index.html");
  const studyCss = read("../styles/study.css");
  assert.match(html, /styles\/github\.css/);
  assert.doesNotMatch(html, /styles\/ios\.css/);
  assert.doesNotMatch(css, /Build your study session|study-session-setup|study-setup-title/);
  assert.doesNotMatch(studyCss, /Build your study session|study-session-setup|study-setup-title/);
  assert.doesNotMatch(app, /study-session-setup|study-setup|topic-dropdown-container|setupMcqSelector/);
});
