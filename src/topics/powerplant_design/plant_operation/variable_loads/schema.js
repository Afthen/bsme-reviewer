/**
 * Dynamic load-interval variables plus the shared plant-economics quantities.
 */
import { DIMENSIONS } from "../../../../core/dimensions.js";
import { PLANT_ECONOMICS_VARS } from "../../common/plant_economics_schema.js";

const ECONOMICS_KEYS = Object.freeze(Object.keys(PLANT_ECONOMICS_VARS));

export function createVariableLoadsVarsDb(count = 3) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A load curve requires a positive safe-integer interval count.");
  }
  const intervals = {};
  for (let i = 1; i <= count; i++) {
    intervals["P_" + i] = {
      name: "Load in Operating Interval " + i,
      symbol: "P_" + i,
      dimension: DIMENSIONS.POWER,
      unit: "kW"
    };
    intervals["t_" + i] = {
      name: "Operating Duration in Interval " + i,
      symbol: "t_" + i,
      dimension: DIMENSIONS.TIME,
      unit: "h"
    };
    intervals["E_" + i] = {
      name: "Energy Generated in Interval " + i,
      symbol: "E_" + i,
      dimension: DIMENSIONS.ENERGY,
      unit: "kWh"
    };
  }
  const economics = Object.fromEntries(
    ECONOMICS_KEYS.map(key => [key, PLANT_ECONOMICS_VARS[key]])
  );
  return Object.freeze({
    ...intervals,
    Hours_Down: {
      name: "Plant Downtime During the Calendar Period",
      symbol: "t_{down}",
      dimension: DIMENSIONS.TIME,
      unit: "h"
    },
    ...economics
  });
}

export const VARIABLE_LOADS_VARS_DB = createVariableLoadsVarsDb(3);
