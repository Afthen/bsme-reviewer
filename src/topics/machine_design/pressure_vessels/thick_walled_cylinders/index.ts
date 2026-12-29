/**
 * src/topics/machine_design/pressure_vessels/thick_walled_cylinders/index.js
 * Thick-Walled Cylinders & Lamé Theory Topic.
 */

import { THICK_WALLED_CYLINDERS_VARS_DB } from "@topics/machine_design/pressure_vessels/thick_walled_cylinders/schema.js";
import { THICK_WALLED_CYLINDERS_RELATIONS } from "@topics/machine_design/pressure_vessels/thick_walled_cylinders/relations.js";
import { createThickWalledCylindersSystem } from "@topics/machine_design/pressure_vessels/thick_walled_cylinders/system.js";
import { createThickWalledCylinderRecursiveSpatialView } from "@topics/machine_design/pressure_vessels/thick_walled_cylinders/spatial_composition.js";

export const thickWalledCylindersTopic = Object.freeze({
  id: "pv_thick_walled_cylinders",
  title: "Thick-Walled Cylinders & Lamé Theory",
  subject: "Machine Design",
  category: "Pressure Vessels",
  noun: "thick-walled cylinder under internal pressure",
  varsDb: THICK_WALLED_CYLINDERS_VARS_DB,
  equations: THICK_WALLED_CYLINDERS_RELATIONS,
  constraints: Object.freeze(THICK_WALLED_CYLINDERS_RELATIONS.flatMap(relation => relation.constraints || [])),
  createSystem: createThickWalledCylindersSystem,
  createSpatialView: (system: ReturnType<typeof createThickWalledCylindersSystem>) => ({
    ...createThickWalledCylinderRecursiveSpatialView(system),
    title: "Thick-walled cylinder radial section",
    description: "A concentric inner bore and outer wall derived from the canonical Lamé system, with true radial proportions.",
    caption: "Radial cross-section is to scale: r_o = r_i + t. Vessel length and end closures are not represented."
  })
});
