export type BoshBlueprintSectionId = "bosh-safety";

export interface BoshBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: BoshBlueprintSectionId;
  readonly itemCount: number;
}

export const BOSH_BANK_ID = "mcq_basic_occupational_safety_health";

export const BOSH_BLUEPRINT_SUBTOPICS: readonly BoshBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "bosh-osh-law-dole-standards", parentSectionId: "bosh-safety", itemCount: 10 }),
  Object.freeze({ id: "bosh-hazard-identification-risk-assessment", parentSectionId: "bosh-safety", itemCount: 10 }),
  Object.freeze({ id: "bosh-personal-protective-equipment", parentSectionId: "bosh-safety", itemCount: 10 }),
  Object.freeze({ id: "bosh-fire-safety", parentSectionId: "bosh-safety", itemCount: 10 }),
  Object.freeze({ id: "bosh-electrical-machine-safety", parentSectionId: "bosh-safety", itemCount: 10 }),
  Object.freeze({ id: "bosh-ergonomics-first-aid", parentSectionId: "bosh-safety", itemCount: 10 })
]);

export const BOSH_BLUEPRINT_WEIGHT = BOSH_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
