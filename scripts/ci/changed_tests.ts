import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { selectTestsForChangedPaths } from "./test_file_selection.js";

export function changedFilesSinceMain(): string[] | null {
  try {
    execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
    let base = "origin/main";
    try {
      execFileSync("git", ["rev-parse", "--verify", base], { stdio: "ignore" });
    } catch {
      base = "main";
      execFileSync("git", ["rev-parse", "--verify", base], { stdio: "ignore" });
    }
    const output = execFileSync("git", ["diff", "--name-only", base], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    return output.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  } catch {
    return null;
  }
}

export function selectChangedTests(changedFiles: readonly string[] | null): string[] | null {
  if (!Array.isArray(changedFiles) || changedFiles.length === 0) return null;
  const existing = changedFiles.filter(file => typeof file === "string" && fs.existsSync(file));
  if (existing.length === 0) return null;
  const selected = selectTestsForChangedPaths(existing, {
    fileExists: file => fs.existsSync(file)
  });
  return selected.length > 0 ? selected : null;
}
