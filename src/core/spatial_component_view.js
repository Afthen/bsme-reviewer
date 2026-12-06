import {
  createSpatialComposition,
  resolveSpatialComposition
} from "./spatial_composition.js";
import { resolveSpatialLayout } from "./spatial_layout.js";
import {
  getSpatialGeometryBounds,
  transformSpatialGeometry
} from "./spatial_geometry.js";

function fail(path, message) {
  throw new TypeError(`Invalid recursive component view at ${path}: ${message}`);
}

function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function validVisualClass(value, path) {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !/^[a-z][a-z0-9-]*$/.test(value)) {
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
} = {}) {
  if (typeof id !== "string" || !id.trim()) fail("id", "a stable view ID is required");
  if (typeof title !== "string" || !title.trim()) fail("title", "a title is required");
  if (typeof description !== "string" || !description.trim()) fail("description", "an accessible description is required");
  if (typeof semanticClass !== "string" || !semanticClass.trim()) fail("semanticClass", "a representation class is required");
  if (!strategy || typeof strategy.resolve !== "function") fail("strategy", "a capability-selected layout strategy is required");
  if (!["up", "down"].includes(yDirection)) fail("yDirection", "coordinate direction must be up or down");
  if (!sourceComposition || typeof sourceComposition !== "object") fail("composition", "a recursive composition is required");

  const composition = createSpatialComposition(sourceComposition);
  const resolved = resolveSpatialComposition(composition);
  const definitions = new Map(composition.definitions.map(definition => [definition.id, definition]));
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

  const nodes = resolved.instances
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
  const projection = freeze({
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
    edges: [],
    annotations
  });
  const layout = resolveSpatialLayout(projection, { strategies: [strategy] });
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
