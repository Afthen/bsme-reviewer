import { createPhysicalPreservationStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
import type { SpatialComponentViewOptions } from "./spatial_component_view.js";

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
