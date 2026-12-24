export interface SpatialRect { readonly x:number; readonly y:number; readonly width:number; readonly height:number }
export interface SpatialProjectionNode { readonly id:string; readonly size?:{readonly width:number;readonly height:number}; readonly label?:string; readonly [key:string]:unknown; readonly geometry?:Record<string, unknown>; readonly order?:number; readonly bounds?:SpatialRect }
export interface SpatialProjectionEdge { readonly id:string; readonly from:string; readonly to:string; readonly directed?:boolean; readonly route?:readonly {readonly x:number;readonly y:number}[]; readonly relation?:string; readonly [key:string]:unknown }
export interface SpatialProjection { readonly schemaVersion:1; readonly id:string; readonly validation:{readonly status:string;readonly validatorId:string;readonly version:string}; readonly representation:{readonly id:string;readonly semanticClass:string}; readonly frame:{readonly dimension:number;readonly coordinateSystem:string;readonly unit:string;readonly yDirection?:string}; readonly nodes:readonly SpatialProjectionNode[]; readonly edges?:readonly SpatialProjectionEdge[]; readonly [key:string]: unknown }
export interface SpatialLayoutPlacement { readonly id:string; readonly geometry:Record<string, unknown>; readonly bounds:SpatialRect }
export interface SpatialLayoutResult { readonly schemaVersion:1; readonly projectionId:string; readonly placements:readonly SpatialLayoutPlacement[]; readonly edges:readonly SpatialProjectionEdge[]; readonly routes:readonly {readonly id:string;readonly points:readonly {readonly x:number;readonly y:number}[]}[]; readonly bounds:{readonly minX:number;readonly minY:number;readonly maxX:number;readonly maxY:number}; readonly diagnostics:readonly unknown[]; readonly strategy?:{readonly id:string;readonly version:string} }
export interface SpatialLayoutCapabilities { readonly operations:readonly string[]; readonly representationClasses:readonly string[]; readonly dimensions:readonly number[]; readonly features:readonly string[] }
export interface SpatialLayoutStrategy { readonly id:string; readonly version:string; readonly capabilities:SpatialLayoutCapabilities; resolve(context:{readonly projection:SpatialProjection;readonly configuration:Readonly<Record<string, unknown>>}):SpatialLayoutResult }
export interface SpatialLayoutOptions { readonly strategies:readonly SpatialLayoutStrategy[]; readonly strategyId?:string; readonly requiredFeatures?:readonly string[]; readonly configuration?:Record<string, unknown> }
/**
 * Domain-aware spatial layout strategy boundary.
 *
 * Strategies consume immutable, already-validated semantic projections. They
 * produce presentation placements/routes only; they never author or mutate
 * engineering truth, recursive composition, or domain constraints.
 */

const ID = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const compareId = (left: string, right: string): number => left < right ? -1 : left > right ? 1 : 0;

export class SpatialLayoutError extends TypeError {
  readonly code: string;
  readonly path: string;
  constructor(code: string, path: string, message: string) {
    super(`${message} (at ${path})`);
    this.name = "SpatialLayoutError";
    this.code = code;
    this.path = path;
  }
}

function fail(code: string, path: string, message: string): never {
  throw new SpatialLayoutError(code, path, message);
}

function object(value: unknown, path: string): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    fail("invalid-object", path, "Expected a plain object");
  }
}

function array(value: unknown, path: string): asserts value is unknown[] {
  if (!Array.isArray(value)) fail("invalid-array", path, "Expected an array");
}

function id(value: unknown, path: string): asserts value is string {
  if (!ID(value)) fail("invalid-id", path, "Expected a non-empty stable identifier");
}

function finite(value: unknown, path: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail("non-finite-value", path, "Expected a finite number");
}

function positive(value: unknown, path: string): asserts value is number {
  finite(value, path);
  if (value <= 0) fail("invalid-positive-value", path, "Expected a positive finite number");
}

