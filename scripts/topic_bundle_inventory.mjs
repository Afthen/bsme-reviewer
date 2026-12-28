import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { pathToFileURL } from "node:url";
import { writeOrCheckGeneratedOutput } from "./generated_output.js";


function directFiles(root, relativeDirectory) {
  return fs.readdirSync(path.join(root, relativeDirectory), { withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.name)
    .sort();
}

function moduleStatuses(files) {
  const grouped = new Map();
  for (const file of files) {
    const extension = file.endsWith(".d.ts") ? ".d.ts"
      : file.endsWith(".js") ? ".js"
      : file.endsWith(".ts") ? ".ts"
      : null;
    if (!extension) continue;
    const name = file.slice(0, -extension.length);
    if (!grouped.has(name)) grouped.set(name, new Set());
    grouped.get(name).add(extension);
  }
  return [...grouped].sort((a, b) => a[0].localeCompare(b[0])).map(([name, extensions]) => {
    const hasJavaScript = extensions.has(".js");
    const hasTypeScript = extensions.has(".ts");
    const hasDeclaration = extensions.has(".d.ts");
    let status = "declaration-only";
    if (hasTypeScript && hasJavaScript) status = "typescript-source-with-javascript-output";
    else if (hasJavaScript && hasDeclaration) status = "javascript-with-declaration";
    else if (hasJavaScript) status = "unpaired-javascript-source";
    else if (hasTypeScript) status = "typescript-only";
    return { name, hasJavaScript, hasTypeScript, hasDeclaration, status };
  });
}

function walkDirectories(root, directory, result = []) {
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "node_modules") continue;
    const relative = path.posix.join(directory, entry.name);
    result.push(relative);
    walkDirectories(root, relative, result);
  }
  return result;
}


