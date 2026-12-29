import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeBuildManifest } from "@scripts/build/write_build_manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts/build/verify_generated_output_freshness.cjs");

function hash(content: string): string {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

function runVerifier(cwd: string) {
  return spawnSync(process.execPath, [SCRIPT], {
    cwd,
    encoding: "utf8",
    windowsHide: true
  });
}

function makeTempRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-output-freshness-"));
  fs.writeFileSync(path.join(root, "app.ts"), "export const app: number = 1;\n");
  fs.writeFileSync(path.join(root, "app.js"), "export const app = 1;\n");
  const manifest = {
    schemaVersion: 1,
    entries: [{
      source: "app.ts",
      output: "app.js",
      sourceHash: hash("export const app: number = 1;\n"),
      outputHash: hash("export const app = 1;\n")
    }]
  };
  fs.writeFileSync(path.join(root, "build-manifest.json"), JSON.stringify(manifest));
  return root;
}

test("generated-output freshness verifies every hashed build output and rejects a missing output", () => {
  const root = makeTempRoot();
  try {
    assert.equal(runVerifier(root).status, 0, "a complete manifest should pass");
    fs.rmSync(path.join(root, "app.js"));
    const missing = runVerifier(root);
    assert.equal(missing.status, 1, "a missing build output must fail");
    assert.match(missing.stderr, /Missing build output app\.js/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("generated-output freshness rejects changed source or changed output hashes", () => {
  const root = makeTempRoot();
  try {
    fs.writeFileSync(path.join(root, "app.js"), "export const app = 2;\n");
    const changedOutput = runVerifier(root);
    assert.equal(changedOutput.status, 1);
    assert.match(changedOutput.stderr, /Build output hash changed app\.js/);

    fs.writeFileSync(path.join(root, "app.js"), "export const app = 1;\n");
    fs.writeFileSync(path.join(root, "app.ts"), "export const app: number = 2;\n");
    const changedSource = runVerifier(root);
    assert.equal(changedSource.status, 1);
    assert.match(changedSource.stderr, /Source hash changed app\.ts/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("generated-output freshness rejects a missing manifest", () => {
  const root = makeTempRoot();
  try {
    fs.rmSync(path.join(root, "build-manifest.json"));
    const result = runVerifier(root);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Missing build-manifest\.json/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("build manifest writer fails when TypeScript source has no build output", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "write-build-manifest-"));
  try {
    fs.writeFileSync(path.join(root, "app.ts"), "export {};\n");
    assert.throws(() => writeBuildManifest(root), /Missing build output for app\.ts: app\.js/);
    fs.writeFileSync(path.join(root, "app.js"), "export {};\n");
    assert.equal(writeBuildManifest(root), 1);
    assert.ok(fs.existsSync(path.join(root, "build-manifest.json")));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
