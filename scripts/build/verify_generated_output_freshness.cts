import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, "build-manifest.json");

interface ManifestEntry {
  source: string;
  output: string;
  sourceHash: string;
  outputHash: string;
}

interface Manifest {
  schemaVersion: number;
  entries: ManifestEntry[];
}

function hashFile(file: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, file))).digest("hex");
}

function fail(message: string): never {
  process.stderr.write(message + "\n");
  process.exit(1);
}

if (!fs.existsSync(MANIFEST_PATH)) {
  fail("Missing build-manifest.json. Run npm run build first.");
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as Manifest;
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.entries)) {
  fail("Invalid build manifest.");
}

for (const entry of manifest.entries) {
  const sourcePath = path.join(ROOT, entry.source);
  const outputPath = path.join(ROOT, entry.output);
  if (!fs.existsSync(sourcePath)) fail(`Missing source ${entry.source}`);
  if (!fs.existsSync(outputPath)) fail(`Missing build output ${entry.output}`);
  if (hashFile(entry.source) !== entry.sourceHash) fail(`Source hash changed ${entry.source}`);
  if (hashFile(entry.output) !== entry.outputHash) fail(`Build output hash changed ${entry.output}`);
}

process.stdout.write(`Verified ${manifest.entries.length} generated build outputs against build-manifest.json.\n`);
