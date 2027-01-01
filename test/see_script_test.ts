import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("see command is registered and backed by a TypeScript script", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(typeof pkg.scripts.see, "string");
  assert.ok(existsSync(new URL("../scripts/see.ts", import.meta.url)));
});