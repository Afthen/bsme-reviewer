import { createStatePlotPreservationStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
export function createStatePlotSpatialView(options = {}) {
    return createDeclaredComponentView({
        ...options,
        semanticClass: "state-plot",
        validationId: options.validationId ?? "spatial.state-plot.recursive-composition",
        strategy: createStatePlotPreservationStrategy()
    });
}
