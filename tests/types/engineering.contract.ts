import type {
  EquationDefinition, PhysicalDomain, StrictUnitContract, VariableMetadata
} from "../../types/engineering.js";

const diameter: VariableMetadata = {
  name: "Shaft diameter", symbol: "d", unit: "mm", dimension: { L: 1 },
  domain: { positive: true }
};
const unitContract: StrictUnitContract = {
  strict: true, units: { torque: "N·m", diameter: "mm", stress: "MPa" }
};
const equation: EquationDefinition = {
  id: "shaft.bending-stress", name: "Bending stress",
  canonicalTex: "\\sigma = \\frac{Mc}{I}", solverCapable: true,
  unitContract
};
const domain: PhysicalDomain = { min: 0, minInclusive: true };
void diameter;
void equation;
void domain;

// @ts-expect-error strict unit contracts must not accept a false strict flag
const weakContract: StrictUnitContract = { strict: false, units: {} };
const invalidEquation: EquationDefinition = {
  id: "bad", name: "bad", canonicalTex: "x=1",
  // @ts-expect-error solver capability is a boolean domain property
  solverCapable: "yes"
};
void weakContract;
void invalidEquation;
