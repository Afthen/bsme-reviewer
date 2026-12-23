import { isValidSpatialVisualClass } from "./spatial_visual_class.js";
import type { SpatialBounds, SpatialGeometry, SpatialPoint } from "./spatial_geometry.js";
export interface SpatialComponentViewOptions {
  readonly id?: string; readonly title?: string; readonly description?: string;
  readonly caption?: string; readonly representationId?: string; readonly semanticClass?: string;
  readonly validationId?: string; readonly yDirection?: "up" | "down";
  readonly composition?: unknown; readonly strategy?: unknown;
}
interface SpatialComponentEntity { readonly id: string; readonly kind?: string; readonly data?: Readonly<Record<string, unknown>>; }
interface SpatialComponentRelationship {
  readonly id: string; readonly from?: Readonly<Record<string, unknown>>;
  readonly to?: Readonly<Record<string, unknown>>; readonly data?: Readonly<Record<string, unknown>>;
}
interface SpatialComponentDefinition {
  readonly id: string; readonly domain?: Readonly<Record<string, unknown>>;
  readonly frame?: Readonly<Record<string, unknown>>;
  readonly entities?: readonly SpatialComponentEntity[];
  readonly relationships?: readonly SpatialComponentRelationship[];
}
interface SpatialComposition { readonly definitions: readonly SpatialComponentDefinition[]; readonly root: { readonly definitionId: string }; }
interface SpatialResolvedInstance {
  readonly path: readonly string[]; readonly definitionId: string; readonly matrix: unknown;
  readonly parameters?: Readonly<Record<string, unknown>>;
}
interface SpatialResolvedComposition { readonly instances: readonly SpatialResolvedInstance[]; }
interface SpatialComponentNode {
  readonly id: string; readonly geometry: SpatialGeometry; readonly bounds: SpatialBounds;
  readonly label?: string; readonly showLabel?: false; readonly visualClass?: string;
}
interface SpatialComponentEdge {
  readonly id: string; readonly from: string; readonly to: string; readonly directed: boolean;
  readonly route: readonly SpatialPoint[]; readonly label?: string; readonly visualClass?: string;
}
interface SpatialProjection {
  readonly schemaVersion: 1; readonly id: string;
  readonly validation: { readonly status: "valid"; readonly validatorId: string; readonly version: "1" };
  readonly representation: { readonly id: string; readonly semanticClass: string };
  readonly frame: { readonly dimension: 2; readonly coordinateSystem: "cartesian"; readonly unit: string;
    readonly handedness: string; readonly yDirection: "up" | "down" };
  readonly nodes: readonly SpatialComponentNode[]; readonly edges: readonly SpatialComponentEdge[];
  readonly annotations: readonly unknown[];
}
export interface DeclaredComponentView {
  readonly [key: string]: unknown; readonly composition: SpatialComposition;
  readonly projection: SpatialProjection; readonly layout: unknown; readonly title: string;
  readonly description: string; readonly caption: string; readonly nodeLabels: Readonly<Record<string, string>>;
}