function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(item => clone(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, clone((value as Record<string, unknown>)[key])] )) as T;
  }
  return value;
}

function validateJson(value: unknown, path: string, ancestors = new WeakSet<object>()): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    finite(value, path);
    return;
  }
  if (typeof value !== "object") fail("non-json-value", path, "Projection data must be JSON-compatible");
  if (ancestors.has(value)) fail("cyclic-data", path, "Projection data must be acyclic");
  ancestors.add(value);
  if (Array.isArray(value)) value.forEach((item, index) => validateJson(item, `${path}[${index}]`, ancestors));
  else {
    object(value, path);
    for (const [key, item] of Object.entries(value)) validateJson(item, `${path}.${key}`, ancestors);
  }
  ancestors.delete(value);
}

function freeze<T>(value: T): Readonly<T> {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function unique(items: readonly {readonly id:string}[], path: string): Set<string> {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    object(item, `${path}[${index}]`);
    id(item.id, `${path}[${index}].id`);
    if (seen.has(item.id)) fail("duplicate-id", `${path}[${index}].id`, `Duplicate identifier [${item.id}]`);
    seen.add(item.id);
  });
  return seen;
}

function validateRect(rect: SpatialRect, path: string, { allowZero = false }: {allowZero?:boolean} = {}): void {
  object(rect, path);
  for (const key of ["x", "y", "width", "height"]) finite(rect[key], `${path}.${key}`);
  if (allowZero ? rect.width < 0 || rect.height < 0 : rect.width <= 0 || rect.height <= 0) {
    fail("invalid-geometry", path, allowZero
      ? "Geometry dimensions cannot be negative"
      : "Node dimensions must be positive");
  }
}

function validateProjection(projection: SpatialProjection): true {
  validateJson(projection, "projection");
  object(projection, "projection");
  if (projection.schemaVersion !== 1) {
    fail("unsupported-version", "projection.schemaVersion", "Only spatial projection schema version 1 is supported");
  }
  id(projection.id, "projection.id");
  object(projection.validation, "projection.validation");
  if (projection.validation.status !== "valid") {
    fail("unvalidated-projection", "projection.validation.status", "Layout requires a projection marked valid by its domain validator");
  }
  id(projection.validation.validatorId, "projection.validation.validatorId");
  id(projection.validation.version, "projection.validation.version");
  object(projection.representation, "projection.representation");
  id(projection.representation.id, "projection.representation.id");
  id(projection.representation.semanticClass, "projection.representation.semanticClass");
  object(projection.frame, "projection.frame");
  if (projection.frame.dimension !== 2 || projection.frame.coordinateSystem !== "cartesian") {
    fail("unsupported-frame", "projection.frame", "Phase 3 layout strategies support explicitly Cartesian 2D projections");
  }
  id(projection.frame.unit, "projection.frame.unit");
  array(projection.nodes, "projection.nodes");
  array(projection.edges ?? [], "projection.edges");
  const nodeIds = unique(projection.nodes, "projection.nodes");
  unique(projection.edges ?? [], "projection.edges");
  for (let index = 0; index < projection.nodes.length; index++) {
    const node = projection.nodes[index]!;
    if (node.size !== undefined) {
      object(node.size, `projection.nodes[${index}].size`);
      positive(node.size.width, `projection.nodes[${index}].size.width`);
      positive(node.size.height, `projection.nodes[${index}].size.height`);
    }
    if (node.geometry !== undefined) object(node.geometry, `projection.nodes[${index}].geometry`);
    if (node.order !== undefined && !Number.isFinite(node.order)) {
      fail("invalid-node-order", `projection.nodes[${index}].order`, "Node order must be finite when declared");
    }
    if (node.bounds !== undefined) validateRect(node.bounds, `projection.nodes[${index}].bounds`, { allowZero: true });
  }
  for (let index = 0; index < (projection.edges ?? []).length; index++) {
    const edge = projection.edges![index]!;
    id(edge.from, `projection.edges[${index}].from`);
    id(edge.to, `projection.edges[${index}].to`);
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      fail("unresolved-node", `projection.edges[${index}]`, "Edge endpoints must resolve to projection nodes");
    }
    if (edge.from === edge.to) fail("self-edge", `projection.edges[${index}]`, "Self edges are not supported by the Phase 3 layout strategies");
  }
  return true;
}

