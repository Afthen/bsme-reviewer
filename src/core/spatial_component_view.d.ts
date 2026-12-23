import type { SpatialLayoutStrategy } from "./spatial_layout.js";
import type { SpatialComponentViewOptions } from "./spatial_physical_view.js";
export function createDeclaredComponentView(
  options: Partial<SpatialComponentViewOptions> & Readonly<{ strategy: SpatialLayoutStrategy }>
): Readonly<Record<string, unknown>>;
