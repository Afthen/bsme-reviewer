import { shaftRigidityTorsionTopic } from "../../src/topics/machine_design/shafting/rigidity_torsion/index.js";

const system = shaftRigidityTorsionTopic.createSystem({ sys: "US", application: "line" });
const twist: number = system.theta_tot;
const reference = shaftRigidityTorsionTopic.applicationReference.short;
void twist;
void reference;

// @ts-expect-error Unsupported unit systems must be rejected.
shaftRigidityTorsionTopic.createSystem({ sys: "CGS" });
// @ts-expect-error Application identifiers are constrained by the reference table.
shaftRigidityTorsionTopic.createSystem({ application: "industrial" });
