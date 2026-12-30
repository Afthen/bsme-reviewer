import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createMemorySnapshot, validateSnapshot, validateAgentGuidance } from "@scripts/governance/verify_pstack_adoption.mjs";

const root = process.cwd();
const BASE_SHA = "1".repeat(40);
const CANDIDATE_SHA = "2".repeat(40);
const inventoryPath = "docs/agent-engineering-practices-inventory.json";
const markdownPath = "docs/agent-engineering-practices-inventory.md";
const featureMapPath = "docs/app-feature-map.json";
const ledgerPath = "docs/agent-corrections/ledger.json";
const verifierPath = "scripts/governance/verify_pstack_adoption.mjs";
const negativeControlsPath = "test/agent_independent_verification_test.js";

const fixedPaths = [
    inventoryPath,
    markdownPath,
    featureMapPath,
    ledgerPath,
    "package.json",
    verifierPath,
    negativeControlsPath,
    "AGENTS.md",
    "CORE_RULES.md",
    "docs/agent-lessons.md"
];

function readRepoFile(relative) {
  return fs.readFileSync(path.join(root, relative), "utf8");
}

function collectShas(value, found) {
  if (typeof value === "string") {
    for (const match of value.matchAll(/(?<![a-f0-9])[a-f0-9]{40}(?![a-f0-9])/g)) found.add(match[0]);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectShas(item, found);
    return;
  }
  if (!value || typeof value !== "object") return;
  for (const child of Object.values(value)) collectShas(child, found);
}

