"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const { spawnSync } = require("node:child_process");
const [command, ...args] = process.argv.slice(2);
const executable = process.platform === "win32" && command === "npx" ? "npx.cmd" : command;
if (!command) {
    process.stderr.write("A command is required.\n");
    process.exit(2);
}
const result = spawnSync(executable, args, {
    cwd: process.cwd(),
    env: process.env,
    encoding: "utf8",
    stdio: ["inherit", "pipe", "pipe"]
});
if (result.error || result.status !== 0) {
    if (result.stdout)
        process.stdout.write(result.stdout);
    if (result.stderr)
        process.stderr.write(result.stderr);
    if (result.error)
        process.stderr.write(result.error.message + "\n");
    process.exitCode = result.status ?? 1;
}
