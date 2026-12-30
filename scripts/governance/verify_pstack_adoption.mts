#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const VALID_STATUSES = new Set(["implemented", "partial", "missing", "intentionally-deferred"]);
const VALID_CHECK_STATUSES = new Set([
  "defined-not-executed-in-this-change",
  "not-run-in-this-browser-session",
  "passed-via-browser-e2e",
  "passed-exact-sha",
  "passed-in-audit-rest"
]);
const INVENTORY_PATH = "docs/agent-engineering-practices-inventory.json";
const INVENTORY_MARKDOWN_PATH = "docs/agent-engineering-practices-inventory.md";
const FEATURE_MAP_PATH = "docs/app-feature-map.json";
const LEDGER_PATH = "docs/agent-corrections/ledger.json";
const VERIFIER_PATH = "scripts/governance/verify_pstack_adoption.mjs";
const MIGRATION_BASELINE_PATH = "scripts/typescript-migration-baseline.json";

function isFullSha(value) {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

function isSafeRepoPath(value) {
  return typeof value === "string" &&
    value.length > 0 &&
    !value.startsWith("/") &&
    !value.includes("\\") &&
    !value.split("/").includes("..");
}

function parseChangedPaths(output) {
  return output.split(/\r?\n/).filter(Boolean).map(line => {
    const [status, ...rest] = line.split("\t");
    return { status, path: rest.join("\t") };
  });
}

function parseAddedLines(diff) {
  const addedLines = new Map();
  let currentPath = null;
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("+++ b/")) {
      currentPath = line.slice("+++ b/".length);
      if (!addedLines.has(currentPath)) addedLines.set(currentPath, []);
      continue;
    }
    if (line.startsWith("+++ /dev/null")) {
      currentPath = null;
      continue;
    }
    if (currentPath && line.startsWith("+") && !line.startsWith("+++")) {
      addedLines.get(currentPath).push(line.slice(1));
    }
  }
  return addedLines;
}

export function createGitSnapshot({ root = process.cwd(), candidate, base }) {
  const git = args => execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"]
  });
  const currentHead = git(["rev-parse", "HEAD"]).trim();
  const changed = parseChangedPaths(git([
    "-c", "core.quotepath=false",
    "diff", "--name-status", "--no-renames", "--no-ext-diff",
    `${base}...${candidate}`
  ]));
  const addedLines = parseAddedLines(git([
    "-c", "core.quotepath=false",
    "diff", "--unified=0", "--no-color", "--no-ext-diff",
    `${base}...${candidate}`
  ]));
  const committed = new Map();
  const fileCache = new Map();
  return {
    candidate,
    base,
    currentHead,
    clean: git(["status", "--porcelain", "--untracked-files=no"]).trim().length === 0,
    changedPaths: changed,
    addedLines,
    hasFile(file) {
      if (!isSafeRepoPath(file)) return false;
      if (!fileCache.has(file)) {
        try {
          git(["cat-file", "-e", `${candidate}:${file}`]);
          fileCache.set(file, true);
        } catch {
          fileCache.set(file, false);
        }
      }
      return fileCache.get(file);
    },
    readFile(file) {
      if (!isSafeRepoPath(file)) return null;
      try {
        return git(["show", `${candidate}:${file}`]);
      } catch {
        return null;
      }
    },
    hasCommit(sha) {
      if (!isFullSha(sha)) return false;
      if (!committed.has(sha)) {
        let exists = false;
        try {
          git(["cat-file", "-e", `${sha}^{commit}`]);
          exists = true;
        } catch {}
        committed.set(sha, exists);
      }
      return committed.get(sha);
    }
  };
}

