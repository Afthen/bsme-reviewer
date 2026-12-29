import type { SingleChoiceResponseSpec } from "../../src/core/assessment/assessment_types.js";
import type {
  ProportionalityQuestionModel,
  ProportionalityResult,
  ProportionalityChoiceSet
} from "../../src/core/assessment/proportionality.js";
import {
  evaluateProportionality,
  buildProportionalityChoices,
  createProportionalityResponseSpec
} from "../../src/core/assessment/proportionality.js";

const law: ProportionalityQuestionModel = {
  id: "torque-speed",
  dependentQuantityId: "power",
  relationId: "power:torque-speed",
  factors: [
    { quantityId: "torque", exponentNumerator: 1, exponentDenominator: 1 },
    { quantityId: "speed", exponentNumerator: 1, exponentDenominator: 1 }
  ],
  changes: [
    { quantityId: "torque", factor: 2 },
    { quantityId: "speed", factor: 0.5 }
  ]
};
const result: ProportionalityResult = evaluateProportionality(law);
const choices: ProportionalityChoiceSet | null = result.valid
  ? buildProportionalityChoices(result)
  : null;
const response: SingleChoiceResponseSpec | null = result.valid
  ? createProportionalityResponseSpec(result)
  : null;
void [choices, response];
