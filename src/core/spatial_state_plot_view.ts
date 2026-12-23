import { createStatePlotPreservationStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
import type { SpatialComponentViewOptions } from "./spatial_physical_view.js";
import type { DeclaredComponentView } from "./spatial_component_view.js";

export function createStatePlotSpatialView(
  options: Partial<SpatialComponentViewOptions> = {}
): DeclaredComponentView {
  return createDeclaredComponentView({
    ...options,
    semanticClass: "state-plot",
    validationId: options.validationId ?? "spatial.state-plot.recursive-composition",
    strategy: createStatePlotPreservationStrategy()
  });
}
