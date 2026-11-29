/**
 * Independent ground truth for an arbitrary-length piecewise-constant load curve.
 */
import { createVariableLoadsVarsDb } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";

export function createVariableLoadsSystem({ sys = "SI", count = 3 } = {}) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A load curve requires a positive safe-integer interval count.");
  }
  const values = {};
  let E_total = 0;
  let t_total = 0;
  let P_max = 0;
  for (let i = 1; i <= count; i++) {
    const P_i = 500 + 150 * ((i - 1) % 5);
    const t_i = 1 + ((i - 1) % 4);
    const E_i = P_i * t_i;
    values["P_" + i] = P_i;
    values["t_" + i] = t_i;
    values["E_" + i] = E_i;
    E_total += E_i;
    t_total += t_i;
    P_max = Math.max(P_max, P_i);
  }
  const P_avg = E_total / t_total;
  const P_rated = P_max * 1.25;
  const P_connected = P_max * 1.5;
  const sum_individual_max = P_max * 1.3;
  const P_reserve = P_rated - P_max;
  const LF = P_avg / P_max;
  const CF = E_total / (P_rated * t_total);
  const reserve_margin = P_reserve / P_max;
  const demand_factor = P_max / P_connected;
  const diversity_factor = sum_individual_max / P_max;
  Object.assign(values, {
    E_total, t_total, P_avg, P_max, P_rated, P_connected,
    sum_individual_max, P_reserve, LF, CF, reserve_margin,
    demand_factor, diversity_factor
  });

  const varsDb = createVariableLoadsVarsDb(count);
  const usUnits = {
    E_total: "Btu", P_avg: "Btu/h", P_max: "Btu/h",
    P_rated: "Btu/h", P_connected: "Btu/h",
    sum_individual_max: "Btu/h", P_reserve: "Btu/h"
  };
  for (let i = 1; i <= count; i++) {
    usUnits["P_" + i] = "Btu/h";
    usUnits["E_" + i] = "Btu";
  }
  return projectPowerplantSystem(varsDb, values, sys, usUnits);
}
