import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function walk(directory: string, extension: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(directory)) return results;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      results.push(...walk(absolute, extension));
      continue;
    }
    if (path.extname(entry.name) === extension) results.push(absolute);
  }
  return results;
}

const importSpecifierPattern = /(?:from|import)\s*\(?["']([^"']+)["']\)?/g;

test("built HTML import maps do not use root-absolute module paths", () => {
  const htmlFiles = walk(ROOT, ".html");
  for (const file of htmlFiles) {
    const source = fs.readFileSync(file, "utf8");
    const match = source.match(/<script\s+type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!match) continue;
    let parsed: { imports?: Record<string, string> };
    try {
      parsed = JSON.parse(match[1]!);
    } catch {
      throw new Error(`Invalid import map in ${path.relative(ROOT, file)}`);
    }
    for (const [key, value] of Object.entries(parsed.imports ?? {})) {
      assert.ok(
        !value.startsWith("/"),
        `Import map ${key} in ${path.relative(ROOT, file)} resolves outside the site base: ${value}`
      );
    }
  }
});

test("built and emitted module imports do not start with /", () => {
  const files = [
    path.join(ROOT, "app.js"),
    ...walk(path.join(ROOT, "src"), ".js"),
    ...walk(path.join(ROOT, "scripts"), ".js")
  ];
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(importSpecifierPattern)) {
      const specifier = match[1]!;
      assert.ok(
        !specifier.startsWith("/"),
        `Root-absolute module path in ${path.relative(ROOT, file)}: ${specifier}`
      );
    }
  }
});

test("built index.html app entry is relative to the page", () => {
  const source = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const match = source.match(/<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/i);
  assert.ok(match, "module entry point not found");
  assert.ok(!match[1]!.startsWith("/"), `App entry is root-absolute: ${match[1]}`);
});
