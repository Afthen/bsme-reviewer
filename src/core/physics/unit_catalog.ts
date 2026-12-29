/**
 * src/core/physics/unit_catalog.js
 * Pure unit catalog for the converter card: categories derived from complete SI base
 * vectors and semantic quantity kinds in BASE_UNITS, chip composition, and conversions.
 */

import {
  BASE_UNITS, PREFIXES, PREFIX_SYMBOLS, UNIT_FORM_REGISTRY, parseUnitToSemanticAST, getUnitAtomBag, isDimEqual,
  areQuantityKindsCompatible, convertUnitValue, unitToTex, unitToCancelledTex, formatPairConversion,
  buildCompoundTokenConversions, isCanonicalScaleFactor
} from "@cas/units/index.js";
import { fmtSigFig } from "@core/physics/dimensions.js";
import { buildTempConversionExpr } from "@core/knowledge/derivation.js";

import type { DimensionVector, UnitAtomBag, UnitDefinition } from "@cas/units/definitions.js";
import type { CompoundTokenConversionResult, ScaleConversionResult } from "@cas/units/scales.js";

export type UnitRow = "num" | "den";

export interface UnitChip {
  entryId: string;
  prefix: string | null;
  power: number;
}

export interface UnitSide {
  num: UnitChip[];
  den: UnitChip[];
}

export interface UnitEntry {
  id: string;
  kind: "base" | "preset";
  unit: string;
  label: string;
  subtitle: string;
  prefixes: string[];
  prefixOptions?: Array<string | null>;
}

export interface UnitCategory {
  id: string;
  label: string;
  dimMap: DimensionVector;
  quantityKind: string;
  entries: UnitEntry[];
}

export type RequiredUnitContract = Pick<UnitAtomBag, "dimMap" | "kind" | "quantityKind">;

export interface UnitCompositionOptions {
  sideState?: Partial<UnitSide>;
  row?: UnitRow;
  index?: number | null;
  requiredContract?: RequiredUnitContract | null;
}

export interface ConversionFailure {
  ok: false;
  reason: string;
  fromDim?: string;
  toDim?: string;
}

export interface ConversionSuccess {
  ok: true;
  result: number;
  resultTex: string;
  toTex: string;
  scalars: number[];
  canonical: boolean;
  kind: "identity" | "affine" | "factor";
  lhsTex: string;
}

export type ConversionResult = ConversionFailure | ConversionSuccess;

type RegisteredChoiceMap = {
  map: Map<string, number>;
  bag: UnitAtomBag;
};

