/**
 * Variables for a piecewise-constant load curve and generating-plant performance.
 */
import { DIMENSIONS } from "../../../../core/dimensions.js";
export const VARIABLE_LOADS_VARS_DB = Object.freeze({
  P_1:{name:"Load in Period 1",symbol:"P_1",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_2:{name:"Load in Period 2",symbol:"P_2",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_3:{name:"Load in Period 3",symbol:"P_3",dimension:DIMENSIONS.POWER,unit:"kW"},
  t_1:{name:"Duration of Period 1",symbol:"t_1",dimension:DIMENSIONS.TIME,unit:"h"},
  t_2:{name:"Duration of Period 2",symbol:"t_2",dimension:DIMENSIONS.TIME,unit:"h"},
  t_3:{name:"Duration of Period 3",symbol:"t_3",dimension:DIMENSIONS.TIME,unit:"h"},
  E_1:{name:"Energy Generated in Period 1",symbol:"E_1",dimension:DIMENSIONS.ENERGY,unit:"kWh"},
  E_2:{name:"Energy Generated in Period 2",symbol:"E_2",dimension:DIMENSIONS.ENERGY,unit:"kWh"},
  E_3:{name:"Energy Generated in Period 3",symbol:"E_3",dimension:DIMENSIONS.ENERGY,unit:"kWh"},
  E_total:{name:"Total Energy Generated",symbol:"E_{total}",dimension:DIMENSIONS.ENERGY,unit:"kWh"},
  t_total:{name:"Total Operating Period",symbol:"t_{total}",dimension:DIMENSIONS.TIME,unit:"h"},
  P_avg:{name:"Average Load",symbol:"P_{avg}",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_max:{name:"Maximum Demand",symbol:"P_{max}",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_rated:{name:"Rated Plant Capacity",symbol:"P_{rated}",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_connected:{name:"Connected Load",symbol:"P_{connected}",dimension:DIMENSIONS.POWER,unit:"kW"},
  sum_individual_max:{name:"Sum of Individual Maximum Demands",symbol:"\\sum P_{max,i}",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_reserve:{name:"Reserve Capacity",symbol:"P_{reserve}",dimension:DIMENSIONS.POWER,unit:"kW"},
  LF:{name:"Load Factor",symbol:"LF",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  CF:{name:"Capacity Factor",symbol:"CF",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  reserve_margin:{name:"Reserve Margin Relative to Peak",symbol:"RM",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  demand_factor:{name:"Demand Factor",symbol:"DF_{demand}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  diversity_factor:{name:"Diversity Factor",symbol:"DF",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"}
});
