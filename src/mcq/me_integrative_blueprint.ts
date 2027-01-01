export type MeIntegrativeBlueprintSectionId = "integrative-design";

export interface MeIntegrativeBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: MeIntegrativeBlueprintSectionId;
  readonly itemCount: number;
}

export const ME_INTEGRATIVE_BANK_ID = "mcq_me_integrative_basics";

export const ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS: readonly MeIntegrativeBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "me-integrative-problem-framing", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-cross-domain-analysis", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-alternatives-tradeoff", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-verification-validation", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-assumptions-constraints", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-technical-communication", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-teamwork-project-management", parentSectionId: "integrative-design", itemCount: 10 }),
  Object.freeze({ id: "me-integrative-ethics-professional-practice", parentSectionId: "integrative-design", itemCount: 10 })
]);

export const ME_INTEGRATIVE_BLUEPRINT_WEIGHT = ME_INTEGRATIVE_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
