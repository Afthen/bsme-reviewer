/**
 * src/cas/units/definitions.ts
 * Semantic Unit AST Registry with Explicit Force/Mass Distinction,
 * Dimension-Aware Token Resolution, and Beautification Translation Layer.
 */

import { parseUnitAST, flattenUnitAST } from "./ast.js";
import { DIMENSIONS } from "../../core/dimensions.js";

export { DIMENSIONS };

export const PREFIXES: Readonly<Record<string, PrefixDefinition>> = Object.freeze({
  "Q": { name: "quetta", scale: 1e30 },
  "R": { name: "ronna", scale: 1e27 },
  "Y": { name: "yotta", scale: 1e24 },
  "Z": { name: "zetta", scale: 1e21 },
  "E": { name: "exa", scale: 1e18 },
  "P": { name: "peta", scale: 1e15 },
  "T": { name: "tera", scale: 1e12 },
  "G": { name: "giga", scale: 1e9 },
  "M": { name: "mega", scale: 1e6 },
  "k": { name: "kilo", scale: 1e3 },
  "h": { name: "hecto", scale: 1e2 },
  "da": { name: "deca", scale: 1e1 },
  "d": { name: "deci", scale: 1e-1 },
  "c": { name: "centi", scale: 1e-2 },
  "m": { name: "milli", scale: 1e-3 },
  "u": { name: "micro", scale: 1e-6, symbol: "µ" },
  "n": { name: "nano", scale: 1e-9 },
  "p": { name: "pico", scale: 1e-12 },
  "f": { name: "femto", scale: 1e-15 },
  "a": { name: "atto", scale: 1e-18 },
  "z": { name: "zepto", scale: 1e-21 },
  "y": { name: "yocto", scale: 1e-24 },
  "r": { name: "ronto", scale: 1e-27 },
  "q": { name: "quecto", scale: 1e-30 }
});
export const PREFIX_SYMBOLS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(Object.entries(PREFIXES).map(([symbol, meta]) => [meta.name, symbol]))
);
const SI_PREFIX_CODES: readonly string[] = Object.freeze(Object.keys(PREFIXES));
const PREFIX_DISPLAY_SYMBOLS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(Object.entries(PREFIXES).map(([symbol, meta]) => [meta.name, meta.symbol || symbol]))
);
const PREFIX_TEX_SYMBOLS: Readonly<Record<string, string>> = Object.freeze({ micro: "\\mu " });
const PREFIX_CODE_ALIASES: Readonly<Record<string, string>> = Object.freeze({ "µ": "u", "μ": "u" });

/**
 * SSOT: Unified Base Units and Dimensional Vectors.
 * This prevents "Dimensionless Orphans" by requiring the complete SI base vector
 * plus project-semantic dimensions (angle, count, and percentage).
 */
