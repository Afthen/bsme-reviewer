import {
  fmtScale,
  formatPairConversion,
  formatComponentMismatch,
  buildCompoundTokenConversions,
  isCanonicalScaleFactor,
  type UnitTokenEntry,
  type ScaleConversionResult,
  type ComponentMismatchResult,
  type CompoundTokenConversionResult
} from "../../src/cas/units/scales.js";

const entry: UnitTokenEntry = { tok: "v", uName: "m/s", dim: "Linear Velocity", exp: 1 };
const pair: ScaleConversionResult = formatPairConversion("m", "cm");
const mismatch: ComponentMismatchResult = formatComponentMismatch("m/h", "cm/min");
const compound: CompoundTokenConversionResult = buildCompoundTokenConversions([entry], "km/h");
const formatted: string = fmtScale(1.2345);
const canonical: boolean = isCanonicalScaleFactor(1000);
void [pair, mismatch, compound, formatted, canonical];

// @ts-expect-error Unit token entries require an exponent.
const invalidEntry: UnitTokenEntry = { tok: "v", uName: "m/s" };
// @ts-expect-error Unit formatting requires a numeric value.
fmtScale("not numeric");
// @ts-expect-error Conversion result flags are readonly booleans.
const invalidResult: ScaleConversionResult = { tex: "", scalar: null, scalars: [], isDecomposed: "yes" };
void [invalidEntry, invalidResult];
