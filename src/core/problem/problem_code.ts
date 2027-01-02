// Reproducible problem code: topicId:seed:unitSystem:version
// The seed field is either a simple seed token or an r1.<base64url> replay payload.
export const GENERATOR_VERSION = "v8";

export type ProblemUnitSystem = "SI" | "US" | "MIXED" | "English";

export interface ProblemCode {
  topicId: string;
  seed: string;
  unitSystem: ProblemUnitSystem;
  version: string;
}

export interface ReplayPlan {
  readonly goalVar: string;
  readonly targetEqId: string;
  readonly givens: readonly string[];
  readonly distractors: readonly string[];
  readonly hopDistance: number;
  readonly fadedEqIds: readonly string[];
}

export interface ReplayGenerationProfile {
  readonly minimumSteps?: number;
  readonly disableFading?: boolean;
  readonly quickAnswerOnly?: boolean;
}

export interface ReplaySeedPayload {
  readonly originalSeed: string;
  readonly drawOffset: number;
  readonly generationProfile?: ReplayGenerationProfile;
  readonly plan: ReplayPlan;
}

const VERSION_RE = /^v\d+$/;
const UNIT_SYSTEMS = new Set(["SI", "US", "MIXED", "English"]);

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(text: string): string | null {
  try {
    const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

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
  if (!UNIT_SYSTEMS.has(unitSystem)) return null;
  if (!VERSION_RE.test(version)) return null;
  return { topicId, seed, unitSystem: unitSystem as ProblemUnitSystem, version };
}

export function parseProblemCodeFromUrl(search: string): ProblemCode | null {
  const params = new URLSearchParams(search);
  const code = params.get("problem");
  if (!code) return null;
  return decodeProblemCode(code);
}

/** Accepts a bare code, a full link, or a query string with ?problem=. */
export function extractProblemCode(input: string): ProblemCode | null {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (trimmed.includes("?") || trimmed.startsWith("problem=")) {
    const query = trimmed.includes("?") ? trimmed.slice(trimmed.indexOf("?")) : `?${trimmed}`;
    const fromQuery = parseProblemCodeFromUrl(query);
    if (fromQuery) return fromQuery;
  }
  return decodeProblemCode(trimmed);
}

export function problemCodeEquals(a: ProblemCode, b: ProblemCode): boolean {
  return a.topicId === b.topicId && a.seed === b.seed && a.unitSystem === b.unitSystem && a.version === b.version;
}

export function buildReplayPlan(problem: {
  readonly goalVar?: string;
  readonly targets?: readonly string[];
  readonly solution: readonly {
    readonly targetVar?: string;
    readonly eqId?: string;
    readonly masteryId?: string;
    readonly id?: string;
    readonly isFaded?: boolean;
  }[];
  readonly givens?: readonly string[];
  readonly distractors?: readonly string[];
  readonly hopDistance?: number;
  readonly omittedStatementConstants?: readonly string[];
}): ReplayPlan {
  const last = problem.solution.at(-1);
  const goalVar = problem.goalVar ?? problem.targets?.[0] ?? last?.targetVar ?? "";
  const targetEqId = last?.eqId ?? last?.masteryId ?? last?.id ?? "";
  const fadedEqIds = [
    ...problem.solution
      .filter(step => step.isFaded === true)
      .map(step => step.eqId ?? step.masteryId ?? step.id ?? ""),
    ...(problem.omittedStatementConstants ?? []).map(key => `const_${key}`)
  ].filter(Boolean);
  return {
    goalVar,
    targetEqId,
    givens: [...(problem.givens ?? [])],
    distractors: [...(problem.distractors ?? [])],
    hopDistance: typeof problem.hopDistance === "number" ? problem.hopDistance : Math.max(0, problem.solution.length - 1),
    fadedEqIds
  };
}

export function encodeReplaySeed(payload: ReplaySeedPayload): string {
  return `r1.${encodeBase64Url(JSON.stringify(payload))}`;
}

export function decodeReplaySeed(seed: string): ReplaySeedPayload | null {
  if (typeof seed !== "string" || !seed.startsWith("r1.")) return null;
  const json = decodeBase64Url(seed.slice(3));
  if (!json) return null;
  try {
    const raw = JSON.parse(json) as unknown;
    if (!isRecord(raw)) return null;
    if (typeof raw.originalSeed !== "string" || raw.originalSeed.length === 0) return null;
    if (typeof raw.drawOffset !== "number" || !Number.isSafeInteger(raw.drawOffset) || raw.drawOffset < 0) return null;
    if (!isRecord(raw.plan)) return null;
    const planRaw = raw.plan;
    if (typeof planRaw.goalVar !== "string" || typeof planRaw.targetEqId !== "string") return null;
    if (!isStringArray(planRaw.givens) || !isStringArray(planRaw.distractors) || !isStringArray(planRaw.fadedEqIds)) return null;
    if (typeof planRaw.hopDistance !== "number" || !Number.isFinite(planRaw.hopDistance)) return null;
    const plan: ReplayPlan = {
      goalVar: planRaw.goalVar,
      targetEqId: planRaw.targetEqId,
      givens: planRaw.givens,
      distractors: planRaw.distractors,
      hopDistance: planRaw.hopDistance,
      fadedEqIds: planRaw.fadedEqIds
    };
    let generationProfile: ReplayGenerationProfile | undefined;
    if (isRecord(raw.generationProfile)) {
      const profileRaw = raw.generationProfile;
      generationProfile = {};
      if (typeof profileRaw.minimumSteps === "number" && Number.isSafeInteger(profileRaw.minimumSteps)) {
        generationProfile = { ...generationProfile, minimumSteps: profileRaw.minimumSteps };
      }
      if (profileRaw.disableFading === true) generationProfile = { ...generationProfile, disableFading: true };
      if (profileRaw.quickAnswerOnly === true) generationProfile = { ...generationProfile, quickAnswerOnly: true };
    }
    return {
      originalSeed: raw.originalSeed,
      drawOffset: raw.drawOffset,
      ...(generationProfile ? { generationProfile } : {}),
      plan
    };
  } catch {
    return null;
  }
}