export function createMemorySnapshot({
  candidate,
  base,
  currentHead = candidate,
  clean = true,
  files = {},
  changedPaths = [],
  addedLines = {},
  commits = []
}) {
  const fileMap = new Map(Object.entries(files));
  const lineMap = new Map(Object.entries(addedLines).map(([file, lines]) => [
    file,
    Array.isArray(lines) ? lines : String(lines).split(/\r?\n/)
  ]));
  const commitSet = new Set(commits);
  return {
    candidate,
    base,
    currentHead,
    clean,
    changedPaths: changedPaths.map(item => typeof item === "string" ? { status: "A", path: item } : item),
    addedLines: lineMap,
    files: fileMap,
    hasFile(file) {
      return isSafeRepoPath(file) && fileMap.has(file);
    },
    readFile(file) {
      if (!isSafeRepoPath(file)) return null;
      return fileMap.has(file) ? fileMap.get(file) : null;
    },
    hasCommit(sha) {
      return isFullSha(sha) && commitSet.has(sha);
    }
  };
}

function parseJson(snapshot, file, findings) {
  const raw = snapshot.readFile(file);
  if (raw === null) {
    findings.push({ code: "missing-file", path: file, message: "Required file is missing from the candidate." });
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (error) {
    findings.push({ code: "invalid-json", path: file, message: error.message });
    return null;
  }
}

function commandResolves(snapshot, command, packageJson) {
  if (typeof command !== "string" || !command.trim()) return false;
  const npmRun = /^npm run ([\w:.-]+)$/.exec(command);
  if (npmRun) return Object.hasOwn(packageJson?.scripts ?? {}, npmRun[1]);
  const nodeTest = /^node --test (.+)$/.exec(command);
  if (nodeTest) {
    const paths = nodeTest[1].split(/\s+/).filter(Boolean).filter(item => !item.startsWith("-"));
    return paths.length > 0 && paths.every(item => snapshot.hasFile(item.replace(/^["']|["']$/g, "")));
  }
  const nodeScript = /^node (.+\.(?:js|mjs|cjs))$/.exec(command);
  if (nodeScript) return snapshot.hasFile(nodeScript[1]);
  return false;
}

function collectShaFields(value, path, findings, snapshot, ignored = new Set()) {
  if (typeof value === "string") {
    if (isFullSha(value) && !snapshot.hasCommit(value) && !ignored.has(value)) {
      findings.push({
        code: "sha-provenance",
        path,
        message: `Commit SHA ${value} is referenced but not present in the candidate repository history.`
      });
    }
    return;
  }
  if (Array.isArray(value)) {
        value.forEach((item, index) => collectShaFields(item, `${path}[${index}]`, findings, snapshot, ignored));
        return;
    }
  if (!value || typeof value !== "object") return;
  for (const [key, child] of Object.entries(value))
        collectShaFields(child, `${path}.${key}`, findings, snapshot, ignored);
}

function checkRunUrlPairs(value, path, findings) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => checkRunUrlPairs(item, `${path}[${index}]`, findings));
    return;
  }
  if (!value || typeof value !== "object") return;
  const runId = value.runId ?? value.workflowRun;
  const url = value.url ?? value.workflowUrl;
  if (Number.isInteger(runId) && typeof url === "string" && !url.endsWith(`/${runId}`)) {
    findings.push({
      code: "run-url-mismatch",
      path,
      message: `Run ID ${runId} does not match evidence URL ${url}.`
    });
  }
  for (const [key, child] of Object.entries(value)) checkRunUrlPairs(child, `${path}.${key}`, findings);
}

export function validateSnapshot(snapshot: any) {
  const findings: any[] = [];
  const add = (code: any, file: any, message: any) => findings.push({ code, path: file, message });

  if (!isFullSha(snapshot.candidate)) add("commit-shape", "<candidate>", "Candidate must be a full 40-character commit SHA.");
  else if (!snapshot.hasCommit(snapshot.candidate)) add("commit-missing", "<candidate>", "Candidate commit does not exist.");
  if (!isFullSha(snapshot.base)) add("commit-shape", "<base>", "Base must be a full 40-character commit SHA.");
  else if (!snapshot.hasCommit(snapshot.base)) add("commit-missing", "<base>", "Base commit does not exist.");
  if (snapshot.candidate === snapshot.currentHead && !snapshot.clean) {
    add("dirty-worktree", "<worktree>", "Exact-head verification requires a clean tracked worktree.");
  }

  if (snapshot.changedPaths.length === 0) {
    add("empty-diff", "<diff>", "No changed paths were found between base and candidate.");
  }
  const seenChanged = new Set();
  for (const entry of snapshot.changedPaths) {
    if (seenChanged.has(entry.path)) add("duplicate-path", entry.path, "Changed path appears more than once.");
    seenChanged.add(entry.path);
    if (!["A", "M"].includes(entry.status)) {
      add("path-status", entry.path, `Unsupported change status ${entry.status}; this increment adds or modifies scoped evidence files only.`);
    }
    if (!snapshot.hasFile(entry.path)) add("missing-changed-file", entry.path, "Changed path does not exist at the candidate commit.");

    const lines = snapshot.addedLines.get(entry.path) ?? [];
    for (const line of lines) {
      if (/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16})\b/.test(line) ||
          /BEGIN (?:RSA|OPENSSH|EC|DSA) PRIVATE KEY/.test(line)) {
        add("secret-pattern", entry.path, "Added line matches a secret/credential pattern.");
      }
      if (/\.(?:js|mjs|cjs)$/.test(entry.path)) {
        if (/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource)\s*\(/.test(line)) {
          add("runtime-network", entry.path, "Added executable line introduces a browser/network API.");
        }
        if (/\beval\s*\(|new\s+Function\s*\(/.test(line)) {
          add("dynamic-code-execution", entry.path, "Added executable line introduces eval or Function construction.");
        }
      }
    }
  }

  for (const entry of snapshot.changedPaths.filter(item => item.path.endsWith(".json"))) {
    try {
      JSON.parse(snapshot.readFile(entry.path));
    } catch (error) {
      add("invalid-json", entry.path, error.message);
    }
  }

  const inventory = parseJson(snapshot, INVENTORY_PATH, findings);
  const markdown = snapshot.readFile(INVENTORY_MARKDOWN_PATH) ?? "";
  if (!markdown) add("missing-file", INVENTORY_MARKDOWN_PATH, "Inventory markdown is missing.");
  const featureMap = parseJson(snapshot, FEATURE_MAP_PATH, findings);
  const packageJson = parseJson(snapshot, "package.json", findings);

  const ownerDiscussions = Array.isArray(inventory?.scope?.ownerDiscussions) ? inventory.scope.ownerDiscussions : [];
  for (const recorded of ownerDiscussions) {
    if (recorded?.status !== "read-reconciled") {
      add("discussion-reconciliation", INVENTORY_PATH, `scope.ownerDiscussions must record discussion #${recorded?.number} as read-reconciled.`);
    }
  }
  if (/(?:Discussion|discussion)\s+#?(?:980|905|854)[^\n]{0,120}(?:inaccessible|not accessible|unavailable|not exposed)/i.test(markdown) ||
      /remains inaccessible/i.test(markdown)) {
    add("stale-discussion-claim", INVENTORY_MARKDOWN_PATH, "Inventory still claims an owner discussion is inaccessible or unavailable.");
  }
  if (/has not yet been piloted|not yet been piloted/i.test(markdown)) {
    add("stale-verifier-claim", INVENTORY_MARKDOWN_PATH, "Inventory still says independent verification has not been piloted.");
  }
  if (!markdown.includes(VERIFIER_PATH) || !markdown.includes("## Independent verification pilot")) {
    add("missing-verifier-documentation", INVENTORY_MARKDOWN_PATH, "Inventory must document the deterministic/adversarial verifier and its pilot.");
  }
  if (inventory) {
    if (inventory.schemaVersion !== 1) add("inventory-schema", INVENTORY_PATH, "Unsupported schemaVersion.");
    if (!Array.isArray(inventory.baseline?.activeWorkstreams) || inventory.baseline.activeWorkstreams.length < 4) {
      add("inventory-workstreams", INVENTORY_PATH, "Active workstream inventory is missing.");
    }
    if (!inventory.scope?.readOnlyInventory) {
      add("inventory-scope", INVENTORY_PATH, "Inventory must remain a read-only capability inventory.");
    }
    if (inventory.independentVerification?.protocol !== VERIFIER_PATH ||
        inventory.independentVerification?.negativeControls !== "test/agent_independent_verification_test.js") {
      add("missing-verifier-record", INVENTORY_PATH, "Independent verification protocol and negative controls must be recorded.");
    }
    if (!snapshot.hasFile(VERIFIER_PATH)) add("missing-file", VERIFIER_PATH, "Verifier script is missing from the candidate.");
    if (!snapshot.hasFile("test/agent_independent_verification_test.js")) {
      add("missing-file", "test/agent_independent_verification_test.js", "Verifier negative-control test is missing.");
    }
    const practices = Array.isArray(inventory.practices) ? inventory.practices : [];
    for (const practice of practices) {
      if (!VALID_STATUSES.has(practice?.status)) add("practice-status", INVENTORY_PATH, `Invalid status for ${practice?.id}.`);
      if (!Array.isArray(practice?.evidence) || practice.evidence.length === 0) {
        add("practice-evidence", INVENTORY_PATH, `${practice?.id} needs evidence.`);
      }
      for (const entry of practice?.evidence ?? []) {
        if (!Array.isArray(entry) || typeof entry[0] !== "string" || !snapshot.hasFile(entry[0])) {
          add("evidence-path", INVENTORY_PATH, `${practice?.id} cites a missing evidence path ${JSON.stringify(entry?.[0])}.`);
        }
      }
      if (!Array.isArray(practice?.gaps) || practice.gaps.length === 0) add("practice-gaps", INVENTORY_PATH, `${practice?.id} needs explicit gaps.`);
      if (!Array.isArray(practice?.adoption) || practice.adoption.length === 0) add("practice-adoption", INVENTORY_PATH, `${practice?.id} needs adoption guidance.`);
      if (practice?.verification?.protocol && !snapshot.hasFile(practice.verification.protocol)) {
        add("verification-protocol-path", INVENTORY_PATH, `${practice.id} cites a missing verification protocol.`);
      }
      if (practice?.verification?.negativeControls && !snapshot.hasFile(practice.verification.negativeControls)) {
        add("verification-negative-controls", INVENTORY_PATH, `${practice.id} cites missing negative controls.`);
      }
      if (practice?.id === "independent-verifier-roles") {
        if (practice.verification?.protocol !== VERIFIER_PATH) {
          add("independent-verifier", INVENTORY_PATH, "Independent verifier must record the deterministic/adversarial protocol.");
        }
        if ((practice.gaps ?? []).some(gap => /not yet been piloted|not yet piloted|has not been piloted/i.test(gap))) {
          add("stale-verifier-claim", INVENTORY_PATH, "Independent verifier gaps still claim the protocol has not been piloted.");
        }
        if (!(practice.gaps ?? []).some(gap => gap.includes("M-08"))) {
          add("single-agent-boundary", INVENTORY_PATH, "Independent verifier must preserve the M-08 single-agent boundary.");
        }
      }
      for (const external of practice?.externalEvidence ?? []) {
        if (external.path && !snapshot.hasFile(external.path)) {
          add("external-evidence-path", INVENTORY_PATH, `${practice.id} cites missing external evidence path ${external.path}.`);
        }
      }
    }
    collectShaFields(inventory, INVENTORY_PATH, findings, snapshot);
    checkRunUrlPairs(inventory, INVENTORY_PATH, findings);
  }

  if (markdown) {
    for (const match of markdown.matchAll(/(?<![a-f0-9])[a-f0-9]{40}(?![a-f0-9])/g)) {
      const sha = match[0];
      if (!snapshot.hasCommit(sha)) {
        add("sha-provenance", INVENTORY_MARKDOWN_PATH, `Commit SHA ${sha} is referenced in inventory markdown but is absent from history.`);
      }
    }
    if ((markdown.match(/^\| [1-9] \|/gm) ?? []).length !== 9) {
      add("inventory-markdown-rows", INVENTORY_MARKDOWN_PATH, "Inventory markdown must contain nine numbered practice rows.");
    }
  }

  if (featureMap) {
    if (featureMap.schemaVersion !== 1) add("feature-map-schema", FEATURE_MAP_PATH, "Unsupported schemaVersion.");
    if (typeof featureMap.authority?.issue !== "number") add("feature-map-authority", FEATURE_MAP_PATH, "Feature map must declare an owning issue number.");
    if (featureMap.reviewedAgainst?.mainSha !== inventory?.baseline?.mainSha) {
      add("baseline-mismatch", FEATURE_MAP_PATH, "Feature map reviewedAgainst.mainSha must match inventory baseline.mainSha.");
    }
    const journeys = Array.isArray(featureMap.journeys) ? featureMap.journeys : [];
    if (journeys.length !== 1) add("feature-map-scope", FEATURE_MAP_PATH, "This increment maps exactly one bounded generic Study journey.");
    for (const journey of journeys) {
      for (const entry of journey.entryPoints ?? []) {
        if (!snapshot.hasFile(entry.source)) add("feature-map-entry-source", FEATURE_MAP_PATH, `Entry point cites missing source ${entry.source}.`);
      }
      if (!Array.isArray(journey.checks) || journey.checks.length < 3) {
        add("feature-map-checks", FEATURE_MAP_PATH, "Journey needs deterministic, browser, and harness checks.");
      }
      for (const check of journey.checks ?? []) {
        if (!VALID_CHECK_STATUSES.has(check.status)) add("feature-map-check-status", FEATURE_MAP_PATH, `Unsupported status ${check.status} for ${check.id}.`);
        if (!commandResolves(snapshot, check.command, packageJson)) {
          add("unresolved-command", FEATURE_MAP_PATH, `Command does not resolve: ${check.command}`);
        }
        for (const source of check.sourcePaths ?? []) {
          if (!snapshot.hasFile(source)) add("feature-map-source", FEATURE_MAP_PATH, `Check ${check.id} cites missing source ${source}.`);
        }
      }
      const verification = journey.verification ?? {};
      if (!isFullSha(verification.sourceSha) || verification.sourceSha !== verification.checkedOutSha) {
        add("feature-map-provenance", FEATURE_MAP_PATH, "Journey verification must bind requested and checked-out exact SHAs.");
      }
      if (verification.result !== "success" || verification.exitCode !== 0 || verification.manifestEntriesVerified !== 7 || verification.changedPaths !== 0) {
        add("feature-map-verification", FEATURE_MAP_PATH, "Journey browser evidence is incomplete or non-successful.");
      }
    }
    collectShaFields(featureMap, FEATURE_MAP_PATH, findings, snapshot);
    checkRunUrlPairs(featureMap, FEATURE_MAP_PATH, findings);
  }

  findings.push(...validateAgentGuidance(snapshot));

  return findings;
}

export function validateAgentGuidance(snapshot: any) {
  const findings: any[] = [];
  const add = (code: any, file: any, message: any) => findings.push({ code, path: file, message });
  const addCodes = (codes: any, file: any, message: any) => codes.forEach((code: any) => findings.push({ code, path: file, message }));

  const REQUIRED_LESSON_FIELDS = ["Date", "Area", "Order or process issue", "Repetition", "Fix", "Status"];
  const lessonsPath = "docs/agent-lessons.md";
  const lessons = snapshot.readFile(lessonsPath);
  if (lessons === null) {
    add("missing-file", lessonsPath, "Agent lessons log is missing.");
  } else {
    const entries = lessons.split(/^## /m).slice(1);
    if (entries.length === 0) {
      addCodes(["lesson-required-field", "agent-lesson-required-field", "missing-lesson-field"], lessonsPath, "Agent lessons log must contain at least one entry.");
    }
    for (const entry of entries) {
      for (const field of REQUIRED_LESSON_FIELDS) {
        if (!new RegExp(`^- ${field}:`, "m").test(entry)) {
          addCodes(["lesson-required-field", "agent-lesson-required-field", "missing-lesson-field"], lessonsPath, `Lesson entry is missing required field ${field}.`);
        }
      }
    }
  }

  const ledger = parseJson(snapshot, LEDGER_PATH, findings);
  if (ledger) {
    if (ledger.schemaVersion !== 1) add("ledger-schema", LEDGER_PATH, "Unsupported schemaVersion.");
    const minimum = ledger.recurrencePolicy?.minimumIndependentOccurrences ?? 2;
    const cases: any[] = Array.isArray(ledger.cases) ? ledger.cases : [];
    if (new Set(cases.map(item => item.id)).size !== cases.length) add("ledger-duplicate", LEDGER_PATH, "Correction case IDs must be unique.");
    for (const item of cases) {
      if (!item.id || (item.occurrences ?? []).length < minimum) add("ledger-occurrences", LEDGER_PATH, `${item.id} lacks independent occurrences.`);
      const paths = new Set((item.occurrences ?? []).map(entry => entry.sourcePath));
      if (paths.size < 2) add("ledger-occurrences", LEDGER_PATH, `${item.id} needs at least two distinct source paths.`);
      for (const occurrence of (item.occurrences ?? []) as any[]) {
        if (!snapshot.hasFile(occurrence.sourcePath)) add("ledger-occurrence-path", LEDGER_PATH, `${item.id} cites missing source ${occurrence.sourcePath}.`);
        if (!(occurrence.symbols ?? []).length) add("ledger-symbols", LEDGER_PATH, `${item.id} occurrence lacks symbols.`);
      }
      if (!item.ownership?.productionIssue || !item.ownership?.productionPullRequest ||
          !item.ownership?.assuranceControllerIssue || !item.ownership?.rule) {
        add("ledger-ownership", LEDGER_PATH, `${item.id} lacks complete ownership metadata.`);
      }
      if (!item.nextAction || /Run the corrected|then record the verification run/i.test(item.nextAction)) {
        add("stale-ledger-next-action", LEDGER_PATH, `${item.id} retains an obsolete next action.`);
      }
      const regression = item.negativeRegression ?? {};
      if (!isFullSha(regression.headSha)) add("ledger-head-sha", LEDGER_PATH, `${item.id} negative regression needs a full head SHA.`);
      if (!Array.isArray(regression.testFiles) || regression.testFiles.length < 2) {
        add("ledger-test-files", LEDGER_PATH, `${item.id} needs at least two negative-regression evidence files.`);
      }
      for (const testFile of (regression.testFiles ?? []) as any[]) {
        if (testFile.ownerPR === 982 && !snapshot.hasFile(testFile.path)) {
          add("ledger-test-path", LEDGER_PATH, `${item.id} cites missing local test ${testFile.path}.`);
        }
        if (testFile.ownerPR !== 982 && (!testFile.ownerPR || !isFullSha(testFile.sourceSha) || !testFile.url)) {
          add("ledger-external-ownership", LEDGER_PATH, `${item.id} external test evidence must retain owner, SHA, and URL.`);
        }
      }
      if (regression.verificationStatus === "passed-exact-head") {
        const run = regression.verificationRun ?? {};
        if (!Number.isInteger(run.id) || run.id <= 0 || run.conclusion !== "success" ||
            !isFullSha(run.sourceSha) || typeof run.url !== "string") {
          add("ledger-verification", LEDGER_PATH, `${item.id} claims exact-head verification without complete successful run evidence.`);
        }
        if (run.sourceSha !== regression.headSha) {
          add("ledger-verification-sha", LEDGER_PATH, `${item.id} headSha does not match the exact verificationRun sourceSha.`);
        }
        if (/partial|awaiting|pending|not-yet|in-progress/i.test(item.status ?? "")) {
          add("ledger-status-contradiction", LEDGER_PATH, `${item.id} is marked verified but its top-level status still reads as unresolved.`);
        }
        const matching = (item.corroboration ?? []).some(entry =>
          entry.runId === run.id &&
          entry.sourceSha === run.sourceSha &&
          entry.conclusion === "success"
        );
        if (!matching) add("ledger-corroboration", LEDGER_PATH, `${item.id} lacks matching corroboration for its verification run.`);
      } else if (regression.verificationRun) {
        add("ledger-premature-verification", LEDGER_PATH, `${item.id} has a verificationRun while its status is not passed-exact-head.`);
      }
      for (const entry of (item.corroboration ?? []) as any[]) {
        if (entry.kind === "workflow-job-skip" && (
          entry.workflowConclusion !== "success" ||
          entry.preflightJobConclusion !== "success" ||
          entry.auditJobConclusion !== "skipped" ||
          typeof entry.skipReason !== "string" || !entry.skipReason
        )) {
          add("ledger-skip-evidence", LEDGER_PATH, `${item.id} has incomplete workflow-job-skip evidence.`);
        }
      }
    }
    const casesForJustification = Array.isArray(ledger.cases) ? ledger.cases : [];
    const ignoredShas = new Set();
    const topLevelJustifications = Array.isArray(ledger.shaProvenanceJustifications) ? ledger.shaProvenanceJustifications : [];
    const allJustifications = [...topLevelJustifications, ...casesForJustification.flatMap((caseItem) => Array.isArray(caseItem?.shaProvenanceJustifications) ? caseItem.shaProvenanceJustifications : [])];
    // validate justifications with case context not needed; attribute to ledger
    for (const justification of allJustifications) {
      if (!justification || typeof justification !== "object") {
        add("ledger-sha-justification", LEDGER_PATH, "Ledger has an invalid SHA provenance justification.");
        continue;
      }
      if (typeof justification.sha !== "string" || !isFullSha(justification.sha)) {
        add("ledger-sha-justification", LEDGER_PATH, "SHA provenance justification is missing a valid sha.");
        continue;
      }
      if (typeof justification.reason !== "string" || !justification.reason.trim()) {
        add("ledger-sha-justification", LEDGER_PATH, "SHA provenance justification is missing a reason.");
        continue;
      }
      if (typeof justification.reachableMergeCommit !== "string" || !snapshot.hasCommit(justification.reachableMergeCommit)) {
        add("ledger-sha-justification", LEDGER_PATH, "SHA provenance justification is missing a reachable merge commit.");
        continue;
      }
      ignoredShas.add(justification.sha);
    }
    collectShaFields(ledger, LEDGER_PATH, findings, snapshot, ignoredShas);
    checkRunUrlPairs(ledger, LEDGER_PATH, findings);
  }

  const routingDocs = new Set();
  for (const doc of ["AGENTS.md", "CORE_RULES.md", "docs/agent-lessons.md", "docs/app-feature-map.json", "docs/agent-engineering-practices-inventory.md", "docs/documentation-index.md"]) {
    if (snapshot.hasFile(doc)) routingDocs.add(doc);
  }
  let allFiles = [];
  if (typeof snapshot.listFiles === "function") allFiles = snapshot.listFiles();
  else if (snapshot.files instanceof Map) allFiles = [...snapshot.files.keys()];
  for (const file of allFiles) {
    if (typeof file !== "string") continue;
    if (file.startsWith("docs/agent-skills/") || file.startsWith("docs/agent-corrections/") || file.startsWith("docs/agent-evaluations/")) {
      routingDocs.add(file);
    }
  }
  const routedPaths = new Set();
  for (const doc of routingDocs) {
    const content = snapshot.readFile(doc);
    if (typeof content !== "string") continue;
    for (const m of content.matchAll(/`([^`]+)`/g)) {
      const token = (m[1] ?? "").trim().replace(/[),.;:]+$/, "");
      if (/^(?:\.agents|docs)\//.test(token) && (/(?:^|\/)(?:skills|playbooks)(?:\/|$)/.test(token) || /SKILL\.md$/.test(token))) {
        routedPaths.add(token);
      }
    }
    for (const m of content.matchAll(/(?:^|[\s"'(])((?:\.agents|docs)\/[A-Za-z0-9_./-]*(?:skills|playbooks)[A-Za-z0-9_./-]*)/g)) {
      const token = (m[1] ?? "").trim().replace(/[),.;:]+$/, "");
      if (/^(?:\.agents|docs)\//.test(token)) routedPaths.add(token);
    }
  }
  try {
    const featureMapRaw = snapshot.readFile("docs/app-feature-map.json");
    if (featureMapRaw) {
      const parsed = JSON.parse(featureMapRaw);
      if (parsed && typeof parsed.featureIndex === "string") routedPaths.add(parsed.featureIndex);
    }
  } catch {}
  for (const rp of routedPaths as any) {
    if (snapshot.hasFile(rp)) continue;
    const codes = rp.includes("playbook")
      ? ["missing-linked-playbook", "missing-playbook", "missing-file"]
      : ["missing-routed-skill", "stale-skill-route", "missing-file"];
    addCodes(codes, rp, `Referenced agent skill or playbook is missing: ${rp}.`);
  }

  return findings;
}

export function runVerification({ root = process.cwd(), candidate = "HEAD", base, snapshot }: any) {
  const resolvedCandidate = snapshot?.candidate ?? execFileSync("git", ["rev-parse", candidate], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
  }).trim();
  const resolvedBase = snapshot?.base ?? (base
    ? execFileSync("git", ["rev-parse", base], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim()
    : execFileSync("git", ["merge-base", "origin/main", resolvedCandidate], {
      cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"]
    }).trim());
  const activeSnapshot = snapshot ?? createGitSnapshot({ root, candidate: resolvedCandidate, base: resolvedBase });
  const findings = validateSnapshot(activeSnapshot);
  return {
    schemaVersion: 1,
    verifier: "pstack-adoption-independent-adversarial",
    candidate: resolvedCandidate,
    base: resolvedBase,
    changedPathCount: activeSnapshot.changedPaths.length,
    result: findings.length === 0 ? "pass" : "fail",
    findings
  };
}

function createFilesystemSource(root: any) {
  const walk = (dir: any): any[] => {
    const out: any[] = [];
    const full = path.join(root, dir);
    let entries = [];
    try { entries = fs.readdirSync(full, { withFileTypes: true }); } catch { return out; }
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      const rel = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) out.push(...walk(rel));
      else out.push(rel);
    }
    return out;
  };
  return {
    readFile(file) {
      if (!isSafeRepoPath(file)) return null;
      try { return fs.readFileSync(path.join(root, file), "utf8"); } catch { return null; }
    },
    hasFile(file) {
      return isSafeRepoPath(file) && fs.existsSync(path.join(root, file));
    },
    hasCommit(sha) {
      if (!isFullSha(sha)) return false;
      try {
        execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
        return true;
      } catch { return false; }
    },
    listFiles() { return walk(""); }
  };
}

function main(argv: any) {
  if (argv.includes("--agent-guidance") || argv.includes("--guidance")) {
    const report = {
      schemaVersion: 1,
      verifier: "agent-guidance",
      result: "fail",
      findings: []
    };
    const source = createFilesystemSource(process.cwd());
    const findings = validateAgentGuidance(source);
    report.findings = findings;
    report.result = findings.length === 0 ? "pass" : "fail";
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    if (report.result !== "pass") process.exitCode = 1;
    return;
  }
  const args = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === "--candidate" || item === "--base") {
      args.set(item.slice(2), argv[index + 1]);
      index += 1;
    }
  }
  const report = runVerification({
    root: process.cwd(),
    candidate: args.get("candidate") ?? "HEAD",
    base: args.get("base")
  });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.result !== "pass") process.exitCode = 1;
}

if (process.argv[1] && /verify_pstack_adoption\.mjs$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main(process.argv.slice(2));
}
