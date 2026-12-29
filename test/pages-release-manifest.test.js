import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const require = createRequire(import.meta.url);
const { createPagesReleaseManifest, serializePagesReleaseManifest, writePagesReleaseManifest } = require("../scripts/build/pages-release-manifest.cjs");
const repository = "Afthen/bsme-reviewer";
const sourceSha = "ABCDEF0123456789ABCDEF0123456789ABCDEF01";
test("Pages release identity records the exact repository and normalized source SHA", () => {
    assert.deepEqual(createPagesReleaseManifest({ repository, sourceSha }), {
        schemaVersion: 1,
        repository,
        sourceSha: sourceSha.toLowerCase()
    });
});
test("Pages release identity rejects abbreviated SHAs and malformed repository names", () => {
    assert.throws(() => createPagesReleaseManifest({ repository, sourceSha: "abc123" }), /40-character/);
    assert.throws(() => createPagesReleaseManifest({ repository: "not-a-repository", sourceSha }), /owner\/repository/);
});
test("Pages release manifest serialization is deterministic and newline-terminated", () => {
    const expected = JSON.stringify({
        schemaVersion: 1,
        repository,
        sourceSha: sourceSha.toLowerCase()
    }, null, 2) + "\n";
    assert.equal(serializePagesReleaseManifest({ repository, sourceSha }), expected);
    assert.equal(serializePagesReleaseManifest({ repository, sourceSha }), serializePagesReleaseManifest({ repository, sourceSha }));
});
test("Pages release manifest writes the exact identity to the artifact root", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "bsme-pages-release-"));
    try {
        const outputPath = path.join(directory, "release.json");
        const content = writePagesReleaseManifest({ outputPath, repository, sourceSha });
        assert.equal(readFileSync(outputPath, "utf8"), content);
        assert.deepEqual(JSON.parse(content), {
            schemaVersion: 1,
            repository,
            sourceSha: sourceSha.toLowerCase()
        });
    }
    finally {
        rmSync(directory, { recursive: true, force: true });
    }
});
