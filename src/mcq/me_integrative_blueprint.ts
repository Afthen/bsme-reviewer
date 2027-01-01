export type MeIntegrativeBlueprintSectionId = "integrative-design";

export interface MeIntegrativeBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: MeIntegrativeBlueprintSectionId;
  readonly itemCount: number;
}

export const ME_INTEGRATIVE_BANK_ID = "mcq_me_integrative_basics";

export const ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS: readonly MeIntegrativeBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "me-integrative-basics", parentSectionId: "integrative-design", itemCount: 3 })
]);

export const ME_INTEGRATIVE_BLUEPRINT_WEIGHT = ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
