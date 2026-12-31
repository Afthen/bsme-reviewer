import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const PR_SIZE_FILE_LIMIT = 30;
export const PR_SIZE_LINE_LIMIT = 2500;

export interface ChangedSize {
  readonly files: number;
  readonly lines: number;
}

export interface SizeCheckResult {
  readonly files: number;
  readonly lines: number;
  readonly overrideReason: string | null;
  readonly outcome: string | null;
}

export function parseNumstat(output: string): ChangedSize {
  let files = 0;
  let lines = 0;
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "") continue;
    const columns = line.split(/\t/);
    if (columns.length < 3) continue;
    const addedRaw = (columns[0] ?? "").trim();
    const deletedRaw = (columns[1] ?? "").trim();
    const added = addedRaw === "-" ? 0 : Number(addedRaw);
    const deleted = deletedRaw === "-" ? 0 : Number(deletedRaw);
    if (!Number.isFinite(added) || !Number.isFinite(deleted)) continue;
    files += 1;
    lines += added + deleted;
  }
  return { files, lines };
}

export function parseOverride(body: string): string | null {
  const match = body.match(/^Size-Override:\s*(.+)$/im);
  if (!match) return null;
  const reason = (match[1] ?? "").trim();
  return reason === "" ? null : reason;
}

export function parseOutcome(body: string): string | null {
  const match = body.match(/^Outcome:\s*(.+)$/im);
  if (!match) return null;
  const outcome = (match[1] ?? "").trim();
  return outcome === "" ? null : outcome;
}

export type GitRunner = (args: readonly string[]) => string;

export function defaultGitRunner(args: readonly string[]): string {
  return execFileSync("git", [...args], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
}

export function computeChangedSize(
  base: string,
  head: string,
  runner: GitRunner = defaultGitRunner
): ChangedSize {
  const output = runner(["diff", "--numstat", `${base}...${head}`]);
  return parseNumstat(output);
}

export function evaluateSizeCheck(
  size: ChangedSize,
  body: string
): { ok: boolean; messages: string[] } {
  const messages: string[] = [];
  const overrideReason = parseOverride(body);
  const outcome = parseOutcome(body);
  if (overrideReason !== null) {
    messages.push(`Size-Override: ${overrideReason}`);
  }
  if (outcome !== null) {
    messages.push(`Outcome: ${outcome}`);
  }
  let ok = true;
  if (overrideReason === null) {
    if (size.files > PR_SIZE_FILE_LIMIT) {
      ok = false;
      messages.push(
        `PR changes ${size.files} files, above the budget of ${PR_SIZE_FILE_LIMIT} files.`
      );
    }
    if (size.lines > PR_SIZE_LINE_LIMIT) {
      ok = false;
      messages.push(
        `PR changes ${size.lines} lines, above the budget of ${PR_SIZE_LINE_LIMIT} lines.`
      );
    }
  }
  if (outcome === null) {
    ok = false;
    messages.push(
      "Missing 'Outcome: <one sentence>' line in the PR body. Add one sentence stating the single outcome of the change."
    );
  }
  if (ok) {
    messages.push(
      `Size check passed: ${size.files} files, ${size.lines} lines (budget ${PR_SIZE_FILE_LIMIT} files / ${PR_SIZE_LINE_LIMIT} lines).`
    );
  } else {
    messages.push(
      "To bypass the size budget for a justified change, add 'Size-Override: <one sentence reason>' to the PR body."
    );
  }
  return { ok, messages };
}

function readArg(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  return process.argv[index + 1] ?? null;
}

function main(): void {
  const base = readArg("--base") ?? process.env.BASE_SHA ?? process.env.GITHUB_BASE_REF ?? null;
  const head = readArg("--head") ?? process.env.HEAD_SHA ?? process.env.GITHUB_SHA ?? "HEAD";
  const prBodyFile = readArg("--pr-body-file");
  let body = process.env.PR_BODY ?? "";
  if (prBodyFile !== null) {
    body = fs.readFileSync(prBodyFile, "utf8");
  }
  if (base === null) {
    console.error("No base ref provided. Pass --base <sha> or set BASE_SHA/GITHUB_BASE_REF.");
    process.exit(2);
  }
  const size = computeChangedSize(base, head);
  const result = evaluateSizeCheck(size, body);
  for (const message of result.messages) console.log(message);
  process.exit(result.ok ? 0 : 1);
}

const isMainModule = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) main();
