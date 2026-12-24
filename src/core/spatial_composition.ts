/**
 * Renderer-independent recursive composition contract for spatial components.
 *
 * This module validates ownership, identity, parameter bindings, local frames,
 * typed ports, connections, and containment. It deliberately does not solve
 * domain constraints or choose a layout strategy.
 */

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
export interface SpatialParameterBinding {
  readonly literal?: unknown;
  readonly parameter?: string;
}
export interface SpatialEntity {
  readonly id: string;
  readonly kind: string;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialPort {
  readonly id: string;
  readonly typeId: string;
  readonly direction: "in" | "out" | "inout";
  readonly cardinality: Readonly<{ min: number; max: number | null }>;
  readonly attachment: Readonly<{ entityId: string; feature?: string; [key: string]: unknown }>;
}
export interface SpatialConstraint {
  readonly id: string;
  readonly kind: string;
  readonly references: readonly Readonly<{ entityId: string; [key: string]: unknown }>[];
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialRelationship {
  readonly id: string;
  readonly kind: string;
  readonly from: Readonly<{ entityId: string }>;
  readonly to: Readonly<{ entityId: string }>;
  readonly data?: Readonly<Record<string, unknown>>;
}
export interface SpatialTransform {
  readonly translation?: Readonly<{ x: number; y: number; unit: string }>;
  readonly rotationRadians?: number;
  readonly scale?: number;
  readonly reflection?: "none" | "x" | "y";
}
export interface SpatialInstance {
  readonly id: string;
  readonly definitionId: string;
  readonly parameters?: Readonly<Record<string, SpatialParameterBinding>>;
  readonly transform?: SpatialTransform;
}
export interface SpatialConnection {
  readonly id: string;
  readonly from: Readonly<{ instanceId: string; portId: string }>;
  readonly to: Readonly<{ instanceId: string; portId: string }>;
}
export interface SpatialExposure {
  readonly id: string;
  readonly portId: string;
  readonly instanceId: string;
  readonly childPortId: string;
}
export interface SpatialDefinition {
  readonly id: string;
  readonly domain: Readonly<{ id: string; representation: string }>;
  readonly frame: SpatialFrame;
  readonly parameters?: readonly SpatialParameterDefinition[];
  readonly entities?: readonly SpatialEntity[];
  readonly ports?: readonly SpatialPort[];
  readonly constraints?: readonly SpatialConstraint[];
  readonly relationships?: readonly SpatialRelationship[];
  readonly instances?: readonly SpatialInstance[];
  readonly connections?: readonly SpatialConnection[];
  readonly exposes?: readonly SpatialExposure[];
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

type PlainRecord = Record<string, unknown>;
type Reflection = "none" | "x" | "y";
type DeepMutable<T> = T extends readonly (infer Item)[]
  ? DeepMutable<Item>[]
  : T extends object
    ? { -readonly [Key in keyof T]: DeepMutable<T[Key]> }
    : T;
type NormalizedDefinition = SpatialDefinition & {
  readonly parameters: readonly SpatialParameterDefinition[];
  readonly entities: readonly SpatialEntity[];
  readonly ports: readonly SpatialPort[];
  readonly constraints: readonly SpatialConstraint[];
  readonly relationships: readonly SpatialRelationship[];
  readonly instances: readonly SpatialInstance[];
  readonly connections: readonly SpatialConnection[];
  readonly exposes: readonly SpatialExposure[];
};
interface ValidatedTransform {
  readonly translation: Readonly<{ x: number; y: number }>;
  readonly rotationRadians: number;
  readonly scale: number;
  readonly reflection: Reflection;
}
interface ValidatedInstance {
  readonly definition: SpatialDefinition;
  readonly transform: ValidatedTransform;
}
interface ValidatedEndpoint {
  readonly instanceId: string;
  readonly instance: ValidatedInstance;
  readonly port: SpatialPort;
}
interface ContainmentFrame {
  readonly definition: SpatialDefinition;
  readonly children: readonly SpatialInstance[];
  next: number;
}
interface PendingInstance {
  readonly definition: SpatialDefinition;
  readonly path: readonly string[];
  readonly parameters: Readonly<Record<string, unknown>>;
  readonly matrix: SpatialAffineMatrix;
}

const DIRECTIONS = new Set<SpatialPort["direction"]>(["in", "out", "inout"]);
const REFLECTIONS = new Set<Reflection>(["none", "x", "y"]);
const ID = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const own = (object: object, key: PropertyKey): boolean => Object.prototype.hasOwnProperty.call(object, key);

function isPlainRecord(value: unknown): value is PlainRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

export class SpatialCompositionError extends TypeError {
  readonly code: string;
  readonly path: string;

