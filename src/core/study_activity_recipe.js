import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

export function buildStudyActivityRecipe(activityTypes) {
  if (!Array.isArray(activityTypes) || activityTypes.length === 0) {
    throw new TypeError("Study mode selection must be a non-empty ordered array.");
  }
  if (activityTypes.some(type => !STUDY_ACTIVITY_TYPES.includes(type)) ||
      new Set(activityTypes).size !== activityTypes.length) {
    throw new TypeError("Study mode selection must contain unique supported activity types.");
  }
  return activityTypes.map(type => ({
    type,
    ...(type === "mcq" ? { blockSize: 5 } : {})
  }));
}
