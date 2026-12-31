import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditThemeContrast } from "@core/contrast.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASE_CSS = path.join(ROOT, "styles", "base.css");
const MATERIAL_CSS = path.join(ROOT, "styles", "material3.css");

const baseCss = fs.readFileSync(BASE_CSS, "utf8");
const result = auditThemeContrast(baseCss);
if (!result.success) {
  for (const issue of result.issues) {
    process.stderr.write(`[${issue.theme}] ${issue.foregroundToken ?? ""} on ${issue.backgroundToken ?? ""}: ${issue.ratio ?? "unresolved"} (minimum ${issue.minimum ?? ""})\n`);
  }
  process.exitCode = 1;
}

const materialCss = fs.readFileSync(MATERIAL_CSS, "utf8");
const hexMatches = materialCss.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
if (hexMatches.length > 0) {
  process.stderr.write(`Raw colour values found in styles/material3.css: ${hexMatches.join(", ")}\n`);
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  process.stdout.write("Material 3 token check passed: Study surface styles use tokens and contrast is valid.\n");
}