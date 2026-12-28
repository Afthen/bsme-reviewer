import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
  const historicalTla = tla.historicalPilotEvidence;
  const followUpTla = tla.followUpExactHeadEvidence;
  assert.match(historicalTla.sourceSha, /^[0-9a-f]{40}$/);
  assert.match(historicalTla.runUrl, new RegExp(`/actions/runs/${historicalTla.workflowRunId}import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
));
  assert.equal(historicalTla.classification, "finite-model-check");
  assert.equal(historicalTla.statesGenerated, 112);
  assert.equal(historicalTla.distinctStates, 30);
  assert.ok(historicalTla.properties.every(property => !timeProps.includes(property)));
  assert.match(followUpTla.sourceSha, /^[0-9a-f]{40}$/);
  assert.match(followUpTla.runUrl, new RegExp(`/actions/runs/${followUpTla.workflowRunId}import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
));
  assert.deepEqual(followUpTla.properties, tla.properties);
  assert.equal(followUpTla.statesGenerated, 775);
  assert.equal(followUpTla.distinctStates, 281);
  assert.ok(tla.limitations.some(item => item.includes("outcomes as a set")));

  const lean = inventory.formalArtifacts.lean;
  const leanSource = readRepositoryFile(lean.source);
  for (const theorem of lean.theorems) {
    assert.match(leanSource, new RegExp(`\\btheorem\\s+${theorem}\\b`), `Missing Lean theorem: ${theorem}`);
  }
  const conformance = readRepositoryFile(lean.conformanceHarness);
  for (const vector of lean.vectorNames) {
    assert.ok(leanSource.includes(`("${vector}",`), `Missing Lean reference vector: ${vector}`);
    assert.ok(conformance.includes(`["${vector}",`), `Missing TypeScript conformance vector: ${vector}`);
  }
  assert.equal(lean.vectorNames.length, lean.historicalPilotEvidence.conformanceVectorCount);
  assert.equal(lean.theorems.length, lean.historicalPilotEvidence.theoremCount);
  assert.equal(lean.historicalPilotEvidence.classification, "reference-model-theorems-and-finite-differential");
  assert.match(lean.followUpExactHeadBuildEvidence.sourceSha, /^[0-9a-f]{40}$/);
  assert.match(lean.followUpExactHeadBuildEvidence.runUrl, new RegExp(`/actions/runs/${lean.followUpExactHeadBuildEvidence.workflowRunId}import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
  const historicalTla = tla.historicalPilotEvidence;
  const followUpTla = tla.followUpExactHeadEvidence;
  assert.match(historicalTla.sourceSha, /^[0-9a-f]{40}$/);
  assert.match(historicalTla.runUrl, new RegExp(`/actions/runs/${historicalTla.workflowRunId}import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
));
  assert.equal(historicalTla.classification, "finite-model-check");
  assert.equal(historicalTla.statesGenerated, 112);
  assert.equal(historicalTla.distinctStates, 30);
  assert.ok(historicalTla.properties.every(property => !timeProps.includes(property)));
  assert.match(followUpTla.sourceSha, /^[0-9a-f]{40}$/);
  assert.match(followUpTla.runUrl, new RegExp(`/actions/runs/${followUpTla.workflowRunId}import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INVENTORY_PATH = path.join(ROOT, "formal/assurance-inventory.json");
const inventory = JSON.parse(fs.readFileSync(INVENTORY_PATH, "utf8"));

function readRepositoryFile(relativePath) {
  assert.equal(typeof relativePath, "string");
  const absolutePath = path.resolve(ROOT, relativePath);
  assert.ok(absolutePath.startsWith(ROOT + path.sep), `Path escapes repository: ${relativePath}`);
  assert.ok(fs.existsSync(absolutePath), `Assurance inventory path does not exist: ${relativePath}`);
  return fs.readFileSync(absolutePath, "utf8");
}

function exportedFunctionNames(sourcePath) {
  const source = ts.createSourceFile(
    sourcePath,
    readRepositoryFile(sourcePath),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  assert.equal(source.parseDiagnostics.length, 0, `Unable to parse ${sourcePath}`);
  return new Set(source.statements
    .filter(statement => ts.isFunctionDeclaration(statement) &&
      statement.name &&
      statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword))
    .map(statement => statement.name.text));
}

test("Study-session assurance inventory is complete, traceable, and bounded in its claims", () => {
  assert.equal(inventory.schemaVersion, 1);
  assert.equal(inventory.status, "bounded-pilot");
  assert.equal(inventory.scope.id, "study-session-lifecycle");

  const implementation = inventory.scope.productionImplementation;
  const exported = exportedFunctionNames(implementation.source);
  assert.ok(readRepositoryFile(implementation.generatedRuntime));
  assert.deepEqual([...implementation.exportedFunctions].sort(), [...exported].sort(),
    "The inventory must enumerate every production export exactly once.");
  assert.deepEqual([...implementation.inScopeFunctions].sort(),
    implementation.exportedFunctions.filter(name => !implementation.excludedFunctions.some(item => item.name === name)).sort());
  assert.deepEqual(implementation.excludedFunctions.map(item => item.name).sort(),
    ["createStudyPlan", "createStudySeededRandom", "materializeStudyQueue", "validateStudyPlan"]);
  assert.ok(implementation.excludedFunctions.every(item => item.reason),
    "Every out-of-scope export needs an explicit scope reason.");

  const invariantIds = new Set();
  for (const invariant of inventory.contracts.invariants) {
    assert.ok(invariant.id && !invariantIds.has(invariant.id), `Duplicate or missing invariant id: ${invariant.id}`);
    invariantIds.add(invariant.id);
    assert.ok(invariant.description);
    for (const functionName of invariant.implementationFunctions) {
      assert.ok(exported.has(functionName), `${invariant.id} maps to missing function ${functionName}`);
    }
    for (const testPath of invariant.tests) readRepositoryFile(testPath);
    for (const propertyName of invariant.browserProperties) {
      assert.ok(readRepositoryFile(inventory.behavioralVerification.bombadil.specification)
        .includes(propertyName), `${invariant.id} maps to missing Bombadil property ${propertyName}`);
    }
    if (invariant.formal.relationship === "abstract-analogue") {
      for (const property of invariant.formal.properties) {
        assert.ok(inventory.formalArtifacts.tla.properties.includes(property));
      }
    } else if (invariant.formal.relationship === "reference-model-theorem") {
      for (const theorem of invariant.formal.theorems) {
        assert.ok(inventory.formalArtifacts.lean.theorems.includes(theorem));
      }
    } else {
      assert.equal(invariant.formal.relationship, "not-yet-modeled");
      assert.ok(invariant.formal.gap);
      assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("continuous wall-clock")));
    }
  }

  const invariantById = new Map(inventory.contracts.invariants.map(item => [item.id, item]));
  const functionNames = inventory.functionCoverage.map(item => item.function);
  assert.equal(new Set(functionNames).size, functionNames.length, "Function coverage entries must be unique.");
  assert.deepEqual([...functionNames].sort(), [...exported].sort(),
    "Every exported function must be explicitly covered or excluded.");
  for (const coverage of inventory.functionCoverage) {
    if (coverage.disposition === "excluded") {
      assert.ok(coverage.reason, `Excluded function requires a reason: ${coverage.function}`);
      continue;
    }
    assert.equal(coverage.disposition, "in-scope", `Unknown disposition for ${coverage.function}`);
    assert.ok(coverage.tests.length > 0, `In-scope function requires deterministic test coverage: ${coverage.function}`);
    for (const testPath of coverage.tests) readRepositoryFile(testPath);
    assert.ok(coverage.invariants.length > 0, `In-scope function requires an invariant or explicit gap: ${coverage.function}`);
    for (const invariantId of coverage.invariants) assert.ok(invariantById.has(invariantId), `${coverage.function} maps to unknown invariant ${invariantId}`);
    const expectedGaps = coverage.invariants.map(id => invariantById.get(id)).filter(item => item.formal.relationship === "not-yet-modeled").map(item => item.formal.gap);
    assert.deepEqual([...coverage.knownGaps].sort(), [...new Set(expectedGaps)].sort(), `Formal coverage gaps must be explicit for ${coverage.function}`);
    assert.equal(coverage.formalCoverage, expectedGaps.length === coverage.invariants.length ? "none" : "partial");
  }

  const tla = inventory.formalArtifacts.tla;
  const tlaSource = readRepositoryFile(tla.specification);
  const tlaConfig = readRepositoryFile(tla.configuration);
  for (const property of tla.properties) {
    assert.match(tlaSource, new RegExp(`\\b${property}\\s*==`), `Missing TLA+ property definition: ${property}`);
    assert.match(tlaConfig, new RegExp(`^\\s+${property}\\s*$`, "m"), `TLA+ property is not checked by TLC: ${property}`);
  }
  assert.equal(tla.modelBounds.queueLength, 2);
  assert.equal(tla.modelBounds.timeDomain, "0..6");
  assert.match(tlaSource, /Time\s*==\s*0\.\.6/);
  assert.match(tlaSource, /TimeHorizonStutter\s*==/);
  assert.match(tlaSource, /Queue\s*==\s*<<\s*"activity-1"\s*,\s*"activity-2"\s*>>/);
  assert.match(tlaSource, /Activities\s*==\s*\{\s*"activity-1"\s*,\s*"activity-2"\s*\}/);
));
  assert.deepEqual(followUpTla.properties, tla.properties);
  assert.equal(followUpTla.statesGenerated, 775);
  assert.equal(followUpTla.distinctStates, 281);
  assert.ok(tla.limitations.some(item => item.includes("outcomes as a set")));

  const lean = inventory.formalArtifacts.lean;
  const leanSource = readRepositoryFile(lean.source);
  for (const theorem of lean.theorems) {
    assert.match(leanSource, new RegExp(`\\btheorem\\s+${theorem}\\b`), `Missing Lean theorem: ${theorem}`);
  }
  const conformance = readRepositoryFile(lean.conformanceHarness);
  for (const vector of lean.vectorNames) {
    assert.ok(leanSource.includes(`("${vector}",`), `Missing Lean reference vector: ${vector}`);
    assert.ok(conformance.includes(`["${vector}",`), `Missing TypeScript conformance vector: ${vector}`);
  }
));
  assert.ok(lean.limitations.some(item => item.includes("not the TypeScript implementation")));

  const bombadil = inventory.behavioralVerification.bombadil;
  const bombadilSource = readRepositoryFile(bombadil.specification);
  for (const property of bombadil.properties) {
    assert.ok(bombadilSource.includes(property), `Missing Bombadil property: ${property}`);
  }
  assert.equal(bombadil.evidence.classification, "bounded-exploratory-browser-observation");
  assert.equal(bombadil.evidence.explorationRuns, 3);
  assert.equal(bombadil.evidence.propertyViolations, 0);
  assert.match(bombadil.evidence.sourceSha, /^[0-9a-f]{40}$/);
  readRepositoryFile(bombadil.workflow);

  const playwright = inventory.behavioralVerification.playwright;
  readRepositoryFile(playwright.harness);
  readRepositoryFile(playwright.journey);
  readRepositoryFile(playwright.workflow);
  readRepositoryFile(playwright.documentation);
  assert.equal(playwright.evidence.classification, "implemented-deterministic-browser-check");
  assert.equal(playwright.evidence.sourceSha, null);
  assert.equal(playwright.evidence.workflowRunId, null);

  assert.equal(inventory.implementationCorrespondence.status, "finite-differential-only");
  assert.equal(inventory.implementationCorrespondence.vectorCount, 12);
  assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("production TypeScript")));
  assert.ok(inventory.claimBoundaries.notEstablished.some(item => item.includes("refinement mapping")));
  assert.match(inventory.provenance.sourceSha, /^[0-9a-f]{40}$/);
  assert.equal(inventory.provenance.sourceSha, tla.historicalPilotEvidence.sourceSha);
  assert.equal(inventory.provenance.sourceSha, lean.historicalPilotEvidence.sourceSha);
  assert.equal(tla.followUpExactHeadEvidence.sourceSha, lean.followUpExactHeadBuildEvidence.sourceSha);
  assert.equal(inventory.provenance.sourceSha, bombadil.evidence.sourceSha);
});
