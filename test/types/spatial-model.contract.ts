import { createSpatialModel, solveSpatialModel, validateSpatialModel } from "../../src/core/spatial/spatial_model.js";
import type { SpatialConstraint, SpatialModel } from "../../src/core/spatial/spatial_model.js";

const model: SpatialModel = {
  id: "right-triangle",
  coordinateSystem: { axis: "cartesian", unit: "m", yDirection: "up" },
  entities: [
    { type: "point", id: "a", x: 0, y: 0 },
    { type: "point", id: "b", x: 3, y: 0 },
    { type: "point", id: "c", x: 3, y: 4 },
    { type: "segment", id: "ab", from: "a", to: "b" }
  ],
  constraints: [{ type: "horizontal", a: "a", b: "b" }]
};
const constraint: SpatialConstraint = { type: "distance", a: "a", b: "b", value: 3 };
const valid: true = validateSpatialModel(model);
const frozen = createSpatialModel(model);
const solved = solveSpatialModel(model);
void constraint; void valid; void frozen; void solved;

// @ts-expect-error A spatial circle requires a center point and positive radius.
createSpatialModel({ ...model, entities: [{ type: "circle", id: "bad", radius: 2 }] });

// @ts-expect-error Unsupported constraints are rejected by the typed model contract.
const invalidConstraint: SpatialConstraint = { type: "guess", a: "a", b: "b" };
void invalidConstraint;
