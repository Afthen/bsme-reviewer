import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MANIFEST_NAME = "build-manifest.json";
const VENDORED_PREFIX = "src/vendor/";

function walk(root: string, directory: string): string[] {
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) return [];
  return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) return walk(root, relative);
    return [relative];
  });
}

function outputPath(source: string): string | null {
  if (source.endsWith(".cts")) return source.slice(0, -4) + ".cjs";
  if (source.endsWith(".mts")) return source.slice(0, -4) + ".mjs";
  if (source.endsWith(".ts")) return source.slice(0, -3) + ".js";
  return null;
}

function hashFile(root: string, file: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex");
}

function isSource(file: string): boolean {
  if (!/\.(ts|cts|mts)$/.test(file)) return false;
  if (file.endsWith(".d.ts")) return false;
  if (file.startsWith(VENDORED_PREFIX)) return false;
  if (file.startsWith(".agents/")) return false;
  if (file.startsWith("test/types/")) return false;
  if (file.startsWith("bombadil/")) return false;
  return true;
}

function collectSources(root: string): string[] {
  const sources = ["app.ts"];
  for (const directory of ["src", "scripts", "test"]) {
    for (const file of walk(root, directory)) {
      if (isSource(file)) sources.push(file);
    }
  }
  return [...new Set(sources)].sort();
}

export function writeBuildManifest(root = ROOT): number {
  const entries = collectSources(root).map(source => {
    const output = outputPath(source);
    if (output === null) throw new Error(`No output path for ${source}`);
    const absoluteOutput = path.join(root, output);
    if (!fs.existsSync(absoluteOutput)) {
      throw new Error(`Missing build output for ${source}: ${output}`);
    }
    return {
      source,
      output,
      sourceHash: hashFile(root, source),
      outputHash: hashFile(root, output)
    };
  });
  fs.writeFileSync(
    path.join(root, MANIFEST_NAME),
    JSON.stringify({ schemaVersion: 1, entries }, null, 2) + "\n",
    "utf8"
  );
  return entries.length;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Wrote build manifest with ${writeBuildManifest()} entries.`);
}