  constructor(code: string, path: string, message: string) {
    super(`${message} (at ${path})`);
    this.name = "SpatialCompositionError";
    this.code = code;
    this.path = path;
  }
}

function fail(code: string, path: string, message: string): never {
  throw new SpatialCompositionError(code, path, message);
}

function assertObject(value: unknown, path: string): asserts value is PlainRecord {
  if (!isPlainRecord(value)) fail("invalid-object", path, "Expected a plain object");
}

function assertArray(value: unknown, path: string): asserts value is unknown[] {
  if (!Array.isArray(value)) fail("invalid-array", path, "Expected an array");
}

function assertId(value: unknown, path: string): asserts value is string {
  if (!ID(value)) fail("invalid-id", path, "Expected a non-empty stable identifier");
}

function assertUnique(
  items: readonly unknown[],
  path: string,
  key: (item: unknown) => unknown = item => isPlainRecord(item) ? item.id : undefined
): void {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    const value = key(item);
    if (!ID(value)) fail("invalid-id", `${path}[${index}].id`, "Expected a non-empty stable identifier");
    if (seen.has(value)) fail("duplicate-id", `${path}[${index}].id`, `Duplicate identifier [${value}]`);
    seen.add(value);
  });
}

function validateJson(value: unknown, path: string, ancestors = new WeakSet<object>()): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail("non-finite-value", path, "JSON numbers must be finite");
    return;
  }
  if (typeof value !== "object") fail("non-json-value", path, "Values must be JSON-compatible");
  if (ancestors.has(value)) fail("cyclic-data", path, "Data payloads must be acyclic");
  ancestors.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateJson(item, `${path}[${index}]`, ancestors));
  } else {
    assertObject(value, path);
    for (const [key, item] of Object.entries(value)) {
      validateJson(item, `${path}.${key}`, ancestors);
    }
  }
  ancestors.delete(value);
}

function cloneJson<T>(value: T): DeepMutable<T> {
  if (Array.isArray(value)) return value.map(item => cloneJson(item)) as DeepMutable<T>;
  if (value && typeof value === "object") {
    const source = value as PlainRecord;
    return Object.fromEntries(
      Object.keys(source).sort().map(key => [key, cloneJson(source[key])])
    ) as DeepMutable<T>;
  }
  return value as DeepMutable<T>;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value as PlainRecord).forEach(item => deepFreeze(item));
    Object.freeze(value);
  }
  return value;
}

function validateFrame(frame: unknown, path: string): asserts frame is SpatialFrame {
  assertObject(frame, path);
  if (frame.dimension !== 2 || frame.coordinateSystem !== "cartesian") {
    fail("unsupported-frame", path, "Phase 1 supports explicitly Cartesian 2D local frames");
  }
  assertId(frame.unit, `${path}.unit`);
  if (frame.handedness !== "right" && frame.handedness !== "left") {
    fail("invalid-handedness", `${path}.handedness`, "Handedness must be right or left");
  }
}

function validateParameterDefinition(parameter: unknown, path: string): asserts parameter is SpatialParameterDefinition {
  assertObject(parameter, path);
  assertId(parameter.id, `${path}.id`);
  assertId(parameter.type, `${path}.type`);
  if (parameter.required !== undefined && typeof parameter.required !== "boolean") {
    fail("invalid-parameter-required", `${path}.required`, "required must be boolean");
  }
  if (parameter.type === "quantity") assertId(parameter.unit, `${path}.unit`);
  else if (parameter.unit !== undefined) {
    fail("unexpected-parameter-unit", `${path}.unit`, "Only quantity parameters declare a unit");
  }
}

function validateParameterValue(parameter: SpatialParameterDefinition, value: unknown, path: string): void {
  let valid: boolean;
  switch (parameter.type) {
    case "number":
      valid = typeof value === "number" && Number.isFinite(value);
      break;
    case "string":
      valid = typeof value === "string";
      break;
    case "boolean":
      valid = typeof value === "boolean";
      break;
    case "quantity":
      valid = isPlainRecord(value) && typeof value.value === "number" &&
        Number.isFinite(value.value) && value.unit === parameter.unit;
      break;
    default:
      validateJson(value, path);
      return;
  }
  if (!valid) fail("parameter-type-mismatch", path, `Value does not match parameter type [${parameter.type}]`);
}

