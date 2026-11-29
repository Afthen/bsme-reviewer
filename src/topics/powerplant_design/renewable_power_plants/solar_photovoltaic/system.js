/**
 * Independent PV ground truth from irradiance, area, module efficiency,
 * inverter efficiency, system derating, and equivalent full-sun duration.
 */
import { SOLAR_PV_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";
export function createSolarPvSystem({sys="SI"}={}) {
  const G_solar=0.8,A_array=100,eta_module=0.20,eta_inverter=0.97,eta_derate=0.94;
  const P_dc=G_solar*A_array*eta_module;
  const P_ac=P_dc*eta_inverter*eta_derate;
  const t_sun=5,E_gen=P_ac*t_sun;
  const values={G_solar,A_array,eta_module,eta_inverter,eta_derate,P_dc,P_ac,t_sun,E_gen};
  const usUnits={G_solar:"Btu/(h*ft^2)",A_array:"ft^2",P_dc:"Btu/h",P_ac:"Btu/h",E_gen:"Btu"};
  return projectPowerplantSystem(SOLAR_PV_VARS_DB,values,sys,usUnits);
}