const RAW_BASE_UNITS: Record<string, UnitDefinition> = {
  "gram":           { baseScale: 0.001, symbol: "g", aliases: ["g_m", { token: "kg_m", prefix: "kilo" }], prefixes: SI_PREFIX_CODES, dimMap: { M: 1 }, forceCompanion: "gram_force" },
  "gram_force":     { baseScale: 0.001 * 9.80665, symbol: "g_f", aliases: ["gf"], texRender: { mode: "subscript-text", symbol: "g", subscript: "f" }, dimMap: { M: 1, L: 1, T: -2 }, massCompanion: "gram", forceBridge: { lengthUnit: "meter" } },
  "pound_mass":     { baseScale: 0.45359237, symbol: "lb_m", aliases: [{ token: "lb", dimensions: [DIMENSIONS.MASS, DIMENSIONS.MASS_FLOW, DIMENSIONS.DENSITY, DIMENSIONS.SPECIFIC_ENERGY, DIMENSIONS.SPECIFIC_CONSUMPTION] }, "lbm", { token: "klbm", prefix: "kilo" }, { token: "klb_m", prefix: "kilo" }], prefixes: "k", texRender: { mode: "subscript-text", symbol: "lb", subscript: "m" }, dimMap: { M: 1 }, forceCompanion: "pound_force" },
  "pound_force":    { baseScale: 0.45359237 * 9.80665, symbol: "lb_f", aliases: ["lb", "lbf", { token: "kip", prefix: "kilo" }, { token: "kips", prefix: "kilo" }, { token: "klb", prefix: "kilo" }, { token: "klbf", prefix: "kilo" }, { token: "klb_f", prefix: "kilo" }], prefixes: "k", texRender: { mode: "subscript-text", symbol: "lb", subscript: "f" }, dimMap: { M: 1, L: 1, T: -2 }, massCompanion: "pound_mass", forceBridge: { lengthUnit: "foot", alternateLengthUnits: ["inch"] } },
  "grain":          { baseScale: 0.45359237 / 7000, symbol: "gr", aliases: ["grain", "grn"], dimMap: { M: 1 } },
  "kilogram_force": { baseScale: 9.80665, symbol: "kg_f", aliases: ["kgf", "kp"], texRender: { mode: "subscript-text", symbol: "kg", subscript: "f" }, dimMap: { M: 1, L: 1, T: -2 }, massCompanion: "gram", massCompanionPrefix: "kilo", forceBridge: { lengthUnit: "meter" } },
  "newton":         { baseScale: 1.0, symbol: "N", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 1, T: -2 }, decompositions: [{ unit: "kg*m/s^2", rank: 3 }] },
  "dyne":           { baseScale: 1e-5, symbol: "dyn", aliases: ["dyne", "dynes"], dimMap: { M: 1, L: 1, T: -2 } },
  "poundal":        { baseScale: 0.45359237 * 0.3048, symbol: "pdl", aliases: ["poundal", "poundals"], dimMap: { M: 1, L: 1, T: -2 } },
  "meter":          { baseScale: 1.0, symbol: "m", prefixes: SI_PREFIX_CODES, dimMap: { L: 1 } },
  "second":         { baseScale: 1.0, symbol: "s", prefixes: SI_PREFIX_CODES, pickerPrefixes: ["m"], dimMap: { T: 1 } },
  "percent":        { baseScale: 0.01, symbol: "%", texRender: { mode: "escaped-text" }, dimMap: { Pct: 1 } },
  "philippine_peso": { baseScale: 1.0, symbol: "PHP", aliases: ["PHP", "peso"], dimMap: { Cur: 1 } },
  "Kelvin":         { baseScale: 1.0, symbol: "K", prefixes: SI_PREFIX_CODES, dimMap: { Th: 1 } },
  "Celsius":        { baseScale: 1.0, symbol: "°C", prefixes: SI_PREFIX_CODES, texRender: { mode: "raw", powerInsideCancellation: true }, dimMap: { Th: 1 }, offset: 273.15, absCompanion: "Kelvin" },
  "Fahrenheit":     { baseScale: 5/9, symbol: "°F", texRender: { mode: "raw", powerInsideCancellation: true }, dimMap: { Th: 1 }, offset: 459.67, absCompanion: "Rankine" },
  "Rankine":        { baseScale: 5/9, symbol: "°R", aliases: ["R"], texRender: { mode: "raw", powerInsideCancellation: true }, dimMap: { Th: 1 } },
  "Btu":            { baseScale: 1055.056, symbol: "Btu", dimMap: { M: 1, L: 2, T: -2 }, decompositions: [
    { unit: "ft-lb_f", when: {
      peerHasDimension: { M: 1, L: 1, T: -2 },
      peerHasAnyBase: ["pound_force", "foot", "inch", "yard"]
    }, rank: 10 },
    { unit: "J", fallback: true, rank: 1 }
  ] },
  "Joule":          { baseScale: 1.0, symbol: "J", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 2, T: -2 }, decompositions: [
    { unit: "N*m", sourcePrefix: null, rank: 10 },
    { unit: "kN*m", sourcePrefix: "kilo", rank: 10 },
    { unit: "N*m", fallback: true, rank: 1 }
  ] },
  "Watt":           { baseScale: 1.0, symbol: "W", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 2, T: -3 }, decompositions: [
    { unit: "J/s", sourcePrefix: null, rank: 10 },
    { unit: "kJ/s", sourcePrefix: "kilo", rank: 10 },
    { unit: "J/s", fallback: true, rank: 1 }
  ] },
  "Pascal":         { baseScale: 1.0, symbol: "Pa", prefixes: SI_PREFIX_CODES, aliases: [{ token: "hectopascal", prefix: "hecto" }, { token: "hectopascals", prefix: "hecto" }], dimMap: { M: 1, L: -1, T: -2 }, decompositions: [
    { unit: "N/m^2", sourcePrefix: null, rank: 10 },
    { unit: "kN/m^2", sourcePrefix: "kilo", rank: 10 },
    { unit: "N/mm^2", sourcePrefix: "mega", rank: 10 },
    { unit: "kN/mm^2", sourcePrefix: "giga", rank: 10 },
    { unit: "N/m^2", fallback: true, rank: 1 }
  ] },
  // CGS viscosity units; cP/cSt are the explicitly supported centi forms (NIST SP 811 B.9).
  "poise":          { baseScale: 0.1, symbol: "P", aliases: ["poise"], prefixes: "c", dimMap: { M: 1, L: -1, T: -1 } },
  "stokes":         { baseScale: 1e-4, symbol: "St", aliases: ["stokes"], prefixes: "c", dimMap: { L: 2, T: -1 } },
  "teeth":          { baseScale: 1.0, symbol: "teeth", dimMap: { C: 1 }, quantityKind: "tooth-count" },
  "rad":            { baseScale: 1.0, symbol: "rad", prefixes: SI_PREFIX_CODES, dimMap: { Ang: 1 }, quantityKind: "angular-displacement" },
  "rev":            { baseScale: 2 * Math.PI, symbol: "rev", dimMap: { Ang: 1 }, quantityKind: "cycle-count" },
  "deg":            { baseScale: Math.PI / 180, symbol: "°", aliases: ["deg"], texRender: { mode: "raw", powerInsideCancellation: true }, dimMap: { Ang: 1 }, quantityKind: "angular-displacement", isDegree: true },
  "minute":         { baseScale: 60.0, symbol: "min", dimMap: { T: 1 } },
  "hour":           { baseScale: 3600.0, symbol: "h", aliases: ["hr"], dimMap: { T: 1 } },
  "mole":           { baseScale: 1.0, symbol: "mol", prefixes: SI_PREFIX_CODES, dimMap: { N: 1 } },
  "pound_mole":     { baseScale: 453.59237, symbol: "lbmol", dimMap: { N: 1 } },
  "slug":           { baseScale: 14.59390294, symbol: "slug", dimMap: { M: 1 } },
  "inch":           { baseScale: 0.0254, symbol: "in", prefixes: "u", dimMap: { L: 1 } },
  "foot":           { baseScale: 0.3048, symbol: "ft", dimMap: { L: 1 } },
  "fathom":         { baseScale: 1.8288, symbol: "ftm", aliases: ["fathom", "fathoms"], dimMap: { L: 1 } },
  "yard":           { baseScale: 0.9144, symbol: "yd", dimMap: { L: 1 } },
  "mile":           { baseScale: 1609.344, symbol: "mi", aliases: ["mile"], dimMap: { L: 1 } },
  "nautical_mile":  { baseScale: 1852, symbol: "nmi", aliases: ["nautical_mile"], dimMap: { L: 1 } },
  // U.S. survey foot retained for legacy land-area and acre-foot definitions.
  "survey_foot":    { baseScale: 0.3048006096012192, symbol: "ftUS", aliases: ["survey_foot", "us_survey_foot"], dimMap: { L: 1 } },
  "horsepower":     { baseScale: 745.6998715822702, symbol: "hp", dimMap: { M: 1, L: 2, T: -3 }, decompositions: [
    { unit: "Btu/min", when: { peerHasAnyBase: ["Btu"] }, rank: 10 },
    { unit: "kJ/s", when: { peerHasDimension: { M: 1, L: 2, T: -2 } }, rank: 5 },
    { unit: "ft-lb_f/s", fallback: true, rank: 5 }
  ] },
  "boiler_horsepower": { baseScale: 9810.555444444445, symbol: "boiler_hp", aliases: ["boilerhp"], texRender: { mode: "subscript-text", symbol: "boiler", subscript: "hp" }, dimMap: { M: 1, L: 2, T: -3 } },
  "kWh":            { baseScale: 3600000.0, symbol: "kWh", dimMap: { M: 1, L: 2, T: -2 }, decompositions: [{ unit: "kJ", rank: 3 }] },
  "bar":            { baseScale: 100000.0, symbol: "bar", aliases: [{ token: "millibar", prefix: "milli" }, { token: "millibars", prefix: "milli" }], prefixes: "mk", dimMap: { M: 1, L: -1, T: -2 }, decompositions: [{ unit: "kN/m^2", rank: 4 }] },
  // NIST SP 811 Appendix B.9 / NIST Handbook 133 pressure standards.
  // Manometer factors are published conventional values, not exact constants;
  // the reference temperature is part of the unit identity.
  "standard_atmosphere": { baseScale: 101325, symbol: "atm", aliases: ["standard_atmosphere"], dimMap: { M: 1, L: -1, T: -2 } },
  "technical_atmosphere": { baseScale: 98066.5, symbol: "at", aliases: ["technical_atmosphere"], dimMap: { M: 1, L: -1, T: -2 } },
  "torr":           { baseScale: 101325 / 760, symbol: "Torr", aliases: ["torr"], dimMap: { M: 1, L: -1, T: -2 } },
  "millimeter_mercury": { baseScale: 133.3224, symbol: "mmHg", aliases: ["mm_Hg", "millimeter_of_mercury"], dimMap: { M: 1, L: -1, T: -2 } },
  "centimeter_mercury_0C": { baseScale: 1333.22, symbol: "cmHg_0C", displaySymbol: "cmHg (0 °C)", aliases: ["cmHg0C"], dimMap: { M: 1, L: -1, T: -2 } },
  "centimeter_mercury_conventional": { baseScale: 1333.224, symbol: "cmHg", aliases: ["cmHg_conventional"], dimMap: { M: 1, L: -1, T: -2 } },
  "foot_mercury_conventional": { baseScale: 40636.66, symbol: "ftHg", aliases: ["ftHg_conventional"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_mercury_32F": { baseScale: 3386.38, symbol: "inHg_32F", displaySymbol: "inHg (32 °F)", aliases: ["inHg32F"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_mercury_60F": { baseScale: 3376.85, symbol: "inHg_60F", displaySymbol: "inHg (60 °F)", aliases: ["inHg60F"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_mercury_conventional": { baseScale: 3386.389, symbol: "inHg", aliases: ["inHg_conventional"], dimMap: { M: 1, L: -1, T: -2 } },
  "millimeter_water_4C": { baseScale: 9.80638, symbol: "mmH2O_4C", displaySymbol: "mmH2O (4 °C)", aliases: ["mmH2O4C", "mmAq4C"], dimMap: { M: 1, L: -1, T: -2 } },
  "millimeter_water_conventional": { baseScale: 9.80665, symbol: "mmH2O", aliases: ["mmH2O_conventional", "mmWC", "mmWG", "mmWS", "mmAq"], dimMap: { M: 1, L: -1, T: -2 } },
  "centimeter_water_4C": { baseScale: 98.0638, symbol: "cmH2O_4C", displaySymbol: "cmH2O (4 °C)", aliases: ["cmH2O4C", "cmAq4C"], dimMap: { M: 1, L: -1, T: -2 } },
  "centimeter_water_conventional": { baseScale: 98.0665, symbol: "cmH2O", aliases: ["cmH2O_conventional", "cmWC", "cmWG", "cmWS", "cmAq"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_water_39_2F": { baseScale: 249.082, symbol: "inH2O_39_2F", displaySymbol: "inH2O (4 °C)", aliases: ["inH2O4C", "inWC4C", "inAq4C"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_water_60F": { baseScale: 248.84, symbol: "inH2O_60F", displaySymbol: "inH2O (60 °F)", aliases: ["inWC60F", "inAq60F"], dimMap: { M: 1, L: -1, T: -2 } },
  "inch_water_conventional": { baseScale: 249.0889, symbol: "inH2O", aliases: ["inH2O_conventional", "inWC", "inWG", "inWS", "inAq"], dimMap: { M: 1, L: -1, T: -2 } },
  "foot_water_39_2F": { baseScale: 2988.98, symbol: "ftH2O_39_2F", displaySymbol: "ftH2O (4 °C)", aliases: ["ftH2O4C", "ftWC4C"], dimMap: { M: 1, L: -1, T: -2 } },
  "foot_water_conventional": { baseScale: 2989.067, symbol: "ftH2O", aliases: ["ftH2O_conventional", "ftWC", "ftWG", "ftWS"], dimMap: { M: 1, L: -1, T: -2 } },
  "meter_water_conventional": { baseScale: 9806.65, symbol: "mH2O", aliases: ["mH2O_conventional", "mWC", "mWG", "mWS", "mAq"], dimMap: { M: 1, L: -1, T: -2 } },
  "litre":          { baseScale: 0.001, symbol: "L", prefixes: "mcd", dimMap: { L: 3 } },
  "gallon":         { baseScale: 0.003785411784, symbol: "gal", aliases: ["us_gal", "gallon_us"], dimMap: { L: 3 } },
  // US liquid quart: exactly one quarter of the registered US liquid gallon.
  "quart":           { baseScale: 0.003785411784 / 4, symbol: "qt", aliases: ["quart", "quarts", "liq_qt", "qt_liq"], dimMap: { L: 3 } },
  // NIST SP 811 Appendix B.9, Volume (includes Capacity); ambiguous U.S./Imperial
  // forms receive distinct symbols so the same bare token cannot silently change scale.
  "acre":           { baseScale: 4046.8726098742513, symbol: "acre", aliases: ["acre"], dimMap: { L: 2 } },
  "hectare":        { baseScale: 10000, symbol: "ha", aliases: ["hectare"], dimMap: { L: 2 } },
  "acre_foot":      { baseScale: 1233.4892384681489, symbol: "acre_ft", aliases: ["acre_foot"], dimMap: { L: 3 } },
  "petroleum_barrel": { baseScale: 0.158987294928, symbol: "bbl", aliases: ["petroleum_barrel", "barrel_42_us_gal"], dimMap: { L: 3 } },
  "bushel_us":      { baseScale: 0.03523907016688, symbol: "bu", aliases: ["bushel_us"], dimMap: { L: 3 } },
  "cord":           { baseScale: 3.624556363776, symbol: "cord", aliases: ["cord"], dimMap: { L: 3 } },
  "cup_us":         { baseScale: 0.0002365882365, symbol: "cup", aliases: ["cup_us"], dimMap: { L: 3 } },
  "fluid_ounce_us": { baseScale: 0.0000295735295625, symbol: "fl_oz", aliases: ["us_fl_oz"], dimMap: { L: 3 } },
  "gallon_imperial": { baseScale: 0.00454609, symbol: "imp_gal", aliases: ["imperial_gallon", "uk_gallon"], dimMap: { L: 3 } },
  "gill_imperial":  { baseScale: 0.0001420653125, symbol: "imp_gi", aliases: ["imperial_gill", "uk_gill"], dimMap: { L: 3 } },
  "gill_us":        { baseScale: 0.00011829411825, symbol: "us_gi", aliases: ["us_gill"], dimMap: { L: 3 } },
  "fluid_ounce_imperial": { baseScale: 0.0000284130625, symbol: "imp_fl_oz", aliases: ["imperial_fl_oz", "uk_fl_oz"], dimMap: { L: 3 } },
  "peck_us":        { baseScale: 0.00880976754172, symbol: "pk", aliases: ["peck_us"], dimMap: { L: 3 } },
  "pint_us_dry":    { baseScale: 0.0005506104713575, symbol: "dry_pt", aliases: ["us_dry_pint"], dimMap: { L: 3 } },
  "pint_us_liquid": { baseScale: 0.000473176473, symbol: "liq_pt", aliases: ["us_liquid_pint"], dimMap: { L: 3 } },
  "quart_us_dry":   { baseScale: 0.001101220942715, symbol: "dry_qt", aliases: ["us_dry_quart"], dimMap: { L: 3 } },
  "stere":          { baseScale: 1, symbol: "st", aliases: ["stere"], dimMap: { L: 3 } },
  "tablespoon":     { baseScale: 0.00001478676478125, symbol: "tbsp", aliases: ["tablespoon"], dimMap: { L: 3 } },
  "teaspoon":       { baseScale: 0.00000492892159375, symbol: "tsp", aliases: ["teaspoon"], dimMap: { L: 3 } },
  "ton_register":   { baseScale: 2.8316846592, symbol: "ton_reg", aliases: ["register_ton"], dimMap: { L: 3 } },
  "rpm":            { baseScale: (2 * Math.PI) / 60, symbol: "rpm", dimMap: { T: -1 }, quantityKind: "cyclic-frequency", reciprocalBridge: { partnerDimension: { T: 1 } }, decompositions: [{ unit: "rev/min", rank: 3 }] },
  "hertz":          { baseScale: 2 * Math.PI, symbol: "Hz", prefixes: SI_PREFIX_CODES, dimMap: { T: -1 }, quantityKind: "cyclic-frequency", reciprocalBridge: { partnerDimension: { T: 1 } } },
  // BIPM SI Brochure 9th ed., version 4.01 (June 2026): SI electrical, magnetic, luminous and radiological units.
  "ampere":         { baseScale: 1, symbol: "A", aliases: ["amp", "amps"], prefixes: SI_PREFIX_CODES, dimMap: { I: 1 } },
  "candela":        { baseScale: 1, symbol: "cd", prefixes: SI_PREFIX_CODES, dimMap: { Iv: 1 } },
  "coulomb":        { baseScale: 1, symbol: "C", prefixes: SI_PREFIX_CODES, dimMap: { I: 1, T: 1 } },
  "volt":           { baseScale: 1, symbol: "V", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 2, T: -3, I: -1 } },
  "farad":          { baseScale: 1, symbol: "F", prefixes: SI_PREFIX_CODES, dimMap: { M: -1, L: -2, T: 4, I: 2 } },
  "ohm":            { baseScale: 1, symbol: "Ω", aliases: ["ohm", "ohms"], prefixes: SI_PREFIX_CODES, texRender: { mode: "raw", symbol: "\\Omega" }, dimMap: { M: 1, L: 2, T: -3, I: -2 } },
  "siemens":        { baseScale: 1, symbol: "S", aliases: ["mho"], prefixes: SI_PREFIX_CODES, dimMap: { M: -1, L: -2, T: 3, I: 2 } },
  "weber":          { baseScale: 1, symbol: "Wb", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 2, T: -2, I: -1 } },
  "tesla":          { baseScale: 1, symbol: "T", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, T: -2, I: -1 } },
  "henry":          { baseScale: 1, symbol: "H", prefixes: SI_PREFIX_CODES, dimMap: { M: 1, L: 2, T: -2, I: -2 } },
  "lumen":          { baseScale: 1, symbol: "lm", prefixes: SI_PREFIX_CODES, dimMap: { Iv: 1, Ang: 2 } },
  "lux":            { baseScale: 1, symbol: "lx", prefixes: SI_PREFIX_CODES, dimMap: { Iv: 1, Ang: 2, L: -2 } },
  "becquerel":      { baseScale: 1, symbol: "Bq", prefixes: SI_PREFIX_CODES, dimMap: { T: -1 }, quantityKind: "radioactive-activity" },
  "gray":           { baseScale: 1, symbol: "Gy", prefixes: SI_PREFIX_CODES, dimMap: { L: 2, T: -2 }, quantityKind: "absorbed-dose" },
  "sievert":        { baseScale: 1, symbol: "Sv", prefixes: SI_PREFIX_CODES, dimMap: { L: 2, T: -2 }, quantityKind: "dose-equivalent" },
  "katal":          { baseScale: 1, symbol: "kat", prefixes: SI_PREFIX_CODES, dimMap: { N: 1, T: -1 }, quantityKind: "catalytic-activity" },
  "steradian":      { baseScale: 1, symbol: "sr", prefixes: SI_PREFIX_CODES, dimMap: { Ang: 2 } },
  "cfm":            { baseScale: 0.3048**3 / 60, symbol: "cfm", dimMap: { L: 3, T: -1 }, decompositions: [{ unit: "ft^3/min", rank: 3 }] },
  "gpm":            { baseScale: 0.003785411784 / 60, symbol: "gpm", dimMap: { L: 3, T: -1 }, decompositions: [{ unit: "gal/min", rank: 3 }] }
};

// Derive delta twins (zero offset, same linear scale) programmatically for every temperature scale
const BUILT_UNITS: Record<string, UnitDefinition> = { ...RAW_BASE_UNITS };
for (const [key, meta] of Object.entries(RAW_BASE_UNITS)) {
  if (!meta.dimMap?.Th) continue;
  const deltaKey = `${key}_delta`;
  const absBase = meta.absCompanion || key;
  BUILT_UNITS[key] = Object.freeze({
    ...meta,
    deltaCompanion: deltaKey,
    absCompanion: absBase
  });
  BUILT_UNITS[deltaKey] = Object.freeze({
    baseScale: meta.baseScale,
    symbol: `Δ${meta.symbol}`,
    prefixes: meta.prefixes ?? [],
    dimMap: { ...meta.dimMap },
    isDelta: true,
    pointCompanion: key,
    absCompanion: `${absBase}_delta`,
    texRender: { mode: "delta" as const, pointCompanion: key }
  });
}

export const BASE_UNITS: Readonly<Record<string, UnitDefinition>> = Object.freeze(BUILT_UNITS);

const UNIT_FORM_PROFILES: readonly UnitFormProfile[] = Object.freeze([
  Object.freeze({ system: "SI", dimension: DIMENSIONS.CURRENCY, units: Object.freeze([{ unit: "PHP", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }]) }),
  Object.freeze({ system: "US", dimension: DIMENSIONS.CURRENCY, units: Object.freeze([{ unit: "PHP", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }]) }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.IRRADIANCE,
    units: Object.freeze([
      { unit: "kW/m^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "W/m^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.IRRADIANCE,
    units: Object.freeze([
      { unit: "Btu/(h*ft^2)", tokens: 4, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  // Wind power density shares the irradiance physical vector but remains a distinct quantity kind.
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.POWER_DENSITY,
    units: Object.freeze([
      { unit: "kW/m^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "W/m^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.POWER_DENSITY,
    units: Object.freeze([
      { unit: "Btu/(h*ft^2)", tokens: 4, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.VELOCITY_CUBED,
    units: Object.freeze([
      { unit: "m^3/s^3", tokens: 4, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.VELOCITY_CUBED,
    units: Object.freeze([
      { unit: "ft^3/s^3", tokens: 4, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({ system:"SI", dimension:DIMENSIONS.AMOUNT_OF_SUBSTANCE, units:Object.freeze([
    {unit:"mol",tokens:1,roles:["picker","sampler","scale","factor"]},
    {unit:"kmol",tokens:1,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.AMOUNT_OF_SUBSTANCE, units:Object.freeze([
    {unit:"lbmol",tokens:1,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"SI", dimension:DIMENSIONS.MOLAR_MASS, units:Object.freeze([
    {unit:"kg/kmol",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.MOLAR_MASS, units:Object.freeze([
    {unit:"lb_m/lbmol",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"SI", dimension:DIMENSIONS.MOLAR_FLOW, units:Object.freeze([
    {unit:"kmol/s",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.MOLAR_FLOW, units:Object.freeze([
    {unit:"lbmol/s",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"SI", dimension:DIMENSIONS.SPECIFIC_HEAT_CAPACITY, units:Object.freeze([
    {unit:"kJ/(kg*ΔK)",tokens:4,roles:["picker","sampler","scale","factor"]},
    {unit:"J/(kg*ΔK)",tokens:4,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.SPECIFIC_HEAT_CAPACITY, units:Object.freeze([
    {unit:"Btu/(lb_m*Δ°R)",tokens:4,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"SI", dimension:DIMENSIONS.SPECIFIC_GAS_CONSTANT, units:Object.freeze([
    {unit:"J/(kg*ΔK)",tokens:4,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.SPECIFIC_GAS_CONSTANT, units:Object.freeze([
    {unit:"ft^2/(s^2*Δ°R)",tokens:5,roles:["picker","sampler","scale","factor"]},
    {unit:"ft*lb_f/(lb_m*Δ°R)",tokens:6,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.DENSITY, units:Object.freeze([
    {unit:"slug/ft^3",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({ system:"US", dimension:DIMENSIONS.MASS_FLOW, units:Object.freeze([
    {unit:"slug/s",tokens:2,roles:["picker","sampler","scale","factor"]}
  ]) }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.LENGTH,
    units: Object.freeze([
      { unit: "mm", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "cm", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "m", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.AREA,
    units: Object.freeze([
      { unit: "mm^2", tokens: 1 },
      { unit: "cm^2", tokens: 1 },
      { unit: "m^2", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "km^2", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "ha", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.SECOND_MOMENT_OF_AREA,
    units: Object.freeze([
      { unit: "mm^4", tokens: 1 },
      { unit: "cm^4", tokens: 1 },
      { unit: "m^4", tokens: 1 }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.THERMAL_EXPANSION,
    units: Object.freeze([
      { unit: "um/(m*Δ°C)", tokens: 3 },
      { unit: "um/(m*ΔK)", tokens: 3 }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.FORCE,
    units: Object.freeze([
      { unit: "N", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kN", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kg*m/s^2", tokens: 4 }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.PRESSURE,
    units: Object.freeze([
      { unit: "kPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kN/m^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "bar", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "MPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N/mm^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "Pa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N/m^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kg_f/cm^2", tokens: 3, roles: ["picker", "factor"] },
      { unit: "kg_f/m^2", tokens: 3, roles: ["picker", "factor"] },
      { unit: "kg_f/mm^2", tokens: 3, roles: ["picker", "factor"] },
      { unit: "g_f/cm^2", tokens: 3, roles: ["picker", "factor"] },
      { unit: "dyn/cm^2", tokens: 3, roles: ["picker", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.STRESS,
    units: Object.freeze([
      { unit: "MPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N/mm^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "bar", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.MODULUS,
    units: Object.freeze([
      { unit: "GPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "MPa", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N/mm^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.STIFFNESS,
    units: Object.freeze([
      { unit: "N/mm", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kN/m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N/m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kgf/mm", tokens: 3, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.TIME,
    units: Object.freeze([
      { unit: "s", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ms", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "min", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.FREQUENCY,
    units: Object.freeze([
      { unit: "Hz", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kHz", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.ACCELERATION,
    units: Object.freeze([
      { unit: "m/s^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.POWER,
    units: Object.freeze([
      { unit: "kW", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kJ/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "W", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "J/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N-m/s", tokens: 3, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kg*m^2/s^3", tokens: 6, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "boiler_hp", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.TORQUE,
    units: Object.freeze([
      { unit: "N-m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kN-m", tokens: 2 },
      { unit: "J", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.MASS,
    units: Object.freeze([
      { unit: "kg", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "g", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.ENERGY,
    units: Object.freeze([
      { unit: "kJ", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "J", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "N-m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kWh", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.SPECIFIC_ENERGY,
    units: Object.freeze([
      { unit: "kJ/kg", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.SPECIFIC_VOLUME,
    units: Object.freeze([
      { unit: "m^3/kg", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.MASS_FLOW,
    units: Object.freeze([
      { unit: "kg/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kg/min", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kg/h", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "g/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.VELOCITY,
    units: Object.freeze([
      { unit: "m/s", tokens: 2 },
      { unit: "m/min", tokens: 2 }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.VOLUME,
    units: Object.freeze([
      { unit: "m^3", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "L", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "mL", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.DENSITY,
    units: Object.freeze([
      { unit: "kg/m^3", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.VOLUME_FLOW,
    units: Object.freeze([
      { unit: "m^3/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "m^3/h", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "L/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "L/h", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.TEMPERATURE,
    units: Object.freeze([
      { unit: "K", tokens: 1, roles: ["picker", "sampler", "scale"]  },
      { unit: "°C", tokens: 1, roles: ["picker", "sampler", "scale"]  }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.SECTION_MODULUS,
    units: Object.freeze([
      { unit: "mm^3", tokens: 1, roles: ["scale"] },
      { unit: "cm^3", tokens: 1, roles: ["scale"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.ROT_SPEED,
    units: Object.freeze([
      { unit: "rad/s", tokens: 2, roles: ["picker", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.ROT_SPEED,
    units: Object.freeze([
      { unit: "rad/s", tokens: 2, roles: ["picker", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.LENGTH,
    units: Object.freeze([
      { unit: "in", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ft", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "yd", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ftm", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "mi", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "nmi", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "ftUS", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.AREA,
    units: Object.freeze([
      { unit: "in^2", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "ft^2", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "ftUS^2", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "mi^2", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "acre", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.SECOND_MOMENT_OF_AREA,
    units: Object.freeze([
      { unit: "in^4", tokens: 1 }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.THERMAL_EXPANSION,
    units: Object.freeze([
      { unit: "uin/(in*Δ°F)", tokens: 3 },
      { unit: "uin/(in*Δ°R)", tokens: 3 }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.FORCE,
    units: Object.freeze([
      { unit: "lb_f", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kip", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.PRESSURE,
    units: Object.freeze([
      { unit: "psi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"], expression: "lb_f/in^2"  },
      { unit: "lb_f/in^2", tokens: 2 },
      { unit: "psf", tokens: 1, roles: ["picker", "sampler", "scale", "factor"], expression: "lb_f/ft^2"  },
      { unit: "lb_f/ft^2", tokens: 2 },
      { unit: "ksi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"], expression: "kip/in^2"  },
      { unit: "ksf", tokens: 1, roles: ["picker", "sampler", "scale", "factor"], expression: "kip/ft^2" },
      { unit: "pdl/ft^2", tokens: 3, roles: ["picker", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.STRESS,
    units: Object.freeze([
      { unit: "psi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "lb_f/in^2", tokens: 2 },
      { unit: "ksi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ksf", tokens: 1, roles: ["picker", "sampler", "scale", "factor"], expression: "kip/ft^2" }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.MODULUS,
    units: Object.freeze([
      { unit: "ksi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "psi", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "lb_f/in^2", tokens: 2 }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.STIFFNESS,
    units: Object.freeze([
      { unit: "lb_f/in", tokens: 2 },
      { unit: "lb_f/ft", tokens: 2 },
      { unit: "kip/in", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.TIME,
    units: Object.freeze([
      { unit: "s", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ms", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "min", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.FREQUENCY,
    units: Object.freeze([
      { unit: "Hz", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "kHz", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.ACCELERATION,
    units: Object.freeze([
      { unit: "ft/s^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "in/s^2", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.MASS,
    units: Object.freeze([
      { unit: "lb_m", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "gr", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.POWER,
    units: Object.freeze([
      { unit: "hp", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "Btu/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "Btu/min", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "Btu/h", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ft-lb_f/s", tokens: 3, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ft-lb_f/min", tokens: 3, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "boiler_hp", tokens: 1, roles: ["picker", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.TORQUE,
    units: Object.freeze([
      { unit: "lb_f-in", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "lb_f-ft", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.ENERGY,
    units: Object.freeze([
      { unit: "in-lb_f", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ft-lb_f", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "Btu", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.SPECIFIC_ENERGY,
    units: Object.freeze([
      { unit: "Btu/lb_m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.SPECIFIC_VOLUME,
    units: Object.freeze([
      { unit: "ft^3/lb_m", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.MASS_FLOW,
    units: Object.freeze([
      { unit: "lb_m/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "lb_m/min", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "lb_m/h", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.VELOCITY,
    units: Object.freeze([
      { unit: "ft/min", tokens: 2 },
      { unit: "ft/s", tokens: 2 }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.VOLUME,
    units: Object.freeze([
      { unit: "ft^3", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "in^3", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "yd^3", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "mi^3", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "gal", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "qt", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "imp_gal", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "bbl", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "bu", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "cord", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "acre_ft", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "ton_reg", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "st", tokens: 1, roles: ["picker", "scale", "factor"] },
      { unit: "cup", tokens: 1, roles: ["picker", "factor"] },
      { unit: "fl_oz", tokens: 1, roles: ["picker", "factor"] },
      { unit: "imp_fl_oz", tokens: 1, roles: ["picker", "factor"] },
      { unit: "us_gi", tokens: 1, roles: ["picker", "factor"] },
      { unit: "imp_gi", tokens: 1, roles: ["picker", "factor"] },
      { unit: "pk", tokens: 1, roles: ["picker", "factor"] },
      { unit: "dry_pt", tokens: 1, roles: ["picker", "factor"] },
      { unit: "liq_pt", tokens: 1, roles: ["picker", "factor"] },
      { unit: "dry_qt", tokens: 1, roles: ["picker", "factor"] },
      { unit: "tbsp", tokens: 1, roles: ["picker", "factor"] },
      { unit: "tsp", tokens: 1, roles: ["picker", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.DENSITY,
    units: Object.freeze([
      { unit: "lb_m/ft^3", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.VOLUME_FLOW,
    units: Object.freeze([
      { unit: "cfm", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "gpm", tokens: 1, roles: ["picker", "sampler", "scale", "factor"]  },
      { unit: "ft^3/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.TEMPERATURE,
    units: Object.freeze([
      { unit: "°F", tokens: 1, roles: ["picker", "sampler", "scale"]  },
      { unit: "°R", tokens: 1, roles: ["picker", "sampler", "scale"]  }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.ROT_SPEED,
    units: Object.freeze([
      { unit: "rad/s", tokens: 2, roles: ["picker", "factor"] }
    ])
  }),
  // Dynamic viscosity and kinematic viscosity are separate quantity kinds.
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.DYNAMIC_VISCOSITY,
    units: Object.freeze([
      { unit: "Pa*s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "mPa*s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "P", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "cP", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.DYNAMIC_VISCOSITY,
    units: Object.freeze([
      { unit: "lb_m/(ft*s)", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "lb_m/(ft*h)", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "pdl*s/ft^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "lb_f*s/ft^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "lb_f*s/in^2", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "slug/(ft*s)", tokens: 3, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "P", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "cP", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "SI",
    dimension: DIMENSIONS.KINEMATIC_VISCOSITY,
    units: Object.freeze([
      { unit: "m^2/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "mm^2/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "St", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "cSt", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  }),
  Object.freeze({
    system: "US",
    dimension: DIMENSIONS.KINEMATIC_VISCOSITY,
    units: Object.freeze([
      { unit: "ft^2/s", tokens: 2, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "St", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] },
      { unit: "cSt", tokens: 1, roles: ["picker", "sampler", "scale", "factor"] }
    ])
  })
]);


const SHARED_FORM_ROLES: readonly UnitRole[] = Object.freeze(["picker", "sampler", "scale"]);
const UNIT_FORM_RECORDS = new Map<string, UnitFormRecord>();
for (const profile of UNIT_FORM_PROFILES) {
  for (const definition of profile.units) {
    const form = typeof definition === "string" ? { unit: definition } : definition;
    const key = [profile.system, profile.dimension, form.unit].join("|");
    const existing = UNIT_FORM_RECORDS.get(key);
    if (!existing) {
      UNIT_FORM_RECORDS.set(key, {
        unit: form.unit,
        system: profile.system,
        dimension: profile.dimension,
        roles: [...new Set(form.roles || SHARED_FORM_ROLES)],
        tokens: form.tokens || 1,
        expression: form.expression || null
      });
      continue;
    }
    if (existing.tokens !== (form.tokens || 1)) {
      throw new Error(`Conflicting unit-form complexity metadata for "${form.unit}" in ${profile.system}/${profile.dimension}`);
    }
    if (existing.expression && form.expression && existing.expression !== form.expression) {
      throw new Error(`Conflicting registered expressions for unit form "${form.unit}"`);
    }
    existing.expression ||= form.expression || null;
    existing.roles = [...new Set([
      ...existing.roles,
      ...(form.roles || SHARED_FORM_ROLES)
    ])];
  }
}
export const UNIT_FORM_REGISTRY: readonly UnitFormRecord[] = Object.freeze(
  [...UNIT_FORM_RECORDS.values()].map(form => Object.freeze({
    ...form,
    roles: Object.freeze(form.roles)
  }))
);
const UNIT_FORMS_BY_TOKEN = new Map<string, UnitFormTokenRecord>();
for (const form of UNIT_FORM_REGISTRY) {
  if (form.expression && !UNIT_FORMS_BY_TOKEN.has(form.unit)) UNIT_FORMS_BY_TOKEN.set(form.unit, { ...form, expression: form.expression });
}

export const SUBSTITUTION_GRAPH: Readonly<Record<string, readonly UnitDecomposition[]>> = Object.freeze(Object.fromEntries(
  Object.entries(BASE_UNITS)
    .filter(([, meta]) => Array.isArray(meta.decompositions) && meta.decompositions.length)
    .map(([unit, meta]) => [unit, Object.freeze(meta.decompositions!.map(edge => Object.freeze({ ...edge })))] )
));

/**
 * Every spelling that the registry declares as a unit representation.
 * Dimension hints preserve context-sensitive aliases such as "lb".
 * Consumers use this projection rather than maintaining private unit lists.
 */

const REGISTERED_UNIT_REFERENCES: UnitReference[] = [];
const REGISTERED_UNIT_REFERENCE_BY_KEY = new Map<string, UnitReference>();
function registerUnitReference(unit: string, dimension: string | null = null, roles: readonly UnitRole[] = []): void {
  const key = `${unit}| ${dimension || ""}`;
  const existing = REGISTERED_UNIT_REFERENCE_BY_KEY.get(key);
  if (existing) {
    existing.roles = [...new Set([...existing.roles, ...roles])];
    return;
  }
  const reference = { unit, dimension, roles: [...new Set(roles)] };
  REGISTERED_UNIT_REFERENCE_BY_KEY.set(key, reference);
  REGISTERED_UNIT_REFERENCES.push(reference);
}
for (const meta of Object.values(BASE_UNITS)) {
  // Absolute temperature points are affine coordinates, not multiplicative
  // conversion factors. Linear units and intervals remain factor-capable.
  const factorRoles: UnitRole[] = meta.dimMap?.Th && !meta.isDelta ? [] : ["factor"];
  registerUnitReference(meta.symbol, null, factorRoles);
  for (const code of meta.prefixes || "") {
    registerUnitReference(`${code}${meta.symbol}`, null, factorRoles);
    for (const [alias, canonical] of Object.entries(PREFIX_CODE_ALIASES)) {
      if (canonical === code) registerUnitReference(`${alias}${meta.symbol}`, null, factorRoles);
    }
  }
  for (const rawAlias of meta.aliases || []) {
    const alias = typeof rawAlias === "string" ? { token: rawAlias } : rawAlias;
    for (const dimension of alias.dimensions || [null]) {
      registerUnitReference(alias.token, dimension, factorRoles);
    }
  }
}
for (const form of UNIT_FORM_REGISTRY) {
  registerUnitReference(form.unit, form.dimension, form.roles);
}
for (const meta of Object.values(BASE_UNITS)) {
  for (const edge of meta.decompositions || []) registerUnitReference(edge.unit, null, ["decomposition"]);
}
for (const reference of REGISTERED_UNIT_REFERENCES) {
  Object.freeze(reference.roles);
  Object.freeze(reference);
}
Object.freeze(REGISTERED_UNIT_REFERENCES);
export function getRegisteredUnitReferences(): readonly UnitReference[] {
  return REGISTERED_UNIT_REFERENCES;
}


// Token aliases and prefix permissions are projections of the physical unit registry.
const EXACT_BASE_BY_NAME = new Map<string, string>();
const PREFIXED_BASE_BY_NAME = new Map<string, string>();
const ALIASES_BY_NAME = new Map<string, AliasReference[]>();
for (const [base, meta] of Object.entries(BASE_UNITS)) {
  if (meta.isDelta) continue;
  for (const name of [base, meta.symbol]) {
    if (!EXACT_BASE_BY_NAME.has(name)) EXACT_BASE_BY_NAME.set(name, base);
    if (meta.prefixes?.length && !PREFIXED_BASE_BY_NAME.has(name)) PREFIXED_BASE_BY_NAME.set(name, base);
  }
  for (const rawAlias of meta.aliases || []) {
    const alias = typeof rawAlias === "string" ? { token: rawAlias } : rawAlias;
    const entries = ALIASES_BY_NAME.get(alias.token) || [];
    entries.push({ ...alias, base });
    ALIASES_BY_NAME.set(alias.token, entries);
    if (meta.prefixes?.length && !PREFIXED_BASE_BY_NAME.has(alias.token)) PREFIXED_BASE_BY_NAME.set(alias.token, base);
  }
}

export const findExactBase = (name: string): string | undefined => EXACT_BASE_BY_NAME.get(name);
export const findPrefixedBase = (name: string): string | undefined => PREFIXED_BASE_BY_NAME.get(name);
const prefixAllowed = (baseKey: string, code: string): boolean => !!BASE_UNITS[baseKey]?.prefixes?.includes(code);

function resolveRegisteredBaseName(name: string, dimension: string | null = null): ResolvedBase | null {
  const exact = EXACT_BASE_BY_NAME.get(name);
  if (exact) return { prefix: null, base: exact };
  const candidates = ALIASES_BY_NAME.get(name) || [];
  const selected = candidates.find(alias => dimension !== null && alias.dimensions?.includes(dimension))
    || candidates.find(alias => !alias.dimensions);
  return selected ? { prefix: selected.prefix ?? null, base: selected.base } : null;
}

function resolveBaseStem(stem: string, dimension: string | null = null): ResolvedBase | null {
  const direct = resolveRegisteredBaseName(stem, dimension);
  if (direct) return direct;
  const prefixEntries: Array<[string, PrefixDefinition]> = [
    ...Object.entries(PREFIXES),
    ...Object.entries(PREFIX_CODE_ALIASES).map(([alias, canonical]): [string, PrefixDefinition] => [alias, PREFIXES[canonical]!])
  ];
  for (const [pCode, pMeta] of prefixEntries) {
    if (!stem.startsWith(pCode) || stem.length <= pCode.length) continue;
    const foundBase = resolveRegisteredBaseName(stem.slice(pCode.length), dimension);
    const canonicalCode = PREFIX_CODE_ALIASES[pCode] || pCode;
    if (foundBase && !foundBase.prefix && prefixAllowed(foundBase.base, canonicalCode)) {
      return { prefix: pMeta.name, base: foundBase.base };
    }
  }
  return null;
}

const UNIT_TOKEN_CACHE = new Map<string, ResolvedUnitToken>();

export function resolveUnitToken(tokenBody: string, dimension: string | null = null): ResolvedUnitToken {
  const key = `${dimension}|${tokenBody}`;
  let hit = UNIT_TOKEN_CACHE.get(key);
  if (!hit) {
    hit = Object.freeze({ ...resolveUnitTokenUncached(tokenBody, dimension) });
    UNIT_TOKEN_CACHE.set(key, hit);
  }
  return hit;
}

function resolvePrefixedDeltaToken(tokenBody: string, dimension: string | null = null): ResolvedBase | null {
  const prefixEntries: Array<[string, PrefixDefinition]> = [
    ...Object.entries(PREFIXES),
    ...Object.entries(PREFIX_CODE_ALIASES).map(([alias, canonical]): [string, PrefixDefinition] => [alias, PREFIXES[canonical]!])
  ];
  for (const [prefixCode, prefixMeta] of prefixEntries) {
    if (!tokenBody.startsWith(prefixCode)) continue;
    const rest = tokenBody.slice(prefixCode.length);
    if (!rest.startsWith("Δ")) continue;
    const point = resolveBaseStem(rest.slice(1), dimension);
    if (!point || point.prefix) continue;
    const pointMeta = BASE_UNITS[point.base];
    const canonicalCode = PREFIX_CODE_ALIASES[prefixCode] || prefixCode;
    if (pointMeta?.deltaCompanion && prefixAllowed(point.base, canonicalCode)) {
      return { prefix: prefixMeta.name, base: pointMeta.deltaCompanion };
    }
  }
  return null;
}

export function resolveUnitTokenUncached(tokenBody: string, dimension: string | null = null): ResolvedUnitToken {
  const prefixedDelta = resolvePrefixedDeltaToken(tokenBody, dimension);
  if (prefixedDelta) return prefixedDelta;
  if (tokenBody.startsWith("Δ")) {
    const point = resolveBaseStem(tokenBody.slice(1), dimension);
    const pointMeta = point ? BASE_UNITS[point.base] : undefined;
    if (point && pointMeta?.deltaCompanion && !point.prefix) {
      return { prefix: null, base: pointMeta.deltaCompanion };
    }
    return { prefix: null, base: tokenBody };
  }
  const form = UNIT_FORMS_BY_TOKEN.get(tokenBody);
  if (form) return { expression: form.expression };
  return resolveBaseStem(tokenBody, dimension) || { prefix: null, base: tokenBody };
}

export function parseUnitToSemanticAST(uName: string, dimension: string | null = null): UnitFactor[] {
  if (!uName || uName === "dimless" || uName === "ratio") return [];
  return flattenUnitAST(parseUnitAST(uName, dimension));
}

export function getUnitOffset(uName: string, dimension: string | null = null): number {
  return getUnitAtomBag(uName, dimension).offset;
}

export function getUnitKind(uName: string, dimension: string | null = null): UnitKind {
  return getUnitAtomBag(uName, dimension).kind;
}

export function getAbsoluteCompanionUnit(uName: string): string {
  const ast = parseUnitToSemanticAST(uName);
  const first = ast[0];
  if (ast.length !== 1 || !first || first.power !== 1) return uName;
  const meta = BASE_UNITS[first.base];
  if (!meta?.absCompanion) return uName;
  return BASE_UNITS[meta.absCompanion]?.symbol || uName;
}

export function toDeltaUnit(uName: string): string {
  const ast = parseUnitToSemanticAST(uName);
  const first = ast[0];
  if (ast.length !== 1 || !first || first.power !== 1) return uName;
  const meta = BASE_UNITS[first.base];
  if (meta?.isDelta) return meta.symbol;
  if (meta?.deltaCompanion) return BASE_UNITS[meta.deltaCompanion]?.symbol || uName;
  return uName;
}

export function toPointUnit(uName: string): string {
  const ast = parseUnitToSemanticAST(uName);
  const first = ast[0];
  if (ast.length !== 1 || !first || first.power !== 1) return uName;
  const meta = BASE_UNITS[first.base];
  if (meta?.pointCompanion) return BASE_UNITS[meta.pointCompanion]?.symbol || uName;
  return meta?.symbol || uName;
}

export function hasPointTempInCompound(uName: string, dimension: string | null = null): boolean {
  if (!uName || uName === "dimless" || uName === "ratio") return false;
  const ast = parseUnitToSemanticAST(uName, dimension);
  if (ast.length === 0) return false;
  if (ast.length === 1 && Math.abs(ast[0]!.power) === 1) return false;
  return ast.some(f => BASE_UNITS[f.base]?.dimMap?.Th && !BASE_UNITS[f.base]?.isDelta);
}

const TEX_BACKSLASH: string = String.fromCharCode(92);

function escapeUnitTexText(value: string): string {
  return String(value).replace(/([%#$&_{}])/g, `${TEX_BACKSLASH}$1`);
}

function unitAtomSymbolTex(baseKey: string, prefixSymbol = ""): string {
  const meta = BASE_UNITS[baseKey];
  if (!meta) return `${TEX_BACKSLASH}text{${prefixSymbol}${baseKey}}`;
  const render: Partial<TexRenderDefinition> = meta.texRender || {};
  const symbol = render.symbol ?? meta.symbol ?? baseKey;
  const isTexPrefix = prefixSymbol.startsWith(TEX_BACKSLASH);
  const prefixTex = isTexPrefix ? prefixSymbol : "";
  const prefixText = isTexPrefix ? "" : prefixSymbol;
  switch (render.mode) {
    case "raw":
      return `${prefixTex}${prefixText}${symbol}`;
    case "escaped-text":
      return `${prefixTex}${TEX_BACKSLASH}text{${escapeUnitTexText(`${prefixText}${symbol}` )}}`;
    case "subscript-text":
      return `${prefixTex}${TEX_BACKSLASH}text{${prefixText}${symbol}}_{${render.subscript}}`;
    case "delta":
      return `${prefixTex}${prefixText}${TEX_BACKSLASH}Delta${unitAtomSymbolTex(render.pointCompanion ?? baseKey)}`;
    default:
      return `${prefixTex}${TEX_BACKSLASH}text{${prefixText}${symbol}}`;
  }
}

export function semanticASTToTex(factors: readonly UnitFactor[], inline = false, cancelMode: string | Set<number> = "none"): string {
  if (!factors || factors.length === 0) return "";
  const isSet = cancelMode instanceof Set;
  const isIdxCancelled = (idx: number) =>
    cancelMode === "component" || (isSet && cancelMode.has(idx));

  const numStrs: string[] = [];
  const denStrs: string[] = [];

  factors.forEach((factor, index) => {
    const meta = BASE_UNITS[factor.base];
    const prefix = factor.prefix ? PREFIX_TEX_SYMBOLS[factor.prefix] || PREFIX_DISPLAY_SYMBOLS[factor.prefix] || factor.prefix : "";
    const symbolTex = unitAtomSymbolTex(factor.base, prefix);
    const exponent = Math.abs(factor.power);
    const exponentTex = exponent !== 1 ? `^{${exponent}}` : "";
    const cancelInside = !!meta?.texRender?.powerInsideCancellation;

    let termTex = `${symbolTex}${exponentTex}`;
    if (isIdxCancelled(index)) {
      termTex = cancelInside
        ? `${TEX_BACKSLASH}cancel{${termTex}}`
        : `${TEX_BACKSLASH}cancel{${symbolTex}}${exponentTex}`;
    }

    if (factor.power > 0) numStrs.push(termTex);
    else if (factor.power < 0) denStrs.push(termTex);
  });

  const numerator = numStrs.join(` ${TEX_BACKSLASH}cdot `);
  const denominator = denStrs.join(` ${TEX_BACKSLASH}cdot `);
  let result = "";
  if (denominator) {
    const fraction = inline ? `${TEX_BACKSLASH}tfrac` : `${TEX_BACKSLASH}cfrac`;
    result = `${fraction}{${numerator || "1"}}{${denominator}}`;
  } else {
    result = numerator;
  }

  if (cancelMode === "whole") return `${TEX_BACKSLASH}cancel{${result}}`;
  return result;
}

export function unitToTex(unitName: string = "", inline = false, dimension: string | null = null): string {
  const ast = parseUnitToSemanticAST(unitName, dimension);
  return semanticASTToTex(ast, inline, "none");
}

export function unitToCancelledTex(unitName: string = "", inline = false, dimension: string | null = null, mode: string | Set<number> = "whole"): string {
  const ast = parseUnitToSemanticAST(unitName, dimension);
  return semanticASTToTex(ast, inline, mode);
}

export function getSemanticScale(factors: readonly UnitFactor[]): number {
  let scale = 1.0;
  factors.forEach(f => {
    const meta = BASE_UNITS[f.base] || { baseScale: 1.0 };
    let factor = meta.baseScale || 1.0;
    const prefixCode = f.prefix ? PREFIX_SYMBOLS[f.prefix] : undefined;
    if (prefixCode) factor *= PREFIXES[prefixCode]?.scale ?? 1;
    scale *= Math.pow(factor, f.power);
  });
  return scale;
}

export function getUnitAtomBag(uName: string, dimension: string | null = null): UnitAtomBag {
  const ast = parseUnitToSemanticAST(uName, dimension);
  const scale = getSemanticScale(ast);
  const dimMap: DimensionVector = {};
  let isUnknown = false;
  const isDimensionless = !uName || uName === "dimless" || uName === "ratio";
  ast.forEach(f => {
    if (!BASE_UNITS[f.base]) isUnknown = true;
    const vec = BASE_UNITS[f.base]?.dimMap;
    if (vec) {
      for (const [d, p] of Object.entries(vec)) {
        const next = (dimMap[d] || 0) + p * f.power;
        if (next === 0) delete dimMap[d];
        else dimMap[d] = next;
      }
    }
  });

  // Angular measure is semantically important for rates, but radians are
  // dimensionless in the physical frequency dimension. Keep the distinction
  // in quantityKind while projecting angular/cyclic rates onto T^-1.
  const angularPower = dimMap.Ang || 0;
  const timePower = dimMap.T || 0;
  const isAngularRate = angularPower === 1 && timePower === -1 &&
    Object.keys(dimMap).length === 2;
  const hasCycleAtom = ast.some(f => BASE_UNITS[f.base]?.quantityKind === "cycle-count");
  const hasAngularAtom = ast.some(f => BASE_UNITS[f.base]?.quantityKind === "angular-displacement");
  if (isAngularRate) delete dimMap.Ang;

  let kind: UnitKind = "linear";
  let offset = 0;
  let quantityKind: UnitQuantityKind = "linear";
  let isDegree = false;
  const first = ast[0];
  if (ast.length === 1 && first && first.power === 1 && BASE_UNITS[first.base]?.dimMap?.Th) {
    const bMeta = BASE_UNITS[first.base];
    if (!bMeta) return { scale, dimMap, kind, offset, quantityKind, isDegree, isDimensionless, isUnknown: !isDimensionless && isUnknown };
    kind = bMeta.isDelta ? "delta" : "point";
    const prefixCode = first.prefix ? PREFIX_SYMBOLS[first.prefix] : undefined;
    const prefixScale = prefixCode ? PREFIXES[prefixCode]?.scale ?? 1 : 1;
    // Affine origins stay fixed when a prefix scales the size of the interval.
    offset = bMeta.isDelta ? 0 : (bMeta.offset || 0) / prefixScale;
    quantityKind = bMeta.isDelta ? "temperature-interval" : "absolute-temperature";
  } else if (isAngularRate) {
    quantityKind = hasCycleAtom ? "cyclic-frequency" : "angular-frequency";
  } else if (ast.length === 1 && first && first.power === 1) {
    const meta = BASE_UNITS[first.base];
    quantityKind = meta?.quantityKind || "linear";
    isDegree = !!meta?.isDegree;
  } else if (hasCycleAtom && timePower === -1) {
    quantityKind = "cyclic-frequency";
  } else if (hasAngularAtom && timePower === -1) {
    quantityKind = "angular-frequency";
  } else if (ast.some(f => BASE_UNITS[f.base]?.quantityKind === "cyclic-frequency")) {
    quantityKind = "cyclic-frequency";
  }

  return {
    scale, dimMap, kind, offset, quantityKind, isDegree,
    isDimensionless, isUnknown: !isDimensionless && isUnknown
  };
}

export function formatValueInUnit(value: number, unitName: string = "", dimension: string | null = null): number {
  if (typeof dimension === "boolean") {
    throw new TypeError("isDifference boolean parameter was removed; use Δ temperature units");
  }
  const { scale, offset } = getUnitAtomBag(unitName, dimension);
  const scaled = scale > 0 ? value / scale : value;
  return scaled - offset;
}

export function valueToCoherentBase(value: number, unitName: string = "", dimension: string | null = null): number {
  if (typeof dimension === "boolean") {
    throw new TypeError("isDifference boolean parameter was removed; use Δ temperature units");
  }
  const { scale, offset } = getUnitAtomBag(unitName, dimension);
  return scale * (value + offset);
}

export function getUnitQuantityKind(uName: string, dimension: string | null = null): string {
  return getUnitAtomBag(uName, dimension).quantityKind;
}

export function areQuantityKindsCompatible(fromKind: string, toKind: string): boolean {
  if (fromKind === toKind) return true;
  const key = [fromKind, toKind].sort().join("|");
  return key === "angular-displacement|cycle-count" ||
    key === "angular-frequency|cyclic-frequency";
}

export function convertUnitValue(value: number, fromUnit: string, toUnit: string, dimension: string | null = null): number {
  if (!toUnit || !fromUnit || fromUnit === toUnit) return value;
  const from = getUnitAtomBag(fromUnit, dimension);
  const to = getUnitAtomBag(toUnit, dimension);
  if (from.isUnknown || to.isUnknown) {
    throw new Error(`Cannot convert unknown unit "${from.isUnknown ? fromUnit : toUnit}"`);
  }
  if (!isDimEqual(from.dimMap, to.dimMap)) {
    throw new Error(`Dimensions differ: "${fromUnit}" and "${toUnit}"`);
  }
  if ((from.kind === "point" && to.kind === "delta") || (from.kind === "delta" && to.kind === "point")) {
    throw new Error(`Cannot convert affine temperature "${fromUnit}" to/from temperature difference "${toUnit}"`);
  }
  if (!areQuantityKindsCompatible(from.quantityKind, to.quantityKind)) {
    throw new Error(`Incompatible quantity kinds "${from.quantityKind}" and "${to.quantityKind}" for "${fromUnit}" and "${toUnit}"`);
  }
  return formatValueInUnit(valueToCoherentBase(value, fromUnit, dimension), toUnit, dimension);
}

export function isDimEqual(aMap: DimensionVector = {}, bMap: DimensionVector = {}): boolean {
  const keysA = Object.keys(aMap);
  const keysB = Object.keys(bMap);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(k => aMap[k] === bMap[k]);
}


import type { UnitFactor } from "./ast.js";
import type { UnitQuantityKind } from "../../../types/engineering.js";

export type UnitRole = string;
export type UnitKind = "linear" | "delta" | "point";
export type DimensionVector = Record<string, number>;

export interface PrefixDefinition {
  readonly name: string;
  readonly scale: number;
  readonly symbol?: string;
}
export interface AliasToken {
  readonly token: string;
  readonly prefix?: string;
  readonly dimensions?: readonly string[];
}
export interface TexRenderDefinition {
  readonly mode: "raw" | "escaped-text" | "subscript-text" | "delta";
  readonly symbol?: string;
  readonly subscript?: string;
  readonly powerInsideCancellation?: boolean;
  readonly pointCompanion?: string;
}
export interface UnitDecompositionCondition {
  readonly peerHasDimension?: DimensionVector;
  readonly peerHasAnyBase?: readonly string[];
}
export interface UnitDecomposition {
  readonly unit: string;
  readonly rank: number;
  readonly fallback?: boolean;
  readonly sourcePrefix?: string | null;
  readonly when?: UnitDecompositionCondition;
}
export interface UnitDefinition {
  readonly baseScale: number;
  readonly symbol: string;
  readonly name?: string;
  readonly aliases?: readonly (string | AliasToken)[];
  readonly prefixes?: string | readonly string[];
  readonly pickerPrefixes?: readonly string[];
  readonly dimMap?: DimensionVector;
  readonly forceCompanion?: string;
  readonly massCompanion?: string;
  readonly forceBridge?: { readonly lengthUnit: string; readonly alternateLengthUnits?: readonly string[] };
  readonly massCompanionPrefix?: string;
  readonly texRender?: TexRenderDefinition;
  readonly decompositions?: readonly UnitDecomposition[];
  readonly offset?: number;
  readonly absCompanion?: string;
  readonly deltaCompanion?: string;
  readonly pointCompanion?: string;
  readonly isDelta?: boolean;
  readonly isDegree?: boolean;
  readonly displaySymbol?: string;
  readonly quantityKind?: UnitQuantityKind;
  readonly reciprocalBridge?: { readonly partnerDimension: DimensionVector };
}
export interface UnitFormDefinition {
  readonly unit: string;
  readonly tokens?: number;
  readonly roles?: readonly string[];
  readonly expression?: string;
}
export interface UnitFormProfile {
  readonly system: string;
  readonly dimension: string;
  readonly units: readonly (string | UnitFormDefinition)[];
}
export interface UnitFormRecord {
  readonly unit: string;
  readonly system: string;
  readonly dimension: string;
  roles: readonly string[];
  readonly tokens: number;
  expression: string | null;
}
export interface UnitReference {
  readonly unit: string;
  readonly dimension: string | null;
  roles: string[];
}
export interface AliasReference extends AliasToken {
  readonly base: string;
}
export interface ResolvedBase {
  readonly prefix: string | null;
  readonly base: string;
}
export type ResolvedUnitToken =
  | { readonly expression: string; readonly prefix?: never; readonly base?: never }
  | { readonly expression?: undefined; readonly prefix: string | null; readonly base: string };
export interface UnitAtomBag {
  readonly scale: number;
  readonly dimMap: DimensionVector;
  readonly kind: UnitKind;
  readonly offset: number;
  readonly quantityKind: UnitQuantityKind;
  readonly isDegree: boolean;
  readonly isDimensionless: boolean;
  readonly isUnknown: boolean;
}

interface UnitFormTokenRecord extends Omit<UnitFormRecord, "expression"> {
  readonly expression: string;
}
