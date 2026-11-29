/**
 * Independent SI ground truth for complete combustion of a C-H-O-S fuel.
 * Elemental flow balances are constructed directly, independent of the solver.
 */
import { COMBUSTION_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";

export function createCombustionSystem({ sys = "SI" } = {}) {
  const n_fuel = 0.001;
  const x_C = 12;
  const x_H = 23;
  const x_O = 0.5;
  const x_S = 0.05;
  const M_C = 12.011;
  const M_H = 1.008;
  const M_O = 15.999;
  const M_S = 32.06;
  const M_O2 = 31.998;
  const M_N2 = 28.014;
  const M_fuel = M_C*x_C + M_H*x_H + M_O*x_O + M_S*x_S;
  const r_N2_O2 = 3.76;
  const lambda = 1.25;
  const O2_demand_factor = x_C + x_H/4 - x_O/2 + x_S;
  const n_O2_st = n_fuel * O2_demand_factor;
  const n_O2_act = lambda*n_O2_st;
  const n_N2_act = r_N2_O2*n_O2_act;
  const n_CO2 = n_fuel*x_C;
  const n_H2O = n_fuel*x_H/2;
  const n_SO2 = n_fuel*x_S;
  const n_O2_ex = n_O2_act-n_O2_st;
  const n_dry = n_CO2+n_SO2+n_O2_ex+n_N2_act;
  const y_CO2_dry = n_CO2/n_dry;
  const y_O2_dry = n_O2_ex/n_dry;
  const y_N2_dry = n_N2_act/n_dry;
  const y_SO2_dry = n_SO2/n_dry;
  const m_f = n_fuel*M_fuel;
  const m_air = n_O2_act*M_O2+n_N2_act*M_N2;
  const AFR = m_air/m_f;
  const HV = 43000;
  const Q_f = m_f*HV;
  const values = {
    n_fuel,x_C,x_H,x_O,x_S,M_C,M_H,M_O,M_S,M_O2,M_N2,M_fuel,r_N2_O2,lambda,
    O2_demand_factor,n_O2_st,n_O2_act,n_N2_act,n_CO2,n_H2O,n_SO2,n_O2_ex,n_dry,
    y_CO2_dry,y_O2_dry,y_N2_dry,y_SO2_dry,m_air,AFR,m_f,HV,Q_f
  };
  const usUnits = {
    n_fuel:"lbmol/s",n_O2_st:"lbmol/s",n_O2_act:"lbmol/s",n_N2_act:"lbmol/s",
    n_CO2:"lbmol/s",n_H2O:"lbmol/s",n_SO2:"lbmol/s",n_O2_ex:"lbmol/s",n_dry:"lbmol/s",
    M_C:"lb_m/lbmol",M_H:"lb_m/lbmol",M_O:"lb_m/lbmol",M_S:"lb_m/lbmol",
    M_O2:"lb_m/lbmol",M_N2:"lb_m/lbmol",M_fuel:"lb_m/lbmol",
    m_air:"lb_m/s",m_f:"lb_m/s",HV:"Btu/lb_m",Q_f:"Btu/s"
  };
  return projectPowerplantSystem(COMBUSTION_VARS_DB,values,sys,usUnits);
}