function validateParameterValues(definition: SpatialDefinition, values: unknown, path: string): void {
  assertObject(values, path);
  const schema = new Map((definition.parameters ?? []).map(parameter => [parameter.id, parameter]));
  for (const key of Object.keys(values)) {
    const parameter = schema.get(key);
    if (!parameter) fail("unknown-parameter", `${path}.${key}`, `Unknown parameter [${key}]`);
    validateParameterValue(parameter, values[key], `${path}.${key}`);
  }
  for (const parameter of definition.parameters ?? []) {
    if ((parameter.required ?? true) && !own(values, parameter.id)) {
      fail("missing-parameter", path, `Required parameter [${parameter.id}] is not bound`);
    }
  }
}

function validateParameterBindings(parent: SpatialDefinition, child: SpatialDefinition, bindings: unknown, path: string): void {
  assertObject(bindings, path);
  const parentSchema = new Map((parent.parameters ?? []).map(parameter => [parameter.id, parameter]));
  const childSchema = new Map((child.parameters ?? []).map(parameter => [parameter.id, parameter]));
  for (const key of Object.keys(bindings)) {
    const target = childSchema.get(key);
    if (!target) fail("unknown-parameter", `${path}.${key}`, `Unknown child parameter [${key}]`);
    const binding = bindings[key];
    assertObject(binding, `${path}.${key}`);
    const keys = Object.keys(binding);
    if (keys.length !== 1 || !["literal", "parameter"].includes(keys[0] ?? "")) {
      fail("invalid-binding", `${path}.${key}`, "A binding must contain exactly one of literal or parameter");
    }
    if (own(binding, "literal")) {
      validateParameterValue(target, binding.literal, `${path}.${key}.literal`);
    } else {
      assertId(binding.parameter, `${path}.${key}.parameter`);
      const source = parentSchema.get(binding.parameter);
      if (!source) fail("unresolved-parameter", `${path}.${key}.parameter`, `Parent parameter [${binding.parameter}] does not exist`);
      if (source.type !== target.type || source.unit !== target.unit) {
        fail("parameter-type-mismatch", `${path}.${key}`, "Referenced parameter and target parameter types/units differ");
      }
    }
  }
  for (const parameter of child.parameters ?? []) {
    if ((parameter.required ?? true) && !own(bindings, parameter.id)) {
      fail("missing-parameter", path, `Required child parameter [${parameter.id}] is not bound`);
    }
  }
}

function validateTransform(
  transform: unknown,
  parentFrame: SpatialFrame,
  childFrame: SpatialFrame,
  path: string
): ValidatedTransform {
  const value: unknown = transform ?? {};
  assertObject(value, path);
  if (parentFrame.unit !== childFrame.unit) {
    fail("frame-unit-mismatch", path, "Nested frames must use the same canonical coordinate unit in Phase 1");
  }
  const translation: unknown = value.translation ?? { x: 0, y: 0, unit: parentFrame.unit };
  assertObject(translation, `${path}.translation`);
  const x = translation.x;
  const y = translation.y;
  if (typeof x !== "number" || !Number.isFinite(x) || typeof y !== "number" || !Number.isFinite(y)) {
    fail("invalid-translation", `${path}.translation`, "Translation coordinates must be finite");
  }
  if (translation.unit !== parentFrame.unit) {
    fail("frame-unit-mismatch", `${path}.translation.unit`, "Translation must use the parent frame unit");
  }
  const rotationRadians = value.rotationRadians ?? 0;
  const scale = value.scale ?? 1;
  const reflection = value.reflection ?? "none";
  if (typeof rotationRadians !== "number" || !Number.isFinite(rotationRadians)) {
    fail("invalid-rotation", `${path}.rotationRadians`, "Rotation must be finite radians");
  }
  if (typeof scale !== "number" || !Number.isFinite(scale) || scale <= 0) {
    fail("invalid-scale", `${path}.scale`, "Scale must be positive and finite");
  }
  if (reflection !== "none" && reflection !== "x" && reflection !== "y") {
    fail("invalid-reflection", `${path}.reflection`, "Reflection must be none, x, or y");
  }
  if (parentFrame.handedness !== childFrame.handedness && reflection === "none") {
    fail("handedness-mismatch", `${path}.reflection`, "A handedness change requires an explicit reflection");
  }
  return {
    translation: { x, y },
    rotationRadians: rotationRadians * (parentFrame.handedness === "right" ? 1 : -1),
    scale,
    reflection
  };
}

