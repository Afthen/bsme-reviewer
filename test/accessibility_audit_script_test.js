import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const packageJson = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const lock = JSON.parse(fs.readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));
const script = fs.readFileSync(new URL("../scripts/browser/verify_accessibility.js", import.meta.url), "utf8");
test("axe-core is pinned consistently in package metadata and lockfile", () => {
    assert.equal(packageJson.devDependencies["axe-core"], "4.10.3");
    assert.equal(packageJson.scripts["audit:a11y"], "node scripts/browser/verify_accessibility.js");
    assert.equal(lock.packages[""].devDependencies["axe-core"], "4.10.3");
    assert.deepEqual(lock.packages["node_modules/axe-core"], {
        version: "4.10.3",
        resolved: "https://registry.npmjs.org/axe-core/-/axe-core-4.10.3.tgz",
        integrity: "sha512-Xm7bpRXnDSX2YE2YFfBk2FnF0ep6tmG7xPh8iHee8MIcrgq762Nkce856dYtJYLkuIoYZvGfTs/PbZhideTcEg==",
        dev: true,
        license: "MPL-2.0",
        engines: { node: ">=4" }
    });
});
test("browser accessibility baseline covers both responsive layouts and the declared WCAG tags", () => {
    for (const scenario of [
        "launcher",
        "problem",
        "mcq",
        "equation-selection",
        "unit-conversion"
    ]) {
        assert.match(script, new RegExp(`id: "${scenario}"`));
    }
    assert.match(script, /id: "desktop", viewport: \{ width: 1365, height: 900 \}/);
    assert.match(script, /id: "mobile", viewport: \{ width: 390, height: 844 \}/);
    for (const tag of ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]) {
        assert.ok(script.includes(`"${tag}"`), `Missing axe rule tag ${tag}`);
    }
    assert.match(script, /incomplete/);
    assert.match(script, /failureSummary/);
    assert.match(script, /visibleControls/);
    assert.match(script, /renderedStyleSamples/);
    assert.match(script, /outlineColor/);
    assert.match(script, /boxShadow/);
    assert.match(script, /backgroundColor/);
    assert.match(script, /diagnostic baseline only/i);
});
