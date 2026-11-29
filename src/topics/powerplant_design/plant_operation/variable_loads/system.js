/**
 * Independent ground truth for a three-interval piecewise-constant load curve.
 */
import { VARIABLE_LOADS_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";
export function createVariableLoadsSystem({sys="SI"}={}) {
  const P_1=800,P_2=1200,P_3=600;
  const t_1=4,t_2=8,t_3=12;
  const E_1=P_1*t_1,E_2=P_2*t_2,E_3=P_3*t_3;
  const E_total=E_1+E_2+E_3;
  const t_total=t_1+t_2+t_3;
  const P_avg=E_total/t_total;
  const P_max=Math.max(P_1,P_2,P_3);
  const P_rated=1500,P_connected=2000,sum_individual_max=2100;
  const P_reserve=P_rated-P_max;
  const LF=P_avg/P_max;
  const CF=E_total/(P_rated*t_total);
  const reserve_margin=P_reserve/P_max;
  const demand_factor=P_max/P_connected;
  const diversity_factor=sum_individual_max/P_max;
  const values={P_1,P_2,P_3,t_1,t_2,t_3,E_1,E_2,E_3,E_total,t_total,P_avg,P_max,
    P_rated,P_connected,sum_individual_max,P_reserve,LF,CF,reserve_margin,demand_factor,diversity_factor};
  const usUnits={
    P_1:"Btu/h",P_2:"Btu/h",P_3:"Btu/h",P_avg:"Btu/h",P_max:"Btu/h",
    P_rated:"Btu/h",P_connected:"Btu/h",sum_individual_max:"Btu/h",P_reserve:"Btu/h",
    E_1:"Btu",E_2:"Btu",E_3:"Btu",E_total:"Btu"
  };
  return projectPowerplantSystem(VARIABLE_LOADS_VARS_DB,values,sys,usUnits);
}
