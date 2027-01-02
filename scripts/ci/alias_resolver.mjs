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
  "@test/": "test/",
  "@helpers/": "test/helpers/",
  "@contracts/": "types/"
});

export function resolve(specifier, context, nextResolve) {
  for (const [prefix, target] of Object.entries(ALIASES)) {
    if (!specifier.startsWith(prefix)) continue;
    const rest = specifier.slice(prefix.length);
    const queryIndex = rest.search(/[?#]/);
    const pathPart = queryIndex === -1 ? rest : rest.slice(0, queryIndex);
    const suffix = queryIndex === -1 ? "" : rest.slice(queryIndex);
    const absolute = path.join(ROOT, target, pathPart);
    return nextResolve(pathToFileURL(absolute).href + suffix, context);
  }
  return nextResolve(specifier, context);
}