function validateEndpoint(
  endpoint: unknown,
  instances: ReadonlyMap<string, ValidatedInstance>,
  path: string
): ValidatedEndpoint {
  assertObject(endpoint, path);
  assertId(endpoint.instanceId, `${path}.instanceId`);
  assertId(endpoint.portId, `${path}.portId`);
  const instance = instances.get(endpoint.instanceId);
  if (!instance) fail("unresolved-instance", `${path}.instanceId`, `Child instance [${endpoint.instanceId}] does not exist`);
  const port = (instance.definition.ports ?? []).find(item => item.id === endpoint.portId);
  if (!port) fail("unresolved-port", `${path}.portId`, `Port [${endpoint.portId}] does not exist on child [${endpoint.instanceId}]`);
  return { instanceId: endpoint.instanceId, instance, port };
}

function directionCompatible(source: SpatialPort["direction"], target: SpatialPort["direction"]): boolean {
  return (source === "out" || source === "inout") &&
    (target === "in" || target === "inout");
}

function validateDefinition(definition: SpatialDefinition, definitions: ReadonlyMap<string, SpatialDefinition>, path: string): void {
  assertObject(definition, path);
  const component: NormalizedDefinition = {
    ...definition,
    parameters: definition.parameters ?? [],
    entities: definition.entities ?? [],
    ports: definition.ports ?? [],
    constraints: definition.constraints ?? [],
    relationships: definition.relationships ?? [],
    instances: definition.instances ?? [],
    connections: definition.connections ?? [],
    exposes: definition.exposes ?? []
  };
  assertId(component.id, `${path}.id`);
  assertObject(component.domain, `${path}.domain`);
  assertId(component.domain.id, `${path}.domain.id`);
  assertId(component.domain.representation, `${path}.domain.representation`);
  validateFrame(component.frame, `${path}.frame`);
  assertUnique(component.parameters, `${path}.parameters`);
  component.parameters.forEach((item, index) => validateParameterDefinition(item, `${path}.parameters[${index}]`));
  assertUnique(component.entities, `${path}.entities`);
  assertUnique(component.ports, `${path}.ports`);
  assertUnique(component.constraints, `${path}.constraints`);
  assertUnique(component.relationships, `${path}.relationships`);
  assertUnique(component.instances, `${path}.instances`);
  assertUnique(component.connections, `${path}.connections`);
  assertUnique(component.exposes, `${path}.exposes`);

  const entityIds = new Set<string>();
  component.entities.forEach((entity, index) => {
    const entityPath = `${path}.entities[${index}]`;
    assertObject(entity, entityPath);
    assertId(entity.id, `${entityPath}.id`);
    assertId(entity.kind, `${entityPath}.kind`);
    if (entityIds.has(entity.id)) fail("duplicate-id", `${entityPath}.id`, `Duplicate entity [${entity.id}]`);
    entityIds.add(entity.id);
    if (entity.data !== undefined) validateJson(entity.data, `${entityPath}.data`);
  });

  component.ports.forEach((port, index) => {
    const portPath = `${path}.ports[${index}]`;
    assertObject(port, portPath);
    assertId(port.typeId, `${portPath}.typeId`);
    if (!DIRECTIONS.has(port.direction)) fail("invalid-port-direction", `${portPath}.direction`, "Port direction must be in, out, or inout");
    assertObject(port.cardinality, `${portPath}.cardinality`);
    const { min, max } = port.cardinality;
    if (!Number.isInteger(min) || min < 0 || !(max === null || Number.isInteger(max) && max >= min)) {
      fail("invalid-cardinality", `${portPath}.cardinality`, "Cardinality requires integer min and integer max >= min, or null for unbounded max");
    }
    assertObject(port.attachment, `${portPath}.attachment`);
    if (!entityIds.has(port.attachment.entityId)) {
      fail("unresolved-entity", `${portPath}.attachment.entityId`, "Port attachment must reference an entity owned by this definition");
    }
    if (port.attachment.feature !== undefined) assertId(port.attachment.feature, `${portPath}.attachment.feature`);
  });

  component.constraints.forEach((constraint, index) => {
    const constraintPath = `${path}.constraints[${index}]`;
    assertObject(constraint, constraintPath);
    assertId(constraint.kind, `${constraintPath}.kind`);
    assertArray(constraint.references, `${constraintPath}.references`);
    if (!constraint.references.length) fail("empty-constraint", `${constraintPath}.references`, "A constraint must reference at least one local entity");
    constraint.references.forEach((reference, referenceIndex) => {
      assertObject(reference, `${constraintPath}.references[${referenceIndex}]`);
      if (!entityIds.has(reference.entityId)) {
        fail("unresolved-entity", `${constraintPath}.references[${referenceIndex}].entityId`, "Constraint references must resolve within the owning definition");
      }
    });
    if (constraint.data !== undefined) validateJson(constraint.data, `${constraintPath}.data`);
  });

  component.relationships.forEach((relationship, index) => {
    const relationshipPath = `${path}.relationships[${index}]`;
    assertObject(relationship, relationshipPath);
    assertId(relationship.kind, `${relationshipPath}.kind`);
    for (const endpointName of ["from", "to"] as const) {
      const endpoint = relationship[endpointName];
      assertObject(endpoint, `${relationshipPath}.${endpointName}`);
      if (!entityIds.has(endpoint.entityId)) {
        fail("unresolved-entity", `${relationshipPath}.${endpointName}.entityId`, "Relationship endpoints must resolve within the owning definition");
      }
    }
    if (relationship.data !== undefined) validateJson(relationship.data, `${relationshipPath}.data`);
  });

  const instances = new Map<string, ValidatedInstance>();
  component.instances.forEach((instance, index) => {
    const instancePath = `${path}.instances[${index}]`;
    assertObject(instance, instancePath);
    assertId(instance.definitionId, `${instancePath}.definitionId`);
    const childDefinition = definitions.get(instance.definitionId);
    if (!childDefinition) fail("unresolved-definition", `${instancePath}.definitionId`, `Definition [${instance.definitionId}] does not exist`);
    validateParameterBindings(component, childDefinition, instance.parameters ?? {}, `${instancePath}.parameters`);
    const transform = validateTransform(instance.transform, component.frame, childDefinition.frame,
      `${instancePath}.transform`);
    instances.set(instance.id, { definition: childDefinition, transform });
  });

  const exposedParentPorts = new Set<string>();
  const exposedChildPorts = new Set<string>();
  component.exposes.forEach((exposure, index) => {
    const exposurePath = `${path}.exposes[${index}]`;
    assertObject(exposure, exposurePath);
    const parentPort = component.ports.find(port => port.id === exposure.portId);
    if (!parentPort) fail("unresolved-port", `${exposurePath}.portId`, "Exposed parent port does not exist");
    const endpoint = validateEndpoint({ instanceId: exposure.instanceId, portId: exposure.childPortId }, instances, exposurePath);
    if (parentPort.typeId !== endpoint.port.typeId || parentPort.direction !== endpoint.port.direction ||
        parentPort.cardinality.min !== endpoint.port.cardinality.min ||
        parentPort.cardinality.max !== endpoint.port.cardinality.max) {
      fail("incompatible-exposure", exposurePath, "An exposed port must preserve child type, direction, and cardinality exactly");
    }
    const childKey = `${exposure.instanceId}/${exposure.childPortId}`;
    if (exposedParentPorts.has(exposure.portId) || exposedChildPorts.has(childKey)) {
      fail("duplicate-exposure", exposurePath, "A public port and a child port may each participate in only one exposure");
    }
    exposedParentPorts.add(exposure.portId);
    exposedChildPorts.add(childKey);
  });

  const connectionCounts = new Map<string, number>();
  const addCount = (endpoint: ValidatedEndpoint): void => {
    const key = `${endpoint.instanceId}/${endpoint.port.id}`;
    connectionCounts.set(key, (connectionCounts.get(key) ?? 0) + 1);
  };
  component.connections.forEach((connection, index) => {
    const connectionPath = `${path}.connections[${index}]`;
    assertObject(connection, connectionPath);
    const from = validateEndpoint(connection.from, instances, `${connectionPath}.from`);
    const to = validateEndpoint(connection.to, instances, `${connectionPath}.to`);
    if (connection.from.instanceId === connection.to.instanceId && connection.from.portId === connection.to.portId) {
      fail("self-connection", connectionPath, "A port cannot connect to itself");
    }
    if (from.port.typeId !== to.port.typeId || !directionCompatible(from.port.direction, to.port.direction)) {
      fail("incompatible-connection", connectionPath, "Connection requires equal port types and a compatible out/in direction");
    }
    addCount(from);
    addCount(to);
  });

  for (const [instanceId, instance] of instances) {
    for (const port of instance.definition.ports ?? []) {
      const key = `${instanceId}/${port.id}`;
      const exposed = exposedChildPorts.has(key);
      const count = connectionCounts.get(key) ?? 0;
      if ((port.cardinality.max !== null && count > port.cardinality.max) ||
          (!exposed && count < port.cardinality.min)) {
        fail("cardinality-violation", `${path}.instances[${instanceId}].ports[${port.id}]`,
          `Port cardinality ${count} is outside [${port.cardinality.min}, ${port.cardinality.max ?? "unbounded"}]`);
      }
    }
  }
}

