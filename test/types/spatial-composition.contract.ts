import {
  createSpatialComposition,
  resolveSpatialComposition,
  validateSpatialComposition,
  type SpatialAffineMatrix,
  type SpatialCompositionInput,
  type SpatialResolvedComposition
} from "../../src/core/spatial/spatial_composition.js";

const composition: SpatialCompositionInput = {
  schemaVersion: 1,
  id: "composition-contract",
  definitions: [{
    id: "component",
    domain: { id: "contract.component", representation: "physical-geometry" },
    frame: { dimension: 2, coordinateSystem: "cartesian", unit: "mm", handedness: "right" },
    entities: [{ id: "axis", kind: "axis" }]
  }],
  root: { id: "root", definitionId: "component" }
};
const valid: true = validateSpatialComposition(composition);
const canonical: SpatialCompositionInput = createSpatialComposition(composition);
const resolved: SpatialResolvedComposition = resolveSpatialComposition(canonical);
const matrix: SpatialAffineMatrix | undefined = resolved.instances[0]?.matrix;

export type SpatialCompositionContract = {
  valid: typeof valid;
  canonical: typeof canonical;
  resolved: typeof resolved;
  matrix: typeof matrix;
};
