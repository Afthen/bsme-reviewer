import { torsionTopic } from "../../src/topics/machine_design/stress/torsion/index.js";

const system = torsionTopic.createSystem({ sys: "SI" });
const appliedTorque: number = system.T_0;
const equationCount: number = torsionTopic.equations.length;
void appliedTorque;
void equationCount;

// @ts-expect-error Unsupported unit-system identifiers must be rejected at compile time.
torsionTopic.createSystem({ sys: "CGS" });
