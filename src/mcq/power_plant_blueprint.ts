export type PowerPlantBlueprintSectionId = "power-plant-elements" | "power-plant-design";

export interface PowerPlantBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: PowerPlantBlueprintSectionId;
  readonly itemCount: number;
}

export const POWER_PLANT_BANK_ID = "mcq_power_plant_basics";

export const POWER_PLANT_BLUEPRINT_SUBTOPICS: readonly PowerPlantBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "pp-1-1", parentSectionId: "power-plant-elements", itemCount: 3 }),
  Object.freeze({ id: "pp-1-2", parentSectionId: "power-plant-elements", itemCount: 2 }),
  Object.freeze({ id: "pp-1-3", parentSectionId: "power-plant-elements", itemCount: 2 }),
  Object.freeze({ id: "pp-1-4", parentSectionId: "power-plant-elements", itemCount: 2 }),
  Object.freeze({ id: "pp-1-5", parentSectionId: "power-plant-elements", itemCount: 2 }),
  Object.freeze({ id: "pp-2-1", parentSectionId: "power-plant-design", itemCount: 3 }),
  Object.freeze({ id: "pp-2-2", parentSectionId: "power-plant-design", itemCount: 3 }),
  Object.freeze({ id: "pp-2-3", parentSectionId: "power-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-2-4", parentSectionId: "power-plant-design", itemCount: 3 }),
  Object.freeze({ id: "pp-2-5", parentSectionId: "power-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-2-6", parentSectionId: "power-plant-design", itemCount: 3 }),
  Object.freeze({ id: "pp-2-7", parentSectionId: "power-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-2-8", parentSectionId: "power-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-2-9", parentSectionId: "power-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-2-10", parentSectionId: "power-plant-design", itemCount: 2 }),
]);

export const POWER_PLANT_BLUEPRINT_WEIGHT = POWER_PLANT_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
