declare module "node:fs" {
  export interface Dirent {
    readonly name: string;
    isDirectory(): boolean;
    isFile(): boolean;
    isSymbolicLink(): boolean;
  }
  export interface Stats {
    isSymbolicLink(): boolean;
    isDirectory(): boolean;
    isFile(): boolean;
  }
  export function existsSync(path: string): boolean;
  export function lstatSync(path: string): Stats;
  export function realpathSync(path: string): string;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): string | undefined;
  export function writeFileSync(path: string, data: string, options?: { flag?: string; encoding?: string }): void;
  export function appendFileSync(path: string, data: string, options?: { encoding?: string }): void;
  export function unlinkSync(path: string): void;
  export function renameSync(oldPath: string, newPath: string): void;
  export function copyFileSync(source: string, destination: string): void;
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function readFileSync(path: string): Uint8Array;
  export function readdirSync(path: string, options: { withFileTypes: true }): Dirent[];
}

declare module "node:path" {
  export const sep: string;
  export function resolve(...paths: string[]): string;
  export function relative(from: string, to: string): string;
  export function dirname(path: string): string;
  export function join(...paths: string[]): string;
  export function basename(path: string): string;
}

declare module "node:child_process" {
  export interface SpawnSyncReturns {
    readonly status: number | null;
    readonly stdout: string;
    readonly stderr: string;
    readonly error?: Error;
  }
  export function spawnSync(
    command: string,
    args: readonly string[],
    options: {
      readonly cwd: string;
      readonly encoding: "utf8";
      readonly timeout: number;
      readonly maxBuffer: number;
    },
  ): SpawnSyncReturns;
}

declare module "node:crypto" {
  export interface Hash {
    update(data: string | Uint8Array): Hash;
    digest(encoding: "hex"): string;
  }
  export function createHash(algorithm: "sha256"): Hash;
}

declare const process: {
  readonly env: Record<string, string | undefined>;
  readonly platform: string;
  readonly version: string;
  exitCode?: number;
  readonly stderr: { write(data: string): boolean };
};