function createFixture() {
  const files = {};
  for (const relative of fixedPaths) files[relative] = readRepoFile(relative);
  const inventory = JSON.parse(files[inventoryPath]);
  const featureMap = JSON.parse(files[featureMapPath]);
  const ledger = JSON.parse(files[ledgerPath]);
  const referenced = new Set(fixedPaths);

  for (const practice of inventory.practices ?? []) {
    for (const entry of practice.evidence ?? []) if (typeof entry?.[0] === "string") referenced.add(entry[0]);
    if (practice.verification?.protocol) referenced.add(practice.verification.protocol);
    if (practice.verification?.negativeControls) referenced.add(practice.verification.negativeControls);
    for (const entry of practice.externalEvidence ?? []) if (entry.path) referenced.add(entry.path);
  }
  if (inventory.independentVerification?.protocol) referenced.add(inventory.independentVerification.protocol);
  if (inventory.independentVerification?.negativeControls) referenced.add(inventory.independentVerification.negativeControls);
  for (const journey of featureMap.journeys ?? []) {
    for (const entry of journey.entryPoints ?? []) if (entry.source) referenced.add(entry.source);
    for (const check of journey.checks ?? []) {
      for (const source of check.sourcePaths ?? []) referenced.add(source);
      for (const match of String(check.command ?? "").matchAll(/(?:^|\s)([\w./-]+\.(?:js|mjs|cjs))(?:$|\s)/g)) referenced.add(match[1]);
    }
  }
  for (const item of ledger.cases ?? []) {
    for (const entry of item.occurrences ?? []) if (entry.sourcePath) referenced.add(entry.sourcePath);
    for (const entry of item.corroboration ?? []) if (entry.path) referenced.add(entry.path);
    for (const entry of item.negativeRegression?.testFiles ?? []) if (entry.path) referenced.add(entry.path);
    if (item.negativeRegression?.historicalReplay?.testPath) referenced.add(item.negativeRegression.historicalReplay.testPath);
  }
  for (const relative of referenced) {
        if (!files[relative] && fs.existsSync(path.join(root, relative)))
            files[relative] = readRepoFile(relative);
    }
    let changed = true;
    while (changed) {
        changed = false;
        for (const content of Object.values(files) as string[]) {
            if (typeof content !== "string") continue;
            for (const match of content.matchAll(/`([^`]+)`/g)) {
                const token = (match[1] ?? "").trim().replace(/[),.;:]+$/, "");
                if (/^(?:\.agents|docs)\//.test(token) && !(files as any)[token] && fs.existsSync(path.join(root, token))) {
                    try {
                        files[token] = readRepoFile(token);
                        changed = true;
                    } catch {}
                }
            }
        }
    }

  const commits = new Set([BASE_SHA, CANDIDATE_SHA]);
  for (const content of Object.values(files)) collectShas(content, commits);

  return createMemorySnapshot({
    base: BASE_SHA,
    candidate: CANDIDATE_SHA,
    currentHead: CANDIDATE_SHA,
    clean: true,
    files,
    commits: [...commits],
    changedPaths: [{ status: "M", path: featureMapPath }],
    addedLines: { [featureMapPath]: [] }
  });
}

function withFiles(snapshot: any, overrides: any) {
  return {
    ...snapshot,
    files: new Map([...snapshot.files, ...Object.entries(overrides)]),
    hasFile(file) {
      return snapshot.files.has(file) || Object.hasOwn(overrides, file);
    },
    readFile(file) {
      if (Object.hasOwn(overrides, file)) return overrides[file];
      return snapshot.files.get(file) ?? null;
    }
  };
}

test("adversarial verifier accepts the clean candidate fixture", () => {
  const snapshot = createFixture();
  assert.deepEqual(validateSnapshot(snapshot), []);
});

test("adversarial verifier rejects scope and provenance violations", () => {
  const base = createFixture();
  const dirty = { ...base, clean: false };
  assert.ok(validateSnapshot(dirty).some(item => item.code === "dirty-worktree"));

  const inventory = JSON.parse(readRepoFile(inventoryPath));
  inventory.practices[0].externalEvidence.push({
    kind: "injected",
    runId: 52459508443,
    url: "https://github.com/Afthen/bsme-reviewer/actions/runs/52459508443",
    sourceSha: "f".repeat(40),
    result: "success"
  });
  const unknownSha = withFiles(base, { [inventoryPath]: JSON.stringify(inventory, null, 2) });
  assert.ok(validateSnapshot(unknownSha).some(item => item.code === "sha-provenance"));
});

test("adversarial verifier rejects unresolved discussion and verifier claims", () => {
  const base = createFixture();
  const markdown = readRepoFile(markdownPath);
  const staleDiscussion = withFiles(base, {
    [markdownPath]: `${markdown}\nDiscussion #980 remains inaccessible.\n`
  });
  assert.ok(validateSnapshot(staleDiscussion).some(item => item.code === "stale-discussion-claim"));

  const stalePilot = withFiles(base, {
    [markdownPath]: `${markdown}\nIndependent verification has not yet been piloted.\n`
  });
  assert.ok(validateSnapshot(stalePilot).some(item => item.code === "stale-verifier-claim"));
});

test("adversarial verifier rejects missing evidence paths and unresolved commands", () => {
  const base = createFixture();
  const inventory = JSON.parse(readRepoFile(inventoryPath));
  inventory.practices[0].evidence.push(["docs/does-not-exist.md"]);
  const missingEvidence = withFiles(base, { [inventoryPath]: JSON.stringify(inventory, null, 2) });
  assert.ok(validateSnapshot(missingEvidence).some(item => item.code === "evidence-path"));

  const featureMap = JSON.parse(readRepoFile(featureMapPath));
  featureMap.journeys[0].checks[0].command = "npm run injected-command";
  const unresolvedCommand = withFiles(base, { [featureMapPath]: JSON.stringify(featureMap, null, 2) });
  assert.ok(validateSnapshot(unresolvedCommand).some(item => item.code === "unresolved-command"));
});

test("adversarial verifier rejects secret material and runtime network APIs in added executable content", () => {
  const base = createFixture();
  const changed = [...base.changedPaths, { status: "M", path: negativeControlsPath }];
  const secretLine = ["const token = ", "'ghp_", "0123456789abcdefghijklmnopqrstuvwxyzABCD", "';"].join("");
  const secret = {
    ...base,
    changedPaths: changed,
    addedLines: new Map([[negativeControlsPath, [secretLine]]])
  };
  assert.ok(validateSnapshot(secret).some(item => item.code === "secret-pattern"));

  const networkLine = ["fetch", "(", "'https://example.invalid/data');"].join("");
  const network = {
    ...base,
    changedPaths: changed,
    addedLines: new Map([[negativeControlsPath, [networkLine]]])
  };
  assert.ok(validateSnapshot(network).some(item => item.code === "runtime-network"));
});

