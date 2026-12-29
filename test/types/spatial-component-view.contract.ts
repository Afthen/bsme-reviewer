import { createDeclaredComponentView } from "../../src/core/spatial/spatial_component_view.js";
import { createPhysicalPreservationStrategy } from "../../src/core/spatial/spatial_layout.js";
import type { SpatialComponentViewOptions } from "../../src/core/spatial/spatial_component_view.js";

const options: Partial<SpatialComponentViewOptions> = {
  id: "physical-view",
  title: "Physical view",
  description: "A typed renderer-neutral physical view contract.",
  semanticClass: "physical-geometry"
};
const strategy = createPhysicalPreservationStrategy();
void options;
void strategy;

// @ts-expect-error Spatial view creation requires a selected layout strategy.
createDeclaredComponentView(options);
