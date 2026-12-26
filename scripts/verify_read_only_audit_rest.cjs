"use strict";

const { spawnSync } = require("node:child_process");
const path = require("node:path");

const REST_EXCLUDED_TEST_FILES = "test/derivation_matrix_test.js";

function buildRestAuditEnvironment(baseEnvironment = process.env) {
  return {
    ...baseEnvironment,
    BSME_EXCLUDE_TEST_FILES: REST_EXCLUDED_TEST_FILES,
  };
}

function runRestAudit() {
  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, "verify_read_only_audit.js")],
    {
      cwd: process.cwd(),
      env: buildRestAuditEnvironment(),
      stdio: "inherit",
    },
  );

  if (result.error) {
    process.stderr.write(`${result.error.message}\n`);
    process.exitCode = 1;
    return;
  }

  process.exitCode = result.status ?? 1;
}

if (require.main === module) runRestAudit();

module.exports = {
  REST_EXCLUDED_TEST_FILES,
  buildRestAuditEnvironment,
  runRestAudit,
};
