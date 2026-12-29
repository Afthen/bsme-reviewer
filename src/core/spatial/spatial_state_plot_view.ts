import { createStatePlotPreservationStrategy } from "@core/spatial/spatial_layout.js";
import { createDeclaredComponentView } from "@core/spatial/spatial_component_view.js";
import type { SpatialComponentViewOptions } from "@core/spatial/spatial_component_view.js";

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
