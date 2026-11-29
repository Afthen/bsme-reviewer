/**
 * Independent ground truth for an arbitrary-length load curve and independently sized demand groups.
 * Operating intervals exclude downtime; calendar time explicitly includes it.
 */
import { createVariableLoadsVarsDb } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";

const randomBetween = (min, max) => min + Math.random() * (max - min);

export function createVariableLoadsSystem({ sys = "SI", count = 3, groupCount = 3 } = {}) {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A load curve requires a positive safe-integer interval count.");
  }
  if (!Number.isSafeInteger(groupCount) || groupCount < 2) {
    throw new RangeError("Individual demand groups require a positive safe-integer count.");
  }

  const values = {};
  let E_total = 0;
  let Hours_Op = 0;
  let Max_Load = 0;

  for (let i = 1; i <= count; i++) {
    const P_i = randomBetween(500, 2000);
    const t_i = randomBetween(100, 500);
    const E_i = P_i * t_i;
    values["P_" + i] = P_i;
    values["t_" + i] = t_i;
    values["E_" + i] = E_i;
    E_total += E_i;
    Hours_Op += t_i;
    Max_Load = Math.max(Max_Load, P_i);
  }

  const Hours_Down = Hours_Op * randomBetween(0.05, 0.25);
  const Hours_Period = Hours_Op + Hours_Down;
  const Avg_Load = E_total / Hours_Period;
  const Rated_Cap = Max_Load * randomBetween(1.05, 1.35);
  const P_connected = Max_Load * randomBetween(1.15, 1.70);

  const groupWeights = Array.from({ length: groupCount }, () => randomBetween(0.25, 1));
  const groupWeightTotal = groupWeights.reduce((sum, value) => sum + value, 0);
  const individualPeakTotal = Max_Load * randomBetween(1.10, 2.00);
  let Sum_Max_Loads = 0;
  groupWeights.forEach((weight, index) => {
    const peak = individualPeakTotal * weight / groupWeightTotal;
    values["P_individual_max_" + (index + 1)] = peak;
    Sum_Max_Loads += peak;
  });

  const P_total_max = Max_Load;
  const Reserve_Cap = Rated_Cap - Max_Load;
  const LF = Avg_Load / Max_Load;
  const CF = Avg_Load / Rated_Cap;
  const Use_Factor = E_total / (Rated_Cap * Hours_Op);
  const Reserve_Factor = Rated_Cap / Max_Load;
  const Reserve_Margin = Reserve_Cap / Max_Load;
  const Demand_Factor = Max_Load / P_connected;
  const DF = Sum_Max_Loads / P_total_max;

  Object.assign(values, {
    Avg_Load, Max_Load, Rated_Cap, E_total, Hours_Op, Hours_Down, Hours_Period,
    Sum_Max_Loads, P_total_max, P_connected, Reserve_Cap,
    LF, CF, Use_Factor, Reserve_Factor, Reserve_Margin, Demand_Factor, DF
  });

  const usUnits = {
    Avg_Load: "Btu/h", Max_Load: "Btu/h", Rated_Cap: "Btu/h",
    P_connected: "Btu/h", Sum_Max_Loads: "Btu/h", P_total_max: "Btu/h",
    Reserve_Cap: "Btu/h", E_total: "Btu",
    Hours_Op: "h", Hours_Down: "h", Hours_Period: "h"
  };
  for (let i = 1; i <= count; i++) {
    usUnits["P_" + i] = "Btu/h";
    usUnits["t_" + i] = "h";
    usUnits["E_" + i] = "Btu";
  }
  for (let i = 1; i <= groupCount; i++) {
    usUnits["P_individual_max_" + i] = "Btu/h";
  }
  return projectPowerplantSystem(createVariableLoadsVarsDb(count, groupCount), values, sys, usUnits);
}
