/**
 * Architecture regression checks: protect ownership boundaries and prevent
 * known orchestration God files from growing while they are being decomposed.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = path => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const lineCount = source => source.split("\n").length;

test("topic taxonomy has one builder and application owns selection commits", () => {
  const tree = read("../src/ui/topic_mastery_tree.js");
  const app = read("../app.js");
  const dropdown = read("../src/ui/tree_dropdown.js");
  assert.equal((tree.match(/function buildTopicMasteryTree\(/g) || []).length, 1);
  assert.equal((app.match(/function setupTreeDropdown\(/g) || []).length, 0);
  assert.match(app, /import \{ setupTreeDropdown \} from "\.\/src\/ui\/tree_dropdown\.js"/);
  assert.match(dropdown, /export function setupTreeDropdown\(/);
  assert.match(tree, /onSelectionChange\?\.\(ids\)/);
  assert.doesNotMatch(tree, /renderTopicMasteryTree\(container, \{ \.\.\.options, selectedTopicIds: ids \}\)/);
});

test("mastery summaries use a single post-order projection", () => {
  const tree = read("../src/ui/topic_mastery_tree.js");
  assert.match(tree, /export function summarizeTopicMasteryTree\(/);
  assert.match(tree, /const summaries = summarizeTopicMasteryTree\(tree, getMastery\)/);
  assert.match(tree, /summaries\.get\(node\.id\)/);
  assert.doesNotMatch(tree, /function summarizeNode\(/);
});

test("application orchestration stays within its active line budget", () => {
  const app = read("../app.js");
  assert.ok(lineCount(app) <= 575,
    `app.js grew to ${lineCount(app)} lines; extract a cohesive responsibility before adding more orchestration`);
});
