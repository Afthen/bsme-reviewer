import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const LOWER_ROOTS = ["src/core", "types"];
const UPWARD_TARGETS = ["ui", "scripts", "test"];

export interface FolderDirectionFinding {
  readonly code: "upward-import";
  readonly path: string;
  readonly specifier: string;
  readonly message: string;
}

export function findFolderDirectionViolations(
  entries: readonly { path: string; content: string }[]
): FolderDirectionFinding[] {
  const findings: FolderDirectionFinding[] = [];
  for (const entry of entries) {
    if (!LOWER_ROOTS.some(root => entry.path === root || entry.path.startsWith(`${root}/`))) continue;
    if (!/\.(?:ts|cts|mts)$/.test(entry.path)) continue;
    const importPattern = /(?:^|[\s;{])import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
    for (const match of entry.content.matchAll(importPattern)) {
      const specifier = match[1]!;
      if (isUpwardImport(specifier)) {
        findings.push({
          code: "upward-import",
          path: entry.path,
          specifier,
          message: `Lower layer ${entry.path} must not import upward from ${specifier}.`
        });
      }
    }
  }
  return findings;
}

function isUpwardImport(specifier: string): boolean {
  if (specifier.startsWith("@")) {
    return UPWARD_TARGETS.some(target => specifier === `@${target}` || specifier.startsWith(`@${target}/`));
  }
  const normalized = specifier.replaceAll("\\", "/");
  for (const target of UPWARD_TARGETS) {
    if (new RegExp(`(?:^|/)${target}(?:/|$)`).test(normalized.replace(/^\.\.?\//, ""))) {
      // Relative imports are only treated as violations when they escape into an upward target.
    }
  }
  if (!normalized.startsWith(".")) return false;
  const segments = normalized.split("/");
  // A relative import that names an upward target after leaving the lower layer.
  return segments.some(segment => UPWARD_TARGETS.includes(segment));
}

function walk(directory: string): string[] {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? walk(relative) : [relative];
  });
}

function main(): void {
  const entries: { path: string; content: string }[] = [];
  for (const root of LOWER_ROOTS) {
    for (const file of walk(root)) {
      if (!/\.(?:ts|cts|mts)$/.test(file)) continue;
      entries.push({ path: file, content: fs.readFileSync(path.join(ROOT, file), "utf8") });
    }
  }
  const findings = findFolderDirectionViolations(entries);
  if (findings.length === 0) {
    process.stdout.write("No upward imports from lower layers found.\n");
    return;
  }
  process.stderr.write("Upward imports from lower layers found:\n");
  for (const finding of findings) process.stderr.write(`- ${finding.path}: ${finding.specifier}\n`);
  process.exitCode = 1;
}

if (process.argv[1] && /check_folder_direction\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}