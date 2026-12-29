import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();
const ledgerPath = path.join(root, "docs", "agent-corrections", "ledger.json");
const skillPath = path.join(root, "docs", "agent-skills", "correction", "SKILL.md");
const ledger = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
const skill = fs.readFileSync(skillPath, "utf8");

test("correction ledger requires two independent occurrences and preserves ownership", () => {
  assert.equal(ledger.schemaVersion, 1);
  assert.equal(ledger.recurrencePolicy.minimumIndependentOccurrences, 2);
  assert.equal(ledger.recurrencePolicy.oneCorrectionClassPerCommit, true);
  assert.ok(ledger.cases.length >= 1);
  for (const item of ledger.cases) {
    assert.ok(item.id);
    assert.ok(item.occurrences.length >= ledger.recurrencePolicy.minimumIndependentOccurrences, item.id);
    assert.ok(new Set(item.occurrences.map(entry => entry.sourcePath)).size >= 2, item.id);
    for (const occurrence of item.occurrences) {
      assert.ok(fs.existsSync(path.join(root, occurrence.sourcePath)), occurrence.sourcePath);
      assert.ok(occurrence.symbols.length >= 1, occurrence.sourcePath);
    }
    assert.ok(item.ownership.productionIssue > 0);
    assert.ok(item.ownership.productionPullRequest > 0);
    assert.ok(item.ownership.assuranceControllerIssue > 0);
    assert.match(item.ownership.rule, /Do not modify/);
  }
});

test("each correction case records negative-regression provenance and honest proof gaps", () => {
  for (const item of ledger.cases) {
    const regression = item.negativeRegression;
    assert.ok(regression.pullRequest > 0);
    assert.match(regression.headSha, /^[a-f0-9]{40}$/);
    assert.ok(regression.run.id > 0);
    assert.equal(regression.run.conclusion, "success");
    assert.match(regression.run.url, /^https:\/\/github\.com\//);
    assert.ok(regression.testFiles.length >= 2);
    for (const entry of regression.testFiles) {
      assert.ok(entry.path.startsWith("test/"));
      assert.ok(entry.case.length > 0);
    }
    assert.equal(regression.historicalBadRevisionReplay, "pending-controlled-reader-helper-replay");
    assert.match(item.nextAction, /pre-fix tree/);
    assert.equal(regression.historicalReplay.revision, "bc88421b3739e386edb33bba0938f19a73effa3");
    assert.equal(regression.historicalReplay.sourcePath, "src/mastery/storage.ts");
    assert.equal(regression.historicalReplay.symbol, "readObject");
    assert.equal(regression.historicalReplay.testPath, "test/agent_correction_ledger_test.js");
    assert.match(regression.historicalReplay.limitation, /complete production persistence regression/);
  }
});


test("controlled replay reproduces the historical malformed-state reader failure", () => {
  const historicalSha = "bc88421b3739e386edb33bba0938f19a73effa3";
  const source = execFileSync("git", ["show", `${historicalSha}:src/mastery/storage.ts`], {
    cwd: root,
    encoding: "utf8"
  });
  const match = source.match(/function readObject\(key: string\): Record<string, unknown> \{[\s\S]*?\n\}/);
  assert.ok(match, "historical readObject implementation must be present at the audited pre-fix SHA");
  const raw = "{malformed-learner-evidence";
  const executableSource = ts.transpileModule(match[0], {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }
  }).outputText;
  const historicalReadObject = vm.runInNewContext(`(${executableSource})`, {
    getStorage: () => ({ getItem: () => raw }),
    isRecord: value => typeof value === "object" && value !== null && !Array.isArray(value)
  });
  const observed = historicalReadObject("learner-evidence");
  assert.equal(Object.keys(observed).length, 0, "historical helper must reproduce the empty-object fallback");
  assert.throws(
    () => assert.ok(Object.keys(observed).length > 0, "malformed persisted evidence must not be normalized to absence"),
    /malformed persisted evidence must not be normalized to absence/
  );
});

test("correction playbook selects the highest effective enforcement level and rejects self-certification", () => {
  for (const heading of [
    "## Find mistake classes",
    "## Choose the highest effective enforcement level",
    "## Prove the correction",
    "## Keep the correction ledger",
    "## Review and maintenance"
  ]) assert.ok(skill.includes(heading), heading);
  for (const phrase of [
    "two independent occurrences",
    "Architecture",
    "Types and contracts",
    "Static checks",
    "Behavioral regression",
    "historical bad revision",
    "did not implement"
  ]) assert.ok(skill.toLowerCase().includes(phrase.toLowerCase()), phrase);
});
