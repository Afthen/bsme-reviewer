import {
  normalizeStudySessionSettings,
  saveStudyActivityTypes,
  saveAppMode,
  type StudyPreferenceStorage
} from "@core/study/study_preferences.js";
import { renderStudyActivitySelector } from "@ui/study/study_activity_selector.js";
import { renderStudyLauncherView } from "@ui/study/study_launcher_view.js";
import { renderStudyTopicTags } from "@ui/study/study_topic_tags.js";
import {
  STUDY_ACTIVITY_TYPES,
  isStudyActivityType,
  type StudyActivityType,
  type StudyRecipeEntry
} from "@core/study/study_types.js";
import {
  buildStudyActivityRecipe,
  type BuildStudyActivityRecipeOptions
} from "@core/study/study_activity_recipe.js";
import {
  createStudyPlan,
  materializeStudyQueue,
  createStudySessionState,
  validateStudyPlan,
  validateStudySessionState,
  type StudyPlan,
  type StudySessionState
} from "@core/study/study_session.js";
import {
  createStudyCommandDispatcher,
  type StudyCommandHandlers
} from "@core/study/study_commands.js";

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

const plan: StudyPlan = createStudyPlan({
  sessionId: "study-type-contract",
  topicIds: ["hvac-air-properties"],
  recipe: [{ type: "problem", topicId: "hvac-air-properties" }]
});
const queue = materializeStudyQueue(plan);
const state: StudySessionState = createStudySessionState(plan, queue);
const validPlan: boolean = validateStudyPlan(plan);
const validState: boolean = validateStudySessionState(state);
void [validPlan, validState];

const normalizedSessionSettings = normalizeStudySessionSettings({
  questionCount: 30,
  testTimerSeconds: 1800
});
const preferenceStorage: StudyPreferenceStorage = {
  getItem: () => null,
  setItem: () => {}
};
const savedModes = saveStudyActivityTypes(["problem", "mcq"], preferenceStorage);
const savedAppMode = saveAppMode("mcq", preferenceStorage);
const studyLauncher = (root: HTMLElement) => renderStudyLauncherView(root, {
  selectedActivityTypes: ["problem", "mcq"],
  onStart: request => request.questionQuota
});
const studySelector = (root: HTMLElement) => renderStudyActivitySelector(root, {
  selectedActivityTypes: ["problem"],
  onSelectionChange: selected => selected.length
});
const studyTopicTags = (root: HTMLElement) => renderStudyTopicTags(root, {
  manifest: [{ id: "hvac-air-properties", title: "Air properties" }],
  selectedTopicIds: ["hvac-air-properties"]
});
void [normalizedSessionSettings, savedModes, savedAppMode, studyLauncher, studySelector, studyTopicTags];
