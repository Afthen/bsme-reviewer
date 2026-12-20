import type { TaskProfile, TaskProfileId } from "./types.js";

export const TASK_PROFILES = {
  "repository-checks": {
    description: "Run strict TypeScript verification and the complete deterministic Node regression suite.",
    requiresChromium: false,
    commands: [
      { id: "strict-types", argv: ["npm", "run", "verify:types"], timeoutSeconds: 600 },
      { id: "regression", argv: ["npm", "run", "test:targeted"], timeoutSeconds: 900 },
    ],
    writeRoots: ["src", "types", "test", "tests", "scripts", "docs"],
    evidencePaths: [],
  },
  "full-verification": {
    description: "Run the complete repository audit and strict TypeScript verification.",
    requiresChromium: false,
    commands: [
      { id: "strict-types", argv: ["npm", "run", "verify:types"], timeoutSeconds: 600 },
      { id: "repository-audit", argv: ["npm", "run", "audit"], timeoutSeconds: 1800 },
    ],
    writeRoots: ["src", "types", "test", "tests", "scripts", "docs"],
    evidencePaths: ["artifacts"],
  },
} as const satisfies Record<TaskProfileId, TaskProfile>;

export function isTaskProfileId(value: unknown): value is TaskProfileId {
  return typeof value === "string" && Object.hasOwn(TASK_PROFILES, value);
}
