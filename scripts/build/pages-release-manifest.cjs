#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("node:fs");
const path = require("node:path");
const SHA_PATTERN = /^[a-f0-9]{40}$/i;
const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
function createPagesReleaseManifest({ repository, sourceSha }) {
    if (typeof repository !== "string" || !REPOSITORY_PATTERN.test(repository)) {
        throw new TypeError("repository must be a GitHub owner/repository identifier.");
    }
    if (typeof sourceSha !== "string" || !SHA_PATTERN.test(sourceSha)) {
        throw new TypeError("sourceSha must be a full 40-character commit SHA.");
    }
    return Object.freeze({
        schemaVersion: 1,
        repository,
        sourceSha: sourceSha.toLowerCase()
    });
}
function serializePagesReleaseManifest(input) {
    return JSON.stringify(createPagesReleaseManifest(input), null, 2) + "\n";
}
function writePagesReleaseManifest({ outputPath, repository, sourceSha }) {
    if (typeof outputPath !== "string" || !outputPath.trim()) {
        throw new TypeError("outputPath must be a non-empty file path.");
    }
    const content = serializePagesReleaseManifest({ repository, sourceSha });
    fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
    fs.writeFileSync(outputPath, content, "utf8");
    return content;
}
if (require.main === module) {
    const [outputPath, repository, sourceSha] = process.argv.slice(2);
    try {
        writePagesReleaseManifest({ outputPath, repository, sourceSha });
    }
    catch (error) {
        process.stderr.write(String(error && error.message || error) + "\n");
        process.exitCode = 1;
    }
}
module.exports = {
    createPagesReleaseManifest,
    serializePagesReleaseManifest,
    writePagesReleaseManifest
};
