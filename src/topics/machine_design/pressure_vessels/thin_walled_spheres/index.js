/**
 * src/topics/machine_design/pressure_vessels/thin_walled_spheres/index.js
 * Thin-Walled Spherical Pressure Vessels Topic.
 */
import { THIN_WALLED_SPHERES_VARS_DB } from "@topics/machine_design/pressure_vessels/thin_walled_spheres/schema.js";
import { THIN_WALLED_SPHERES_RELATIONS } from "@topics/machine_design/pressure_vessels/thin_walled_spheres/relations.js";
import { createThinWalledSpheresSystem } from "@topics/machine_design/pressure_vessels/thin_walled_spheres/system.js";
export const thinWalledSpheresTopic = Object.freeze({
    id: "pv_thin_walled_spheres",
    title: "Thin-Walled Spherical Vessels",
    subject: "Machine Design",
    category: "Pressure Vessels",
    noun: "thin-walled spherical pressure vessel",
    varsDb: THIN_WALLED_SPHERES_VARS_DB,
    equations: THIN_WALLED_SPHERES_RELATIONS,
    // Conservative educational membrane-theory applicability: t/r_i < 0.1 (r_i/t > 10).
    // This is not a pressure-vessel code-design acceptance criterion.
    constraints: [{ left: "t", operator: "<", rightVariable: "r_i", rightFactor: 0.1 }],
    createSystem: createThinWalledSpheresSystem
});
