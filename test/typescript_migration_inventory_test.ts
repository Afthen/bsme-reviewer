import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "scripts/typescript-migration-baseline.json"),
  "utf8"
));
const JAVASCRIPT_EXTENSIONS = new Set([".js", ".cjs", ".mjs"]);
const TYPESCRIPT_EXTENSIONS = new Set([".ts", ".cts", ".mts"]);
const TYPESCRIPT_SIBLING_EXTENSIONS: Record<string, string> = {
  ".js": ".ts",
  ".cjs": ".cts",
  ".mjs": ".mts"
};

function walk(directory: string): string[] {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? walk(relative) : [relative];
  }).sort();
}

function rootFiles(): string[] {
  return fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.name)
    .sort();
}

function extension(file: string): string {
  return path.posix.extname(file);
}

function isJavaScript(file: string): boolean {
  return JAVASCRIPT_EXTENSIONS.has(extension(file));
}

function isTypeScript(file: string): boolean {
  return TYPESCRIPT_EXTENSIONS.has(extension(file));
}

function typescriptSibling(file: string): string | null {
  const sourceExtension = extension(file);
  const targetExtension = TYPESCRIPT_SIBLING_EXTENSIONS[sourceExtension];
  return targetExtension
    ? file.slice(0, -sourceExtension.length) + targetExtension
    : null;
}

function count<T>(files: T[], predicate: (file: T) => boolean): number {
  return files.filter(predicate).length;
}

const srcFiles = walk("src");
const srcJavaScript = srcFiles.filter(isJavaScript);
const srcTypeScript = srcFiles.filter(isTypeScript);
const srcTypeScriptSet = new Set(srcTypeScript);
const generatedManifestOutputs = new Set(manifest.excluded.generatedManifestOutputs);
const vendoredPrefixes: string[] = manifest.excluded.vendoredPrefixes;
const srcVendored = srcJavaScript.filter(file =>
  vendoredPrefixes.some(prefix => file.startsWith(prefix))
);
const srcLegacy = srcJavaScript.filter(file => {
  const sibling = typescriptSibling(file);
  return (sibling === null || !srcTypeScriptSet.has(sibling))
    && !generatedManifestOutputs.has(file)
    && !vendoredPrefixes.some(prefix => file.startsWith(prefix));
}).sort();

const ROOT_STATIC_EXCEPTIONS = new Set(["sw.js"]);
const rootJavaScript = rootFiles().filter(isJavaScript).filter(file => !ROOT_STATIC_EXCEPTIONS.has(file));
const rootTypeScript = rootFiles().filter(isTypeScript);
const githubScripts = walk(".github/scripts");
const scripts = walk("scripts");
const bombadilFiles = walk("bombadil");
const testFiles = walk("test");
const typeFiles = walk("types");
const outsideJavaScript = [
  ...rootJavaScript,
  ...githubScripts.filter(isJavaScript),
  ...scripts.filter(isJavaScript),
  ...bombadilFiles.filter(isJavaScript),
  ...testFiles.filter(isJavaScript)
].sort();
const outsideTypeScript = [
  ...rootTypeScript,
  ...githubScripts.filter(isTypeScript),
  ...scripts.filter(isTypeScript),
  ...bombadilFiles.filter(isTypeScript),
  ...testFiles.filter(isTypeScript),
  ...typeFiles.filter(isTypeScript)
].sort();
const outsideTypeScriptSet = new Set(outsideTypeScript);
const outsideLegacy = outsideJavaScript.filter(file => {
  const sibling = typescriptSibling(file);
  return sibling === null || !outsideTypeScriptSet.has(sibling);
}).sort();

const actualCounts = {
  applicationJavaScript: srcJavaScript.length,
  typescriptFiles: srcTypeScript.length,
  runtimeTypeScriptImplementations: count(srcTypeScript, file => !file.endsWith(".d.ts")) -
    manifest.excluded.nonEmittingTypeSources.length,
  typeOnlySourceModules: manifest.excluded.nonEmittingTypeSources.length,
  declarationFiles: count(srcTypeScript, file => file.endsWith(".d.ts")),
  pairedJavaScript: srcJavaScript.length - srcLegacy.length - srcVendored.length -
    generatedManifestOutputs.size,
  legacyUnpairedJavaScript: srcLegacy.length,
  vendoredJavaScript: srcVendored.length,
  generatedManifestOutputs: generatedManifestOutputs.size,
  rootJavaScriptSources: rootJavaScript.length,
  rootTypeScriptSources: rootTypeScript.length,
  githubScriptJavaScriptSources: count(githubScripts, isJavaScript),
  githubScriptTypeScriptSources: count(githubScripts, isTypeScript),
  scriptJavaScriptSources: count(scripts, isJavaScript),
  scriptTypeScriptSources: count(scripts, isTypeScript),
  bombadilJavaScriptSources: count(bombadilFiles, isJavaScript),
  bombadilTypeScriptSources: count(bombadilFiles, isTypeScript),
  testJavaScriptSources: count(testFiles, isJavaScript),
  testTypeScriptSources: count(testFiles, isTypeScript),
  typeSupportTypeScriptSources: count(typeFiles, isTypeScript),
  outsideSrcJavaScriptSources: outsideJavaScript.length,
  outsideSrcTypeScriptSources: outsideTypeScript.length,
  wholeRepositoryJavaScriptSources: srcJavaScript.length + outsideJavaScript.length,
  wholeRepositoryTypeScriptSources: srcTypeScript.length + outsideTypeScript.length,
  firstPartyJavaScriptSources: srcJavaScript.length - srcVendored.length -
    generatedManifestOutputs.size + outsideJavaScript.length,
  firstPartyUnpairedJavaScriptSources: srcLegacy.length + outsideLegacy.length
,
  outsideSrcJavaScriptByExtension: Object.fromEntries([...JAVASCRIPT_EXTENSIONS].map(ext => [ext, count(outsideJavaScript, file => extension(file) === ext)])),
  wholeRepositoryJavaScriptByExtension: Object.fromEntries([...JAVASCRIPT_EXTENSIONS].map(ext => [ext, count([...srcJavaScript, ...outsideJavaScript], file => extension(file) === ext)])),
  scriptJavaScriptByExtension: Object.fromEntries([...JAVASCRIPT_EXTENSIONS].map(ext => [ext, count(scripts, file => extension(file) === ext)]))};