function validateStrategy(strategy: SpatialLayoutStrategy, path: string): void {
  object(strategy, path);
  id(strategy.id, `${path}.id`);
  id(strategy.version, `${path}.version`);
  if (typeof strategy.resolve !== "function") fail("invalid-strategy", `${path}.resolve`, "A strategy must provide a resolve function");
  object(strategy.capabilities, `${path}.capabilities`);
  for (const field of ["operations", "representationClasses", "dimensions", "features"]) {
    array(strategy.capabilities[field], `${path}.capabilities.${field}`);
  }
  if (!strategy.capabilities.operations.includes("layout") || !strategy.capabilities.representationClasses.length || !strategy.capabilities.dimensions.length) {
    fail("invalid-capabilities", `${path}.capabilities`, "A strategy must declare representation classes and dimensions");
  }
  strategy.capabilities.representationClasses.forEach((value, index) => id(value, `${path}.capabilities.representationClasses[${index}]`));
  strategy.capabilities.dimensions.forEach((value, index) => {
    if (!Number.isInteger(value) || value < 1) fail("invalid-capabilities", `${path}.capabilities.dimensions[${index}]`, "Dimensions must be positive integers");
  });
  strategy.capabilities.features.forEach((value, index) => id(value, `${path}.capabilities.features[${index}]`));
}

function selectStrategy(projection: SpatialProjection, strategies: readonly SpatialLayoutStrategy[], strategyId: string | undefined, requiredFeatures: readonly string[]): SpatialLayoutStrategy {
  array(strategies, "strategies");
  if (!strategies.length) fail("no-strategies", "strategies", "At least one strategy must be supplied by the caller");
  const ids = new Set<string>();
  strategies.forEach((strategy, index) => {
    validateStrategy(strategy, `strategies[${index}]`);
    if (ids.has(strategy.id)) fail("duplicate-strategy", `strategies[${index}].id`, `Duplicate strategy [${strategy.id}]`);
    ids.add(strategy.id);
  });
  array(requiredFeatures, "requiredFeatures");
  requiredFeatures.forEach((feature, index) => id(feature, `requiredFeatures[${index}]`));
  if (strategyId !== undefined) id(strategyId, "strategyId");

  const matches = strategies.filter(strategy => {
    const capability = strategy.capabilities;
    return (strategyId === undefined || strategy.id === strategyId) &&
      capability.operations.includes("layout") &&
      capability.representationClasses.includes(projection.representation.semanticClass) &&
      capability.dimensions.includes(projection.frame.dimension) &&
      requiredFeatures.every(feature => capability.features.includes(feature));
  });
  if (!matches.length) {
    fail("unsupported-strategy", "strategies", strategyId
      ? `Requested strategy [${strategyId}] does not support this projection and its required capabilities`
      : "No supplied strategy supports this projection and its required capabilities");
  }
  if (matches.length > 1) {
    fail("ambiguous-strategy", "strategies", `Multiple strategies match: ${matches.map(item => item.id).sort(compareId).join(", ")}`);
  }
  return matches[0]!;
}

