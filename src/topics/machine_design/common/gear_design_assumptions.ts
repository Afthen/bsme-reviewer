/**
 * Canonical SI source values for illustrative gear-design exercises.
 *
 * These values are synthetic educational assumptions, not material-specific
 * allowables, certified endurance limits, AGMA ratings, or design advice.
 * Topic generators project stress-valued inputs into the selected display
 * system through the unit registry; dimensionless factors remain unchanged.
 */
export interface SpurGearSyntheticAssumptions {
  readonly S_n_MPa: number;
  readonly k_f: number;
  readonly K_w_MPa: number;
}

export interface HelicalGearSyntheticAssumptions {
  readonly s_MPa: number;
  readonly k_f: number;
  readonly K_w_MPa: number;
}

export const SPUR_GEAR_SYNTHETIC_ASSUMPTIONS: Readonly<SpurGearSyntheticAssumptions> = Object.freeze({
  S_n_MPa: 250,
  k_f: 1.45,
  K_w_MPa: 0.55
});

export const HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS: Readonly<HelicalGearSyntheticAssumptions> = Object.freeze({
  s_MPa: 140,
  k_f: 1.45,
  K_w_MPa: 0.55
});
