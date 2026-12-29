/**
 * Registry-derived navigation data for the in-place unit dial.
 * Alternate forms follow declared decomposition edges; slot variants are
 * registered atoms/presets only and must satisfy the catalog composition contract.
 */
import { BASE_UNITS, PREFIXES, SUBSTITUTION_GRAPH, getUnitAtomBag, isDimEqual } from "@cas/units/index.js";
import {
  ENTRY_BY_ID, getCategories, categoryIndexOf, composeUnit, chipsFromUnit,
  canComposeUnit, choiceMatchesContract
} from "@core/physics/unit_catalog.js";
import type { UnitChip, UnitRow, UnitSide, RequiredUnitContract } from "@core/physics/unit_catalog.js";
import type { DimensionVector, UnitDecomposition } from "@cas/units/definitions.js";

interface SignedUnitChip { entryId: string; prefix: string | null; power: number; }
export interface UnitFormLadder { forms: UnitSide[]; current: number; }
export interface UnitSlotVariant { key: string; side: UnitSide; text: string; power: number; scale: number; group: number; }
export interface UnitSlotVariants { options: UnitSlotVariant[]; current: number; }

const MAX_STEPS = 4;
const MAX_CHIP_POWER = 4;
const SCALE_TOL = 1e-9;
const cloneSide = (side?: Partial<UnitSide> | null): UnitSide => ({ num: (side?.num || []).map(c => ({ ...c })), den: (side?.den || []).map(c => ({ ...c })) });
const keyOf = (item: Pick<UnitChip, "entryId" | "prefix">): string => `${item.entryId}|${item.prefix || ""}`;
const chipUnit = (chip: UnitChip): string => composeUnit({ num: [chip], den: [] });
const scaleOf = (unit: string): number => getUnitAtomBag(unit).scale;
const sameScale = (a: number, b: number): boolean => Number.isFinite(a) && Number.isFinite(b) &&
  Math.abs(a - b) <= SCALE_TOL * Math.max(Math.abs(a), Math.abs(b), 1e-300);

export const chipText = (chip: UnitChip): string => {
  const entry = ENTRY_BY_ID.get(chip.entryId);
  return `${chip.prefix || ""}${entry?.label ?? entry?.unit ?? chip.entryId}`.replace(/_/g, "");
};

function signedEntries(side: UnitSide): SignedUnitChip[] {
  return [
    ...side.num.map(c => ({ entryId: c.entryId, prefix: c.prefix || null, power: c.power })),
    ...side.den.map(c => ({ entryId: c.entryId, prefix: c.prefix || null, power: -c.power }))
  ];
}
function mergeSigned(entries: readonly SignedUnitChip[]): UnitSide {
  const merged = new Map<string, SignedUnitChip>();
  for (const entry of entries) {
    const key = keyOf(entry), found = merged.get(key);
    if (found) found.power += entry.power;
    else merged.set(key, { ...entry });
  }
  const side:UnitSide = { num: [], den: [] };
  for (const { entryId, prefix, power } of merged.values()) {
    if (power) (power > 0 ? side.num : side.den).push({ entryId, prefix, power: Math.abs(power) });
  }
  return side;
}
const normalize = (side: UnitSide): UnitSide => mergeSigned(signedEntries(side));
const unitOrNull = (side: UnitSide): string | null => { try { return composeUnit(side); } catch { return null; } };
const fits = (side: UnitSide, contract: RequiredUnitContract | null): boolean => {
  const unit = unitOrNull(side);
  return unit !== null && canComposeUnit(unit, contract);
};

