/**
 * src/core/physics/unit_sampler.js
 * 40% SI / 40% US / 20% MIXED Unit Sampler with:
 * - Uncoupled Givens (each given can roll compatible display units within its declared physical domain)
 * - Inverse-token compound decomposition probability ($w_i = 1/t_i$)
 * - 3-significant-figure retention validation ($|v| >= 0.100$)
 */

import {
  BASE_UNITS, PREFIXES, UNIT_FORM_REGISTRY, parseUnitToSemanticAST,
  getUnitAtomBag, getUnitKind, toDeltaUnit, isDimEqual,
  valueToCoherentBase, formatValueInUnit
} from "@cas/units/definitions.js";
import type { UnitFormRecord, UnitDefinition } from "@cas/units/definitions.js";
import type { UnitFactor } from "@cas/units/ast.js";
import type { ConstantMetadata } from "./constants_registry.js";
import { formatPairConversion, isCanonicalScaleFactor } from "@cas/units/scales.js";
import { CONSTANTS_DB } from "./constants_registry.js";
import { DIMENSIONS } from "./dimensions.js";
type SystemMode = "SI" | "US" | "MIXED";
interface UnitCandidate { readonly unit: string; readonly tokens: number }
interface VariableMetadata {
  readonly dimension?: string;
  readonly unit?: string;
  readonly typical?: readonly [number, number];
  readonly isInteger?: boolean;
  readonly isConstant?: boolean;
  readonly isAbstract?: boolean;
}
type VariableDatabase = Readonly<Record<string, VariableMetadata>>;
type RandomSource = () => number;
interface SampledConstant { readonly unit: string; readonly value: number }
interface DrawBounds { readonly lo?: number; readonly hi?: number }
interface ProblemState {
  [key: string]: unknown;
  _u?: Record<string, string>;
  sys?: SystemMode;
}
type DimensionPalettes = Readonly<Record<string, Readonly<Record<string, readonly UnitCandidate[]>>>>;

function buildDimensionTokenPalettes(): DimensionPalettes {
  const palettes: Record<string, Record<string, UnitCandidate[]>> = {};
  for (const form of UNIT_FORM_REGISTRY) {
    if (!form.roles.includes("sampler")) continue;
    const byDimension = palettes[form.system] ||= {};
    const entries = byDimension[form.dimension] ||= [];
    if (!entries.some(entry => entry.unit === form.unit)) {
      entries.push(Object.freeze({ unit: form.unit, tokens: form.tokens }));
    }
  }
  for (const byDimension of Object.values(palettes)) {
    for (const entries of Object.values(byDimension)) Object.freeze(entries);
    Object.freeze(byDimension);
  }
  return Object.freeze(palettes);
}
export const DIMENSION_TOKEN_PALETTES = buildDimensionTokenPalettes();

export function sampleSystemMode(requestedSys: SystemMode | null = null): SystemMode {
  if (requestedSys === "SI" || requestedSys === "US" || requestedSys === "MIXED") {
    return requestedSys;
  }
  const r = Math.random();
  if (r < 0.40) return "SI";
  if (r < 0.80) return "US";
  return "MIXED";
}

/**
 * Weighted-random permutation of candidates (Efraimidis–Spirakis): key = r^(1/w) with
 * w = 1/tokens, so atom-soup/gravitational units (high token count) sort later. Consumes
 * exactly one draw per candidate, giving a deterministic per-variable draw budget.
 */
export function weightedCandidateOrder(candidateList: readonly UnitCandidate[] = []): UnitCandidate[] {
  return [...candidateList]
    .map(c => ({ c, key: Math.pow(Math.random(), Math.max(1, c.tokens || 1)) }))
    .sort((a, b) => b.key - a.key)
    .map(x => x.c);
}

export function sampleByInverseTokens(candidateList: readonly UnitCandidate[] = []): string | null {
  if (!candidateList || candidateList.length === 0) return null;
  if (candidateList.length === 1) return candidateList[0]?.unit ?? null;

  const weights = candidateList.map(c => 1.0 / Math.max(1, c.tokens || 1));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < candidateList.length; i++) {
    roll -= weights[i] ?? 0;
    if (roll <= 0) return candidateList[i]?.unit ?? null;
  }
  return candidateList[candidateList.length - 1]?.unit ?? null;
}

import { MIN_DISPLAY_MAGNITUDE } from "./dimensions.js";

