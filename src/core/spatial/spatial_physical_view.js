import { createPhysicalPreservationStrategy } from "@core/spatial/spatial_layout.js";
import { createDeclaredComponentView } from "@core/spatial/spatial_component_view.js";
export function createPhysicalSpatialView(options = {}) {
    return createDeclaredComponentView({
        ...options,
        semanticClass: "physical-geometry",
        validationId: options.validationId ?? "spatial.physical.recursive-composition",
        strategy: createPhysicalPreservationStrategy()
    });
}
