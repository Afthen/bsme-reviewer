/**
 * src/core/physics/dimensions.ts
 * Physical dimensions, KaTeX cancellation formatters, and universal number formatting.
 */

export const DIMENSIONS = Object.freeze({
  LENGTH: "Length",
  FORCE: "Force",
  FORCE_PER_LENGTH: "Force per Length",
  ANGULAR_ACCELERATION: "Angular Acceleration",
  LINEAR_MOMENTUM: "Linear Momentum / Impulse",
  TORQUE: "Torque",
  POWER: "Power",
  PRESSURE: "Pressure / Stress",
  STRESS: "Pressure / Stress",
  MODULUS: "Elastic / Shear Modulus",
  STIFFNESS: "Spring Rate / Stiffness",
  BUCKINGHAM_COEFFICIENT: "Buckingham Empirical Coefficient",
  VELOCITY: "Linear Velocity",
  VELOCITY_CUBED: "Linear Velocity Cubed",
  ACCELERATION: "Linear Acceleration",
  ROT_SPEED: "Rotational Speed",
  TIME: "Time / Period",
  FREQUENCY: "Frequency",
  ELECTRIC_CURRENT: "Electric Current",
  ELECTRIC_CHARGE: "Electric Charge",
  ELECTRIC_POTENTIAL: "Electric Potential",
  CAPACITANCE: "Capacitance",
  ELECTRIC_RESISTANCE: "Electrical Resistance",
  ELECTRIC_CONDUCTANCE: "Electrical Conductance",
  MAGNETIC_FLUX: "Magnetic Flux",
  MAGNETIC_FLUX_DENSITY: "Magnetic Flux Density",
  INDUCTANCE: "Inductance",
  LUMINOUS_INTENSITY: "Luminous Intensity",
  LUMINOUS_FLUX: "Luminous Flux",
  ILLUMINANCE: "Illuminance",
  RADIOACTIVE_ACTIVITY: "Radioactive Activity",
  ABSORBED_DOSE: "Absorbed Dose",
  DOSE_EQUIVALENT: "Dose Equivalent",
  CATALYTIC_ACTIVITY: "Catalytic Activity",
  SOLID_ANGLE: "Solid Angle",
  TEMPERATURE_INTERVAL: "Temperature Interval",
  PITCH: "Tooth Pitch",
  ANGLE: "Angle",
  AREA: "Area",
  SECOND_MOMENT_OF_AREA: "Second Moment of Area",
  SECTION_MODULUS: "Section Modulus",
  MASS_MOMENT_OF_INERTIA: "Mass Moment of Inertia",
  THERMAL_EXPANSION: "Thermal Expansion Coefficient",
  TORSIONAL_STIFFNESS: "Torsional Stiffness",
  COUNT: "Count",
  CURRENCY: "Currency",
  ENERGY: "Energy / Work",
  ENERGY_PER_AREA: "Energy per Area / Irradiation",
  SPECIFIC_ENERGY: "Specific Energy / Enthalpy",
  SPECIFIC_HEAT_CAPACITY: "Specific Heat Capacity",
  SPECIFIC_VOLUME: "Specific Volume",
  DYNAMIC_VISCOSITY: "Dynamic Viscosity",
  KINEMATIC_VISCOSITY: "Kinematic Viscosity",
  SPECIFIC_GAS_CONSTANT: "Specific Gas Constant",
  AMOUNT_OF_SUBSTANCE: "Amount of Substance",
  MOLAR_MASS: "Molar Mass",
  MOLAR_FLOW: "Molar Flow Rate",
  IRRADIANCE: "Irradiance / Radiant Power Density",
  POWER_DENSITY: "Power per Area / Wind Power Density",
  STEFAN_BOLTZMANN: "Stefan-Boltzmann Constant",
  MASS: "Mass",
  MASS_FLOW: "Mass Flow Rate",
  DENSITY: "Density",
  VOLUME: "Volume",
  VOLUME_FLOW: "Volume Flow Rate",
  HEAT_TRANSFER_COEFF: "Heat Transfer Coefficient",
  SPECIFIC_CONSUMPTION: "Specific Fuel Consumption",
  TEMPERATURE: "Temperature",
  PERCENTAGE: "Percentage",
  DIMENSIONLESS: "Dimensionless"
});

export type DimensionKey = keyof typeof DIMENSIONS;
export type DimensionLabel = (typeof DIMENSIONS)[DimensionKey];

/**
 * Universal Number Formatter:
 * Display: up to 6 significant figures with a strict maximum of 6 decimal places.
 * Computation is never rounded by the decimal cap.
 * Formats numbers with thousand separators. Trims trailing zeroes to the right of the decimal.
 */

export const DISPLAY_SIG_FIGS = 6;
export const DISPLAY_MAX_DECIMALS = 6;
// Smallest displayed magnitude of a non-constant value that still keeps 3 trimmed significant figures.
export const MIN_DISPLAY_MAGNITUDE = 0.0995;

// Oracle tolerance (test/latex_oracle.js) lives here so the display floor derives from it.
export const ORACLE_REL_TOLERANCE = 1e-3;
export const ORACLE_ABS_TOLERANCE = 1e-3;

// Hard floor: display rounding (half a unit in the last decimal) must stay within
// half the oracle's relative tolerance. 0.5 * 10^-6 / v <= 0.5 * 1e-3  =>  v >= 1e-3.
export const MIN_DISPLAY_FLOOR = Number((Math.pow(10, -DISPLAY_MAX_DECIMALS) / ORACLE_REL_TOLERANCE).toPrecision(6));

