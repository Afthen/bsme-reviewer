const EPSILON = 1e-9;

export interface SpatialPoint {
  readonly x: number;
  readonly y: number;
}

export interface SpatialBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type SpatialGeometryKind = "point" | "circle" | "rectangle" | "line" | "arrow" | "polyline" | "polygon";
export type SpatialGeometry = Readonly<Record<string, unknown>> & { readonly kind: SpatialGeometryKind };
export type AffineMatrix = readonly [number, number, number, number, number, number];

export class SpatialGeometryError extends TypeError {
  readonly code = "invalid-spatial-geometry";
  constructor(readonly path: string, message: string) {
    super(`Invalid spatial geometry at ${path}: ${message}`);
    this.name = "TypeError";
  }
}

function fail(path: string, message: string): never {
  throw new SpatialGeometryError(path, message);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return fail(path, "expected an object");
  }
  return value as Record<string, unknown>;
}

function finiteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail(path, "expected a finite number");
  }
  return value;
}

function finitePoint(value: unknown, path: string): asserts value is SpatialPoint {
  const point = record(value, path);
  finiteNumber(point.x, `${path}.x`);
  finiteNumber(point.y, `${path}.y`);
}

function transformPoint(matrix: AffineMatrix, value: unknown, path: string): SpatialPoint {
  finitePoint(value, path);
  const [a, b, c, d, e, f] = matrix;
  const transformed = {
    x: a * value.x + c * value.y + e,
    y: b * value.x + d * value.y + f
  };
  finitePoint(transformed, path);
  return transformed;
}

function validateMatrix(value: unknown, path: string): asserts value is AffineMatrix {
  if (!Array.isArray(value) || value.length !== 6 ||
      !value.every(entry => typeof entry === "number" && Number.isFinite(entry))) {
    fail(path, "expected a finite six-value affine matrix");
  }
}

function checkedBounds(bounds: SpatialBounds, path: string): SpatialBounds {
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) ||
      bounds.width < 0 || bounds.height < 0 ||
      !Number.isFinite(bounds.x + bounds.width) ||
      !Number.isFinite(bounds.y + bounds.height)) {
    fail(path, "derived geometry bounds must remain finite and non-negative");
  }
  return bounds;
}

function pointsBounds(values: readonly unknown[], path: string): SpatialBounds {
  if (!Array.isArray(values) || values.length === 0) fail(path, "at least one point is required");
  values.forEach((point, index) => finitePoint(point, `${path}[${index}]`));
  const points = values as readonly SpatialPoint[];
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return checkedBounds({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }, path);
}

/**
 * Apply a resolved composition matrix to a renderer-neutral geometry record.
 * Rotated rectangles become polygons; circles require a uniform, orthogonal
 * transform because an affine ellipse is a distinct geometry primitive.
 */
export function transformSpatialGeometry(value: unknown, matrixValue: unknown, path = "geometry"): SpatialGeometry {
  const geometry = record(value, path);
  validateMatrix(matrixValue, `${path}.matrix`);
  const matrix = matrixValue;
  const [a, b, c, d] = matrix;
  const xScale = Math.hypot(a, b);
  const yScale = Math.hypot(c, d);
  const dot = a * c + b * d;
  const kind = geometry.kind;

  if (kind === "point") {
    return { ...geometry, kind, position: transformPoint(matrix, geometry.position, `${path}.position`) } as SpatialGeometry;
  }
  if (kind === "circle") {
    if (Math.abs(xScale - yScale) > EPSILON || Math.abs(dot) > EPSILON || xScale <= EPSILON) {
      fail(path, "circle geometry requires a nonzero uniform orthogonal transform");
    }
    const sourceRadius = finiteNumber(geometry.radius, `${path}.radius`);
    if (sourceRadius <= 0) fail(`${path}.radius`, "radius must be positive");
    const radius = sourceRadius * xScale;
    if (!Number.isFinite(radius) || radius <= 0) fail(`${path}.radius`, "transformed radius must remain positive and finite");
    const center = transformPoint(matrix, geometry.center, `${path}.center`);
    checkedBounds({ x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 }, path);
    return { ...geometry, kind, center, radius } as SpatialGeometry;
  }
  if (kind === "rectangle") {
    const x = finiteNumber(geometry.x, `${path}.x`);
    const y = finiteNumber(geometry.y, `${path}.y`);
    const width = finiteNumber(geometry.width, `${path}.width`);
    const height = finiteNumber(geometry.height, `${path}.height`);
    if (width <= 0 || height <= 0) fail(path, "rectangle dimensions must be positive");
    const corners = [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ].map((point, index) => transformPoint(matrix, point, `${path}.corners[${index}]`));
    if (Math.abs(b) <= EPSILON && Math.abs(c) <= EPSILON && a > 0 && d > 0) {
      const bounds = pointsBounds(corners, path);
      return { ...geometry, kind, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } as SpatialGeometry;
    }
    const { x: _x, y: _y, width: _width, height: _height, ...rest } = geometry;
    return { ...rest, kind: "polygon", points: corners };
  }
  if (kind === "line" || kind === "arrow") {
    return {
      ...geometry,
      kind,
      from: transformPoint(matrix, geometry.from, `${path}.from`),
      to: transformPoint(matrix, geometry.to, `${path}.to`)
    } as SpatialGeometry;
  }
  if (kind === "polyline" || kind === "polygon") {
    const points = geometry.points;
    if (!Array.isArray(points) || points.length < (kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, `${kind} geometry has too few points`);
    }
    return {
      ...geometry,
      kind,
      points: points.map((point: unknown, index: number) => transformPoint(matrix, point, `${path}.points[${index}]`))
    } as SpatialGeometry;
  }
  return fail(`${path}.kind`, `unsupported geometry kind [${String(kind)}]`);
}

export function getSpatialGeometryBounds(value: unknown, path = "geometry"): SpatialBounds {
  const geometry = record(value, path);
  const kind = geometry.kind;
  if (kind === "point") {
    const position = geometry.position;
    finitePoint(position, `${path}.position`);
    return { x: position.x, y: position.y, width: 0, height: 0 };
  }
  if (kind === "circle") {
    const center = geometry.center;
    finitePoint(center, `${path}.center`);
    const radius = finiteNumber(geometry.radius, `${path}.radius`);
    if (radius <= 0) fail(`${path}.radius`, "radius must be positive");
    return checkedBounds({
      x: center.x - radius,
      y: center.y - radius,
      width: radius * 2,
      height: radius * 2
    }, path);
  }
  if (kind === "rectangle") {
    const x = finiteNumber(geometry.x, `${path}.x`);
    const y = finiteNumber(geometry.y, `${path}.y`);
    const width = finiteNumber(geometry.width, `${path}.width`);
    const height = finiteNumber(geometry.height, `${path}.height`);
    if (width <= 0 || height <= 0) fail(path, "rectangle dimensions must be positive");
    return pointsBounds([
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ], path);
  }
  if (kind === "line" || kind === "arrow") {
    return pointsBounds([geometry.from, geometry.to], path);
  }
  if (kind === "polyline" || kind === "polygon") {
    const points = geometry.points;
    if (!Array.isArray(points) || points.length < (kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, `${kind} geometry has too few points`);
    }
    return pointsBounds(points, `${path}.points`);
  }
  return fail(`${path}.kind`, `unsupported geometry kind [${String(kind)}]`);
}
