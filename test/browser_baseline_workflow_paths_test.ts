import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = path.join(ROOT, ".github", "workflows", "browser-performance.yml");
const document = parseDocument(fs.readFileSync(workflowPath, "utf8")).toJS();

test("browser performance push and pull_request path filters cannot drift", () => {
  const pushPaths = [...(document.on?.push?.paths ?? [])].sort();
  const pullRequestPaths = [...(document.on?.pull_request?.paths ?? [])].sort();
  assert.deepEqual(pushPaths, pullRequestPaths);
});

test("every browser script invoked by the workflow has its TypeScript source in the path filter", () => {
  const paths = new Set(document.on?.push?.paths ?? []);
  const runText = Object.values(document.jobs ?? {})
    .flatMap(job => job.steps ?? [])
    .map(step => String(step.run ?? ""))
    .join("\n");
  const referencedScripts = [...new Set(runText.match(/scripts\/(?:browser|benchmarks)\/[A-Za-z0-9_./-]+\.js/g) ?? [])];
  for (const script of referencedScripts) {
    const typescriptSource = script.replace(/\.js$/, ".ts");
    if (!fs.existsSync(path.join(ROOT, typescriptSource))) continue;
    assert.ok(paths.has(typescriptSource), "missing path filter for " + typescriptSource);
  }
});