"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("node:fs"), path = require("node:path");
function fmt(ms) { if (!Number.isSafeInteger(ms) || ms < 0)
    return "Unavailable"; const s = Math.round(ms / 1000); return s < 60 ? s + "s" : Math.floor(s / 60) + "m " + s % 60 + "s"; }
function buildSummary(r, o = {}) { const p = r.progress || {}, e = p.eta || {}; return ["## Agent workspace execution", "", "| Field | Value |", "|---|---|", "| Task | " + (r.taskId || "unknown") + " |", "| Execution | **" + (r.status || "unknown") + "** |", "| Stage | " + (p.currentStage || "unknown") + " (" + (p.completedStages || 0) + "/" + (p.totalStages || 0) + ") |", "| Elapsed | " + fmt(p.elapsedMs ?? r.durationMs) + " |", "| ETA | " + (e.estimatedFinishAt ? e.estimatedFinishAt + " (" + fmt(e.estimatedRemainingMs) + " remaining)" : "Unavailable — insufficient comparable evidence") + " |", "| ETA confidence | " + (e.confidence || "none") + " |", "| ETA basis | " + (e.basis || "insufficient-evidence") + " |", "| Budget deadline | " + (p.budgetDeadlineAt || "unknown") + " (hard limit, not ETA) |", "| Artifact upload | " + (o.artifactUpload || "unknown") + " |", "| Checkpoint verification | " + (o.checkpointVerification || "unknown") + " |", "| Requested SHA | " + (r.requestedCommitSha || "unknown") + " |", "| Checked-out SHA | " + (r.checkedOutCommitSha || "unknown") + " |", "", "Execution completion, artifact upload, and independent verification are separate states.", ""].join("\n"); }
function publishSummary({ outputDir, summaryPath, outcomes = {} }) { const value = buildSummary(JSON.parse(fs.readFileSync(path.join(outputDir, "result.json"), "utf8")), outcomes); if (summaryPath)
    fs.appendFileSync(summaryPath, value); return value; }
if (require.main === module)
    publishSummary({ outputDir: process.env.AGENT_WORKSPACE_OUTPUT, summaryPath: process.env.GITHUB_STEP_SUMMARY, outcomes: { artifactUpload: process.env.STEP_ARTIFACT_UPLOAD, checkpointVerification: process.env.STEP_VERIFY_CHECKPOINT } });
module.exports = { fmt, buildSummary, publishSummary };
