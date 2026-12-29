import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanDeepRelativeImports } from "../scripts/ci/check_relative_imports.js";
test("repository has no deep relative cross-folder imports", () => {
    assert.deepEqual(scanDeepRelativeImports(process.cwd()), []);
});
test("deep relative import check catches a bad import", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "import-alias-check-"));
    try {
        const directory = path.join(root, "scripts", "bad");
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, "bad.ts"), "import { value } from \"../../other.js\";\n");
        const findings = scanDeepRelativeImports(root);
        assert.ok(findings.length > 0, "expected the bad import to be reported");
        assert.equal(findings[0]?.specifier, "../../other.js");
    }
    finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
