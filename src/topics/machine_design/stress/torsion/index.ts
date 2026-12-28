import type { TopicDescriptor } from "../../../../../types/topic.js";
import { TORSION_VARS_DB } from "./schema.js";
import { TORSION_EQUATIONS } from "./relations.js";
import { createTorsionSystem } from "./system.js";

interface TorsionTopicDescriptor extends TopicDescriptor<
  ReturnType<typeof createTorsionSystem>,
  Parameters<typeof createTorsionSystem>[0],
  typeof TORSION_EQUATIONS
> {}

export const torsionTopic = Object.freeze({
  id: "stress_torsion",
  title: "Torsion of Circular Members",
  subject: "Machine Design",
  category: "Stress",
  noun: "stepped solid-and-hollow circular torsion assembly",
  varsDb: TORSION_VARS_DB,
  equations: TORSION_EQUATIONS,
  createSystem: createTorsionSystem
}) satisfies TorsionTopicDescriptor;
