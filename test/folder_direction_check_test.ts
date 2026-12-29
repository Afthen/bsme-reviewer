import test from "node:test";
import assert from "node:assert/strict";
import { findFolderDirectionViolations } from "../scripts/ci/check_folder_direction.js";

test("folder direction check catches an upward import", () => {
  const findings = findFolderDirectionViolations([
    { path: "src/core/bad.ts", content: 'import { view } from "@ui/bad.js";\n' }
  ]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.code, "upward-import");
});