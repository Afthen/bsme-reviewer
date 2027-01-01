import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");

// Assert that docs/ holds no separate agent lessons file — AGENTS.md is the one home.
const lessonFiles = fs.readdirSync(docsDir).filter((name) => /agent-lessons/i.test(name));
assert.deepEqual(lessonFiles, [], "docs/ must not contain a separate agent lessons file; rules live in AGENTS.md");

// Assert that AGENTS.md holds the rules section.
const agents = fs.readFileSync(path.resolve(docsDir, "..", "AGENTS.md"), "utf8");
assert.match(agents, /Working rules learned from real turns/, "AGENTS.md must contain the 'Working rules learned from real turns' section");
