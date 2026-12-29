"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_child_process_1 = require("node:child_process");
const result = (0, node_child_process_1.spawnSync)("git", [
    "diff",
    "--name-only",
    "HEAD",
    "--",
    "app.js",
    ":(glob)src/**/*.js"
], {
    cwd: process.cwd(),
    encoding: "utf8",
    windowsHide: true
});
if (result.error || result.status !== 0) {
    process.stderr.write("Unable to inspect generated browser output freshness.\n");
    if (result.stderr)
        process.stderr.write(result.stderr);
    if (result.error)
        process.stderr.write(result.error.message + "\n");
    process.exitCode = 1;
}
else {
    const changed = result.stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    if (changed.length) {
        process.stderr.write("Generated browser JavaScript is stale relative to its TypeScript source:\n");
        for (const file of changed)
            process.stderr.write("- " + file + "\n");
        process.exitCode = 1;
    }
    else {
        process.stdout.write("Verified root app.js and all tracked src/**/*.js outputs are current.\n");
    }
}
