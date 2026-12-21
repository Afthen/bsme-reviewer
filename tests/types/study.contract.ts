import {
  STUDY_ACTIVITY_TYPES,
  isStudyActivityType,
  type StudyActivityType,
  type StudyRecipeEntry
} from "../../src/core/study_types.js";
import {
  buildStudyActivityRecipe,
  type BuildStudyActivityRecipeOptions
} from "../../src/core/study_activity_recipe.js";
import {
  createStudyCommandDispatcher,
  type StudyCommandHandlers
} from "../../src/core/study_commands.js";

const activity: StudyActivityType = "equation-selection";
const recipeEntry: StudyRecipeEntry = { type: activity, topicId: "hvac-air-properties" };
const recipeOptions: BuildStudyActivityRecipeOptions = {
  topicIds: ["hvac-air-properties"],
  mcqBankIds: ["machine-design"],
  mcqBlockSize: 5
};
const recipe = buildStudyActivityRecipe(["problem", "mcq"], recipeOptions);
const handlers: StudyCommandHandlers = {
  start: payload => payload,
  answer: payload => payload
};
const dispatcher = createStudyCommandDispatcher(handlers);
const recognized: boolean = dispatcher.supports("start");
const validType: boolean = isStudyActivityType(STUDY_ACTIVITY_TYPES[0]);

void [recipeEntry, recipe, recognized, validType];
