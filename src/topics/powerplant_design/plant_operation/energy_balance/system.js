/**
 * Independent whole-plant first-law ground truth for a clearly bounded fuel-fired plant.
 */
import { POWERPLANT_ENERGY_BALANCE_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";
export function createPowerplantEnergyBalanceSystem({sys="SI"}={}) {
  const m_f=0.4,HV=50000,Q_f=m_f*HV;
  const P_gross=8500,P_aux=500,P_net=P_gross-P_aux;
  const Q_cond=6000,Q_stack=4200,Q_other=Q_f-P_gross-Q_cond-Q_stack;
  const eta_gross=P_gross/Q_f,eta_net=P_net/Q_f;
  const values={m_f,HV,Q_f,P_gross,P_aux,P_net,Q_cond,Q_stack,Q_other,eta_gross,eta_net};
  const usUnits={m_f:"lb_m/s",HV:"Btu/lb_m",Q_f:"Btu/s",P_gross:"Btu/s",
    P_aux:"Btu/s",P_net:"Btu/s",Q_cond:"Btu/s",Q_stack:"Btu/s",Q_other:"Btu/s"};
  return projectPowerplantSystem(POWERPLANT_ENERGY_BALANCE_VARS_DB,values,sys,usUnits);
}
