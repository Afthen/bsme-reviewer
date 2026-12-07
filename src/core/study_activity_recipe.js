import { STUDY_ACTIVITY_TYPES } from "./study_session.js";

export function buildStudyActivityRecipe(activityTypes, {
  mcqBlockSize = 5,
  topicIds = [],
  mcqBankIds = null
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

  if (mcqBankIds !== null && (!Array.isArray(mcqBankIds) ||
      mcqBankIds.some(id => typeof id !== "string" || !id.trim()) ||
      new Set(mcqBankIds).size !== mcqBankIds.length)) {
    throw new TypeError("Study MCQ scope must contain unique non-empty bank IDs.");
  }

  const topicScope = [...topicIds];
  const bankScope = Array.isArray(mcqBankIds) ? [...mcqBankIds] : null;
  const slotsByMode = activityTypes.map(type => {
    if (["problem", "equation-selection"].includes(type) && topicScope.length > 0) {
      return topicScope.map(topicId => ({ type, topicId }));
    }
    if (type === "mcq" && bankScope !== null) {
      return bankScope.map(bankId => ({ type, bankId, blockSize: Math.min(10000, mcqBlockSize) }));
    }
    return [{
      type,
      ...(type === "mcq" ? { blockSize: Math.min(10000, mcqBlockSize) } : {})
    }];
  });

  // Round-robin across selected modes, topics, and MCQ banks. Every bank
  // is an independent producer lane so exhaustion redistributes fairly.
  const recipe = [];
  const cycleLength = Math.max(...slotsByMode.map(slots => slots.length));
  for (let index = 0; index < cycleLength; index++) {
    for (const slots of slotsByMode) {
      if (slots[index]) recipe.push(slots[index]);
    }
  }
  return recipe;
}
