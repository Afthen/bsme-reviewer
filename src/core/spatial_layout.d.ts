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
export function createHierarchicalDagStrategy(): SpatialLayoutStrategy;
export interface SpatialProjectionNode {
  readonly id: string;
  readonly label?: string;
  readonly geometry?: Readonly<Record<string, unknown>>;
  readonly bounds?: Readonly<{ x: number; y: number; width: number; height: number }>;
  readonly size?: Readonly<{ width: number; height: number }>;
}
export interface SpatialProjection {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly validation: Readonly<{ status: "valid"; validatorId: string; version: string }>;
  readonly representation: Readonly<{ id: string; semanticClass: string }>;
  readonly frame: Readonly<{ dimension: 2; coordinateSystem: "cartesian"; unit: string; yDirection: "up" | "down" }>;
  readonly nodes: readonly SpatialProjectionNode[];
  readonly edges: readonly Readonly<Record<string, unknown>>[];
  readonly annotations?: readonly Readonly<Record<string, unknown>>[];
}
export interface SpatialLayoutResult {
  readonly strategy: SpatialLayoutStrategy;
  readonly [key: string]: unknown;
}
export function resolveSpatialLayout(
  projection: SpatialProjection,
  options: Readonly<{ strategies: readonly SpatialLayoutStrategy[]; strategyId?: string; requiredFeatures?: readonly string[]; configuration?: Readonly<Record<string, unknown>> }>
): SpatialLayoutResult;
