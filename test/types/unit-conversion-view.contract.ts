import {
  renderUnitConversionView,
  type UnitConversionAttempt,
  type UnitConversionCompletion,
  type UnitConversionSnapshot,
  type UnitConversionViewController,
  type UnitConversionViewOptions
} from "../../src/ui/unit/unit_conversion_view.js";
import { generateUnitConversionExercise } from "../../src/core/physics/unit_conversion_activity.js";

const exercise = generateUnitConversionExercise({ seed: "view-contract" });
const snapshot: UnitConversionSnapshot = { answer: "", attemptCount: 0, completed: false };
const options: UnitConversionViewOptions = {
  activityId: "unit-conversion-contract",
  initialSnapshot: snapshot,
  onAttempt: (attempt: UnitConversionAttempt) => {
    const success: boolean = attempt.success;
    void success;
  },
  onSnapshot: (next: UnitConversionSnapshot) => {
    const answer: string = next.answer;
    void answer;
  },
  onComplete: (completion: UnitConversionCompletion) => {
    const correct: true = completion.correct;
    void correct;
  }
};
const controller: UnitConversionViewController = renderUnitConversionView(
  document.createElement("div"),
  exercise,
  options
);

void controller;
