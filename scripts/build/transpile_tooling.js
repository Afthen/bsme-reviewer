/**
 * Deterministic JavaScript emitter for tooling and test TypeScript sources.
 * Keeps Node and test entrypoint paths unchanged while all hand-authored
 * sources under scripts/ and test/ are TypeScript.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIRECTORIES = ["scripts", "test"];
const SKIPPED_PREFIXES = ["test/types/", "scripts/build/transpile_tooling.js"];
function walk(directory) {
    const absolute = path.join(ROOT, directory);
    return fs.readdirSync(absolute, { withFileTypes: true }).flatMap(entry => {
        const relative = path.posix.join(directory, entry.name);
        return entry.isDirectory() ? walk(relative) : [relative];
    });
}
function outputPath(source) {
    if (source.endsWith(".cts"))
        return source.slice(0, -4) + ".cjs";
    if (source.endsWith(".mts"))
        return source.slice(0, -4) + ".mjs";
    if (source.endsWith(".ts"))
        return source.slice(0, -3) + ".js";
    return null;
}
export function transpileTooling() {
    let emitted = 0;
    for (const directory of DIRECTORIES) {
        for (const sourcePath of walk(directory)) {
            if (SKIPPED_PREFIXES.some(prefix => sourcePath.startsWith(prefix)))
                continue;
            const targetPath = outputPath(sourcePath);
            if (targetPath === null)
                continue;
            const source = fs.readFileSync(path.join(ROOT, sourcePath), "utf8");
            const result = ts.transpileModule(source, {
                fileName: sourcePath,
                reportDiagnostics: false,
                compilerOptions: {
                    target: ts.ScriptTarget.ES2022,
                    module: sourcePath.endsWith(".cts") ? ts.ModuleKind.CommonJS : ts.ModuleKind.ESNext,
                    removeComments: false,
                    importHelpers: false
                }
            });
            fs.writeFileSync(path.join(ROOT, targetPath), result.outputText);
            emitted++;
        }
    }
    return emitted;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const count = transpileTooling();
    console.log(`Emitted ${count} tooling/test JavaScript files.`);
}
