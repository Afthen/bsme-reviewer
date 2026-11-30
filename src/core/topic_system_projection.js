/**
 * Canonical topic ground-truth projection.
 *
 * Topic calculations stay in their schema's canonical SI units. This helper
 * converts the completed state only at the representation boundary, keeping
 * physical equations independent from the requested display system.
 */
import { convertUnitValue } from "../cas/units/index.js";

export function projectTopicSystem(varsDb, values, sys = "SI", usUnits = {}) {
  if (sys !== "SI" && sys !== "US") {
    throw new RangeError(`Unsupported topic system "${sys}". Expected "SI" or "US".`);
  }

  const state = { sys };
  const _names = {};
  const _u = {};

  for (const [key, meta] of Object.entries(varsDb || {})) {
    if (!Object.prototype.hasOwnProperty.call(values || {}, key)) {
      throw new Error(`Topic ground truth is missing variable [${key}].`);
    }

    const sourceUnit = meta.unit || "dimless";
    const targetUnit = sys === "US" ? (usUnits[key] || sourceUnit) : sourceUnit;

    state[key] = targetUnit === sourceUnit
      ? values[key]
      : convertUnitValue(values[key], sourceUnit, targetUnit, meta.dimension);
    _names[key] = meta.nameAliases?.[0] || meta.aliases?.[0] || meta.name;
    _u[key] = targetUnit;
  }

  return { ...state, _names, _u };
}
