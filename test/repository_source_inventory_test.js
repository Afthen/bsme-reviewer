import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildSourceImportGraph } from "../scripts/source_import_graph.mjs";

const ROOT = process.cwd();
const readJson = relativePath => JSON.parse(
  fs.readFileSync(path.join(ROOT, relativePath), "utf8")
);
const toRepoPath = absolutePath => path.relative(ROOT, absolutePath).split(path.sep).join("/");
const sorted = values => [...values].sort();

function collectJavaScriptFiles(directory, result = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })) {
    const relativePath = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) {
      collectJavaScriptFiles(relativePath, result);
    } else if (entry.isFile() && relativePath.endsWith(".js")) {
      result.push(relativePath);
    }
  }
  return result;
}

const inventory = readJson("docs/repository-source-inventory.json");
const migrationBaseline = readJson("scripts/typescript-migration-baseline.json");
const registrySource = fs.readFileSync(path.join(ROOT, "src/topics/index.js"), "utf8");
const listedPaths = inventory.files.map(entry => entry.path);
const currentSourceJavaScript = collectJavaScriptFiles("src").filter(relativePath =>
  !relativePath.startsWith("src/vendor/") &&
  relativePath !== "src/topics/index.js" &&
  relativePath !== "src/mcq/index.js"
);
const currentUnpairedSourceJavaScript = currentSourceJavaScript.filter(relativePath =>
  !fs.existsSync(path.join(ROOT, relativePath.replace(/\.js$/, ".ts")))
);
const loaderEntries = [...registrySource.matchAll(
  /"([^"]+)": \(\) => import\("([^"]+)"\)\.then\(m => m\.([A-Za-z_$][\w$]*)\)/g
)].map(([, id, specifier]) => ({
  id,
  path: path.posix.normalize(path.posix.join("src/topics", specifier))
}));
const listedLoaders = inventory.registeredTopicLoaders.map(entry => ({
  id: entry.id,
  path: entry.path
}));
const unpairedTopicEntryPoints = inventory.files.filter(entry =>
  entry.registryEntryPoint !== null
);

test("source inventory matches the current first-party unpaired src JavaScript set", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.files.length, 157);
  assert.equal(inventory.counts.missingAtAuditSha, 0);
  assert.deepEqual(sorted(listedPaths), sorted(migrationBaseline.legacyUnpairedSources));
  assert.deepEqual(sorted(listedPaths.filter(file => file.startsWith("src/"))), sorted(currentUnpairedSourceJavaScript));
  for (const entry of inventory.files) {
    assert.equal(fs.existsSync(path.join(ROOT, entry.path)), true, entry.path);
    assert.equal(entry.existsAtAuditSha, true, entry.path);
    assert.ok(entry.role && entry.role !== "other", entry.path);
  }
});

test("generated topic loader and direct legacy entrypoint inventory stay aligned", () => {
  assert.equal(loaderEntries.length, 66);
  assert.deepEqual(
    sorted(loaderEntries.map(entry => JSON.stringify(entry))),
    sorted(listedLoaders.map(entry => JSON.stringify(entry)))
  );
  assert.equal(inventory.counts.topicEntryPoints, loaderEntries.length);
  assert.equal(inventory.counts.unpairedTopicEntryPoints, 37);
  assert.equal(unpairedTopicEntryPoints.length, 37);
  for (const entry of unpairedTopicEntryPoints) {
    assert.ok(loaderEntries.some(loader =>
      loader.id === entry.registryEntryPoint && loader.path === entry.path
    ), entry.path);
  }
});

test("inventory bundle and role classifications remain internally consistent", () => {
  assert.equal(inventory.counts.total, inventory.files.length);
  assert.equal(inventory.counts.unclassifiedRoles, 0);
  const roleCounts = {};
  for (const entry of inventory.files) {
    roleCounts[entry.role] = (roleCounts[entry.role] || 0) + 1;
    if (entry.bundle !== null) {
      assert.equal(fs.existsSync(path.join(ROOT, entry.bundle, "index.js")), true, entry.bundle);
      assert.equal(entry.bundleHasRegistryEntryPoint, loaderEntries.some(loader =>
        loader.path === path.posix.join(entry.bundle, "index.js")
      ), entry.path);
    }
  }
  assert.deepEqual(roleCounts, inventory.counts.byRole);
});

const sourceGraph = buildSourceImportGraph(ROOT);

test("AST source graph classifies every unpaired JavaScript source and records runtime reachability", () => {
  assert.equal(sourceGraph.schemaVersion, 1);
  assert.deepEqual(sorted(sourceGraph.unpairedJavaScript.paths), sorted(currentUnpairedSourceJavaScript));
  assert.equal(sourceGraph.parseErrors.length, 0);
  assert.ok(sourceGraph.roots.includes("app.ts"));
  assert.ok(sourceGraph.runtimeReachable.includes("app.ts"));
  assert.ok(sourceGraph.edges.some(edge => edge.from === "app.ts" && edge.to === "src/topics/index.js" && edge.runtime));
  assert.ok(sourceGraph.runtimeReachable.includes("src/topics/index.js"));
  assert.deepEqual(sourceGraph.unpairedJavaScript.notReachableByLiteralGraph, ["src/ui/spatial_svg_atlas.js"]);
  assert.ok(sourceGraph.edges.some(edge =>
    edge.from === "src/topics/index.js" && edge.importKind === "dynamic-import" && edge.runtime
  ));
  assert.equal(sourceGraph.counts.unpairedJavaScriptSources, inventory.counts.total);
  const unresolvedLiteralImports = sourceGraph.unresolved.filter(edge =>
    edge.reason === "relative-or-alias-module-not-resolved" &&
    ["static-import", "re-export", "dynamic-import", "require"].includes(edge.importKind)
  );
  assert.deepEqual(unresolvedLiteralImports, []);
  for (const edge of sourceGraph.unresolved) {
    assert.ok(edge.from && edge.importKind && edge.reason);
  }
  console.log("[source-import-graph-summary] " + JSON.stringify(sourceGraph.counts));
  console.log("[source-import-graph-not-reachable] " + JSON.stringify(sourceGraph.unpairedJavaScript.notReachableByLiteralGraph));
  if (sourceGraph.unresolved.length) {
    console.log("[source-import-graph-unresolved] " + JSON.stringify(sourceGraph.unresolved));
  }
});
