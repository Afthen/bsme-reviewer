"use strict";

const fs = require("node:fs");

for (const [name, filePath] of [
  ["app.js", "app.js"],
  ["src/ui/problem_view.js", "src/ui/problem_view.js"]
]) {
  const content = fs.readFileSync(filePath, "utf8");
  process.stdout.write("\\n@@BSME_GENERATED_FILE:" + name + ":BEGIN@@\\n");
  process.stdout.write(Buffer.from(content, "utf8").toString("base64"));
  process.stdout.write("\\n@@BSME_GENERATED_FILE:" + name + ":END@@\\n");
}
