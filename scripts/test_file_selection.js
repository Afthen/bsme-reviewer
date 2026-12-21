/**
 * Selects a deterministic test-file set from the canonical available inventory.
 * CI can run an explicit subset or exclude one suite for independent sharding.
 */
export function selectTestFiles(availableTestFiles, {
  requestedTestFiles = null,
  excludedTestFiles = [],
  helperTestFiles = {}
} = {}) {
  if (!Array.isArray(availableTestFiles) ||
      (requestedTestFiles !== null && !Array.isArray(requestedTestFiles)) ||
      !Array.isArray(excludedTestFiles) ||
      !helperTestFiles || typeof helperTestFiles !== "object" || Array.isArray(helperTestFiles)) {
    throw new TypeError("Test-file selections must be arrays.");
  }

  const normalize = file => helperTestFiles[file] ?? file;
  const requested = requestedTestFiles === null
    ? [...availableTestFiles]
    : [...new Set(requestedTestFiles.map(normalize))];
  const excluded = [...new Set(excludedTestFiles.map(normalize))];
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

/**
 * Keep only changed paths that still resolve to regular files.
 * Added, modified, and rename-destination paths survive; deleted/old rename paths do not.
 */
export function filterExistingChangedPaths(changedPaths, fileExists) {
  if (!Array.isArray(changedPaths) || typeof fileExists !== "function") {
    throw new TypeError("Changed paths and a file-existence predicate are required.");
  }
  return changedPaths.filter(file => typeof file === "string" && file.length > 0 && fileExists(file));
}