function validateLayoutResult(result: SpatialLayoutResult, projection: SpatialProjection, requiredFeatures: readonly string[] = []): true {
  validateJson(result, "layout");
  object(result, "layout");
  if (result.schemaVersion !== 1 || result.projectionId !== projection.id) {
    fail("invalid-layout-result", "layout", "Layout result version or projection identity does not match its input");
  }
  array(result.placements, "layout.placements");
  array(result.edges, "layout.edges");
  array(result.routes, "layout.routes");
  array(result.diagnostics, "layout.diagnostics");
  const placementIds = unique(result.placements, "layout.placements");
  const nodeIds = new Set(projection.nodes.map(node => node.id));
  if (placementIds.size !== nodeIds.size || [...nodeIds].some(nodeId => !placementIds.has(nodeId))) {
    fail("incomplete-layout", "layout.placements", "Every projection node must have exactly one placement");
  }
  result.placements.forEach((placement, index) => {
    object(placement.geometry, `layout.placements[${index}].geometry`);
    validateRect(placement.bounds, `layout.placements[${index}].bounds`, { allowZero: true });
  });
  const sourceEdges = projection.edges ?? [];
  const layoutEdgeIds = unique(result.edges, "layout.edges");
  if (layoutEdgeIds.size !== sourceEdges.length || sourceEdges.some(edge => {
    const actual = result.edges.find(item => item.id === edge.id);
    return !actual || JSON.stringify(clone(actual)) !== JSON.stringify(clone(edge));
  })) {
    fail("topology-changed", "layout.edges", "A layout must preserve the source edge set and edge data exactly");
  }
  const edgeIds = new Set(sourceEdges.map(edge => edge.id));
  const routeIds = unique(result.routes, "layout.routes");
  if ([...routeIds].some(routeId => !edgeIds.has(routeId))) {
    fail("unknown-route", "layout.routes", "A route must reference an edge in the source projection");
  }
  if (requiredFeatures.includes("routes-every-edge") &&
      (routeIds.size !== edgeIds.size || [...edgeIds].some(edgeId => !routeIds.has(edgeId)))) {
    fail("incomplete-routes", "layout.routes", "This strategy must route every projection edge");
  }
  result.routes.forEach((route, index) => {
    array(route.points, `layout.routes[${index}].points`);
    if (route.points.length < 2) fail("invalid-route", `layout.routes[${index}].points`, "A route requires at least two points");
    route.points.forEach((point, pointIndex) => {
      object(point, `layout.routes[${index}].points[${pointIndex}]`);
      finite(point.x, `layout.routes[${index}].points[${pointIndex}].x`);
      finite(point.y, `layout.routes[${index}].points[${pointIndex}].y`);
    });
  });
  object(result.bounds, "layout.bounds");
  for (const key of ["minX", "minY", "maxX", "maxY"] as const) finite(result.bounds[key], `layout.bounds.${key}`);
  if (result.bounds.maxX < result.bounds.minX || result.bounds.maxY < result.bounds.minY) {
    fail("invalid-bounds", "layout.bounds", "Layout bounds are inverted");
  }
  for (let index = 0; index < result.placements.length; index++) {
    const bounds = result.placements[index]!.bounds;
    if (bounds.x < result.bounds.minX || bounds.y < result.bounds.minY ||
        bounds.x + bounds.width > result.bounds.maxX || bounds.y + bounds.height > result.bounds.maxY) {
      fail("placement-outside-bounds", `layout.placements[${index}].bounds`, "Overall layout bounds must enclose every placement");
    }
  }
  return true;
}

/**
 * Public validation boundary for renderer and downstream projection consumers.
 * Validation checks structure and identity; domain truth remains owned upstream.
 */
export function validateSpatialProjection(projection: unknown): true {
  validateJson(projection, "projection"); object(projection, "projection"); return validateProjection(projection as unknown as SpatialProjection);
}

/**
 * Validate a resolved layout against the exact projection it claims to lay out.
 * Callers may require additional strategy features, such as complete edge routing.
 */
