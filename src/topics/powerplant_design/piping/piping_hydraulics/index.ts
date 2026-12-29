import { PIPING_HYDRAULICS_VARS_DB } from "@topics/powerplant_design/piping/piping_hydraulics/schema.js";
import { PIPING_HYDRAULICS_RELATIONS } from "@topics/powerplant_design/piping/piping_hydraulics/relations.js";
import { createPipingHydraulicsSystem } from "@topics/powerplant_design/piping/piping_hydraulics/system.js";
import type { TopicDescriptor } from "@contracts/topic.js";
export const pipingHydraulicsTopic=Object.freeze({
 id:"powerplant_design_piping_hydraulics",title:"Power Plant Piping Hydraulics",subject:"Powerplant Design",
 category:"Piping",categoryPath:Object.freeze(["Piping"]),
 noun:"pressurized water distribution line supplying a power-plant auxiliary system",
 modelClassification:"empirical-correlation-model",empiricalValidation:false,
 sources:Object.freeze(["Crane Co. (2018). Flow of Fluids Through Valves, Fittings, and Pipe (Technical Paper No. 410).","White, F. M. (2016). Fluid Mechanics (8th ed.). McGraw-Hill Education."]),
 modelAssumptions:Object.freeze([
  "Water properties are held at rho = 998.2 kg/m^3 and mu = 0.001002 Pa*s, representative of liquid water near 20°C.",
  "The Darcy friction factor uses the explicit Swamee-Jain turbulent-flow approximation for commercial steel roughness.",
  "The flow is steady, incompressible and fully developed; pipe diameter is constant and elevation change is excluded.",
  "Minor losses are represented by one combined K value; pump input power is hydraulic duty divided by pump efficiency."
 ]),
 varsDb:PIPING_HYDRAULICS_VARS_DB,equations:PIPING_HYDRAULICS_RELATIONS,createSystem:createPipingHydraulicsSystem
} satisfies TopicDescriptor<ReturnType<typeof createPipingHydraulicsSystem>>);
