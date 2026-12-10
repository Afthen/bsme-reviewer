# Constant and problem-parameter classification

The legacy isConstant flag remains a behavioral compatibility flag: it controls fixed-input formatting, unit sampling, mastery evidence, and statement fading. It is not a scientific classification and must not be used as the only source of truth for whether a value can vary.

## Classes

- defining_constant: exact or defining physical constants, such as the Stefan-Boltzmann constant. These are never generated answer goals.
- material_property: properties such as specific heat and elastic/shear modulus. They depend on material and often temperature/state.
- state_dependent_property: empirical or thermodynamic parameters such as specific-heat ratio. Their values depend on the selected state/model.
- environmental_parameter: local conditions such as gravitational acceleration. Standard gravity is a conventional reference value, not a universal local value.
- reference_property: tabulated reference data such as atomic/molar masses. These may depend on isotopic/material convention and must not be treated as arbitrary universal values.
- counting_convention: exact definitional counts such as one revolution per cycle.
- empirical_coefficient: calibrated coefficients belonging to a named empirical relation. Their units, system-specific representation, and source or synthetic-assumption basis must be explicit; they are not dimensionless merely because a published form prints a bare number.

## Goal eligibility contract

- goalEligibility = never is an unconditional exclusion.
- goalEligibility = sampled-only is eligible only when the current generated system carries the key in its _sampledParameters Set. This policy is enforced independently of the legacy `isConstant` flag; a non-constant parameter marked sampled-only is still ineligible until sampled.
- isGoalEligibleParameter enforces this contract in both normal goal selection and fallback selection. It resolves metadata from the topic's local `varsDb` first and then the shared `CONSTANTS_DB`, so shared constants remain ineligible even when a topic does not duplicate their metadata.
- A fixed display value is not evidence that a parameter was sampled. Do not set the sampled marker merely to make a variable selectable.
- A future parameter sampler must sample within documented physical bounds and recompute every dependent state through the solver before exposing any dependent value as a given or deliverable.

## Current classifications

- The shared constants registry classifies specific heats as material_property and g as environmental_parameter.
- Shaft schemas classify g as environmental_parameter; spring schemas classify E and G as material_property.
- HVAC dry-air and water-vapor specific heats (`c_pa`, `c_pv`), the dry-air gas constant (`R_da`), and latent heat of vaporization (`h_fg`) are classified as `material_property`.
- The 0°C enthalpy reference (`T_ref`) remains a `reference_property` constant.
- The former Liley reference pressure (`P_ref`) and Liley temperature scale (`T_const`) have been retired from the shared registry with the phase-aware ASHRAE F17 Hyland–Wexler Air Properties integration.
- The Carrier temperature scale (`T_scale`) remains an `empirical_coefficient` constant with an explicit temperature-interval unit until the dedicated Carrier wet-bulb coefficient correction is delivered under #431.
- Diesel-cycle specific-heat ratio is classified as state_dependent_property.
- Atomic/molar-mass reference entries are classified as reference_property.
- Stefan-Boltzmann sigma and the one-cycle convention are never goal-eligible.

## Compatibility

Keep isConstant true where existing rendering, unit sampling, mastery fading, and fixed-value behavior depend on it. Do not globally flip it to false to express physical variability. New parameter sampling is a separate, explicitly tested feature.
