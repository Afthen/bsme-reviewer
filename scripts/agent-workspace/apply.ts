import * as fs from "node:fs";
import * as path from "node:path";
import type { WorkspaceRequest } from "./types.js";

function assertInsideRoot(root: string, target: string): void {
  const relative = path.relative(root, target);
  if (relative === "" || relative === ".." || relative.startsWith(".." + path.sep) || path.resolve(target) !== target) {
    throw new Error("File operation escaped the checked-out workspace.");
  }
}

function ensureSafeParent(root: string, relativePath: string): string {
  const segments = relativePath.split("/");
  let current = root;
  for (let index = 0; index < segments.length - 1; index += 1) {
    current = path.join(current, segments[index] as string);
    assertInsideRoot(root, current);
    if (fs.existsSync(current)) {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) throw new Error("Refusing to follow a symbolic link in the requested path.");
      if (!stat.isDirectory()) throw new Error("A parent path component is not a directory.");
    } else {
      fs.mkdirSync(current);
    }
  }
  return path.join(root, relativePath);
}

export function applyFileOperations(workspaceDirectory: string, request: WorkspaceRequest): readonly string[] {
  const root = fs.realpathSync(workspaceDirectory);
  const changedPaths: string[] = [];
  for (const operation of request.files) {
    const target = ensureSafeParent(root, operation.path);
    assertInsideRoot(root, target);
    if (fs.existsSync(target)) {
      const stat = fs.lstatSync(target);
      if (stat.isSymbolicLink()) throw new Error("Refusing to replace or delete a symbolic link.");
      if (!stat.isFile()) throw new Error("File operations may target regular files only.");
    }
    if (operation.operation === "delete") {
      if (fs.existsSync(target)) fs.unlinkSync(target);
    } else {
      const temporary = target + ".agent-workspace-tmp";
      if (fs.existsSync(temporary)) throw new Error("Temporary write target already exists.");
      fs.writeFileSync(temporary, operation.content, { flag: "wx", encoding: "utf8" });
      fs.renameSync(temporary, target);
    }
    changedPaths.push(operation.path);
  }
  return changedPaths;
}
