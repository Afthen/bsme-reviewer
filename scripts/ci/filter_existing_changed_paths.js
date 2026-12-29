import fs from "node:fs";
import { filterExistingChangedPaths } from "@scripts/ci/test_file_selection.js";
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => { input += chunk; });
process.stdin.on("end", () => {
    const changedPaths = input.split("\0").filter(Boolean);
    const existingFiles = filterExistingChangedPaths(changedPaths, candidate => {
        try {
            return fs.statSync(candidate).isFile();
        }
        catch (error) {
            if (error?.code === "ENOENT" || error?.code === "ENOTDIR")
                return false;
            throw error;
        }
    });
    if (existingFiles.length)
        process.stdout.write(existingFiles.map(file => `${file}\0`).join(""));
});
