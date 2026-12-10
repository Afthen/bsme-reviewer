/**
 * Canonical SI source values for illustrative gear-design exercises.
 *
 * These values are synthetic educational assumptions, not material-specific
 * allowables, certified endurance limits, AGMA ratings, or design advice.
 * Topic generators project stress-valued inputs into the selected display
 * system through the unit registry; dimensionless factors remain unchanged.
 */
export const SPUR_GEAR_SYNTHETIC_ASSUMPTIONS = Object.freeze({
  S_n_MPa: 250,
  k_f: 1.45,
  K_w_MPa: 0.55
});

export const HELICAL_GEAR_SYNTHETIC_ASSUMPTIONS = Object.freeze({
  s_MPa: 140,
  k_f: 1.45,
  K_w_MPa: 0.55
});
