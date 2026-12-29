"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const crypto = require("node:crypto");
const fs = require("node:fs");
const DISPATCH_MARKER = "<!-- main-checkpoint-integration:v1 -->";
const START_MARKER = "<!-- main-checkpoint:start -->";
const END_MARKER = "<!-- main-checkpoint:end -->";
const MAX_ISSUE_BYTES = 64 * 1024;
const MAX_CHECKPOINT_BYTES = 16 * 1024;
const SHA_PATTERN = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
function fail(message) {
    throw new Error(message);
}
function extractRequestJson(body) {
    if (typeof body !== "string" || Buffer.byteLength(body, "utf8") > MAX_ISSUE_BYTES) {
        fail("issue body is missing or exceeds 64 KiB.");
    }
    const first = body.indexOf(DISPATCH_MARKER);
    if (first < 0 || body.indexOf(DISPATCH_MARKER, first + DISPATCH_MARKER.length) >= 0) {
        fail("issue body must contain exactly one main-checkpoint dispatch marker.");
    }
    if (first > 0 && body[first - 1] !== "\n") {
        fail("dispatch marker must begin on its own line.");
    }
    const suffix = body.slice(first + DISPATCH_MARKER.length);
    if (!suffix.startsWith("\n```json\n")) {
        fail("dispatch marker must be followed immediately by one fenced JSON request.");
    }
    const payloadStart = "\n```json\n".length;
    const close = suffix.indexOf("\n```", payloadStart);
    if (close < 0 || suffix.slice(close + 4).trim() !== "") {
        fail("dispatch request must be one complete fenced JSON block at end of issue body.");
    }
    return suffix.slice(payloadStart, close);
}
function validateCheckpointMarkdown(markdown) {
    if (typeof markdown !== "string" || !markdown.trim()) {
        fail("checkpointMarkdown must be non-empty Markdown.");
    }
    if (Buffer.byteLength(markdown, "utf8") > MAX_CHECKPOINT_BYTES) {
        fail("checkpointMarkdown exceeds 16 KiB.");
    }
    if (markdown.includes("\r") || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(markdown)) {
        fail("checkpointMarkdown contains unsupported control characters.");
    }
    if (!markdown.startsWith("## Current operational checkpoint")) {
        fail("checkpointMarkdown must begin with the operational checkpoint heading.");
    }
    if (/^#\s/m.test(markdown) || markdown.includes(START_MARKER) || markdown.includes(END_MARKER) ||
        markdown.includes(DISPATCH_MARKER)) {
        fail("checkpointMarkdown contains an out-of-scope heading or reserved marker.");
    }
    return markdown.trimEnd();
}
function validateIssueRequest({ body, actor, issueAuthor, issueTitle, issueState, isPullRequest, repositoryOwner, currentMainSha }) {
    const sameOwner = value => typeof value === "string" &&
        value.toLowerCase() === String(repositoryOwner || "").toLowerCase();
    if (!sameOwner(actor) || !sameOwner(issueAuthor)) {
        fail("main checkpoint integration is restricted to an owner-triggered, owner-authored issue.");
    }
    if (typeof issueTitle !== "string" || !issueTitle.startsWith("[MAIN CHECKPOINT]")) {
        fail("owning issue title must begin with [MAIN CHECKPOINT].");
    }
    if (issueState !== "open" || isPullRequest === true || isPullRequest === "true") {
        fail("dispatch must come from an open issue, not a pull request.");
    }
    const request = JSON.parse(extractRequestJson(body));
    if (!request || typeof request !== "object" || Array.isArray(request)) {
        fail("dispatch request must be a JSON object.");
    }
    const allowed = ["schemaVersion", "requestId", "expectedMainSha", "mode", "checkpointMarkdown"];
    if (Object.keys(request).some(key => !allowed.includes(key))) {
        fail("dispatch request contains unknown fields.");
    }
    if (request.schemaVersion !== 1) {
        fail("schemaVersion must equal 1.");
    }
    if (typeof request.requestId !== "string" || !/^[a-f0-9]{16,64}$/i.test(request.requestId)) {
        fail("requestId must be a unique 16- to 64-character hexadecimal identifier.");
    }
    if (typeof request.expectedMainSha !== "string" || !SHA_PATTERN.test(request.expectedMainSha)) {
        fail("expectedMainSha must be an exact 40- or 64-character Git SHA.");
    }
    if (typeof currentMainSha !== "string" || !SHA_PATTERN.test(currentMainSha) ||
        request.expectedMainSha.toLowerCase() !== currentMainSha.toLowerCase()) {
        fail("main advanced or expectedMainSha does not match the current main ref.");
    }
    if (request.mode !== "integrate" && request.mode !== "validate_only") {
        fail("mode must be integrate or validate_only.");
    }
    const checkpointMarkdown = validateCheckpointMarkdown(request.checkpointMarkdown);
    const canonical = JSON.stringify({
        schemaVersion: 1,
        requestId: request.requestId.toLowerCase(),
        expectedMainSha: request.expectedMainSha.toLowerCase(),
        mode: request.mode,
        checkpointMarkdown
    });
    return {
        schemaVersion: 1,
        expectedMainSha: request.expectedMainSha.toLowerCase(),
        mode: request.mode,
        checkpointMarkdown,
        requestSha256: crypto.createHash("sha256").update(canonical, "utf8").digest("hex")
    };
}
function countOccurrences(source, token) {
    return source.split(token).length - 1;
}
function findMarkdownHeadingOffsets(source, headingPattern, startAt) {
    const offsets = [];
    const lines = source.split("\n");
    let offset = 0;
    let fence = null;
    for (const line of lines) {
        const opening = line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
        const closing = line.match(/^ {0,3}(\x60{3,}|~{3,})\s*$/);
        if (fence) {
            if (closing && closing[1][0] === fence.character && closing[1].length >= fence.length) {
                fence = null;
            }
        }
        else if (opening) {
            fence = { character: opening[1][0], length: opening[1].length };
        }
        else if (offset >= startAt && headingPattern.test(line)) {
            offsets.push(offset);
        }
        offset += line.length + 1;
    }
    return offsets;
}
function renderReadmeCheckpoint(readme, checkpointMarkdown) {
    if (typeof readme !== "string")
        fail("README source must be text.");
    const checkpoint = validateCheckpointMarkdown(checkpointMarkdown);
    if (countOccurrences(readme, "## Current operational checkpoint") !== 1) {
        fail("README must contain exactly one operational checkpoint heading.");
    }
    const starts = countOccurrences(readme, START_MARKER);
    const ends = countOccurrences(readme, END_MARKER);
    if (starts === 0 && ends === 0) {
        if (countOccurrences(readme, "## Current operational checkpoint") !== 1) {
            fail("README must contain exactly one operational checkpoint heading.");
        }
        const start = readme.indexOf("## Current operational checkpoint");
        const endHeadings = findMarkdownHeadingOffsets(readme, /^# BSME Reviewer\s*$/, start);
        if (endHeadings.length !== 1) {
            fail("README checkpoint end boundary is missing or ambiguous.");
        }
        const endHeading = endHeadings[0];
        return readme.slice(0, start) +
            START_MARKER + "\n" + checkpoint + "\n" + END_MARKER + "\n" +
            readme.slice(endHeading);
    }
    if (starts !== 1 || ends !== 1) {
        fail("README must contain exactly one start and end checkpoint marker.");
    }
    const start = readme.indexOf(START_MARKER);
    const end = readme.indexOf(END_MARKER);
    if (end <= start || readme.indexOf("## Current operational checkpoint", start) < 0 ||
        readme.indexOf("## Current operational checkpoint", start) > end) {
        fail("README checkpoint markers are out of order or do not enclose the checkpoint.");
    }
    const contentStart = start + START_MARKER.length;
    return readme.slice(0, contentStart) + "\n" + checkpoint + "\n" + readme.slice(end);
}
function main() {
    const mode = process.argv[2];
    if (mode === "validate") {
        const request = validateIssueRequest({
            body: process.env.ISSUE_BODY,
            actor: process.env.DISPATCH_ACTOR,
            issueAuthor: process.env.ISSUE_AUTHOR,
            issueTitle: process.env.ISSUE_TITLE,
            issueState: process.env.ISSUE_STATE,
            isPullRequest: process.env.ISSUE_IS_PULL_REQUEST,
            repositoryOwner: process.env.REPOSITORY_OWNER,
            currentMainSha: process.env.CURRENT_MAIN_SHA
        });
        const outputPath = process.env.REQUEST_OUTPUT_PATH;
        if (!outputPath)
            fail("REQUEST_OUTPUT_PATH is required.");
        fs.writeFileSync(outputPath, JSON.stringify(request, null, 2) + "\n");
        if (process.env.GITHUB_OUTPUT) {
            fs.appendFileSync(process.env.GITHUB_OUTPUT, "expected_main_sha=" + request.expectedMainSha + "\n" +
                "mode=" + request.mode + "\n" +
                "request_sha256=" + request.requestSha256 + "\n");
        }
        return;
    }
    if (mode === "render") {
        const requestPath = process.env.REQUEST_PATH;
        const readmePath = process.env.README_PATH;
        if (!requestPath || !readmePath)
            fail("REQUEST_PATH and README_PATH are required.");
        const request = JSON.parse(fs.readFileSync(requestPath, "utf8"));
        const current = fs.readFileSync(readmePath, "utf8");
        fs.writeFileSync(readmePath, renderReadmeCheckpoint(current, request.checkpointMarkdown));
        return;
    }
    fail("Usage: main_checkpoint_controller.cjs validate|render");
}
if (require.main === module) {
    try {
        main();
    }
    catch (error) {
        process.stderr.write(String(error && error.message || error) + "\n");
        process.exitCode = 1;
    }
}
module.exports = {
    DISPATCH_MARKER,
    START_MARKER,
    END_MARKER,
    extractRequestJson,
    validateCheckpointMarkdown,
    validateIssueRequest,
    renderReadmeCheckpoint,
    findMarkdownHeadingOffsets
};