function validateContainmentAcyclic(definitions: ReadonlyMap<string, SpatialDefinition>): void {
  const state = new Map<string, "active" | "complete">();
  const orderedDefinitions = [...definitions.values()].sort((a, b) => a.id.localeCompare(b.id));
  for (const start of orderedDefinitions) {
    if (state.get(start.id) === "complete") continue;
    const path = [start.id];
    const stack: ContainmentFrame[] = [{
      definition: start,
      children: [...(start.instances ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
      next: 0
    }];
    state.set(start.id, "active");
    while (stack.length) {
      const frame = stack[stack.length - 1]!;
      if (frame.next >= frame.children.length) {
        state.set(frame.definition.id, "complete");
        stack.pop();
        path.pop();
        continue;
      }
      const instance = frame.children[frame.next++]!;
      const child = definitions.get(instance.definitionId);
      if (!child) fail("unresolved-definition", `definitions[${instance.definitionId}]`, "Child definition does not exist");
      const childState = state.get(child.id);
      if (childState === "active") {
        const cycleStart = path.indexOf(child.id);
        const cycle = [...path.slice(cycleStart), child.id].join(" -> ");
        fail("containment-cycle", `definitions[${child.id}].instances`, `Recursive containment is invalid: ${cycle}`);
      }
      if (childState === "complete") continue;
      state.set(child.id, "active");
      path.push(child.id);
      stack.push({
        definition: child,
        children: [...(child.instances ?? [])].sort((a, b) => a.id.localeCompare(b.id)),
        next: 0
      });
    }
  }
}

function normalizeAngle(angle: number): number {
  const tau = Math.PI * 2;
  const normalized = ((angle + Math.PI) % tau + tau) % tau - Math.PI;
  return Object.is(normalized, -0) ? 0 : normalized;
}

function localMatrix(transform: ValidatedTransform): SpatialAffineMatrix {
  const angle = normalizeAngle(transform.rotationRadians);
  const cosine = Math.cos(angle) * transform.scale;
  const sine = Math.sin(angle) * transform.scale;
  const reflectX = transform.reflection === "x" ? -1 : 1;
  const reflectY = transform.reflection === "y" ? -1 : 1;
  return [
    cosine * reflectY,
    sine * reflectY,
    -sine * reflectX,
    cosine * reflectX,
    transform.translation.x,
    transform.translation.y
  ];
}

function multiplyMatrices(parent: SpatialAffineMatrix, child: SpatialAffineMatrix, path: string): SpatialAffineMatrix {
  const [a, b, c, d, e, f] = parent;
  const [g, h, i, j, k, l] = child;
  const result: SpatialAffineMatrix = [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f
  ];
  if (!result.every(Number.isFinite)) fail("transform-overflow", path, "Composed transform exceeds the finite numeric range");
  return result;
}

function resolveParameters(
  parentValues: Readonly<Record<string, unknown>>,
  childDefinition: SpatialDefinition,
  bindings: Readonly<Record<string, SpatialParameterBinding>>
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const parameter of childDefinition.parameters ?? []) {
    if (!own(bindings, parameter.id)) continue;
    const binding = bindings[parameter.id]!;
    values[parameter.id] = own(binding, "literal")
      ? cloneJson(binding.literal)
      : cloneJson(parentValues[binding.parameter!]);
  }
  return values;
}

/**
 * Validate a recursive composition without mutating the supplied value.
 * Returns true when every local and composed contract is valid.
 */
export function validateSpatialComposition(input: SpatialCompositionInput): true {
  assertObject(input, "composition");
  if (input.schemaVersion !== 1) fail("unsupported-version", "composition.schemaVersion", "Only spatial composition schema version 1 is supported");
  assertId(input.id, "composition.id");
  assertArray(input.definitions, "composition.definitions");
  if (!input.definitions.length) fail("empty-definitions", "composition.definitions", "A composition requires at least one definition");
  assertUnique(input.definitions, "composition.definitions");

  const definitions = new Map(input.definitions.map(definition => [definition.id, definition]));
  for (let index = 0; index < input.definitions.length; index++) {
    const definition = input.definitions[index]!;
    validateDefinition(definition, definitions, `composition.definitions[${definition.id}]`);
  }

  assertObject(input.root, "composition.root");
  assertId(input.root.id, "composition.root.id");
  assertId(input.root.definitionId, "composition.root.definitionId");
  const rootDefinition = definitions.get(input.root.definitionId);
  if (!rootDefinition) fail("unresolved-definition", "composition.root.definitionId", "Root definition does not exist");
  validateParameterValues(rootDefinition, input.root.parameters ?? {}, "composition.root.parameters");
  validateContainmentAcyclic(definitions);
  validateJson(input, "composition");
  return true;
}

/**
 * Return a frozen canonical snapshot after validation.
 * Array order for definitions and child instances is normalized by stable ID.
 */
export function createSpatialComposition(input: SpatialCompositionInput): SpatialCompositionInput {
  validateJson(input, "composition");
  const snapshot = cloneJson(input) as DeepMutable<SpatialCompositionInput>;
  snapshot.definitions.sort((a, b) => a.id.localeCompare(b.id));
  for (const definition of snapshot.definitions) {
    for (const field of ["parameters", "entities", "ports", "constraints", "relationships", "instances", "connections", "exposes"] as const) {
      const collection = (definition as unknown as PlainRecord)[field];
      if (Array.isArray(collection)) {
        collection.sort((left: unknown, right: unknown) => {
          const leftId = (left as PlainRecord).id;
          const rightId = (right as PlainRecord).id;
          return String(leftId).localeCompare(String(rightId));
        });
      }
    }
  }
  validateSpatialComposition(snapshot);
  return deepFreeze(snapshot) as SpatialCompositionInput;
}

/**
 * Resolve instance paths and 2D affine transforms only. This is composition,
 * not geometric constraint solving or layout.
 */
export function resolveSpatialComposition(input: SpatialCompositionInput): SpatialResolvedComposition {
  validateSpatialComposition(input);
  const definitions = new Map(input.definitions.map(definition => [definition.id, definition]));
  const rootDefinition = definitions.get(input.root.definitionId);
  if (!rootDefinition) fail("unresolved-definition", "composition.root.definitionId", "Root definition does not exist");
  const rootParameters = cloneJson(input.root.parameters ?? {}) as Readonly<Record<string, unknown>>;
  const pending: PendingInstance[] = [{
    definition: rootDefinition,
    path: [input.root.id],
    parameters: rootParameters,
    matrix: [1, 0, 0, 1, 0, 0]
  }];
  const resolved: SpatialResolvedInstance[] = [];
  while (pending.length) {
    const current = pending.pop()!;
    resolved.push({
      path: current.path,
      definitionId: current.definition.id,
      parameters: current.parameters,
      matrix: current.matrix
    });
    const children = [...(current.definition.instances ?? [])].sort((a, b) => b.id.localeCompare(a.id));
    for (const instance of children) {
      const childDefinition = definitions.get(instance.definitionId);
      if (!childDefinition) fail("unresolved-definition", `definitions[${instance.definitionId}]`, "Child definition does not exist");
      const transform = validateTransform(instance.transform, current.definition.frame, childDefinition.frame,
        `definitions[${current.definition.id}].instances[${instance.id}].transform`);
      const childMatrix = multiplyMatrices(current.matrix, localMatrix(transform), current.path.concat(instance.id).join("/"));
      pending.push({
        definition: childDefinition,
        path: current.path.concat(instance.id),
        parameters: resolveParameters(current.parameters, childDefinition, instance.parameters ?? {}),
        matrix: childMatrix
      });
    }
  }
  resolved.sort((a, b) => a.path.join("/").localeCompare(b.path.join("/")));
  return deepFreeze({ id: input.id, instances: resolved }) as SpatialResolvedComposition;
}
