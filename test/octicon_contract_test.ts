import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../src/ui/octicons.js";

const ROOT = process.cwd();

function iconNamesInFile(filePath: string): string[] {
  const text = fs.readFileSync(filePath, "utf8");
  const matches = [...text.matchAll(/data-octicon="([^"]+)"/g)];
  return matches.map((match) => match[1]);
}

function htmlFiles(root: string): string[] {
  const result: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      result.push(...htmlFiles(fullPath));
    } else if (entry.name.endsWith(".html")) {
      result.push(fullPath);
    }
  }
  return result;
}

test("every data-octicon name exists in the local icon set", () => {
  const files = htmlFiles(ROOT);
  const missing: string[] = [];
  for (const file of files) {
    for (const name of iconNamesInFile(file)) {
      if (!(name in PATHS)) {
        missing.push(`${path.relative(ROOT, file)}: ${name}`);
      }
    }
  }
  assert.deepEqual(missing, [], `Unknown octicon names: ${missing.join(", ")}`);
});

test("octicon contract detects an unknown icon name", () => {
  assert.equal("definitely-not-an-icon" in PATHS, false);
});