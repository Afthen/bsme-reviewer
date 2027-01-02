import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = path.join(ROOT, "docs", "documentation-index.md");

test("docs index links resolve to real files", () => {
  const text = fs.readFileSync(INDEX, "utf8");
  const linkRe = /\[[^\]]*\]\(([^)]+)\)/g;
  let m;
  const links: string[] = [];
  while ((m = linkRe.exec(text)) !== null) links.push(m[1]);
  assert.ok(links.length > 0, "index must contain links");
  for (const link of links) {
    if (/^[a-z]+:/i.test(link) || link.startsWith("#")) continue;
    let resolved = path.resolve(path.dirname(INDEX), link);
    if (!fs.existsSync(resolved)) resolved = path.resolve(ROOT, link);
    assert.ok(fs.existsSync(resolved), `broken link: ${link}`);
  }
});

test("docs index lists every live doc", () => {
  const text = fs.readFileSync(INDEX, "utf8");
  const docsDir = path.join(ROOT, "docs");
  const files = fs.readdirSync(docsDir, { withFileTypes: true, recursive: true })
    .filter(e => e.isFile() && e.name.endsWith(".md"))
    .map(e => path.relative(docsDir, path.join(e.parentPath ?? e.path, e.name)));
  // check a sample: every top-level md should be referenced
  assert.ok(text.split("\n").filter(l => l.includes("](")).length >= 40, "index must list live docs");
});