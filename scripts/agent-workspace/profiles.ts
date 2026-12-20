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
  "browser-e2e": {
    description: "Run the canonical real-app Playwright learner journeys and desktop/mobile startup benchmark.",
    requiresChromium: true,
    commands: [
      { id: "generate-registries", argv: ["npm", "run", "gen:registry"], timeoutSeconds: 300 },
      { id: "browser-harness", argv: ["node", "scripts/verify_browser_harness.js"], timeoutSeconds: 600 },
      { id: "learner-journeys", argv: ["node", "scripts/verify_learner_journeys_browser.js"], timeoutSeconds: 900 },
      { id: "equation-selection", argv: ["node", "scripts/verify_equation_selection_browser.js"], timeoutSeconds: 600 },
      { id: "study-persistence", argv: ["node", "scripts/verify_study_persistence_browser.js"], timeoutSeconds: 900 },
      { id: "pressure-unit", argv: ["node", "scripts/verify_pressure_unit_browser.js"], timeoutSeconds: 600 },
      { id: "github-interface", argv: ["node", "scripts/verify_github_interface.js"], timeoutSeconds: 600 },
      { id: "startup-benchmark", argv: ["node", "scripts/benchmark_browser_startup.js"], timeoutSeconds: 900 },
    ],
    writeRoots: ["src", "types", "test", "tests", "scripts", "docs"],
    evidencePaths: ["browser-artifacts", "github-interface-artifacts", "browser-performance.json", "browser-performance.log"],
  },
} as const satisfies Record<TaskProfileId, TaskProfile>;

export function isTaskProfileId(value: unknown): value is TaskProfileId {
  return typeof value === "string" && Object.hasOwn(TASK_PROFILES, value);
}
