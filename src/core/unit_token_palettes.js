/**
 * Engineering unit token candidates by unit system and physical dimension.
 * The sampler selects from this catalog; it does not own the catalog.
 */
import { DIMENSIONS } from "./dimensions.js";

export const DIMENSION_TOKEN_PALETTES = Object.freeze({
  SI: {
    [DIMENSIONS.LENGTH]: [
      { unit: "mm", tokens: 1 },
      { unit: "cm", tokens: 1 },
      { unit: "m", tokens: 1 }
    ],
    [DIMENSIONS.AREA]: [
      { unit: "mm^2", tokens: 1 },
      { unit: "cm^2", tokens: 1 },
      { unit: "m^2", tokens: 1 }
    ],
    [DIMENSIONS.SECOND_MOMENT_OF_AREA]: [
      { unit: "mm^4", tokens: 1 },
      { unit: "cm^4", tokens: 1 },
      { unit: "m^4", tokens: 1 }
    ],
    [DIMENSIONS.THERMAL_EXPANSION]: [
      { unit: "um/(m*Δ°C)", tokens: 3 },
      { unit: "um/(m*ΔK)", tokens: 3 }
    ],
    [DIMENSIONS.FORCE]: [
      { unit: "N", tokens: 1 },
      { unit: "kN", tokens: 1 },
      { unit: "kg*m/s^2", tokens: 4 }
    ],
    [DIMENSIONS.PRESSURE]: [
      { unit: "kPa", tokens: 1 },
      { unit: "kN/m^2", tokens: 2 },
      { unit: "bar", tokens: 1 },
      { unit: "MPa", tokens: 1 },
      { unit: "N/mm^2", tokens: 2 },
      { unit: "Pa", tokens: 1 },
      { unit: "N/m^2", tokens: 2 }
    ],
    [DIMENSIONS.STRESS]: [
      { unit: "MPa", tokens: 1 },
      { unit: "N/mm^2", tokens: 2 },
      { unit: "kPa", tokens: 1 },
      { unit: "bar", tokens: 1 }
    ],
    [DIMENSIONS.MODULUS]: [
      { unit: "GPa", tokens: 1 },
      { unit: "MPa", tokens: 1 },
      { unit: "N/mm^2", tokens: 2 }
    ],
    [DIMENSIONS.STIFFNESS]: [
      { unit: "N/mm", tokens: 2 },
      { unit: "kN/m", tokens: 2 },
      { unit: "N/m", tokens: 2 },
      { unit: "kgf/mm", tokens: 3 }
    ],
    [DIMENSIONS.TIME]: [
      { unit: "s", tokens: 1 },
      { unit: "ms", tokens: 1 },
      { unit: "min", tokens: 1 }
    ],
    [DIMENSIONS.FREQUENCY]: [
      { unit: "Hz", tokens: 1 },
      { unit: "kHz", tokens: 1 }
    ],
    [DIMENSIONS.ACCELERATION]: [
      { unit: "m/s^2", tokens: 2 }
    ],
    [DIMENSIONS.POWER]: [
      { unit: "kW", tokens: 1 },
      { unit: "kJ/s", tokens: 2 },
      { unit: "W", tokens: 1 },
      { unit: "J/s", tokens: 2 },
      { unit: "N-m/s", tokens: 3 },
      { unit: "kg*m^2/s^3", tokens: 6 }
    ],
    [DIMENSIONS.TORQUE]: [
      { unit: "N-m", tokens: 2 },
      { unit: "kN-m", tokens: 2 },
      { unit: "J", tokens: 1 }
    ],
    [DIMENSIONS.MASS]: [
      { unit: "kg", tokens: 1 },
      { unit: "g", tokens: 1 }
    ],
    [DIMENSIONS.ENERGY]: [
      { unit: "kJ", tokens: 1 },
      { unit: "J", tokens: 1 },
      { unit: "N-m", tokens: 2 },
      { unit: "kWh", tokens: 1 }
    ],
    [DIMENSIONS.SPECIFIC_ENERGY]: [
      { unit: "kJ/kg", tokens: 2 }
    ],
    [DIMENSIONS.MASS_FLOW]: [
      { unit: "kg/s", tokens: 2 },
      { unit: "kg/min", tokens: 2 },
      { unit: "kg/h", tokens: 2 },
      { unit: "g/s", tokens: 2 }
    ],
    [DIMENSIONS.VELOCITY]: [
      { unit: "m/s", tokens: 2 },
      { unit: "m/min", tokens: 2 }
    ],
    [DIMENSIONS.VOLUME]: [
      { unit: "m^3", tokens: 1 },
      { unit: "L", tokens: 1 }
    ],
    [DIMENSIONS.DENSITY]: [
      { unit: "kg/m^3", tokens: 2 }
    ],
    [DIMENSIONS.VOLUME_FLOW]: [
      { unit: "m^3/s", tokens: 2 },
      { unit: "m^3/h", tokens: 2 },
      { unit: "L/s", tokens: 2 },
      { unit: "L/h", tokens: 2 }
    ],
    [DIMENSIONS.TEMPERATURE]: [
      { unit: "K", tokens: 1 },
      { unit: "°C", tokens: 1 }
    ],
    [DIMENSIONS.PERCENTAGE]: [
      { unit: "%", tokens: 1 }
    ]
  },
  US: {
    [DIMENSIONS.LENGTH]: [
      { unit: "in", tokens: 1 },
      { unit: "ft", tokens: 1 },
      { unit: "yd", tokens: 1 }
    ],
    [DIMENSIONS.AREA]: [
      { unit: "in^2", tokens: 1 },
      { unit: "ft^2", tokens: 1 }
    ],
    [DIMENSIONS.SECOND_MOMENT_OF_AREA]: [
      { unit: "in^4", tokens: 1 }
    ],
    [DIMENSIONS.THERMAL_EXPANSION]: [
      { unit: "uin/(in*Δ°F)", tokens: 3 },
      { unit: "uin/(in*Δ°R)", tokens: 3 }
    ],
    [DIMENSIONS.FORCE]: [
      { unit: "lb_f", tokens: 1 },
      { unit: "kip", tokens: 1 }
    ],
    [DIMENSIONS.PRESSURE]: [
      { unit: "psi", tokens: 1 },
      { unit: "lb_f/in^2", tokens: 2 },
      { unit: "psf", tokens: 1 },
      { unit: "lb_f/ft^2", tokens: 2 },
      { unit: "ksi", tokens: 1 }
    ],
    [DIMENSIONS.STRESS]: [
      { unit: "psi", tokens: 1 },
      { unit: "lb_f/in^2", tokens: 2 },
      { unit: "ksi", tokens: 1 }
    ],
    [DIMENSIONS.MODULUS]: [
      { unit: "ksi", tokens: 1 },
      { unit: "psi", tokens: 1 },
      { unit: "lb_f/in^2", tokens: 2 }
    ],
    [DIMENSIONS.STIFFNESS]: [
      { unit: "lb_f/in", tokens: 2 },
      { unit: "lb_f/ft", tokens: 2 },
      { unit: "kip/in", tokens: 2 }
    ],
    [DIMENSIONS.TIME]: [
      { unit: "s", tokens: 1 },
      { unit: "ms", tokens: 1 },
      { unit: "min", tokens: 1 }
    ],
    [DIMENSIONS.FREQUENCY]: [
      { unit: "Hz", tokens: 1 },
      { unit: "kHz", tokens: 1 }
    ],
    [DIMENSIONS.ACCELERATION]: [
      { unit: "ft/s^2", tokens: 2 },
      { unit: "in/s^2", tokens: 2 }
    ],
    [DIMENSIONS.MASS]: [
      { unit: "lb_m", tokens: 1 }
    ],
    [DIMENSIONS.POWER]: [
      { unit: "hp", tokens: 1 },
      { unit: "Btu/min", tokens: 2 },
      { unit: "Btu/h", tokens: 2 },
      { unit: "ft-lb_f/s", tokens: 3 },
      { unit: "ft-lb_f/min", tokens: 3 }
    ],
    [DIMENSIONS.TORQUE]: [
      { unit: "lb_f-in", tokens: 2 },
      { unit: "lb_f-ft", tokens: 2 }
    ],
    [DIMENSIONS.ENERGY]: [
      { unit: "in-lb_f", tokens: 2 },
      { unit: "ft-lb_f", tokens: 2 },
      { unit: "Btu", tokens: 1 }
    ],
    [DIMENSIONS.SPECIFIC_ENERGY]: [
      { unit: "Btu/lb_m", tokens: 2 }
    ],
    [DIMENSIONS.MASS_FLOW]: [
      { unit: "lb_m/s", tokens: 2 },
      { unit: "lb_m/min", tokens: 2 },
      { unit: "lb_m/h", tokens: 2 }
    ],
    [DIMENSIONS.VELOCITY]: [
      { unit: "ft/min", tokens: 2 },
      { unit: "ft/s", tokens: 2 }
    ],
    [DIMENSIONS.VOLUME]: [
      { unit: "ft^3", tokens: 1 }
    ],
    [DIMENSIONS.DENSITY]: [
      { unit: "lb_m/ft^3", tokens: 2 }
    ],
    [DIMENSIONS.VOLUME_FLOW]: [
      { unit: "cfm", tokens: 1 },
      { unit: "gpm", tokens: 1 },
      { unit: "ft^3/s", tokens: 2 }
    ],
    [DIMENSIONS.TEMPERATURE]: [
      { unit: "°F", tokens: 1 },
      { unit: "°R", tokens: 1 }
    ],
    [DIMENSIONS.PERCENTAGE]: [
      { unit: "%", tokens: 1 }
    ]
  }
});
