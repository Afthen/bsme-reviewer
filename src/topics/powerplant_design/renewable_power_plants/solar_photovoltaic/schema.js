/**
 * Variables for plane-of-array irradiance, photovoltaic conversion, and energy yield.
 */
import { DIMENSIONS } from "../../../../core/dimensions.js";
export const SOLAR_PV_VARS_DB = Object.freeze({
  G_solar:{name:"Plane-of-Array Solar Irradiance",symbol:"G",dimension:DIMENSIONS.IRRADIANCE,unit:"kW/m^2"},
  A_array:{name:"Photovoltaic Array Collection Area",symbol:"A",dimension:DIMENSIONS.AREA,unit:"m^2"},
  eta_module:{name:"PV Module Conversion Efficiency",symbol:"\\eta_{module}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  eta_inverter:{name:"Inverter Efficiency",symbol:"\\eta_{inv}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  eta_derate:{name:"Balance-of-System Derating Factor",symbol:"f_{derate}",dimension:DIMENSIONS.DIMENSIONLESS,unit:"dimless"},
  P_dc:{name:"Photovoltaic DC Power",symbol:"P_{DC}",dimension:DIMENSIONS.POWER,unit:"kW"},
  P_ac:{name:"Delivered AC Power",symbol:"P_{AC}",dimension:DIMENSIONS.POWER,unit:"kW"},
  t_sun:{name:"Equivalent Full-Irradiance Duration",symbol:"t_{sun}",dimension:DIMENSIONS.TIME,unit:"h"},
  E_gen:{name:"Electrical Energy Generated",symbol:"E_{gen}",dimension:DIMENSIONS.ENERGY,unit:"kWh"}
});
