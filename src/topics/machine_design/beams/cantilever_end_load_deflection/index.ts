import type { RelationSpec } from "@core/knowledge/relation_builder.js";
import type { TopicVariableDefinition } from "@contracts/engineering.js";
import { CANTILEVER_VARS_DB } from "./schema.js";
import { CANTILEVER_RELATIONS } from "./relations.js";
import { createCantileverSystem } from "./system.js";
/**
 * src/topics/machine_design/beams/cantilever_end_load_deflection/index.js
 * Cantilever beam with a transverse end point load, MESL Strength of Materials.
 */
interface CantileverEndLoadDeflectionTopicDefinition {
  readonly id: string;
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly categoryPath: readonly string[];
  readonly noun: string;
  readonly modelClassification: "idealized-teaching-model";
  readonly empiricalValidation: false;
  readonly modelAssumptions: readonly string[];
  readonly varsDb: Readonly<Record<string, TopicVariableDefinition>>;
  readonly equations: readonly RelationSpec[];
  readonly createSystem: typeof createCantileverSystem;
}
export const cantileverEndLoadDeflectionTopic = Object.freeze({
  id: "mesl-som-cantilever-end-load-deflection",
  title: "MESL Strength — Cantilever Beam Deflection under an End Load",
  subject: "Strength of Materials",
  category: "MESL Course",
  categoryPath: Object.freeze(["MESL Course"]),
  noun: "cantilever beam with an end load",
  modelClassification: "idealized-teaching-model",
  empiricalValidation: false,
  modelAssumptions: Object.freeze([
    "The beam is prismatic, linearly elastic, slender, and fixed at one end.",
    "The transverse point load acts at the free end.",
    "Small-deflection theory applies."
  ]),
  varsDb: CANTILEVER_VARS_DB,
  equations: CANTILEVER_RELATIONS,
  createSystem: createCantileverSystem
} satisfies CantileverEndLoadDeflectionTopicDefinition);
