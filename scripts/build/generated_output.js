import fs from "node:fs";
import path from "node:path";
/**
 * Compare generated content without writing in check mode. Returns a stable
 * repository-relative stale path, or null when the committed output is current.
 */
export function writeOrCheckGeneratedOutput(file, content, { checkOnly = false, cwd = process.cwd() } = {}) {
    if (checkOnly) {
        let current = null;
        try {
            current = fs.readFileSync(file, "utf8");
        }
        catch (error) {
            if (error?.code !== "ENOENT")
                throw error;
        }
        return current === content
            ? null
            : path.relative(cwd, file).split(path.sep).join("/");
    }
    fs.writeFileSync(file, content, "utf8");
    return null;
}
