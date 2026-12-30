import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());

test("PWA manifest and service worker assets exist", () => {
  assert.ok(fs.existsSync(path.join(root, "manifest.webmanifest")), "manifest missing");
  assert.ok(fs.existsSync(path.join(root, "sw.js")), "service worker missing");
  assert.ok(fs.existsSync(path.join(root, "icons", "icon-192.png")), "icon 192 missing");
  assert.ok(fs.existsSync(path.join(root, "icons", "icon-512.png")), "icon 512 missing");
});

test("PWA manifest uses the subpath-safe relative scope", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.ok(Array.isArray(manifest.icons));
  const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
  assert.ok(sizes.includes("192x192"), "missing 192 icon");
  assert.ok(sizes.includes("512x512"), "missing 512 icon");
});

test("service worker references relative scope and versioned cache", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /bsme-/);
  assert.match(sw, /build-manifest\.json/);
  assert.match(sw, /self\.location\.origin/);
});

test("service worker uses network-first freshness for navigations and app.js", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /isNavigation \|\| isAppEntry/);
  assert.match(sw, /fetch\(request, \{ cache: "no-store" \}\)/);
  // The navigation/app entry path must try the network before cache.
  assert.doesNotMatch(sw, /if \(cached\) return cached;\s*\n\s*try \{\s*\n\s*const network = await fetch\(request/);
});

test("index.html links the manifest and theme color", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /<link[^>]+rel="manifest"[^>]+href="\.\/manifest\.webmanifest"/);
  assert.match(html, /<meta[^>]+name="theme-color"/);
});
