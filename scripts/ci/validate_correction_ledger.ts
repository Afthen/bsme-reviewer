import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * scripts/ci/validate_correction_ledger.ts
 * Schema check for the correction ledger at docs/agent-corrections/ledger.json.
 *
 * Enforces that every correction case:
 *   * carries the required fields (id, status, mistakeClass, occurrences,
 *     corroboration, ownership, negativeRegression, enforcement, nextAction),
 *   * references source paths that exist in the repo,
 *   * references negative-regression test files that exist in the repo.
 *
 * Exit code 1 on any violation; exit code 0 and a single "ok" line on success.
 * Kept in TypeScript so the same contract is typechecked by `verify:types`.
 */

const root = process.cwd();
const ledgerPath = join(root, "docs", "agent-corrections", "ledger.json");

type Json = unknown;

function isRecord(value: Json): value is Record<string, Json> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: Json): value is string {
  return typeof value === "string";
}

function isNonEmptyString(value: Json): value is string {
  return isString(value) && value.trim().length > 0;
}

function isArray(value: Json): value is Json[] {
  return Array.isArray(value);
}

function sha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

interface Check {
  ok: boolean;
  errors: string[];
}

const requiredCaseFields = [
  "id",
  "status",
  "mistakeClass",
  "userImpact",
  "occurrences",
  "corroboration",
  "ownership",
  "negativeRegression",
  "enforcement",
  "nextAction",
] as const;

const requiredOwnershipFields = [
  "productionIssue",
  "productionPullRequest",
  "assuranceControllerIssue",
  "rule",
] as const;

const requiredNegativeRegressionFields = [
  "status",
  "pullRequest",
  "headSha",
  "testFiles",
] as const;

