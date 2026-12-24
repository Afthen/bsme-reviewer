export interface SpatialFrame {
  readonly dimension: 2;
  readonly coordinateSystem: "cartesian";
  readonly unit: string;
  readonly handedness: "right" | "left";
}
export interface SpatialQuantity {
  readonly value: number;
  readonly unit: string;
}
export interface SpatialParameterDefinition {
  readonly id: string;
  readonly type: string;
  readonly unit?: string;
  readonly required?: boolean;
}
export interface SpatialPort {
  readonly id: string;
  readonly typeId: string;
  readonly direction: "in" | "out" | "inout";
  readonly cardinality: Readonly<{ min: number; max: number | null }>;
  readonly attachment: Readonly<Record<string, unknown>>;
}
export interface SpatialEntity {
  readonly id: string;
  readonly kind: string;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialParameterBinding {
  readonly literal?: unknown;
  readonly parameter?: string;
}
export interface SpatialInstance {
  readonly id: string;
  readonly definitionId: string;
  readonly parameters?: Readonly<Record<string, SpatialParameterBinding>>;
  readonly transform?: Readonly<Record<string, unknown>>;
}
export interface SpatialRelationship {
  readonly id: string;
  readonly kind: string;
  readonly from: Readonly<{ entityId: string }>;
  readonly to: Readonly<{ entityId: string }>;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialConnection {
  readonly id: string;
  readonly from: Readonly<{ instanceId: string; portId: string }>;
  readonly to: Readonly<{ instanceId: string; portId: string }>;
}
export interface SpatialDefinition {
  readonly id: string;
  readonly domain?: Readonly<{ id?: string; representation?: string }>;
  readonly frame?: SpatialFrame;
  readonly parameters?: readonly SpatialParameterDefinition[];
  readonly entities?: readonly SpatialEntity[];
  readonly ports?: readonly SpatialPort[];
  readonly relationships?: readonly SpatialRelationship[];
  readonly instances?: readonly SpatialInstance[];
  readonly connections?: readonly SpatialConnection[];
  readonly exposes?: readonly Readonly<Record<string, unknown>>[];
}
export interface SpatialCompositionInput {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly definitions: readonly SpatialDefinition[];
  readonly root: Readonly<{
    id: string;
    definitionId: string;
    parameters?: Readonly<Record<string, unknown>>;
  }>;
}
export type SpatialAffineMatrix = readonly [number, number, number, number, number, number];
export interface SpatialResolvedInstance {
  readonly path: readonly string[];
  readonly definitionId: string;
  readonly parameters: Readonly<Record<string, unknown>>;
  readonly matrix: SpatialAffineMatrix;
}
export interface SpatialResolvedComposition {
  readonly id: string;
  readonly instances: readonly SpatialResolvedInstance[];
}
export class SpatialCompositionError extends TypeError {
  readonly code: string;
  readonly path: string;
}
export function validateSpatialComposition(input: SpatialCompositionInput): true;
export function createSpatialComposition(input: SpatialCompositionInput): SpatialCompositionInput;
export function resolveSpatialComposition(input: SpatialCompositionInput): SpatialResolvedComposition;
