import test from "node:test";
import assert from "node:assert/strict";
import {
  parseNumstat,
  parseOverride,
  parseOutcome,
  evaluateSizeCheck,
  computeChangedSize,
  PR_SIZE_FILE_LIMIT,
  PR_SIZE_LINE_LIMIT
} from "../scripts/ci/check_pr_size.js";

test("parseNumstat counts files and added plus deleted lines", () => {
  const output = "10\t2\tsrc/a.ts\n5\t0\tsrc/b.ts\n-\t-\tassets/img.png\n";
  const result = parseNumstat(output);
  assert.equal(result.files, 3);
  assert.equal(result.lines, 17);
});

test("parseNumstat ignores blank lines", () => {
  const result = parseNumstat("\n\n");
  assert.equal(result.files, 0);
  assert.equal(result.lines, 0);
});

test("parseOverride returns the reason when present", () => {
  const body = "Title\n\nSize-Override: split is not possible because the change is one rename.\nOutcome: rename the module.\n";
  assert.equal(parseOverride(body), "split is not possible because the change is one rename.");
});

test("parseOverride returns null when absent", () => {
  assert.equal(parseOverride("no override here"), null);
});

test("parseOverride returns null for an empty reason", () => {
  assert.equal(parseOverride("Size-Override:   \n"), null);
});

test("parseOutcome returns the sentence when present", () => {
  assert.equal(parseOutcome("Outcome: add the size check.\n"), "add the size check.");
});

test("parseOutcome returns null when absent", () => {
  assert.equal(parseOutcome("no outcome here"), null);
});

test("evaluateSizeCheck passes within budget with outcome", () => {
  const result = evaluateSizeCheck({ files: 5, lines: 100 }, "Outcome: small change.\n");
  assert.equal(result.ok, true);
});

test("evaluateSizeCheck fails when files exceed budget", () => {
  const result = evaluateSizeCheck({ files: PR_SIZE_FILE_LIMIT + 1, lines: 10 }, "Outcome: big change.\n");
  assert.equal(result.ok, false);
});

test("evaluateSizeCheck fails when lines exceed budget", () => {
  const result = evaluateSizeCheck({ files: 2, lines: PR_SIZE_LINE_LIMIT + 1 }, "Outcome: big change.\n");
  assert.equal(result.ok, false);
});

test("evaluateSizeCheck passes over budget with override and outcome", () => {
  const result = evaluateSizeCheck(
    { files: PR_SIZE_FILE_LIMIT + 5, lines: PR_SIZE_LINE_LIMIT + 50 },
    "Size-Override: migration requires one large move.\nOutcome: migrate the module.\n"
  );
  assert.equal(result.ok, true);
});

test("evaluateSizeCheck fails when outcome is missing", () => {
  const result = evaluateSizeCheck({ files: 2, lines: 10 }, "no outcome\n");
  assert.equal(result.ok, false);
});

test("computeChangedSize uses the injected git runner", () => {
  const runner = () => "3\t1\ta.ts\n2\t2\tb.ts\n";
  const result = computeChangedSize("base", "head", runner);
  assert.equal(result.files, 2);
  assert.equal(result.lines, 8);
});