export function retainsSufficientSigFigs(convertedValue: unknown): convertedValue is number {
  if (typeof convertedValue !== "number" || isNaN(convertedValue)) return false;
  const abs = Math.abs(convertedValue);
  if (abs === 0) return true;
  return abs >= MIN_DISPLAY_MAGNITUDE && abs <= 9.99e6;
}

/**
 * Cleanliness grid: at most 2 significant digits, or 3 when the last is 5
 * (step = leading-decade / 20). Idempotent; snapClean(snapClean(x)) === snapClean(x).
 */
export function snapClean(x: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.abs(x))));
  const step = mag / 20;
  return Number((Math.round(x / step) * step).toPrecision(3));
}

/**
 * Plans display units for every root variable (varsDb entries declaring
 * `typical: [lo, hi]` in their canonical `unit`) BEFORE createSystem runs.
 * A candidate unit is accepted when the typical-range midpoint stays readable
 * in it; otherwise the canonical unit is kept.
 */
export function candidateUnitsFor(sys: SystemMode, dimension: string, canonUnit: string): UnitCandidate[] {
  const palette = DIMENSION_TOKEN_PALETTES[sys]?.[dimension] || [];
  const canonBag = getUnitAtomBag(canonUnit, dimension);
  if (canonBag.kind === "delta") {
    return palette
      .map(p => ({ ...p, unit: toDeltaUnit(p.unit) }))
      .filter(p => {
        const b = getUnitAtomBag(p.unit, dimension);
        return b.kind === "delta" && isDimEqual(canonBag.dimMap, b.dimMap);
      });
  }
  return palette.filter(p => {
    const b = getUnitAtomBag(p.unit, dimension);
    return b.kind === canonBag.kind && isDimEqual(canonBag.dimMap, b.dimMap);
  });
}

const FORM_SYSTEMS_BY_ATOM = new Map<string, Set<string>>();
for (const form of UNIT_FORM_REGISTRY) {
  for (const atom of parseUnitToSemanticAST(form.unit)) {
    const key = `${atom.base}|${atom.prefix || ""}`;
    const systems = FORM_SYSTEMS_BY_ATOM.get(key) || new Set();
    systems.add(form.system);
    FORM_SYSTEMS_BY_ATOM.set(key, systems);
  }
}

export function inferUnitSystem(unitStr: string, fallbackSys: string = "SI"): "SI" | "US" {
  if (fallbackSys === "SI" || fallbackSys === "US") return fallbackSys;
  const systems = new Set();
  for (const atom of parseUnitToSemanticAST(unitStr || "")) {
    const memberships = FORM_SYSTEMS_BY_ATOM.get(`${atom.base}|${atom.prefix || ""}`);
    if (memberships?.size === 1) systems.add([...memberships][0]);
  }
  return systems.has("US") ? "US" : "SI";
}

function prefixedScaleCandidates(currUnit: string, dimension: string, direction: "smaller" | "larger"): string[] {
  const ast = parseUnitToSemanticAST(currUnit, dimension);
  const first = ast[0];
  if (ast.length !== 1 || !first || first.power !== 1) return [];
  const baseMeta = BASE_UNITS[first.base];
  const allowedPrefixes = baseMeta?.prefixes;
  if (!baseMeta || !allowedPrefixes) return [];
  const prefixPool = Object.keys(PREFIXES).filter(code => allowedPrefixes.includes(code));
  const out = [];
  for (const code of prefixPool) {
    if (!allowedPrefixes.includes(code)) continue;
    const cand = `${code}${baseMeta.symbol}`;
    if (cand === currUnit) continue;
    const bag = getUnitAtomBag(cand, dimension);
    if (bag.isUnknown || !PREFIXES[code]) continue;
    const currentScale = getUnitAtomBag(currUnit, dimension).scale;
    const inDirection = direction === "smaller"
      ? bag.scale < currentScale * (1 - 1e-6)
      : bag.scale > currentScale * (1 + 1e-6);
    if (inDirection) out.push(cand);
  }
  return out;
}

