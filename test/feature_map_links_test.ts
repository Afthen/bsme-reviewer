import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOC = path.join(ROOT, "docs/feature-map.md");

// Matches doc references to browser scripts and unit tests, e.g.
// scripts/browser/verify_learner_journeys_browser.ts
// test/flow_state_test.ts
const REFERENCE = /(?:scripts\/browser\/[\w.-]+\.(?:js|ts)|test\/[\w.-]+\.(?:js|ts))/g;

test("every script and test named in docs/feature-map.md exists in the repo", () => {
  assert.ok(fs.existsSync(DOC), "docs/feature-map.md must exist");
  const doc = fs.readFileSync(DOC, "utf8");
  // matchAll returns iterator; collect unique captured paths.
  const seen = new Set<string>();
  for (const match of doc.matchAll(REFERENCE)) {
    seen.add(match[0]);
  }
  const missing: string[] = [];
  for (const reference of [...seen].sort()) {
    const absolute = path.join(ROOT, reference);
    if (!fs.existsSync(absolute)) missing.push(reference);
  }
  assert.ok(seen.size > 0, "the feature map must name at least one script or test");
  assert.deepEqual(
    missing,
    [],
    "docs/feature-map.md names a script or test that does not exist: " +
      missing.join(", ")
  );
});
