import { TORSION_VARS_DB } from "@topics/machine_design/stress/torsion/schema.js";
import { TORSION_EQUATIONS } from "@topics/machine_design/stress/torsion/relations.js";
import { createTorsionSystem } from "@topics/machine_design/stress/torsion/system.js";

interface TorsionTopicDescriptor {
  readonly id: "stress_torsion";
  readonly title: string;
  readonly subject: string;
  readonly category: string;
  readonly noun: string;
  readonly varsDb: typeof TORSION_VARS_DB;
  readonly equations: typeof TORSION_EQUATIONS;
  readonly createSystem: typeof createTorsionSystem;
}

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