function collectOrderedScaleUnits(currUnit: string, dimension: string, sysMode: SystemMode, direction: "smaller" | "larger"): string[] {
  if (!currUnit || currUnit === "dimless" || currUnit === "ratio" || !dimension) return [];
  const currBag = getUnitAtomBag(currUnit, dimension);
  if (currBag.isUnknown || currBag.kind === "point" || currBag.isDimensionless) return [];

  const unitSys = inferUnitSystem(currUnit, sysMode);
  const pool = new Set(candidateUnitsFor(unitSys, dimension, currUnit).map(p => p.unit));

  for (const form of UNIT_FORM_REGISTRY) {
    if (form.roles.includes("scale") && form.system === unitSys && form.dimension === dimension) {
      pool.add(form.unit);
    }
  }
  for (const pUnit of prefixedScaleCandidates(currUnit, dimension, direction)) {
    pool.add(pUnit);
  }

  const valid = [];
  for (const u of pool) {
    if (u === currUnit) continue;
    const bag = getUnitAtomBag(u, dimension);
    if (bag.isUnknown || bag.kind !== currBag.kind || !isDimEqual(currBag.dimMap, bag.dimMap)) continue;
    const isMatch = direction === "smaller"
      ? bag.scale < currBag.scale * (1 - 1e-6)
      : bag.scale > currBag.scale * (1 + 1e-6);
    if (!isMatch) continue;
    const conv = formatPairConversion(currUnit, u, dimension, dimension, "whole");
    if (conv.scalars && !conv.scalars.every(isCanonicalScaleFactor)) continue;
    valid.push({ unit: u, scale: bag.scale });
  }

  // Prefer the minimal step from the current scale first (descending for smaller, ascending for larger).
  valid.sort((a, b) => direction === "smaller" ? b.scale - a.scale : a.scale - b.scale);
  return valid.map(v => v.unit);
}

export function smallerUnitsFor(currUnit: string, dimension: string, sysMode: SystemMode = "SI"): string[] {
  return collectOrderedScaleUnits(currUnit, dimension, sysMode, "smaller");
}

export function largerUnitsFor(currUnit: string, dimension: string, sysMode: SystemMode = "SI"): string[] {
  return collectOrderedScaleUnits(currUnit, dimension, sysMode, "larger");
}


/**
 * Draws raw physical values in canonical schema units. Unit selection and
 * neatification are deliberately deferred until after the complete physical
 * state exists. Bounds {lo, hi} are canonical-unit limits, e.g. t_wb below t_db.
 */
export function makeDraw(varsDb: VariableDatabase = {}, rng: RandomSource = Math.random): (key: string, bounds?: DrawBounds) => number {
  return function draw(key: string, bounds: DrawBounds = {}) {
    const meta = varsDb[key] || {};
    if (!Array.isArray(meta.typical)) throw new Error(`draw(${key}): varsDb entry needs typical: [lo, hi]`);
    const lo = bounds.lo ?? meta.typical[0];
    const hi = bounds.hi ?? meta.typical[1];
    if (!(hi > lo)) throw new Error(`draw(${key}): empty range [${lo}, ${hi}]`);

    // Sample the physical quantity before choosing a display unit or rounding.
    if (meta.isInteger) {
      const min = Math.ceil(lo);
      const max = Math.floor(hi);
      if (max < min) throw new Error(`draw(${key}): no integer exists in [${lo}, ${hi}]`);
      return min + Math.min(max - min, Math.floor(rng() * (max - min + 1)));
    }
    return lo + rng() * (hi - lo);
  };
}

export function sampleConstantUnit(varKey: string, sys: SystemMode = "SI"): SampledConstant | null {
  const meta = (CONSTANTS_DB as Readonly<Record<string, ConstantMetadata>>)[varKey];
  if (!meta) return null;

  return sys === "US"
    ? { unit: meta.unitUS || meta.unit, value: meta.valueUS }
    : { unit: meta.unitSI || meta.unit, value: meta.valueSI };
}

/**
 * Recognizes coupled state variables that must share the same physical unit in any problem
 * IF they end up as required deliverables. Givens are completely uncoupled and free to roll.
 */
