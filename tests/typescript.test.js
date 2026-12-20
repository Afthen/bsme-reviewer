import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { inspectCanonicalPhysicalDomain } from "../src/core/physical-domain.js";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
test("strict TypeScript domain contracts compile without diagnostics", () => {
  const configPath = path.join(root, "tsconfig.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  assert.equal(config.error, undefined, "TypeScript configuration must be readable");
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
  const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getCanonicalFileName: fileName => fileName,
    getNewLine: () => ts.sys.newLine
  });
  assert.equal(diagnostics.length, 0, message);
});

test("generated physical-domain JavaScript matches its TypeScript source", () => {
  const sourcePath = path.join(root, "src/core/physical-domain.ts");
  const outputPath = path.join(root, "src/core/physical-domain.js");
  const source = readFileSync(sourcePath, "utf8");
  const expected = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText.trim();
  const actual = readFileSync(outputPath, "utf8").trim();
  assert.equal(actual, expected, "Generated browser runtime must match TypeScript source.");
});

test("compiled physical-domain evaluator preserves domain semantics", () => {
  assert.equal(inspectCanonicalPhysicalDomain(0, { positive: true }, {} )?.reason, "below-minimum");
  assert.equal(inspectCanonicalPhysicalDomain(0, { nonNegative: true }, {}), null);
  assert.equal(inspectCanonicalPhysicalDomain(10, { max: 10, maxInclusive: false }, {})?.reason, "above-maximum");
  assert.equal(inspectCanonicalPhysicalDomain(2.5, { integer: true }, {})?.reason, "must-be-integer");
  assert.equal(inspectCanonicalPhysicalDomain(3, { oneOf: [1, 2] }, {})?.reason, "not-in-allowed-values");
  assert.equal(inspectCanonicalPhysicalDomain(Number.NaN, {}, {})?.reason, "not-finite");
});

test("generated physical-constraints JavaScript matches its TypeScript source", () => {
  const sourcePath = path.join(root, "src/core/physical_constraints.ts");
  const outputPath = path.join(root, "src/core/physical_constraints.js");
  const source = readFileSync(sourcePath, "utf8");
  const expected = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText.trim();
  const actual = readFileSync(outputPath, "utf8").trim();
  assert.equal(actual, expected, "Generated physical-constraints runtime must match TypeScript source.");
});
