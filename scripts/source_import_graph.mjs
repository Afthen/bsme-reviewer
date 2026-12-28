import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const ROOT = process.cwd();
const GENERATED_REGISTRIES = new Set([
  "src/topics/index.js",
  "src/mcq/index.js"
]);

function walk(root, directory, result = []) {
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) return result;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (relative === "src/vendor") continue;
      walk(root, relative, result);
    } else if (entry.isFile()) {
      result.push(relative);
    }
  }
  return result;
}

function toRepoPath(root, absolutePath) {
  return path.relative(root, absolutePath).split(path.sep).join("/");
}

function insideRoot(root, absolutePath) {
  const relative = path.relative(root, absolutePath);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function isStringLike(node) {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
}

function fullyTypeOnlyImport(node) {
  const clause = node.importClause;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  if (clause.name) return false;
  if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) return clause.namedBindings.isTypeOnly === true;
  if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
    return clause.namedBindings.elements.length > 0 && clause.namedBindings.elements.every(element => element.isTypeOnly);
  }
  return false;
}

function resolveSourceTarget(root, specifier, importer, compilerOptions, sourcePaths, typeOnly = false) {
  const resolution = ts.resolveModuleName(specifier, importer, compilerOptions, ts.sys).resolvedModule;
  let absolute = resolution ? path.resolve(resolution.resolvedFileName) : null;

  // Runtime imports explicitly written with a .js suffix must follow the
  // browser target, not a neighboring .d.ts declaration selected by TS.
  if (specifier.endsWith(".js") && !typeOnly) {
    const runtimeJs = path.resolve(path.dirname(importer), specifier);
    const typedSibling = runtimeJs.replace(/\.js$/, ".ts");
    if (fs.existsSync(typedSibling)) absolute = typedSibling;
    else if (fs.existsSync(runtimeJs)) absolute = runtimeJs;
    else absolute = null;
  }
  if (!absolute) return null;
  if (absolute.endsWith(".js")) {
    const typedSibling = absolute.replace(/\.js$/, ".ts");
    if (fs.existsSync(typedSibling)) absolute = typedSibling;
  }
  if (!insideRoot(root, absolute)) return { kind: "external-package", path: null };
  const relative = toRepoPath(root, absolute);
  if (sourcePaths.has(relative)) return { kind: "source", path: relative };
  if (/\.d\.[cm]?ts$/i.test(relative)) return { kind: "type-declaration", path: relative };
  if (/\.(json|css|scss|svg|png|jpe?g|webp|woff2?|ttf|wasm)$/i.test(relative)) return { kind: "asset", path: relative };
  return { kind: "repository-file", path: relative };
}

