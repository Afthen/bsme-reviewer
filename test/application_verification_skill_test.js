import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const mapPath = path.join(root, "docs", "app-feature-map.json");
const skillPath = path.join(root, "docs", "agent-skills", "application-verification", "SKILL.md");
const featureMap = JSON.parse(fs.readFileSync(mapPath, "utf8"));
const skill = fs.readFileSync(skillPath, "utf8");

test("feature map identifies one bounded generic Study journey without claiming it passed", () => {
  assert.equal(featureMap.schemaVersion, 1);
  assert.equal(featureMap.authority.issue, 981);
  assert.equal(featureMap.authority.controllerIssue, 977);
  assert.equal(featureMap.journeys.length, 1);
  const [journey] = featureMap.journeys;
  assert.equal(journey.id, "study-session-lifecycle-and-recovery");
  assert.equal(journey.status, "mapped-not-yet-reverified-on-this-revision");
  assert.ok(featureMap.scope.excluded.some(item => item.includes("Integrative Subject")));
  assert.ok(journey.checks.length >= 3);
  for (const check of journey.checks) {
    assert.equal(check.status, "defined-not-executed-in-this-change", check.id);
    for (const relative of check.sourcePaths) {
      const absolute = path.resolve(root, relative);
      assert.ok(absolute.startsWith(root + path.sep), relative);
      assert.ok(fs.existsSync(absolute), relative);
    }
  }
});

test("feature-map verification commands are discoverable in the package scripts or repository", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const commands = featureMap.journeys[0].checks.map(item => item.command);
  assert.ok(commands.includes("npm run browser:e2e"));
  assert.ok(commands.includes("node --test test/study_session_test.js"));
  assert.ok(commands.every(command => typeof command === "string" && command.length > 0));
  assert.ok(packageJson.scripts["browser:e2e"]);
});

test("application-verification skill states exact-SHA, real-browser, privacy, and evidence boundaries", () => {
  for (const heading of [
    "## Verification procedure",
    "## Independent verification",
    "## Evidence language",
    "## Generic Study-session lifecycle example"
  ]) assert.ok(skill.includes(heading), heading);
  for (const phrase of [
    "exact revision",
    "synthetic fixtures",
    "Playwright locator",
    "skipped",
    "does not waive"
  ]) assert.ok(skill.toLowerCase().includes(phrase.toLowerCase()), phrase);
  assert.ok(skill.includes("browser-e2e"));
  assert.ok(skill.includes("#977"));
});