function expandChip(chip: UnitChip): SignedUnitChip[] | null {
  const edges: readonly UnitDecomposition[] | undefined = SUBSTITUTION_GRAPH[chip.entryId];
  if (!edges) return null;
  const prefixName = chip.prefix ? PREFIXES[chip.prefix]?.name || null : null;
  const targetScale = scaleOf(chipUnit(chip));
  const ordered = edges.map((edge, index) => ({ edge, index }))
    .filter(({ edge }) => !edge.when)
    .sort((a, b) => (b.edge.rank || 0) - (a.edge.rank || 0) || a.index - b.index);
  for (const { edge } of ordered) {
    if (Object.prototype.hasOwnProperty.call(edge, "sourcePrefix") && edge.sourcePrefix !== prefixName) continue;
    const parts = chipsFromUnit(edge.unit);
    if (!parts) continue;
    const entries = [
      ...parts.num.map(c => ({ entryId: c.entryId, prefix: c.prefix, power: c.power * chip.power })),
      ...parts.den.map(c => ({ entryId: c.entryId, prefix: c.prefix, power: -c.power * chip.power }))
    ];
    const scaleEntries = (list: readonly SignedUnitChip[]): number => {
      const unit = unitOrNull(mergeSigned(list));
      return unit === null ? NaN : scaleOf(unit);
    };
    if (sameScale(scaleEntries(entries), targetScale)) return entries;
    // Carry a source prefix onto the first numerator atom only when the registry permits it.
    const first = entries.findIndex(item => item.power > 0 && !item.prefix);
    const firstEntry = entries[first];
    if (chip.prefix && first >= 0 && firstEntry && BASE_UNITS[firstEntry.entryId]?.prefixes?.includes(chip.prefix)) {
      const carried = entries.map((item, i) => i === first ? { ...item, prefix: chip.prefix } : item);
      if (sameScale(scaleEntries(carried), targetScale)) return carried;
    }
  }
  return null;
}

const CONTRACTORS: Array<{ chip: UnitChip; factors: SignedUnitChip[] }> = [];
for (const entryId of Object.keys(SUBSTITUTION_GRAPH)) {
  if (!ENTRY_BY_ID.has(entryId)) continue;
  const meta = BASE_UNITS[entryId];
  if (!meta) continue;
  for (const prefix of [null, ...(meta.prefixes || "")]) {
    const chip = { entryId, prefix, power: 1 };
    const factors = expandChip(chip);
    if (factors) CONTRACTORS.push({ chip, factors: signedEntries(mergeSigned(factors)) });
  }
}

function expandStep(side: UnitSide, contract: RequiredUnitContract | null, seen: Set<string | null>): UnitSide | null {
  const entries = signedEntries(side);
  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    if (!item) continue;
    const expansion = expandChip({ entryId: item.entryId, prefix: item.prefix, power: Math.abs(item.power) });
    if (!expansion) continue;
    const sign = Math.sign(item.power);
    const next = mergeSigned([
      ...entries.slice(0, i),
      ...expansion.map(part => ({ ...part, power: part.power * sign })),
      ...entries.slice(i + 1)
    ]);
    const key = unitOrNull(next);
    if (key === null || seen.has(key) || !fits(next, contract)) continue;
    return next;
  }
  return null;
}

function contractStep(side: UnitSide, contract: RequiredUnitContract | null, seen: Set<string | null>): UnitSide | null {
  const entries = signedEntries(side);
  const have = new Map(entries.map(item => [keyOf(item), item.power]));
  let best: { next: UnitSide; covered: number } | null = null;
  for (const { chip, factors } of CONTRACTORS) {
    if (!factors.every(f => {
      const power = have.get(keyOf(f)) || 0;
      return Math.sign(power) === Math.sign(f.power) && Math.abs(power) >= Math.abs(f.power);
    })) continue;
    const need = new Map(factors.map(f => [keyOf(f), f.power]));
    const out = [];
    let inserted = false;
    for (const item of entries) {
      const n = need.get(keyOf(item));
      if (!n) { out.push(item); continue; }
      if (!inserted) {
        out.push({ entryId: chip.entryId, prefix: chip.prefix, power: 1 });
        inserted = true;
      }
      if (item.power - n) out.push({ ...item, power: item.power - n });
    }
    const next = mergeSigned(out), key = unitOrNull(next);
    if (key === null || seen.has(key) || !fits(next, contract)) continue;
    if (!best || factors.length > best.covered) best = { next, covered: factors.length };
  }
  return best?.next || null;
}

