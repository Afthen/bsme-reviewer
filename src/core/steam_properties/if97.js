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
  ConvergenceError
} from "../../vendor/iapws-if97/index.js";

export const STEAM_PROPERTY_UNITS = Object.freeze({
  pressure: "MPa",
  temperature: "K",
  specificVolume: "m^3/kg",
  enthalpy: "kJ/kg",
  entropy: "kJ/(kg*ΔK)",
  internalEnergy: "kJ/kg",
  quality: "dimless"
});

const QUERY_FIELDS = Object.freeze({
  PT: ["p", "T"],
  PH: ["p", "h"],
  PS: ["p", "s"],
  Px: ["p", "x"],
  Tx: ["T", "x"]
});

export class SteamPropertyError extends Error {
  constructor(code, message, query, cause = undefined) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "SteamPropertyError";
    this.code = code;
    this.query = Object.freeze({ ...query });
    this.upstreamName = cause?.name || null;
  }
}

function validateQuery(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new SteamPropertyError("invalid-query", "A steam-property query must be an object.", {});
  }
  const fields = QUERY_FIELDS[input.mode];
  if (!fields) {
    throw new SteamPropertyError(
      "unsupported-query",
      "Supported IF97 query pairs are PT, PH, PS, Px, and Tx.",
      input
    );
  }
  const query = { mode: input.mode };
  for (const field of fields) {
    const value = input[field];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new SteamPropertyError(
        "invalid-query",
        "Query field [" + field + "] must be a finite number.",
        input
      );
    }
    query[field] = value;
  }
  if (Object.prototype.hasOwnProperty.call(query, "p") && query.p <= 0) {
    throw new SteamPropertyError("invalid-query", "Pressure must be greater than zero MPa.", input);
  }
  if (Object.prototype.hasOwnProperty.call(query, "T") && query.T <= 0) {
    throw new SteamPropertyError("invalid-query", "Temperature must be greater than zero kelvin.", input);
  }
  if (Object.prototype.hasOwnProperty.call(query, "x") && (query.x < 0 || query.x > 1)) {
    throw new SteamPropertyError("invalid-query", "Vapor quality must be within [0, 1].", input);
  }
  return query;
}

function normalizeEndpoint(endpoint) {
  if (!endpoint) return null;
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

function classifyPhase(state) {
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

/**
 * Resolve one independently known pair to a coherent SI state.
 *
 * Pressure is MPa, temperature K, h/u kJ/kg, s kJ/(kg·K), and quality
 * is a vapor mass fraction in [0, 1].
 */
export function querySteamState(input) {
  const query = validateQuery(input);
  let raw;
  try {
    raw = solveBasic(query);
  } catch (error) {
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
  ];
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

  const saturation = raw.saturation
    ? Object.freeze({
        pressure: raw.saturation.pressure,
        temperature: raw.saturation.temperature,
        liquid: normalizeEndpoint(raw.saturation.liquid),
        vapor: normalizeEndpoint(raw.saturation.vapor)
      })
    : null;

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
    saturation
  });
}

export const IF97_REGIONS = Object.freeze({
  REGION_1: Region.Region1,
  REGION_2: Region.Region2,
  REGION_3: Region.Region3,
  REGION_4: Region.Region4,
  REGION_5: Region.Region5
});
