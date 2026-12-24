import { isValidSpatialVisualClass } from "./spatial_visual_class.js";
import {
  createSpatialComposition,
  resolveSpatialComposition
} from "./spatial_composition.js";
import type {
  SpatialCompositionInput,
  SpatialEntity,
  SpatialRelationship,
  SpatialResolvedComposition,
  SpatialResolvedInstance
} from "./spatial_composition.js";
import { resolveSpatialLayout } from "./spatial_layout.js";
import type {
  SpatialLayoutResult,
  SpatialLayoutStrategy,
  SpatialProjection
} from "./spatial_layout.js";
import {
  getSpatialGeometryBounds,
  transformSpatialGeometry
} from "./spatial_geometry.js";
import type { SpatialPoint } from "./spatial_geometry.js";

export interface SpatialComponentViewOptions {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly caption?: string;
  readonly representationId?: string;
  readonly semanticClass?: string;
  readonly validationId?: string;
  readonly yDirection?: "up" | "down";
  readonly composition: SpatialCompositionInput;
}

type SpatialRecord = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSpatialComponentEntity(value: unknown): value is SpatialEntity {
  return isRecord(value) && typeof value.id === "string" &&
    typeof value.kind === "string" &&
    (value.data === undefined || isRecord(value.data));
}

function isSpatialComponentRelationship(value: unknown): value is SpatialRelationship {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.kind !== "string") return false;
  const from = value.from, to = value.to;
  return isRecord(from) && typeof from.entityId === "string" &&
    isRecord(to) && typeof to.entityId === "string" &&
    (value.data === undefined || isRecord(value.data));
}

function isSpatialComposition(value: unknown): value is SpatialCompositionInput {
  if (!isRecord(value) || value.schemaVersion !== 1 || typeof value.id !== "string" ||
      !Array.isArray(value.definitions) || !isRecord(value.root) ||
      typeof value.root.definitionId !== "string") return false;
  return value.definitions.every((definition: unknown) => {
    if (!isRecord(definition) || typeof definition.id !== "string") return false;
    if (definition.domain !== undefined && !isRecord(definition.domain)) return false;
    if (definition.frame !== undefined && !isRecord(definition.frame)) return false;
    if (definition.entities !== undefined &&
        (!Array.isArray(definition.entities) || !definition.entities.every(isSpatialComponentEntity))) return false;
    return definition.relationships === undefined ||
      (Array.isArray(definition.relationships) && definition.relationships.every(isSpatialComponentRelationship));
  });
}

function isResolvedInstance(value: unknown): value is SpatialResolvedInstance {
  if (!isRecord(value) || !Array.isArray(value.path) ||
      !value.path.every((part: unknown) => typeof part === "string") ||
      typeof value.definitionId !== "string" || !isRecord(value.parameters) ||
      !Array.isArray(value.matrix) || value.matrix.length !== 6) return false;
  return value.matrix.every((part: unknown) => typeof part === "number" && Number.isFinite(part));
}

function isSpatialResolvedComposition(value: unknown): value is SpatialResolvedComposition {
  return isRecord(value) && typeof value.id === "string" && Array.isArray(value.instances) &&
    value.instances.every(isResolvedInstance);
}

function isSpatialPointArray(value: unknown): value is readonly SpatialPoint[] {
  return Array.isArray(value) && value.every((point: unknown) =>
    isRecord(point) && typeof point.x === "number" && Number.isFinite(point.x) &&
    typeof point.y === "number" && Number.isFinite(point.y)
  );
}

function fail(path: string, message: string): never {
  throw new TypeError("Invalid recursive component view at " + path + ": " + message);
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(item => freeze(item));
    Object.freeze(value);
  }
  return value;
}

function validVisualClass(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (!isValidSpatialVisualClass(value)) fail(path, "visualClass must be one safe CSS class token");
  return value;
}

/**
 * Resolve a recursive component composition into renderer-neutral geometry.
 * Component-local geometry is transformed into the root frame; annotations
 * remain presentation records and never alter domain geometry.
 */