export function getFormLadder({ side, requiredContract = null }: { side: UnitSide; requiredContract?: RequiredUnitContract | null }): UnitFormLadder {
  const current = cloneSide(side);
  const seen = new Set([unitOrNull(current)]);
  const walk = (step: (side: UnitSide, contract: RequiredUnitContract | null, seen: Set<string | null>) => UnitSide | null): UnitSide[] => {
    const chain = [];
    let cursor = normalize(current);
    for (let i = 0; i < MAX_STEPS; i++) {
      const next = step(cursor, requiredContract, seen);
      if (!next) break;
      seen.add(unitOrNull(next));
      chain.push(next);
      cursor = next;
    }
    return chain;
  };
  const contracted = walk(contractStep);
  const expanded = walk(expandStep);
  return {
    forms: [...contracted.slice().reverse(), current, ...expanded],
    current: contracted.length
  };
}

const scaledDim = (map: DimensionVector, power: number): DimensionVector => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v * power]));
export function getSlotVariants({ side, row = "num", index = null, requiredContract = null }: { side: UnitSide; row?: UnitRow; index?: number | null; requiredContract?: RequiredUnitContract | null }): UnitSlotVariants {
  const base = cloneSide(side);
  const current = index === null ? null : base[row][index] || null;
  const chipCount = base.num.length + base.den.length;
  const found = new Map<string, UnitSlotVariant>();
  const add = (option: UnitSlotVariant): void => { if (!found.has(option.key)) found.set(option.key, option); };
  const targetDim = current ? getUnitAtomBag(chipUnit(current)).dimMap : undefined;

  for (const entry of ENTRY_BY_ID.values()) {
    if (entry.kind !== "base") continue;
    const meta = BASE_UNITS[entry.id];
    if (!meta) continue;
    for (let power = 1; power <= (current ? MAX_CHIP_POWER : 1); power++) {
      if (current && !isDimEqual(scaledDim(meta.dimMap || {}, power), targetDim)) continue;
      for (const prefix of [null, ...(meta.prefixes || "")]) {
        const chip = { entryId: entry.id, prefix, power };
        const next = cloneSide(base);
        if (current && index !== null) next[row][index] = chip;
        else next[row].push(chip);
        if (!fits(next, requiredContract)) continue;
        add({
          key: composeUnit(next), side: next, text: chipText(chip), power,
          scale: scaleOf(chipUnit(chip)), group: categoryIndexOf(entry.id)
        });
      }
    }
  }

  if (chipCount <= 1) {
    const sideDim = chipCount ? getUnitAtomBag(composeUnit(base)).dimMap : null;
    for (const category of getCategories()) {
      for (const entry of category.entries) {
        if (entry.kind !== "preset") continue;
        const bag = getUnitAtomBag(entry.unit);
        if (!choiceMatchesContract(bag, requiredContract)) continue;
        if (sideDim && !isDimEqual(bag.dimMap, sideDim)) continue;
        const parts = chipsFromUnit(entry.unit);
        if (!parts) continue;
        add({
          key: composeUnit(parts), side: parts, text: entry.unit.replace(/_/g, ""),
          power: 1, scale: bag.scale, group: categoryIndexOf(entry.id)
        });
      }
    }
  }

  const currentKey = current ? composeUnit(base) : null;
  if (current && currentKey !== null && !found.has(currentKey)) {
    add({
      key: currentKey, side: base, text: chipText(current), power: current.power,
      scale: scaleOf(chipUnit(current)), group: categoryIndexOf(current.entryId)
    });
  }
  const options = [...found.values()].sort((a, b) =>
    a.group - b.group || a.scale - b.scale || a.text.localeCompare(b.text));
  return { options, current: Math.max(0, options.findIndex(o => o.key === currentKey)) };
}
