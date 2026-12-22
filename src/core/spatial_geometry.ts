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

export type SpatialGeometry = Readonly<Record<string, unknown>> & { readonly kind: string };
export type AffineMatrix = readonly [number, number, number, number, number, number];

function fail(path: string, message: string): never {
  const error = new TypeError(`Invalid spatial geometry at ${path}: ${message}`) as TypeError & {
    code: string;
    path: string;
  };
  error.code = "invalid-spatial-geometry";
  error.path = path;
  throw error;
}

function finitePoint(point: unknown, path: string): asserts point is SpatialPoint {
  if (!point || typeof point !== "object" ||
      !Number.isFinite((point as Record<string, unknown>).x) ||
      !Number.isFinite((point as Record<string, unknown>).y)) {
    fail(path, "expected a point with finite x and y coordinates");
  }
}

function transformPoint(matrix: AffineMatrix, point: unknown, path: string): SpatialPoint {
  finitePoint(point, path);
  const [a, b, c, d, e, f] = matrix;
  const transformed = {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f
  };
  finitePoint(transformed, path);
  return transformed;
}

function validateMatrix(value: unknown, path: string): asserts value is AffineMatrix {
  if (!Array.isArray(value) || value.length !== 6 || value.some(entry => !Number.isFinite(entry))) {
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
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail(path, "expected a geometry object");
  }
  const geometry = value as Record<string, unknown> & { readonly kind?: unknown };
  validateMatrix(matrixValue, `${path}.matrix`);
  const matrix = matrixValue;
  const [a, b, c, d] = matrix;
  const xScale = Math.hypot(a, b);
  const yScale = Math.hypot(c, d);
  const dot = a * c + b * d;

  if (geometry.kind === "point") {
    return { ...geometry, position: transformPoint(matrix, geometry.position, `${path}.position`) } as SpatialGeometry;
  }
  if (geometry.kind === "circle") {
    if (Math.abs(xScale - yScale) > EPSILON || Math.abs(dot) > EPSILON || xScale <= EPSILON) {
      fail(path, "circle geometry requires a nonzero uniform orthogonal transform");
    }
    const radiusValue = geometry.radius;
    if (typeof radiusValue !== "number" || !Number.isFinite(radiusValue) || radiusValue <= 0) {
      fail(`${path}.radius`, "radius must be positive");
    }
    const radius = radiusValue * xScale;
    if (!Number.isFinite(radius) || radius <= 0) fail(`${path}.radius`, "transformed radius must remain positive and finite");
    const center = transformPoint(matrix, geometry.center, `${path}.center`);
    checkedBounds({ x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 }, path);
    return { ...geometry, center, radius } as SpatialGeometry;
  }
  if (geometry.kind === "rectangle") {
    for (const key of ["x", "y", "width", "height"] as const) {
      const coordinate = geometry[key];
      if (typeof coordinate !== "number" || !Number.isFinite(coordinate)) {
        fail(`${path}.${key}`, "rectangle coordinates and dimensions must be finite");
      }
    }
    const x = geometry.x as number;
    const y = geometry.y as number;
    const width = geometry.width as number;
    const height = geometry.height as number;
    if (width <= 0 || height <= 0) fail(path, "rectangle dimensions must be positive");
    const corners = [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ].map((point, index) => transformPoint(matrix, point, `${path}.corners[${index}]`));
    if (Math.abs(b) <= EPSILON && Math.abs(c) <= EPSILON && a > 0 && d > 0) {
      const bounds = pointsBounds(corners, path);
      return { ...geometry, x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } as SpatialGeometry;
    }
    const { x: _x, y: _y, width: _width, height: _height, ...rest } = geometry;
    return { ...rest, kind: "polygon", points: corners };
  }
  if (geometry.kind === "line" || geometry.kind === "arrow") {
    return {
      ...geometry,
      from: transformPoint(matrix, geometry.from, `${path}.from`),
      to: transformPoint(matrix, geometry.to, `${path}.to`)
    } as SpatialGeometry;
  }
  if (geometry.kind === "polyline" || geometry.kind === "polygon") {
    const points = geometry.points;
    if (!Array.isArray(points) || points.length < (geometry.kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, geometry.kind + " geometry has too few points");
    }
    return {
      ...geometry,
      points: points.map((point, index) => transformPoint(matrix, point, `${path}.points[${index}]`))
    } as SpatialGeometry;
  }
  return fail(`${path}.kind`, `unsupported geometry kind [${String(geometry.kind)}]`);
}

export function getSpatialGeometryBounds(value: unknown, path = "geometry"): SpatialBounds {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail(path, "expected a geometry object");
  }
  const geometry = value as Record<string, unknown> & { readonly kind?: unknown };
  if (geometry.kind === "point") {
    finitePoint(geometry.position, `${path}.position`);
    return { x: geometry.position.x, y: geometry.position.y, width: 0, height: 0 };
  }
  if (geometry.kind === "circle") {
    finitePoint(geometry.center, `${path}.center`);
    const radius = geometry.radius;
    if (typeof radius !== "number" || !Number.isFinite(radius) || radius <= 0) {
      fail(`${path}.radius`, "radius must be positive");
    }
    return checkedBounds({
      x: geometry.center.x - radius,
      y: geometry.center.y - radius,
      width: radius * 2,
      height: radius * 2
    }, path);
  }
  if (geometry.kind === "rectangle") {
    for (const key of ["x", "y", "width", "height"] as const) {
      const coordinate = geometry[key];
      if (typeof coordinate !== "number" || !Number.isFinite(coordinate)) {
        fail(`${path}.${key}`, "rectangle coordinates and dimensions must be finite");
      }
    }
    const x = geometry.x as number;
    const y = geometry.y as number;
    const width = geometry.width as number;
    const height = geometry.height as number;
    if (width <= 0 || height <= 0) fail(path, "rectangle dimensions must be positive");
    return pointsBounds([
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ], path);
  }
  if (geometry.kind === "line" || geometry.kind === "arrow") {
    return pointsBounds([geometry.from, geometry.to], path);
  }
  if (geometry.kind === "polyline" || geometry.kind === "polygon") {
    const points = geometry.points;
    if (!Array.isArray(points) || points.length < (geometry.kind === "polygon" ? 3 : 2)) {
      fail(`${path}.points`, geometry.kind + " geometry has too few points");
    }
    return pointsBounds(points, `${path}.points`);
  }
  return fail(`${path}.kind`, `unsupported geometry kind [${String(geometry.kind)}]`);
}
