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
const TYPESCRIPT_SIBLING_EXTENSIONS = {
  ".js": ".ts",
  ".cjs": ".cts",
  ".mjs": ".mts"
};

function walk(directory) {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? walk(relative) : [relative];
  }).sort();
}

function rootFiles() {
  return fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.name)
    .sort();
}

function extension(file) {
  return path.posix.extname(file);
}

function isJavaScript(file) {
  return JAVASCRIPT_EXTENSIONS.has(extension(file));
}

function isTypeScript(file) {
  return TYPESCRIPT_EXTENSIONS.has(extension(file));
}

function typescriptSibling(file) {
  const sourceExtension = extension(file);
  const targetExtension = TYPESCRIPT_SIBLING_EXTENSIONS[sourceExtension];
  return targetExtension
    ? file.slice(0, -sourceExtension.length) + targetExtension
    : null;
}

function count(files, predicate) {
  return files.filter(predicate).length;
}

const srcFiles = walk("src");
const srcJavaScript = srcFiles.filter(isJavaScript);
const srcTypeScript = srcFiles.filter(isTypeScript);
const srcTypeScriptSet = new Set(srcTypeScript);
const generatedManifestOutputs = new Set(manifest.excluded.generatedManifestOutputs);
const vendoredPrefixes = manifest.excluded.vendoredPrefixes;
const srcVendored = srcJavaScript.filter(file =>
  vendoredPrefixes.some(prefix => file.startsWith(prefix))
);
const srcLegacy = srcJavaScript.filter(file =>
  !srcTypeScriptSet.has(typescriptSibling(file)) &&
  !generatedManifestOutputs.has(file) &&
  !vendoredPrefixes.some(prefix => file.startsWith(prefix))
).sort();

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
const outsideLegacy = outsideJavaScript.filter(file =>
  !outsideTypeScriptSet.has(typescriptSibling(file))
).sort();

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

test("src JavaScript and TypeScript counts stay within the compiler-output baseline", () => {
  assert.equal(manifest.schemaVersion, 2);
  for (const key of [
    "applicationJavaScript",
    "typescriptFiles",
    "runtimeTypeScriptImplementations",
    "typeOnlySourceModules",
    "declarationFiles",
    "pairedJavaScript",
    "legacyUnpairedJavaScript",
    "vendoredJavaScript",
    "generatedManifestOutputs"
  ] as const) assert.ok(actualCounts[key] <= manifest.counts[key], `${key}: ${actualCounts[key]} exceeds baseline ${manifest.counts[key]}`);
  assert.deepEqual(srcLegacy, manifest.legacyUnpairedSources);
});

test("root, repository tooling, and test-support JavaScript are explicitly inventoried", () => {
  assert.deepEqual(rootJavaScript, ["app.js"]);
  const baselineOutsideLegacy = new Set(manifest.legacyUnpairedOutsideSrcSources);
  for (const file of outsideLegacy) assert.ok(baselineOutsideLegacy.has(file), "unexpected outside legacy JavaScript: " + file);
  const baselineOutsideTypeScript = new Set(manifest.outsideTypeScriptSources);
  for (const file of outsideTypeScript) assert.ok(baselineOutsideTypeScript.has(file), "unexpected outside TypeScript source: " + file);
  for (const key of [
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
  ] as const) {
    if (typeof actualCounts[key] === "object") {
      for (const [ext, value] of Object.entries(actualCounts[key])) {
        assert.ok(value <= manifest.counts[key][ext], `${key}.${ext}: ${value} exceeds baseline ${manifest.counts[key][ext]}`);
      }
    } else {
      assert.ok(actualCounts[key] <= manifest.counts[key], `${key}: ${actualCounts[key]} exceeds baseline ${manifest.counts[key]}`);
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
