export type IndustrialPlantBlueprintSectionId = "industrial-plant-engineering";

export interface IndustrialPlantBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: IndustrialPlantBlueprintSectionId;
  readonly itemCount: number;
}

export const INDUSTRIAL_PLANT_BANK_ID = "mcq_industrial_plant_engineering";

export const INDUSTRIAL_PLANT_BLUEPRINT_SUBTOPICS: readonly IndustrialPlantBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "industrial-plant-energy-sources-layout", parentSectionId: "industrial-plant-engineering", itemCount: 10 }),
  Object.freeze({ id: "industrial-plant-boilers-steam", parentSectionId: "industrial-plant-engineering", itemCount: 10 }),
  Object.freeze({ id: "industrial-plant-pumps-fans-compressors", parentSectionId: "industrial-plant-engineering", itemCount: 10 }),
  Object.freeze({ id: "industrial-plant-refrigeration-hvac", parentSectionId: "industrial-plant-engineering", itemCount: 10 }),
  Object.freeze({ id: "industrial-plant-electrical-instrumentation", parentSectionId: "industrial-plant-engineering", itemCount: 10 })
]);

export const INDUSTRIAL_PLANT_BLUEPRINT_WEIGHT = INDUSTRIAL_PLANT_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