export function validateSpatialLayoutResult(result: unknown, projection: unknown, { requiredFeatures = [] }: {requiredFeatures?:readonly string[]} = {}): true {
  validateJson(projection, "projection"); object(projection, "projection"); validateJson(result, "layout"); object(result, "layout");
  const typedProjection = projection as unknown as SpatialProjection; const typedResult = result as unknown as SpatialLayoutResult;
  validateProjection(typedProjection);
  array(requiredFeatures, "requiredFeatures");
  requiredFeatures.forEach((feature, index) => id(feature, `requiredFeatures[${index}]`));
  return validateLayoutResult(typedResult, typedProjection, requiredFeatures);
}

/**
 * Resolve a layout using caller-supplied strategies. No global registry or
 * topic-name dispatch exists; selection is based on declared capabilities.
 */
export function resolveSpatialLayout(projectionInput: unknown, { strategies = [], strategyId, requiredFeatures = [], configuration = {} }: Partial<SpatialLayoutOptions> = {}): Readonly<SpatialLayoutResult> {
  validateJson(projectionInput, "projection"); object(projectionInput, "projection");
  const typedProjection = projectionInput as unknown as SpatialProjection; validateProjection(typedProjection);
  validateJson(configuration, "configuration");
  object(configuration, "configuration");
  const projection = freeze(clone(typedProjection));
  const strategy = selectStrategy(projection, strategies, strategyId, requiredFeatures);
  const config = freeze(clone(configuration));
  const result = strategy.resolve({ projection, configuration: config });
  validateLayoutResult(result, projection, strategy.capabilities.features);
  return freeze(clone({
    ...result,
    strategy: { id: strategy.id, version: strategy.version }
  }));
}

/**
 * Physical geometry strategy: preserve every supplied domain geometry record
 * and its projected bounds exactly. It is not a geometry solver or repairer.
 */
export function createPhysicalPreservationStrategy(): SpatialLayoutStrategy {
  return freeze({
    id: "spatial.physical.preserve-geometry",
    version: "1",
    capabilities: {
      operations: ["layout"],
      representationClasses: ["physical-geometry"],
      dimensions: [2],
      features: ["preserve-physical-coordinates", "preserve-physical-dimensions"]
    },
    resolve({ projection }) {
      const placements = projection.nodes.map((node, index) => {
        if (!node.geometry) fail("missing-physical-geometry", `projection.nodes[${index}].geometry`, "Physical nodes require prevalidated domain geometry");
        if (!node.bounds) fail("missing-physical-bounds", `projection.nodes[${index}].bounds`, "Physical nodes require prevalidated presentation bounds");
        return { id: node.id, geometry: node.geometry, bounds: node.bounds };
      });
      return {
        schemaVersion: 1,
        projectionId: projection.id,
        placements,
        edges: clone(projection.edges ?? []),
        routes: [],
        bounds: boundsOf(placements.map(item => ({ id: item.id, ...item.bounds }))),
        diagnostics: []
      };
    }
  });
}

/**
 * Declared schematic strategy: preserve semantic component geometry and
 * explicitly routed connections. Unlike a DAG arranger, this accepts cyclic
 * feedback topology because it does not infer a topological order.
 */
/**
 * State-plot strategy: preserve declared thermodynamic/engineering plot
 * coordinates and closed process paths. It does not rescale either axis or
 * infer a new path from process names.
 */
export function createStatePlotPreservationStrategy(): SpatialLayoutStrategy {
  return freeze({
    id: "spatial.state-plot.preserve-declared-geometry",
    version: "1",
    capabilities: {
      operations: ["layout"],
      representationClasses: ["state-plot"],
      dimensions: [2],
      features: ["preserve-declared-geometry", "preserve-cyclic-paths", "deterministic-order"]
    },
    resolve({ projection }) {
      const placements = projection.nodes.map((node, index) => {
        if (!node.geometry) fail("missing-state-plot-geometry", `projection.nodes[${index}].geometry`, "State-plot nodes require declared geometry");
        if (!node.bounds) fail("missing-state-plot-bounds", `projection.nodes[${index}].bounds`, "State-plot nodes require declared bounds");
        return { id: node.id, geometry: clone(node.geometry), bounds: clone(node.bounds) };
      });
      return {
        schemaVersion: 1,
        projectionId: projection.id,
        placements,
        edges: clone(projection.edges ?? []),
        routes: [],
        bounds: boundsOf(placements.map(item => ({ id: item.id, ...item.bounds }))),
        diagnostics: []
      };
    }
  });
}

