import { createPhysicalPreservationStrategy } from "@core/spatial/spatial_layout.js";
import { createDeclaredComponentView } from "@core/spatial/spatial_component_view.js";
import type { SpatialComponentViewOptions } from "@core/spatial/spatial_component_view.js";

export function createPhysicalSpatialView(
  options: Partial<SpatialComponentViewOptions> = {}
): Readonly<Record<string, unknown>> {
  return createDeclaredComponentView({
    ...options,
    semanticClass: "physical-geometry",
    validationId: options.validationId ?? "spatial.physical.recursive-composition",
    strategy: createPhysicalPreservationStrategy()
  });
}
