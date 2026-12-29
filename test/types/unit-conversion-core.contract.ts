import {
  generateUnitConversionExercise,
  getUnitConversionPairs,
  gradeUnitConversionAnswer,
  type UnitConversionExercise,
  type UnitConversionGradeResult,
  type UnitConversionPair
} from "../../src/core/physics/unit_conversion_activity.js";

const pairs: UnitConversionPair[] = getUnitConversionPairs();
const exercise: UnitConversionExercise = generateUnitConversionExercise({
  seed: "type-contract",
  values: [1, 2, 5]
});
const grade: UnitConversionGradeResult = gradeUnitConversionAnswer(exercise, exercise.expectedValue);
const status: "invalid" | "correct" | "incorrect" = grade.status;

void [pairs, exercise, grade, status];
