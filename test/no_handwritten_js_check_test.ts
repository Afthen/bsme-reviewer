import test from "node:test";
import assert from "node:assert/strict";
import { findForbiddenHandwrittenJs } from "../scripts/ci/check_no_handwritten_js.js";

test("hand-written JavaScript check catches a new tracked script", () => {
  const findings = findForbiddenHandwrittenJs(
    ["scripts/ci/injected.js"],
    { legacyUnpairedSources: [], legacyUnpairedOutsideSrcSources: [], excluded: { generatedManifestOutputs: [] } }
  );
  assert.ok(findings.length > 0);
  assert.equal(findings[0]?.code, "handwritten-javascript");
});

test("hand-written JavaScript check catches committed generated output", () => {
  const findings = findForbiddenHandwrittenJs(
    ["src/app.js"],
    { legacyUnpairedSources: [], legacyUnpairedOutsideSrcSources: [], excluded: { generatedManifestOutputs: ["src/app.js"] } }
  );
  assert.ok(findings.length > 0);
  assert.equal(findings[0]?.code, "committed-generated-output");
});