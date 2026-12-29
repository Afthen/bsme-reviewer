import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASELINE_PATH = path.join(ROOT, "scripts/typescript-migration-baseline.json");

export const HANDWRITTEN_JS_ALLOWLIST = new Set<string>([
  "scripts/ci/alias_loader.mjs",
  "scripts/ci/alias_resolver.mjs"
]);

export interface HandwrittenJsFinding {
  readonly code: "handwritten-javascript" | "committed-generated-output";
  readonly path: string;
  readonly message: string;
}

export function findForbiddenHandwrittenJs(
  trackedFiles: readonly string[],
  baseline: { legacyUnpairedSources?: readonly string[]; legacyUnpairedOutsideSrcSources?: readonly string[]; excluded?: { generatedManifestOutputs?: readonly string[] } }
): HandwrittenJsFinding[] {
  const findings: HandwrittenJsFinding[] = [];
  const legacy = new Set<string>([
    ...(baseline.legacyUnpairedSources ?? []),
    ...(baseline.legacyUnpairedOutsideSrcSources ?? [])
  ]);
  const generated = new Set<string>(baseline.excluded?.generatedManifestOutputs ?? []);
  for (const file of trackedFiles) {
    if (!/\.(?:js|cjs|mjs)$/.test(file)) continue;
    if (!file.startsWith("src/") && !file.startsWith("scripts/") && !file.startsWith("test/")) continue;
    if (file.startsWith("src/vendor/")) continue;
    if (generated.has(file)) {
      findings.push({
        code: "committed-generated-output",
        path: file,
        message: "Generated JavaScript is tracked in git; build it instead of committing it."
      });
      continue;
    }
    if (HANDWRITTEN_JS_ALLOWLIST.has(file) || legacy.has(file)) continue;
    findings.push({
      code: "handwritten-javascript",
      path: file,
      message: "Hand-written JavaScript is not allowed outside the documented alias-shim and ratchet allowlists."
    });
  }
  return findings;
}

function trackedFiles(): string[] {
  const output = execFileSync("git", ["ls-files", "-z"], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
  return output.split("\0").filter(Boolean);
}

function readBaseline(): any {
  return JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
}

function main(): void {
  const findings = findForbiddenHandwrittenJs(trackedFiles(), readBaseline());
  if (findings.length === 0) {
    process.stdout.write("No forbidden hand-written JavaScript found.\n");
    return;
  }
  process.stderr.write("Forbidden hand-written JavaScript found:\n");
  for (const finding of findings) process.stderr.write(`- ${finding.path}: ${finding.message}\n`);
  process.exitCode = 1;
}

if (process.argv[1] && /check_no_handwritten_js\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}