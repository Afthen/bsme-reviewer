export interface SpatialFrame {
  readonly dimension: 2;
  readonly coordinateSystem: "cartesian";
  readonly unit: string;
  readonly handedness?: "right" | "left";
}
export interface SpatialComponent {
  readonly id: string;
  readonly kind?: string;
  readonly domainId?: string;
  readonly visualClass?: string;
  readonly showLabel?: boolean;
  readonly label?: string;
  readonly geometry: Readonly<Record<string, unknown>>;
  readonly ports?: readonly Readonly<Record<string, unknown>>[];
  readonly translation?: Readonly<{ x: number; y: number; unit?: string }>;
  readonly rotationRadians?: number;
  readonly scale?: number;
  readonly reflection?: string;
}
export interface SpatialRelationship {
  readonly id: string;
  readonly kind: string;
  readonly from: string;
  readonly to: string;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialAnnotation {
  readonly id: string;
  readonly [key: string]: unknown;
}
export interface SpatialConnection {
  readonly id: string;
  readonly from: Readonly<Record<string, unknown>>;
  readonly to: Readonly<Record<string, unknown>>;
}
export function createSpatialCompositionFromComponents(options: {
  readonly id: string;
  readonly domainId: string;
  readonly frame: SpatialFrame;
  readonly representation?: string;
  readonly components: readonly SpatialComponent[];
  readonly relationships?: readonly SpatialRelationship[];
  readonly connections?: readonly SpatialConnection[];
  readonly annotations?: readonly SpatialAnnotation[];
}): Readonly<Record<string, unknown>>;
