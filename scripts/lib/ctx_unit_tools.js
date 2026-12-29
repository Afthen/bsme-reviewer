/**
 * REGISTRY, UNIT, CONVERT, and SOLVE commands.
 * This module knows unit registries and unit algebra, not topic session flows.
 */
import { isolateVariable } from "../../src/cas/algebra.js";
import { astToLatex } from "../../src/cas/latex.js";
import { isCanonicalScaleFactor, formatPairConversion, buildCompoundTokenConversions, getUnitAtomBag, getUnitKind, isDimEqual, getUnitOffset, getAbsoluteCompanionUnit, BASE_UNITS, PREFIXES } from "../../src/cas/units/index.js";
import { DIMENSIONS } from "../../src/core/physics/dimensions.js";
import { CONSTANTS_DB } from "../../src/core/physics/constants_registry.js";
import { DIMENSION_TOKEN_PALETTES, COUPLED_VARIABLE_GROUPS } from "../../src/core/physics/unit_sampler.js";
import { clip, formatResult } from "./ctx_output.js";
const dimVec = (dimMap) => Object.entries(dimMap || {}).filter(([, p]) => p !== 0).map(([d, p]) => `${d}${p}`).join(" ") || "-";
const REGISTRY_SECTIONS = {
    units: () => Object.entries(BASE_UNITS).map(([name, m]) => {
        const flags = [
            m.prefixes ? `prefixes=${m.prefixes}` : "",
            m.offset ? `offset=${m.offset}` : "",
            m.isDelta ? "delta" : "",
            m.absCompanion ? `abs=${m.absCompanion}` : "",
            m.forceCompanion ? `force=${m.forceCompanion}` : "",
            m.massCompanion ? `mass=${m.massCompanion}` : ""
        ].filter(Boolean).join(" ");
        return `${name.padEnd(18)} ${String(m.symbol).padEnd(6)} scale=${m.baseScale} dim=[${dimVec(m.dimMap)}] ${flags}`.trimEnd();
    }),
    prefixes: () => Object.entries(PREFIXES).map(([code, p]) => `${code.padEnd(3)} ${p.name.padEnd(6)} ${p.scale}`),
    dims: () => {
        const byValue = new Map();
        for (const [key, value] of Object.entries(DIMENSIONS))
            byValue.set(value, [...(byValue.get(value) || []), key]);
        return [...byValue].map(([value, keys]) => `${keys.join(" = ").padEnd(34)} "${value}"`);
    },
    constants: () => Object.entries(CONSTANTS_DB).map(([key, c]) => `${key.padEnd(8)} ${c.symbol} dim="${c.dimension}" SI=${c.valueSI} ${c.unitSI} US=${c.valueUS} ${c.unitUS}`),
    palettes: () => Object.entries(DIMENSION_TOKEN_PALETTES).flatMap(([sys, dims]) => Object.entries(dims).map(([dim, entries]) => {
        const body = Array.isArray(entries)
            ? entries.map((e) => `${e.unit}:${e.tokens}`).join(" ")
            : JSON.stringify(entries);
        return clip(`${sys.padEnd(5)} ${dim}: ${body}`);
    })),
    coupled: () => COUPLED_VARIABLE_GROUPS.map((g, i) => clip(`#${String(i).padStart(2)} (${g.size}) ${[...g].join(",")}`))
};
export function handleRegistry(arg, { remaining }) {
    const names = arg.split(/[\s,]+/).map((s) => s.toLowerCase()).filter(Boolean);
    const valid = Object.keys(REGISTRY_SECTIONS);
    if (names.length === 0) {
        const rows = valid.map((n) => `  ${(n + ":").padEnd(12)} ${REGISTRY_SECTIONS[n]().length} rows`);
        return formatResult("REGISTRY: index", [...rows, "Request sections, e.g. REGISTRY units,dims"], remaining);
    }
    const bad = names.filter((n) => !REGISTRY_SECTIONS[n]);
    if (bad.length) {
        return { text: `[ERROR: Unknown REGISTRY section "${bad.join(", ")}". Valid: ${valid.join(", ")}]\n`, lines: 1 };
    }
    const unique = [...new Set(names)];
    const lines = [];
    for (const n of unique) {
        const rows = REGISTRY_SECTIONS[n]();
        lines.push(`--- ${n} (${rows.length} rows) ---`, ...rows);
    }
    return formatResult(`REGISTRY: ${unique.join(",")}`, lines, remaining, Math.min(500, lines.length + 1));
}
// ============================================================================
// 3. UNIT & 4. CONVERT: 7D Dimensional Analysis
// ============================================================================
export function handleUnit(arg, { remaining }) {
    const expr = arg.trim();
    if (!expr)
        return { text: "[ERROR: UNIT requires a unit expression (e.g. 'Btu/(h-ft-Δ°F)')]\n", lines: 1 };
    const lines = [];
    try {
        const bag = getUnitAtomBag(expr);
        const dimEntries = Object.entries(bag.dimMap || {}).filter(([, v]) => v !== 0);
        const dimStr = dimEntries.map(([d, p]) => `${d}^${p}`).join(" * ") || "dimless";
        const offset = getUnitOffset(expr);
        const companion = getAbsoluteCompanionUnit(expr);
        lines.push(`Unit: ${expr}`);
        lines.push(`Kind: ${getUnitKind(expr)}`);
        lines.push(`7D Dimension Vector: { ${dimEntries.map(([d, p]) => `${d}: ${p}`).join(", ") || "none"} }`);
        lines.push(`Dimension String: ${dimStr}`);
        lines.push(`Base Scale Factor: ${bag.scale}`);
        lines.push(`Affine Offset: ${offset || 0}`);
        if (companion)
            lines.push(`Absolute Companion: ${companion}`);
    }
    catch (e) {
        lines.push(`[Error resolving unit "${expr}": ${e.message}]`);
    }
    return formatResult(`UNIT: ${expr}`, lines, remaining);
}
export function handleConvert(arg, { remaining }) {
    const m = arg.match(/^(.+?)\s*->\s*(.+)$/);
    if (!m)
        return { text: "[ERROR: CONVERT requires format 'fromUnit -> toUnit' (e.g. 'Btu/h -> kW')]\n", lines: 1 };
    const fromU = m[1].trim();
    const toU = m[2].trim();
    const lines = [];
    try {
        const bagFrom = getUnitAtomBag(fromU);
        const bagTo = getUnitAtomBag(toU);
        const equalDim = isDimEqual(bagFrom.dimMap, bagTo.dimMap);
        lines.push(`Convert: ${fromU} -> ${toU}`);
        lines.push(`Dimensional Match: ${equalDim ? "YES" : "NO (incompatible dimensions)"}`);
        if (!equalDim) {
            lines.push(`  From dims: ${JSON.stringify(bagFrom.dimMap)}`);
            lines.push(`  To dims:   ${JSON.stringify(bagTo.dimMap)}`);
            return formatResult(`CONVERT: ${fromU} -> ${toU}`, lines, remaining);
        }
        const scale = bagFrom.scale / bagTo.scale;
        const isCanon = isCanonicalScaleFactor(scale);
        lines.push(`Scale Factor: ${scale} (${isCanon ? "CANONICAL" : "ALIEN / NON-CANONICAL"})`);
        const conv = formatPairConversion(fromU, toU);
        if (conv && conv.tex) {
            lines.push(`Pairwise Conversion TeX: ${conv.tex.trim()}`);
        }
        else if (Math.abs(scale - 1) < 1e-6) {
            lines.push("Pairwise Conversion TeX: (scale parity, 1:1)");
        }
        else {
            const compound = buildCompoundTokenConversions([{ tok: "x", uName: fromU, dim: null, exp: 1 }], toU);
            lines.push(`Compound Conversion: ${JSON.stringify(compound.conversionsByToken)}`);
        }
    }
    catch (e) {
        lines.push(`[Conversion error: ${e.message}]`);
    }
    return formatResult(`CONVERT: ${fromU} -> ${toU}`, lines, remaining);
}
// ============================================================================
// 5. SOLVE: CAS Symbolic Inversion
// ============================================================================
export function handleSolve(arg, { remaining }) {
    const m = arg.match(/^(?:"([^"]+)"|'([^']+)'|(\S.*?))\s+([A-Za-z0-9_]+)$/);
    if (!m)
        return { text: "[ERROR: SOLVE requires 'formula target' or '\"formula\" target' (e.g. 'P * V = m * R * T  T')]\n", lines: 1 };
    const formula = (m[1] || m[2] || m[3]).trim();
    const target = m[4].trim();
    const lines = [];
    lines.push(`Formula: ${formula}`);
    lines.push(`Target: ${target}`);
    try {
        const res = isolateVariable(formula, target);
        if (res.success) {
            lines.push(`Status: SUCCESS`);
            lines.push(`Isolated Expr: ${target} = ${res.isolatedRhs}`);
            const tex = astToLatex(res.isolatedAST);
            lines.push(`Isolated TeX:  ${target} = ${tex}`);
        }
        else {
            lines.push(`Status: FAILED (cannot invert for target '${target}')`);
        }
    }
    catch (e) {
        lines.push(`Status: ERROR (${e.message})`);
    }
    return formatResult(`SOLVE: ${target} from ${formula}`, lines, remaining);
}
// ============================================================================
// 6. HYGIENE: Fast-Path Static Schema Validator
// ============================================================================
