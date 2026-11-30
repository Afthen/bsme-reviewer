/**
 * Selects a deterministic test-file set from the canonical available inventory.
 * CI can run an explicit subset or exclude one suite for independent sharding.
 */
export function selectTestFiles(availableTestFiles, {
  requestedTestFiles = null,
  excludedTestFiles = []
} = {}) {
  if (!Array.isArray(availableTestFiles) ||
      (requestedTestFiles !== null && !Array.isArray(requestedTestFiles)) ||
      !Array.isArray(excludedTestFiles)) {
    throw new TypeError("Test-file selections must be arrays.");
  }

  const requested = requestedTestFiles === null
    ? [...availableTestFiles]
    : [...new Set(requestedTestFiles)];
  const excluded = [...new Set(excludedTestFiles)];
  const available = new Set(availableTestFiles);
  const unknown = [...new Set([...requested, ...excluded])]
    .filter(file => !available.has(file));

  if (unknown.length > 0) {
    throw new Error(`Unknown or unavailable test files: ${unknown.join(", ")}`);
  }

  const excludedSet = new Set(excluded);
  const selected = requested.filter(file => !excludedSet.has(file));
  if (selected.length === 0) {
    throw new Error("No test files selected. Set BSME_TEST_FILES or run the full suite.");
  }
  return selected;
}
