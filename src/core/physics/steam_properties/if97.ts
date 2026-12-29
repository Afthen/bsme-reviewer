/**
 * Project-owned SI boundary for the pinned IAPWS-IF97 implementation.
 *
 * Topics consume normalized states from this module, never vendor-specific
 * field names or region/error classes directly.
 */
import {
  solveBasic,
  Region,
  IF97Error,
  AmbiguousStateError,
  OutOfRangeError,
  ConvergenceError,
  type BasicProperties,
  type SaturationEndpoints,
  type SolveInput
} from "../../../vendor/iapws-if97/index.js";

export const STEAM_PROPERTY_UNITS = Object.freeze({
  pressure: "MPa",
  temperature: "K",
  specificVolume: "m^3/kg",
  enthalpy: "kJ/kg",
  entropy: "kJ/(kg*ΔK)",
  internalEnergy: "kJ/kg",
  quality: "dimless"
} as const);

type QueryMode = "PT" | "PH" | "PS" | "Px" | "Tx";
type SteamQuery =
  | { mode: "PT"; p: number; T: number }
  | { mode: "PH"; p: number; h: number }
  | { mode: "PS"; p: number; s: number }
  | { mode: "Px"; p: number; x: number }
  | { mode: "Tx"; T: number; x: number };

export interface NormalizedSteamEndpoint {
  readonly region: Region;
  readonly pressure: number;
  readonly temperature: number;
  readonly specificVolume: number;
  readonly enthalpy: number;
  readonly entropy: number;
  readonly internalEnergy: number;
}

export interface NormalizedSteamSaturation {
  readonly pressure: number;
  readonly temperature: number;
  readonly liquid: NormalizedSteamEndpoint;
  readonly vapor: NormalizedSteamEndpoint;
}

export type SteamPhase =
  | "saturated-liquid"
  | "saturated-vapor"
  | "wet-steam"
  | "compressed-liquid"
  | "superheated-vapor"
  | "region-3-fluid"
  | "high-temperature-vapor"
  | "unknown";

export interface SteamStateResult {
  readonly region: Region;
  readonly regionName: string;
  readonly phase: SteamPhase;
  readonly pressure: number;
  readonly temperature: number;
  readonly specificVolume: number;
  readonly enthalpy: number;
  readonly entropy: number;
  readonly internalEnergy: number;
  readonly quality: number | null;
  readonly saturation: NormalizedSteamSaturation | null;
}

export class SteamPropertyError extends Error {
  readonly code: string;
  readonly query: Readonly<Record<string, unknown>>;
  readonly upstreamName: string | null;

  constructor(
    code: string,
    message: string,
    query: Readonly<Record<string, unknown>>,
    cause?: unknown
  ) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "SteamPropertyError";
    this.code = code;
    this.query = Object.freeze({ ...query });
    this.upstreamName = cause instanceof Error ? cause.name : null;
  }
}

const QUERY_FIELDS: Readonly<Record<QueryMode, readonly string[]>> = Object.freeze({
  PT: ["p", "T"],
  PH: ["p", "h"],
  PS: ["p", "s"],
  Px: ["p", "x"],
  Tx: ["T", "x"]
});

function validateQuery(input: unknown): SteamQuery {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new SteamPropertyError("invalid-query", "A steam-property query must be an object.", {});
  }

  const record = input as Record<string, unknown>;
  const mode = record.mode;
  if (typeof mode !== "string" || !(Object.hasOwn(QUERY_FIELDS, mode))) {
    throw new SteamPropertyError(
      "unsupported-query",
      "Supported IF97 query pairs are PT, PH, PS, Px, and Tx.",
      record
    );
  }

  const fields = QUERY_FIELDS[mode as QueryMode];
  const query: Record<string, unknown> = { mode };
  for (const field of fields) {
    const value = record[field];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new SteamPropertyError(
        "invalid-query",
        "Query field [" + field + "] must be a finite number.",
        record
      );
    }
    query[field] = value;
  }

  if (typeof query.p === "number" && query.p <= 0) {
    throw new SteamPropertyError("invalid-query", "Pressure must be greater than zero MPa.", record);
  }
  if (typeof query.T === "number" && query.T <= 0) {
    throw new SteamPropertyError("invalid-query", "Temperature must be greater than zero kelvin.", record);
  }
  if (typeof query.x === "number" && (query.x < 0 || query.x > 1)) {
    throw new SteamPropertyError("invalid-query", "Vapor quality must be within [0, 1].", record);
  }

  return query as SteamQuery;
}

