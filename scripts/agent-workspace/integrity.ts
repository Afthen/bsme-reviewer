import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";

interface ArtifactRecord {
  readonly path: string;
  readonly size: number;
  readonly sha256: string;
}

interface ArtifactManifest {
  readonly schemaVersion: 1;
  readonly files: readonly ArtifactRecord[];
  readonly totalBytes: number;
}

const MAX_ARTIFACT_FILES = 200;
const MAX_ARTIFACT_BYTES = 20 * 1024 * 1024;

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function readJson(filePath: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Expected a JSON object in " + path.basename(filePath) + ".");
  }
  return parsed as Record<string, unknown>;
}

function collectFiles(root: string): readonly ArtifactRecord[] {
  const records: ArtifactRecord[] = [];
  let totalBytes = 0;

  const visit = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      const stat = fs.lstatSync(absolute);
      if (stat.isSymbolicLink()) throw new Error("Artifact output contains a symbolic link.");
      if (stat.isDirectory()) {
        visit(absolute);
        continue;
      }
      if (!stat.isFile()) throw new Error("Artifact output contains a non-regular file.");
      const relative = path.relative(root, absolute).split(path.sep).join("/");
      if (relative === "artifact-manifest.json" || relative === "checkpoint.json") continue;
      const bytes = fs.readFileSync(absolute);
      totalBytes += bytes.byteLength;
      if (records.length >= MAX_ARTIFACT_FILES || totalBytes > MAX_ARTIFACT_BYTES) {
        throw new Error("Artifact output exceeds its file-count or total-size limit.");
      }
      records.push({ path: relative, size: bytes.byteLength, sha256: sha256(bytes) });
    }
  };

  visit(root);
  return records.sort((a, b) => a.path.localeCompare(b.path));
}

export function writeArtifactManifest(outputDirectory: string): ArtifactManifest {
  const root = fs.realpathSync(outputDirectory);
  const files = collectFiles(root);
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const manifest: ArtifactManifest = { schemaVersion: 1, files, totalBytes };
  fs.writeFileSync(path.join(root, "artifact-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", { encoding: "utf8" });
  return manifest;
}

export function verifyArtifactManifest(outputDirectory: string): boolean {
  const root = fs.realpathSync(outputDirectory);
  const manifest = readJson(path.join(root, "artifact-manifest.json"));
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.files)) return false;
  const expected = manifest.files as ArtifactRecord[];
  const actual = collectFiles(root);
  if (expected.length !== actual.length) return false;
  for (let index = 0; index < expected.length; index += 1) {
    const left = expected[index];
    const right = actual[index];
    if (!left || !right || left.path !== right.path || left.size !== right.size || left.sha256 !== right.sha256) return false;
  }
  return manifest.totalBytes === actual.reduce((sum, file) => sum + file.size, 0);
}

export function createCheckpoint(outputDirectory: string): void {
  const root = fs.realpathSync(outputDirectory);
  const requestBytes = fs.readFileSync(path.join(root, "request.json"));
  const resultBytes = fs.readFileSync(path.join(root, "result.json"));
  const manifestBytes = fs.readFileSync(path.join(root, "artifact-manifest.json"));
  const result = readJson(path.join(root, "result.json"));
  const manifest = readJson(path.join(root, "artifact-manifest.json"));
  const status = result.status === "success" || result.status === "rejected" ? result.status : "failure";
  const checkpoint = {
    schemaVersion: 1,
    checkpointId: (process.env.GITHUB_RUN_ID || "manual") + "-" + (process.env.GITHUB_RUN_ATTEMPT || "1"),
    status,
    createdAt: new Date().toISOString(),
    requestSha256: sha256(requestBytes),
    controllerCommitSha: process.env.CONTROLLER_SHA || null,
    requestedCommitSha: typeof result.requestedCommitSha === "string" ? result.requestedCommitSha : null,
    checkedOutCommitSha: typeof result.checkedOutCommitSha === "string" ? result.checkedOutCommitSha : null,
    result: { path: "result.json", size: resultBytes.byteLength, sha256: sha256(resultBytes) },
    manifestSha256: sha256(manifestBytes),
    artifacts: Array.isArray(manifest.files) ? manifest.files : [],
    nextAction: status === "success"
      ? "Independently inspect the patch and evidence, then apply accepted changes through a normal feature branch and PR."
      : "Inspect the failure result and bounded logs, correct the request or implementation, and retry with a new execution.",
  };
  fs.writeFileSync(path.join(root, "checkpoint.json"), JSON.stringify(checkpoint, null, 2) + "\n", { encoding: "utf8" });
}

export function verifyCheckpoint(outputDirectory: string): boolean {
  const root = fs.realpathSync(outputDirectory);
  if (!verifyArtifactManifest(root)) return false;
  const checkpoint = readJson(path.join(root, "checkpoint.json"));
  const requestBytes = fs.readFileSync(path.join(root, "request.json"));
  const resultBytes = fs.readFileSync(path.join(root, "result.json"));
  const manifestBytes = fs.readFileSync(path.join(root, "artifact-manifest.json"));
  const result = readJson(path.join(root, "result.json"));
  return checkpoint.schemaVersion === 1
    && checkpoint.requestSha256 === sha256(requestBytes)
    && checkpoint.manifestSha256 === sha256(manifestBytes)
    && typeof checkpoint.result === "object"
    && checkpoint.result !== null
    && !Array.isArray(checkpoint.result)
    && (checkpoint.result as Record<string, unknown>).sha256 === sha256(resultBytes)
    && checkpoint.status === result.status;
}

const mode = process.env.AGENT_WORKSPACE_INTEGRITY_MODE;
const outputDirectory = process.env.AGENT_WORKSPACE_OUTPUT;
if (mode && outputDirectory) {
  try {
    if (mode === "write") {
      writeArtifactManifest(outputDirectory);
      createCheckpoint(outputDirectory);
    } else if (mode === "verify") {
      if (!verifyCheckpoint(outputDirectory)) throw new Error("Artifact manifest or checkpoint integrity verification failed.");
    } else {
      throw new Error("Unknown workspace integrity mode.");
    }
  } catch (error) {
    process.exitCode = 1;
    process.stderr.write(error instanceof Error ? error.message + "\n" : String(error) + "\n");
  }
}