export function dimKeyOf(dimMap: DimensionVector = {}): string {
  return Object.entries(dimMap).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}${v}`).join("");
}

const LABEL_DEFINITIONS: ReadonlyArray<readonly [DimensionVector, string]> = [
  [{ L: 1 }, "Length"], [{ M: 1 }, "Mass"], [{ T: 1 }, "Time"], [{ Th: 1 }, "Temperature"],
  [{ M: 1, L: 1, T: -2 }, "Force"], [{ M: 1, L: -1, T: -2 }, "Pressure"],
  [{ M: 1, L: 2, T: -2 }, "Energy"], [{ M: 1, L: 2, T: -3 }, "Power"],
  [{ L: 3 }, "Volume"], [{ L: 3, T: -1 }, "Volume flow"], [{ T: -1 }, "Frequency"],
  [{ N: 1 }, "Amount of substance"], [{ M: 1, N: -1 }, "Molar mass"],
  [{ N: 1, T: -1 }, "Molar flow"], [{ L: 2, T: -2, Th: -1 }, "Specific heat capacity"],
  [{ M: 1, L: -1, T: -1 }, "Dynamic viscosity"], [{ L: 2, T: -1 }, "Kinematic viscosity"],
  [{ M: 1, T: -3 }, "Irradiance"],
  [{ L: 2 }, "Area"], [{ L: 4 }, "Second moment of area"], [{ Th: -1 }, "Thermal expansion"],
  [{ Ang: 1 }, "Angle"], [{ Ang: 2 }, "Solid angle"], [{ C: 1 }, "Count"],
  [{ C: 1, T: -1 }, "Rotational speed"], [{ Pct: 1 }, "Percent"],
  [{ I: 1 }, "Electric current"], [{ I: 1, T: 1 }, "Electric charge"],
  [{ M: 1, L: 2, T: -3, I: -1 }, "Electric potential"],
  [{ M: -1, L: -2, T: 4, I: 2 }, "Capacitance"],
  [{ M: 1, L: 2, T: -3, I: -2 }, "Electrical resistance"],
  [{ M: -1, L: -2, T: 3, I: 2 }, "Electrical conductance"],
  [{ M: 1, L: 2, T: -2, I: -1 }, "Magnetic flux"],
  [{ M: 1, T: -2, I: -1 }, "Magnetic flux density"],
  [{ M: 1, L: 2, T: -2, I: -2 }, "Inductance"],
  [{ Iv: 1 }, "Luminous intensity"], [{ Iv: 1, Ang: 2 }, "Luminous flux"],
  [{ Iv: 1, Ang: 2, L: -2 }, "Illuminance"],
  [{ L: 2, T: -2 }, "Specific energy"]
 ];
const LABELS = LABEL_DEFINITIONS.map(([m, label]) => ({ key: dimKeyOf(m), label }));

const KIND_LABELS: Readonly<Record<string, string>> = Object.freeze({
  "absolute-temperature": "Temperature",
  "temperature-interval": "Temperature interval",
  "angular-displacement": "Angle",
  "cycle-count": "Cycle count",
  "cyclic-frequency": "Frequency",
  "angular-frequency": "Angular frequency",
  "radioactive-activity": "Radioactive activity",
  "absorbed-dose": "Absorbed dose",
  "dose-equivalent": "Dose equivalent",
  "catalytic-activity": "Catalytic activity",
  "tooth-count": "Tooth count"
});

const parserPrefixCodesFor = (meta: UnitDefinition): string[] => [...(meta.prefixes || "")];
const pickerPrefixCodesFor = (meta: UnitDefinition): string[] => [...(meta.pickerPrefixes ?? parserPrefixCodesFor(meta))];

function buildCatalog(): UnitCategory[] {
  const cats = new Map<string, UnitCategory>();
  const catFor = (bag: UnitAtomBag): UnitCategory => {
    const dimensionKey = dimKeyOf(bag.dimMap);
    const quantityKind = bag.quantityKind || "linear";
    const key = `${dimensionKey}|${quantityKind}`;
    if (!cats.has(key)) {
      cats.set(key, {
        id: key,
        label: KIND_LABELS[quantityKind] || LABELS.find(l => l.key === dimensionKey)?.label || dimensionKey,
        dimMap: { ...bag.dimMap },
        quantityKind,
        entries: []
      });
    }
    return cats.get(key)!;
  };

  for (const [id, meta] of Object.entries(BASE_UNITS)) {
    catFor(getUnitAtomBag(meta.symbol)).entries.push({
      id, kind: "base", unit: meta.symbol, label: meta.displaySymbol || meta.symbol,
      subtitle: id.replace(/_/g, " "), prefixes: pickerPrefixCodesFor(meta)
    });
  }

  const baseSymbols = new Set(Object.values(BASE_UNITS).map(meta => meta.symbol));
  const seenForms = new Set<string>();
  for (const form of UNIT_FORM_REGISTRY) {
    if (!form.roles.includes("picker") || seenForms.has(form.unit) || baseSymbols.has(form.unit)) continue;
    const bag = getUnitAtomBag(form.unit);
    if (bag.isUnknown) continue;
    seenForms.add(form.unit);
    catFor(bag).entries.push({
      id: `form:${form.unit}`, kind: "preset", unit: form.unit,
      label: form.unit, subtitle: "registered form", prefixes: []
    });
  }

  const order = (category: UnitCategory): number => { const i = LABELS.findIndex(l => l.key === dimKeyOf(category.dimMap)); return i < 0 ? 999 : i; };
  return [...cats.values()].sort((a, b) => order(a) - order(b) || a.label.localeCompare(b.label));
}

const CATEGORIES: UnitCategory[] = buildCatalog();
export const ENTRY_BY_ID = new Map<string, UnitEntry>();
const CATEGORY_INDEX_BY_ENTRY = new Map<string, number>();
CATEGORIES.forEach((c, ci) => c.entries.forEach(e => { ENTRY_BY_ID.set(e.id, e); CATEGORY_INDEX_BY_ENTRY.set(e.id, ci); }));

export const getCategories = (): UnitCategory[] => CATEGORIES;
export const categoryIndexOf = (entryId: string): number => CATEGORY_INDEX_BY_ENTRY.get(entryId) ?? 0;

function signatureMap(unit: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const atom of parseUnitToSemanticAST(unit)) {
    const key = `${atom.base}|${atom.prefix || ""}`;
    map.set(key, (map.get(key) || 0) + atom.power);
  }
  for (const [key, power] of map) if (!power) map.delete(key);
  return map;
}
function signatureKey(map: ReadonlyMap<string, number>): string {
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, power]) => `${key}=${power}`).join(";");
}
const REGISTERED_CHOICE_SIGNATURES = new Set<string>();
const REGISTERED_CHOICE_MAPS: RegisteredChoiceMap[] = [];
function registerChoice(unit: string): void {
  const bag = getUnitAtomBag(unit);
  if (bag.isUnknown) return;
  const map = signatureMap(unit), key = signatureKey(map);
  if (!REGISTERED_CHOICE_SIGNATURES.has(key)) {
    REGISTERED_CHOICE_SIGNATURES.add(key);
    REGISTERED_CHOICE_MAPS.push({ map, bag });
  }
}
for (const meta of Object.values(BASE_UNITS)) {
  registerChoice(meta.symbol);
  for (const code of pickerPrefixCodesFor(meta)) registerChoice(`${code}${meta.symbol}`);
}
for (const form of UNIT_FORM_REGISTRY) {
  if (form.roles.includes("picker")) registerChoice(form.unit);
}
export function isRegisteredUnitChoice(unit: string): boolean {
  const bag = getUnitAtomBag(unit);
  return !bag.isUnknown && REGISTERED_CHOICE_SIGNATURES.has(signatureKey(signatureMap(unit)));
}
function hasOpposingFactors(unit: string): boolean {
  const signs = new Map<string, number>();
  for (const atom of parseUnitToSemanticAST(unit)) {
    const key = `${atom.base}|${atom.prefix || ""}`;
    const sign = Math.sign(atom.power);
    if (signs.has(key) && signs.get(key) !== sign) return true;
    signs.set(key, sign);
  }
  return false;
}
function isSignatureSubset(partial: ReadonlyMap<string, number>, complete: ReadonlyMap<string, number>): boolean {
  for (const [key, power] of partial) {
    const allowed = complete.get(key) || 0;
    if (!allowed || Math.sign(allowed) !== Math.sign(power) || Math.abs(power) > Math.abs(allowed)) return false;
  }
  return true;
}
export function choiceMatchesContract(choiceBag: UnitAtomBag, requiredContract: RequiredUnitContract | null): boolean {
  if (!requiredContract) return true;
  if (!isDimEqual(choiceBag.dimMap, requiredContract.dimMap)) return false;
  if ((choiceBag.kind === "point" && requiredContract.kind === "delta") ||
      (choiceBag.kind === "delta" && requiredContract.kind === "point")) return false;
  return areQuantityKindsCompatible(choiceBag.quantityKind, requiredContract.quantityKind);
}

export function canComposeUnit(unit: string, requiredContract: RequiredUnitContract | null = null): boolean {
  const bag = getUnitAtomBag(unit);
  if (bag.isUnknown) return false;
  if (!unit || unit === "dimless" || unit === "ratio") return !requiredContract;
  if (hasOpposingFactors(unit)) return false;
  const partial = signatureMap(unit);
  return REGISTERED_CHOICE_MAPS.some(choice =>
    choiceMatchesContract(choice.bag, requiredContract) &&
    isSignatureSubset(partial, choice.map)
  );
}
const cloneSide = (side?: Partial<UnitSide> | null): UnitSide => ({
  num: (side?.num || []).map(chip => ({ ...chip })),
  den: (side?.den || []).map(chip => ({ ...chip }))
});
export function getCategoriesForComposition({ sideState, row = "num", index = null, requiredContract = null }: UnitCompositionOptions = {}): UnitCategory[] {
  const source = cloneSide(sideState);
  const sideChipCount = source.num.length + source.den.length;
  const presetCanReplaceSide = sideChipCount === 0 ||
    (index !== null && sideChipCount === 1 && !!source[row]?.[index]);
  const categories: UnitCategory[] = [];
  for (const category of CATEGORIES) {
    const entries: UnitEntry[] = [];
    for (const original of category.entries) {
      if (original.kind === "preset") {
        if (presetCanReplaceSide) {
          const presetBag = getUnitAtomBag(original.unit);
          if (choiceMatchesContract(presetBag, requiredContract)) entries.push({ ...original });
        }
        continue;
      }
      const meta = BASE_UNITS[original.id];
      if (!meta) continue;
      const prefixOptions: Array<string | null> = [null, ...pickerPrefixCodesFor(meta)].filter(prefix => {
        const candidate = cloneSide(source);
        const chip = { entryId: original.id, prefix, power: 1 };
        if (index === null) candidate[row].push(chip);
        else candidate[row][index] = chip;
        return canComposeUnit(composeUnit(candidate), requiredContract);
      });
      if (prefixOptions.length) entries.push({ ...original, prefixOptions });
    }
    if (entries.length) categories.push({ ...category, entries });
  }
  return categories;
}
export function getAllowedPowersForChip(sideState: Partial<UnitSide>, row: UnitRow, index: number, requiredContract: RequiredUnitContract | null = null): number[] {
  const source = cloneSide(sideState);
  const chip = source[row]?.[index];
  if (!chip) return [];
  const prefixName = chip.prefix ? PREFIXES[chip.prefix]?.name || chip.prefix : "";
  const key = `${chip.entryId}|${prefixName}`;
  const eligibleChoices = REGISTERED_CHOICE_MAPS.filter(choice =>
    choiceMatchesContract(choice.bag, requiredContract)
  );
  const maxPower = Math.max(1, ...eligibleChoices.map(choice => Math.abs(choice.map.get(key) || 0)));
  const allowed: number[] = [];
  for (let power = 1; power <= maxPower; power++) {
    const candidate = cloneSide(source);
    candidate[row][index]!.power = power;
    if (canComposeUnit(composeUnit(candidate), requiredContract)) allowed.push(power);
  }
  return allowed;
}

/** Chips: { entryId, prefix: code|null, power: positive number }. Sides: { num: Chip[], den: Chip[] }. */
export function chipsFromUnit(unit: string, dimension: string | null = null): UnitSide | null {
  const num: UnitChip[] = [];
  const den: UnitChip[] = [];
  for (const a of parseUnitToSemanticAST(unit, dimension)) {
    if (!ENTRY_BY_ID.has(a.base)) return null;
    const chip: UnitChip = { entryId: a.base, prefix: a.prefix ? (PREFIX_SYMBOLS[a.prefix] || null) : null, power: Math.abs(a.power) };
    (a.power > 0 ? num : den).push(chip);
  }
  return { num, den };
}

export function composeUnit({ num = [], den = [] }: Partial<UnitSide>): string {
  const atom = (c: UnitChip): string => {
    const entry = ENTRY_BY_ID.get(c.entryId);
    if (!entry || !Number.isInteger(c.power) || c.power < 1) {
      throw new Error("Invalid unit chip: it is not registered");
    }
    if (c.prefix && !BASE_UNITS[c.entryId]?.prefixes?.includes(c.prefix)) {
      throw new Error(`Prefix "${c.prefix}" is not registered for ${entry.unit}`);
    }
    const base = `${c.prefix || ""}${entry.unit}`;
    return c.power === 1 ? base : `${base}^${c.power}`;
  };
  const n = num.map(atom).join("*");
  const d = den.map(atom).join("*");
  if (!n && !d) return "dimless";
  return d ? `${n || "1"}/(${d})` : n;
}

const refuse = (reason: string, extra: Partial<Pick<ConversionFailure, "fromDim" | "toDim">> = {}): ConversionFailure => ({ ok: false, reason, ...extra });

export function buildConversion(fromUnit: string, toUnit: string, value = 1): ConversionResult {
  if (!isRegisteredUnitChoice(toUnit)) {
    return refuse("Target is not a registered unit choice");
  }
  const a: UnitAtomBag = getUnitAtomBag(fromUnit);
  const b: UnitAtomBag = getUnitAtomBag(toUnit);
  if (a.isUnknown || b.isUnknown) return refuse("Unknown unit");
  if (!isDimEqual(a.dimMap, b.dimMap)) {
    return refuse("Dimensions differ", { fromDim: dimKeyOf(a.dimMap), toDim: dimKeyOf(b.dimMap) });
  }
  if ((a.kind === "point" && b.kind === "delta") || (a.kind === "delta" && b.kind === "point")) {
    return refuse(`Cannot convert affine temperature "${fromUnit}" to/from temperature difference "${toUnit}"`);
  }

  let result: number;
  try {
    result = convertUnitValue(value, fromUnit, toUnit);
  } catch (error: unknown) {
    return refuse(error instanceof Error ? error.message : String(error));
  }
  const v = fmtSigFig(value, 6, true);
  const out: Omit<ConversionSuccess, "kind" | "lhsTex"> = { ok: true, result, resultTex: fmtSigFig(result, 6, true), toTex: unitToTex(toUnit, false), scalars: [], canonical: true };

  if (fromUnit === toUnit) return { ...out, kind: "identity", lhsTex: `${v} \\, ${unitToTex(fromUnit, false)}` };
  if (a.kind === "point" || b.kind === "point") {
    return { ...out, kind: "affine", lhsTex: buildTempConversionExpr(value, fromUnit, toUnit) };
  }
  if (Math.abs(a.scale / b.scale - 1) < 1e-6) {
    return { ...out, kind: "identity", lhsTex: `${v} \\, ${unitToTex(fromUnit, false)}` };
  }

  // Same gate as Section D of solveUnitAlgebra: pairwise only when every scalar is canonical.
  const conv: ScaleConversionResult = formatPairConversion(fromUnit, toUnit, null, null, "whole");
  let tex: string = conv.tex;
  let scalars: number[] = conv.scalars || [];
  let mode: string | Set<number> = conv.cancelledIndices || (conv.isDecomposed ? "component" : "whole");
  if (!scalars.every(isCanonicalScaleFactor)) {
    const compound: CompoundTokenConversionResult = buildCompoundTokenConversions([{ tok: "x", uName: fromUnit, dim: null, exp: 1 }], toUnit, null);
    tex = (compound.conversionsByToken.x || []).join("") + (compound.globalConvTex || "");
    scalars = compound.scalars || [];
    const idx = compound.cancelledIndicesByToken?.x;
    mode = idx && idx.size > 0 ? idx : "whole";
  }
  return {
    ...out, kind: "factor", scalars, canonical: scalars.every(isCanonicalScaleFactor),
    lhsTex: `${v} \\, ${unitToCancelledTex(fromUnit, false, null, mode)}${tex}`
  };
}
