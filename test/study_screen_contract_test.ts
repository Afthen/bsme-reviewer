import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("study screen has problem, answer support, skip control, and accessible feedback", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const id of [
    "study-feedback",
    "btn-hint",
    "btn-worked-example",
    "btn-retry-similar",
    "self-explanation-input",
    "btn-generate-next",
    "btn-skip-problem",
    "problem-skip-hint",
    "study-skip-status"
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /id="study-feedback"[^>]*role="status"/);
  assert.match(html, /id="study-feedback"[^>]*aria-live="polite"/);
  assert.match(html, /id="study-skip-status"[^>]*role="status"/);
  assert.match(html, /id="study-skip-status"[^>]*aria-live="polite"/);
  assert.match(html, /id="btn-skip-problem"[^>]*aria-label="Skip this problem without credit and move to the next"/);
  assert.match(html, /id="btn-skip-problem"[^>]*aria-keyshortcuts="Alt\+S"/);
  assert.match(html, /Shortcut: Alt\+S/);
});
