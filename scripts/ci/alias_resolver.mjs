import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const ALIASES = Object.freeze({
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
  "@helpers/": "test/helpers/",
  "@test/": "test/",
  "@contracts/": "types/"
});

export function resolve(specifier, context, nextResolve) {
  for (const [prefix, target] of Object.entries(ALIASES)) {
    if (!specifier.startsWith(prefix)) continue;
    const relative = specifier.slice(prefix.length);
    const absolute = path.join(ROOT, target, relative);
    return nextResolve(pathToFileURL(absolute).href, context);
  }
  return nextResolve(specifier, context);
}
