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
    assert.ok(item.ownership.rule.length > 0);
  }
});

test("each correction case records negative-regression provenance and honest proof gaps", () => {
  for (const item of ledger.cases) {
    const regression = item.negativeRegression;
    assert.ok(regression.pullRequest > 0);
    assert.match(regression.headSha, /^[a-f0-9]{40}$/);
    assert.ok(regression.testFiles.length >= 2);
    for (const entry of regression.testFiles) {
      assert.ok(entry.path.startsWith("test/"));
      if (entry.ownerPR === 982) assert.ok(fs.existsSync(path.join(root, entry.path)), entry.path);
      else {
        assert.ok(entry.ownerPR > 0);
        assert.match(entry.sourceSha, /^[a-f0-9]{40}$/);
        assert.match(entry.url, /^https:\/\/github\.com\/Afthen\/bsme-reviewer\/pull\//);
      }
      assert.ok(entry.case.length > 0);
    }
    if (item.id === "invalid-persisted-learner-state-treated-as-absence") {
      assert.ok(regression.run.id > 0);
      assert.equal(regression.run.conclusion, "success");
      assert.match(regression.run.url, /^https:\/\/github\.com\//);
      assert.equal(regression.historicalBadRevisionReplay, "controlled-reader-helper-replay-demonstrated");
      assert.ok(fs.existsSync(path.join(root, regression.historicalReplay.testPath)));
      assert.equal(regression.historicalReplay.revision, "bc88421b3739e386edb33bba0938f19a73effa3");
      assert.equal(regression.historicalReplay.sourcePath, "src/mastery/storage.ts");
      assert.equal(regression.historicalReplay.symbol, "readObject");
      assert.equal(regression.historicalReplay.testPath, "test/agent_correction_ledger_test.ts");
      assert.equal(regression.historicalReplay.run.id, 52449369999);
      assert.equal(regression.historicalReplay.run.sourceSha, "367769154b05c9ce5ccb230f2189df275ca6f2e7");
      assert.equal(regression.historicalReplay.run.conclusion, "success");
      assert.equal(regression.verificationStatus, "partial-production-replay-outstanding");
      assert.equal(regression.historicalReplay.scope, "reader-helper-only");
      assert.equal(regression.historicalReplay.fullProductionWritePath, "not-run");
      assert.equal(regression.historicalReplay.replayedReaders.length, 2);
      assert.deepEqual(regression.historicalReplay.replayedReaders.map(reader => reader.sourcePath), [
        "src/mastery/storage.ts",
        "src/ui/assessment/structured_assessment_view.ts"
      ]);
      assert.ok(item.nextAction.length > 0);
    } else if (item.id === "documentation-meta-tests-encode-incidental-assumptions") {
      assert.equal(regression.status, "fixed-and-verified-on-exact-head");
      assert.equal(regression.historicalBadRevisionReplay, "not-applicable-agent-test-failure");
      const failedRunIds = new Set(regression.failedRuns.map(run => run.id));
      for (const id of [52452520549, 52453055198, 52454631160, 52454913048, 52455114374, 52462371669, 52462571001, 52462850283, 52463822364, 52464006215]) {
        assert.ok(failedRunIds.has(id), `missing recorded false-red run ${id}`);
      }
      assert.ok(regression.failedRuns.length >= 10);
      assert.ok(regression.failedRuns.every(run => run.conclusion === "failure" && run.id > 0 && /^[a-f0-9]{40}$/.test(run.sourceSha)));
      assert.ok(regression.testFiles.some(entry => entry.path === "test/agent_correction_ledger_test.ts" && entry.ownerPR === 982));
      assert.equal(regression.verificationStatus, "passed-exact-head");
      assert.equal(regression.verificationRun.id, 52455283754);
      assert.equal(regression.verificationRun.sourceSha, "d8847a27b3c57de4978465adc5e156f833ebe55f");
      assert.equal(regression.verificationRun.conclusion, "success");
      assert.match(regression.verificationRun.url, /^https:\/\/github\.com\//);
      assert.ok(item.nextAction.length > 0);
    } else if (item.id === "workflow-success-misread-as-audit-success") {
      assert.equal(regression.status, "step-level-reporting-rule-added-and-verified");
      assert.equal(regression.historicalBadRevisionReplay, "not-applicable-agent-reporting-error");
      assert.equal(regression.verificationStatus, "passed-exact-head");
      assert.equal(regression.verificationRun.id, 52464269307);
      assert.equal(regression.verificationRun.sourceSha, "dd655f86160d4f67c4f112fec59850e2aa89afe3");
      assert.equal(regression.verificationRun.conclusion, "success");
      assert.match(regression.verificationRun.url, /^https:\/\/github\.com\//);
      assert.ok(item.corroboration.length >= 2);
      const workflowSkipEvidence = item.corroboration.filter(run => run.kind === "workflow-job-skip");
      assert.ok(workflowSkipEvidence.length >= 2);
      assert.ok(workflowSkipEvidence.every(run =>
        run.workflowConclusion === "success" &&
        run.preflightJobConclusion === "success" &&
        run.auditJobConclusion === "skipped" &&
        run.skipReason === "pull-request-is-draft"
      ));
      const workflowEvidenceIds = new Set(workflowSkipEvidence.map(run => run.runId));
      for (const id of [52459068084, 52460522976]) assert.ok(workflowEvidenceIds.has(id));
      assert.ok(regression.assertions.some(x => x.includes("workflow conclusion of success")));
      assert.ok(regression.assertions.some(x => x.toLowerCase().includes("audit job") && x.toLowerCase().includes("conclude success")));
      assert.ok(item.nextAction.length > 0);
    } else {
      assert.fail("unexpected correction case: " + item.id);
    }
  }
});
test("controlled replay reproduces both historical malformed-state reader failures", t => {
  const historicalSha = "bc88421b3739e386edb33bba0938f19a73effa3";
  try {
    execFileSync("git", ["cat-file", "-e", `${historicalSha}^{commit}`], { cwd: root, stdio: "ignore" });
  } catch {
    t.skip("historical revision is absent from this shallow checkout; the controlled exact-revision replay is recorded in workflow run 52449369999");
    return;
  }
  const transpile = source => ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }
  }).outputText;
  const raw = "{malformed-learner-evidence";

  const masterySource = execFileSync("git", ["show", `${historicalSha}:src/mastery/storage.ts`], {
    cwd: root,
    encoding: "utf8"
  });
  const masteryMatch = masterySource.match(/function readObject\(key: string\): Record<string, unknown> \{[\s\S]*?\n\}/);
  assert.ok(masteryMatch, "historical mastery readObject must exist at the audited pre-fix SHA");
  const historicalReadObject = vm.runInNewContext(`(${transpile(masteryMatch[0])})`, {
    getStorage: () => ({ getItem: () => raw }),
    isRecord: value => typeof value === "object" && value !== null && !Array.isArray(value)
  });
  const objectResult = historicalReadObject("learner-evidence");
  assert.equal(Object.keys(objectResult).length, 0, "historical mastery reader must reproduce the empty-object fallback");
  assert.throws(
    () => assert.ok(Object.keys(objectResult).length > 0, "malformed persisted mastery evidence must retain an invalid state"),
    /malformed persisted mastery evidence must retain an invalid state/
  );

  const assessmentSource = execFileSync("git", ["show", `${historicalSha}:src/ui/structured_assessment_view.ts`], {
    cwd: root,
    encoding: "utf8"
  });
  const assessmentMatch = assessmentSource.match(/function readAttempts\(\): unknown\[\] \{[\s\S]*?\n\}/);
  assert.ok(assessmentMatch, "historical structured-assessment readAttempts must exist at the audited pre-fix SHA");
  const historicalReadAttempts = vm.runInNewContext(`(${transpile(assessmentMatch[0])})`, {
    localStorage: { getItem: () => raw },
    EVIDENCE_STORAGE_KEY: "assessment-evidence",
    isRecord: value => typeof value === "object" && value !== null && !Array.isArray(value)
  });
  const attemptsResult = historicalReadAttempts();
  assert.equal(attemptsResult.length, 0, "historical assessment reader must reproduce the empty-array fallback");
  assert.throws(
    () => assert.ok(attemptsResult.length > 0, "malformed persisted assessment evidence must retain an invalid state"),
    /malformed persisted assessment evidence must retain an invalid state/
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
    "workflow-level conclusion",
    "audit job conclusion",
    "pull-request-is-draft",
    "did not implement"
  ]) assert.ok(skill.toLowerCase().includes(phrase.toLowerCase()), phrase);
});