export function displayFloorOk(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && (v === 0 || Math.abs(v) >= MIN_DISPLAY_FLOOR);
}

export function addSeparators(valStr: unknown, isLatex = false): string {
  if (valStr === undefined || valStr === null) return "";
  const str = String(valStr);
  const sep = isLatex ? "{,}" : ",";
  const parts = str.split(".");
  const integerPart = parts[0] ?? "";
  parts[0] = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return parts.join(".");
}

export type NumericInput = number | string | null | undefined;

export interface NumberFormatOptions {
  readonly scientific?: boolean;
}

export interface ConstantDisplayMetadata {
  readonly isConstant?: boolean;
  readonly unit?: string;
  readonly display?: string | number | null;
}

export function formatScientific(n: NumericInput, sigFigs = 6, isLatex = false): string {
  if (n === undefined || n === null) return "";
  const num = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(num)) return "";
  if (num === 0) return "0";

  const expStr = num.toExponential(Math.max(0, sigFigs - 1));
  const exponentParts = expStr.split("e");
  const rawMant = exponentParts[0] ?? "0";
  const rawExp = exponentParts[1] ?? "0";
  const mant = rawMant.includes(".") ? rawMant.replace(/0+$/, "").replace(/\.$/, "") : rawMant;
  const exp = parseInt(rawExp, 10);
  if (exp === 0) return addSeparators(mant, isLatex);
  return isLatex ? mant + " \\times 10^{" + exp + "}" : mant + "e" + exp;
}

export function fmtSigFig(n: NumericInput, sigFigs = 6, isLatex = false, opts: NumberFormatOptions = {}): string {
  if (n === undefined || n === null) return "";
  const num = typeof n === "number" ? n : Number(n);
  if (isNaN(num)) return "";

  // The positional decimal cap can erase significant digits for small
  // intermediate values, and later unit factors can amplify that rounding.
  // Enforce the shared display floor so rendered derivations stay within the
  // numeric oracle's precision contract.
  if ((opts && opts.scientific && num !== 0) || !displayFloorOk(num)) {
    return formatScientific(num, sigFigs, isLatex);
  }

  if (Number.isInteger(num)) return addSeparators(num.toString(), isLatex);

  // Round to sigFigs significant figures, print positionally (never exponent
  // notation), and trim trailing zeros. Neatness of givens is a generation-time
  // concern (snapClean in unit_sampler.js), not a display-time one.
  const rounded = Number(num.toPrecision(sigFigs));
  if (rounded === 0) return "0";
  const decimals = Math.min(DISPLAY_MAX_DECIMALS, Math.max(0, sigFigs - 1 - Math.floor(Math.log10(Math.abs(rounded)))));
  const fixed = num.toFixed(decimals);
  const trimmed = fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
  return addSeparators(trimmed, isLatex);
}

/**
 * Given-value formatter. Measured givens round to 6 s.f.; constants bypass
 * rounding entirely and print their tabulated academic form (meta.display),
 * or full precision when no tabulated form is declared.
 * @param {number} value
 * @param {object} meta varsDb / CONSTANTS_DB entry for the variable
 */
export function formatGivenValue(
  value: NumericInput,
  meta: ConstantDisplayMetadata = {},
  isLatex = true,
  activeUnit: string | null = null,
  opts: NumberFormatOptions = {}
): string {
  if (meta.isConstant) {
    const unitMatches = !activeUnit || !meta.unit || activeUnit === meta.unit;
    if (unitMatches) {
      const display = meta.display;
      const numericDisplay = typeof display === "number"
        ? display
        : typeof display === "string" && display.trim() !== ""
          ? Number(display.replace(/\{,\}/g, "").replace(/,/g, ""))
          : NaN;
      const numericValue = Number(value);
      const displayMatchesValue = Number.isFinite(numericDisplay) &&
        Number.isFinite(numericValue) &&
        Math.abs(numericDisplay - numericValue) <=
          Math.max(1, Math.abs(numericDisplay), Math.abs(numericValue)) * 1e-12;

      if (displayMatchesValue) {
        if (typeof display === "number") return addSeparators(String(display), isLatex);
        if (typeof display === "string") return display;
        return addSeparators(String(display), isLatex);
      }
      if (display !== undefined && display !== null &&
          typeof display === "string" && !Number.isFinite(numericDisplay)) {
        return display;
      }
    }
    return fmtSigFig(value, 6, isLatex, opts);
  }
  return fmtSigFig(value, 6, isLatex, opts);
}

export function targetLabel(
  name: string,
  token: string,
  unit: string | null | undefined,
  unitTex: string | null = null,
  unitVar: string | null = null
): string {
  if (!unit || unit === "dimless" || unit === "ratio") {
    return name + " (" + token + ")";
  }
  if (unitTex) {
    return unitVar
      ? name + " (" + token + ") in <span class=\"interactive-unit\" data-var=\"" + unitVar + "\">$" + unitTex + "$</span>"
      : name + " (" + token + ") in $" + unitTex + "$";
  }
  if (unit === "deg" || unit === "°") {
    return name + " (" + token + ") in °";
  }
  if (unit === "%") {
    return name + " (" + token + ") in %";
  }
  return name + " (" + token + ") in " + unit;
}