export function createDeclaredSchematicStrategy(): SpatialLayoutStrategy {
  return freeze({
    id: "spatial.schematic.preserve-declared-geometry",
    version: "1",
    capabilities: {
      operations: ["layout"],
      representationClasses: ["schematic-topology"],
      dimensions: [2],
      features: ["preserve-declared-geometry", "preserve-declared-routes", "routes-every-edge", "cyclic-topology", "deterministic-order"]
    },
    resolve({ projection }) {
      const placements = projection.nodes.map((node, index) => {
        if (!node.geometry) fail("missing-schematic-geometry", `projection.nodes[${index}].geometry`, "Declared schematic nodes require semantic presentation geometry");
        if (!node.bounds) fail("missing-schematic-bounds", `projection.nodes[${index}].bounds`, "Declared schematic nodes require presentation bounds");
        return { id: node.id, geometry: clone(node.geometry), bounds: clone(node.bounds) };
      });
      const routes = (projection.edges ?? []).map((edge, index) => {
        if (!Array.isArray(edge.route) || edge.route.length < 2) {
          fail("missing-schematic-route", `projection.edges[${index}].route`, "Every declared schematic connection requires at least two route points");
        }
        return { id: edge.id, points: clone(edge.route) };
      });
      return {
        schemaVersion: 1,
        projectionId: projection.id,
        placements,
        edges: clone(projection.edges ?? []),
        routes,
        bounds: boundsOf(placements.map(item => ({ id: item.id, ...item.bounds }))),
        diagnostics: []
      };
    }
  });
}

/**
 * Directed acyclic graph strategy: assign deterministic left-to-right layers,
 * stable vertical order, and orthogonal routes. Cyclic graphs are explicitly
 * unsupported by this strategy; other strategies may support them.
 */
