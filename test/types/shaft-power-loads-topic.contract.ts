import { shaftPowerLoadsTopic } from "../../src/topics/machine_design/shafting/power_and_loads/index.js";

const system = shaftPowerLoadsTopic.createSystem({ sys: "US" });
const verticalReaction: number = system.R_Av;
const equations = shaftPowerLoadsTopic.equations;
void verticalReaction;
void equations;

// @ts-expect-error Unsupported unit modes must be rejected at compile time.
shaftPowerLoadsTopic.createSystem({ sys: "CGS" });
