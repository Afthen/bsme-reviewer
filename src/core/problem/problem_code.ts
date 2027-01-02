// Reproducible problem code: topicId:seed:unitSystem:version
// Seed may carry two draws joined by "-" (value draw and unit draw).
export const GENERATOR_VERSION = "v8";

export interface ProblemCode {
  topicId: string;
  seed: string;
  unitSystem: "SI" | "English";
  version: string;
}

const VERSION_RE = /^v\d+$/;

export function encodeProblemCode(c: ProblemCode): string {
  return `${c.topicId}:${c.seed}:${c.unitSystem}:${c.version}`;
}

export function decodeProblemCode(code: string): ProblemCode | null {
  if (typeof code !== "string") return null;
  const trimmed = code.trim();
  const parts = trimmed.split(":");
  if (parts.length !== 4) return null;
  const [topicId, seed, unitSystem, version] = parts;
  if (!topicId || !seed || !unitSystem || !version) return null;
  if (unitSystem !== "SI" && unitSystem !== "English") return null;
  if (!VERSION_RE.test(version)) return null;
  return { topicId, seed, unitSystem, version };
}

export function parseProblemCodeFromUrl(search: string): ProblemCode | null {
  const params = new URLSearchParams(search);
  const code = params.get("problem");
  if (!code) return null;
  return decodeProblemCode(code);
}

export function problemCodeEquals(a: ProblemCode, b: ProblemCode): boolean {
  return a.topicId === b.topicId && a.seed === b.seed && a.unitSystem === b.unitSystem && a.version === b.version;
}