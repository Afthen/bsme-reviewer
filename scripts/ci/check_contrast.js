import fs from "node:fs";
import { auditThemeContrast } from "../../src/core/contrast.js";
const css = fs.readFileSync(new URL("../../styles/base.css", import.meta.url), "utf8");
const result = auditThemeContrast(css);
if (!result.success) {
    for (const issue of result.issues) {
        process.stderr.write(`[${issue.theme}] ${issue.foregroundToken} on ${issue.backgroundToken}: ${issue.ratio ?? "unresolved"} (minimum ${issue.minimum})\\n`);
    }
    process.exitCode = 1;
}
else {
    process.stdout.write(`Contrast audit passed for dark and light themes (${result.reports.length} text/surface pairs).\\n`);
}