export function createHierarchicalDagStrategy(): SpatialLayoutStrategy {
  return freeze({
    id: "spatial.schematic.hierarchical-dag",
    version: "1",
    capabilities: {
      operations: ["layout"],
      representationClasses: ["schematic-topology"],
      dimensions: [2],
      features: ["directed-acyclic-graph", "orthogonal-routing", "non-overlap", "deterministic-order", "routes-every-edge"]
    },
    resolve({ projection, configuration }) {
      const gapX = configuration.gapX ?? 96;
      const gapY = configuration.gapY ?? 48;
      positive(gapX, "configuration.gapX");
      positive(gapY, "configuration.gapY");
      const nodes = [...projection.nodes].sort((a, b) =>
        (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id)
      );
      const outgoing = new Map<string, string[]>(nodes.map(node => [node.id, []]));
      const indegree = new Map<string, number>(nodes.map(node => [node.id, 0]));
      for (let index = 0; index < (projection.edges ?? []).length; index++) {
        const edge = projection.edges![index]!;
        if (edge.directed !== true) fail("unsupported-edge", `projection.edges[${index}].directed`, "The hierarchical DAG strategy requires directed edges");
        outgoing.get(edge.from)!.push(edge.to);
        indegree.set(edge.to, indegree.get(edge.to)! + 1);
      }
      for (const targets of outgoing.values()) targets.sort(compareId);
      const queue: string[] = [];
      nodes.filter(node => indegree.get(node.id) === 0).forEach(node => heapPush(queue, node.id));
      const layer = new Map<string, number>(nodes.map(node => [node.id, 0]));
      let visited = 0;
      while (queue.length) {
        const current = heapPop(queue);
        visited++;
        for (const target of outgoing.get(current!)!) {
          layer.set(target, Math.max(layer.get(target)!, layer.get(current!)! + 1));
          indegree.set(target, indegree.get(target)! - 1);
          if (indegree.get(target) === 0) {
            heapPush(queue, target);
          }
        }
      }
      if (visited !== nodes.length) {
        fail("unsupported-cycle", "projection.edges", "The hierarchical DAG strategy does not arrange cyclic topology");
      }
      const maxLayer = [...layer.values()].reduce((maximum, value) => Math.max(maximum, value), 0);
      const groups: SpatialProjectionNode[][] = Array.from({ length: maxLayer + 1 }, () => []);
      for (const node of nodes) groups[layer.get(node.id)!]!.push(node);
      const layerWidths = groups.map(group => Math.max(0, ...group.map(node => {
        positive(node.size?.width, `projection.nodes[${node.id}].size.width`);
        positive(node.size?.height, `projection.nodes[${node.id}].size.height`);
        return node.size!.width;
      })));
      const layerX = [];
      let cursorX = 0;
      for (let index = 0; index < layerWidths.length; index++) {
        layerX[index] = cursorX;
        cursorX += layerWidths[index]! + (index < layerWidths.length - 1 ? gapX : 0);
      }
      const placements = [];
      for (let index = 0; index < groups.length; index++) {
        let cursorY = 0;
        for (const node of groups[index]!) {
          const x = layerX[index]! + (layerWidths[index]! - node.size!.width) / 2;
          placements.push({
            id: node.id,
            geometry: { kind: "rectangle", x, y: cursorY, width: node.size!.width, height: node.size!.height },
            bounds: { x, y: cursorY, width: node.size!.width, height: node.size!.height }
          });
          cursorY += node.size!.height + gapY;
        }
      }
      const placed = new Map<string, SpatialRect>(placements.map(item => [item.id, item.bounds]));
      const routes = (projection.edges ?? []).map(edge => {
        const from = placed.get(edge.from)!, to = placed.get(edge.to)!;
        const start = { x: from.x + from.width, y: from.y + from.height / 2 };
        const end = { x: to.x, y: to.y + to.height / 2 };
        const midX = start.x + (end.x - start.x) / 2;
        return { id: edge.id, points: [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end] };
      });
      return {
        schemaVersion: 1,
        projectionId: projection.id,
        placements,
        edges: clone(projection.edges ?? []),
        routes,
        bounds: boundsOf(placements.map(item => ({ id: item.id, ...item.bounds }))),
        diagnostics: []
      };
    }
  });
}

function heapPush(heap: string[], value: string): void {
  heap.push(value);
  let index = heap.length - 1;
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (compareId(heap[parent]!, heap[index]!) <= 0) break;
    const parentValue = heap[parent]!; heap[parent] = heap[index]!; heap[index] = parentValue;
    index = parent;
  }
}

function heapPop(heap: string[]): string | undefined {
  if (!heap.length) return undefined;
  const first = heap[0]!;
  const last = heap.pop();
  if (heap.length) {
    heap[0] = last!;
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < heap.length && compareId(heap[left]!, heap[smallest]!) < 0) smallest = left;
      if (right < heap.length && compareId(heap[right]!, heap[smallest]!) < 0) smallest = right;
      if (smallest === index) break;
      const currentValue = heap[index]!; heap[index] = heap[smallest]!; heap[smallest] = currentValue;
      index = smallest;
    }
  }
  return first;
}

function boundsOf(rectangles: readonly (SpatialRect & {readonly id:string})[]): {minX:number;minY:number;maxX:number;maxY:number} {
  if (!rectangles.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  return rectangles.reduce((bounds, rect) => ({
    minX: Math.min(bounds.minX, rect.x),
    minY: Math.min(bounds.minY, rect.y),
    maxX: Math.max(bounds.maxX, rect.x + rect.width),
    maxY: Math.max(bounds.maxY, rect.y + rect.height)
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
}
