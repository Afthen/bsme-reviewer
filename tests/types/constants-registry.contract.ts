import {
  CONSTANTS_DB,
  getConstantValue,
  type ConstantClass,
  type ConstantMetadata,
  type GoalEligibility
} from "../../src/core/constants_registry.js";

const gravity: ConstantMetadata = CONSTANTS_DB.g;
const constantClass: ConstantClass = gravity.constantClass;
const eligibility: GoalEligibility = gravity.goalEligibility;
const si: number = getConstantValue("g");
const us: number = getConstantValue("g", "US");
void [constantClass, eligibility, si, us];

// @ts-expect-error Unknown constant classes are rejected.
const invalidClass: ConstantClass = "misc";
// @ts-expect-error Goal eligibility is a closed domain.
const invalidEligibility: GoalEligibility = "always";
// @ts-expect-error Registry metadata requires numeric SI values.
const invalidMetadata: ConstantMetadata = { ...gravity, valueSI: "9.81" };
// @ts-expect-error System selection is textual.
getConstantValue("g", 1);
void [invalidClass, invalidEligibility, invalidMetadata];
