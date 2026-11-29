/**
 * God-file guard.
 *
 * Existing hotspots are grandfathered with explicit ceilings while they are
 * decomposed. New first-party modules over 500 lines require splitting or an
 * explicit, reviewed exception. Data catalogs and generated files are excluded.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const BASELINES = Object.freeze({
  "src/ui/mcq_view.js": 1210,
  "src/core/problem_gen.js": 635,
  "src/core/derivation.js": 580,
  "src/cas/units/scales.js": 1205,
  "src/cas/units/analysis.js": 885,
  "scripts/lib/ctx_tools.js": 935,
  "src/core/unit_sampler.js": 595,
  "src/ui/sidebar_view.js": 585,
  "scripts/fulfill_ctx.js": 930
});
const NEW_FILE_LIMIT = 500;
const EXCLUDED_DIRS = new Set(["node_modules", "vendor", "dist", "build", "generated"]);
const EXCLUDED_FILES = new Set(["src/topics/index.js", "src/mcq/index.js"]);

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!EXCLUDED_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      out.push(path.relative(ROOT, path.join(dir, entry.name)).replace(/\\/g, "/"));
    }
  }
  return out;
}

const files = [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "scripts"))];
const failures = [];
for (const file of files) {
  if (EXCLUDED_FILES.has(file)) continue;
  const count = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n").length;
  const budget = file === "app.js" ? 575 : BASELINES[file];
  if (budget != null && count > budget) {
    failures.push(`${file}: ${count} lines exceeds its ${budget}-line decomposition budget`);
  } else if (budget == null && count > NEW_FILE_LIMIT) {
    failures.push(`${file}: new module has ${count} lines; split it by responsibility (limit ${NEW_FILE_LIMIT})`);
  }
}
if (failures.length) {
  console.error("God-file guard failed:\n" + failures.map(x => " - " + x).join("\n"));
  process.exitCode = 1;
} else {
  console.log(`God-file guard passed (${files.length} first-party modules; legacy hotspots remain capped).`);
}
