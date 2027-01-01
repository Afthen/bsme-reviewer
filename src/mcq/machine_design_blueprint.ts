export type MachineDesignBlueprintSectionId = "kinematics" | "machine-design";

export interface MachineDesignBlueprintSubtopic {
  readonly id: string;
  readonly parentSectionId: MachineDesignBlueprintSectionId;
  readonly itemCount: number;
}

export const MACHINE_DESIGN_BANK_ID = "mcq_machine_design_basics_01";

export const MACHINE_DESIGN_BLUEPRINT_SUBTOPICS: readonly MachineDesignBlueprintSubtopic[] = Object.freeze([
  Object.freeze({ id: "md-1-1", parentSectionId: "kinematics", itemCount: 4 }),
  Object.freeze({ id: "md-1-2", parentSectionId: "kinematics", itemCount: 4 }),
  Object.freeze({ id: "md-1-3", parentSectionId: "kinematics", itemCount: 4 }),
  Object.freeze({ id: "md-2-1", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-2", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-3", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-4", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-5", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-6", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-7", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-8", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-9", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-10", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-11", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-12", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-13", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-14", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-15", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-16", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-17", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-18", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-19", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-20", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-21", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-22", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-23", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-24", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-25", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-26", parentSectionId: "machine-design", itemCount: 3 }),
  Object.freeze({ id: "md-2-27", parentSectionId: "machine-design", itemCount: 3 })
]);

export const MACHINE_DESIGN_BLUEPRINT_WEIGHT = MACHINE_DESIGN_BLUEPRINT_SUBTOPICS.reduce(
  (sum, subtopic) => sum + subtopic.itemCount,
  0
);
