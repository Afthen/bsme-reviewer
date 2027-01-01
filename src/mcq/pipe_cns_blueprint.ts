export type PipeCnsBlueprintSectionId = "industrial-plant-engineering" | "industrial-plant-design" | "refrigeration-engineering-application" | "air-conditioning";

export interface PipeCnsBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: PipeCnsBlueprintSectionId;
  readonly itemCount: number;
}

export const PIPE_CNS_BANK_ID = "mcq_pipe_cns_blueprint";

export const PIPE_CNS_BLUEPRINT_SUBTOPICS: readonly PipeCnsBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "pp-3-1", parentSectionId: "industrial-plant-engineering", itemCount: 3 }),
  Object.freeze({ id: "pp-3-2", parentSectionId: "industrial-plant-engineering", itemCount: 2 }),
  Object.freeze({ id: "pp-3-3", parentSectionId: "industrial-plant-engineering", itemCount: 2 }),
  Object.freeze({ id: "pp-3-4", parentSectionId: "industrial-plant-engineering", itemCount: 2 }),
  Object.freeze({ id: "pp-3-5", parentSectionId: "industrial-plant-engineering", itemCount: 2 }),
  Object.freeze({ id: "pp-3-6", parentSectionId: "industrial-plant-engineering", itemCount: 2 }),
  Object.freeze({ id: "pp-4-1", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-2", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-3", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-4", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-5", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-6", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-7", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-8", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-9", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-10", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-11", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-4-12", parentSectionId: "industrial-plant-design", itemCount: 2 }),
  Object.freeze({ id: "pp-5-1", parentSectionId: "refrigeration-engineering-application", itemCount: 2 }),
  Object.freeze({ id: "pp-5-2", parentSectionId: "refrigeration-engineering-application", itemCount: 2 }),
  Object.freeze({ id: "pp-5-3", parentSectionId: "refrigeration-engineering-application", itemCount: 2 }),
  Object.freeze({ id: "pp-5-4", parentSectionId: "refrigeration-engineering-application", itemCount: 2 }),
  Object.freeze({ id: "pp-5-5", parentSectionId: "refrigeration-engineering-application", itemCount: 2 }),
  Object.freeze({ id: "pp-6-1", parentSectionId: "air-conditioning", itemCount: 3 }),
  Object.freeze({ id: "pp-6-2", parentSectionId: "air-conditioning", itemCount: 2 }),
  Object.freeze({ id: "pp-6-3", parentSectionId: "air-conditioning", itemCount: 2 }),
  Object.freeze({ id: "pp-6-4", parentSectionId: "air-conditioning", itemCount: 2 }),
  Object.freeze({ id: "pp-6-5", parentSectionId: "air-conditioning", itemCount: 2 }),
  Object.freeze({ id: "pp-6-6", parentSectionId: "air-conditioning", itemCount: 2 }),
  Object.freeze({ id: "pp-6-7", parentSectionId: "air-conditioning", itemCount: 3 }),
  Object.freeze({ id: "pp-6-8", parentSectionId: "air-conditioning", itemCount: 2 }),
]);

export const PIPE_CNS_BLUEPRINT_WEIGHT = PIPE_CNS_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
