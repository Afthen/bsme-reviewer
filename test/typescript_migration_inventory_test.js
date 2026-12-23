import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(root, "scripts/typescript-migration-baseline.json"), "utf8"));

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(absolute));
    else if (entry.isFile()) files.push(path.relative(root, absolute).split(path.sep).join("/"));
  }
  return files;
}

test("strict TypeScript migration never silently adds another handwritten browser JavaScript source", () => {
  const sourceFiles = walk(path.join(root, "src"));
  const javascript = sourceFiles.filter(file => file.endsWith(".js"));
  const allTypeScript = sourceFiles.filter(file => file.endsWith(".ts"));
  const declarationFiles = allTypeScript.filter(file => file.endsWith(".d.ts"));
  const typeOnly = new Set(manifest.excluded.nonEmittingTypeSources);
  const runtimeTypeScript = allTypeScript.filter(file => !file.endsWith(".d.ts") && !typeOnly.has(file));
  const typescriptSet = new Set(allTypeScript);
  const generated = new Set(manifest.excluded.generatedManifestOutputs);
  const vendored = manifest.excluded.vendoredPrefixes;
  const legacy = javascript
    .filter(file => !typescriptSet.has(file.slice(0, -3) + ".ts"))
    .filter(file => !generated.has(file))
    .filter(file => !vendored.some(prefix => file.startsWith(prefix)))
    .sort();
  assert.deepEqual(legacy, manifest.legacyUnpairedSources,
    "New unpaired JS or migrated legacy JS changed the explicit migration baseline; update the inventory with the same change.");
  assert.equal(javascript.length, manifest.counts.applicationJavaScript);
  assert.equal(allTypeScript.length, manifest.counts.typescriptFiles);
  assert.equal(runtimeTypeScript.length, manifest.counts.runtimeTypeScriptImplementations);
  assert.equal(declarationFiles.length, manifest.counts.declarationFiles);
  assert.equal(typeOnly.size, manifest.counts.typeOnlySourceModules);
  assert.equal(javascript.length - legacy.length - manifest.counts.vendoredJavaScript - generated.size, manifest.counts.pairedJavaScript);
  for (const output of manifest.excluded.generatedManifestOutputs) assert.ok(javascript.includes(output));
});

test("every runtime TypeScript implementation emits a committed browser JavaScript sibling", () => {
  const sourceFiles = walk(path.join(root, "src"));
  const javascript = new Set(sourceFiles.filter(file => file.endsWith(".js")));
  const typeOnly = new Set(manifest.excluded.nonEmittingTypeSources);
  const typescript = sourceFiles.filter(file => file.endsWith(".ts") && !file.endsWith(".d.ts") && !typeOnly.has(file));
  const missing = typescript.filter(file => !javascript.has(file.slice(0, -3) + ".js"));
  assert.deepEqual(missing, [], "TypeScript implementations must emit deterministic browser ES modules.");
});