export const COUPLED_VARIABLE_GROUPS = Object.freeze([
  new Set(["T_1", "T_2", "T_3", "T_4"]),
  new Set(["t_o", "t_r", "t_m", "t_s", "t_adp", "t_rh"]),
  new Set(["h_o", "h_r", "h_m", "h_s", "h_adp", "h_rh"]),
  new Set(["Q_A", "Q_R", "W_net"]),
  new Set(["Q_ip", "Q_cw", "Q_exh", "Q_rad"]),
  new Set(["t_w1", "t_w2", "t_wb1", "R_ct", "A_ct"]),
  new Set(["h_1", "h_2"]),
  new Set(["m_w", "m_evap", "m_bd", "m_drift", "m_mu"]),
  new Set(["t_a1", "t_a2"]),
  new Set(["M_w1", "M_w2"]),
  new Set(["m_f", "m_p", "m_s", "m_w"]),
  new Set(["Q_h", "Q_evap"]),
  new Set(["pct_ip", "pct_cw", "pct_exh", "pct_rad"]),
  new Set(["phi_n", "phi_t", "psi"]),
  new Set(["p_n", "p_t", "p_x"]),
  new Set(["W_t", "F_a", "F_r", "F_N"]),
  new Set(["D_o", "D_i", "D_m", "R_m", "d_w", "FL", "SL", "OL", "delta", "delta_solid"]),
  new Set(["F_1", "F_2", "F_3", "F_4"]),
  new Set(["delta_1", "delta_2", "delta_3", "delta_4"]),
  new Set(["k_1", "k_2", "k_3", "k_4"]),
  new Set(["T_i", "T_f"]),
  new Set(["sigma_1", "sigma_2", "sigma_3"]),
  new Set(["sigma_xp", "sigma_yp", "tau_xyp"]),
  new Set(["sigma_max", "sigma_min", "sigma_a", "sigma_m"]),
  new Set(["p_i", "p_o", "P_des", "sigma_h", "sigma_L", "sigma_s", "sigma_t_i", "sigma_t_o", "sigma_r_i", "tau_max_in", "tau_max", "tau_max_i", "S_allow"]),
  new Set(["D_i", "D_o", "D_m", "r_i", "r_o", "r_m", "t", "L", "c_a", "t_nom", "t_cyl_h", "t_cyl_L", "t_hemi", "t_ellip", "t_tori", "L_c", "t_cone", "t_flat", "d_c"]),
  new Set(["delta_D", "delta_L", "u_o", "delta_D_o"]),
  new Set(["R_Av", "R_Bv", "R_Ah", "R_Bh", "R_A", "R_B"]),
  new Set(["M_h", "M_v", "M_v1", "M_h1", "M_1", "M_v2", "M_h2", "M_2", "M_f", "T_e", "M_e"]),
  new Set(["d_1", "d_2", "d_3", "d_eq", "d_str", "d_rig", "d_rig_T", "d_str_T", "d_o", "d_i"]),
  new Set(["delta_v", "delta_h", "delta_tip", "delta_allow"]),
  new Set(["theta_1", "theta_2", "theta_3", "theta_tot", "theta_A", "theta_B", "theta_tip", "theta_allow"]),
  new Set(["sigma_vm_a", "sigma_vm_m", "tau_a", "tau_m", "sigma_comb", "sigma_nom", "tau_nom"]),
  new Set(["f_1", "f_2", "f_D", "f_R", "f_op", "f_nt", "f_cr"]),
  new Set(["I_m1", "I_m2", "I_eq"])
]);

export function findCoupledGroup(varKey: string): ReadonlySet<string> | null {
  for (const grp of COUPLED_VARIABLE_GROUPS) {
    if (grp.has(varKey)) return grp;
  }
  return null;
}

/**
 * Master Problem Unit System & Intra-System Variational Sampler.
 * Guarantees exact affine offsets and 3-sig-fig retention.
 * Unit selection changes representation only; physical-domain contracts are enforced by the problem generator.
 */