function checkLedger(rootDir: string): Check {
  const errors: string[] = [];
  const push = (message: string): void => { errors.push(message); };

  let ledger: Json;
  try {
    ledger = JSON.parse(readFileSync(join(rootDir, "docs", "agent-corrections", "ledger.json"), "utf8"));
  } catch (error) {
    push(`ledger is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
    return { ok: false, errors };
  }

  if (!isRecord(ledger)) {
    push("ledger top level must be an object");
    return { ok: false, errors };
  }

  if (ledger.schemaVersion !== 1) {
    push(`ledger.schemaVersion must be 1, got ${JSON.stringify(ledger.schemaVersion)}`);
  }

  if (!isArray(ledger.cases) || ledger.cases.length === 0) {
    push("ledger.cases must be a non-empty array");
    return { ok: false, errors };
  }

  const seenIds = new Set<string>();
  for (const [index, item] of ledger.cases.entries()) {
    const prefix = `cases[${index}]`;
    if (!isRecord(item)) {
      push(`${prefix} must be an object`);
      continue;
    }

    for (const field of requiredCaseFields) {
      if (!(field in item)) push(`${prefix}.${field} is required`);
    }

    if (isNonEmptyString(item.id)) {
      if (seenIds.has(item.id)) push(`${prefix}.id "${item.id}" is duplicated`);
      seenIds.add(item.id);
    }

    if (isArray(item.occurrences)) {
      for (const [oIndex, occurrence] of item.occurrences.entries()) {
        const oprefix = `${prefix}.occurrences[${oIndex}]`;
        if (!isRecord(occurrence)) {
          push(`${oprefix} must be an object`);
          continue;
        }
        if (!isNonEmptyString(occurrence.sourcePath)) push(`${oprefix}.sourcePath is required`);
        else if (!existsSync(join(rootDir, occurrence.sourcePath))) {
          push(`${oprefix}.sourcePath "${occurrence.sourcePath}" does not exist in the repo`);
        }
        if (!isArray(occurrence.symbols) || occurrence.symbols.length === 0) {
          push(`${oprefix}.symbols must be a non-empty array`);
        }
        if (!isNonEmptyString(occurrence.behavior)) push(`${oprefix}.behavior is required`);
      }
    }

    if (!isArray(item.corroboration) || item.corroboration.length === 0) {
      push(`${prefix}.corroboration must be a non-empty array`);
    }

    if (isRecord(item.ownership)) {
      for (const field of requiredOwnershipFields) {
        if (!(field in item.ownership)) push(`${prefix}.ownership.${field} is required`);
      }
      for (const field of ["productionIssue", "productionPullRequest", "assuranceControllerIssue"]) {
        const value = item.ownership[field];
        if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
          push(`${prefix}.ownership.${field} must be a positive integer`);
        }
      }
      if (!isNonEmptyString(item.ownership.rule)) push(`${prefix}.ownership.rule is required`);
    } else {
      push(`${prefix}.ownership must be an object`);
    }

    if (isRecord(item.negativeRegression)) {
      for (const field of requiredNegativeRegressionFields) {
        if (!(field in item.negativeRegression)) push(`${prefix}.negativeRegression.${field} is required`);
      }
      if (!isNonEmptyString(item.negativeRegression.status)) {
        push(`${prefix}.negativeRegression.status is required`);
      }
      if (typeof item.negativeRegression.pullRequest !== "number" ||
          !Number.isInteger(item.negativeRegression.pullRequest) ||
          item.negativeRegression.pullRequest <= 0) {
        push(`${prefix}.negativeRegression.pullRequest must be a positive integer`);
      }
      if (!sha(item.negativeRegression.headSha)) {
        push(`${prefix}.negativeRegression.headSha must be a 40-char lowercase hex SHA`);
      }
      if (isArray(item.negativeRegression.testFiles)) {
        if (item.negativeRegression.testFiles.length < 2) {
          push(`${prefix}.negativeRegression.testFiles must reference at least two test files`);
        }
        for (const [tIndex, tf] of item.negativeRegression.testFiles.entries()) {
          const tprefix = `${prefix}.negativeRegression.testFiles[${tIndex}]`;
          if (!isRecord(tf)) {
            push(`${tprefix} must be an object`);
            continue;
          }
          if (!isNonEmptyString(tf.path)) push(`${tprefix}.path is required`);
          else if (!tf.path.startsWith("test/")) {
            push(`${tprefix}.path "${tf.path}" must live under test/`);
          }
          if (!isNonEmptyString(tf.case)) push(`${tprefix}.case is required`);

          const hasProvenance =
            isNonEmptyString(tf.sourceSha) && isNonEmptyString(tf.url);
          if (hasProvenance) {
            // Historical test reference (owned by an earlier PR): provenance,
            // not local existence, is the contract.
            if (!sha(tf.sourceSha as string)) push(`${tprefix}.sourceSha must be a 40-char lowercase hex SHA`);
            if (!isString(tf.url) || !tf.url.startsWith("https://github.com/Afthen/bsme-reviewer/pull/")) {
              push(`${tprefix}.url must point at the owning pull request`);
            }
          } else {
            // Local test reference: the cited file must exist in the repo.
            if (!existsSync(join(rootDir, tf.path as string))) {
              push(`${tprefix}.path "${tf.path}" does not exist in the repo`);
            }
          }
          if (tf.ownerPR !== undefined &&
              (typeof tf.ownerPR !== "number" || !Number.isInteger(tf.ownerPR) || tf.ownerPR <= 0)) {
            push(`${tprefix}.ownerPR must be a positive integer`);
          }
        }
      } else {
        push(`${prefix}.negativeRegression.testFiles must be an array`);
      }
    } else {
      push(`${prefix}.negativeRegression must be an object`);
    }

    if (isRecord(item.enforcement)) {
      if (!isNonEmptyString(item.enforcement.level)) push(`${prefix}.enforcement.level is required`);
      if (!isNonEmptyString(item.enforcement.details)) push(`${prefix}.enforcement.details is required`);
    } else {
      push(`${prefix}.enforcement must be an object`);
    }

    if (!isNonEmptyString(item.nextAction)) push(`${prefix}.nextAction is required`);
  }

  return { ok: errors.length === 0, errors };
}

function main(): void {
  const { ok, errors } = checkLedger(root);
  if (!ok) {
    process.stderr.write("correction ledger schema check failed:\n");
    for (const error of errors) process.stderr.write(`  - ${error}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write("correction ledger schema check: ok\n");
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("validate_correction_ledger.ts")) {
  main();
}

export { checkLedger };
