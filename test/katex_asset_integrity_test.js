import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL(path, import.meta.url), "utf8");
const readBytes = path => readFile(new URL(path, import.meta.url));
const assets = [
    { path: "katex.min.css", url: "./node_modules/katex/dist/katex.min.css", tag: "link" },
    { path: "katex.min.js", url: "./node_modules/katex/dist/katex.min.js", tag: "script" },
    { path: "contrib/auto-render.min.js", url: "./node_modules/katex/dist/contrib/auto-render.min.js", tag: "script" }
];
test("pinned local KaTeX assets carry SRI computed from the installed package bytes", async () => {
    const html = await read("../index.html");
    const packageJson = JSON.parse(await read("../node_modules/katex/package.json"));
    assert.equal(packageJson.version, "0.19.1", "KaTeX package version must remain pinned");
    const tags = [...html.matchAll(/<(?:link|script)\b[^>]*>/g)].map(match => match[0]);
    assert.doesNotMatch(html, /cdn\.jsdelivr\.net/, "runtime math assets must not use a third-party CDN");
    for (const asset of assets) {
        const tag = tags.find(candidate => candidate.includes(asset.url));
        assert.ok(tag, "missing same-origin asset " + asset.url);
        const bytes = await readBytes("../node_modules/katex/dist/" + asset.path);
        const integrity = "sha384-" + createHash("sha384").update(bytes).digest("base64");
        assert.ok(tag.includes('integrity="' + integrity + '"'), "SRI must match installed bytes for " + asset.url);
        assert.ok(tag.includes('crossorigin="anonymous"'), "SRI crossorigin attribute is required");
        if (asset.tag === "script")
            assert.match(tag, /\bdefer\b/);
    }
    assert.ok(tags.findIndex(tag => tag.includes(assets[1].url)) < tags.findIndex(tag => tag.includes(assets[2].url)), "KaTeX core must load before auto-render");
});
test("architecture privacy contract records local math assets and no third-party CDN dependency", async () => {
    const readme = await read("../README.md");
    const architecture = await read("../docs/architecture.md");
    const privacy = await read("../docs/local-data-and-privacy.md");
    const combined = readme + "\n" + architecture + "\n" + privacy;
    assert.match(combined, /mastery.*(?:not uploaded|not sent|stays on this device)|(?:not uploaded|not sent).*mastery/is);
    assert.match(combined, /KaTeX.*(?:same-origin|local|locally)/is);
    assert.match(combined, /no third-party CDN|without a CDN|no CDN dependency/i);
    assert.match(combined, /offline.*(?:fallback|raw TeX)|(?:fallback|raw TeX).*offline/is);
});