function collectEdges(root, sourceFile, relativePath, absolutePath, compilerOptions, sourcePaths, edges, unresolved, parseErrors) {
  for (const diagnostic of sourceFile.parseDiagnostics ?? []) {
    parseErrors.push({
      path: relativePath,
      code: diagnostic.code,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")
    });
  }

  function add(specifier, importKind, typeOnly = false) {
    const target = resolveSourceTarget(root, specifier, absolutePath, compilerOptions, sourcePaths, typeOnly);
    if (!target) {
      if (specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("@/")) {
        unresolved.push({ from: relativePath, specifier, importKind, reason: "relative-or-alias-module-not-resolved" });
      } else {
        edges.push({ from: relativePath, to: null, specifier, importKind, runtime: !typeOnly, targetKind: "external" });
      }
      return;
    }
    edges.push({
      from: relativePath,
      to: target.path,
      specifier,
      importKind,
      runtime: !typeOnly && target.kind === "source",
      targetKind: target.kind
    });
  }

  function visit(node) {
    if (ts.isImportDeclaration(node) && isStringLike(node.moduleSpecifier)) {
      add(node.moduleSpecifier.text, "static-import", fullyTypeOnlyImport(node));
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && isStringLike(node.moduleSpecifier)) {
      add(node.moduleSpecifier.text, "re-export", node.isTypeOnly === true);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const argument = node.arguments[0];
      if (argument && isStringLike(argument)) add(argument.text, "dynamic-import", false);
      else unresolved.push({ from: relativePath, specifier: null, importKind: "dynamic-import", reason: "non-literal-dynamic-import" });
    } else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "require") {
      const argument = node.arguments[0];
      if (argument && isStringLike(argument)) add(argument.text, "require", false);
      else unresolved.push({ from: relativePath, specifier: null, importKind: "require", reason: "non-literal-require" });
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && isStringLike(node.argument.literal)) {
      add(node.argument.literal.text, "type-query", true);
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
}

function reachableFrom(root, edges) {
  const adjacency = new Map();
  for (const edge of edges) {
    if (!edge.runtime || !edge.to) continue;
    const targets = adjacency.get(edge.from) ?? [];
    targets.push(edge.to);
    adjacency.set(edge.from, targets);
  }
  const seen = new Set([root]);
  const queue = [root];
  while (queue.length) {
    const current = queue.shift();
    for (const next of adjacency.get(current) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return [...seen].sort();
}

export function buildSourceImportGraph(root = ROOT) {
  root = path.resolve(root);
    const config = ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile);
    if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    const compilerOptions = parsed.options;

    const all = walk(root, "src").filter(file => !file.startsWith("src/vendor/"));
    const types = walk(root, "types").filter(file => file.endsWith(".ts") && !file.endsWith(".d.ts"));
    const typedSources = all.filter(file => file.endsWith(".ts") && !file.endsWith(".d.ts"));
    const unpairedJavaScript = all.filter(file =>
      file.endsWith(".js") &&
      !GENERATED_REGISTRIES.has(file) &&
      !fs.existsSync(path.join(root, file.replace(/\.js$/, ".ts")))
    );
    const generatedRegistries = [...GENERATED_REGISTRIES].filter(file => fs.existsSync(path.join(root, file)));
    const applicationEntry = fs.existsSync(path.join(root, "app.ts")) ? ["app.ts"] : [];
    const sourcePaths = new Set([...types, ...typedSources, ...unpairedJavaScript, ...generatedRegistries, ...applicationEntry]);
    const nodes = [...sourcePaths].sort().map(file => ({
      path: file,
      kind: GENERATED_REGISTRIES.has(file) ? "generated-registry"
        : file === "app.ts" ? "application-entry"
          : file.startsWith("types/") ? "shared-type-source"
            : file.endsWith(".ts") ? "typescript-source" : "unpaired-javascript-source"
    }));

    const edges = [];
    const unresolved = [];
    const parseErrors = [];
    for (const relativePath of [...sourcePaths].sort()) {
      const absolutePath = path.join(root, relativePath);
      const scriptKind = relativePath.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS;
      const sourceFile = ts.createSourceFile(
        relativePath,
        fs.readFileSync(absolutePath, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        scriptKind
      );
      collectEdges(root, sourceFile, relativePath, absolutePath, compilerOptions, sourcePaths, edges, unresolved, parseErrors);
    }

    const roots = applicationEntry;
    const runtimeReachable = roots.flatMap(rootPath => reachableFrom(rootPath, edges));
    const reachableSet = new Set(runtimeReachable);
    const legacyPaths = nodes.filter(node => node.kind === "unpaired-javascript-source").map(node => node.path);
    const edgesByKind = Object.fromEntries(
      ["static-import", "re-export", "dynamic-import", "require", "type-query"]
        .map(kind => [kind, edges.filter(edge => edge.importKind === kind).length])
    );
    const result = {
      schemaVersion: 1,
      methodology: "TypeScript AST literal-import graph; .js specifiers resolve to paired .ts source where present; runtime reachability follows literal runtime imports from app.ts only.",
      limitations: [
        "Computed dynamic imports, reflection, HTML-injected scripts beyond the app.ts entry, runtime URL loading, and external host behavior are not proven reachable.",
        "A source not reachable from app.ts through literal imports is not thereby proven dead or safe to delete.",
        "Generated topic and MCQ registries are included as runtime nodes but are not treated as hand-authored TypeScript sources."
      ],
      roots,
      nodes,
      edges: edges.sort((a, b) => a.from.localeCompare(b.from) || (a.to ?? "").localeCompare(b.to ?? "") || a.importKind.localeCompare(b.importKind)),
      unresolved: unresolved.sort((a, b) => a.from.localeCompare(b.from) || String(a.specifier).localeCompare(String(b.specifier))),
      parseErrors,
      runtimeReachable,
      unpairedJavaScript: {
        paths: legacyPaths,
        reachable: legacyPaths.filter(file => reachableSet.has(file)),
        notReachableByLiteralGraph: legacyPaths.filter(file => !reachableSet.has(file))
      },
      counts: {
        nodes: nodes.length,
        typescriptSources: nodes.filter(node => node.kind === "typescript-source").length,
        sharedTypeSources: nodes.filter(node => node.kind === "shared-type-source").length,
        unpairedJavaScriptSources: legacyPaths.length,
        generatedRegistries: generatedRegistries.length,
        runtimeReachableNodes: reachableSet.size,
        reachableUnpairedJavaScript: legacyPaths.filter(file => reachableSet.has(file)).length,
        unpairedJavaScriptNotReachableByLiteralGraph: legacyPaths.filter(file => !reachableSet.has(file)).length,
        edges: edges.length,
        ...edgesByKind,
        unresolvedImports: unresolved.length,
        parseErrors: parseErrors.length
      }
    };
    return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const graph = buildSourceImportGraph();
  process.stdout.write(JSON.stringify(graph, null, process.argv.includes("--compact") ? 0 : 2) + "\n");
}
