/**
 * Recompute TypeScript migration baseline and trusted output allowlists from
 * the current tree and emitting TypeScript project configurations.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const JS = new Set([".js", ".cjs", ".mjs"]);
const TS = new Set([".ts", ".cts", ".mts"]);

function walk(directory: string): string[] {
  const abs = path.join(ROOT, directory);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap(entry => {
    const rel = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? walk(rel) : [rel];
  }).sort();
}
const ext = (file: string): string => path.posix.extname(file);
const isJs = (file: string): boolean => JS.has(ext(file));
const isTs = (file: string): boolean => TS.has(ext(file));
const siblingExt: Record<string, string> = { ".js": ".ts", ".cjs": ".cts", ".mjs": ".mts" };
const sibling = (file: string): string | null => {
  const e = ext(file);
  return siblingExt[e] ? file.slice(0, -e.length) + siblingExt[e]! : null;
};
const count = (files: readonly string[], predicate: (file: string) => boolean): number => files.filter(predicate).length;

const manifestPath = path.join(ROOT, "scripts/typescript-migration-baseline.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const generatedManifestOutputs = new Set<string>(manifest.excluded.generatedManifestOutputs);
const vendoredPrefixes: string[] = manifest.excluded.vendoredPrefixes;

const srcFiles = walk("src");
const srcJs = srcFiles.filter(isJs);
const srcTs = srcFiles.filter(isTs);
const srcTsSet = new Set(srcTs);
const srcVendored = srcJs.filter(file => vendoredPrefixes.some(prefix => file.startsWith(prefix)));
const srcLegacy = srcJs.filter(file => !srcTsSet.has(sibling(file) ?? "") &&
  !generatedManifestOutputs.has(file) && !vendoredPrefixes.some(prefix => file.startsWith(prefix))).sort();

const rootFiles = fs.readdirSync(ROOT, { withFileTypes: true }).filter(e => e.isFile()).map(e => e.name).sort();
const rootJs = rootFiles.filter(isJs);
const rootTs = rootFiles.filter(isTs);
const githubScripts = walk(".github/scripts");
const scripts = walk("scripts");
const bombadil = walk("bombadil");
const testFiles = walk("test");
const typeFiles = walk("types");
const outsideJs = [...rootJs, ...githubScripts.filter(isJs), ...scripts.filter(isJs), ...bombadil.filter(isJs), ...testFiles.filter(isJs)].sort();
const outsideTs = [...rootTs, ...githubScripts.filter(isTs), ...scripts.filter(isTs), ...bombadil.filter(isTs), ...testFiles.filter(isTs), ...typeFiles.filter(isTs)].sort();
const outsideTsSet = new Set(outsideTs);
const outsideLegacy = outsideJs.filter(file => !outsideTsSet.has(sibling(file) ?? "")).sort();
const byExt = (files: readonly string[]): Record<string, number> => Object.fromEntries([...JS].map(e => [e, count(files, f => ext(f) === e)]));

const nonEmitting = manifest.excluded.nonEmittingTypeSources as string[];
const actualCounts = {
  applicationJavaScript: srcJs.length,
  typescriptFiles: srcTs.length,
  runtimeTypeScriptImplementations: count(srcTs, file => !file.endsWith(".d.ts")) - nonEmitting.length,
  typeOnlySourceModules: nonEmitting.length,
  declarationFiles: count(srcTs, file => file.endsWith(".d.ts")),
  pairedJavaScript: srcJs.length - srcLegacy.length - srcVendored.length - generatedManifestOutputs.size,
  legacyUnpairedJavaScript: srcLegacy.length,
  vendoredJavaScript: srcVendored.length,
  generatedManifestOutputs: generatedManifestOutputs.size,
  rootJavaScriptSources: rootJs.length,
  rootTypeScriptSources: rootTs.length,
  githubScriptJavaScriptSources: count(githubScripts, isJs),
  githubScriptTypeScriptSources: count(githubScripts, isTs),
  scriptJavaScriptSources: count(scripts, isJs),
  scriptTypeScriptSources: count(scripts, isTs),
  bombadilJavaScriptSources: count(bombadil, isJs),
  bombadilTypeScriptSources: count(bombadil, isTs),
  testJavaScriptSources: count(testFiles, isJs),
  testTypeScriptSources: count(testFiles, isTs),
  typeSupportTypeScriptSources: count(typeFiles, isTs),
  outsideSrcJavaScriptSources: outsideJs.length,
  outsideSrcTypeScriptSources: outsideTs.length,
  wholeRepositoryJavaScriptSources: srcJs.length + outsideJs.length,
  wholeRepositoryTypeScriptSources: srcTs.length + outsideTs.length,
  firstPartyJavaScriptSources: srcJs.length - srcVendored.length - generatedManifestOutputs.size + outsideJs.length,
  firstPartyUnpairedJavaScriptSources: srcLegacy.length + outsideLegacy.length,
  outsideSrcJavaScriptByExtension: byExt(outsideJs),
  wholeRepositoryJavaScriptByExtension: byExt([...srcJs, ...outsideJs]),
  scriptJavaScriptByExtension: byExt(scripts)
};
manifest.counts = actualCounts;
manifest.legacyUnpairedSources = srcLegacy;
manifest.legacyUnpairedOutsideSrcSources = outsideLegacy;
manifest.outsideTypeScriptSources = outsideTs;
manifest.baselineLabel = "TypeScript-only sources across src/, scripts/, and test/ with generated JavaScript outputs";
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

const projectPaths = ["tsconfig.physical-domain.json", "tsconfig.study.json", "tsconfig.derivation.json", "tsconfig.mcq.json"];
const emittedOutputs = new Set<string>();
for (const relativeConfig of projectPaths) {
  const configPath = path.join(ROOT, relativeConfig);
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT, undefined, configPath);
  for (const fileName of parsed.fileNames) {
    const sourcePath = path.relative(ROOT, fileName).split(path.sep).join("/");
    const isRoot = sourcePath === "app.ts";
    if (!isRoot && (!sourcePath.startsWith("src/") || !sourcePath.endsWith(".ts") || sourcePath.endsWith(".d.ts"))) continue;
    for (const outputFile of ts.getOutputFileNames(parsed, fileName, false)) {
      const outputPath = path.relative(ROOT, outputFile).split(path.sep).join("/");
      if (outputPath === "app.js" || (outputPath.startsWith("src/") && outputPath.endsWith(".js"))) emittedOutputs.add(outputPath);
    }
  }
}
const tasksPath = path.join(ROOT, "scripts/agent-workspace/tasks.json");
const tasks = JSON.parse(fs.readFileSync(tasksPath, "utf8"));
const sortedOutputs = [...new Set([
  ...emittedOutputs,
  "app.js",
  ...srcTs.filter(file => !file.endsWith(".d.ts")).map(file => file.slice(0, -3) + ".js"),
  "src/mcq/index.js",
  "src/topics/index.js"
])].sort();
for (const profileName of ["typescript-focused", "full-verification"]) {
  tasks.tasks[profileName].outputPaths = [...sortedOutputs];
}
fs.writeFileSync(tasksPath, JSON.stringify(tasks, null, 2) + "\n");
console.log("counts", actualCounts);
console.log("legacy src", srcLegacy.length, "legacy outside", outsideLegacy.length, "emitted outputs", sortedOutputs.length);
