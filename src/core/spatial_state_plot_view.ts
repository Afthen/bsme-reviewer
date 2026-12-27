import { createStatePlotPreservationStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
import type { SpatialComponentViewOptions } from "./spatial_component_view.js";

export function createStatePlotSpatialView(
  options: Partial<SpatialComponentViewOptions> = {}
): Readonly<Record<string, unknown>> {
  return createDeclaredComponentView({
    ...options,
    semanticClass: "state-plot",
    validationId: options.validationId ?? "spatial.state-plot.recursive-composition",
    strategy: createStatePlotPreservationStrategy()
  });
}
