/**
 * TRACE command: isolated matrix-case process execution and bounded output.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseCase } from "@scripts/lib/trace_parse.js";
import { LIMITS } from "@scripts/lib/ctx_limits.js";
import { clip, fenced } from "@scripts/lib/ctx_text.js";
const TRACE_SCRIPT = fileURLToPath(new URL("../trace_case.js", import.meta.url));
export function handleTrace(arg, { remaining }) {
    if (!parseCase(arg)) {
        return { text: "[ERROR: TRACE needs a matrix case: topic[SI|US] relation -> target {tok:unit, ...} [seed=N]]\n", lines: 1 };
    }
    const r = spawnSync(process.execPath, [TRACE_SCRIPT, arg], {
        encoding: "utf8", timeout: LIMITS.TRACE_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024
    });
    const raw = `${r.stdout || ""}${r.stderr ? `\n[stderr]\n${r.stderr}` : ""}`.trim();
    const all = [...(r.error ? [`[TRACE failed: ${r.error.message}]`] : []), ...raw.split("\n").map(clip)];
    const cap = Math.min(remaining, LIMITS.MAX_TRACE_LINES);
    const shown = all.length > cap ? [...all.slice(0, Math.max(0, cap - 1)), `[output truncated at ${cap} lines]`] : all;
    return { text: fenced(`TRACE: ${arg}`, shown.join("\n")), lines: shown.length };
}
