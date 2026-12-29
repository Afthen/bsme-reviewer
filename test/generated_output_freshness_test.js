import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts/build/verify_generated_output_freshness.cjs");
function runVerifier(cwd) {
    return spawnSync(process.execPath, [SCRIPT], {
        cwd,
        encoding: "utf8",
        windowsHide: true
    });
}
function git(cwd, ...args) {
    return spawnSync("git", args, { cwd, encoding: "utf8", windowsHide: true });
}
test("generated-output freshness checks root app.js and every src JavaScript output, not TypeScript sources", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "generated-output-freshness-"));
    try {
        assert.equal(git(root, "init").status, 0);
        assert.equal(git(root, "config", "user.name", "Test").status, 0);
        assert.equal(git(root, "config", "user.email", "test@example.invalid").status, 0);
        fs.mkdirSync(path.join(root, "src/ui/problem"), { recursive: true });
        fs.mkdirSync(path.join(root, "src/core/problem"), { recursive: true });
        fs.copyFileSync(SCRIPT, path.join(root, "verify.cjs"));
        fs.writeFileSync(path.join(root, "app.js"), "export const app = 1;\n");
        fs.writeFileSync(path.join(root, "src/ui/problem/problem_view.js"), "export const view = 1;\n");
        fs.writeFileSync(path.join(root, "src/core/problem.ts"), "export const problem: number = 1;\n");
        assert.equal(git(root, "add", ".").status, 0);
        assert.equal(git(root, "commit", "-m", "baseline").status, 0);
        assert.equal(runVerifier(root).status, 0, "clean generated outputs should pass");
        fs.writeFileSync(path.join(root, "app.js"), "export const app = 2;\n");
        assert.equal(runVerifier(root).status, 1, "root app.js drift must fail");
        assert.equal(git(root, "checkout", "--", "app.js").status, 0);
        fs.writeFileSync(path.join(root, "src/ui/problem/problem_view.js"), "export const view = 2;\n");
        assert.equal(runVerifier(root).status, 1, "src JavaScript drift must fail");
        assert.equal(git(root, "checkout", "--", "src/ui/problem/problem_view.js").status, 0);
        fs.writeFileSync(path.join(root, "src/core/problem.ts"), "export const problem: number = 2;\n");
        assert.equal(runVerifier(root).status, 0, "TypeScript source edits are outside generated-output freshness");
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