import {
  createSpatialComposition,
  resolveSpatialComposition
} from "./spatial_composition.js";
import { resolveSpatialLayout } from "./spatial_layout.js";
import {
  getSpatialGeometryBounds,
  transformSpatialGeometry
} from "./spatial_geometry.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSpatialComponentEntity(value: unknown): value is SpatialComponentEntity {
  return isRecord(value) && typeof value.id === "string" &&
    (value.kind === undefined || typeof value.kind === "string") &&
    (value.data === undefined || isRecord(value.data));
}
function isSpatialComponentRelationship(value: unknown): value is SpatialComponentRelationship {
  return isRecord(value) && typeof value.id === "string" &&
    (value.from === undefined || isRecord(value.from)) &&
    (value.to === undefined || isRecord(value.to)) &&
    (value.data === undefined || isRecord(value.data));
}
function isSpatialComposition(value: unknown): value is SpatialComposition {
  if (!isRecord(value) || !Array.isArray(value.definitions) || !isRecord(value.root) ||
      typeof value.root.definitionId !== "string") return false;
  return value.definitions.every(definition =>
    isRecord(definition) && typeof definition.id === "string" &&
    (definition.domain === undefined || isRecord(definition.domain)) &&
    (definition.frame === undefined || isRecord(definition.frame)) &&
    (definition.entities === undefined ||
      (Array.isArray(definition.entities) && definition.entities.every(isSpatialComponentEntity))) &&
    (definition.relationships === undefined ||
      (Array.isArray(definition.relationships) && definition.relationships.every(isSpatialComponentRelationship)))
  );
}
function isResolvedInstance(value: unknown): value is SpatialResolvedInstance {
  return isRecord(value) && Array.isArray(value.path) &&
    value.path.every(part => typeof part === "string") &&
    typeof value.definitionId === "string" &&
    (value.parameters === undefined || isRecord(value.parameters));
}
function isSpatialResolvedComposition(value: unknown): value is SpatialResolvedComposition {
  return isRecord(value) && Array.isArray(value.instances) &&
    value.instances.every(isResolvedInstance);
}
function isSpatialPointArray(value: unknown): value is SpatialPoint[] {
  return Array.isArray(value) && value.every(point =>
    isRecord(point) && typeof point.x === "number" && typeof point.y === "number" &&
    Number.isFinite(point.x) && Number.isFinite(point.y)
  );
}

