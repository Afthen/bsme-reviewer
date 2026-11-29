/**
 * Independent whole-plant first-law ground truth for a clearly bounded fuel-fired plant.
 * Energy-exit shares are sampled independently then normalized to close the boundary.
 */
import { POWERPLANT_ENERGY_BALANCE_VARS_DB } from "./schema.js";
import { projectPowerplantSystem } from "../../common/system_utils.js";

const randomBetween = (min, max) => min + Math.random() * (max - min);

export function createPowerplantEnergyBalanceSystem({sys="SI"}={}) {
  const m_f = randomBetween(0.25, 0.45);
  const HV = randomBetween(42000, 50000);
  const Q_f = m_f * HV;

  const shares = [
    randomBetween(0.32, 0.40),
    randomBetween(0.35, 0.43),
    randomBetween(0.05, 0.09),
    randomBetween(0.03, 0.11)
  ];
  const shareTotal = shares.reduce((sum, value) => sum + value, 0);
  const [grossShare, condenserShare, stackShare, otherShare] =
    shares.map(value => value / shareTotal);

  const P_gross = Q_f * grossShare;
  const Q_cond = Q_f * condenserShare;
  const Q_stack = Q_f * stackShare;
  const Q_other = Q_f * otherShare;
  const P_aux = P_gross * randomBetween(0.03, 0.08);
  const P_net = P_gross - P_aux;
  const eta_gross = P_gross / Q_f;
  const eta_net = P_net / Q_f;

  const values = {
    m_f, HV, Q_f, P_gross, P_aux, P_net,
    Q_cond, Q_stack, Q_other, eta_gross, eta_net
  };
  const usUnits = {
    m_f:"lb_m/s", HV:"Btu/lb_m", Q_f:"Btu/s", P_gross:"Btu/s",
    P_aux:"Btu/s", P_net:"Btu/s", Q_cond:"Btu/s",
    Q_stack:"Btu/s", Q_other:"Btu/s"
  };
  return projectPowerplantSystem(POWERPLANT_ENERGY_BALANCE_VARS_DB, values, sys, usUnits);
}
