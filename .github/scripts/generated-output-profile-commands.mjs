export function buildProfileCommands(task) {
  if (!task || !Array.isArray(task.commands)) {
    throw new Error("A registered task with a command list is required.");
  }
  const browserInstall = task.requiresChromium
    ? [{
        id: "install-chromium",
        argv: ["node", "node_modules/playwright-core/cli.js", "install", "--with-deps", "chromium"],
        timeoutSeconds: 300
      }]
    : [];
  return [...browserInstall, ...task.commands];
}
