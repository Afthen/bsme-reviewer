import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

export function buildStudyActivityRecipe(activityTypes, {
  mcqBlockSize = 5,
  topicIds = []
} = {}) {
  if (!Array.isArray(activityTypes) || activityTypes.length === 0) {
    throw new TypeError("Study mode selection must be a non-empty ordered array.");
  }
  if (activityTypes.some(type => !STUDY_ACTIVITY_TYPES.includes(type)) ||
      new Set(activityTypes).size !== activityTypes.length) {
    throw new TypeError("Study mode selection must contain unique supported activity types.");
  }
  if (!Number.isSafeInteger(mcqBlockSize) || mcqBlockSize < 1) {
    throw new RangeError("MCQ block size must be a positive safe integer.");
  }
  if (!Array.isArray(topicIds) ||
      topicIds.some(id => typeof id !== "string" || !id.trim()) ||
      new Set(topicIds).size !== topicIds.length) {
    throw new TypeError("Study topic scope must contain unique non-empty topic IDs.");
  }

  const topicScope = [...topicIds];
  const slotsByMode = activityTypes.map(type => {
    if (["problem", "equation-selection"].includes(type) && topicScope.length > 0) {
      return topicScope.map(topicId => ({ type, topicId }));
    }
    return [{
      type,
      ...(type === "mcq" ? { blockSize: Math.min(10000, mcqBlockSize) } : {})
    }];
  });

  // Round-robin across the selected modes. Topic-based modes visit every
  // selected topic once per cycle; MCQ reviews pool every selected bank, and
  // unit conversion remains its own topic-independent activity.
  const recipe = [];
  const cycleLength = Math.max(...slotsByMode.map(slots => slots.length));
  for (let index = 0; index < cycleLength; index++) {
    for (const slots of slotsByMode) {
      if (slots[index]) recipe.push(slots[index]);
    }
  }
  return recipe;
}