function normalizeEndpoint(endpoint: Omit<BasicProperties, "saturation">): NormalizedSteamEndpoint {
  return Object.freeze({
    region: endpoint.region,
    pressure: endpoint.pressure,
    temperature: endpoint.temperature,
    specificVolume: endpoint.specificVolume,
    enthalpy: endpoint.enthalpy,
    entropy: endpoint.entropy,
    internalEnergy: endpoint.internalEnergy
  });
}

function normalizeSaturation(
  saturation: SaturationEndpoints | undefined
): NormalizedSteamSaturation | null {
  if (!saturation) return null;
  return Object.freeze({
    pressure: saturation.pressure,
    temperature: saturation.temperature,
    liquid: normalizeEndpoint(saturation.liquid),
    vapor: normalizeEndpoint(saturation.vapor)
  });
}

function classifyPhase(state: BasicProperties): SteamPhase {
  if (state.region === Region.Region4) {
    if (state.quality === 0) return "saturated-liquid";
    if (state.quality === 1) return "saturated-vapor";
    return "wet-steam";
  }
  if (state.region === Region.Region1) return "compressed-liquid";
  if (state.region === Region.Region2) return "superheated-vapor";
  if (state.region === Region.Region3) return "region-3-fluid";
  if (state.region === Region.Region5) return "high-temperature-vapor";
  return "unknown";
}

/** Resolve one independently known pair to a coherent SI state. */
export function querySteamState(input: unknown): SteamStateResult {
  const query = validateQuery(input);
  let raw: BasicProperties;
  try {
    raw = solveBasic(query as SolveInput);
  } catch (error: unknown) {
    const code = error instanceof AmbiguousStateError
      ? "ambiguous-state"
      : error instanceof OutOfRangeError
        ? "out-of-range"
        : error instanceof ConvergenceError
          ? "convergence"
          : error instanceof IF97Error
            ? "invalid-state"
            : "calculation";
    throw new SteamPropertyError(
      code,
      "IAPWS-IF97 could not resolve the requested steam state: " +
        (error instanceof Error ? error.message : String(error)),
      query,
      error
    );
  }

  const numericFields = [
    "pressure", "temperature", "specificVolume",
    "enthalpy", "entropy", "internalEnergy"
  ] as const;
  for (const field of numericFields) {
    if (!Number.isFinite(raw[field])) {
      throw new SteamPropertyError(
        "invalid-state",
        "IAPWS-IF97 returned a non-finite [" + field + "] value.",
        query
      );
    }
  }
  if (raw.quality !== null &&
      (!Number.isFinite(raw.quality) || raw.quality < 0 || raw.quality > 1)) {
    throw new SteamPropertyError(
      "invalid-state",
      "IAPWS-IF97 returned an invalid vapor quality.",
      query
    );
  }

  return Object.freeze({
    region: raw.region,
    regionName: "Region " + raw.region,
    phase: classifyPhase(raw),
    pressure: raw.pressure,
    temperature: raw.temperature,
    specificVolume: raw.specificVolume,
    enthalpy: raw.enthalpy,
    entropy: raw.entropy,
    internalEnergy: raw.internalEnergy,
    quality: raw.quality,
    saturation: normalizeSaturation(raw.saturation)
  });
}

export const IF97_REGIONS = Object.freeze({
  REGION_1: Region.Region1,
  REGION_2: Region.Region2,
  REGION_3: Region.Region3,
  REGION_4: Region.Region4,
  REGION_5: Region.Region5
});
