import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { assemblePagesPreview, PREVIEW_STORAGE_NAMESPACE, PREVIEW_STORAGE_ISOLATION_SCRIPT } from "../scripts/build/assemble_pages_preview.js";
async function addKatexFixture(root) {
    const packageRoot = path.join(root, "node_modules", "katex");
    const dist = path.join(packageRoot, "dist");
    await fs.mkdir(path.join(dist, "contrib"), { recursive: true });
    await fs.mkdir(path.join(dist, "fonts"), { recursive: true });
    await fs.writeFile(path.join(packageRoot, "package.json"), JSON.stringify({ version: "0.19.1" }));
    await fs.writeFile(path.join(dist, "katex.min.css"), "/* pinned css */");
    await fs.writeFile(path.join(dist, "katex.min.js"), "window.katex = {};");
    await fs.writeFile(path.join(dist, "contrib", "auto-render.min.js"), "window.renderMathInElement = () => {};");
    await fs.writeFile(path.join(dist, "fonts", "KaTeX_Main-Regular.woff2"), "font fixture");
}
async function fixture(t) {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "bsme-pages-preview-"));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    const main = path.join(root, "main");
    const dev = path.join(root, "dev");
    const output = path.join(root, "site");
    for (const dir of [main, dev])
        await fs.mkdir(dir, { recursive: true });
    await addKatexFixture(main);
    const document = title => "<!doctype html>" +
        '<html><head><title>' + title + '</title><link rel="stylesheet" href="styles/base.css"></head>' +
        '<body class="app"><script type="module" src="app.js"></script></body></html>';
    await fs.writeFile(path.join(main, "index.html"), document("Production"));
    await fs.writeFile(path.join(dev, "index.html"), document("Development"));
    await fs.writeFile(path.join(main, "app.js"), "window.build = 'production';");
    await fs.writeFile(path.join(dev, "app.js"), "window.build = 'development';");
    await fs.mkdir(path.join(main, "styles"));
    await fs.mkdir(path.join(dev, "styles"));
    await fs.writeFile(path.join(main, "styles", "base.css"), "body { color: black; }");
    await fs.writeFile(path.join(dev, "styles", "base.css"), "body { color: blue; }");
    await fs.mkdir(path.join(dev, ".git"));
    await fs.mkdir(path.join(dev, "node_modules"), { recursive: true });
    await fs.mkdir(path.join(dev, "tmp"));
    await fs.writeFile(path.join(dev, ".git", "config"), "git metadata");
    await fs.writeFile(path.join(dev, "node_modules", "unused.js"), "dependency");
    await fs.writeFile(path.join(dev, "tmp", "test_out.txt"), "temporary output");
    return { root, main, dev, output };
}
test("Pages assembly keeps main at root and places dev under an isolated preview path", async (t) => {
    const { main, dev, output } = await fixture(t);
    const result = await assemblePagesPreview({
        mainSource: main,
        devSource: dev,
        outputDir: output,
        mainSha: "15b12bafe5534c125e4511f0c4874a734aedb550",
        devSha: "bd9cb7738ab197509b7921ff6c7c79db30a6a100"
    });
    assert.equal(result.previewUrlPath, "/previews/dev/");
    assert.equal(await fs.readFile(path.join(output, "app.js"), "utf8"), "window.build = 'production';");
    assert.equal(await fs.readFile(path.join(output, "previews/dev/app.js"), "utf8"), "window.build = 'development';");
    assert.equal(await fs.readFile(path.join(output, "index.html"), "utf8"), await fs.readFile(path.join(main, "index.html"), "utf8"));
    assert.equal(await fs.readFile(path.join(output, ".nojekyll"), "utf8"), "");
    await assert.rejects(fs.access(path.join(output, "previews/dev/.git")));
    assert.equal(await fs.readFile(path.join(output, "node_modules/katex/dist/katex.min.js"), "utf8"), "window.katex = {};");
    assert.equal(await fs.readFile(path.join(output, "previews/dev/node_modules/katex/dist/katex.min.js"), "utf8"), "window.katex = {};");
    await assert.rejects(fs.access(path.join(output, "previews/dev/node_modules/unused.js")));
    await assert.rejects(fs.access(path.join(output, "previews/dev/tmp")));
    const previewHtml = await fs.readFile(path.join(output, "previews/dev/index.html"), "utf8");
    assert.match(previewHtml, /<title>\[Development Preview\] Development<\/title>/);
    assert.match(previewHtml, /DEVELOPMENT PREVIEW/);
    assert.match(previewHtml, /bd9cb773/);
    assert.match(previewHtml, /15b12baf/);
    assert.match(previewHtml, /href="\.\.\/\.\.\/index\.html"/);
    assert.ok(previewHtml.indexOf("bsme-preview-storage-isolation") < previewHtml.indexOf("</head>"));
    assert.ok(previewHtml.indexOf("</head>") < previewHtml.indexOf("DEVELOPMENT PREVIEW"));
    assert.match(previewHtml, /bsme-dev-preview-v1:/);
    assert.match(previewHtml, /window\.__BSME_PREVIEW_STORAGE_ISOLATED = true/);
    assert.match(previewHtml, /id="bsme-preview-app-loader"/);
    assert.match(previewHtml, /window\.__BSME_PREVIEW_STORAGE_ISOLATED !== true/);
    assert.match(previewHtml, /import\("\.\/app\.js"\)\.catch/);
    assert.match(previewHtml, /Production learner data remains isolated/);
    assert.doesNotMatch(previewHtml, /<script type="module" src="app\.js"><\/script>/);
    const metadata = JSON.parse(await fs.readFile(path.join(output, "previews/dev/preview-meta.json"), "utf8"));
    assert.equal(metadata.commit, "bd9cb7738ab197509b7921ff6c7c79db30a6a100");
    assert.equal(metadata.productionCommit, "15b12bafe5534c125e4511f0c4874a734aedb550");
    assert.equal(metadata.storageNamespace, PREVIEW_STORAGE_NAMESPACE);
});
test("Pages assembly publishes production from main alone when dev is absent", async (t) => {
    const { main, output } = await fixture(t);
    const mainSha = "15b12bafe5534c125e4511f0c4874a734aedb550";
    const result = await assemblePagesPreview({
        mainSource: main,
        outputDir: output,
        mainSha
    });
    assert.equal(result.productionSha, mainSha);
    assert.equal(result.developmentSha, null);
    assert.equal(result.previewDir, null);
    assert.equal(result.previewUrlPath, null);
    assert.equal(await fs.readFile(path.join(output, "index.html"), "utf8"), await fs.readFile(path.join(main, "index.html"), "utf8"));
    assert.equal(await fs.readFile(path.join(output, "app.js"), "utf8"), "window.build = 'production';");
    assert.equal(await fs.readFile(path.join(output, "node_modules/katex/dist/katex.min.js"), "utf8"), "window.katex = {};");
    assert.equal(await fs.readFile(path.join(output, ".nojekyll"), "utf8"), "");
    await assert.rejects(fs.access(path.join(output, "previews", "dev")));
    await assert.rejects(assemblePagesPreview({
        mainSource: main,
        outputDir: output,
        mainSha,
        devSha: "bd9cb7738ab197509b7921ff6c7c79db30a6a100"
    }), /devSha cannot be provided without a development source/);
});
test("preview storage shim partitions localStorage and IndexedDB without clearing production data", async () => {
    class MemoryStorage {
        values = new Map();
        get length() { return this.values.size; }
        key(index) { return [...this.values.keys()][index] ?? null; }
        getItem(key) { return this.values.has(String(key)) ? this.values.get(String(key)) : null; }
        setItem(key, value) { this.values.set(String(key), String(value)); }
        removeItem(key) { this.values.delete(String(key)); }
        clear() { this.values.clear(); }
    }
    const storage = new MemoryStorage();
    storage.setItem("mastery", "production-progress");
    const opened = [];
    const deleted = [];
    const database = {
        open(name) { opened.push(name); return { name }; },
        deleteDatabase(name) { deleted.push(name); return { name }; },
        async databases() {
            return [{ name: "mastery-db" }, { name: PREVIEW_STORAGE_NAMESPACE + "custom-db" }];
        }
    };
    const window = { localStorage: storage, indexedDB: database };
    vm.runInNewContext(PREVIEW_STORAGE_ISOLATION_SCRIPT, { window });
    assert.equal(window.localStorage.getItem("mastery"), null);
    window.localStorage.setItem("mastery", "preview-progress");
    window.localStorage.setItem("second", "preview-only");
    assert.equal(window.localStorage.getItem("mastery"), "preview-progress");
    assert.equal(window.localStorage.length, 2);
    assert.deepEqual([window.localStorage.key(0), window.localStorage.key(1)].sort(), ["mastery", "second"]);
    assert.equal(storage.getItem("mastery"), "production-progress");
    assert.equal(storage.getItem(PREVIEW_STORAGE_NAMESPACE + "mastery"), "preview-progress");
    storage.setItem("direct", "production-direct");
    assert.equal(window.localStorage.direct, undefined);
    window.localStorage.direct = "preview-direct";
    assert.equal(window.localStorage.direct, "preview-direct");
    assert.deepEqual(Object.keys(window.localStorage).sort(), ["direct", "mastery", "second"]);
    assert.equal(storage.getItem("direct"), "production-direct");
    assert.equal(storage.getItem(PREVIEW_STORAGE_NAMESPACE + "direct"), "preview-direct");
    window.indexedDB.open("custom-db", 1);
    window.indexedDB.deleteDatabase("old-db");
    assert.deepEqual(opened, [PREVIEW_STORAGE_NAMESPACE + "custom-db"]);
    assert.deepEqual(deleted, [PREVIEW_STORAGE_NAMESPACE + "old-db"]);
    const names = await window.indexedDB.databases();
    assert.deepEqual(names.map(entry => entry.name), ["custom-db"]);
    window.localStorage.clear();
    assert.equal(window.localStorage.length, 0);
    assert.equal(storage.getItem("mastery"), "production-progress");
});
test("Pages assembly rejects invalid inputs and malformed preview documents", async (t) => {
    const { main, dev, output } = await fixture(t);
    await assert.rejects(assemblePagesPreview({ mainSource: main, devSource: main, outputDir: output, mainSha: "15b12ba", devSha: "bd9cb77" }), /different directories/);
    await assert.rejects(assemblePagesPreview({ mainSource: main, devSource: dev, outputDir: output, mainSha: "not-a-sha", devSha: "bd9cb77" }), /mainSha must be a Git commit SHA/);
    await fs.writeFile(path.join(dev, "index.html"), "<html><head></head><body></body></html>");
    await assert.rejects(assemblePagesPreview({ mainSource: main, devSource: dev, outputDir: output, mainSha: "15b12ba", devSha: "bd9cb77" }), /missing its title element/);
});
test("preview fails closed when the browser refuses the storage override", () => {
    class MemoryStorage {
        values = new Map();
        get length() { return this.values.size; }
        key(index) { return [...this.values.keys()][index] ?? null; }
        getItem(key) { return this.values.has(String(key)) ? this.values.get(String(key)) : null; }
        setItem(key, value) { this.values.set(String(key), String(value)); }
        removeItem(key) { this.values.delete(String(key)); }
    }
    const lockedStorage = new MemoryStorage();
    lockedStorage.setItem("mastery", "production-progress");
    const window = {};
    Object.defineProperty(window, "localStorage", {
        configurable: false,
        enumerable: true,
        writable: false,
        value: lockedStorage
    });
    assert.throws(() => vm.runInNewContext(PREVIEW_STORAGE_ISOLATION_SCRIPT, { window }), /could not isolate localStorage/);
    assert.equal(window.__BSME_PREVIEW_STORAGE_ISOLATED, undefined);
    assert.equal(lockedStorage.getItem("mastery"), "production-progress");
});
test("Pages deployment is gated by exact-head release prerequisites and strict TypeScript output", async () => {
    const workflow = await fs.readFile(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
    assert.match(workflow, /workflow_run:/);
    assert.match(workflow, /branches:\s*\n\s*- main/);
    assert.doesNotMatch(workflow, /^\s*push:/m);
    for (const name of [
        "BSME Reviewer Tests",
        "UI Quality",
        "Browser Performance Baseline",
        "Spatial Diagram Visual Verification",
        "Statement Corpus Review"
    ]) {
        assert.ok(workflow.includes("- " + name), "deployment trigger omits " + name);
    }
    assert.match(workflow, /head_branch == 'main'/);
    assert.match(workflow, /needs\.validation_gate\.result == 'success'/);
    assert.doesNotMatch(workflow, /github\.event\.workflow_run\.conclusion == 'success'/);
    assert.match(workflow, /workflow_dispatch:/);
    assert.match(workflow, /github\.actor == github\.repository_owner/);
    assert.match(workflow, /WORKFLOW_SHA:/);
    assert.match(workflow, /MANUAL_SHA:/);
    assert.match(workflow, /actions: read/);
    assert.match(workflow, /Validate exact-head release prerequisites/);
    assert.match(workflow, /createCiVerificationPlan/);
    assert.match(workflow, /gh run list --repo "\$GITHUB_REPOSITORY" --branch main --commit/);
    assert.match(workflow, /select\(\.name == "full"\)/);
    assert.doesNotMatch(workflow, /actions\/workflows\/429662238\/runs/);
    assert.doesNotMatch(workflow, /Require successful exact-head CI for manual recovery/);
    assert.match(workflow, /git ls-remote/);
    assert.match(workflow, /npm run verify:types --prefix main-source/);
    assert.match(workflow, /npm run gen:registry --prefix main-source -- --check/);
    assert.match(workflow, /npm run gen:registry --prefix dev-source -- --check/);
    assert.match(workflow, /persist-credentials: false/);
    assert.match(workflow, /actions\/upload-pages-artifact@56afc609e74202658d3ffba0e8f6dda462b719fa/);
    assert.match(workflow, /actions\/deploy-pages@d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e/);
    assert.doesNotMatch(workflow, /npm test --prefix main-source/);
    assert.match(workflow, /Revalidate exact main head immediately before deployment/);
    assert.match(workflow, /Main advanced during the build; refusing to promote this artifact/);
});
test("deployment and browser performance verify generated registries without mutating them", async () => {
    const deploy = await fs.readFile(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
    const browser = await fs.readFile(new URL("../.github/workflows/browser-performance.yml", import.meta.url), "utf8");
    assert.match(deploy, /npm run gen:registry --prefix main-source -- --check/);
    assert.match(deploy, /npm run gen:registry --prefix dev-source -- --check/);
    assert.match(browser, /npm run gen:registry -- --check/);
    assert.match(browser, /"src\/\*\*"/);
});
