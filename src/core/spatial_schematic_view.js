import { createDeclaredSchematicStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
export function createDeclaredSchematicSpatialView(options = {}) {
    return createDeclaredComponentView({
        ...options,
        semanticClass: "schematic-topology",
        validationId: options.validationId ?? "spatial.schematic.declared-composition",
        yDirection: "down",
        strategy: createDeclaredSchematicStrategy()
    });
}