test("src JavaScript and TypeScript counts match the compiler-output baseline", () => {
  assert.equal(manifest.schemaVersion, 2);
  const countedKeys: (keyof typeof actualCounts)[] = [
    "applicationJavaScript",
    "typescriptFiles",
    "runtimeTypeScriptImplementations",
    "typeOnlySourceModules",
    "declarationFiles",
    "pairedJavaScript",
    "legacyUnpairedJavaScript",
    "vendoredJavaScript",
    "generatedManifestOutputs"
  ];
  for (const key of countedKeys) {
    if (typeof actualCounts[key] === "object") {
      assert.deepEqual(actualCounts[key], manifest.counts[key], key);
    } else {
      assert.ok(actualCounts[key] <= manifest.counts[key], key);
    }
  }
  const srcLegacyBaseline = new Set(manifest.legacyUnpairedSources);
  for (const file of srcLegacy) {
    assert.ok(srcLegacyBaseline.has(file), "unlisted hand-written JavaScript in src: " + file);
  }
});

test("root, repository tooling, and test-support JavaScript are explicitly inventoried", () => {
  assert.deepEqual(rootJavaScript, ["app.js"]);
  const legacyBaseline = new Set(manifest.legacyUnpairedOutsideSrcSources);
  for (const file of outsideLegacy) {
    assert.ok(legacyBaseline.has(file), "unlisted hand-written JavaScript: " + file);
  }
  assert.deepEqual(outsideTypeScript, manifest.outsideTypeScriptSources);
  const countedKeys: (keyof typeof actualCounts)[] = [
    "rootJavaScriptSources",
    "rootTypeScriptSources",
    "githubScriptJavaScriptSources",
    "githubScriptTypeScriptSources",
    "scriptJavaScriptSources",
    "scriptTypeScriptSources",
    "bombadilJavaScriptSources",
    "bombadilTypeScriptSources",
    "testJavaScriptSources",
    "testTypeScriptSources",
    "typeSupportTypeScriptSources",
    "outsideSrcJavaScriptSources",
    "outsideSrcTypeScriptSources",
    "wholeRepositoryJavaScriptSources",
    "wholeRepositoryTypeScriptSources",
    "firstPartyJavaScriptSources",
    "firstPartyUnpairedJavaScriptSources",
    "outsideSrcJavaScriptByExtension",
    "wholeRepositoryJavaScriptByExtension",
    "scriptJavaScriptByExtension"
  ];
  for (const key of countedKeys) {
    if (typeof actualCounts[key] === "object") {
      assert.deepEqual(actualCounts[key], manifest.counts[key], key);
    } else {
      assert.ok(actualCounts[key] <= manifest.counts[key], key);
    }
  }
});

test("every emitting src TypeScript implementation has its deterministic JavaScript sibling", () => {
  const nonEmitting = new Set(manifest.excluded.nonEmittingTypeSources);
  const runtimeSources = srcTypeScript.filter(file =>
    !file.endsWith(".d.ts") && !nonEmitting.has(file)
  );
  for (const source of runtimeSources) {
    const output = source.slice(0, -3) + ".js";
    assert.ok(fs.existsSync(path.join(ROOT, output)), output + " must exist");
  }
  assert.equal(runtimeSources.length, manifest.counts.runtimeTypeScriptImplementations);
});

test("the root browser entrypoint remains JavaScript with a paired TypeScript source", () => {
  assert.deepEqual(rootJavaScript, ["app.js"]);
  assert.deepEqual(rootTypeScript, ["app.ts"]);
  assert.ok(!outsideLegacy.includes("app.js"));
  assert.equal(manifest.counts.rootJavaScriptSources, 1);
  assert.equal(manifest.counts.rootTypeScriptSources, 1);
});
