export interface SpatialLayoutStrategy {
  readonly id: string;
  readonly version: string;
  readonly capabilities: Readonly<{
    operations: readonly string[];
    representationClasses: readonly string[];
    dimensions: readonly number[];
    features: readonly string[];
  }>;
  readonly resolve: (input: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>>;
}
export function createPhysicalPreservationStrategy(): SpatialLayoutStrategy;
export function createDeclaredSchematicStrategy(): SpatialLayoutStrategy;
export function createStatePlotPreservationStrategy(): SpatialLayoutStrategy;
