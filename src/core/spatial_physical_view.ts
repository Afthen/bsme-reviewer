import { createPhysicalPreservationStrategy } from "./spatial_layout.js";
import { createDeclaredComponentView } from "./spatial_component_view.js";
import type { DeclaredComponentView } from "./spatial_component_view.js";

export interface SpatialComponentViewOptions {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly caption?: string;
  readonly representationId?: string;
  readonly semanticClass?: string;
  readonly validationId?: string;
  readonly yDirection?: "up" | "down";
  readonly composition: Readonly<Record<string, unknown>>;
}

export function createPhysicalSpatialView(
  options: Partial<SpatialComponentViewOptions> = {}
): DeclaredComponentView {
  return createDeclaredComponentView({
    ...options,
    semanticClass: "physical-geometry",
    validationId: options.validationId ?? "spatial.physical.recursive-composition",
    strategy: createPhysicalPreservationStrategy()
  });
}
