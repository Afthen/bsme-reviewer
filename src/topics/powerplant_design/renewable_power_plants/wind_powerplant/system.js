/**
 * Independent wind-turbine ground truth. The power coefficient is below the Betz limit.
 */
import { WIND_POWER_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";
export function createWindPowerSystem({sys="SI"}={}) {
  const rho_air=1.225,D_rotor=100,A_rotor=Math.PI*D_rotor*D_rotor/4,V_wind=9.5;
  const C_p=0.42,eta_drive=0.96,eta_gen=0.95;
  const P_wind=0.5*rho_air*A_rotor*Math.pow(V_wind,3);
  const P_shaft=C_p*P_wind,P_e=P_shaft*eta_drive*eta_gen;
  const omega=0.95,R_rotor=D_rotor/2,lambda_tip=omega*R_rotor/V_wind;
  const P_rated=3000000,t_op=3600000,E_gen=P_e*t_op,CF=E_gen/(P_rated*t_op);
  const values={rho_air,D_rotor,A_rotor,V_wind,C_p,eta_drive,eta_gen,P_wind,P_shaft,
    P_e,omega,R_rotor,lambda_tip,P_rated,t_op,E_gen,CF};
  const usUnits={rho_air:"slug/ft^3",D_rotor:"ft",A_rotor:"ft^2",V_wind:"ft/s",
    P_wind:"ft-lb_f/s",P_shaft:"ft-lb_f/s",P_e:"ft-lb_f/s",R_rotor:"ft",
    P_rated:"ft-lb_f/s",t_op:"s",E_gen:"ft-lb_f"};
  return projectPowerplantSystem(WIND_POWER_VARS_DB,values,sys,usUnits);
}
