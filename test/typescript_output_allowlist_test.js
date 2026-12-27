import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const sourceRoot = join(repositoryRoot, "src");
const taskConfig = JSON.parse(
  readFileSync(join(repositoryRoot, "scripts/agent-workspace/tasks.json"), "utf8")
);

function collectFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? collectFiles(path) : [path];
  });
}

// Vector3 is a staged core TypeScript source whose generated output is promoted through the governed sync workflow.
const futureOutputs = new Set(["app.js", "src/ui/problem_view.js", "src/core/vector3.js"]);
const runtimeSources = [...collectFiles(sourceRoot), join(repositoryRoot, "app.ts")];
const runtimeOutputs = runtimeSources
  .filter(path => path.endsWith(".ts") && !path.endsWith(".d.ts"))
  .filter(path => existsSync(path.replace(/\.ts$/, ".js")))
  .map(path => relative(repositoryRoot, path.replace(/\.ts$/, ".js")).split(sep).join("/"))
  .sort();

test("every runtime TypeScript module is authorized for trusted output promotion", () => {
  assert.ok(runtimeOutputs.length > 0, "the repository must contain runtime TypeScript modules");

  for (const profileName of ["typescript-focused", "full-verification"]) {
    const outputPaths = taskConfig.tasks[profileName]?.outputPaths;
    assert.ok(Array.isArray(outputPaths), `missing trusted output profile: ${profileName}`);
    assert.equal(new Set(outputPaths).size, outputPaths.length, `${profileName} contains duplicate output paths`);

    const allowed = new Set(outputPaths);
    for (const futureOutput of futureOutputs) {
      assert.ok(allowed.has(futureOutput), profileName + " must pre-authorize " + futureOutput + " for its staged TypeScript migration");
    }
    const stale = outputPaths.filter(path =>
      !existsSync(join(repositoryRoot, path.slice(0, -3) + ".ts")) &&
      !["src/topics/index.js", "src/mcq/index.js"].includes(path) &&
      !futureOutputs.has(path)
    );
    assert.deepEqual(stale, [], `${profileName} must not retain outputs for retired or type-only sources`);
    const missing = runtimeOutputs.filter(path => !allowed.has(path));
    assert.deepEqual(
      missing,
      [],
      `${profileName} must authorize every same-path browser output emitted from canonical TypeScript`
    );
  }

  const focused = new Set(taskConfig.tasks["typescript-focused"].outputPaths);
  const full = new Set(taskConfig.tasks["full-verification"].outputPaths);
  assert.deepEqual(
    [...focused].filter(path => !full.has(path)),
    [],
    "full verification must include every output authorized by the focused TypeScript profile"
  );
});
