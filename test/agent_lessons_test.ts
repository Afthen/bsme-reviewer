import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REQUIRED_FIELDS = ["Date", "Area", "Order or process issue", "Repetition", "Fix", "Status"];

test("agent lessons log keeps required fields and stays one canonical file", () => {
  const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");
  const lessonFiles = fs.readdirSync(docsDir).filter((name) => /agent-lessons/i.test(name));
  assert.deepEqual(lessonFiles, ["agent-lessons.md"], "docs/ must contain exactly one agent lessons file");

  const text = fs.readFileSync(path.join(docsDir, "agent-lessons.md"), "utf8");
  const entries = text.split(/^## /m).slice(1);
  assert.ok(entries.length > 0, "agent lessons log must contain at least one entry");

  for (const entry of entries) {
    for (const field of REQUIRED_FIELDS) {
      const pattern = new RegExp(`^- ${field}:`, "m");
      assert.match(entry, pattern, `entry is missing required field ${field}:\\n${entry.trim()}`);
    }
  }

  const agents = fs.readFileSync(path.resolve(docsDir, "..", "AGENTS.md"), "utf8");
  assert.match(agents, /agent-lessons\.md/, "AGENTS.md must link to docs/agent-lessons.md");

  const index = fs.readFileSync(path.join(docsDir, "documentation-index.md"), "utf8");
  assert.match(index, /agent-lessons\.md/, "docs/documentation-index.md must link to docs/agent-lessons.md");
});
