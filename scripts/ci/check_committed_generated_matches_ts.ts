import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const TOOLING_DIRECTORIES = ["scripts/", "test/"];

export interface CommittedGeneratedMismatchFinding {
  readonly code: "committed-generated-mismatch";
  readonly path: string;
  readonly source: string;
  readonly message: string;
}

function typescriptSibling(javascriptPath: string): string | null {
  return javascriptPath.endsWith(".js")
    ? javascriptPath.slice(0, -3) + ".ts"
    : null;
}

function isToolingSource(source: string): boolean {
  return TOOLING_DIRECTORIES.some(directory => source.startsWith(directory));
}

function transpileToolingSource(sourcePath: string, content: string): string {
  const result = ts.transpileModule(content, {
    fileName: sourcePath,
    reportDiagnostics: false,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      removeComments: false,
      importHelpers: false
    }
  });
  return result.outputText;
}

function compileApplicationSource(root: string, sourcePath: string, content: string): string {
  const configPath = path.join(root, "tsconfig.json");
  let options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler
  };
  if (fs.existsSync(configPath)) {
    const config = ts.readConfigFile(configPath, ts.sys.readFile);
    if (config.error) {
      throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"));
    }
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root, undefined, configPath);
    options = parsed.options;
  }
  const absoluteSource = path.join(root, sourcePath);
  const emitted: string[] = [];
  const host = ts.createCompilerHost(options, true);
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (fileName, languageVersion, ...rest) => {
    if (path.resolve(fileName) === path.resolve(absoluteSource)) {
      return ts.createSourceFile(fileName, content, languageVersion, true);
    }
    return originalGetSourceFile(fileName, languageVersion, ...rest);
  };
  const program = ts.createProgram([absoluteSource], {
    ...options,
    noEmit: false,
    noEmitOnError: false,
    declaration: false,
    declarationMap: false,
    sourceMap: false,
    inlineSourceMap: false,
    incremental: false,
    composite: false
  }, host);
  const normalize = (file: string): string =>
    path.resolve(file).replace(/\\/g, "/").toLowerCase();
  const expectedOutput = normalize(absoluteSource.slice(0, -3) + ".js");
  program.emit(undefined, (fileName, text) => {
    if (normalize(fileName) === expectedOutput) emitted.push(text);
  });
  if (emitted.length === 0) {
    throw new Error(`TypeScript emitted no output for ${sourcePath}.`);
  }
  return emitted.join("");
}

export function compileExpectedJavaScript(
  root: string,
  sourcePath: string,
  committedSource: string
): string {
  return isToolingSource(sourcePath)
    ? transpileToolingSource(sourcePath, committedSource)
    : compileApplicationSource(root, sourcePath, committedSource);
}

export function findCommittedGeneratedMismatches(
  trackedFiles: readonly string[],
  readCommitted: (file: string) => string,
  compile: (source: string, content: string) => string
): CommittedGeneratedMismatchFinding[] {
  const tracked = new Set(trackedFiles);
  const findings: CommittedGeneratedMismatchFinding[] = [];
  for (const file of [...trackedFiles].sort()) {
    if (!file.endsWith(".js")) continue;
    const source = typescriptSibling(file);
    if (source === null || !tracked.has(source)) continue;
    const committedSource = readCommitted(source);
    const expected = compile(source, committedSource);
    const actual = readCommitted(file);
    if (actual === expected) continue;
    findings.push({
      code: "committed-generated-mismatch",
      path: file,
      source,
      message:
        `${file} does not match the compiler output of ${source}. ` +
        `Edit ${source} and rebuild (npm run build); do not edit generated .js directly.`
    });
  }
  return findings;
}

function git(root: string, args: readonly string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024
  });
}

function main(): void {
  const root = process.cwd();
  const trackedFiles = git(root, ["ls-files", "-z"]).split("\0").filter(Boolean);
  const findings = findCommittedGeneratedMismatches(
    trackedFiles,
    file => git(root, ["show", `:${file}`]),
    (source, content) => compileExpectedJavaScript(root, source, content)
  );
  if (findings.length === 0) {
    process.stdout.write("Committed generated JavaScript matches its TypeScript sources.\n");
    return;
  }
  process.stderr.write("Committed generated JavaScript does not match its TypeScript sources:\n");
  for (const finding of findings) process.stderr.write(`- ${finding.message}\n`);
  process.exitCode = 1;
}

if (process.argv[1] && /check_committed_generated_matches_ts\.(?:js|ts)$/.test(process.argv[1].replace(/\\/g, "/"))) {
  main();
}
