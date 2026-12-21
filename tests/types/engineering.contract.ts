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

import { HVAC_BASE_VARS } from "../../src/topics/hvac/common/hvac_base_schema.js";
import { PSYCHROMETRIC_BASE_RELATIONS } from "../../src/topics/hvac/common/psychrometric_base_relations.js";
import { BASE_GEAR_VARS } from "../../src/topics/machine_design/common/gear_base_schema.js";
import { BASE_GEAR_RELATIONS } from "../../src/topics/machine_design/common/gear_base_relations.js";
import { STRESS_BASE_VARS } from "../../src/topics/machine_design/common/stress_base_schema.js";
import { SHAFT_BASE_VARS } from "../../src/topics/machine_design/common/shaft_base_schema.js";
import type { TopicVariableDefinition } from "../../types/engineering.js";
const hvacVariable: TopicVariableDefinition = HVAC_BASE_VARS.P_v;
const gearVariable: TopicVariableDefinition = BASE_GEAR_VARS.D_P1;
const stressVariable: TopicVariableDefinition = STRESS_BASE_VARS.sigma;
const shaftVariable: TopicVariableDefinition = SHAFT_BASE_VARS.d;
const psychrometricRelations: number = PSYCHROMETRIC_BASE_RELATIONS.length;
const gearRelations: number = BASE_GEAR_RELATIONS.length;
void [hvacVariable, gearVariable, stressVariable, shaftVariable, psychrometricRelations, gearRelations];

import { pureOutsideAirTopic } from "../../src/topics/hvac/air_handling/pure_outside_air/index.js";
import { mixedAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return/index.js";
import { bypassAirTopic } from "../../src/topics/hvac/air_handling/outside_air_with_return_and_bypass/index.js";
const pureAirId: string = pureOutsideAirTopic.id;
const mixedAirId: string = mixedAirTopic.id;
const bypassAirId: string = bypassAirTopic.id;
void [pureAirId, mixedAirId, bypassAirId];
