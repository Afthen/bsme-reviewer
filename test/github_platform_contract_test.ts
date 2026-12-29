import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (path: string): string => fs.readFileSync(new URL(path, import.meta.url), "utf8");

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
  assert.match(css, /width:\s*360px/);
  assert.match(css, /width:\s*min\(360px,\s*calc\(100vw - 24px\)\)/);
  assert.match(css, /overflow-wrap:\s*break-word/);
  assert.match(css, /white-space:\s*normal/);
  assert.match(css, /top:\s*56px/);
  assert.match(css, /border-radius:\s*0 8px 8px 0/);
  assert.match(css, /\.workspace > aside\.open\s*\{\s*transform:\s*translateX\(0\)/);
});

test("Activity types use an accessible descriptive checkbox list with independent multi-select state", () => {
  const css = read("../styles/github.css");
  const selector = read("../src/ui/study/study_activity_selector.js");
  const studyCss = read("../styles/study.css");
  assert.match(selector, /setAttribute\("role", "checkbox"\)/);
  assert.match(selector, /setAttribute\("aria-checked"/);
  assert.match(selector, /setAttribute\("aria-describedby"/);
  assert.match(selector, /study-mode-choice-detail/);
  assert.match(selector, /STUDY_ACTIVITY_DEFINITIONS/);
  assert.doesNotMatch(selector, /aria-pressed/);
  assert.doesNotMatch(studyCss, /study-topic-tags|study-topic-tag/);
  assert.match(css, /\.study-modes-list\s*\{[\s\S]*?display:\s*grid[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(css, /\.study-mode-choice\s*\{[\s\S]*?width:\s*100%[\s\S]*?white-space:\s*normal[\s\S]*?border-radius:\s*8px/);
  assert.match(css, /\.study-mode-choice-detail\s*\{[\s\S]*?font-size:\s*12px[\s\S]*?white-space:\s*normal/);
  assert.match(css, /\.study-mode-choice\.is-selected \.study-mode-choice-check-icon/);
  assert.match(selector, /createOcticon\("check"/);
  assert.match(css, /\.study-mode-choice-check-icon/);
  assert.match(css, /#study-activity-selector\.study-topic-selector[^}]*padding:\s*0\.9rem/);
  assert.doesNotMatch(css, /\.topic-mastery-disclosure::before/);
  assert.doesNotMatch(css, /content:\s*["'](?:✓|◐|☰|✕|▸|▾)["']/);
  assert.doesNotMatch(selector, /[✓◐☰✕▸▾]/);
});
test("the unified launcher has one session CTA, a session question quota, and no global theme toggle", () => {
  const css = read("../styles/github.css");
  const app = read("../app.js");
  const html = read("../index.html");
  const launcher = read("../src/ui/study/study_launcher_view.js");
  const studyCss = read("../styles/study.css");
  assert.match(html, /styles\/github\.css/);
  assert.doesNotMatch(html, /styles\/ios\.css/);
  assert.match(launcher, /Start Study session/);
  assert.match(launcher, /Questions per session/);
  assert.match(launcher, /questionQuota:/);
  assert.doesNotMatch(launcher, /Start " \+ activity\.title/);
  assert.doesNotMatch(html, /id="theme-toggle"/);
  assert.doesNotMatch(css, /\.theme-toggle/);
  assert.match(html, /class="primer-navlist-icon"/);
  assert.match(css, /\.primer-navlist-icon\s*\{/);
  assert.match(css, /#view-problem #p-statement\s*\{[\s\S]*font-size:\s*1rem/);
  assert.match(css, /#view-problem \.problem-header > #p-title\s*\{/);
  assert.doesNotMatch(css, /Build your study session|study-session-setup|study-setup-title/);
  assert.doesNotMatch(studyCss, /Build your study session|study-session-setup|study-setup-title/);
  assert.doesNotMatch(app, /study-session-setup|study-setup|topic-dropdown-container|setupMcqSelector/);
  assert.equal(fs.existsSync(new URL("../styles/ios.css", import.meta.url)), false);
  assert.doesNotMatch(read("../src/ui/theme_controller.js"), /iOS/);
  assert.doesNotMatch(read("../test/theme_controller_test.js"), /iOS/);
});

test("Primer navigation uses native PageHeader, NavList, Breadcrumbs, TreeView, and UnderlineNav semantics", () => {
  const html = read("../index.html");
  const launcher = read("../src/ui/study/study_launcher_view.js");
  const tree = read("../src/ui/topic/topic_mastery_tree.js");
  const mcq = read("../src/ui/mcq/mcq_setup_view.js");
  const icons = read("../src/ui/octicons.js");
  const css = read("../styles/github.css");
  assert.match(html, /class="primer-navlist"/);
  assert.match(html, /data-octicon="three-bars"/);
  assert.match(launcher, /primer-page-header/);
  assert.match(launcher, /primer-breadcrumbs/);
  assert.match(tree, /setAttribute\("role", "tree"\)/);
  assert.match(tree, /setAttribute\("role", "treeitem"\)/);
  assert.match(tree, /event\.key === "ArrowRight"/);
  assert.match(mcq, /setAttribute\("role", "tablist"\)/);
  assert.match(mcq, /setAttribute\("role", "tab"\)/);
  assert.match(icons, /primer\/octicons/);
  assert.match(css, /\.octicon\s*\{/);
});
