import { changedFilesSinceMain, selectChangedTests } from "./changed_tests.js";

const changed = changedFilesSinceMain();
const selected = selectChangedTests(changed);

if (!selected) {
  console.log("[test:changed] Could not determine a non-empty changed test set; running full suite.");
  process.env.BSME_TEST_FILES = "";
} else {
  process.env.BSME_TEST_FILES = selected.join(" ");
  console.log(`[test:changed] Picked ${selected.length} tests.`);
}

await import("./run_tests.js");
