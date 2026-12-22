import { execFileSync, spawnSync } from "node:child_process";
import { buildProfileCommands } from "./generated-output-profile-commands.mjs";

const profile = process.argv[2];
if (!profile || !/^[a-z0-9-]+$/.test(profile)) {
  throw new Error("A valid task profile name is required.");
}
const trustedTasks = JSON.parse(
  execFileSync("git", ["show", "origin/main:scripts/agent-workspace/tasks.json"], { encoding: "utf8" })
);
const task = trustedTasks.tasks?.[profile];
if (!task || !Array.isArray(task.commands)) {
  throw new Error(`Unknown generated-output profile: ${profile}`);
}
for (const command of buildProfileCommands(task)) {
  if (!Array.isArray(command.argv) || command.argv.length === 0) {
    throw new Error(`Invalid command definition: ${command.id}`);
  }
  const [program, ...args] = command.argv;
  const result = spawnSync(program, args, {
    stdio: "inherit",
    timeout: (command.timeoutSeconds || 300) * 1000
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Command ${command.id} failed with status ${result.status}.`);
  }
}
