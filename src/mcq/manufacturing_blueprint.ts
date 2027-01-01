export type ManufacturingBlueprintSectionId = "manufacturing-machining";

export interface ManufacturingBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: ManufacturingBlueprintSectionId;
  readonly itemCount: number;
}

export const MANUFACTURING_BANK_ID = "mcq_manufacturing_machining_parameters";

export const MANUFACTURING_BLUEPRINT_SUBTOPICS: readonly ManufacturingBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "manufacturing-machining-parameters", parentSectionId: "manufacturing-machining", itemCount: 3 })
]);

export const MANUFACTURING_BLUEPRINT_WEIGHT = MANUFACTURING_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
