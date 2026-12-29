import { createStatePlotPreservationStrategy } from "@core/spatial/spatial_layout.js";
import { createDeclaredComponentView } from "@core/spatial/spatial_component_view.js";
export function createStatePlotSpatialView(options = {}) {
    return createDeclaredComponentView({
        ...options,
        semanticClass: "state-plot",
        validationId: options.validationId ?? "spatial.state-plot.recursive-composition",
        strategy: createStatePlotPreservationStrategy()
    });
}
