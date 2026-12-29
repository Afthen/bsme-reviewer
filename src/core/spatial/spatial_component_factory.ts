import { isValidSpatialVisualClass } from "@core/spatial/spatial_visual_class.js";

/**
 * Build a recursive spatial composition from semantic physical components.
 * Geometry stays in component-local coordinates; relationships and typed
 * connections remain explicit at the composition root.
 */
export interface SpatialFrame {
  readonly dimension: number;
  readonly coordinateSystem: string;
  readonly unit: string;
  readonly [key: string]: unknown;
}
export interface SpatialTranslation {
  readonly x: number;
  readonly y: number;
  readonly unit?: string;
  readonly [key: string]: unknown;
}
export interface SpatialComponentInput {
  readonly id: string;
  readonly domainId?: string;
  readonly kind?: string;
  readonly geometry: Readonly<Record<string, unknown>>;
  readonly visualClass?: string;
  readonly ports?: readonly unknown[];
  readonly label?: string;
  readonly showLabel?: boolean;
  readonly translation?: SpatialTranslation;
  readonly rotationRadians?: number;
  readonly scale?: number;
  readonly reflection?: string;
}
export interface SpatialRelationshipInput {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: string;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialConnectionInput {
  readonly id: string;
  readonly from: Readonly<Record<string, unknown>>;
  readonly to: Readonly<Record<string, unknown>>;
}
export interface SpatialAnnotationInput extends Readonly<Record<string, unknown>> {
  readonly id: string;
}
export interface SpatialCompositionFactoryInput {
  readonly id?: string;
  readonly domainId?: string;
  readonly frame?: SpatialFrame;
  readonly representation?: string;
  readonly components?: readonly SpatialComponentInput[];
  readonly relationships?: readonly SpatialRelationshipInput[];
  readonly connections?: readonly SpatialConnectionInput[];
  readonly annotations?: readonly SpatialAnnotationInput[];
}

/**
 * Build a validated, renderer-neutral recursive spatial composition.
 * Validation intentionally remains at this boundary so malformed external
 * inputs fail before they can enter the spatial composition engine.
 */
export function createSpatialCompositionFromComponents({
  id,
  domainId,
  frame,
  representation = "physical-geometry",
  components,
  relationships = [],
  connections = [],
  annotations = []
}: SpatialCompositionFactoryInput = {}) {
  if (typeof id !== "string" || !id.trim()) throw new TypeError("Spatial composition factory requires a stable ID.");
  if (typeof domainId !== "string" || !domainId.trim()) throw new TypeError("Spatial composition factory requires a domain ID.");
  if (typeof representation !== "string" || !representation.trim()) throw new TypeError("Spatial composition factory requires a representation class.");
  if (!frame || frame.dimension !== 2 || frame.coordinateSystem !== "cartesian" ||
      typeof frame.unit !== "string" || !frame.unit.trim()) {
    throw new TypeError("Spatial composition factory requires an explicit Cartesian 2D frame.");
  }
  if (!Array.isArray(components) || components.length === 0) {
    throw new TypeError("Spatial composition factory requires at least one component.");
  }
  if (!Array.isArray(relationships) || !Array.isArray(connections) || !Array.isArray(annotations)) {
    throw new TypeError("Spatial composition relationships, connections, and annotations must be arrays.");
  }

  const ids = new Set<string>();
  for (const component of components) {
    if (!component || typeof component.id !== "string" || !component.id.trim() || ids.has(component.id)) {
      throw new TypeError("Spatial components require unique, non-empty IDs.");
    }
    ids.add(component.id);
    if (!component.geometry || typeof component.geometry !== "object" || Array.isArray(component.geometry)) {
      throw new TypeError(`Spatial component [${component.id}] requires a geometry object.`);
    }
    if (component.visualClass !== undefined && !isValidSpatialVisualClass(component.visualClass)) {
      throw new TypeError(`Spatial component [${component.id}] visualClass must be one safe CSS class token.`);
    }
    if (component.ports !== undefined && !Array.isArray(component.ports)) {
      throw new TypeError(`Spatial component [${component.id}] ports must be an array.`);
    }
  }
  for (const relationship of relationships) {
    if (!ids.has(relationship.from) || !ids.has(relationship.to)) {
      throw new TypeError(`Spatial relationship [${relationship.id}] references an unknown component.`);
    }
  }

  const definitions: Array<Record<string, unknown>> = components.map(component => ({
    id: `definition-${component.id}`,
    domain: {
      id: component.domainId || `${domainId}.${component.kind || component.id}`,
      representation
    },
    frame,
    parameters: [
      { id: "label", type: "string", required: false },
      { id: "showLabel", type: "boolean", required: false }
    ],
    entities: [{
      id: "body",
      kind: component.kind || "physical-geometry-primitive",
      data: { geometry: component.geometry, ...(component.visualClass ? { visualClass: component.visualClass } : {}) }
    }],
    ports: component.ports ?? [],
    constraints: [],
    relationships: [],
    instances: [],
    connections: [],
    exposes: []
  }));

  const rootDefinition = {
    id: "diagram-root",
    domain: { id: `${domainId}.diagram`, representation },
    frame,
    parameters: [],
    entities: [
      ...components.map(component => ({
        id: `anchor-${component.id}`,
        kind: "physical-component-anchor",
        data: { instanceId: component.id }
      })),
      ...annotations.map(annotation => ({
        id: `annotation-${annotation.id}`,
        kind: "physical-diagram-annotation",
        data: { annotation }
      }))
    ],
    relationships: relationships.map(relationship => ({
      id: relationship.id,
      kind: relationship.kind,
      from: { entityId: `anchor-${relationship.from}` },
      to: { entityId: `anchor-${relationship.to}` },
      data: relationship.data ?? {}
    })),
    instances: components.map(component => {
      const parameters: Record<string, { literal: unknown }> = {};
      if (component.label !== undefined) parameters.label = { literal: component.label };
      if (component.showLabel !== undefined) parameters.showLabel = { literal: component.showLabel };
      const translation = component.translation ?? { x: 0, y: 0, unit: frame.unit };
      return {
        id: component.id,
        definitionId: `definition-${component.id}`,
        parameters,
        transform: {
          translation: { ...translation, unit: translation.unit ?? frame.unit },
          rotationRadians: component.rotationRadians ?? 0,
          scale: component.scale ?? 1,
          reflection: component.reflection ?? "none"
        }
      };
    }),
    connections: connections.map(connection => ({
      id: connection.id,
      from: { ...connection.from },
      to: { ...connection.to }
    })),
    exposes: []
  };
  definitions.push(rootDefinition);
  return {
    schemaVersion: 1,
    id,
    definitions,
    root: { id: "root", definitionId: "diagram-root", parameters: {} }
  };
}
