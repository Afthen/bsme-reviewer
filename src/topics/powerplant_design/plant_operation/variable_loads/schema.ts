/**
 * Sampled load-profile variables and topology-derived demand hierarchy quantities.
 */
import { DIMENSIONS } from "@core/physics/dimensions.js";
import { commonQuadratureIntervalMultiple } from "@core/physics/numerical_quadrature.js";
import { PLANT_ECONOMICS_VARS } from "@topics/powerplant_design/common/plant_economics_schema.js";
import { DEFAULT_DEMAND_HIERARCHY } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import type { DemandNodeInput } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/model.js";
import { createDemandHierarchyVarsDb } from "@topics/powerplant_design/plant_operation/variable_loads/demand_hierarchy/schema.js";

interface VariableDefinition {
  readonly name: string;
  readonly symbol: string;
  readonly dimension: string;
  readonly unit: string;
  readonly isInteger?: boolean;
}

export function createVariableLoadsVarsDb(
  count: number = commonQuadratureIntervalMultiple(),
  hierarchy: DemandNodeInput = DEFAULT_DEMAND_HIERARCHY
): Readonly<Record<string, VariableDefinition>> {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError("A sampled load profile requires a positive safe-integer interval count.");
  }

  const samples: Record<string, VariableDefinition> = {};
  for (let i = 0; i <= count; i++) {
    samples["P_" + i] = {
      name: "Measured Load at Sample Point " + i,
      symbol: "P_{" + i + "}",
      dimension: DIMENSIONS.POWER,
      unit: "kW"
    };
  }

  const variables: Record<string, VariableDefinition> = {
    ...samples,
    dt: {
      name: "Uniform Time Between Load Samples",
      symbol: "\\Delta t",
      dimension: DIMENSIONS.TIME,
      unit: "h"
    },
    N_intervals: {
      name: "Number of Load-Profile Intervals",
      symbol: "n",
      dimension: DIMENSIONS.DIMENSIONLESS,
      unit: "dimless",
      isInteger: true
    },
    ...PLANT_ECONOMICS_VARS,
    ...createDemandHierarchyVarsDb(hierarchy)
  };
  return Object.freeze(variables);
}

export const VARIABLE_LOADS_VARS_DB = createVariableLoadsVarsDb(commonQuadratureIntervalMultiple());
