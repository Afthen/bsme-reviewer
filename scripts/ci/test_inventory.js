import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
function findDuplicates(values) {
    const seen = new Set();
    const duplicates = new Set();
    for (const value of values) {
        if (seen.has(value))
            duplicates.add(value);
        seen.add(value);
    }
    return [...duplicates].sort();
}
/** Discover every test-convention file, including helper suites. */
export function discoverTestFiles(rootDir) {
    const testRoots = ["test"];
    const discovered = [];
    function walk(directory) {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const absolutePath = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                walk(absolutePath);
            }
            else if (entry.isFile() && /(?:_test|\.test)\.js$/.test(entry.name)) {
                discovered.push(path.relative(rootDir, absolutePath).split(path.sep).join("/"));
            }
        }
    }
    for (const relativeRoot of testRoots) {
        const testRoot = path.join(rootDir, relativeRoot);
        if (!fs.existsSync(testRoot) || !fs.statSync(testRoot).isDirectory()) {
            if (relativeRoot === "test")
                throw new Error(`Test inventory root is missing: ${testRoot}`);
            continue;
        }
        walk(testRoot);
    }
    return discovered.sort();
}
/**
 * Reconcile the curated standalone inventory against discovered test files.
 * Helper suites must be explicitly mapped to one listed owner entry point.
 */
export function validateTestInventory({ listedTestFiles, discoveredTestFiles, helperTestFiles = {} } = {}) {
    if (!Array.isArray(listedTestFiles) || !Array.isArray(discoveredTestFiles) ||
        !helperTestFiles || typeof helperTestFiles !== "object" || Array.isArray(helperTestFiles)) {
        throw new TypeError("Test inventory inputs must be arrays and a helper-owner map.");
    }
    const helpers = Object.keys(helperTestFiles);
    const listedSet = new Set(listedTestFiles);
    const discoveredSet = new Set(discoveredTestFiles);
    const helperSet = new Set(helpers);
    const duplicateListed = findDuplicates(listedTestFiles);
    const duplicateDiscovered = findDuplicates(discoveredTestFiles);
    const stale = listedTestFiles.filter(file => !discoveredSet.has(file));
    const unclassified = discoveredTestFiles.filter(file => !listedSet.has(file) && !helperSet.has(file));
    const helpersAlsoListed = helpers.filter(file => listedSet.has(file));
    const missingHelpers = helpers.filter(file => !discoveredSet.has(file));
    const invalidOwners = Object.entries(helperTestFiles)
        .filter(([, owner]) => typeof owner !== "string" || !listedSet.has(owner))
        .map(([helper, owner]) => `${helper} -> ${String(owner)}`);
    const problems = [];
    if (duplicateListed.length)
        problems.push(`duplicate inventory entries: ${duplicateListed.join(", ")}`);
    if (duplicateDiscovered.length)
        problems.push(`duplicate discovered paths: ${duplicateDiscovered.join(", ")}`);
    if (stale.length)
        problems.push(`stale inventory paths: ${stale.join(", ")}`);
    if (unclassified.length)
        problems.push(`unclassified test files: ${unclassified.join(", ")}`);
    if (helpersAlsoListed.length)
        problems.push(`helper suites also listed as standalone: ${helpersAlsoListed.join(", ")}`);
    if (missingHelpers.length)
        problems.push(`missing helper suites: ${missingHelpers.join(", ")}`);
    if (invalidOwners.length)
        problems.push(`invalid helper owners: ${invalidOwners.join(", ")}`);
    if (problems.length) {
        throw new Error(`Test inventory integrity failure: ${problems.join("; ")}`);
    }
    return {
        standaloneCount: listedTestFiles.length,
        helperCount: helpers.length,
        discoveredCount: discoveredTestFiles.length
    };
}
/** Verify every helper is imported exactly once by its declared standalone owner. */
export function validateHelperImports(helperTestFiles, rootDir) {
    for (const [helper, owner] of Object.entries(helperTestFiles)) {
        const ownerPath = path.join(rootDir, owner);
        if (!fs.existsSync(ownerPath)) {
            throw new Error(`Helper owner file is missing: ${owner}`);
        }
        const source = ts.createSourceFile(ownerPath, fs.readFileSync(ownerPath, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
        if (source.parseDiagnostics.length > 0) {
            throw new Error(`Unable to parse helper owner source: ${owner}`);
        }
        const importPath = `./${path.posix.basename(helper)}`;
        const count = source.statements.filter(statement => ts.isImportDeclaration(statement) &&
            ts.isStringLiteral(statement.moduleSpecifier) &&
            statement.moduleSpecifier.text === importPath).length;
        if (count !== 1) {
            throw new Error(`Expected ${helper} to be imported exactly once by ${owner}; found ${count} references.`);
        }
    }
    return true;
}
