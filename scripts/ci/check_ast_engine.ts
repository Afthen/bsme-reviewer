import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// Machine-checkable half of the CORE_RULES product invariant:
// "Keep the formula/algebra engine AST-based (no eval, new Function, regex
// formula rewriting, or runtime CAS dependencies)." eval and new Function are
// exact, high-signal textual markers. Regex/CAS rewriting is structural and is
// guarded by code review plus the committed AST architecture; this check covers
// the precisely detectable runtime-formula-evaluation boundary.
export const FORBIDDEN_PATTERNS = [/eval\s*\(/, /new\s+Function\s*\(/];

export interface AstEngineFinding {
  readonly code: "runtime-formula-evaluation";
  readonly path: string;
  readonly line: number;
  readonly pattern: string;
  readonly message: string;
}

export function findRuntimeFormulaEvaluation(
  entries: readonly { path: string; content: string }[]
): AstEngineFinding[] {
  const findings: AstEngineFinding[] = [];
  for (const entry of entries) {
    if (!/src\//.test(entry.path)) continue;
    if (entry.path.startsWith("src/vendor/")) continue;
    if (!/\.(?:ts|cts|mts)$/.test(entry.path)) continue;
    const lines = entry.content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index]!;
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.test(line)) {
          findings.push({
            code: "runtime-formula-evaluation",
            path: entry.path,
            line: index + 1,
            pattern: pattern.source,
            message: `${entry.path} uses runtime formula evaluation (${pattern.source}) at line ${index + 1}; keep the engine AST-based.`
          });
        }
      }
    }
  }
  return findings;
}

function walk(directory: string): string[] {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? walk(relative) : [relative];
  });
}

function readEntries(): { path: string; content: string }[] {
  const entries: { path: string; content: string }[] = [];
  for (const file of walk("src")) {
    if (!/\.(?:ts|cts|mts)$/.test(file)) continue;
    entries.push({
      path: file,
      content: fs.readFileSync(path.join(ROOT, file), "utf8")
    });
  }
  return entries;
}

function main(): void {
  const findings = findRuntimeFormulaEvaluation(readEntries());
  if (findings.length === 0) {
    process.stdout.write("Engine is AST-based: no runtime formula evaluation found.\\n");
    return;
  }
  process.stderr.write("Runtime formula evaluation found (engine must stay AST-based):\\n");
  for (const finding of findings) {
    process.stderr.write(`- ${finding.path}:${finding.line} ${finding.message}\\n`);
  }
  process.exitCode = 1;
}

if (
  process.argv[1] &&
  /check_ast_engine\\.(?:js|ts)$/.test(process.argv[1].replace(/\\\\/g, "/"))
) {
  main();
}
