export type ExecutionProfile = "github-hosted-ephemeral";
export type TaskProfileId = "repository-checks" | "full-verification" | "browser-e2e";

export interface CommandSpec {
  readonly id: string;
  readonly argv: readonly [string, ...string[]];
  readonly timeoutSeconds: number;
}

export interface TaskProfile {
  readonly description: string;
  readonly commands: readonly CommandSpec[];
  readonly requiresChromium: boolean;
  readonly writeRoots: readonly string[];
  readonly evidencePaths: readonly string[];
}

export interface FileWrite {
  readonly operation: "write";
  readonly path: string;
  readonly content: string;
}

export interface FileDelete {
  readonly operation: "delete";
  readonly path: string;
}

export type FileOperation = FileWrite | FileDelete;

export interface WorkspaceRequest {
  readonly schemaVersion: 1;
  readonly taskId: TaskProfileId;
  readonly executionProfile: ExecutionProfile;
  readonly commitSha: string;
  readonly sourceBranch: string;
  readonly files: readonly FileOperation[];
  readonly timeBudgetSeconds: number;
  readonly outputBudgetBytes: number;
  readonly fileBudget: number;
}

export interface ValidationSuccess {
  readonly ok: true;
  readonly value: WorkspaceRequest;
}

export interface ValidationFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type ValidationResult = ValidationSuccess | ValidationFailure;
