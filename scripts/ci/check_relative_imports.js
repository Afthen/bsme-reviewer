import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOTS = ["src", "scripts", "test", "types"];
const EXTENSIONS = new Set([".ts", ".cts", ".mts", ".js", ".cjs", ".mjs"]);
const SPECIFIER = /(?:from|import|require)\s*\(?['"]([^'"]+)['"]\)?/g;
export function scanDeepRelativeImports(rootDir) {
    const results = [];
    function walk(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const absolute = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                if (entry.name === "node_modules" || entry.name === ".git")
                    continue;
                walk(absolute);
                continue;
            }
            if (!EXTENSIONS.has(path.extname(entry.name)))
                continue;
            const source = fs.readFileSync(absolute, "utf8");
            const lines = source.split(/\r?\n/);
            lines.forEach((line, index) => {
                for (const match of line.matchAll(SPECIFIER)) {
                    const specifier = match[1];
                    const depth = (specifier.match(/\.\.\//g) ?? []).length;
                    if (depth >= 2) {
                        results.push({
                            file: path.relative(rootDir, absolute).replaceAll("\\", "/"),
                            line: index + 1,
                            specifier
                        });
                    }
                }
            });
        }
    }
    for (const root of ROOTS) {
        const directory = path.join(rootDir, root);
        if (fs.existsSync(directory))
            walk(directory);
    }
    return results.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}
function main() {
    const results = scanDeepRelativeImports(process.cwd());
    if (results.length === 0) {
        process.stdout.write("No deep relative imports found.\n");
        return;
    }
    process.stderr.write("Deep relative imports are not allowed; use a path alias:\n");
    for (const result of results) {
        process.stderr.write(`- ${result.file}:${result.line} ${result.specifier}\n`);
    }
    process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
    main();
}