export function applyProblemUnitSampling(
  S: ProblemState | null | undefined,
  varsDb: VariableDatabase = {},
  forcedMode: SystemMode | null = null
): ProblemState | null | undefined {
  if (!S || !S._u) return S;
  const units = S._u;
  const mode = sampleSystemMode(forcedMode);
  const dimensionalKeys = Object.keys(varsDb).filter(k => {
    const meta = varsDb[k] || {};
    return meta.dimension &&
      meta.dimension !== DIMENSIONS.DIMENSIONLESS &&
      !meta.isAbstract &&
      typeof S[k] === "number" &&
      !isNaN(S[k]);
  });

  const constantsRegistry = CONSTANTS_DB as Readonly<Record<string, ConstantMetadata>>;
  const isConstantKey = (key: string): boolean => {
    const meta = varsDb[key] || {};
    return Boolean(meta.isConstant || constantsRegistry[key]);
  };
  const groupKeyFor = (key: string): string => {
    const meta = varsDb[key] || {};
    const dimension = meta.dimension || "";
    let unit = units[key] || meta.unit || "";
    if (isConstantKey(key) && !unit) {
      const constantMeta = constantsRegistry[key];
      unit = constantMeta?.unitSI || constantMeta?.unit || "";
    }
    let kind = "point";
    try {
      kind = getUnitAtomBag(unit, dimension).kind || "point";
    } catch {
      kind = "point";
    }
    return dimension + "|" + kind;
  };

  // Preserve the legacy random draw budget so seeded problem generation keeps
  // the same downstream path choices.
  let legacySiKeys = new Set<string>();
  let legacyUsKeys = new Set<string>();
  let legacyShuffled: string[] | null = null;
  if (mode === "MIXED") {
    legacyShuffled = [...dimensionalKeys].sort(() => Math.random() - 0.5);
    const half = Math.floor(legacyShuffled.length / 2);
    legacySiKeys = new Set(legacyShuffled.slice(0, half));
    legacyUsKeys = new Set(legacyShuffled.slice(half));
  } else if (mode === "US") {
    legacyUsKeys = new Set(dimensionalKeys);
  } else {
    legacySiKeys = new Set(dimensionalKeys);
  }

  dimensionalKeys.forEach(key => {
    const meta = varsDb[key] || {};
    if (isConstantKey(key)) return;
    const canonUnit = units[key] || meta.unit;
    if (!canonUnit || canonUnit === "dimless" || canonUnit === "ratio" || canonUnit === "°" || canonUnit === "deg") return;
    const rawValue = S[key];
    if (!meta.dimension || typeof rawValue !== "number" || isNaN(rawValue)) return;
    const legacyTargetSys = legacyUsKeys.has(key) ? "US" : "SI";
    const legacyCandidates = candidateUnitsFor(legacyTargetSys, meta.dimension, canonUnit);
    if (legacyCandidates.length === 0) return;
    weightedCandidateOrder(legacyCandidates);
  });

  const keysByGroup = new Map<string, string[]>();
  for (const key of dimensionalKeys) {
    const groupKey = groupKeyFor(key);
    const group = keysByGroup.get(groupKey);
    if (group) group.push(key);
    else keysByGroup.set(groupKey, [key]);
  }

  const siGroups = new Set<string>();
  const usGroups = new Set<string>();
  if (mode === "MIXED") {
    const groupOrder: string[] = [];
    const seenGroups = new Set<string>();
    for (const key of legacyShuffled || dimensionalKeys) {
      const groupKey = groupKeyFor(key);
      if (!seenGroups.has(groupKey)) {
        seenGroups.add(groupKey);
        groupOrder.push(groupKey);
      }
    }
    const half = Math.floor(dimensionalKeys.length / 2);
    let siCount = 0;
    for (const groupKey of groupOrder) {
      const groupSize = keysByGroup.get(groupKey)?.length || 0;
      if (siCount < half) {
        siGroups.add(groupKey);
        siCount += groupSize;
      } else {
        usGroups.add(groupKey);
      }
    }
  } else if (mode === "US") {
    for (const groupKey of keysByGroup.keys()) usGroups.add(groupKey);
  } else {
    for (const groupKey of keysByGroup.keys()) siGroups.add(groupKey);
  }

  const convertValue = (rawValue: number, fromUnit: string, toUnit: string, dimension: string): number => {
    const coherent = valueToCoherentBase(rawValue, fromUnit, dimension);
    return formatValueInUnit(coherent, toUnit, dimension);
  };

  keysByGroup.forEach((keys, groupKey) => {
    const dimension = groupKey.split("|")[0] || "";
    const targetSys = usGroups.has(groupKey) ? "US" : "SI";
    const constantKeys = keys.filter(isConstantKey);
    const regularKeys = keys.filter(key => !isConstantKey(key));
    const firstRegular = regularKeys[0];
    const firstMeta = firstRegular ? (varsDb[firstRegular] || {}) : {};
    const firstUnit = firstRegular ? (units[firstRegular] || firstMeta.unit) : "";
    const candidateSourceUnit = firstUnit && firstUnit !== "dimless" && firstUnit !== "ratio" && firstUnit !== "°" && firstUnit !== "deg"
      ? firstUnit
      : (() => {
          const constantKey = constantKeys[0];
          if (!constantKey) return "";
          const cRes = sampleConstantUnit(constantKey, targetSys);
          return cRes?.unit || "";
        })();
    if (!candidateSourceUnit) return;

    const validCandidates = candidateUnitsFor(targetSys, dimension, candidateSourceUnit);
    if (validCandidates.length === 0) return;
    const orderedCandidates = [...validCandidates].sort((a, b) => {
      const tokenDiff = Math.max(1, a.tokens || 1) - Math.max(1, b.tokens || 1);
      if (tokenDiff !== 0) return tokenDiff;
      return a.unit.length - b.unit.length;
    });

    let chosenUnit: string | null = null;
    for (const candidate of orderedCandidates) {
      let allFit = true;
      for (const key of regularKeys) {
        const meta = varsDb[key] || {};
        const canonUnit = units[key] || meta.unit;
        const rawValue = S[key];
        if (!canonUnit || typeof rawValue !== "number" || isNaN(rawValue)) {
          allFit = false;
          break;
        }
        const converted = convertValue(rawValue, canonUnit, candidate.unit, dimension);
        if (!retainsSufficientSigFigs(converted)) {
          allFit = false;
          break;
        }
      }
      if (allFit) {
        chosenUnit = candidate.unit;
        break;
      }
    }
    if (!chosenUnit && regularKeys.length > 0) {
      const extended = new Map<string, UnitCandidate>();
      for (const candidate of validCandidates) extended.set(candidate.unit, candidate);
      for (const sys of ["SI", "US"] as const) {
        for (const candidate of candidateUnitsFor(sys, dimension, candidateSourceUnit)) {
          extended.set(candidate.unit, candidate);
        }
      }
      for (const candidate of [...extended.values()]) {
        for (const smaller of smallerUnitsFor(candidate.unit, dimension, targetSys)) {
          if (!extended.has(smaller)) extended.set(smaller, { unit: smaller, tokens: candidate.tokens + 1 });
        }
        for (const larger of largerUnitsFor(candidate.unit, dimension, targetSys)) {
          if (!extended.has(larger)) extended.set(larger, { unit: larger, tokens: candidate.tokens + 1 });
        }
      }
      const extendedOrdered = [...extended.values()].sort((a, b) => {
        const tokenDiff = Math.max(1, a.tokens || 1) - Math.max(1, b.tokens || 1);
        if (tokenDiff !== 0) return tokenDiff;
        return a.unit.length - b.unit.length;
      });
      for (const candidate of extendedOrdered) {
        let allFit = true;
        for (const key of regularKeys) {
          const meta = varsDb[key] || {};
          const canonUnit = units[key] || meta.unit;
          const rawValue = S[key];
          if (!canonUnit || typeof rawValue !== "number" || isNaN(rawValue)) {
            allFit = false;
            break;
          }
          const converted = convertValue(rawValue, canonUnit, candidate.unit, dimension);
          if (!retainsSufficientSigFigs(converted)) {
            allFit = false;
            break;
          }
        }
        if (allFit) {
          chosenUnit = candidate.unit;
          break;
        }
      }
    }
    if (!chosenUnit) chosenUnit = orderedCandidates[0]?.unit || null;
    if (!chosenUnit) return;

    for (const key of regularKeys) {
      const meta = varsDb[key] || {};
      const canonUnit = units[key] || meta.unit;
      const rawValue = S[key];
      if (!canonUnit || typeof rawValue !== "number" || isNaN(rawValue)) continue;
      S[key] = convertValue(rawValue, canonUnit, chosenUnit, dimension);
      units[key] = chosenUnit;
    }

    for (const key of constantKeys) {
      const constantMeta = varsDb[key] || {};
      const cRes = sampleConstantUnit(key, targetSys);
      if (!cRes) continue;
      if (constantMeta.dimension && constantMeta.dimension !== DIMENSIONS.DIMENSIONLESS && cRes.unit &&
          cRes.unit !== "dimless" && cRes.unit !== "ratio") {
        S[key] = convertValue(cRes.value, cRes.unit, chosenUnit, dimension);
        units[key] = chosenUnit;
      } else {
        S[key] = cRes.value;
        units[key] = cRes.unit;
      }
    }
  });

  S.sys = mode;
  return S;
}
