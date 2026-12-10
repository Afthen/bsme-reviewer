import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const assets = [
  { url: "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css", integrity: "sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG", tag: "link" },
  { url: "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js", integrity: "sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE", tag: "script" },
  { url: "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/contrib/auto-render.min.js", integrity: "sha384-bjyGPfbij8/NDKJhSGZNP/khQVgtHUE5exjm4Ydllo42FwIgYsdLO2lXGmRBf5Mz", tag: "script" }
];

test("pinned KaTeX CDN assets carry their exact official SRI and anonymous CORS attributes", async () => {
  const html = await read("../index.html");
  const tags = [...html.matchAll(/<(?:link|script)\\b[^>]*>/g)].map(match => match[0]);
  const externalAssets = tags.filter(tag => /https:\\/\\/cdn\\.jsdelivr\\.net\\//.test(tag));
  assert.equal(externalAssets.length, 3, "only the three intentional KaTeX assets may be external");
  for (const asset of assets) {
    const tag = externalAssets.find(candidate => candidate.includes(asset.url));
    assert.ok(tag, "missing pinned asset " + asset.url);
    assert.ok(tag.includes('integrity="' + asset.integrity + '"'), "wrong or missing SRI for " + asset.url);
    assert.ok(tag.includes('crossorigin="anonymous"'), "missing anonymous CORS for " + asset.url);
    if (asset.tag === "script") assert.match(tag, /\\bdefer\\b/);
  }
  assert.ok(externalAssets[0].includes(assets[0].url), "KaTeX CSS remains first");
  assert.ok(externalAssets[1].includes(assets[1].url), "KaTeX core remains before auto-render");
  assert.ok(externalAssets[2].includes(assets[2].url), "auto-render remains after KaTeX core");
});

test("architecture privacy contract distinguishes local learner data from CDN request metadata", async () => {
  const readme = await read("../README.md");
  const architecture = await read("../docs/architecture.md");
  const combined = readme + "\\n" + architecture;
  assert.match(combined, /mastery.*(?:not uploaded|not sent|stays on this device)|(?:not uploaded|not sent).*mastery/is);
  assert.match(combined, /CDN.*(?:IP|request metadata)|(?:IP|request metadata).*CDN/is);
  assert.match(combined, /offline.*(?:fallback|raw TeX)|(?:fallback|raw TeX).*offline/is);
});
