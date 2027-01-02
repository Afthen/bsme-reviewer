import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// Patch Node's module resolver so require("@scripts/...") and require("@core/...") work
// under Deno, where the import map does not apply to CommonJS require().
const nodeModule = await import("node:module");
const Module = nodeModule.default ?? nodeModule;
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request: string, parent: unknown, isMain: boolean, options: unknown) {
  const aliases: Record<string, string> = {
    "@scripts/": path.join(ROOT, "scripts") + path.sep,
    "@core/": path.join(ROOT, "src", "core") + path.sep,
    "@ui/": path.join(ROOT, "src", "ui") + path.sep,
    "@topics/": path.join(ROOT, "src", "topics") + path.sep,
    "@mastery/": path.join(ROOT, "src", "mastery") + path.sep,
    "@curriculum/": path.join(ROOT, "src", "curriculum") + path.sep,
    "@cas/": path.join(ROOT, "src", "cas") + path.sep,
    "@mcq/": path.join(ROOT, "src", "mcq") + path.sep,
    "@spatial/": path.join(ROOT, "src", "spatial_extensions") + path.sep,
    "@vendor/": path.join(ROOT, "src", "vendor") + path.sep,
    "@helpers/": path.join(ROOT, "test", "helpers") + path.sep,
    "@test/": path.join(ROOT, "test") + path.sep,
    "@contracts/": path.join(ROOT, "types") + path.sep,
  };
  for (const [prefix, target] of Object.entries(aliases)) {
    if (request.startsWith(prefix)) {
      request = path.join(target, request.slice(prefix.length));
      break;
    }
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

export {};