export function createDeclaredComponentView(
  options: Partial<SpatialComponentViewOptions> & Readonly<{ strategy: SpatialLayoutStrategy }>
): Readonly<Record<string, unknown>> {
  const {
    id,
    title,
    description,
    caption = "",
    representationId,
    semanticClass,
    validationId = "spatial.recursive-component-composition",
    yDirection = "up",
    composition: sourceComposition,
    strategy
  } = options;

  if (typeof id !== "string" || !id.trim()) fail("id", "a stable view ID is required");
  if (typeof title !== "string" || !title.trim()) fail("title", "a title is required");
  if (typeof description !== "string" || !description.trim()) fail("description", "an accessible description is required");
  if (typeof semanticClass !== "string" || !semanticClass.trim()) fail("semanticClass", "a representation class is required");
  if (!strategy || typeof strategy.resolve !== "function") fail("strategy", "a capability-selected layout strategy is required");
  if (yDirection !== "up" && yDirection !== "down") fail("yDirection", "coordinate direction must be up or down");
  if (!sourceComposition || typeof sourceComposition !== "object") fail("composition", "a recursive composition is required");
  const resolvedRepresentationId = representationId ?? id;
  if (typeof resolvedRepresentationId !== "string" || !resolvedRepresentationId.trim()) {
    fail("representationId", "a stable representation ID is required");
  }

  const compositionCandidate: unknown = createSpatialComposition(sourceComposition);
  if (!isSpatialComposition(compositionCandidate)) fail("composition", "composition validation returned an invalid structure");
  const composition = compositionCandidate;
  const resolvedCandidate: unknown = resolveSpatialComposition(composition);
  if (!isSpatialResolvedComposition(resolvedCandidate)) {
    fail("composition.instances", "composition resolution returned invalid instances");
  }
  const resolved = resolvedCandidate;
  const definitions = new Map(composition.definitions.map(definition => [definition.id, definition]));
  const root = definitions.get(composition.root.definitionId);
  if (!root) fail("composition.root", "root component definition does not resolve");
  if (root.domain?.representation !== semanticClass) {
    fail("composition.root.domain.representation", "expected [" + semanticClass + "], received [" + root.domain?.representation + "]");
  }
  const frame = root.frame;
  if (!frame || frame.dimension !== 2 || frame.coordinateSystem !== "cartesian" ||
      typeof frame.unit !== "string" || !frame.unit.trim()) {
    fail("composition.root.frame", "views require an explicit Cartesian 2D frame and coordinate unit");
  }

  const nodes = resolved.instances
    .filter(instance => instance.path.length > 1)
    .map(instance => {
      const instanceId = instance.path.slice(1).join("/");
      const definition = definitions.get(instance.definitionId);
      const body = definition?.entities?.find(entity => entity.id === "body");
      if (!body) fail("components." + instanceId, "every component requires one body geometry entity");
      const geometry = transformSpatialGeometry(
        body.data?.geometry,
        instance.matrix,
        "components." + instanceId + ".geometry"
      );
      const bounds = getSpatialGeometryBounds(geometry, "components." + instanceId + ".bounds");
      const label = instance.parameters.label;
      const showLabel = instance.parameters.showLabel;
      const visualClass = validVisualClass(body.data?.visualClass, "components." + instanceId + ".visualClass");
      if (label !== undefined && (typeof label !== "string" || !label.trim())) {
        fail("components." + instanceId + ".label", "component labels must be non-empty text");
      }
      if (showLabel !== undefined && typeof showLabel !== "boolean") {
        fail("components." + instanceId + ".showLabel", "showLabel must be boolean");
      }
      return {
        id: instanceId,
        geometry,
        bounds,
        ...(label !== undefined ? { label } : {}),
        ...(showLabel === false ? { showLabel: false } : {}),
        ...(visualClass !== undefined ? { visualClass } : {})
      };
    })
    .sort((left, right) => left.id.localeCompare(right.id));

  const annotations: readonly SpatialRecord[] = (root.entities ?? []).flatMap(entity => {
    const annotation = entity.data?.annotation;
    return isRecord(annotation) ? [annotation] : [];
  });
  const anchorToComponent = new Map<string, string>();
  for (const entity of root.entities ?? []) {
    if (entity.kind !== "physical-component-anchor") continue;
    const instanceId = entity.data?.instanceId;
    if (typeof instanceId === "string") anchorToComponent.set(entity.id, instanceId);
  }
  const edges = semanticClass === "schematic-topology"
    ? (root.relationships ?? []).map((relationship, index) => {
        const from = anchorToComponent.get(relationship.from.entityId);
        const to = anchorToComponent.get(relationship.to.entityId);
        if (!from || !to) {
          fail("composition.root.relationships[" + index + "]", "schematic relationships must resolve to component anchors");
        }
        const data = relationship.data ?? {};
        const route = data.route;
        if (!isSpatialPointArray(route) || route.length < 2) {
          fail("composition.root.relationships[" + index + "].data.route", "schematic relationships require at least two finite root-frame route points");
        }
        if (data.directed !== undefined && typeof data.directed !== "boolean") {
          fail("composition.root.relationships[" + index + "].data.directed", "directed must be boolean when supplied");
        }
        const visualClass = validVisualClass(data.visualClass, "composition.root.relationships[" + index + "].data.visualClass");
        if (data.label !== undefined && (typeof data.label !== "string" || !data.label.trim())) {
          fail("composition.root.relationships[" + index + "].data.label", "edge labels must be non-empty text");
        }
        return {
          id: relationship.id,
          from,
          to,
          directed: data.directed ?? true,
          route: route.map(point => ({ x: point.x, y: point.y })),
          ...(data.label !== undefined ? { label: data.label } : {}),
          ...(visualClass !== undefined ? { visualClass } : {})
        };
      })
    : [];
  const projection: SpatialProjection = freeze({
    schemaVersion: 1,
    id: id + "-projection",
    validation: { status: "valid", validatorId: validationId, version: "1" },
    representation: { id: resolvedRepresentationId, semanticClass },
    frame: {
      dimension: frame.dimension,
      coordinateSystem: frame.coordinateSystem,
      unit: frame.unit,
      handedness: frame.handedness,
      yDirection
    },
    nodes,
    edges,
    annotations
  });
  const requiredFeatures = semanticClass === "schematic-topology" ? ["routes-every-edge"] : [];
  const layout: SpatialLayoutResult = resolveSpatialLayout(projection, {
    strategies: [strategy],
    requiredFeatures
  });
  return freeze({
    composition,
    projection,
    layout,
    title,
    description,
    caption,
    nodeLabels: Object.fromEntries(nodes.filter(node => node.label).map(node => [node.id, node.label]))
  });
}
