import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

/**
 * Convert the sidebar's ordered activity selection into a valid Study recipe.
 * The scenario pair shares one snapshot; activities between its selected
 * positions remain in place and join the same contiguous lesson sequence.
 */
export function buildStudyActivityRecipe(activityTypes) {
  if (!Array.isArray(activityTypes) || activityTypes.length === 0) {
    throw new TypeError("Study activity selection must be a non-empty ordered array.");
  }
  if (activityTypes.some(type => !STUDY_ACTIVITY_TYPES.includes(type)) ||
      new Set(activityTypes).size !== activityTypes.length) {
    throw new TypeError("Study activity selection must contain unique supported activity types.");
  }

  const scenarioTypes = ["equation-selection", "problem"];
  const hasScenarioPair = scenarioTypes.every(type => activityTypes.includes(type));
  const firstScenarioIndex = hasScenarioPair
    ? Math.min(...scenarioTypes.map(type => activityTypes.indexOf(type)))
    : -1;
  const lastScenarioIndex = hasScenarioPair
    ? Math.max(...scenarioTypes.map(type => activityTypes.indexOf(type)))
    : -1;

  return activityTypes.map((type, index) => ({
    type,
    ...(type === "mcq" ? { blockSize: 5 } : {}),
    ...(hasScenarioPair && index >= firstScenarioIndex && index <= lastScenarioIndex
      ? { sequenceGroup: "lesson" }
      : {}),
    ...(hasScenarioPair && scenarioTypes.includes(type)
      ? {
          bundle: "scenario",
          bundleRole: type === "equation-selection" ? "choose" : "apply"
        }
      : {})
  }));
}
