import { execFileSync, spawnSync } from "node:child_process";
if (process.argv.includes("--rest-only")) {
    process.env.BSME_EXCLUDE_TEST_FILES = "test/derivation_matrix_test.js";
}
const root = process.cwd();
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const trackedStatus = () => execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { cwd: root, encoding: "utf8" });
const before = trackedStatus();
const commands = [
    { label: "test suite", args: ["test"] },
    { label: "duplicate audit", args: ["run", "audit:duplicates"] },
    { label: "dead-code and registry audit", args: ["run", "audit:dead-code"] }
];
let failed = false;
for (const item of commands) {
    const result = spawnSync(npm, item.args, {
        cwd: root,
        env: process.env,
        encoding: "utf8",
        stdio: ["inherit", "pipe", "pipe"]
    });
    if (result.error || result.status !== 0) {
        process.stderr.write(`Audit failed: ${item.label}.\n`);
        if (result.stdout)
            process.stdout.write(result.stdout);
        if (result.stderr)
            process.stderr.write(result.stderr);
        if (result.error)
            process.stderr.write(result.error.message + "\n");
        process.exitCode = result.status ?? 1;
        failed = true;
        break;
    }
}
if (!failed) {
    const after = trackedStatus();
    if (before !== after) {
        const changed = after.split("\n").filter(Boolean);
        process.stderr.write("Read-only audit changed tracked files; refusing success.\n");
        process.stderr.write(changed.join("\n") + "\n");
        process.exitCode = 1;
    }
}