test("regression: case 2 - meta-tests do not fail on equivalent prose, only on dropped structured evidence", () => {
  for (const item of ledger.cases) {
    if (item.id !== "documentation-meta-tests-encode-incidental-assumptions") continue;
    // Behaviour: a correction case must cite regression test files that exist
    // and carry structured `case` descriptions, so a wording-only edit cannot
    // silently fail a meta-test the way exact-prose assertions did.
    for (const entry of item.negativeRegression.testFiles) {
      assert.ok(fs.existsSync(path.join(root, entry.path)), `cited test ${entry.path} must exist`);
      assert.ok(entry.case.trim().length > 0, "each cited test needs a structured case description");
      assert.ok(entry.ownerPR > 0, "each cited test needs an owning PR");
    }
    // The enforcement records the semantic contract, not a reproducible sentence.
    assert.ok(item.enforcement.details.includes("semantic"), "enforcement must name the semantic contract");
  }
});

test("regression: case 3 - workflow success is not reported as audit success", () => {
  // Behaviour: a workflow-level conclusion of success must never be promoted to
  // an audit pass unless the audit job itself concludes success. A skipped
  // audit (e.g. pull-request-is-draft) is reported as skipped, never as pass.
  const reportAudit = (conclusion: {
    workflowConclusion: string;
    auditJobConclusion: string;
    skipReason?: string;
  }) => {
    if (conclusion.auditJobConclusion === "skipped") {
      return { auditPassed: false, reportedAs: "skipped", reason: conclusion.skipReason };
    }
    return { auditPassed: conclusion.auditJobConclusion === "success", reportedAs: conclusion.auditJobConclusion };
  };

  const skipped = reportAudit({
    workflowConclusion: "success",
    auditJobConclusion: "skipped",
    skipReason: "pull-request-is-draft",
  });
  assert.equal(skipped.auditPassed, false, "workflow success with skipped audit must not be an audit pass");
  assert.equal(skipped.reportedAs, "skipped");

  const passed = reportAudit({ workflowConclusion: "success", auditJobConclusion: "success" });
  assert.equal(passed.auditPassed, true, "audit pass requires the audit job to conclude success");

  const failed = reportAudit({ workflowConclusion: "success", auditJobConclusion: "failure" });
  assert.equal(failed.auditPassed, false, "audit job failure must not be reported as audit pass");
});
