/**
 * SI-first ground-truth projection. Physical calculations happen in SI;
 * unit conversion is applied only at the output representation boundary.
 */
import { convertUnitValue } from "../../../cas/units/index.js";

export function projectPowerplantSystem(varsDb, values, sys = "SI", usUnits = {}) {
  const isUS = sys === "US";
  const state = { sys: isUS ? "US" : "SI" };
  const _names = {};
  const _u = {};
  for (const [key, meta] of Object.entries(varsDb || {})) {
    if (!Object.prototype.hasOwnProperty.call(values || {}, key)) {
      throw new Error("Powerplant ground truth is missing variable [" + key + "].");
    }
    const sourceUnit = meta.unit || "dimless";
    const targetUnit = isUS ? (usUnits[key] || sourceUnit) : sourceUnit;
    state[key] = targetUnit === sourceUnit
      ? values[key]
      : convertUnitValue(values[key], sourceUnit, targetUnit, meta.dimension);
    _names[key] = meta.nameAliases?.[0] || meta.name;
    _u[key] = targetUnit;
  }
  return { ...state, _names, _u };
}
