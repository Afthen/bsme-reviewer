import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
test("README clean-checkout local run generates the derived topic registry before serving", () => {
    const readme = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8");
    const section = readme.split("## Local static run")[1]?.split("\n## ")[0];
    assert.ok(section, "README must retain the supported local static-run section");
    const commands = [
        "npm ci",
        "npm run gen:registry",
        "python3 -m http.server 8000"
    ];
    const positions = commands.map(command => section.indexOf(command));
    assert.ok(positions.every(position => position >= 0), "README must document dependency install, registry generation, and static serving");
    assert.ok(positions[0] < positions[1] && positions[1] < positions[2], "Registry generation must precede the static server command");
    assert.match(section, /generated topic registry is derived output/i);
    assert.match(section, /do not open .*file:\/\//i);
});