test("adversarial verifier rejects inconsistent correction-ledger evidence", () => {
  const base = createFixture();
  const ledger = JSON.parse(readRepoFile(ledgerPath));
  ledger.cases[1].status = "partial-awaiting-exact-head-structural-test-pass";
  const contradiction = withFiles(base, { [ledgerPath]: JSON.stringify(ledger, null, 2) });
  assert.ok(validateSnapshot(contradiction).some(item => item.code === "ledger-status-contradiction"));
    const missingRunLedger = JSON.parse(readRepoFile(ledgerPath));
    delete missingRunLedger.cases[1].negativeRegression.verificationRun;
    const missingRun = withFiles(base, { [ledgerPath]: JSON.stringify(missingRunLedger, null, 2) });
    assert.ok(validateSnapshot(missingRun).some(item => item.code === "ledger-verification"));
});

test("agent guidance verifier rejects lesson entries missing required fields", () => {
    const base = createFixture();
    const lessons = readRepoFile("docs/agent-lessons.md");
    const broken = lessons.replace(/^- Cause:.*$/m, "");
    const snapshot = withFiles(base, { "docs/agent-lessons.md": broken });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "lesson-required-field"));
});

test("agent guidance verifier rejects an unparseable correction ledger", () => {
    const base = createFixture();
    const snapshot = withFiles(base, { "docs/agent-corrections/ledger.json": "{not json" });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "invalid-json"));
});

test("agent guidance verifier rejects a correction ledger that loses provenance", () => {
    const base = createFixture();
    const ledger = JSON.parse(readRepoFile(ledgerPath));
    ledger.cases[0].occurrences[0].sourcePath = "docs/does-not-exist.md";
    const snapshot = withFiles(base, { [ledgerPath]: JSON.stringify(ledger, null, 2) });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "ledger-occurrence-path"));
});

test("agent guidance verifier rejects a removed skill still routed by docs", () => {
    const base = createFixture();
    const agents = readRepoFile("AGENTS.md");
    const broken = `${agents}\n\`docs/agent-skills/removed-skill/SKILL.md\`\n`;
    const snapshot = withFiles(base, { "AGENTS.md": broken });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "missing-routed-skill"));
});

test("agent guidance verifier rejects a missing linked playbook", () => {
    const base = createFixture();
    const agents = readRepoFile("AGENTS.md");
    const broken = `${agents}\n\`.agents/skills/poteto-mode/playbooks/does-not-exist.md\`\n`;
    const snapshot = withFiles(base, { "AGENTS.md": broken });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "missing-linked-playbook"));
});

test("agent guidance verifier requires justification for unreachable SHAs", () => {
    const base = createFixture();
    const ledger = JSON.parse(readRepoFile(ledgerPath));
    delete ledger.shaProvenanceJustifications;
    const unknownSha = "f".repeat(40);
    ledger.cases[0].negativeRegression.historicalReplay.run.sourceSha = unknownSha;
    const commits = new Set(base.files instanceof Map ? [] : []);
    const snapshot = withFiles(base, { [ledgerPath]: JSON.stringify(ledger, null, 2) });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "sha-provenance"));
});

test("agent guidance verifier validates SHA provenance justification structure", () => {
    const base = createFixture();
    const ledger = JSON.parse(readRepoFile(ledgerPath));
    ledger.shaProvenanceJustifications[0].reachableMergeCommit = "f".repeat(40);
    const snapshot = withFiles(base, { [ledgerPath]: JSON.stringify(ledger, null, 2) });
    assert.ok(validateAgentGuidance(snapshot).some(item => item.code === "ledger-sha-justification"));
});