function fail(path: string, message: string): never {
  throw new TypeError(`Invalid recursive component view at ${path}: ${message}`);
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function validVisualClass(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (!isValidSpatialVisualClass(value)) {
    fail(path, "visualClass must be one safe CSS class token");
  }
  return value;
}

/**
 * Resolve a recursive component composition into renderer-neutral geometry.
 * Component-local geometry is transformed into the root frame; annotations
 * remain presentation records and never alter domain geometry.
 */
export function createDeclaredComponentView({
  id,
  title,
  description,
  caption = "",
  representationId = id,
  semanticClass,
  validationId = "spatial.recursive-component-composition",
  yDirection = "up",
  composition: sourceComposition,
  strategy
}: SpatialComponentViewOptions = {}): DeclaredComponentView {
  if (typeof id !== "string" || !id.trim()) fail("id", "a stable view ID is required");
  if (typeof title !== "string" || !title.trim()) fail("title", "a title is required");
  if (typeof description !== "string" || !description.trim()) fail("description", "an accessible description is required");
  if (typeof semanticClass !== "string" || !semanticClass.trim()) fail("semanticClass", "a representation class is required");
  if (!isRecord(strategy) || typeof strategy.resolve !== "function") fail("strategy", "a capability-selected layout strategy is required");
  if (!["up", "down"].includes(yDirection)) fail("yDirection", "coordinate direction must be up or down");
  if (!sourceComposition || typeof sourceComposition !== "object") fail("composition", "a recursive composition is required");

  const compositionCandidate = createSpatialComposition(sourceComposition);
  if (!isSpatialComposition(compositionCandidate)) fail("composition", "composition validation returned an invalid structure");
  const composition = compositionCandidate;
  const resolvedCandidate = resolveSpatialComposition(composition);
  if (!isSpatialResolvedComposition(resolvedCandidate)) fail("composition.instances", "composition resolution returned invalid instances");
  const resolved = resolvedCandidate;
  const definitions = new Map<string, SpatialComponentDefinition>(composition.definitions.map(definition => [definition.id, definition]));
  const root = definitions.get(composition.root.definitionId);
  if (!root) fail("composition.root", "root component definition does not resolve");
  if (root.domain?.representation !== semanticClass) {
    fail("composition.root.domain.representation", `expected [${semanticClass}], received [${root.domain?.representation}]`);
  }
  const frame = root.frame;
  if (!frame || frame.dimension !== 2 || frame.coordinateSystem !== "cartesian" ||
      typeof frame.unit !== "string" || !frame.unit.trim()) {
    fail("composition.root.frame", "views require an explicit Cartesian 2D frame and coordinate unit");
  }

  const nodes: SpatialComponentNode[] = resolved.instances
    .filter(instance => instance.path.length > 1)
    .map(instance => {
      const instanceId = instance.path.slice(1).join("/");
      const definition = definitions.get(instance.definitionId);
      const body = definition?.entities?.find(entity => entity.id === "body");
      if (!body) fail(`components.${instanceId}`, "every component requires one body geometry entity");
      const geometry = transformSpatialGeometry(
        body.data?.geometry,
        instance.matrix,
        `components.${instanceId}.geometry`
      );
      const bounds = getSpatialGeometryBounds(geometry, `components.${instanceId}.bounds`);
      const label = instance.parameters?.label;
      const showLabel = instance.parameters?.showLabel;
      const visualClass = validVisualClass(body.data?.visualClass, `components.${instanceId}.visualClass`);
      if (label !== undefined && (typeof label !== "string" || !label.trim())) {
        fail(`components.${instanceId}.label`, "component labels must be non-empty text");
      }
      if (showLabel !== undefined && typeof showLabel !== "boolean") {
        fail(`components.${instanceId}.showLabel`, "showLabel must be boolean");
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

  const annotations = (root.entities ?? [])
    .filter(entity => entity.data?.annotation)
    .map(entity => entity.data.annotation);
  const anchorToComponent = new Map<string, string>((root.entities ?? [])
    .filter(entity => entity.kind === "physical-component-anchor")
    .map(entity => [entity.id, entity.data?.instanceId]));
  const edges: SpatialComponentEdge[] = semanticClass === "schematic-topology"
    ? (root.relationships ?? []).map((relationship, index) => {
        const from = anchorToComponent.get(relationship.from?.entityId);
        const to = anchorToComponent.get(relationship.to?.entityId);
        if (!from || !to) fail(`composition.root.relationships[${index}]`, "schematic relationships must resolve to component anchors");
        const data = relationship.data ?? {};
        if (!isSpatialPointArray(data.route) || data.route.length < 2) {
          fail(`composition.root.relationships[${index}].data.route`, "schematic relationships require at least two finite root-frame route points");
        }
        if (data.directed !== undefined && typeof data.directed !== "boolean") {
          fail(`composition.root.relationships[${index}].data.directed`, "directed must be boolean when supplied");
        }
        const visualClass = validVisualClass(data.visualClass, `composition.root.relationships[${index}].data.visualClass`);
        if (data.label !== undefined && (typeof data.label !== "string" || !data.label.trim())) {
          fail(`composition.root.relationships[${index}].data.label`, "edge labels must be non-empty text");
        }
        return {
          id: relationship.id,
          from,
          to,
          directed: data.directed ?? true,
          route: data.route.map(point => ({ x: point.x, y: point.y })),
          ...(data.label !== undefined ? { label: data.label } : {}),
          ...(visualClass !== undefined ? { visualClass } : {})
        };
      })
    : [];
  const projection: SpatialProjection = freeze({
    schemaVersion: 1,
    id: `${id}-projection`,
    validation: { status: "valid", validatorId: validationId, version: "1" },
    representation: { id: representationId, semanticClass },
    frame: {
      dimension: frame.dimension,
      coordinateSystem: frame.coordinateSystem,
      unit: frame.unit,
      handedness: frame.handedness ?? "right",
      yDirection
    },
    nodes,
    edges,
    annotations
  });
  const requiredFeatures = semanticClass === "schematic-topology" ? ["routes-every-edge"] : [];
  const layout: unknown = resolveSpatialLayout(projection, { strategies: [strategy], requiredFeatures });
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
