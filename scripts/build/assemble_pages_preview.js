import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const EXCLUDED_PATH_SEGMENTS = new Set([".git", "node_modules", "tmp"]);
export const PREVIEW_STORAGE_NAMESPACE = "bsme-dev-preview-v1:";
export const PREVIEW_STORAGE_ISOLATION_SCRIPT = String.raw `(() => {
  "use strict";
  const prefix = "bsme-dev-preview-v1:";
  const nativeStorage = window.localStorage;
  const nativeGet = nativeStorage.getItem.bind(nativeStorage);
  const nativeSet = nativeStorage.setItem.bind(nativeStorage);
  const nativeRemove = nativeStorage.removeItem.bind(nativeStorage);
  const nativeKey = nativeStorage.key.bind(nativeStorage);
  const previewKeys = () => {
    const keys = [];
    for (let index = 0; index < nativeStorage.length; index++) {
      const key = nativeKey(index);
      if (key && key.startsWith(prefix)) keys.push(key.slice(prefix.length));
    }
    return keys;
  };
  const scopedStorage = new Proxy(nativeStorage, {
    get(target, property) {
      if (property === "getItem") return key => nativeGet(prefix + String(key));
      if (property === "setItem") return (key, value) => nativeSet(prefix + String(key), value);
      if (property === "removeItem") return key => nativeRemove(prefix + String(key));
      if (property === "clear") return () => previewKeys().forEach(key => nativeRemove(prefix + key));
      if (property === "key") return index => previewKeys()[index] ?? null;
      if (property === "length") return previewKeys().length;
      if (typeof property === "string" &&
          !["constructor", "getItem", "setItem", "removeItem", "clear", "key", "length"].includes(property)) {
        return nativeGet(prefix + property) ?? undefined;
      }
      return Reflect.get(target, property, target);
    },
    set(target, property, value) {
      if (typeof property !== "string") return Reflect.set(target, property, value, target);
      if (["constructor", "getItem", "setItem", "removeItem", "clear", "key", "length"].includes(property)) return false;
      nativeSet(prefix + property, value);
      return true;
    },
    deleteProperty(target, property) {
      if (typeof property !== "string") return Reflect.deleteProperty(target, property);
      if (["constructor", "getItem", "setItem", "removeItem", "clear", "key", "length"].includes(property)) return false;
      nativeRemove(prefix + property);
      return true;
    },
    has(target, property) {
      if (typeof property === "string" &&
          !["constructor", "getItem", "setItem", "removeItem", "clear", "key", "length"].includes(property)) {
        return nativeGet(prefix + property) !== null;
      }
      return Reflect.has(target, property);
    },
    ownKeys() {
      return previewKeys();
    },
    getOwnPropertyDescriptor(target, property) {
      if (typeof property === "string" && previewKeys().includes(property)) {
        return {
          configurable: true,
          enumerable: true,
          writable: true,
          value: nativeGet(prefix + property)
        };
      }
      return Reflect.getOwnPropertyDescriptor(target, property);
    }
  });

  try {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: scopedStorage
    });
  } catch (error) {
    throw new Error("Development preview could not isolate localStorage: " + error.message);
  }
  if (window.localStorage !== scopedStorage) {
    throw new Error("Development preview localStorage isolation did not activate.");
  }

  const nativeDatabase = window.indexedDB;
  if (nativeDatabase) {
    const nativeOpen = nativeDatabase.open.bind(nativeDatabase);
    const nativeDelete = nativeDatabase.deleteDatabase.bind(nativeDatabase);
    const scopedDatabase = new Proxy(nativeDatabase, {
      get(target, property) {
        if (property === "open") {
          return (name, version) => version === undefined
            ? nativeOpen(prefix + String(name))
            : nativeOpen(prefix + String(name), version);
        }
        if (property === "deleteDatabase") {
          return name => nativeDelete(prefix + String(name));
        }
        if (property === "databases" && typeof nativeDatabase.databases === "function") {
          const nativeList = nativeDatabase.databases.bind(nativeDatabase);
          return async () => (await nativeList())
            .filter(entry => entry.name?.startsWith(prefix))
            .map(entry => ({ ...entry, name: entry.name.slice(prefix.length) }));
        }
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    try {
      Object.defineProperty(window, "indexedDB", {
        configurable: true,
        value: scopedDatabase
      });
    } catch (error) {
      throw new Error("Development preview could not isolate IndexedDB: " + error.message);
    }
    if (window.indexedDB !== scopedDatabase) {
      throw new Error("Development preview IndexedDB isolation did not activate.");
    }
  }

  // The preview entry loader checks this sentinel before importing app.js.
  // Any failure above therefore blocks the app rather than sharing production data.
  window.__BSME_PREVIEW_STORAGE_ISOLATED = true;
})();`;
function requireCommitSha(value, label) {
    if (typeof value !== "string" || !/^[a-f0-9]{7,40}$/i.test(value)) {
        throw new TypeError(label + " must be a Git commit SHA.");
    }
    return value.toLowerCase();
}
const KATEX_VERSION = "0.19.1";
async function copyKatexAssets(sourceRoot, destinationRoot) {
    const packageRoot = path.join(sourceRoot, "node_modules", "katex");
    const packageJson = JSON.parse(await fs.readFile(path.join(packageRoot, "package.json"), "utf8"));
    if (packageJson.version !== KATEX_VERSION) {
        throw new Error("Pages assembly requires pinned KaTeX " + KATEX_VERSION + "; received " + packageJson.version + ".");
    }
    const sourceDist = path.join(packageRoot, "dist");
    const requiredFiles = ["katex.min.css", "katex.min.js", path.join("contrib", "auto-render.min.js")];
    await Promise.all(requiredFiles.map(file => fs.access(path.join(sourceDist, file))));
    await fs.access(path.join(sourceDist, "fonts"));
    const destinationDist = path.join(destinationRoot, "node_modules", "katex", "dist");
    await fs.mkdir(path.join(destinationDist, "contrib"), { recursive: true });
    await fs.mkdir(path.join(destinationDist, "fonts"), { recursive: true });
    await Promise.all([
        fs.copyFile(path.join(sourceDist, "katex.min.css"), path.join(destinationDist, "katex.min.css")),
        fs.copyFile(path.join(sourceDist, "katex.min.js"), path.join(destinationDist, "katex.min.js")),
        fs.copyFile(path.join(sourceDist, "contrib", "auto-render.min.js"), path.join(destinationDist, "contrib", "auto-render.min.js")),
        fs.cp(path.join(sourceDist, "fonts"), path.join(destinationDist, "fonts"), { recursive: true, force: true })
    ]);
}
async function copySourceTree(source, destination) {
    await fs.cp(source, destination, {
        recursive: true,
        force: true,
        filter: entry => {
            const relative = path.relative(source, entry);
            if (!relative)
                return true;
            return !relative.split(path.sep).some(segment => EXCLUDED_PATH_SEGMENTS.has(segment) || segment === ".DS_Store");
        }
    });
}
function buildPreviewBanner(mainSha, devSha) {
    return [
        '<div id="bsme-development-preview-banner" role="status"',
        ' style="position:sticky;top:0;z-index:2147483000;padding:9px 14px;',
        'background:#fff3cd;color:#664d03;border-bottom:1px solid #ffecb5;',
        'font:600 13px/1.4 system-ui,sans-serif;text-align:center">',
        "<strong>DEVELOPMENT PREVIEW</strong>",
        " · dev <code>" + devSha.slice(0, 8) + "</code>",
        " · production <code>" + mainSha.slice(0, 8) + "</code>",
        ' · <a href="../../index.html" style="color:inherit">Open production app</a>',
        "</div>"
    ].join("");
}
export async function assemblePagesPreview({ mainSource, devSource, outputDir, mainSha, devSha }) {
    if (!mainSource || !outputDir) {
        throw new TypeError("Production source and output directory are required.");
    }
    const mainRoot = path.resolve(mainSource);
    const outputRoot = path.resolve(outputDir);
    const productionSha = requireCommitSha(mainSha, "mainSha");
    const relativeMainOutput = path.relative(mainRoot, outputRoot);
    if (!relativeMainOutput || (!relativeMainOutput.startsWith("..") && !path.isAbsolute(relativeMainOutput))) {
        throw new Error("The Pages output directory cannot be inside the production source directory.");
    }
    // A missing dev branch removes only the preview; production remains shippable.
    if (!devSource) {
        if (devSha) {
            throw new TypeError("devSha cannot be provided without a development source.");
        }
        await fs.access(path.join(mainRoot, "index.html"));
        await fs.rm(outputRoot, { recursive: true, force: true });
        await fs.mkdir(outputRoot, { recursive: true });
        await copySourceTree(mainRoot, outputRoot);
        await copyKatexAssets(mainRoot, outputRoot);
        await fs.writeFile(path.join(outputRoot, ".nojekyll"), "", "utf8");
        return {
            productionSha,
            developmentSha: null,
            outputDir: outputRoot,
            previewDir: null,
            previewUrlPath: null
        };
    }
    if (!devSha) {
        throw new TypeError("devSha is required when a development source is provided.");
    }
    const devRoot = path.resolve(devSource);
    if (mainRoot === devRoot)
        throw new Error("Production and development sources must be different directories.");
    for (const source of [mainRoot, devRoot]) {
        const relativeOutput = path.relative(source, outputRoot);
        if (!relativeOutput || (!relativeOutput.startsWith("..") && !path.isAbsolute(relativeOutput))) {
            throw new Error("The Pages output directory cannot be inside a source directory.");
        }
    }
    const developmentSha = requireCommitSha(devSha, "devSha");
    await Promise.all([
        fs.access(path.join(mainRoot, "index.html")),
        fs.access(path.join(devRoot, "index.html"))
    ]);
    await fs.rm(outputRoot, { recursive: true, force: true });
    await fs.mkdir(outputRoot, { recursive: true });
    await copySourceTree(mainRoot, outputRoot);
    await copyKatexAssets(mainRoot, outputRoot);
    const previewRoot = path.join(outputRoot, "previews", "dev");
    await fs.mkdir(previewRoot, { recursive: true });
    await copySourceTree(devRoot, previewRoot);
    // Keep production and preview on the same pinned runtime dependency.
    await copyKatexAssets(mainRoot, previewRoot);
    const previewIndex = path.join(previewRoot, "index.html");
    let html = await fs.readFile(previewIndex, "utf8");
    if (html.includes('id="bsme-preview-storage-isolation"') ||
        html.includes('id="bsme-development-preview-banner"')) {
        throw new Error("The development source already contains generated preview-only markup.");
    }
    const closingHead = /<\/head\s*>/i;
    const openingBody = /<body\b[^>]*>/i;
    if (!closingHead.test(html) || !openingBody.test(html)) {
        throw new Error("Development index.html must contain head and body elements.");
    }
    html = html.replace(closingHead, '<script id="bsme-preview-storage-isolation">\n' +
        PREVIEW_STORAGE_ISOLATION_SCRIPT +
        "\n</script>\n</head>");
    html = html.replace(openingBody, match => match + "\n" + buildPreviewBanner(productionSha, developmentSha));
    const titlePattern = /<title>([\s\S]*?)<\/title>/i;
    if (!titlePattern.test(html))
        throw new Error("Development index.html is missing its title element.");
    const appEntryPattern = /<script\b(?=[^>]*\bsrc=(["'])app\.js\1)[^>]*>\s*<\/script>/i;
    if (!appEntryPattern.test(html)) {
        throw new Error("Development index.html must contain its app.js module entry point.");
    }
    const guardedAppEntry = `<script type="module" id="bsme-preview-app-loader">
const showBlocked = error => {
  console.error(error);
  const banner = document.getElementById("bsme-development-preview-banner");
  const message = document.createElement("section");
  message.setAttribute("role", "alert");
  message.style.cssText = "max-width:48rem;margin:3rem auto;padding:1.5rem;border:1px solid #b42318;border-radius:0.75rem;font:16px/1.5 system-ui,sans-serif;color:#7a271a;background:#fef3f2";
  message.textContent = "The development preview could not start safely, so the app has been blocked. Production learner data remains isolated. Check the browser console for details.";
  document.body.replaceChildren(...(banner ? [banner] : []), message);
};
if (window.__BSME_PREVIEW_STORAGE_ISOLATED !== true) {
  showBlocked(new Error("Preview storage isolation was not enabled."));
} else {
  await import("@scripts/build/app.js").catch(showBlocked);
}
</script>`;
    html = html.replace(appEntryPattern, guardedAppEntry);
    html = html.replace(titlePattern, (_match, title) => "<title>[Development Preview] " + title + "</title>");
    await fs.writeFile(previewIndex, html, "utf8");
    const metadata = {
        environment: "development-preview",
        branch: "dev",
        commit: developmentSha,
        productionCommit: productionSha,
        storageNamespace: PREVIEW_STORAGE_NAMESPACE
    };
    await fs.writeFile(path.join(previewRoot, "preview-meta.json"), JSON.stringify(metadata, null, 2) + "\n", "utf8");
    await fs.writeFile(path.join(outputRoot, ".nojekyll"), "", "utf8");
    return {
        productionSha,
        developmentSha,
        outputDir: outputRoot,
        previewDir: previewRoot,
        previewUrlPath: "/previews/dev/"
    };
}
const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
    const [, , mainSource, devSource, outputDir] = process.argv;
    const result = await assemblePagesPreview({
        mainSource,
        devSource,
        outputDir,
        mainSha: process.env.MAIN_SHA,
        devSha: process.env.DEV_SHA
    });
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
