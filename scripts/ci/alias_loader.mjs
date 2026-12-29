import { register } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Module from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ALIASES = {
  "@core/": "src/core/",
  "@ui/": "src/ui/",
  "@topics/": "src/topics/",
  "@mastery/": "src/mastery/",
  "@curriculum/": "src/curriculum/",
  "@cas/": "src/cas/",
  "@mcq/": "src/mcq/",
  "@spatial/": "src/spatial_extensions/",
  "@vendor/": "src/vendor/",
  "@scripts/": "scripts/",
  "@test/": "test/",
  "@helpers/": "test/helpers/",
  "@contracts/": "types/"
};

register("./alias_resolver.mjs", import.meta.url);

const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  for (const [prefix, target] of Object.entries(ALIASES)) {
    if (request.startsWith(prefix)) {
      request = path.join(ROOT, target, request.slice(prefix.length));
      break;
    }
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};