function entrypointContract(root, directory, exportName, entrypointStatus) {
  if (entrypointStatus !== "typescript-source-with-javascript-output") return { status: "javascript-only", typeName: null };
  const sourcePath = path.join(root, directory, "index.ts");
  const source = fs.readFileSync(sourcePath, "utf8");
  const sourceFile = ts.createSourceFile(sourcePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const declaration = sourceFile.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(item => ts.isIdentifier(item.name) && item.name.text === exportName);
  if (!declaration?.initializer) return { status: "no-explicit-descriptor-contract", typeName: null };

  let initializer = declaration.initializer;
  while (ts.isParenthesizedExpression(initializer)) initializer = initializer.expression;

  // Topic descriptors use either:
  //   Object.freeze({...}) satisfies TopicDescriptor
  // or:
  //   Object.freeze({...} satisfies DomainSpecificTopicDefinition)
  // Inspect only the descriptor-level expression; nested callback/view contracts
  // must not be mistaken for the topic's own contract.
  let descriptorContract = ts.isSatisfiesExpression(initializer) ? initializer : null;
  if (!descriptorContract && ts.isCallExpression(initializer) &&
      ts.isPropertyAccessExpression(initializer.expression) &&
      initializer.expression.expression.getText(sourceFile) === "Object" &&
      initializer.expression.name.text === "freeze") {
    let argument = initializer.arguments[0];
    if (argument) {
      while (ts.isParenthesizedExpression(argument)) argument = argument.expression;
      if (ts.isSatisfiesExpression(argument)) descriptorContract = argument;
    }
  }

  if (!descriptorContract) return { status: "no-explicit-descriptor-contract", typeName: null };
  const typeNode = descriptorContract.type;
  const typeName = ts.isTypeReferenceNode(typeNode) ? typeNode.typeName.getText(sourceFile) : typeNode.getText(sourceFile);
  return { status: typeName === "TopicDescriptor" ? "shared-topic-descriptor" : "domain-specific-contract", typeName };
}

export function buildTopicBundleInventory(root = process.cwd()) {
  const registryPath = path.join(root, "src", "topics", "index.js");
  const registrySource = fs.readFileSync(registryPath, "utf8");
  const registryFile = ts.createSourceFile(registryPath, registrySource, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const loadersDeclaration = registryFile.statements
    .filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations])
    .find(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === "LOADERS");
  if (!loadersDeclaration || !loadersDeclaration.initializer || !ts.isCallExpression(loadersDeclaration.initializer)) {
    throw new Error("The generated topic registry does not expose the expected LOADERS object.");
  }
  const freezeCall = loadersDeclaration.initializer;
  const loaderObject = freezeCall.arguments[0];
  if (!ts.isObjectLiteralExpression(loaderObject)) {
    throw new Error("The generated topic LOADERS value is not an object literal.");
  }
  const loaders = loaderObject.properties.map(property => {
    if (!ts.isPropertyAssignment(property) || !property.name || !ts.isStringLiteral(property.name)) {
      throw new Error("The generated topic LOADERS object contains an unsupported property.");
    }
    const id = property.name.text;
    const loaderFunction = property.initializer;
    if (!ts.isArrowFunction(loaderFunction) || !ts.isCallExpression(loaderFunction.body)) {
      throw new Error("Topic loader " + id + " does not use the generated dynamic-import shape.");
    }
    const thenCall = loaderFunction.body;
    if (!ts.isPropertyAccessExpression(thenCall.expression) || thenCall.expression.name.text !== "then") {
      throw new Error("Topic loader " + id + " is missing its import continuation.");
    }
    const importCall = thenCall.expression.expression;
    const importPath = ts.isCallExpression(importCall) && importCall.expression.kind === ts.SyntaxKind.ImportKeyword
      ? importCall.arguments[0]
      : null;
    const exportCallback = thenCall.arguments[0];
    if (!importPath || !ts.isStringLiteral(importPath) || !ts.isArrowFunction(exportCallback) || !ts.isPropertyAccessExpression(exportCallback.body)) {
      throw new Error("Topic loader " + id + " has an unsupported import/export binding.");
    }
    const specifier = importPath.text;
    const exportName = exportCallback.body.name.text;
    return {
      id,
      specifier,
      exportName,
      entrypoint: path.posix.normalize(path.posix.join("src/topics", specifier))
    };
  });
  if (loaders.length === 0) throw new Error("The generated topic registry contains no loader entries.");

  const bundles = loaders.map(loader => {
    const directory = path.posix.dirname(loader.entrypoint);
    const files = directFiles(root, directory);
    if (!files.includes("index.js")) throw new Error("Registry entrypoint is missing: " + directory);
    const modules = moduleStatuses(files);
    const moduleNames = modules.map(module => module.name);
    const entrypoint = modules.find(module => module.name === "index");
    const contract = entrypointContract(root, directory, loader.exportName, entrypoint.status);
    return {
      id: loader.id,
      path: directory,
      domain: directory.split("/")[2] || "unknown",
      exportName: loader.exportName,
      importSpecifier: loader.specifier,
      files,
      moduleNames,
      shapeId: moduleNames.join("+"),
      moduleStatuses: modules,
      entrypointStatus: entrypoint.status,
      entrypointContract: contract,
      unpairedJavaScriptModules: modules.filter(module => module.status === "unpaired-javascript-source").map(module => module.name),
      pairedTypeScriptModules: modules.filter(module => module.status === "typescript-source-with-javascript-output").map(module => module.name),
      declarationBackedModules: modules.filter(module => module.status === "javascript-with-declaration").map(module => module.name),
      capabilities: {
        hasAssumptions: moduleNames.includes("assumptions"),
        hasCurriculum: moduleNames.includes("curriculum"),
        hasDiagram: moduleNames.includes("diagram"),
        hasRelations: moduleNames.includes("relations"),
        hasSchema: moduleNames.includes("schema"),
        hasSpatialComposition: moduleNames.includes("spatial_composition"),
        hasSystem: moduleNames.includes("system")
      }
    };
  }).sort((a, b) => a.id.localeCompare(b.id));

  const bundleDirectories = new Set(bundles.map(bundle => bundle.path));
  const allDirectories = walkDirectories(root, "src/topics");
  const supportModules = allDirectories
    .filter(directory => !bundleDirectories.has(directory))
    .map(directory => {
      const files = directFiles(root, directory);
      if (files.length === 0) return null;
      const modules = moduleStatuses(files);
      const names = modules.map(module => module.name);
      const basename = path.posix.basename(directory);
      const supportKind = names.includes("model") ? "nested-model"
        : basename === "common" ? "shared-common"
        : modules.length > 0 && modules.every(module => module.status === "declaration-only") ? "type-declarations"
        : "support";
      return {
        path: directory,
        domain: directory.split("/")[2] || "unknown",
        supportKind,
        files,
        moduleStatuses: modules
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.path.localeCompare(b.path));

  const shapeMap = new Map();
  const domainCounts = {};
  let bundleDirectFiles = 0;
  let bundleModules = 0;
  let pairedTypeScriptModules = 0;
  let unpairedJavaScriptModules = 0;
  let declarationBackedModules = 0;
  for (const bundle of bundles) {
    shapeMap.set(bundle.shapeId, (shapeMap.get(bundle.shapeId) || 0) + 1);
    domainCounts[bundle.domain] = (domainCounts[bundle.domain] || 0) + 1;
    bundleDirectFiles += bundle.files.length;
    bundleModules += bundle.moduleStatuses.length;
    pairedTypeScriptModules += bundle.pairedTypeScriptModules.length;
    unpairedJavaScriptModules += bundle.unpairedJavaScriptModules.length;
    declarationBackedModules += bundle.declarationBackedModules.length;
  }
  const shapeCounts = [...shapeMap]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([shapeId, count]) => ({ shapeId, count }));
  const unpairedJavaScriptEntryPoints = bundles.filter(bundle =>
    bundle.entrypointStatus === "unpaired-javascript-source"
  ).length;
  const typedEntryPointContractCounts = {
    sharedTopicDescriptor: bundles.filter(bundle => bundle.entrypointContract.status === "shared-topic-descriptor").length,
    domainSpecific: bundles.filter(bundle => bundle.entrypointContract.status === "domain-specific-contract").length,
    noExplicitDescriptorContract: bundles.filter(bundle => bundle.entrypointContract.status === "no-explicit-descriptor-contract").length
  };

  return {
    schemaVersion: 1,
    sourceScope: "All registry-backed topic bundles discovered from src/topics/index.js. Direct-child files are included with paired TypeScript/JavaScript outputs and declaration files; non-entrypoint support directories are listed separately.",
    summary: {
      totalBundles: bundles.length,
      distinctBundleShapes: shapeCounts.length,
      unpairedJavaScriptEntryPoints,
      pairedTypeScriptEntryPoints: bundles.length - unpairedJavaScriptEntryPoints,
      typedEntryPointContractCounts,
      supportDirectories: supportModules.length,
      bundleDirectFiles,
      bundleModules,
      pairedTypeScriptModules,
      unpairedJavaScriptModules,
      declarationBackedModules,
      byDomain: Object.fromEntries(Object.entries(domainCounts).sort((a, b) => a[0].localeCompare(b[0])))
    },
    shapeCounts,
    bundles,
    supportModules,
    limitations: [
      "File-pair classification does not by itself prove canonical-source ownership; generated-output governance and type declarations must be checked.",
      "Bundle entries include direct-child files only; nested non-entrypoint support directories are listed separately.",
      "This is a registry/file-shape inventory, not a function call graph or proof of runtime reachability.",
      "Entrypoint contract classification observes explicit descriptor-level satisfies clauses on the registry-exported TypeScript descriptor, including both Object.freeze-argument and outer forms; it does not prove the semantic completeness of that contract."
    ]
  };
}

export function writeTopicBundleInventory(root = process.cwd(), checkOnly = false) {
  const outputFile = path.join(root, "docs", "topic-bundle-inventory.json");
  const output = JSON.stringify(buildTopicBundleInventory(root), null, 2) + "\n";
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  return writeOrCheckGeneratedOutput(outputFile, output, { checkOnly });
}

function run() {
  const checkOnly = process.argv.includes("--check");
  const stalePath = writeTopicBundleInventory(process.cwd(), checkOnly);
  if (stalePath) {
    console.error("Stale topic-bundle inventory: " + stalePath);
    process.exitCode = 1;
  } else if (!checkOnly) {
    console.log("Generated docs/topic-bundle-inventory.json.");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  run();
}
