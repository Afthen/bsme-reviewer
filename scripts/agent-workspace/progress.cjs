"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("node:fs"), path = require("node:path");
function median(a) { const s = a.slice().sort((x, y) => x - y), m = Math.floor(s.length / 2); return !s.length ? null : s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); }
function createProgress(o) { const now = o.now || new Date(), stamp = now.toISOString(), elapsed = Math.max(0, Math.floor(o.elapsedMs)), samples = (o.durationHistoryMs || []).filter(x => Number.isSafeInteger(x) && x >= 1000 && x <= 18000000).slice(-20); let total = null, basis = "insufficient-evidence", confidence = "none"; if (samples.length >= 3) {
    total = median(samples);
    basis = "median-of-" + samples.length + "-same-profile-successful-runs";
    confidence = samples.length >= 5 ? "high" : "medium";
}
else if (o.completedCommands > 0 && o.commands?.length) {
    const all = o.commands.reduce((n, c) => n + c.timeoutSeconds, 0), done = o.commands.slice(0, o.completedCommands).reduce((n, c) => n + c.timeoutSeconds, 0);
    if (all && done) {
        total = Math.round(elapsed * all / done);
        basis = "current-run-extrapolation-weighted-by-configured-command-timeouts";
        confidence = "low";
    }
} const rem = o.status === "completed" ? 0 : o.status === "failed" || o.status === "rejected" ? null : total === null ? null : Math.max(0, total - elapsed); return { schemaVersion: 1, taskId: o.taskId || null, status: o.status || "running", currentStage: o.currentStage || "initializing", stageIndex: o.stageIndex || 0, totalStages: o.totalStages || 0, completedStages: o.completedStages || 0, startedAt: o.startedAt, lastProgressAt: stamp, elapsedMs: elapsed, timeBudgetSeconds: o.timeBudgetSeconds, budgetDeadlineAt: new Date(Date.parse(o.startedAt) + o.timeBudgetSeconds * 1000).toISOString(), eta: { estimatedTotalMs: total, estimatedRemainingMs: rem, estimatedFinishAt: rem === null ? null : new Date(Date.parse(stamp) + rem).toISOString(), confidence, basis, sampleCount: samples.length } }; }
function writeProgress(dir, p) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "progress.json"), JSON.stringify(p, null, 2) + "\n"); return p; }
module.exports = { median, createProgress, writeProgress };
