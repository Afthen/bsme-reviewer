import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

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
    assert.equal(regression.historicalBadRevisionReplay, "not-yet-executed");
    assert.match(item.nextAction, /historical bad revision|pre-fix revision/);
  }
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
